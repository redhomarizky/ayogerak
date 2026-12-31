// One run per play. Only previously unseen video time earns points.
export const stages = [{at:.33, goal:3},{at:.66, goal:6},{at:1, goal:10}];
export const target = stages.at(-1).goal;
export function nextStage(stars) {
  return stages.find(s=>stars<s.goal) || stages.at(-1);
}

export class Run {
  constructor(camera) {
    this.camera=camera;
    this.stars=this.combo=this.maxCombo=this.played=this.passive=this.extra=0;
    this.ranges=[];
    this.holds=new Set();
    this.lastMove=-100;
    this.clock=0;
    this.split();
  }

  split(){
    this.span=this.ok=this.held=this.high=0;
    this.raised=false;
    this.side=0;
    this.success=false;
  }

  // Merge ranges so a skipped interval may still be played later.
  cover(a,b){
    let i=0;
    while(i<this.ranges.length && this.ranges[i][1]<a) i++;
    let fresh=b-a, j=i, from=a, to=b;
    while(j<this.ranges.length && this.ranges[j][0]<=b){
      const [l,r]=this.ranges[j++];
      fresh-=Math.max(0,Math.min(b,r)-Math.max(a,l));
      from=Math.min(from,l);to=Math.max(to,r);
    }
    this.ranges.splice(i,j-i,[from,to]);
    return Math.max(0,fresh);
  }

  bonus(base){
    this.success=true;
    this.span=this.ok=0;
    this.combo++;
    this.maxCombo=Math.max(this.combo,this.maxCombo);
    const points=base*(this.combo>=3?2:1);
    this.stars+=points;
    return points;
  }

  basic(duration,ending=false){
    // A small end tolerance covers the last tick between onPause and onEnded.
    const tolerance=ending ? Math.min(.45,duration*.02) : 0;
    const earned=Math.min(target,Math.floor((this.passive+tolerance)*target/duration+1e-7));
    const amount=Math.max(0,earned-this.extra);
    this.extra+=amount;
    this.stars+=amount;
    return amount;
  }

  update(t,d,cue,metrics,playing){
    const last=this.clock, elapsed=t-last;
    this.clock=t;
    if(!playing || elapsed<=0 || elapsed>.7){
      if(elapsed<-.04 || elapsed>.7){
        this.combo=0; this.lastMove=-100; this.split();
      }
      return 0;
    }
    const dt=this.cover(last,t);
    if(dt<1e-6) return 0;
    this.played+=dt;
    if(!this.camera){
      this.passive+=dt;
      return this.basic(d);
    }
    if(!cue || !metrics) return 0;
    const {type,start,end}=cue;
    if(this.current!==start) {
      if(this.current!=null && !this.success && !this.rest && this.span>=.6) this.combo=0;
      this.current=start;
      this.rest=type==='rest';
      this.split();
    }
    if(this.rest) return 0;
    const m=metrics, motion=m.motionEnergy>=12;
    const freeze=type==='freeze' || type==='jumbotron';
    if(motion && !freeze) this.lastMove=t;
    this.span+=dt;
    const length=end-start;
    if(freeze){
      if(this.holds.has(start)) return 0;
      this.held=m.isFrozen && m.motionEnergy<12 ? this.held+dt : 0;
      // Two-second stops leave time for children to react to the call.
      if(this.held>=Math.min(3,length*.6) && start-this.lastMove<6){
        this.holds.add(start);
        return this.bonus(2);
      }
      return 0;
    }

    // Detect one high/low or side-to-side cycle, not every frame of a pose.
    if(type==='jump'){
      if(m.isHandsUp) this.high+=dt;
      if(this.high>=.14) this.raised=true;
      if(this.raised && m.topZoneEnergy<11){
        this.raised=false;this.high=0;
        if(this.span>=.45) return this.bonus(1);
      }
    }
    if(type==='wave' || type==='calm'){
      const diff=m.rightZoneEnergy-m.leftZoneEnergy;
      const side=Math.max(m.leftZoneEnergy,m.rightZoneEnergy)>14 && Math.abs(diff)>5 ? Math.sign(diff) : 0;
      if(side && this.side && side!==this.side && this.span>=.45){
        this.side=0;
        return this.bonus(1);
      }
      if(side) this.side=side;
    }

    // A forgiving fallback for seated players and short cues. Microphone is optional.
    const voice=(type==='sing' || type==='chant') && m.isSinging;
    const active=motion || voice || (type==='jump' && m.isHandsUp) ||
      ((type==='wave' || type==='calm') && m.isWaving && m.motionEnergy>=6) ||
      (type==='look' && m.topZoneEnergy>=10);
    if(active) this.ok+=dt;
    const window=length<3?length*.85:3;
    if(this.span+1e-6>=window){
      if(this.ok+1e-6>=.5*this.span) return this.bonus(1);
      this.combo=0; this.span=this.ok=this.high=0;
      this.raised=false;this.side=0;
    }
    return 0;
  }
}
