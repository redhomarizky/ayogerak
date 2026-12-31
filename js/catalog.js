import {PRESET_CONCERTS, parseYouTubeVideoId} from './songs.js';

export const references = [
  ['BillBot Kids Music', 'BillBotKids'], ['Danny Go!', 'DannyGo'],
  ['Scratch Garden', 'ScratchGarden'], ['Yoga Guppy', 'yogaguppy'], ['The Kiboomers', 'thekiboomers']
];

const [stop, statue, jump, letters] = PRESET_CONCERTS;
// References and movement concepts from section 02 of the owner's dance guide.
// Keep each cover index stable if the order of this list is changed.
function guided(song, cover, title, level) {
  return {...song,cover,title,level,routine:'guided'};
}
function follow(videoId, cover, title, channel, level, durationHint) {
  return {videoId,cover,title,channel,level,durationHint,routine:'follow'};
}
export const initial = [
  guided(statue, 0, 'Tarian Patung', 1),
  follow('UqrHmWbQvYM', 1, 'The Floor Is Lava 2', 'Danny Go!', 2, 229),
  follow('A1vdKfXlB_g', 2, 'The Dance Freeze Song', 'Scratch Garden', 1, 272),
  guided(jump, 3, 'Lompat Hitung 1–10', 2),
  follow('A2CjvqsptiU', 4, 'Yoga Freeze Dance', 'Yoga Guppy', 0, 198),
  guided(stop, 5, 'Merah Stop, Hijau Jalan!', 0),
  follow('q-6g_viAcIk', 6, 'Color Dance Game', 'Danny Go!', 1, 229),
  guided(letters, 7, 'Lagu ABC A–Z', 0)
];
export const levels = ['Santai','Sedang','Aktif'];
export const routines = {follow:'Ikuti pemandu di video',mix:'Campuran',calm:'Gerak santai',freeze:'Tarian patung',guided:'Panduan khusus'};
export const keyOf = song => song.videoId || song.id;
export function sanitize(data) {
  if(typeof data?.videoId !== 'string' || !/^[a-zA-Z0-9_-]{11}$/.test(data.videoId)) return null;
  const routine = ['follow','mix','calm','freeze'].includes(data.routine) ? data.routine : 'follow';
  return {videoId:data.videoId, title:String(data.title || 'Lagu baru').slice(0,100),
    channel:String(data.channel || 'YouTube').slice(0,65),routine,level:routine === 'calm' ? 0 : 1};
}

export const read = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem('ayo2.'+key)) ?? fallback; } catch { return fallback; }
};
export function save(key, value){
  try { localStorage.setItem('ayo2.'+key,JSON.stringify(value)); return true; } catch { return false; }
}
export const time = seconds => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2,'0');
export function parseList(raw){
  const ids = raw.trim().split(/\s+/).map(parseYouTubeVideoId);
  if (ids.some(id => !id)) throw Error('Gunakan tautan video YouTube, Shorts, atau youtu.be. Tempel satu video per baris.');
  if (ids.length > 20) throw Error('Masukkan paling banyak 20 tautan sekali tambah.');
  return [...new Set(ids)];
}

export async function metadata(id) {
  const url = new URL('https://www.youtube.com/oembed');
  url.searchParams.set('url','https://www.youtube.com/watch?v='+id);
  url.searchParams.set('format','json');
  const ctrl = new AbortController();
  const timeout = setTimeout(()=>ctrl.abort(),4500);
  try {
    const r = await fetch(url, {signal:ctrl.signal,credentials:'omit'});
    if (r.ok) {
      const item = await r.json();
      return {title:item.title,channel:item.author_name};
    }
  } catch { /* Users can fill in metadata if oEmbed is unavailable. */ }
  finally {clearTimeout(timeout);}
  return {};
}

const moves = {
  dance:['Ayo menari!', 'Goyangkan badan di tempat.'],
  walk:['Jalan di tempat!', 'Langkahkan kaki bergantian.'],
  wave:['Ayun tangan!', 'Ke kiri, lalu ke kanan.'],
  jump:['Tangan ke atas!', 'Boleh sambil lompat kecil.'],
  freeze:['Jadi patung!', 'Tahan posenya.'],
  sing:['Ayo nyanyi!', 'Nyanyi sambil bergoyang.'],
  chant:['Jawab, yuk!', 'Boleh sambil bertepuk tangan.'],
  jumbotron:['Pose bintang!', 'Rentangkan tangan dan senyum!'],
  follow:['Ikuti videonya!', 'Ikuti gerak dan jeda pemandu.'],
  calm:['Ayun pelan!', 'Boleh sambil duduk.']
};

export function plan(song, seconds) {
  const end = Number.isFinite(seconds) && seconds > 0 ? seconds : 180;
  const cues = [];
  function put(start, finish, type, custom) {
    if (start >= end || start >= finish) return;
    const [label,tip] = moves[type];
    cues.push({start,end:Math.min(end,finish),type,label,tip,...custom});
  }
  if (song.cues) {
    let previous = 0;
    for (const cue of song.cues) {
      if (cue.start > previous) {
        const last = cues.at(-1);
        if (last && cue.start - previous < 3 && last.type !== 'freeze') {
          last.end = Math.min(end, cue.start);
        } else put(previous,cue.start,'dance', {label: previous ? 'Menari lagi!' : 'Pemanasan!'});
      }
      const kind = cue.type === 'dance' && song.id === stop.id ? 'walk' : cue.type;
      let text;
      if (cue.type === 'chant') text={tip:cue.headline.replaceAll('!','').toLowerCase()};
      if (song.id === stop.id && cue.type === 'freeze') text={label:'Merah, berhenti!',tip:'Tahan seperti patung.'};
      if (song.id === stop.id && cue.start === 50) text={label:'Tengok kanan kiri!',tip:'Ayunkan tangan perlahan.'};
      if (song.id === stop.id && cue.start === 96) text={label:'Hijau, jalan!',tip:'Langkahkan kaki di tempat.'};
      if (song.id === letters.id && cue.type === 'sing') text={tip:cue.start < 50?'A sampai H!':'I sampai P!'};
      if (song.id === jump.id && cue.start === 130) text={label:'Sepuluh jari!',tip:'Angkat tangan tinggi-tinggi.'};
      put(cue.start,cue.end,kind,text);
      previous = cue.end;
    }
    put(previous,end,'dance',{label:'Hebat!',tip:'Goyang pelan sampai selesai.'});
  } else {
    const sequence = {
      follow:['follow'],mix:['dance','wave','jump','freeze','dance','sing','jump','wave'],
      calm:['calm','dance','wave','jumbotron'],freeze:['dance','freeze','wave','freeze']
    }[song.routine] || ['follow'];
    let start = 0;
    for (let i=0; start < end; i++){
      const type = sequence[i%sequence.length];
      let finish = start + (type === 'freeze' ? 5 : type === 'jumbotron' ? 6 : 12);
      if(end - finish < 3) finish = end;
      put(start,finish,type);
      start = finish;
    }
  }
  return cues;
}

export function matched(type, sensor) {
  if(!sensor.hasCamera || !sensor.prevLuma || sensor.videoEl.readyState < 2) return false;
  const m = sensor.metrics;
  if(type === 'freeze' || type === 'jumbotron') return m.isFrozen;
  if(type === 'jump') return m.isHandsUp;
  if(type === 'wave' || type === 'calm') return m.isWaving || m.leftZoneEnergy > 18 || m.rightZoneEnergy > 18;
  if(type === 'sing' || type === 'chant') return m.isSinging || m.motionEnergy >= 12;
  return m.motionEnergy >= 12;
}

