/**
 * AYO GERAK! — BillBot Kids Interactive Movement & Song Data
 * Official @BillBotKids YouTube videos (excluding "Bila Hatimu Senang"),
 * with real song-synced movement cues:
 *   - dance     : Gerak aktif / lari di tempat / menari bebas
 *   - freeze    : DIAM SEPERTI PATUNG! / LAMPU MERAH STOP! (detects stillness)
 *   - jump      : Lompat / angkat kedua tangan tinggi (detects upper zone)
 *   - wave      : Ayun kiri-kanan / tengok kiri-kanan / tepuk (detects sway)
 *   - sing      : Bernyanyi ceria (detects kid vocal / movement fallback)
 *   - chant     : Jawab kuis angka / huruf dengan suara lantang!
 *   - jumbotron : Pose Bintang Ceria untuk foto kenang-kenangan!
 */

export const ARMY_BIASES = [
  { id: 'billy', label: 'BILLY', fullName: 'Billy · Robot Biru', color: '#00B4FF' },
  { id: 'siper', label: 'SI PER', fullName: 'Robot Hijau Si Per', color: '#22C55E' },
  { id: 'roda', label: 'RODA UNGU', fullName: 'Robot Roda Ungu', color: '#8B5CF6' },
  { id: 'anjing', label: 'ANJING PINK', fullName: 'Robot Anjing Pink', color: '#FF4D8D' },
  { id: 'tim', label: 'TIM BILLBOT', fullName: 'Semua Robot BillBot!', color: '#FFB800' }
];

export const PRESET_CONCERTS = [
  {
    id: 'merah-stop-hijau-jalan',
    videoId: '8t9xKb9d7po',
    title: 'Merah Stop, Hijau Jalan!',
    subtitle: 'Lagu Lampu Lalu Lintas · Hati-Hati di Jalan',
    stage: 'Taman Kota BillBot · @BillBotKids',
    channel: 'BillBot Kids Music',
    bpm: 115,
    difficulty: 2,
    diffLabel: 'SERU!',
    durationHint: 144,
    cues: [
      { start: 11, end: 24, type: 'dance', badge: 'AYO JALAN!', headline: 'JALAN DI TROTOAR CERIA!', subtext: 'Ayo berdiri! Jalan di tempat & ayunkan tanganmu mengikuti lagu!' },
      { start: 25, end: 33, type: 'wave', badge: 'KLIK! KLIK!', headline: 'PASANG SABUK & HELM!', subtext: 'Ayunkan tangan kiri-kanan seperti memasang sabuk pengaman & helm!' },
      { start: 45, end: 50, type: 'freeze', badge: 'STOP! DIAM!', headline: 'BERHENTI DULU · JANGAN GERAK!', subtext: 'STOP! Diam seperti patung di depan kamera, jangan lari-larian!' },
      { start: 50, end: 58, type: 'wave', badge: 'TENGOK KIRI-KANAN', headline: 'LIHAT KIRI! LIHAT KANAN!', subtext: 'Gerakkan kepala & tangan ke kiri lalu ke kanan untuk cek jalan aman!' },
      { start: 62, end: 68, type: 'dance', badge: 'ZEBRA CROSS', headline: 'MENYEBERANG PELAN-PELAN!', subtext: 'Melangkah satu-satu dengan ceria di zebra cross!' },
      { start: 75, end: 83, type: 'sing', badge: 'NYANYI BARENG', headline: 'CARI GARIS PUTIH ZEBRA CROSS!', subtext: 'Ikut bernyanyi bersama Billy tentang rambu di jalan!' },
      { start: 87, end: 92, type: 'freeze', badge: 'LAMPU MERAH!', headline: 'MERAH · STOP DIAM PATUNG!', subtext: 'Lampu merah menyala! Jangan bergerak sedikit pun sampai hijau!' },
      { start: 92, end: 96, type: 'wave', badge: 'LAMPU KUNING!', headline: 'KUNING · SIAP-SIAP!', subtext: 'Goyangkan badan pelan-pelan kiri-kanan, bersiap jalan!' },
      { start: 96, end: 101, type: 'dance', badge: 'LAMPU HIJAU!', headline: 'HIJAU · AYO JALAN!', subtext: 'Lampu hijau menyala! Jalan & gerak aktif penuh semangat!' },
      { start: 101, end: 104, type: 'freeze', badge: 'MERAH CEPAT!', headline: 'MERAH · STOP!!', subtext: 'Tantangan cepat! Langsung diam mematung sekarang!' },
      { start: 105, end: 111, type: 'dance', badge: 'HIJAU CEPAT!', headline: 'HIJAU · JALAN! JALAN!', subtext: 'Gerak cepat melangkah ceria mengikuti irama!' },
      { start: 112, end: 117, type: 'freeze', badge: 'STOP! BERHENTI!', headline: 'STOP DULU SEBELUM MENYEBERANG!', subtext: 'Diam mematung dulu ya sebelum melihat kiri dan kanan!' },
      { start: 117, end: 125, type: 'wave', badge: 'TENGOK KIRI-KANAN', headline: 'LIHAT KIRI · KANAN · KIRI LAGI!', subtext: 'Ayunkan badan & tengok kiri-kanan pastikan sudah aman!' },
      { start: 133, end: 141, type: 'jumbotron', badge: 'POSE POLISI CILIK', headline: 'HEBAT BANGET · SENYUM & DADAH!', subtext: 'Tahan pose terbaikmu untuk foto Kartu Bintang BillBot!' }
    ]
  },
  {
    id: 'tarian-patung',
    videoId: 'c6rArLwZBLo',
    title: 'Tarian Patung (Freeze Dance)',
    subtitle: 'Jangan Gerak Saat Musik Berhenti!',
    stage: 'Panggung Robot · @BillBotKids',
    channel: 'BillBot Kids Music',
    bpm: 120,
    difficulty: 3,
    diffLabel: 'TANTANGAN!',
    durationHint: 203,
    cues: [
      { start: 6, end: 22, type: 'dance', badge: 'MENARI BEBAS!', headline: 'AYO MENARI BERSAMA BILLY!', subtext: 'Gerakkan seluruh badan & tanganmu bebas mengikuti musik!' },
      { start: 23, end: 31, type: 'freeze', badge: 'PATUNG! 🧊', headline: 'STOP! DIAM SEPERTI PATUNG!', subtext: 'Musik berhenti! Jangan bergerak sedikit pun di depan kamera!' },
      { start: 33, end: 52, type: 'wave', badge: 'GOYANG ROBOT', headline: 'AYUN TANGAN KIRI & KANAN!', subtext: 'Goyangkan kedua tangan ke kiri dan kanan seperti robot lucu!' },
      { start: 53, end: 62, type: 'freeze', badge: 'PATUNG! 🧊', headline: '1, 2, 3... JADI PATUNG!', subtext: 'Tahan pose lucumu! Diam total biar dapat bintang SUPER!' },
      { start: 64, end: 84, type: 'jump', badge: 'LOMPAT CERIA!', headline: 'LOMPAT & ANGKAT TANGAN TINGGI!', subtext: 'Angkat kedua tangan ke atas kamera dan lompat bersama Si Per!' },
      { start: 85, end: 94, type: 'freeze', badge: 'PATUNG TINGGI! 🧊', headline: 'BEKU! JANGAN GERAK!', subtext: 'Tahan badanmu diam seperti patung robot!' },
      { start: 96, end: 105, type: 'jumbotron', badge: 'FOTO PATUNG LUCU', headline: 'POSE ROBOT PALING LUCU!', subtext: 'Senyum lebar & tahan pose terbaikmu dalam 3-2-1!' },
      { start: 108, end: 128, type: 'dance', badge: 'TARI CEPAT!', headline: 'MENARI LEBIH SEMANGAT!', subtext: 'Gerak aktif ke mana saja bareng Billy dan teman-teman!' },
      { start: 129, end: 138, type: 'freeze', badge: 'PATUNG SUPER! 🧊', headline: 'DIAM TOTAL SEKARANG!', subtext: 'Siapa yang paling bisa diam tanpa goyang?!' },
      { start: 140, end: 162, type: 'jump', badge: 'PESTA ROBOT!', headline: 'LOMPAT & GOYANG BEBAS!', subtext: 'Tantangan terakhir! Lompat dan angkat tangan tinggi-tinggi!' },
      { start: 163, end: 173, type: 'freeze', badge: 'PATUNG TERAKHIR!', headline: 'STOP! PATUNG JUARA!', subtext: 'Tahan diam terakhir untuk merebut gelar Juara Patung!' },
      { start: 180, end: 190, type: 'jumbotron', badge: 'FOTO JUARA!', headline: 'POSE BINTANG BILLBOT!', subtext: 'Berikan senyum & lambaian terbaikmu untuk Kartu Bintang!' }
    ]
  },
  {
    id: 'lompat-hitung',
    videoId: 'lreqRpyTBT4',
    title: 'Lompat Hitung 1–10',
    subtitle: 'Belajar Berhitung Sambil Lompat Dance',
    stage: 'Arena Angka Neon · @BillBotKids',
    channel: 'BillBot Kids Music',
    bpm: 122,
    difficulty: 3,
    diffLabel: 'AKTIF!',
    durationHint: 194,
    cues: [
      { start: 4, end: 16, type: 'dance', badge: 'PEMANASAN!', headline: 'LARI DI TEMPAT BERSAMA ANJING PINK!', subtext: 'Ayo pemanasan dulu! Lari-lari kecil di tempat sambil tersenyum!' },
      { start: 16, end: 31, type: 'wave', badge: 'REL ANGKA 1–10', headline: 'ANGKAT TANGAN & GOYANG SAMPING!', subtext: 'Ayunkan tangan kiri & kanan sambil menghitung 1 sampai 10!' },
      { start: 31, end: 53, type: 'jump', badge: 'LOMPAT HITUNG!', headline: 'LOMPAT TINGGI BERSAMA BILLY!', subtext: 'Angkat tangan ke atas & lompat gembira di setiap hitungan!' },
      { start: 54, end: 74, type: 'chant', badge: 'KUIS ANGKA!', headline: '1, 2, 3... ANGKA BERAPA?! EMPAT!', subtext: 'Sebutkan "EMPAT!" dengan suara lantang ke mikrofon atau tepuk tangan!' },
      { start: 77, end: 100, type: 'jump', badge: 'HITUNG MUNDUR!', headline: 'LANGKAH CEPAT & LOMPAT!', subtext: 'Bersiap... lalu lompat tinggi saat musik kembali ceria!' },
      { start: 101, end: 125, type: 'chant', badge: 'KUIS ANGKA 2!', headline: '6, 7... ANGKA BERAPA?! DELAPAN!', subtext: 'Teriak "DELAPAN!" keras-keras untuk membuka balok misteri!' },
      { start: 130, end: 145, type: 'jump', badge: 'SEPULUH JARI!', headline: 'ANGKAT 10 JARI TINGGI-TINGGI!', subtext: 'Rentangkan kedua tangan tinggi di atas kepala & hitung sampai SEPULUH!' },
      { start: 146, end: 171, type: 'jump', badge: 'PESTA ANGKA!', headline: 'LOMPAT BERSAMA SEMUA ROBOT!', subtext: 'Semua angka melompat! Ayo lompat & gerak penuh energi!' },
      { start: 175, end: 185, type: 'jumbotron', badge: 'POSE JUARA!', headline: 'TEPUK HEBAT & SENYUM CERIA!', subtext: 'Tahan pose tangan 10 jari atau peace sign untuk foto akhir!' }
    ]
  },
  {
    id: 'lagu-abc',
    videoId: '62b0lJre6HE',
    title: 'Lagu ABC A–Z Sambil Menari',
    subtitle: 'Belajar Huruf A–Z Bahasa Indonesia',
    stage: 'Taman Alfabet · @BillBotKids',
    channel: 'BillBot Kids Music',
    bpm: 118,
    difficulty: 2,
    diffLabel: 'CERIA!',
    durationHint: 225,
    cues: [
      { start: 6, end: 22, type: 'dance', badge: 'AYO BERGERAK!', headline: 'SIAPKAN LANGKAH · PETUALANGAN ABC!', subtext: 'Ayo melangkah di tempat dan gerak ceria menyambut huruf A–Z!' },
      { start: 24, end: 48, type: 'sing', badge: 'HURUF A–H', headline: 'NYANYI A, B, C, D, E, F, G, H!', subtext: 'Ikut bernyanyi huruf A sampai H dengan suara ceria!' },
      { start: 52, end: 72, type: 'wave', badge: 'GOYANG ALFABET', headline: 'AYUN TANGAN IKUTI IRAMA!', subtext: 'Ayunkan kedua tangan kiri dan kanan bersama 4 robot BillBot!' },
      { start: 76, end: 85, type: 'jumbotron', badge: 'POSE ALFABET!', headline: 'POSE HURUF FAVORITMU!', subtext: 'Buat pose paling lucu & ceria dalam hitungan 3-2-1!' },
      { start: 90, end: 118, type: 'sing', badge: 'HURUF I–P', headline: 'NYANYI I, J, K, L, M, N, O, P!', subtext: 'Terus bernyanyi dan gerak semangat bersama Billy!' },
      { start: 122, end: 146, type: 'jump', badge: 'LOMPAT SEMANGAT!', headline: 'LOMPAT TINGGI · HURUF Q–Z!', subtext: 'Angkat kedua tangan tinggi-tinggi & lompat menyambut Q sampai Z!' },
      { start: 152, end: 178, type: 'chant', badge: 'SORAK A–Z!', headline: 'DARI A SAMPAI Z · KITA BISA!', subtext: 'Teriak "YES! KITA BISA!" dengan lantang & penuh semangat!' },
      { start: 182, end: 204, type: 'wave', badge: 'MENARI BERSAMA', headline: 'GOYANG CERIA PENUTUP!', subtext: 'Ayunkan tangan kiri-kanan merayakan semua huruf A–Z!' },
      { start: 208, end: 217, type: 'jumbotron', badge: 'FOTO BINTANG!', headline: 'JUARA ALFABET BILLBOT!', subtext: 'Senyum lebar untuk Kartu Bintang Ayo Gerak-mu!' }
    ]
  }
];

export function getYouTubeThumbUrl(videoId) {
  return `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`;
}

export function parseYouTubeVideoId(rawInput) {
  const input = (rawInput || '').trim();
  if (!input) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(input)) return input;

  try {
    const url = new URL(input.startsWith('http') ? input : `https://${input}`);
    const host = url.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = url.pathname.split('/').filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com' || host === 'youtube-nocookie.com') {
      const vParam = url.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) return vParam;
      const segments = url.pathname.split('/').filter(Boolean);
      const markerIdx = segments.findIndex((s) => ['embed', 'live', 'shorts', 'v'].includes(s));
      if (markerIdx !== -1 && segments[markerIdx + 1] && /^[a-zA-Z0-9_-]{11}$/.test(segments[markerIdx + 1])) {
        return segments[markerIdx + 1];
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function generateDynamicCues(durationSec) {
  const total = Math.max(60, Math.min(durationSec || 180, 900));
  const templates = [
    { type: 'dance', badge: 'AYO GERAK!', headline: 'MENARI CERIA BERSAMA BILLY!', subtext: 'Gerakkan tangan dan badanmu bebas mengikuti musik!' },
    { type: 'wave', badge: 'AYUN TANGAN', headline: 'GOYANG KIRI & KANAN!', subtext: 'Ayunkan tangan ke kiri dan ke kanan secara kompak!' },
    { type: 'jump', badge: 'LOMPAT TINGGI!', headline: 'ANGKAT TANGAN & LOMPAT!', subtext: 'Angkat kedua tangan tinggi di zona atas kamera!' },
    { type: 'freeze', badge: 'PATUNG! 🧊', headline: 'STOP! DIAM SEPERTI PATUNG!', subtext: 'Tahan badanmu diam tidak bergerak selama beberapa detik!' },
    { type: 'sing', badge: 'NYANYI CERIA', headline: 'AYO BERNYANYI BERSAMA!', subtext: 'Keluarkan suara ceriamu ikut menyanyikan lagunya!' },
    { type: 'jumbotron', badge: 'FOTO BINTANG!', headline: 'SENYUM & POSE LUCU!', subtext: 'Tahan pose terbaikmu untuk Kartu Bintang Ayo Gerak!' }
  ];

  const cues = [];
  const count = Math.min(templates.length, Math.max(4, Math.floor(total / 25)));
  const usableStart = 8;
  const usableEnd = Math.max(usableStart + 30, total - 10);
  const step = (usableEnd - usableStart) / count;

  for (let i = 0; i < count; i++) {
    const tpl = templates[i % templates.length];
    const start = Math.round(usableStart + i * step);
    const len = tpl.type === 'jumbotron' ? 8 : tpl.type === 'freeze' ? 7 : Math.min(16, Math.max(10, Math.round(step * 0.62)));
    cues.push({
      start,
      end: Math.min(Math.round(total - 2), start + len),
      ...tpl
    });
  }
  return cues;
}

/**
 * Positive, kid-friendly Star Rank Grade from 0..100 score.
 */
export function getRankGrade(score) {
  if (score >= 92) return { grade: 'S+', label: 'BINTANG SUPER · JUARA BILLBOT!', color: '#FF4D8D' };
  if (score >= 80) return { grade: 'S', label: 'HEBAT SEKALI · JAGOAN GERAK!', color: '#00B4FF' };
  if (score >= 65) return { grade: 'A', label: 'KEREN! · PENARI ROBOT PINTAR!', color: '#FFB800' };
  if (score >= 45) return { grade: 'B', label: 'ASIK! · TEMAN BAIK BILLY!', color: '#22C55E' };
  if (score >= 20) return { grade: 'C', label: 'SEMANGAT! · ADIK CERIA AKTIF!', color: '#8B5CF6' };
  return { grade: '★', label: 'AYO COBA LAGI · PEMANASAN SERU!', color: '#FF7A00' };
}

export function evaluateArmyTier(totalScore, breakdown) {
  const rank = getRankGrade(totalScore);
  let title;
  let quote;

  if (totalScore >= 92) {
    title = 'JUARA BINTANG BILLBOT!';
    quote = 'Bip bip! WOW HEBAT SEKALI! Gerakan, patung, lompatan, dan nyanyianmu super kompak bersama Billy dan teman-teman robot!';
  } else if (totalScore >= 80) {
    title = 'JAGOAN GERAK CERIA!';
    quote = 'Keren banget! Kamu aktif bergerak, cepat tanggap saat berhenti, dan semangat bernyanyi sepanjang lagu!';
  } else if (totalScore >= 65) {
    title = 'PENARI ROBOT PINTAR!';
    quote = 'Bagus sekali! Kamu sudah mengikuti gerakan Billy dengan asik. Yuk main satu lagu lagi untuk dapat Bintang Super!';
  } else if (totalScore >= 45) {
    title = 'TEMAN BAIK BILLY!';
    quote = 'Asik! Gerakanmu sudah mulai kompak. Coba lompat lebih tinggi dan diam saat lampu merah/patung ya!';
  } else if (totalScore >= 20) {
    title = 'ADIK CERIA AKTIF!';
    quote = 'Semangat terus ya! Ikuti gambar gerakan di kiri bawah supaya bintangmu makin banyak!';
  } else {
    title = 'PEMANASAN SERU!';
    quote = 'Halo teman baru Billy! Yuk berdiri di depan kamera lalu gerak, lompat, dan bernyanyi bersama!';
  }

  const { motion, mission, vocal, combo } = breakdown;
  let persona = 'BINTANG SERBA BISA';
  if (totalScore < 20) {
    persona = 'TEMAN BARU BILLY';
  } else if (vocal >= motion + 12 && vocal >= mission + 8) {
    persona = 'PENYANYI CILIK CERIA';
  } else if (motion >= vocal + 12 && motion >= 55) {
    persona = 'JAGOAN LOMPAT & TARI';
  } else if (mission >= 70 && mission >= motion) {
    persona = 'PATUNG & MISI SUPER';
  } else if (combo >= 70) {
    persona = 'ENERGI ROBOT PENUH';
  }

  return { ...rank, title, quote, persona };
}
