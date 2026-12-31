import {sprinkleStars} from './sprinkles.js';
import {Run, stages, target, nextStage} from './points.js';
import {Ranking, modeName} from './ranking.js?v=bintang45';
import {showCard} from './scorecard.js?v=bintang44';
import {icon, decorate, robot} from './icons.js?v=bintang41';
import {initial, keyOf, time, routines, references, read, save, sanitize, parseList, metadata, plan} from './catalog.js?v=bintang4';
import {ConcertSensorEngine} from './sensors.js';
import {ConcertRoomManager, sanitizeRoomCode} from './room.js?v=bintang4';
import {ConcertAuraEngine} from './crowd-aura.js?v=bintang44';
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
const prefs = {sound:true, privacy:true, character:'billy', name:'Bintang', ...read('prefs', {})};
let camera = false, mic = false;
let total = 0;
let channel = '', likedOnly = false, visible = [], publicSongs = [], session = null;
let toastTimer, beforeClose = null;

function toast(message) {
  clearTimeout(toastTimer);
  $('toast').textContent = message;
  $('toast').hidden = false;
  toastTimer = setTimeout(()=>$('toast').hidden = true,3200);
}
function dialog(title, template, keepBoard=false) {
  beforeClose = null;
  $('dialogTitle').textContent = title;
  if(typeof template === 'string') $('content').innerHTML = template;
  else $('content').replaceChildren(template.content.cloneNode(true));
  decorate($('content'));
  if(board.open && !keepBoard) board.close();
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
const ranking=new Ranking(prefs.name, ()=>{
  prefs.name=ranking.active.name;
  render();
});
prefs.name=ranking.active.name;
const legacyTotal=Number(read('stars',0)) || 0;

function drawBoard(){
  $('currentName').textContent=ranking.active.name;
  $('profiles').title='Ganti pemain • '+ranking.active.name;
  const sub=$('rankSubtitle');
  if(sub) sub.textContent=ranking.statusText();
  const selected=$('rankSong').value;
  $('rankSong').replaceChildren(new Option('Total semua lagu',''),...songs().map(s=>new Option(s.title,keyOf(s))));
  if(songs().some(s=>keyOf(s)===selected)) $('rankSong').value=selected;
  for(const tab of $('modes').children) tab.setAttribute('aria-pressed',String(tab.dataset.mode===ranking.mode));
  ranking.watchSong($('rankSong').value, ranking.mode);
  const rows=ranking.rows($('rankSong').value);
  $('noScores').hidden=!!rows.length;
  $('ranks').replaceChildren(...rows.map((row,i)=>{
    const li=document.createElement('li');
    li.innerHTML='<em></em><span></span><b>'+icon('star')+'</b>';
    li.firstChild.textContent=String(i+1);
    li.querySelector('span').textContent=row.name;
    li.lastChild.append(String(row.score));
    li.title=row.name+' • '+row.score+' bintang';
    li.classList.toggle('mine',row.id===ranking.active.id);
    return li;
  }));
}
$('rankSong').onchange=drawBoard;
for(const tab of $('modes').children){
  tab.onclick=()=>{ranking.switchMode(tab.dataset.mode);render();};
}
const board=$('leader');
$('scoreboard').onclick=()=>{
  drawBoard();
  board.showModal();
  board.scrollTop=0;
};
$('closeBoard').onclick=()=>board.close();
board.onclick=e=>{
  if(e.target!==board) return;
  const box=board.getBoundingClientRect();
  if(e.clientX<box.left || e.clientX>box.right || e.clientY<box.top || e.clientY>box.bottom) board.close();
};
function usePlayer(){
  prefs.name=ranking.active.name;
  save('prefs',prefs);room.updateProfile(profile());
  render();
}
function playerPicker(){
  return `<label for="playerId">Siapa yang bermain?</label>
    <div id="choosePlayer"><select aria-label="Pilih pemain" id="playerId"></select><button id="newPlayer">+ Pemain</button></div>
    <div id="addPlayer" hidden><input id="playerName" maxlength="18" placeholder="Nama panggilan" aria-label="Nama panggilan"><button class="btn primary" id="createPlayer">Tambah</button></div>`;
}
function bindPicker(){
  const options=$('playerId');
  for(const p of ranking.players) options.add(new Option(p.name,p.id));
  options.value=ranking.active.id;
  options.onchange=()=>{ranking.select(options.value);usePlayer();};
  $('newPlayer').onclick=()=>{
    $('addPlayer').hidden=!$('addPlayer').hidden;
    $('playerName').focus();
  };
  $('createPlayer').onclick=()=>{
    if(!$('playerName').value.trim()){ $('playerName').focus();return; }
    ranking.add($('playerName').value);
    options.add(new Option(ranking.active.name,ranking.active.id));
    options.value=ranking.active.id;
    $('addPlayer').hidden=true;
    $('playerName').value='';
    usePlayer();
  };
  $('playerName').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('createPlayer').click();}};
}
$('profiles').onclick=()=>{
  dialog('Pilih Pemain',`<div class="stack">${playerPicker()}${option('publicOptIn','trophy','Tampil di Papan Skor Global','Hanya nama panggilan & skor bintang. Kamera, suara, dan foto tetap di perangkat ini.',ranking.active.publicOptIn!==false)}<p class="hint">Gunakan nama panggilan (bukan nama asli/email). Nama yang sama otomatis mendapat nomor unik (#2, #3).</p>${button('done','Selesai','check')}</div>`,true);
  bindPicker();
  const syncOpt=()=>{ $('publicOptIn').checked=ranking.active.publicOptIn!==false; };
  const prevChange=$('playerId').onchange;
  $('playerId').onchange=()=>{ prevChange?.(); syncOpt(); };
  $('publicOptIn').onchange=()=>ranking.setPublicOptIn(ranking.active.id,$('publicOptIn').checked);
  $('done').onclick=dismiss;
};
window.addEventListener('storage',e=>{
  if(e.key?.startsWith('ayo2.stats.') || e.key==='ayo2.players'){
    ranking.players=read('players',ranking.players); render();
  }
});

function render(){
  drawBoard();
  const stats=ranking.stats();
  total=stats.move.total+stats.basic.total;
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
    const leader=ranking.top(id);
    find('strong').textContent=song.title;
    find('.author').textContent=song.channel;
    const duration = stats.move.best[id]?.duration || stats.basic.best[id]?.duration || ranking.old[id]?.duration || song.durationHint;
    find('.duration').textContent = duration ? time(duration) : song.file ? 'Lokal' : 'YouTube';
    const recordHint=leader?'Rekor '+modeName(ranking.mode)+' • '+leader.score+' bintang • '+leader.name:'Belum ada rekor '+modeName(ranking.mode);
    find('.highscore b').textContent=leader?.score || 0;
    find('.highscore span').textContent=leader?.name || '';
    find('.highscore').title=recordHint;
    find('.highscore').setAttribute('aria-label',recordHint);
    const pick=find('.pick');
    pick.title=song.title+' • '+recordHint;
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
    <h3>3. Kumpulkan bintang</h3>
    <p>Dengan kamera, bergerak setidaknya separuh dari 3 detik untuk +1 ★. Misi pendek mengikuti durasi geraknya. Saat diminta, satu ayunan kiri–kanan atau angkat–turun tangan juga bisa langsung memberi +1 ★. Saat nyanyi, suara boleh menggantikan gerak.</p>
    <p>Diam saat diminta setelah bergerak memberi +2 ★. Tahan sampai 3 detik, atau lebih sebentar untuk jeda pendek. Tiga keberhasilan beruntun membuat hadiah ×2 sampai ada misi terlewat.</p>
    <p>Tanpa kamera, tiap 10% video yang ditonton memberi +1 ★ hingga 10 ★. Tidak ada kombo. Masing-masing mode punya papan skor sendiri.</p>
    <h3>4. Capai target</h3><p>Kejar 3 ★ di sepertiga lagu, 6 ★ di dua pertiga, lalu 10 ★ di akhir. Boleh mengejar yang tertinggal. Tonton sampai akhir untuk menuntaskan lagu. Terus bergerak untuk melampaui target!</p>
    ${button('ready','Siap Bermain!')}</div>`);
  $('ready').onclick=dismiss;
};
$('stars').onclick=()=>{
  const stats=ranking.stats();
  const old=ranking.old;
  dialog('Bintangku',`<div class="stack"><div class="award"><img src="${logo}" alt="Billy"><strong>${total} bintang</strong><p id="owner"></p></div><div id="best"></div>${button('ready','Pilih Lagu','music')}</div>`);
  $('owner').textContent=prefs.name+' • di browser ini';
  for(const [title,entries] of [['Kamera',stats.move.best],['Tanpa kamera',stats.basic.best],['Arsip perangkat • '+legacyTotal+' bintang',old]]){
    const list=songs().filter(s=>entries[keyOf(s)]?.best).sort((a,b)=>entries[keyOf(b)].best-entries[keyOf(a)].best);
    if(!list.length) continue;
    const heading=document.createElement('h3');heading.textContent=title;
    $('best').append(heading);
    for(const song of list){
      const record=entries[keyOf(song)];
      const row=document.createElement('button');
      const label=document.createElement('span');
      label.textContent=song.title;
      const points=document.createElement('b');
      points.textContent=record.best+' ★';
      row.append(label,points);
      row.onclick=()=>{
        dismiss();
        presentResult({song,stars:record.best,played:record.bestPlayed,name:record.name || 'Pemain lama',
          mode:record.mode,previousBest:record.previousBest,passed:record.passed,maxCombo:record.maxCombo},'Skor terbaikmu!');
      };
      $('best').append(row);
    }
  }
  $('ready').onclick=dismiss;
};

$('settings').onclick=()=>{
  dialog('Pengaturan',`<div class="stack">
    ${playerPicker()}
    <label>Teman di kamera<select id="buddy"><option value="billy">Billy</option><option value="siper">Si Hijau</option><option value="roda">Si Ungu</option><option value="anjing">Si Puppy Pink</option></select></label>
    ${option('sound','sound','Efek suara','Nada ting naik setiap bintang bertambah',prefs.sound)}
    ${option('privacy','person','Mode siluet','Sembunyikan wajah di layar kamera',prefs.privacy)}
    ${button('save','Simpan','check')}
    <details><summary>Katalog untuk pengelola</summary><p class="hint">Unduh daftar tambahan dan ganti berkas katalog.json saat mengunggah situs. Video lokal dikecualikan.</p><button class="btn soft" id="export">Unduh katalog.json</button></details>
  </div>`);
  bindPicker();
  $('buddy').value=prefs.character;
  $('save').onclick=()=>{
    Object.assign(prefs,{sound:$('sound').checked,privacy:$('privacy').checked,character:$('buddy').value});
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
  onFinishConcert(ended){
    if(session){
      const nearEnd=ended && session.player?.ready && session.length && session.length-session.player.time<.7;
      if(nearEnd) tick(true);
      finish(true,Boolean(nearEnd));
    }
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
    const nick=$('nickname').value.trim() || prefs.name;
    if(nick!==prefs.name){
      const existing=ranking.players.find(p=>p.name===nick);
      if(existing) ranking.select(existing.id); else ranking.add(nick);
      usePlayer();
      $('nickname').value=prefs.name;
    }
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
    ${playerPicker()}
    <p id="rules"></p><p id="leaderHint" class="hint"></p>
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
  bindPicker();
  const s=$('selected');
  artwork(s,song);
  $('selection').textContent=song.title;
  $('by').textContent=song.channel;
  $('rules').textContent= song.routine==='follow' ? 'Ikuti pemandu di video, termasuk saat berhenti. Bergeraklah di tempat atau sambil duduk.' :
    routines[song.routine]+' • Ikuti Billy di tempat. Boleh sambil duduk!';
  function showMode(){
    $('camOptions').hidden=!$('cam').checked;
    const cam=$('cam').checked;
    const winner=ranking.top(keyOf(song),cam?'move':'basic');
    $('leaderHint').textContent=(winner?'Rekor '+winner.score+' ★ · '+winner.name+'  •  ':'')+'Target 3 → 6 → 10 ★';
    $('modeHint').textContent=cam?'Minta izin pendamping. Bergerak 3 detik +1 ★, jadi patung saat diminta +2 ★. Kombo 3 mulai ×2. Kamera dan suara tetap di sini.':'Setiap 10% video yang kamu tonton memberi 1 ★, maksimal 10 ★. Jeda dan bagian yang dilompati tidak dihitung.';
  }
  $('cam').onchange=showMode;
  showMode();
  let pending=null, pendingAudio=null;
  beforeClose=()=>{pending?.stopDevices();pendingAudio?.dispose();joinPending=false;};
  $('start').onclick=async()=>{
    const start=$('start');
    if(!$('addPlayer').hidden && $('playerName').value.trim()) $('createPlayer').click();
    camera=$('cam').checked;
    mic=camera && $('mic').checked;
    const photo=camera && $('photo').checked;
    prefs.privacy=$('silhouette').checked;
    save('prefs',prefs);
    const engine=new ConcertSensorEngine();
    // Unlock playback on the user's tap, before waiting for camera permission.
    const effects=pendingAudio=new ConcertAuraEngine();
    effects.setEnabled(prefs.sound);
    if(prefs.sound) effects.ensureContext();
    if(camera){
      start.disabled=true;start.textContent='Menunggu izin…';
      pending=engine;
      try {
        await engine.enableDevices($('camera'),{camera,mic});
        if(!s.isConnected || !modal.open) {engine.stopDevices();return;}
        engine.setPrivacyMode(prefs.privacy);
        engine.setSelectedCharacter(prefs.character);
      } catch {
        engine.stopDevices();pending=null;effects.dispose();pendingAudio=null;
        if(!s.isConnected) return;
        $('deviceError').textContent='Kamera atau mikrofon belum tersedia. Coba lagi atau lanjut tanpa kamera.';
        $('deviceError').hidden=false;
        camera=$('cam').checked=$('mic').checked=false;showMode();
        start.disabled=false;start.textContent='Ayo Gerak!';
        return;
      }
    }
    if(guest && (!room.isGuest() || !room.inConcert)) {engine.stopDevices();dismiss();return;}
    pending=pendingAudio=null;dismiss();
    if(room.isHost()) room.broadcastStartConcert(song);
    begin(song,engine,photo,effects);
  };
}

function begin(song,engine,capture,effects){
  $('lobby').hidden=true; $('arena').hidden=false;
  window.scrollTo(0,0);
  effects.start();
  $('multiscore').textContent='';
  const state=session={song,engine,effects,capture,run:new Run(engine.hasCamera),owner:{...ranking.active},playing:false,cues:[],photo:null};
  $('markers').innerHTML=stages.map(s=>'<span style="left:'+s.at*100+'%" aria-label="Target '+s.goal+' bintang">'+icon('star')+s.goal+'</span>').join('');
  progress(state,0,1);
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
      camera=mic=false;
      state.disconnected=true;
      finish();
    };
  }
  $('feedbackLabel').textContent='Siap bergerak!';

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
      if(!playing && state.playing) tick();
      state.playing=playing;
      $('arena').classList.toggle('paused',!playing);
      $('pause').innerHTML=icon(playing?'pause':'play');
      $('pause').setAttribute('aria-label',playing?'Jeda':'Putar video');
      if(!playing && !state.error) tick();
      if(playing && $('endRound')) state.player.toggle(false);
    },
    ended(){if(session===state){tick(true);finish(true,true);}},
    error(message) {
      if(session!==state || state.error) return;
      state.error=true;
      if(room.isHost()) room.broadcastFinish();
      state.engine.stopDevices();state.effects.stop();
      $('mirror').hidden=true;
      $('pause').disabled=true;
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

function landed(s,value,amount){
  $('score').textContent=String(value);
  s.effects.playStars(value,amount);
  if(s.announced) return;
  // Check the same song and mode as the board, including changes in other tabs.
  const best=ranking.top(keyOf(s.song),s.run.camera?'move':'basic')?.score;
  if(!best || value<=best) return;
  s.announced=true;
  s.effects.playCue('Salip',.1+(amount-1)*.09);
  const tag=$('liveRecord');
  tag.hidden=false;
  tag.classList.add('won');
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    tag.animate?.([
      {transform:'translateY(12px) scale(.65)',opacity:.2},
      {transform:'translateY(-5px) scale(1.07) rotate(-2deg)',opacity:1,offset:.48},
      {transform:'none'}
    ],{duration:470,easing:'ease-out'});
  }
  s.recordTimer=setTimeout(()=>{tag.hidden=true;tag.classList.remove('won');},2300);
}


function reward(s,amount){
  const value=s.run.stars;
  s.message='+'+amount+'  '+(s.run.combo>=3?'Kombo ×2!':'Hebat!');
  s.until=performance.now()+950;
  const score=$('score'), star=$('points').querySelector('svg');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  if(reduced.matches || !star.animate){
    landed(s,value,amount);
    return;
  }
  const origin=$('feedback').getBoundingClientRect();
  const particle=document.createElement('div');
  particle.className='earned';
  particle.setAttribute('aria-hidden','true');
  particle.innerHTML=icon('star')+'<span>+'+amount+'</span>';
  $('arena').append(particle);
  // Target the centre of the star itself, even when the score gains a digit.
  const startX=origin.left+origin.width/2,startY=origin.top;
  const end=star.getBoundingClientRect();
  const at=(t,k,a)=>{
    const x=startX+(end.left+end.width/2-startX)*t;
    const y=startY+(end.top+end.height/2-startY)*t;
    return 'translate('+x+'px,'+y+'px) translate(-50%,-50%) scale('+k+') rotate('+a+'deg)';
  };
  const flyer=particle.animate([
    {transform:at(0,.2,-22),opacity:0},
    {transform:at(.12,1.48,9),opacity:1,offset:.28},
    {transform:at(.26,1.17,-6),opacity:1,offset:.52},
    {transform:at(1,.5,0),opacity:1}
  ],{duration:660,easing:'ease-in-out'});
  particle.lastChild.animate([{opacity:1,offset:.45},{opacity:0,offset:.76}],{duration:660,fill:'forwards'});
  flyer.oncancel=()=>particle.remove();
  flyer.onfinish=()=>{
    particle.remove();
    if(session!==s || value<=Number(score.textContent)) return;
    landed(s,value,amount);
    if(reduced.matches) return;
    const hit=star.getBoundingClientRect();
    sprinkleStars($('arena'),hit.left+hit.width/2,hit.top+hit.height/2,hit.width/2,value);
    star.animate([
      {transform:'scale(1.45)'},
      {transform:'scale(2.05) rotate(14deg)',filter:'drop-shadow(0 0 4px #ffcf2c)',offset:.19},
      {transform:'scale(.9) rotate(-8deg)',offset:.56},
      {transform:'scale(1.16)',offset:.76},
      {transform:'none'}
    ],{duration:390,easing:'ease-out'});
    score.animate([{transform:'translateX(4px) scale(1.24)'},{transform:'scale(.96)'},{transform:'none'}],{duration:310});
  };
}


function progress(s,t,d,ended=false){
  const r=s.run;
  const ratio=Math.min(1,t/d);
  $('elapsed').textContent=time(t);
  $('position').style.width=100*ratio+'%';
  $('combo').hidden=!r.camera;
  $('combo').classList.toggle('hot',r.combo>=3);
  $('combo').textContent='Kombo '+r.combo+(r.combo>=3?' ×2':'');
  const next=nextStage(r.stars);
  for(const [i,stage] of stages.entries()){
    const marker=$('markers').children[i];
    const reached=stage.at===1?ended:ratio>=stage.at;
    const met=r.stars>=stage.goal;
    marker.className=met?(reached?'hit':'ready'):reached?'late':'';
  }
  const need=next.goal-r.stars;
  const label=need>0 ? (ratio>=next.at?'Kejar ':'Target ')+next.goal+' ★  ·  Kurang '+need+' lagi':
    'Target tercapai!  ·  Terus sampai akhir';
  if($('goal').textContent!==label) $('goal').textContent=label;
}

function tick(ended=false){
  const s=session;
  if(!s || s.error || !s.player?.ready) return;
  const d=s.player.duration || s.song.durationHint || 180;
  const t=ended?d:Math.max(0,Math.min(s.player.time,d));
  if(!Number.isFinite(t) || !Number.isFinite(d) || d<=0) return;
  if(!s.cues.length || Math.abs(s.length-d)>.5) {
    s.length=d;
    s.cues=plan(s.song,Math.min(d,86400));
    $('duration').textContent=time(d);
  }
  if(room.isHost()) room.broadcastClock(t,s.playing);
  const i=s.cues.findIndex(c=>c.start<=t && t<c.end);
  const cue=s.cues[i] || (ended?s.cues.at(-1):null);
  const engine=s.engine, r=s.run;
  const canScore=(s.playing || ended) && !modal.open && !document.hidden;
  const metrics=engine.hasCamera && engine.prevLuma && engine.videoEl?.readyState>=2 ? engine.metrics : null;
  let amount=r.update(t,d,cue,metrics,canScore);
  if(ended && !r.camera) amount+=r.basic(d,true);
  if(amount && !ended) reward(s,amount);
  progress(s,t,d,ended);
  if(room.isActive()) room.broadcastScore({points:r.stars,combo:r.combo,maxCombo:r.maxCombo});
  if(!canScore || !cue || ended){
    $('feedbackLabel').textContent=r.played?'Dijeda':'Tekan putar di video';
    return;
  }
  if(s.current!==cue){
    s.current=cue;
    $('cueBox').dataset.kind=cue.type;
    $('cue').textContent=cue.label;
    engine.setActiveCueType(cue.type);
  }
  const remaining=cue.end-t, next=s.cues[i+1];
  $('tip').textContent=remaining<1.3 && cue.end-cue.start>3 && next && next.type!==cue.type ?
    'Berikutnya • '+next.label : cue.tip;
  $('timer').style.width=100*remaining/(cue.end-cue.start)+'%';
  const still=cue.type==='freeze'||cue.type==='jumbotron';
  const hint=!r.camera?'Setiap 10% lagu +1':cue.type==='rest'?'Bersiap dulu!':
    still?(r.holds.has(cue.start)?'Pose berhasil!':'Tahan pose • +2'):
    cue.type==='jump'?'Naik & turun • +1':cue.type==='wave'?'Kiri & kanan • +1':
    (cue.type==='sing'||cue.type==='chant') && engine.hasMic?'Suara / gerak • +1':
    cue.end-cue.start<3?'Ikuti gerakan • +1':'Gerak 3 detik • +1';
  const msg=performance.now()<s.until?s.message:hint;
  if($('feedbackLabel').textContent!==msg) $('feedbackLabel').textContent=msg;
  if(engine.hasCamera && s.capture && (cue.type==='jumbotron' || (!s.photo && r.played>4))) {
    if(!s.photo || (cue.type==='jumbotron' && !s.posePhoto && t-cue.start>1)){
      s.photo=engine.capturePolaroid(s.song.title,time(t));
      s.posePhoto=cue.type==='jumbotron';
    }
  }
}

function finish(showResults=true,ended=false){
  const s=session;
  if(!s) return;
  session=null;
  clearInterval(s.tick);
  clearTimeout(s.recordTimer);
  $('liveRecord').hidden=true;
  $('liveRecord').classList.remove('won');
  $('arena').querySelectorAll('.earned,.sprinkle').forEach(el=>el.remove());
  const duration=s.player.duration;
  s.player.destroy();
  s.engine.stopDevices();
  if(!showResults || s.error){
    s.effects.dispose();
  }
  $('mirror').getContext('2d').clearRect(0,0,320,240);
  if(room.isHost()) room.broadcastFinish(ended);
  if(document.fullscreenElement) document.exitFullscreen().catch(()=>{});
  $('lobby').hidden=false;
  $('arena').hidden=true;
  if(modal.open) dismiss();
  roomPanel();
  if(!showResults || s.error) return;
  const r=s.run;
  const mode=r.camera?'move':'basic';
  const passed=ended && r.stars>=target;
  const result={song:s.song,stars:r.stars,played:r.played,maxCombo:r.maxCombo,passed,
    name:s.owner.name,photo:s.photo,duration:duration || s.length,mode};
  const {saved,record,previous}=ranking.record(s.owner,keyOf(s.song),mode,result);
  if(saved && record) result.previousBest=previous;
  render();
  const cheer=s.disconnected?'Kamera terputus':!ended?'Bintang terkumpul!':!passed?'Kurang '+(target-r.stars)+' bintang!':'Lagu tuntas!';
  presentResult(result,cheer,s.effects);
  if(!saved) toast('Penyimpanan penuh. Unduh kartu untuk menyimpan skor.');
}


function presentResult(data,cheer,effects) {
  if(!effects){
    // A stored score can also be replayed without starting a new game.
    effects=new ConcertAuraEngine();
    effects.setEnabled(prefs.sound);
    effects.start(false);
  }
  dialog(cheer,$('scoreCard'));
  beforeClose=showCard(data,effects,download);
  if(room.isGuest()) $('again').querySelector('span').textContent='Ke Ruang';
  $('again').onclick=()=>{
    dismiss();
    if(room.isGuest()) $('friends').click();
    else prepare(data.song);
  };
  $('return').onclick=dismiss;
}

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

