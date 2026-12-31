import {icon, decorate, robot} from './icons.js';
import {initial, levels, keyOf, time, routines, references, read, save, sanitize, parseList, metadata, plan, matched} from './catalog.js';
import {ConcertSensorEngine} from './sensors.js';
import {ConcertRoomManager, sanitizeRoomCode} from './room.js';
import {ConcertAuraEngine} from './crowd-aura.js';
import {openPlayer} from './player.js';

const $ = id => document.getElementById(id);
const modal = $('modal');
const logo = './assets/billbot.png';
const storeList = key => {
  const data = read(key, []);
  return Array.isArray(data) ? data : [];
};
let own = storeList('songs').map(sanitize).filter(Boolean);
const favorites = new Set(storeList('likes'));
const records = read('records',{});
const prefs = {sound:true, privacy:true, character:'billy', name:'Bintang', ...read('prefs', {})};
let camera = false, mic = false;
let total = Number(read('stars',0)) || 0;
let channel = '', likedOnly = false, visible = [], publicSongs = [], session = null;
let toastTimer, beforeClose = null;

function toast(message) {
  clearTimeout(toastTimer);
  $('toast').textContent = message;
  $('toast').hidden = false;
  toastTimer = setTimeout(()=>$('toast').hidden = true,3200);
}
function dialog(title, template) {
  beforeClose = null;
  $('dialogTitle').textContent = title;
  if(typeof template === 'string') $('content').innerHTML = template;
  else $('content').replaceChildren(template.content.cloneNode(true));
  decorate($('content'));
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function dismiss() {
  beforeClose?.();
  beforeClose = null;
  modal.close();
  $('content').replaceChildren();
}
$('close').onclick = dismiss;
modal.oncancel = e => { e.preventDefault(); dismiss(); };
modal.onclick = e => {
  if(e.target !== modal) return;
  const rect = modal.getBoundingClientRect();
  if (e.clientX<rect.left || e.clientX>rect.right || e.clientY<rect.top || e.clientY>rect.bottom) dismiss();
};
function option(id, symbol, label, note, checked){
  return `<label class="option">${icon(symbol)}<span>${label}<small>${note}</small></span><input type="checkbox" id="${id}" ${checked?'checked':''}></label>`;
}
const button = (id, name, symbol='play', style='primary') => `<button class="btn ${style}" id="${id}">${icon(symbol)}${name}</button>`;
function download(url, name){
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
}
const songs = () => [...own,...initial,...publicSongs];
function saveLibrary() {
  save('likes',[...favorites].filter(id=>!id.startsWith('local:')));
  return save('songs',own.filter(s=>!s.file));
}
function artwork(node,song) {
  const n = song.cover ?? (song.routine === 'calm' ? 4 : song.routine === 'freeze' ? 0 : 2);
  node.dataset.cover = n % 4;
  if(n >= 4) node.querySelector('.art').style.backgroundImage='url(./assets/dance.webp)';
}
function render(){
  $('total').textContent = total;
  $('stars').setAttribute('aria-label','Bintangku, '+total+' bintang');
  $('shelf').textContent = likedOnly ? 'Lagu Favorit' : 'Pilih Lagu';
  for (const [id,selected] of [['favorites',likedOnly],['home',!likedOnly]]){
    if(selected) $(id).setAttribute('aria-current','page');
    else $(id).removeAttribute('aria-current');
  }
  const base = songs().filter(song=>!likedOnly || favorites.has(keyOf(song)));
  const groups = ['',...new Set(base.map(s=>s.channel))];
  if(!groups.includes(channel)) channel = '';
  $('channels').hidden = groups.length <= 2;
  $('channels').replaceChildren(...groups.map(name=>{
    const el = document.createElement('button');
    el.textContent = name || 'Semua Channel';
    el.setAttribute('aria-pressed',String(channel === name));
    el.onclick = () => {
      channel=name;
      const offset=$('channels').scrollLeft;
      render();
      $('channels').scrollLeft=offset;
      $('channels').querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
    };
    return el;
  }));
  const q = $('query').value.trim().toLowerCase();
  visible = base.filter(s=>(!channel || s.channel === channel) && (s.title+' '+s.channel).toLowerCase().includes(q));
  $('empty').hidden = !!visible.length;
  $('emptyTitle').textContent = !base.length ? 'Belum ada favorit' : 'Lagu tidak ditemukan';
  $('emptyText').textContent = !base.length ? 'Tekan ikon hati pada lagu yang kamu suka.' : 'Coba judul, channel, atau kata lain.';
  $('cards').replaceChildren(...visible.map(song=>{
    const id=keyOf(song);
    const card=$('songCard').content.firstElementChild.cloneNode(true);
    const find = selector => card.querySelector(selector);
    decorate(card);
    artwork(card,song);
    card.dataset.level=song.level;
    find('strong').textContent=song.title;
    find('.author').textContent=song.channel;
    const duration = records[id]?.duration || song.durationHint;
    find('.duration').textContent = duration ? time(duration) : song.file ? 'Lokal' : 'YouTube';
    find('.difficulty span').textContent=levels[song.level];
    const pick=find('.pick');
    pick.title=song.title;
    pick.onclick=()=>prepare(song);
    const heart=find('.love');
    function sync(){
      heart.setAttribute('aria-pressed',String(favorites.has(id)));
      heart.setAttribute('aria-label',(favorites.has(id)?'Hapus dari favorit, ':'Jadikan favorit, ')+song.title);
    }
    sync();
    heart.onclick=()=>{
      if(favorites.has(id)) favorites.delete(id); else favorites.add(id);
      saveLibrary();
      if(likedOnly) render(); else sync();
    };
    if(own.includes(song)){
      find('.remove').hidden=false;
      find('.remove').onclick=()=>{
        dialog('Hapus lagu?',`<div class="stack"><p id="removeTitle"></p>${button('cancel','Batal','back','soft')}<button id="confirm" class="danger">Hapus dari perangkat ini</button></div>`);
        $('removeTitle').textContent=song.title;
        $('cancel').onclick=dismiss;
        $('confirm').onclick=()=>{
          if(song.file) URL.revokeObjectURL(song.file);
          own=own.filter(s=>s!==song);
          favorites.delete(id);
          saveLibrary();
          render();
          dismiss();
        };
      };
    }
    return card;
  }));
}

function selectPage(favorite=false) {
  likedOnly=favorite; channel=''; $('query').value=''; render();
}
$('home').onclick=$('all').onclick=()=>selectPage();
$('favorites').onclick=()=>selectPage(true);
$('query').oninput=render;
$('quick').onclick=()=>{
  if(!visible.length) {selectPage();return;}
  prepare(visible[0]);
};
document.querySelector('.brand').onclick=e=>{e.preventDefault();selectPage();};
$('guide').onclick=()=>{
  dialog('Cara Main',`<div class="stack">
    <h3>1. Pilih lagu</h3><p>Cari lagu atau pilih channel. Tekan hati untuk menyimpannya di Favorit.</p>
    <h3>2. Ikuti gerakan</h3><p>Siapkan ruang kosong. Bergeraklah di tempat atau sambil duduk. Tiru Billy atau pemandu di video. Kalau terlewat, ikut lagi di gerakan berikutnya!</p>
    <h3>3. Kumpulkan bintang</h3><p>Dengan kamera, gerakan yang terbaca mengisi bintang. Tanpa kamera, kamu atau pendamping bisa menekan “Sudah ikut!” tiap ronde. Tombol spasi juga bisa.</p>
    ${button('ready','Siap Bermain!')}</div>`);
  $('ready').onclick=dismiss;
};
$('stars').onclick=()=>{
  const best=songs().filter(s=>records[keyOf(s)]?.best).sort((a,b)=>records[keyOf(b)].best-records[keyOf(a)].best);
  dialog('Bintangku',`<div class="stack"><div class="award"><img src="${logo}" alt="Billy"><strong>${total} bintang</strong><p>Terkumpul di browser ini</p></div><div id="best"></div>${button('ready','Pilih Lagu','music')}</div>`);
  for(const s of best.slice(0,6)){
    const row=document.createElement('p');
    row.textContent=records[keyOf(s)].best+' ★  '+s.title;
    $('best').append(row);
  }
  $('ready').onclick=dismiss;
};
$('settings').onclick=()=>{
  dialog('Pengaturan',`<div class="stack">
    <label>Nama panggilan<input id="name" maxlength="18" placeholder="Bintang"></label>
    <label>Teman di kamera<select id="buddy"><option value="billy">Billy</option><option value="siper">Si Hijau</option><option value="roda">Si Ungu</option><option value="anjing">Si Puppy Pink</option></select></label>
    ${option('sound','sound','Efek suara','Bunyi saat meraih bintang',prefs.sound)}
    ${option('privacy','person','Mode siluet','Sembunyikan wajah di layar kamera',prefs.privacy)}
    ${button('save','Simpan','check')}
    <details><summary>Katalog untuk pengelola</summary><p class="hint">Unduh daftar tambahan dan ganti berkas katalog.json saat mengunggah situs. Video lokal dikecualikan.</p><button class="btn soft" id="export">Unduh katalog.json</button></details>
  </div>`);
  $('name').value=prefs.name;
  $('buddy').value=prefs.character;
  $('save').onclick=()=>{
    Object.assign(prefs,{sound:$('sound').checked,privacy:$('privacy').checked,character:$('buddy').value,name:$('name').value.trim() || 'Bintang'});
    save('prefs',prefs);
    room.updateProfile(profile());
    dismiss();
  };
  $('export').onclick=()=>{
    const list=[...own.filter(s=>!s.file),...publicSongs].map(sanitize);
    download('data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(list,null,2)),'katalog.json');
  };
};
$('sources').onclick=$('add').onclick=()=>{
  dialog('Tambah Lagu',$('addForm'));
  const form=$('newSong'), link=$('link'), file=$('file'), error=$('addError');
  const submit=form.querySelector('[type=submit]');
  let local=false, timer, lookup=new Map();
  const info=id=>{
    if(!lookup.has(id)) lookup.set(id,metadata(id));
    return lookup.get(id);
  };
  for (const [name,handle] of references){
    const el=document.createElement('a');
    el.href='https://www.youtube.com/@'+handle;
    el.target='_blank'; el.rel='noopener noreferrer';
    el.textContent=name+' ↗';
    $('references').append(el);
    $('known').append(new Option(name,name));
  }
  function source(isFile){
    local=isFile;
    $('fromYT').setAttribute('aria-pressed',String(!local));
    $('fromFile').setAttribute('aria-pressed',String(local));
    $('fileFields').hidden=link.required=!local;
    $('ytFields').hidden=file.required=local;
    $('titleLabel').hidden=!local && link.value.trim().split(/\s+/).length>1;
    error.hidden=true;
  }
  $('fromYT').onclick=()=>source(false);
  $('fromFile').onclick=()=>source(true);
  link.oninput=()=>{
    source(false);
    clearTimeout(timer);
    $('preview').hidden=true;
    timer=setTimeout(async()=>{
      let ids;
      try { ids=parseList(link.value); } catch {return;}
      if(ids.length!==1 || !form.isConnected) return;
      const value=link.value;
      const data=await info(ids[0]);
      if(!form.isConnected || link.value!==value || !data.title) return;
      const preview=$('preview');
      preview.hidden=false;
      preview.querySelector('img').src=logo;
      preview.querySelector('strong').textContent=data.title;
      preview.querySelector('p').textContent=data.channel;
    },400);
  };
  form.onsubmit=async e=>{
    e.preventDefault();
    if(submit.disabled) return;
    error.hidden=true;
    const customTitle=$('customTitle').value.trim();
    const channelName=$('customChannel').value.trim();
    const routine=$('routine').value;
    try {
      let additions;
      if(local){
        const f=file.files[0];
        if(!f || !f.type.startsWith('video/')) throw Error('Pilih berkas video di perangkat ini.');
        additions=[{id:'local:'+Date.now(),file:URL.createObjectURL(f),title:customTitle || f.name,channel:'Video lokal',routine,level:routine==='calm'?0:1}];
      }else{
        const ids=parseList(link.value);
        const fresh=ids.filter(id=>!songs().some(s=>s.videoId===id));
        if(!fresh.length) throw Error('Lagu ini sudah ada di daftar. Coba cari judulnya.');
        submit.disabled=true;
        submit.textContent='Menyiapkan lagu…';
        additions=await Promise.all(fresh.map(async videoId=>{
          const details=await info(videoId);
          return sanitize({videoId,title:(ids.length===1 && customTitle) || details.title || 'Video '+videoId,
            channel:channelName || details.channel || 'YouTube',routine});
        }));
        if(!form.isConnected) return;
      }
      own.unshift(...additions);
      const saved=saveLibrary();
      dismiss();selectPage();
      toast(saved ? additions.length+' lagu ditambahkan!' : 'Lagu tersedia sampai halaman ditutup.');
      $('library').scrollIntoView({block:'nearest'});
    } catch(err){
      error.textContent=err.message;error.hidden=false;
      submit.disabled=false;submit.textContent='Tambahkan ke Daftar';
    }
  };
};

// Rooms send game state only. A guest always confirms before opening a host's video.
const profile = ()=>({name:prefs.name, bias:'BillBot',ready:true});
let hostSong=null, hostTime=0, hostPlaying=true, joinPending=false;
function sharedSong(raw) {
  const clean=sanitize(raw);
  if(!clean) return null;
  return initial.find(s=>s.videoId===clean.videoId) || clean;
}
function roomPanel(note='') {
  $('roomLabel').textContent=room.isActive() ? 'Ruang '+room.code : 'Main Bareng';
  $('groupNotice').hidden=!room.isActive();
  $('groupNotice').textContent='Ruang '+room.code+' • '+room.members.size+' pemain • '+ (room.isGuest() ?
    (room.inConcert ? 'Ikut bermain' : 'Menunggu pemimpin memilih lagu') : 'Pilih lagu untuk semua');
  if(!$('connected')) return;
  $('connected').hidden=!room.isActive();
  $('connect').hidden=room.isActive();
  $('roomMessage').textContent=note;
  $('activeCode').textContent=room.code;
  $('choose').textContent=room.isGuest()? (room.inConcert?'Ikut Bermain':'Tunggu di Lobi'):'Pilih Lagu';
  $('roster').replaceChildren(...room.getMemberList().map(m=>{
    const el=document.createElement('span');
    el.textContent=m.name+(m.isHost?' • Pemimpin':'');
    return el;
  }));
}
const room = new ConcertRoomManager({
  onStateChange(state){
    roomPanel(state.note);
    if(!room.isActive() && state.status==='idle'){
      if(joinPending && modal.open) dismiss();
      joinPending=false; hostSong=null;
      if(state.note && !$('connected')) toast(state.note);
    }
  },
  onSongSync(raw){hostSong=sharedSong(raw);},
  onStartConcert(raw, start){
    hostSong=sharedSong(raw);
    if(!hostSong) return;
    if(session) finish(false);
    hostTime=Number(start)||0; hostPlaying=true;
    if(modal.open) dismiss();
    roomPanel(); prepare(hostSong,true);
  },
  onClockSync(t, playing){
    hostTime=Number(t)||0; hostPlaying=playing;
    if(session?.player?.ready && !session.error && !modal.open){
      if(Math.abs(session.player.time-hostTime)>2.2) session.player.seek(hostTime);
      if(playing!==session.playing) session.player.toggle(playing);
    }
  },
  onSquadUpdate(members) {
    $('multiscore').textContent=members.slice(0,8).map(m=>String(m.name).slice(0,18)+' '+(Number(m.points)||0)+' ★').join('  ·  ');
  },
  onFinishConcert(){
    if(session) finish();
    else if(joinPending) dismiss();
    roomPanel();
  }
});
$('groupNotice').onclick=()=>room.isGuest() && room.inConcert && hostSong ? prepare(hostSong,true) : $('friends').click();
$('friends').onclick=()=>{
  dialog('Main Bareng',$('roomForm'));
  $('nickname').value=prefs.name;
  $('code').value=sanitizeRoomCode(new URLSearchParams(location.search).get('room')).slice(0,4);
  roomPanel();
  async function connect(host){
    if(room.status==='connecting') return;
    prefs.name=$('nickname').value.trim() || 'Bintang';
    const code=$('code').value;
    $('host').disabled=$('join').querySelector('button').disabled=true;
    try {
      if(host) await room.createRoom(profile(),initial[0]);
      else await room.joinRoom(code,profile());
    } catch(err) {
      room.leaveRoom(true);
      roomPanel('Koneksi gagal. Periksa kode dan internet, lalu coba lagi.');
    } finally {
      if($('host')) $('host').disabled=$('join').querySelector('button').disabled=false;
    }
  }
  $('host').onclick=()=>connect(true);
  $('join').onsubmit=e=>{e.preventDefault();connect(false);};
  $('choose').onclick=()=>{dismiss();if(room.isGuest() && room.inConcert && hostSong) prepare(hostSong,true);};
  $('copy').onclick=async()=>{
    const url=new URL(location.href);
    url.search='';url.hash='';url.searchParams.set('room',room.code);
    try {await navigator.clipboard.writeText(url.href);$('copy').textContent='Tersalin!';}
    catch {if($('roomMessage')) $('roomMessage').textContent=url.href;}
  };
  $('leave').onclick=()=>{
    room.leaveRoom();dismiss();
    history.replaceState(null,'',location.pathname);
  };
};

function prepare(song, guest=false) {
  if(room.isGuest() && !guest) { $('friends').click(); return; }
  if(song.file && room.isActive()){toast('Video lokal hanya untuk main sendiri. Keluar ruang dulu, ya.');return;}
  joinPending=guest;
  dialog(guest?'Ayo ikut bermain!':'Siap main?',`<div class="stack">
    <div id="selected" class="summary"><span class="art"></span><div><strong id="selection"></strong><p id="by"></p></div></div>
    <p id="rules"></p>
    ${option('cam','camera','Kamera','Deteksi gerak di perangkat ini',camera)}
    <div id="camOptions" class="stack">
      ${option('mic','voice','Mikrofon','Untuk ronde nyanyi dan suara',mic)}
      ${option('silhouette','person','Mode siluet','Sembunyikan wajah di layar',prefs.privacy)}
      ${option('photo','photo','Foto Kartu Bintang','Hanya disimpan bila kartu diunduh',false)}
    </div>
    <p class="hint" id="modeHint"></p>
    <p id="deviceError" class="error" hidden role="alert"></p>
    ${button('start',room.isHost()?'Mulai Bersama':'Ayo Gerak!','play','sun')}
  </div>`);
  const s=$('selected');
  artwork(s,song);
  $('selection').textContent=song.title;
  $('by').textContent=song.channel;
  $('rules').textContent= song.routine==='follow' ? 'Ikuti pemandu di video, termasuk saat berhenti. Bergeraklah di tempat atau sambil duduk.' :
    routines[song.routine]+' • Ikuti Billy di tempat. Boleh sambil duduk!';
  function showMode(){
    $('camOptions').hidden=!$('cam').checked;
    $('modeHint').textContent=$('cam').checked?'Minta izin pendamping. Gambar dan suara kamera tidak dibagikan ke pemain lain.':'Tanpa kamera, tekan “Sudah ikut!” atau spasi setelah bergerak untuk meraih bintang.';
  }
  $('cam').onchange=showMode;
  showMode();
  let pending=null;
  beforeClose=()=>{pending?.stopDevices();joinPending=false;};
  $('start').onclick=async()=>{
    const start=$('start');
    camera=$('cam').checked;
    mic=camera && $('mic').checked;
    const photo=camera && $('photo').checked;
    prefs.privacy=$('silhouette').checked;
    save('prefs',prefs);
    const engine=new ConcertSensorEngine();
    if(camera){
      start.disabled=true;start.textContent='Menunggu izin…';
      pending=engine;
      try {
        await engine.enableDevices($('camera'),{camera,mic});
        if(!s.isConnected || !modal.open) {engine.stopDevices();return;}
        engine.setPrivacyMode(prefs.privacy);
        engine.setSelectedCharacter(prefs.character);
      } catch {
        engine.stopDevices();pending=null;
        if(!s.isConnected) return;
        $('deviceError').textContent='Kamera atau mikrofon belum tersedia. Coba lagi atau lanjut tanpa kamera.';
        $('deviceError').hidden=false;
        camera=$('cam').checked=$('mic').checked=false;showMode();
        start.disabled=false;start.textContent='Ayo Gerak!';
        return;
      }
    }
    if(guest && (!room.isGuest() || !room.inConcert)) {engine.stopDevices();dismiss();return;}
    pending=null;dismiss();
    if(room.isHost()) room.broadcastStartConcert(song);
    begin(song,engine,photo);
  };
}

function begin(song,engine,capture){
  $('lobby').hidden=true; $('arena').hidden=false;
  window.scrollTo(0,0);
  const effects=new ConcertAuraEngine();
  effects.setEnabled(prefs.sound);
  if(prefs.sound) effects.start();
  $('multiscore').textContent='';
  const state=session={song,engine,effects,capture,stars:0,claimed:new Set(),playing:false,played:0,clock:0,previous:null,hit:0,cues:[],photo:null};
  $('nowPlaying').textContent=song.title;
  $('score').textContent='0';
  $('elapsed').textContent='0:00';$('duration').textContent='–:–';
  $('position').style.width='0%';
  $('timer').style.width='100%';
  $('cue').textContent='Siap?';$('tip').textContent='Tunggu videonya, ya!';
  $('pose').innerHTML=robot;
  $('cueBox').dataset.kind='freeze';
  $('mirror').hidden=!engine.hasCamera;
  if(engine.hasCamera){
    engine.setRenderTarget($('mirror'),'arena');
    for(const t of engine.stream.getVideoTracks()) t.onended=()=>{
      if(session!==state) return;
      engine.stopDevices(); $('mirror').hidden=true;
      toast('Kamera mati. Lanjutkan dengan tombol bintang.');
    };
  }
  $('feedbackLabel').textContent='Siap bergerak!';
  $('feedback').disabled=true;
  $('multiscore').hidden=!room.isActive();
  $('pause').disabled=true;
  $('playStatus').hidden=false;
  $('playStatus').textContent='Menyiapkan video…';
  state.player=openPlayer($('player'),song,{
    ready(){
      if(session!==state || state.error) return;
      $('playStatus').hidden=true;
      $('pause').disabled=false;
      if(room.isGuest() && hostTime>1) state.player.seek(hostTime);
      state.player.toggle(!room.isGuest() || hostPlaying);
    },
    playing(playing){
      if(session!==state || state.error) return;
      state.playing=playing;
      $('arena').classList.toggle('paused',!playing);
      $('pause').innerHTML=icon(playing?'pause':'play');
      $('pause').setAttribute('aria-label',playing?'Jeda':'Putar video');
      if(!playing) $('feedback').disabled=true;
      if(playing && $('endRound')) state.player.toggle(false);
    },
    ended(){if(session===state) finish();},
    error(message) {
      if(session!==state || state.error) return;
      state.error=true;
      if(room.isHost()) room.broadcastFinish();
      state.engine.stopDevices();state.effects.stop();
      $('mirror').hidden=true;
      $('pause').disabled=$('feedback').disabled=true;
      state.player?.destroy();
      $('playStatus').hidden=false;
      $('playStatus').innerHTML=`<p></p><div class="row">${button('retry','Coba Lagi')}${button('change','Ganti Lagu','back','soft')}</div>`;
      $('playStatus').querySelector('p').textContent=message;
      $('retry').onclick=()=>{finish(false);prepare(song,room.isGuest());};
      $('change').onclick=()=>finish(false);
    }
  });
  state.tick=setInterval(tick,100);
  tick();
}

function award(){
  const s=session;
  if(!s?.playing || s.error || !s.current || s.claimed.has(s.current.start) || modal.open) return;
  s.claimed.add(s.current.start);
  $('score').textContent=String(++s.stars);
  $('feedbackLabel').textContent='Hebat! +1 bintang';
  $('feedback').disabled=true;
  s.effects.triggerRoar('soft');
  $('score').animate?.([{transform:'scale(1.6)'},{transform:'scale(1)'}],{duration:400});
}

function tick(){
  const s=session;
  if(!s || s.error || !s.player.ready) return;
  const t=s.player.time, d=s.player.duration || s.song.durationHint || 180;
  if(!Number.isFinite(t) || !Number.isFinite(d) || d<=0) return;
  if(!s.cues.length || Math.abs(s.length-d)>0.5) {
    s.length=d;
    s.cues=plan(s.song,Math.min(d,86400));
    $('duration').textContent=time(d);
  }
  if(room.isHost()) room.broadcastClock(t,s.playing);
  if(room.isActive()) room.broadcastScore({points:s.stars});
  const elapsed=t-s.clock;
  s.clock=t;
  if(!s.playing || modal.open) {
    $('feedbackLabel').textContent=s.played?'Dijeda':'Tekan putar di video';
    return;
  }
  const delta=elapsed>0 && elapsed<0.7 ? elapsed : 0;
  s.played+=delta;
  $('elapsed').textContent=time(t);
  $('position').style.width=Math.min(100,100*t/d)+'%';
  const i=s.cues.findIndex(c=>c.start<=t && t<c.end);
  const cue=s.cues[i];
  if(!cue){s.current=null; $('feedback').disabled=true; return;}
  if(s.current!==cue){
    s.current=cue;s.hit=0;
    $('cueBox').dataset.kind=cue.type;
    $('cue').textContent=cue.label;
    s.engine.setActiveCueType(cue.type);
  }
  const remaining=cue.end-t;
  const next=s.cues[i+1];
  $('tip').textContent=remaining<2 && next && next.type!==cue.type ? 'Berikutnya • '+next.label : cue.tip;
  $('timer').style.width=100*remaining/(cue.end-cue.start)+'%';
  const cam=s.engine.hasCamera;
  const taken=s.claimed.has(cue.start);
  $('feedback').disabled=taken || cam;
  $('feedbackLabel').textContent=taken?'Hebat! +1 bintang':cam?'Ikuti gerakannya!':'Sudah ikut!';
  if(cam && s.capture && (cue.type==='jumbotron' || (!s.photo && s.played>4))) {
    if(!s.photo || (cue.type==='jumbotron' && !s.posePhoto && t-cue.start>1)){
      s.photo=s.engine.capturePolaroid(s.song.title,time(t));
      s.posePhoto=cue.type==='jumbotron';
    }
  }
  if(!cam || taken || !delta) return;
  if(s.engine.metrics.motionEnergy>12) s.moved=true;
  const still=cue.type==='freeze'||cue.type==='jumbotron';
  if(matched(cue.type,s.engine) && (!still || s.moved)) s.hit+=delta;
  else if(still) s.hit=0;
  if(s.hit>=Math.min(still?1.3:0.8,(cue.end-cue.start)*.35)) award();
}

function finish(showResults=true){
  const s=session;
  if(!s) return;
  session=null;
  clearInterval(s.tick);
  const duration=s.player.duration;
  s.player.destroy();
  s.engine.stopDevices();s.effects.stop();
  if(s.effects.ctx) s.effects.ctx.close().catch(()=>{});
  $('mirror').getContext('2d').clearRect(0,0,320,240);
  if(room.isHost()) room.broadcastFinish();
  if(document.fullscreenElement) document.exitFullscreen().catch(()=>{});
  $('lobby').hidden=false;
  $('arena').hidden=true;
  if(modal.open) dismiss();
  roomPanel();
  if(!showResults || s.error) return;
  const id=keyOf(s.song);
  total+=s.stars;
  save('stars',total);
  if(!s.song.file){
    records[id]={best:Math.max(s.stars,records[id]?.best||0),duration:duration||records[id]?.duration};
    save('records',records);
  }
  render();
  dialog('Kartu Bintang',`<div class="stack">
    <div class="award"><img id="portrait" alt="Kartu Bintang"><h3 id="cheer"></h3><strong>${s.stars} bintang</strong>
    <p id="resultName"></p><p>${time(s.played)} bermain</p></div>
    ${button('again',room.isGuest()?'Kembali ke Ruang':'Main Lagi')}
    <div class="row">${button('return','Pilih Lagu','music','soft')}${button('png','Simpan','photo','soft')}</div>
  </div>`);
  $('portrait').src=s.photo || logo;
  $('portrait').classList.toggle('photo',!!s.photo);
  $('cheer').textContent=(s.stars?'Hebat, ':'Semangat, ')+prefs.name+'!';
  $('resultName').textContent=s.song.title;
  $('again').onclick=()=>{dismiss();if(room.isGuest()) $('friends').click(); else prepare(s.song);};
  $('return').onclick=dismiss;
  $('png').onclick=()=>ticket(s);
}

async function ticket(s){
  const canvas=document.createElement('canvas');
  canvas.width=960; canvas.height=800;
  const ctx=canvas.getContext('2d');
  const image=new Image();
  image.src=s.photo || logo;
  await image.decode();
  const wash=ctx.createLinearGradient(0,0,950,800);
  wash.addColorStop(0,'#4924ad');wash.addColorStop(1,'#a941ed');
  ctx.fillStyle=wash; ctx.fillRect(0,0,960,800);
  ctx.textAlign='center';
  function line(text,y,size,color='#ffffff'){
    ctx.fillStyle=color; ctx.font='650 '+size+'px Fredoka, Nunito, sans-serif'; ctx.fillText(text,480,y,855);
  }
  line('AYO GERAK!',100,70,'#ffdf48');
  const w=s.photo ? 400 : 300;
  ctx.drawImage(image,480-w/2,145,w,300);
  line(prefs.name,525,56);
  line(s.stars+' BINTANG',620,75,'#ffdf48');
  line(s.song.title,699,38);
  line(s.song.channel,748,28);
  download(canvas.toDataURL('image/png'),'Kartu-Bintang-Ayo-Gerak.png');
}

$('feedback').onclick=()=>{if(session && !session.engine.hasCamera) award();};
$('pause').onclick=()=>{if(session) session.player.toggle(!session.playing);};
$('fullscreen').onclick=async()=>{
  try{if(document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen();}
  catch{toast('Layar penuh tidak tersedia. Coba putar perangkatmu.');}
};
$('back').onclick=()=>{
  const s=session;
  if(!s) return;
  if(!s.player.ready || s.error) {finish(false);return;}
  const resume=s.playing;
  s.player.toggle(false);
  dialog('Selesai bermain?',`<div class="stack"><p>Bintang yang sudah diraih tetap tersimpan saat kamu selesai.</p>
    ${button('resume','Lanjut Main')}${button('endRound','Selesai','check','soft')}</div>`);
  beforeClose=()=>{if(resume && session===s) s.player.toggle(true);};
  $('resume').onclick=dismiss;
  $('endRound').onclick=()=>finish();
};
document.addEventListener('keydown',e=>{
  if(!session || modal.open || e.repeat) return;
  if(e.code==='Space' && !session.engine.hasCamera && !e.target.closest('button,video')){
    e.preventDefault(); award();
  }
  if(e.code==='Escape' && !document.fullscreenElement) $('back').click();
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden && session?.playing && !room.isGuest()) session.player.toggle(false);
});
window.addEventListener('pagehide',()=>{if(session) finish(false);room.leaveRoom(true);});
decorate(document);
render();
fetch('./katalog.json',{cache:'no-cache'}).then(r=>r.json()).then(items=>{
  const ids=new Set(initial.map(keyOf));
  for(const row of items){
    const song=sanitize(row);
    if(!song || ids.has(song.videoId)) continue;
    ids.add(song.videoId);publicSongs.push(song);
  }
  own=own.filter(s=>!ids.has(keyOf(s)));
  render();
}).catch(()=>toast('Katalog tambahan tidak tersedia. Lagu bawaan tetap bisa dipilih.'));
if(new URLSearchParams(location.search).has('room')) $('friends').click();

