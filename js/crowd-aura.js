import {createTingBuffer,tingRate,loadClips} from './ting.js?v=bintang44';

export class ConcertAuraEngine {
  constructor(){
    this.ctx=null;
    this.enabled=true;
    this.running=false;
    this.voices=new Set();
    this.generation=0;
  }

  ensureContext(){
    if(!this.enabled) return null;
    if(!this.ctx){
      const AudioCtx=window.AudioContext || window.webkitAudioContext;
      if(!AudioCtx) return null;
      try{this.ctx=new AudioCtx();}catch{return null;}
      this.master=this.ctx.createGain();
      this.master.gain.value=.45;
      this.master.connect(this.ctx.destination);
      this.ting=createTingBuffer(this.ctx);
      this.clips=loadClips(this.ctx);
    }
    if(this.ctx.state==='suspended') this.ctx.resume().catch(()=>{});
    return this.ctx;
  }

  start(intro=true){
    this.running=this.enabled;
    if(this.ensureContext() && intro){
      // A very quiet two-note pickup, distinct from the record cue.
      this.strike(this.ting,.67,.18);
      this.strike(this.ting,1,.17,.115);
    }
  }

  setEnabled(value){
    this.enabled=Boolean(value);
    if(!this.enabled) this.stop();
    return this.enabled;
  }

  cancelSounds(){
    this.generation++;
    for(const source of this.voices) source.stop();
    this.voices.clear();
  }

  stop(){
    this.running=false;
    this.cancelSounds();
  }

  dispose(){
    this.stop();
    if(this.ctx && this.ctx.state!=='closed') this.ctx.close().catch(()=>{});
  }

  strike(buffer,rate,volume,delay=0){
    if(!this.enabled || !this.running || !buffer) return;
    const ctx=this.ensureContext();
    if(!ctx) return;
    const source=ctx.createBufferSource();
    const level=ctx.createGain();
    source.buffer=buffer;
    source.playbackRate.value=rate;
    level.gain.value=volume;
    source.connect(level);
    level.connect(this.master);
    this.voices.add(source);
    source.onended=()=>this.voices.delete(source);
    source.start(ctx.currentTime+delay);
  }

  playStars(total,amount=1,interval=245){
    if(!this.running || total<1) return;
    const count=Math.min(amount,total);
    const spacing=count>1?90:interval;
    const density=Math.min(1,Math.sqrt(Math.max(16,spacing)/170));
    for(let i=0;i<count;i++){
      const rate=tingRate(total-count+i+1);
      this.strike(this.ting,rate,.66*density/Math.pow(rate,.36),i*spacing/1000);
    }
  }

  async playCue(name,delay=0){
    if(!this.running || !this.clips) return;
    const id=this.generation;
    const buffer=await this.clips[name];
    if(id!==this.generation || !this.running) return;
    if(!buffer){this.playStars(8,3);return;}
    this.strike(buffer,1,{Salip:.54,Tuntas:.86,Rekor:.95}[name],delay);
  }
}
