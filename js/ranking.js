import {read,save} from './catalog.js?v=bintang4';
import {FirebaseScoreboard, isEligibleSongId} from './firebase-sync.js?v=bintang45';

export const modeName=mode=>mode==='move'?'Kamera':'Tanpa kamera';
const identity = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+Math.random().toString(36).slice(2);
const clean = name=>Array.from(String(name).trim().replace(/\s+/g,' ').replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,'')).slice(0,18).join('') || 'Bintang';
const normalized = name=>name.normalize('NFKC').toLocaleLowerCase('id');
function unique(name,players) {
  const used=new Set(players.map(p=>normalized(p.name)));
  const base=clean(name);
  let candidate=base;
  for(let n=2;used.has(normalized(candidate));n++){
    const tail=' #'+n;
    candidate=Array.from(base).slice(0,18-tail.length).join('').trimEnd()+tail;
  }
  return candidate;
}

// Only nicknames and scores are kept. Camera frames, audio, and photos stay out of storage & Firebase.
export class Ranking {
  constructor(name, onChange){
    this.onChange=typeof onChange==='function'?onChange:()=>{};
    this.players=read('players',[]).map(p=>({publicOptIn:true,reserved:false,...p}));
    this.mode=read('boardMode','move')==='basic'?'basic':'move';
    this.active=this.players.find(p=>p.id===read('active','')) || this.players[0];
    if(!this.active) this.add(name);
    this.old=read('records',{});
    this.queue=read('syncQueue',[]);
    if(!Array.isArray(this.queue)) this.queue=[];
    this.flushing=false;

    this.cloud=new FirebaseScoreboard(()=>{
      this.onChange();
    });
    this.cloud.init();
    this._bootstrapCloud();

    if(typeof window!=='undefined'){
      window.addEventListener('online',()=>this.flushQueue());
    }
  }

  async _bootstrapCloud(){
    const uid=await this.cloud.waitReady();
    if(!uid) return;
    // Restore any profiles previously stored for this anonymous device UID
    const remoteProfiles=await this.cloud.loadDeviceProfiles();
    if(remoteProfiles && remoteProfiles.length){
      const byId=new Map(this.players.map(p=>[p.id,p]));
      let changed=false;
      for(const rp of remoteProfiles){
        if(!rp?.id || !rp?.name) continue;
        if(!byId.has(rp.id)){
          byId.set(rp.id,{id:rp.id,name:rp.name,publicOptIn:rp.publicOptIn!==false,reserved:Boolean(rp.reserved)});
          changed=true;
        } else {
          const lp=byId.get(rp.id);
          if(rp.reserved && lp.name!==rp.name){
            lp.name=rp.name;
            lp.reserved=true;
            changed=true;
          }
        }
      }
      if(changed){
        this.players=[...byId.values()];
        save('players',this.players);
        this.active=this.players.find(p=>p.id===this.active.id) || this.players[0];
      }
    }
    // Reserve active player's name globally if opted in
    if(this.active && this.active.publicOptIn!==false && !this.active.reserved){
      await this._reservePlayer(this.active);
    }
    await this.cloud.saveDeviceProfiles(this.players);
    await this.flushQueue();
    this.onChange();
  }

  async _reservePlayer(player){
    if(!player || player.publicOptIn===false) return player?.name;
    const assigned=await this.cloud.reservePlayerName(player.id,player.name);
    if(assigned){
      const idx=this.players.findIndex(p=>p.id===player.id);
      if(idx!==-1){
        this.players[idx]={...this.players[idx],name:assigned,reserved:true};
        if(this.active?.id===player.id) this.active=this.players[idx];
        save('players',this.players);
        this.cloud.saveDeviceProfiles(this.players);
        this.onChange();
      }
    }
    return assigned || player.name;
  }

  statusText(){
    const pending=this.queue.length;
    if(pending>0 && !this.cloud.online) return `Offline • ${pending} skor menunggu`;
    if(pending>0) return `Menyinkronkan (${pending})…`;
    return this.cloud.status || 'Global Realtime';
  }

  watchSong(songId='',mode=this.mode){
    this.cloud.watchSongBoard(songId,mode);
  }

  add(name, publicOptIn=true){
    const players=read('players',this.players).map(p=>({publicOptIn:true,reserved:false,...p}));
    const player={id:identity(),name:unique(name,players),publicOptIn:Boolean(publicOptIn),reserved:false};
    this.players=[...players,player];
    save('players',this.players);
    this.select(player.id);
    if(player.publicOptIn && this.cloud){
      this._reservePlayer(player);
    } else if(this.cloud){
      this.cloud.saveDeviceProfiles(this.players);
    }
    return player;
  }

  setPublicOptIn(playerId, optIn){
    const idx=this.players.findIndex(p=>p.id===playerId);
    if(idx===-1) return;
    this.players[idx]={...this.players[idx],publicOptIn:Boolean(optIn)};
    if(this.active?.id===playerId) this.active=this.players[idx];
    save('players',this.players);
    if(optIn && !this.players[idx].reserved){
      this._reservePlayer(this.players[idx]);
    } else {
      this.cloud.saveDeviceProfiles(this.players);
    }
    this.onChange();
  }

  select(id){
    const match=this.players.find(p=>p.id===id);
    if(!match) return;
    this.active=match;
    save('active',match.id);
  }

  switchMode(mode){
    this.mode=mode;
    save('boardMode',mode);
  }

  stats(id=this.active.id){
    return read('stats.'+id,{move:{total:0,best:{}},basic:{total:0,best:{}}});
  }

  rows(songId='',mode=this.mode) {
    // 1. Local rows (for offline resilience & private local-only profiles)
    const localRows=this.players.map(p=>{
      const group=this.stats(p.id)[mode];
      const record=songId?group.best[songId]:null;
      return {...p,score:songId?record?.best:group.total,at:record?.at ?? group.at ?? 0};
    }).filter(r=>r.score>0);

    // 2. Global realtime rows from Firestore
    let globalRows=[];
    if(!songId){
      globalRows=this.cloud?.globalTotals?.[mode] || [];
    } else {
      const key=`${mode}_${songId}`;
      globalRows=this.cloud?.songBoardCache?.get(key) || [];
      const topRec=this.cloud?.globalRecords?.[mode]?.[songId];
      if(topRec && !globalRows.some(r=>r.id===topRec.id)){
        globalRows=[topRec,...globalRows];
      }
    }

    // 3. Merge by playerId (highest score wins; tie keeps earliest timestamp)
    const merged=new Map();
    for(const r of globalRows){
      if(!r?.id || !(r.score>0)) continue;
      merged.set(r.id,{id:r.id,name:r.name,score:r.score,at:r.at || 0});
    }
    for(const r of localRows){
      const existing=merged.get(r.id);
      if(!existing || r.score>existing.score){
        merged.set(r.id,{id:r.id,name:existing?.name || r.name,score:r.score,at:r.at || 0});
      }
    }

    return [...merged.values()].sort((a,b)=>b.score-a.score || (a.at || 0)-(b.at || 0));
  }

  top(songId,mode=this.mode) {
    const globalRec=songId ? this.cloud?.globalRecords?.[mode]?.[songId] : null;
    const listTop=this.rows(songId,mode)[0] || null;
    if(!globalRec) return listTop;
    if(!listTop) return globalRec;
    if(globalRec.score>listTop.score) return globalRec;
    if(listTop.score>globalRec.score) return listTop;
    return (globalRec.at || 0) <= (listTop.at || 0) ? globalRec : listTop;
  }

  record(player,songId,mode,result){
    const data=this.stats(player.id), group=data[mode];
    const prev=group.best[songId];
    // Compare against LIVE global record (ties stay with first achiever!)
    const previous=this.top(songId,mode)?.score || 0;
    const record=previous>0 && result.stars>previous;
    const now=Date.now();
    group.total+=result.stars;
    group.at=now;
    if(result.stars>0 && result.stars>(prev?.best || 0)){
      group.best[songId]={best:result.stars,bestPlayed:result.played,name:player.name,
        mode,previousBest:record?previous:0,
        duration:result.duration,maxCombo:result.maxCombo,passed:result.passed,at:now};
    }
    const saved=save('stats.'+player.id,data);
    this.switchMode(mode);

    // Enqueue idempotent cloud submission if opted in & eligible non-local song
    const currentPlayer=this.players.find(p=>p.id===player.id) || player;
    if(currentPlayer.publicOptIn!==false && result.stars>0 && isEligibleSongId(songId)){
      const runEntry={
        runId:identity(),
        playerId:currentPlayer.id,
        name:currentPlayer.name,
        songId,
        mode,
        stars:result.stars,
        played:result.played || 0,
        duration:result.duration || 0,
        maxCombo:result.maxCombo || 0,
        passed:Boolean(result.passed),
        at:now
      };
      this.queue=[...this.queue,runEntry];
      save('syncQueue',this.queue);
      this.flushQueue();
    }

    return {saved,record,previous};
  }

  async flushQueue(){
    if(this.flushing || !this.queue.length) return;
    if(typeof navigator!=='undefined' && !navigator.onLine) return;
    this.flushing=true;
    try {
      const remaining=[];
      for(const entry of this.queue){
        const res=await this.cloud.submitRun(entry);
        if(!res.ok && res.retry){
          remaining.push(entry);
        } else if(res.ok && res.finalName){
          const idx=this.players.findIndex(p=>p.id===entry.playerId);
          if(idx!==-1 && this.players[idx].name!==res.finalName){
            this.players[idx]={...this.players[idx],name:res.finalName,reserved:true};
            if(this.active?.id===entry.playerId) this.active=this.players[idx];
            save('players',this.players);
          }
        }
      }
      this.queue=remaining;
      save('syncQueue',this.queue);
    } finally {
      this.flushing=false;
      this.onChange();
    }
  }
}
