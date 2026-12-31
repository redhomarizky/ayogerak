// Times are seconds on each final BillBotKids video, including opening logos.
// The next entry ends the previous instruction.
const street = [
  [0,'rest','Siap jalan?','Dengarkan Billy dulu.'],
  [11.18,'dance','Bersiap!','Tiga, dua, satu…'],
  [15.6,'walk','Jalan di tempat!','Ayun lengan seperti di trotoar.'],
  [20.86,'walk','Gandeng tangan!','Sambil melangkah di tempat.'],
  [25.01,'dance','Klik, klik!','Pura-pura pasang sabuk.'],
  [28.67,'jump','Pakai helm!','Tangan ke kepala, lalu turun.'],
  [33.21,'walk','Jalan pelan!','Langkah kecil di tempat.'],
  [41.71,'dance','Hati-hati!','Goyang sambil bersiap.'],
  [45.26,'freeze','Stop!','Diam di tempat.'],
  [50.03,'look','Lihat kiri!','Tengok pelan.'],
  [52.1,'look','Lihat kanan!','Tengok pelan.'],
  [54.15,'look','Kiri lagi!','Sudah aman?'],
  [58.4,'dance','Hati-hati!','Ayun tangan pelan.'],
  [62.59,'walk','Menyeberang!','Jalan di tempat bersama Billy.'],
  [66.8,'chant','Tin, tin!','Pura-pura tekan klakson.'],
  [70.89,'walk','Mundur sedikit!','Tarik kaki ke belakang di tempat.'],
  [75.04,'dance','Garis putih!','Tunjuk zebra cross.'],
  [79.24,'walk','Satu per satu!','Langkahkan kaki perlahan.'],
  [83.45,'dance','Lihat warnanya!','Goyang pelan, siap berhenti.'],
  [87.76,'freeze','Merah, stop!','Diam seperti patung.'],
  [91.65,'dance','Kuning, siap!','Tekuk lutut sedikit.'],
  [95.92,'walk','Hijau, jalan!','Percepat langkah di tempat.'],
  [101.74,'freeze','Merah, stop!','Tahan sebentar.'],
  [103.42,'dance','Kuning, siap!','Tekuk lutut sedikit.'],
  [104.79,'walk','Hijau, jalan!','Ayo jalan di tempat!'],
  [108.49,'dance','Hati-hati!','Siap berhenti.'],
  [112.04,'freeze','Stop!','Jangan bergerak dulu.'],
  [116.81,'look','Lihat kiri!','Tengok pelan.'],
  [118.88,'look','Lihat kanan!','Tengok pelan.'],
  [120.93,'look','Kiri lagi!','Sudah aman?'],
  [125.18,'dance','Hati-hati!','Ayun lengan pelan.'],
  [129.37,'walk','Menyeberang!','Langkah kecil di tempat.'],
  [134.41,'clap','Tepuk tangan!','Hebat sekali!'],
  [139.88,'wave','Dadah!','Lambaikan tangan.']
];

const statue = [
  [0,'dance','Ayo pemanasan!'],[5.55,'turn'],[7.7,'wave','Sapa Billy!'],[11.4,'dance','Ayun lengan!'],
  [13.2,'jump'],[15.22,'dance'],[18.2,'wave','Geser kanan kiri!'],[22.7,'dance'],[25.45,'step'],
  [30.4,'dance'],[32.82,'turn'],[36.9,'dance','Goyang bahu!'],[40.9,'jump','Angkat tangan!'],[43.8,'dance','Siap berhenti!'],
  [45.475,'freeze'],[47.475,'jump'],[50.9,'step'],[55.5,'jump'],[58.5,'turn'],[62.5,'jump'],
  [66.2,'dance','Goyang pinggul!'],[70.4,'dance'],[74.3,'wave','Ayun lengan!'],
  [79.101,'freeze'],[81.101,'wave','Kanan dan kiri!'],[86,'dance'],[91.3,'step'],[96.3,'dance'],
  [98.7,'turn'],[102.7,'dance','Goyang bahu!'],[106.8,'jump','Angkat tangan!'],[109.7,'dance','Siap berhenti!'],
  [111.349,'freeze'],[113.349,'dance','Goyang cepat!'],[116.9,'jump'],[119.4,'turn'],
  [120.849,'freeze'],[122.849,'dance','Goyang lagi!'],[126.1,'turn'],[128.65,'jump'],
  [130.349,'freeze'],[132.349,'jump'],[139.6,'dance'],[142.58,'wave','Geser kanan kiri!'],
  [147.2,'dance'],[149.85,'step'],[154.78,'dance'],[157.2,'turn'],[161.2,'dance','Goyang bahu!'],
  [165.3,'jump','Angkat tangan!'],[168,'jump','Lompat kecil!'],[171.45,'step'],[175.94,'jump'],
  [179,'turn'],[183,'jump'],[186.52,'dance','Goyang pinggul!'],[191,'dance'],[194.85,'wave','Ayun lengan!'],
  [198.55,'jumbotron','Pose terakhir!']
];

// Production sheet, 126 bpm. Each letter starts on its own beat.
const letters = [
  [64,'jump','Angkat tangan!'],[72,'turn','Berputar!'],[80,'clap','Tepuk tangan!'],
  [88,'dance','Dorong ke depan!'],[96,'dance','Goyang bahu!'],[100,'dance','Ikuti irama!'],
  [104,'dance','Goyang pinggul!'],[112,'stomp','Hentakkan kaki!'],[120,'wave','Kanan dan kiri!'],
  [128,'walk','Jalan di tempat!'],[136,'dance','Kepakkan sayap!'],[144,'jump','Lompat tinggi!'],
  [152,'step','Maju dan mundur!'],[160,'dance','Ayo menari!'],[240,'wave','Oleng kanan kiri!'],
  [248,'dance','Putar tangan!'],[256,'dance','Gaya lucu!'],[264,'dance','Rentangkan tangan!'],
  [272,'dance','Senyum manis!','Senyum sambil goyang.'],[280,'jump','Tepuk di atas!','Tepuk di atas, lalu turunkan.'],
  [288,'jump','Lompat lagi!'],[296,'dance','Dua jari!','Goyangkan dua jari.'],
  [304,'dance','Goyang ke bawah!'],[312,'dance','Silangkan tangan!'],
  [320,'jump','Lompat tinggi!'],[328,'wave','Zig-zag!']
];
const beat = n => 11.96+n*60/126;
const abc = [
  [0,'wave','Halo teman!'],[4,'dance','Pemanasan!'],[8,'dance','Siap hitung!'],
  ...letters.map(([n,type,label,tip],i)=>[beat(n),type,String.fromCharCode(65+i)+' · '+label,tip]),
  ...[0,176,344].flatMap(n=>[
    [beat(n),'sing','A sampai G!'],[beat(n+6.6),'wave','Ayun lengan!'],
    [beat(n+16),'sing','H sampai N!'],[beat(n+22.6),'walk','Langkah kecil!'],
    [beat(n+32),'sing','O sampai U!'],[beat(n+38.6),'jump','Lompat kecil!'],
    [beat(n+48),'sing','V sampai Z!'],[beat(n+54.6),'dance','Goyang bersama!']
  ]),
  [205.6,'clap','Kita berhasil!'],[210,'dance','Goyang pelan!'],[215,'wave','Dadah!']
].sort((a,b)=>a[0]-b[0]);

// Final edit, including the opening and end cards.
const numbers = [
  [0,'rest','Siap hitung?'],[3,'wave','Sapa Billy!'],[5,'walk'],[10,'walk','Lari di tempat!'],
  [19.6,'jump','Tangan ke atas!'],[23,'wave','Miring kiri kanan!'],[26.85,'stomp'],[30.65,'dance','Rentangkan tangan!'],
  [34,'jump','Buka dan rapat!','Angkat dan turunkan lengan dua kali.'],[38,'turn'],[42,'stomp'],
  [46,'clap'],[50,'dance','Joget bebas!'],[57.75,'freeze'],[60,'walk'],
  [64,'walk','Tebak angkanya!','Tetap jalan di tempat.'],[70,'chant','Setelah tiga?'],
  [76,'chant','Empat!'],[78,'jump','Tos ke layar!','Tos dari tempatmu, lalu turunkan.'],
  [81,'walk'],[84,'dance','Siap lompat?','Tekuk lutut perlahan.'],[88.55,'jump','Buka dan rapat!'],
  [92.6,'turn'],[96,'stomp'],[100,'dance','Joget bebas!'],[104.5,'freeze'],[107,'walk'],
  [111,'walk','Tebak lagi!','Jalan sambil mencari angka.'],[121,'chant','Antara 7 dan 9?'],
  [127,'chant','Delapan!'],[130,'clap','Kamu jago!'],[134,'walk','Tebakan terakhir!'],
  [140.8,'dance','Hitung jarimu!','Buka jari satu per satu.'],[146,'chant','Sepuluh!'],
  [148.7,'jump','Buka dan rapat!'],[152.6,'turn'],[156,'stomp'],[160,'clap'],
  [165,'dance','Siap lompat?','Tekuk lutut perlahan.'],[168,'jump','Lompat bintang!'],
  [171,'dance','Joget bebas!'],[175.6,'jump','Tarik napas…','Angkat lengan perlahan.'],
  [179.5,'dance','Buang napas…','Turunkan kedua lengan.'],[183,'clap'],[186,'wave','Sampai jumpa!'],
  [189,'rest','Hebat sekali!','Sebentar lagi selesai.']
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
    timeline: street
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
    timeline: statue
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
    durationHint: 193,
    timeline: numbers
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
    durationHint: 224,
    timeline: abc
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
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null;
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


