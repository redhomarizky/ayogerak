/**
 * Firebase Global Scoreboard & Anonymous Auth Sync for Ayo Gerak! BillBotKids (v4.4)
 * - 100% Spark Free Plan (Anonymous Auth + Cloud Firestore + strict Security Rules)
 * - Zero PII, zero camera frames, zero audio, zero photos uploaded
 * - Atomic global nickname reservation (Nara, Nara #2, Nara #3)
 * - Idempotent run receipts (runs/{runId}) + offline sync queue
 * - Realtime onSnapshot listeners for global totals & per-song high scores (move vs basic)
 */

import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';
import {
  getFirestore,
  doc,
  collection,
  query,
  where,
  orderBy,
  limit,
  getDoc,
  setDoc,
  onSnapshot,
  runTransaction,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js';

export const FIREBASE_CONFIG = {
  projectId: 'ayogerak-billbotkids',
  appId: '1:997820066703:web:d98765b86e90b05a6179fa',
  storageBucket: 'ayogerak-billbotkids.firebasestorage.app',
  apiKey: 'AIzaSyBLLol5RNkJiPCGpZGLkX2BWlMcluZXV-w',
  authDomain: 'ayogerak-billbotkids.firebaseapp.com',
  messagingSenderId: '997820066703'
};

export function toNormKey(name) {
  const base = String(name || 'bintang')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  return base || 'bintang';
}

export function isEligibleSongId(songId) {
  return (
    typeof songId === 'string' &&
    songId.length >= 1 &&
    songId.length <= 40 &&
    !songId.startsWith('local:') &&
    /^[a-zA-Z0-9_-]+$/.test(songId)
  );
}

function clampScore(mode, stars) {
  const n = Math.floor(Number(stars) || 0);
  if (n < 1) return 0;
  return mode === 'basic' ? Math.min(10, n) : Math.min(180, n);
}

export class FirebaseScoreboard {
  constructor(onChange) {
    this.onChange = typeof onChange === 'function' ? onChange : () => {};
    this.app = null;
    this.auth = null;
    this.db = null;
    this.uid = null;
    this.ready = false;
    this.online = typeof navigator === 'undefined' ? true : navigator.onLine;
    this.status = 'Menghubungkan…';

    // Realtime global caches
    this.globalTotals = { move: [], basic: [] };
    this.globalRecords = { move: {}, basic: {} };
    this.songBoardCache = new Map(); // key: `${mode}_${songId}` -> array of rows
    this.activeSongUnsub = null;
    this.activeSongKey = '';
    this.unsubs = [];
    this.readyResolvers = [];
  }

  init() {
    try {
      this.app = initializeApp(FIREBASE_CONFIG);
      this.auth = getAuth(this.app);
      this.db = getFirestore(this.app);

      onAuthStateChanged(this.auth, async (user) => {
        if (user) {
          this.uid = user.uid;
          this.ready = true;
          this.status = 'Global Realtime';
          this._subscribeGlobal();
          this.readyResolvers.splice(0).forEach((fn) => fn(this.uid));
          this.onChange();
        } else {
          try {
            await signInAnonymously(this.auth);
          } catch (err) {
            this.status = 'Mode Lokal';
            this.onChange();
          }
        }
      });

      if (typeof window !== 'undefined') {
        window.addEventListener('online', () => {
          this.online = true;
          if (this.ready) this.status = 'Global Realtime';
          this.onChange();
        });
        window.addEventListener('offline', () => {
          this.online = false;
          this.status = 'Offline · Antre sinkron';
          this.onChange();
        });
      }
    } catch {
      this.status = 'Mode Lokal';
      this.onChange();
    }
  }

  waitReady(timeoutMs = 7000) {
    if (this.ready && this.uid) return Promise.resolve(this.uid);
    return new Promise((resolve) => {
      const timer = setTimeout(() => resolve(this.uid), timeoutMs);
      this.readyResolvers.push((uid) => {
        clearTimeout(timer);
        resolve(uid);
      });
    });
  }

  _subscribeGlobal() {
    if (!this.db || this.unsubs.length > 0) return;

    // 1. Realtime global high-score holders for all songs (both modes)
    const recUnsub = onSnapshot(
      collection(this.db, 'songRecords'),
      (snap) => {
        const next = { move: {}, basic: {} };
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          if (!d || (d.mode !== 'move' && d.mode !== 'basic') || !d.songId) return;
          next[d.mode][d.songId] = {
            id: d.holderId,
            name: d.holderName,
            score: d.best,
            at: d.achievedAt || 0
          };
        });
        this.globalRecords = next;
        this.onChange();
      },
      () => {}
    );
    this.unsubs.push(recUnsub);

    // 2. Realtime top 50 players by totalMove (Kamera)
    const moveQ = query(
      collection(this.db, 'players'),
      orderBy('totalMove', 'desc'),
      orderBy('moveAt', 'asc'),
      limit(50)
    );
    const moveUnsub = onSnapshot(
      moveQ,
      (snap) => {
        const rows = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          if (d && d.totalMove > 0) {
            rows.push({
              id: d.playerId,
              name: d.name,
              score: d.totalMove,
              at: d.moveAt || 0
            });
          }
        });
        this.globalTotals.move = rows;
        this.onChange();
      },
      () => {}
    );
    this.unsubs.push(moveUnsub);

    // 3. Realtime top 50 players by totalBasic (Tanpa kamera)
    const basicQ = query(
      collection(this.db, 'players'),
      orderBy('totalBasic', 'desc'),
      orderBy('basicAt', 'asc'),
      limit(50)
    );
    const basicUnsub = onSnapshot(
      basicQ,
      (snap) => {
        const rows = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          if (d && d.totalBasic > 0) {
            rows.push({
              id: d.playerId,
              name: d.name,
              score: d.totalBasic,
              at: d.basicAt || 0
            });
          }
        });
        this.globalTotals.basic = rows;
        this.onChange();
      },
      () => {}
    );
    this.unsubs.push(basicUnsub);
  }

  /**
   * Subscribe to per-song leaderboard when user selects a specific song in Papan Skor.
   */
  watchSongBoard(songId, mode) {
    const key = songId ? `${mode}_${songId}` : '';
    if (key === this.activeSongKey) return;
    this.activeSongKey = key;
    if (this.activeSongUnsub) {
      this.activeSongUnsub();
      this.activeSongUnsub = null;
    }
    if (!this.db || !songId || !isEligibleSongId(songId)) return;

    const q = query(
      collection(this.db, 'songScores'),
      where('songId', '==', songId),
      where('mode', '==', mode),
      orderBy('best', 'desc'),
      orderBy('achievedAt', 'asc'),
      limit(50)
    );
    this.activeSongUnsub = onSnapshot(
      q,
      (snap) => {
        const rows = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          if (d && d.best > 0) {
            rows.push({
              id: d.playerId,
              name: d.name,
              score: d.best,
              at: d.achievedAt || 0
            });
          }
        });
        this.songBoardCache.set(key, rows);
        this.onChange();
      },
      () => {}
    );
  }

  /**
   * Load private device profile metadata from users/{uid} (no PII).
   */
  async loadDeviceProfiles() {
    const uid = await this.waitReady();
    if (!uid || !this.db) return null;
    try {
      const snap = await getDoc(doc(this.db, 'users', uid));
      if (!snap.exists()) return null;
      const data = snap.data();
      return Array.isArray(data?.profiles) ? data.profiles : null;
    } catch {
      return null;
    }
  }

  /**
   * Save private device profile metadata to users/{uid} (no PII).
   */
  async saveDeviceProfiles(profiles) {
    const uid = await this.waitReady();
    if (!uid || !this.db) return false;
    try {
      const cleanList = profiles.slice(0, 20).map((p) => ({
        id: String(p.id),
        name: String(p.name),
        publicOptIn: p.publicOptIn !== false,
        reserved: Boolean(p.reserved)
      }));
      await setDoc(doc(this.db, 'users', uid), {
        profiles: cleanList,
        updatedAt: serverTimestamp()
      });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Atomically reserve a unique global nickname (Nara, Nara #2, Nara #3...)
   * and ensure players/{playerId} exists in Firestore.
   */
  async reservePlayerName(playerId, desiredBaseName) {
    const uid = await this.waitReady();
    if (!uid || !this.db) return null;

    const base = Array.from(
      String(desiredBaseName || 'Bintang')
        .trim()
        .replace(/\s+/g, ' ')
        .replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, '')
    )
      .slice(0, 18)
      .join('') || 'Bintang';

    // Check if player doc already exists (already reserved previously)
    try {
      const existingPlayer = await getDoc(doc(this.db, 'players', playerId));
      if (existingPlayer.exists()) {
        return existingPlayer.data().name;
      }
    } catch {
      return null;
    }

    // Try up to 40 sequential suffixes atomically
    for (let n = 1; n <= 40; n++) {
      let candidate = base;
      if (n > 1) {
        const tail = ` #${n}`;
        candidate = Array.from(base).slice(0, 18 - tail.length).join('').trimEnd() + tail;
      }
      const normKey = toNormKey(candidate);
      const nameRef = doc(this.db, 'names', normKey);
      const playerRef = doc(this.db, 'players', playerId);

      try {
        const reservedName = await runTransaction(this.db, async (tx) => {
          const pSnap = await tx.get(playerRef);
          if (pSnap.exists()) return pSnap.data().name;

          const nSnap = await tx.get(nameRef);
          if (nSnap.exists()) {
            const nd = nSnap.data();
            if (nd.playerId === playerId && nd.ownerUid === uid) {
              // Name already reserved by this player, ensure player doc exists
              tx.set(playerRef, {
                ownerUid: uid,
                playerId,
                name: nd.displayName,
                totalMove: 0,
                totalBasic: 0,
                moveAt: 0,
                basicAt: 0,
                updatedAt: serverTimestamp()
              });
              return nd.displayName;
            }
            return null; // Taken by someone else
          }

          tx.set(nameRef, {
            ownerUid: uid,
            playerId,
            displayName: candidate,
            createdAt: serverTimestamp()
          });
          tx.set(playerRef, {
            ownerUid: uid,
            playerId,
            name: candidate,
            totalMove: 0,
            totalBasic: 0,
            moveAt: 0,
            basicAt: 0,
            updatedAt: serverTimestamp()
          });
          return candidate;
        });

        if (reservedName) return reservedName;
      } catch {
        // Contention or transient error — continue next candidate or fail gracefully
      }
    }

    // Fallback with short random suffix if 40 sequential slots were taken
    const rand = Math.floor(100 + Math.random() * 900);
    const tail = ` #${rand}`;
    const fallbackName = Array.from(base).slice(0, 18 - tail.length).join('').trimEnd() + tail;
    const normKey = toNormKey(fallbackName);
    try {
      const reservedName = await runTransaction(this.db, async (tx) => {
        const nSnap = await tx.get(doc(this.db, 'names', normKey));
        if (nSnap.exists()) return null;
        tx.set(doc(this.db, 'names', normKey), {
          ownerUid: uid,
          playerId,
          displayName: fallbackName,
          createdAt: serverTimestamp()
        });
        tx.set(doc(this.db, 'players', playerId), {
          ownerUid: uid,
          playerId,
          name: fallbackName,
          totalMove: 0,
          totalBasic: 0,
          moveAt: 0,
          basicAt: 0,
          updatedAt: serverTimestamp()
        });
        return fallbackName;
      });
      return reservedName;
    } catch {
      return null;
    }
  }

  /**
   * Idempotent atomic submission of a single completed play run.
   * Uses runs/{runId} so retries/offline flushes never double-count.
   */
  async submitRun(entry) {
    const uid = await this.waitReady();
    if (!uid || !this.db) return { ok: false, retry: true };
    if (!isEligibleSongId(entry.songId)) return { ok: true, skipped: true };

    const mode = entry.mode === 'basic' ? 'basic' : 'move';
    const stars = clampScore(mode, entry.stars);
    if (stars < 1) return { ok: true, skipped: true };

    const playerId = String(entry.playerId);
    const songId = String(entry.songId);
    const runId = String(entry.runId);
    const achievedAt = Math.max(1, Math.floor(Number(entry.at) || Date.now()));
    const played = Math.max(0, Math.min(3600, Number(entry.played) || 0));
    const duration = Math.max(0, Math.min(3600, Number(entry.duration) || 0));
    const maxCombo = Math.max(0, Math.min(150, Math.floor(Number(entry.maxCombo) || 0)));
    const passed = Boolean(entry.passed);

    // Ensure player name is reserved globally first
    let finalName = entry.name;
    const reserved = await this.reservePlayerName(playerId, entry.name);
    if (reserved) finalName = reserved;
    else return { ok: false, retry: true };

    const runRef = doc(this.db, 'runs', runId);
    const playerRef = doc(this.db, 'players', playerId);
    const scoreDocId = `${mode}_${songId}_${playerId}`;
    const scoreRef = doc(this.db, 'songScores', scoreDocId);
    const recordDocId = `${mode}_${songId}`;
    const recordRef = doc(this.db, 'songRecords', recordDocId);

    try {
      const outcome = await runTransaction(this.db, async (tx) => {
        const [runSnap, pSnap, sSnap, rSnap] = await Promise.all([
          tx.get(runRef),
          tx.get(playerRef),
          tx.get(scoreRef),
          tx.get(recordRef)
        ]);

        // Idempotency guard: if this runId was already recorded, do nothing!
        if (runSnap.exists()) {
          return { duplicate: true, record: false, previous: 0, finalName };
        }

        const prevPlayer = pSnap.exists() ? pSnap.data() : null;
        const playerName = prevPlayer?.name || finalName;
        const prevMove = prevPlayer?.totalMove || 0;
        const prevBasic = prevPlayer?.totalBasic || 0;

        // 1. Write immutable run receipt
        tx.set(runRef, {
          ownerUid: uid,
          playerId,
          songId,
          mode,
          stars,
          played,
          duration,
          maxCombo,
          passed,
          createdAt: serverTimestamp()
        });

        // 2. Update player totals (monotonic)
        const nextMove = mode === 'move' ? prevMove + stars : prevMove;
        const nextBasic = mode === 'basic' ? prevBasic + stars : prevBasic;
        const playerPayload = {
          ownerUid: uid,
          playerId,
          name: playerName,
          totalMove: nextMove,
          totalBasic: nextBasic,
          moveAt: mode === 'move' ? achievedAt : (prevPlayer?.moveAt || 0),
          basicAt: mode === 'basic' ? achievedAt : (prevPlayer?.basicAt || 0),
          updatedAt: serverTimestamp()
        };
        tx.set(playerRef, playerPayload);

        // 3. Update player's best score for this (mode, songId) only if strictly higher
        const prevBest = sSnap.exists() ? (sSnap.data().best || 0) : 0;
        if (stars > prevBest) {
          tx.set(scoreRef, {
            ownerUid: uid,
            playerId,
            name: playerName,
            songId,
            mode,
            best: stars,
            played,
            duration,
            maxCombo,
            passed,
            achievedAt,
            updatedAt: serverTimestamp()
          });
        }

        // 4. Update global song record ONLY if strictly greater (ties stay with first achiever!)
        const prevRecord = rSnap.exists() ? (rSnap.data().best || 0) : 0;
        const brokeGlobalRecord = prevRecord > 0 && stars > prevRecord;
        if (!rSnap.exists() || stars > prevRecord) {
          tx.set(recordRef, {
            songId,
            mode,
            best: stars,
            holderId: playerId,
            holderUid: uid,
            holderName: playerName,
            achievedAt,
            updatedAt: serverTimestamp()
          });
        }

        return { duplicate: false, record: brokeGlobalRecord, previous: prevRecord, finalName: playerName };
      });

      return { ok: true, ...outcome };
    } catch (err) {
      return { ok: false, retry: true, error: err?.code || 'unknown' };
    }
  }
}
