/**
 * KidsMotionSensorEngine (exported as ConcertSensorEngine for drop-in compatibility):
 * - Lightweight 12.5 FPS motion analysis on 64x48 grid (zero video stutter)
 * - Real song-specific detectors for BillBot Kids:
 *     * motionEnergy     (Jalan / Lari di tempat / Menari bebas)
 *     * stillnessScore   (Diam seperti PATUNG / Lampu Merah STOP!)
 *     * topZoneEnergy    (Lompat / Angkat kedua tangan tinggi!)
 *     * waveScore        (Ayun tangan / Tengok kiri-kanan / Goyang samping!)
 *     * vocalLevel       (Bernyanyi & menjawab kuis angka/huruf 180-3200Hz)
 * - Live zone guide overlay + cheerful BillBot smiling robot radar in Demo mode
 */

const ANALYSIS_W = 64;
const ANALYSIS_H = 48;
const MOTION_INTERVAL_MS = 80;
const RENDER_INTERVAL_MS = 42;

export class ConcertSensorEngine {
  constructor() {
    this.stream = null;
    this.videoEl = null;
    this.audioCtx = null;
    this.analyser = null;
    this.freqData = null;

    this.hasCamera = false;
    this.hasMic = false;
    this.privacyMode = false;
    this.activeCueType = 'free';
    this.selectedCharId = 'billy';

    this.procCanvas = document.createElement('canvas');
    this.procCanvas.width = ANALYSIS_W;
    this.procCanvas.height = ANALYSIS_H;
    this.procCtx = this.procCanvas.getContext('2d', { willReadFrequently: true });
    this.prevLuma = null;
    this.motionMap = new Float32Array(ANALYSIS_W * ANALYSIS_H);

    this.metrics = {
      motionEnergy: 0,
      stillnessScore: 100,
      topZoneEnergy: 0,
      leftZoneEnergy: 0,
      rightZoneEnergy: 0,
      waveScore: 0,
      vocalLevel: 0,
      isHandsUp: false,
      isWaving: false,
      isSinging: false,
      isFrozen: true
    };

    this.swayHistory = [];
    this.noiseFloor = 10;

    this.simBoost = { motion: 0, top: 0, wave: 0, vocal: 0, freezeUntil: 0 };

    this.targetCanvas = null;
    this.targetMode = 'lobby';
    this.rafId = null;
    this.running = false;
    this.lastMotionMs = 0;
    this.lastRenderMs = 0;
  }

  setActiveCueType(cueType) {
    this.activeCueType = cueType || 'free';
  }

  setSelectedCharacter(charId) {
    this.selectedCharId = charId || 'billy';
  }

  async enableDevices(videoElement, {camera = true, mic = false} = {}) {
    this.videoEl = videoElement;
    this.stopDevices();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Browser tidak mendukung kamera/mikrofon atau halaman belum di HTTPS/localhost.');
    }

    const request = this.generation;
    const stream = await navigator.mediaDevices.getUserMedia({
      video: camera ? {width: {ideal:320},height:{ideal:240},facingMode:"user",frameRate:{ideal:24,max:30}} : false,
      audio: mic ? {echoCancellation:true,noiseSuppression:true,autoGainControl:false} : false
    });
    if (request !== this.generation) {
      stream.getTracks().forEach(t => t.stop());
      throw new Error("Permintaan dibatalkan.");
    }
    this.stream = stream;
    this.hasCamera = stream.getVideoTracks().length > 0;
    this.hasMic = stream.getAudioTracks().length > 0;

    if (this.hasCamera && this.videoEl) {
      this.videoEl.srcObject = stream;
      await this.videoEl.play();
      if (request !== this.generation) return;
    }

    if (this.hasMic) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.audioCtx = new AudioCtx();
      if (this.audioCtx.state === 'suspended') {
        await this.audioCtx.resume().catch(() => {});
      }
      if (request !== this.generation) return;
      const source = this.audioCtx.createMediaStreamSource(stream);
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 512;
      this.analyser.smoothingTimeConstant = 0.72;
      source.connect(this.analyser);
      this.freqData = new Uint8Array(this.analyser.frequencyBinCount);
    }

    this.prevLuma = null;
    this.startLoop();

    return { hasCamera: this.hasCamera, hasMic: this.hasMic };
  }

  stopDevices() {
    this.generation = (this.generation || 0) + 1;
    this.running = false;
    cancelAnimationFrame(this.rafId);
    if (this.videoEl && this.videoEl.srcObject === this.stream) this.videoEl.srcObject = null;
    this.swayHistory = [];
    this.motionMap.fill(0);
    this.targetCanvas = null;
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
      this.analyser = null;
    }
    this.hasCamera = false;
    this.hasMic = false;
    this.prevLuma = null;
  }

  setRenderTarget(canvasEl, mode = 'lobby') {
    this.targetCanvas = canvasEl;
    this.targetMode = mode;
    if (!this.running) {
      this.startLoop();
    }
  }

  setPrivacyMode(enabled) {
    this.privacyMode = Boolean(enabled);
  }

  async calibrateNoiseFloor(durationMs = 3000) {
    if (!this.hasMic || !this.analyser) return this.noiseFloor;
    const samples = [];
    const end = performance.now() + durationMs;

    return new Promise((resolve) => {
      const tick = () => {
        samples.push(this._readRawVocalEnergy());
        if (performance.now() < end) {
          setTimeout(tick, 60);
        } else {
          const avg = samples.reduce((a, b) => a + b, 0) / Math.max(1, samples.length);
          this.noiseFloor = Math.min(48, Math.max(6, avg + 5));
          resolve(this.noiseFloor);
        }
      };
      tick();
    });
  }

  injectSimulation(kind) {
    if (kind === 'freeze') {
      this.simBoost.motion = 0;
      this.simBoost.top = 0;
      this.simBoost.wave = 0;
      this.simBoost.freezeUntil = performance.now() + 1400;
      this.metrics.motionEnergy = 2;
      this.metrics.stillnessScore = 98;
      this.metrics.isFrozen = true;
      return;
    }
    this.simBoost.freezeUntil = 0;
    if (kind === 'dance') {
      this.simBoost.motion = 88;
    } else if (kind === 'wave') {
      this.simBoost.motion = 80;
      this.simBoost.wave = 96;
    } else if (kind === 'jump') {
      this.simBoost.motion = 94;
      this.simBoost.top = 96;
    } else if (kind === 'sing') {
      this.simBoost.vocal = 94;
      this.simBoost.motion = Math.max(this.simBoost.motion, 44);
    }
  }

  startLoop() {
    if (this.running) return;
    this.running = true;
    const loop = (now) => {
      if (!this.running) return;

      if (now - this.lastMotionMs >= MOTION_INTERVAL_MS) {
        this.lastMotionMs = now;
        this._stepMotion(now);
        this._stepAudio();
        this._decaySimulation();
      }

      if (now - this.lastRenderMs >= RENDER_INTERVAL_MS) {
        this.lastRenderMs = now;
        this._renderPreview(now);
      }

      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  _stepMotion(now) {
    let rawMotion = 0;
    let rawTop = 0;
    let rawLeft = 0;
    let rawRight = 0;

    if (this.hasCamera && this.videoEl && this.videoEl.readyState >= 2) {
      this.procCtx.save();
      this.procCtx.scale(-1, 1);
      this.procCtx.drawImage(this.videoEl, -ANALYSIS_W, 0, ANALYSIS_W, ANALYSIS_H);
      this.procCtx.restore();

      const img = this.procCtx.getImageData(0, 0, ANALYSIS_W, ANALYSIS_H).data;
      const currLuma = new Uint8Array(ANALYSIS_W * ANALYSIS_H);

      let totalActive = 0;
      let topActive = 0;
      let leftActive = 0;
      let rightActive = 0;

      const topCutoff = Math.floor(ANALYSIS_H * 0.36);
      const leftCutoff = Math.floor(ANALYSIS_W * 0.36);
      const rightStart = Math.floor(ANALYSIS_W * 0.64);

      for (let y = 0; y < ANALYSIS_H; y++) {
        for (let x = 0; x < ANALYSIS_W; x++) {
          const idx = y * ANALYSIS_W + x;
          const p = idx * 4;
          const luma = (img[p] * 77 + img[p + 1] * 150 + img[p + 2] * 29) >> 8;
          currLuma[idx] = luma;

          if (this.prevLuma) {
            const diff = Math.abs(luma - this.prevLuma[idx]);
            const active = diff > 18 ? Math.min(1, (diff - 18) / 46) : 0;
            this.motionMap[idx] = this.motionMap[idx] * 0.52 + active * 0.48;

            if (active > 0) {
              totalActive += active;
              if (y < topCutoff) topActive += active;
              if (x < leftCutoff) leftActive += active;
              if (x >= rightStart) rightActive += active;
            }
          }
        }
      }

      this.prevLuma = currLuma;

      const totalPixels = ANALYSIS_W * ANALYSIS_H;
      const topPixels = ANALYSIS_W * topCutoff;
      const sidePixels = leftCutoff * ANALYSIS_H;

      rawMotion = Math.min(100, (totalActive / totalPixels) * 780);
      rawTop = Math.min(100, (topActive / topPixels) * 880);
      rawLeft = Math.min(100, (leftActive / sidePixels) * 840);
      rawRight = Math.min(100, (rightActive / sidePixels) * 840);

      if (rawLeft > 15 || rawRight > 15) {
        const diffSide = rawRight - rawLeft;
        if (Math.abs(diffSide) > 5.5) {
          const side = diffSide > 0 ? 1 : -1;
          const last = this.swayHistory[this.swayHistory.length - 1];
          if (!last || last.side !== side) {
            this.swayHistory.push({ t: now, side });
          }
        }
      }
      this.swayHistory = this.swayHistory.filter((item) => now - item.t < 2400);
    }

    const switches = Math.max(0, this.swayHistory.length - 1);
    const camWave = Math.min(100, switches * 32 + (rawLeft > 17 && rawRight > 17 ? 24 : 0));

    const simFreezeActive = now < this.simBoost.freezeUntil;
    const targetMotion = simFreezeActive ? 0 : Math.max(rawMotion, this.simBoost.motion);
    const targetTop = simFreezeActive ? 0 : Math.max(rawTop, this.simBoost.top);
    const targetWave = simFreezeActive ? 0 : Math.max(camWave, this.simBoost.wave);

    this.metrics.motionEnergy = this.metrics.motionEnergy * 0.52 + targetMotion * 0.48;
    this.metrics.topZoneEnergy = this.metrics.topZoneEnergy * 0.52 + targetTop * 0.48;
    this.metrics.leftZoneEnergy = this.metrics.leftZoneEnergy * 0.6 + rawLeft * 0.4;
    this.metrics.rightZoneEnergy = this.metrics.rightZoneEnergy * 0.6 + rawRight * 0.4;
    this.metrics.waveScore = this.metrics.waveScore * 0.58 + targetWave * 0.42;

    // Real stillness detector for Tarian Patung & Lampu Merah STOP!
    const stillness = Math.max(0, Math.min(100, 100 - this.metrics.motionEnergy * 4.5));
    this.metrics.stillnessScore = this.metrics.stillnessScore * 0.55 + stillness * 0.45;
    this.metrics.isFrozen = this.metrics.motionEnergy <= 13.5;

    this.metrics.isHandsUp = this.metrics.topZoneEnergy >= 20;
    this.metrics.isWaving = this.metrics.waveScore >= 24;
  }

  _readRawVocalEnergy() {
    if (!this.analyser || !this.freqData || !this.audioCtx) return 0;
    this.analyser.getByteFrequencyData(this.freqData);

    const binHz = this.audioCtx.sampleRate / this.analyser.fftSize;
    const minBin = Math.max(1, Math.floor(180 / binHz));
    const maxBin = Math.min(this.freqData.length - 1, Math.ceil(3200 / binHz));

    let sum = 0;
    let count = 0;
    for (let i = minBin; i <= maxBin; i++) {
      sum += this.freqData[i];
      count++;
    }
    const avg = count > 0 ? sum / count : 0;
    return Math.min(100, (avg / 140) * 100);
  }

  _stepAudio() {
    let netVocal = 0;
    if (this.hasMic && this.analyser) {
      const raw = this._readRawVocalEnergy();
      const aboveFloor = Math.max(0, raw - this.noiseFloor);
      netVocal = Math.min(100, aboveFloor * 1.7);
    }

    const targetVocal = Math.max(netVocal, this.simBoost.vocal);
    this.metrics.vocalLevel = this.metrics.vocalLevel * 0.52 + targetVocal * 0.48;
    this.metrics.isSinging = this.metrics.vocalLevel >= 16;
  }

  _decaySimulation() {
    this.simBoost.motion = Math.max(0, this.simBoost.motion - 9.5);
    this.simBoost.top = Math.max(0, this.simBoost.top - 11.0);
    this.simBoost.wave = Math.max(0, this.simBoost.wave - 9.0);
    this.simBoost.vocal = Math.max(0, this.simBoost.vocal - 10.0);
  }

  _renderPreview(now) {
    const canvas = this.targetCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);

    if (this.targetMode === 'arena') {
      ctx.fillStyle = '#0F2547';
      ctx.fillRect(0, 0, w, h);

      if (this.hasCamera && this.videoEl && this.videoEl.readyState >= 2 && !this.privacyMode) {
        ctx.save();
        ctx.scale(-1, 1);
        ctx.drawImage(this.videoEl, -w, 0, w, h);
        ctx.restore();
      } else if (this.hasCamera && this.privacyMode) {
        this._drawKidsRainbowSilhouette(ctx, w, h);
      } else {
        this._drawBillyRobotVisualizer(ctx, w, h, now);
      }

      this._drawZoneTelemetry(ctx, w, h);
      this._drawPixelLampCompanion(ctx, w, h, now, false);
    } else if (this.hasCamera) {
      if (this.privacyMode) {
        ctx.fillStyle = '#0F2547';
        ctx.fillRect(0, 0, w, h);
        this._drawKidsRainbowSilhouette(ctx, w, h);
      }
      this._drawZoneTelemetry(ctx, w, h);
      this._drawPixelLampCompanion(ctx, w, h, now, true);
    }
  }

  /**
   * Live LED Pixel-Lamp Character Companion drawn right inside the camera feed!
   * Bounces, sways, jumps, and freezes in real time with the child's movements.
   */
  _drawPixelLampCompanion(ctx, w, h, now, isLobby) {
    const CHAR_GRIDS = {
      billy: {
        glow: '#00B4FF',
        pal: { C: '#2CE8FF', W: '#FFFFFF', Y: '#FFD43B', D: '#0E1B38', B: '#00B4FF' },
        grid: ['....C....','....W....','..YYYYY..','.WWWWWWW.','.WCDWDCW.','.WWCCCWW.','..BBBBB..','.BWBYBWB.','...BBB...']
      },
      siper: {
        glow: '#22C55E',
        pal: { G: '#4ADE80', W: '#FFFFFF' },
        grid: ['...G.G...','....G....','..GGGGG..','.GWGWGWG.','.GGGGGGG.','..GWWWG..','...GGG...','..G...G..','...GGG...']
      },
      roda: {
        glow: '#A855F7',
        pal: { P: '#C084FC', W: '#FFFFFF', C: '#38BDF8', V: '#1E1B4B' },
        grid: ['..PPPPP..','.PWWWWWP.','.PWCVCPW.','.PWWWWWP.','..PPPPP..','...PPP...','..PPCPP..','..P...P..','...CCC...']
      },
      anjing: {
        glow: '#FF4D8D',
        pal: { P: '#FF6B9D', W: '#FFFFFF', w: '#FFE4EE', K: '#0F172A' },
        grid: ['.PP...PP.','PPPWWwPPP','PPWKKKWPP','.PWWKWWP.','..PPPPP..','..PWWWP..','..PPPPP..','..PP.PP..','..WW.WW..']
      },
      tim: {
        glow: '#FFB800',
        pal: { Y: '#FFD43B', C: '#2CE8FF', P: '#FF6B9D', G: '#4ADE80', B: '#A855F7' },
        grid: ['....Y....','...YYY...','.CCYYYPP.','CCCYYYPPP','..YYYYY..','..GGYBB..','.GGG.BBB.','.GG...BB.','.........']
      }
    };

    const spec = CHAR_GRIDS[this.selectedCharId] || CHAR_GRIDS.billy;
    const t = now * 0.006;
    const motion = this.metrics.motionEnergy / 100;
    const isFreeze = this.activeCueType === 'freeze' && this.metrics.isFrozen;

    const size = isLobby ? Math.min(w, h) * 0.34 : Math.min(w, h) * 0.38;
    const bounce = isFreeze ? 0 : Math.sin(t * (1.4 + motion * 2.6)) * (2.5 + motion * 8) - (this.metrics.topZoneEnergy / 100) * 14;
    const sway = isFreeze ? 0 : Math.sin(t * 1.2) * (1.5 + (this.metrics.waveScore / 100) * 9);

    const bx = w - size - (isLobby ? 12 : 8) + sway;
    const by = h - size - (isLobby ? 12 : 10) + bounce;

    ctx.save();
    // Glowing LED board backing
    ctx.shadowColor = isFreeze ? '#38BDF8' : spec.glow;
    ctx.shadowBlur = 12 + (this.metrics.vocalLevel / 100) * 10;
    ctx.fillStyle = 'rgba(11, 23, 51, 0.86)';
    ctx.strokeStyle = isFreeze ? '#7DD3FC' : spec.glow;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, size, size, 10);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Draw glowing pixel bulbs
    const rows = spec.grid.length;
    const cols = spec.grid[0].length;
    const pad = size * 0.1;
    const step = (size - pad * 2) / cols;
    const rad = step * 0.41;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const ch = spec.grid[r][c];
        const cx = bx + pad + c * step + step * 0.5;
        const cy = by + pad + r * step + step * 0.5;
        if (ch === '.') {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
          ctx.beginPath();
          ctx.arc(cx, cy, rad * 0.55, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = spec.pal[ch] || spec.glow;
          ctx.beginPath();
          ctx.arc(cx, cy, rad, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
          ctx.beginPath();
          ctx.arc(cx - rad * 0.25, cy - rad * 0.25, rad * 0.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  /**
   * Bright playful rainbow-colored silhouette mode (Privacy Mode for Kids!).
   */
  _drawKidsRainbowSilhouette(ctx, w, h) {
    const cellW = w / ANALYSIS_W;
    const cellH = h / ANALYSIS_H;

    ctx.fillStyle = '#0F2547';
    ctx.fillRect(0, 0, w, h);

    for (let y = 0; y < ANALYSIS_H; y += 2) {
      for (let x = 0; x < ANALYSIS_W; x += 2) {
        const val = this.motionMap[y * ANALYSIS_W + x];
        if (val > 0.08) {
          ctx.fillStyle = y < ANALYSIS_H * 0.36
            ? `rgba(255, 184, 0, ${Math.min(0.95, val * 1.35)})`
            : `rgba(0, 212, 255, ${Math.min(0.95, val * 1.3)})`;
          ctx.fillRect(x * cellW, y * cellH, cellW * 1.85, cellH * 1.85);
        }
      }
    }
  }

  /**
   * Cute animated Billy Robot face visualizer for Demo / No-Camera mode.
   */
  _drawBillyRobotVisualizer(ctx, w, h, now) {
    const t = now * 0.005;
    const motion = this.metrics.motionEnergy / 100;
    const vocal = this.metrics.vocalLevel / 100;
    const isFreeze = this.activeCueType === 'freeze' && this.metrics.isFrozen;
    const cx = w * 0.5;
    const cy = h * 0.52;

    const bounceY = isFreeze ? 0 : Math.sin(t * (1.5 + motion * 2.5)) * (4 + motion * 10) - (this.metrics.topZoneEnergy / 100) * 18;
    const swayX = isFreeze ? 0 : Math.sin(t * 1.4) * (this.metrics.waveScore / 100) * 18;

    // Sky glow behind Billy
    const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, w * 0.55);
    grad.addColorStop(0, isFreeze ? 'rgba(56, 189, 248, 0.36)' : 'rgba(0, 180, 255, 0.32)');
    grad.addColorStop(1, 'rgba(15, 37, 71, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(cx + swayX, cy + bounceY);

    // Antenna
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(0, -48);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -52, 6, 0, Math.PI * 2);
    ctx.fillStyle = isFreeze ? '#38BDF8' : '#00E5FF';
    ctx.fill();
    ctx.stroke();

    // Billy round white-blue head
    ctx.beginPath();
    ctx.roundRect(-42, -34, 84, 64, 24);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#00B4FF';
    ctx.stroke();

    // Yellow forehead visor
    ctx.beginPath();
    ctx.roundRect(-28, -32, 56, 12, 6);
    ctx.fillStyle = '#FFB800';
    ctx.fill();

    // Dark screen face
    ctx.beginPath();
    ctx.roundRect(-32, -16, 64, 38, 14);
    ctx.fillStyle = '#0E1B38';
    ctx.fill();

    // Glowing cyan eyes
    ctx.fillStyle = isFreeze ? '#7DD3FC' : '#2CE8FF';
    ctx.beginPath();
    ctx.arc(-14, -1, 6, 0, Math.PI * 2);
    ctx.arc(14, -1, 6, 0, Math.PI * 2);
    ctx.fill();

    // Rosy cheeks
    ctx.fillStyle = 'rgba(255, 77, 141, 0.55)';
    ctx.beginPath();
    ctx.arc(-22, 8, 4.5, 0, Math.PI * 2);
    ctx.arc(22, 8, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Smile (opens wider when singing!)
    ctx.strokeStyle = '#2CE8FF';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    if (vocal > 0.2) {
      ctx.beginPath();
      ctx.ellipse(0, 11, 8, 5 + vocal * 5, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#2CE8FF';
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, 7, 9, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawZoneTelemetry(ctx, w, h) {
    // Freeze / Stop Visual Frame
    if (this.activeCueType === 'freeze') {
      const ok = this.metrics.isFrozen;
      ctx.strokeStyle = ok ? '#22C55E' : '#FF4D8D';
      ctx.lineWidth = 5;
      ctx.strokeRect(2.5, 2.5, w - 5, h - 5);

      ctx.fillStyle = ok ? 'rgba(34, 197, 94, 0.2)' : 'rgba(255, 77, 141, 0.22)';
      ctx.fillRect(0, 0, w, 24);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 10px "Nunito", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ok ? 'PATUNG HEBAT! DIAM!' : 'SHHH... JANGAN GERAK!', w * 0.5, 16);
      ctx.textAlign = 'left';
    }

    // Top Hands-Up / Jump active zone
    if (this.activeCueType === 'jump' || this.metrics.isHandsUp) {
      ctx.fillStyle = this.metrics.isHandsUp ? 'rgba(255, 184, 0, 0.28)' : 'rgba(255, 184, 0, 0.12)';
      ctx.fillRect(0, 0, w, h * 0.3);
      ctx.fillStyle = '#FFB800';
      ctx.fillRect(0, 0, w, 4);
    }

    // Left / Right Wave active rails
    if (this.activeCueType === 'wave' || this.metrics.isWaving) {
      const active = this.metrics.isWaving;
      ctx.fillStyle = active ? '#00B4FF' : 'rgba(0, 180, 255, 0.45)';
      ctx.fillRect(0, h * 0.24, active ? 5 : 3, h * 0.76);
      ctx.fillRect(w - (active ? 5 : 3), h * 0.24, active ? 5 : 3, h * 0.76);
    }

    // Cheerful rainbow vocal bars at bottom
    if (this.metrics.vocalLevel > 8) {
      const bars = 10;
      const barW = (w - 20) / bars;
      const palette = ['#00B4FF', '#22C55E', '#FFB800', '#FF4D8D', '#8B5CF6'];
      for (let i = 0; i < bars; i++) {
        const wave = Math.abs(Math.sin(performance.now() * 0.011 + i * 0.65));
        const bh = Math.max(3, (this.metrics.vocalLevel / 100) * 20 * (0.45 + wave * 0.55));
        ctx.fillStyle = palette[i % palette.length];
        ctx.fillRect(10 + i * barW + 2, h - bh - 4, barW - 4, bh);
      }
    }
  }

  capturePolaroid(songTitle, timeLabel, biasLabel = 'BILLY') {
    const out = document.createElement('canvas');
    out.width = 320;
    out.height = 240;
    const ctx = out.getContext('2d');

    if (this.targetCanvas) {
      ctx.drawImage(this.targetCanvas, 0, 0, 320, 240);
    } else {
      ctx.fillStyle = '#0F2547';
      ctx.fillRect(0, 0, 320, 240);
    }

    // Playful colorful BillBot Kids frame
    ctx.strokeStyle = '#FFB800';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, 308, 228);

    ctx.fillStyle = 'rgba(0, 180, 255, 0.9)';
    ctx.fillRect(12, 12, 168, 22);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 10px "Nunito", sans-serif';
    ctx.fillText(`★ AYO GERAK · ${biasLabel}`, 18, 26);

    ctx.fillStyle = 'rgba(15, 37, 71, 0.85)';
    ctx.fillRect(12, 206, 296, 22);
    ctx.fillStyle = '#FFB800';
    ctx.font = '700 10px "Nunito", sans-serif';
    ctx.fillText(`${songTitle.toUpperCase().slice(0, 24)} · ${timeLabel}`, 18, 220);

    return out.toDataURL('image/png');
  }
}

