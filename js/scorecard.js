import {makePrize,paintRecord} from './victory.js';
import {sprinkleStars} from './sprinkles.js';
// The card is painted once at print resolution. During the reveal only the tally
// area changes. Saving always uses the fully painted card, even mid-animation.
import {target} from './points.js';
import {time} from './catalog.js?v=bintang4';

const width = 1080, height = 1350;
const gold = ['#fff9b0','#ffcf36','#fff497','#ffa221','#ffdc52'];
const violet = ['#874dff','#6931de','#5123b4'];
const ink = '#32205e';

function imageFrom(src) {
  const img = new Image();
  img.src = src;
  return img.decode().then(() => img).catch(() => null);
}

function gradient(ctx, from, to, colors) {
  const wash = ctx.createLinearGradient(0, from, 0, to);
  colors.forEach((c,i) => wash.addColorStop(i/(colors.length-1),c));
  return wash;
}

function panel(ctx,x,y,w,h,r,fill) {
  ctx.beginPath();
  ctx.roundRect(x,y,w,h,r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function line(ctx,text,x,y,size,maxWidth,color,weight=650,family='Fredoka') {
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const font = px => weight+' '+px+'px '+family+', sans-serif';
  ctx.font = font(size);
  const measured = ctx.measureText(text).width;
  if (measured>maxWidth) {
    const fitted = Math.max(size*.64, size*maxWidth/measured);
    ctx.font = font(fitted);
    if (ctx.measureText(text).width>maxWidth) {
      const chars = Array.from(text);
      while (chars.length && ctx.measureText(chars.join('')+'…').width>maxWidth) chars.pop();
      text = chars.join('')+'…';
    }
  }
  ctx.fillText(text,x,y,maxWidth);
}

function sparkle(ctx,x,y,r,fill){
  ctx.save();
  ctx.translate(x,y);
  ctx.fillStyle=fill;
  ctx.beginPath();
  ctx.moveTo(0,-r);
  for(let i=0; i<4; i++){
    ctx.quadraticCurveTo(r*.12,-r*.12,r,0);
    ctx.rotate(Math.PI/2);
  }
  ctx.fill();
  ctx.restore();
}

function star(ctx,x,y,r){
  const shape = new Path2D('M-10 -86Q0 -107 10 -86L33 -43 82 -35Q105 -31 89 -14L53 21 61 72Q64 95 43 84L0 61 -43 84Q-64 95 -61 72L-53 21 -89 -14Q-105 -31 -82 -35L-33 -43Z');
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(r/100,r/100);
  ctx.rotate(-.12);
  ctx.lineJoin='round';
  ctx.lineWidth=10;
  ctx.strokeStyle='#ee8d06';
  ctx.fillStyle='#e68913';
  ctx.translate(0,6);
  ctx.fill(shape);ctx.stroke(shape);
  ctx.translate(0,-6);
  ctx.fillStyle=gradient(ctx,-100,95,['#fffbae','#ffeb41','#ffbc04']);
  ctx.strokeStyle='#ffa616';
  ctx.stroke(shape);ctx.fill(shape);
  ctx.lineWidth=4;ctx.strokeStyle='#fff486';ctx.stroke(shape);
  ctx.lineWidth=10;ctx.strokeStyle='#fffce2';ctx.lineCap='round';
  ctx.stroke(new Path2D('M-16 -51L-3 -76M-70 -20L-41 -25'));
  ctx.restore();
}

function portrait(ctx,art,photo,cover){
  ctx.save();
  panel(ctx,30,32,1020,620,59,'#7f49e9');
  ctx.clip();
  if (art) {
    if(cover == null) ctx.drawImage(art,30,117,1020,535);
    else {
      const w=art.width/2,h=art.height/2;
      ctx.drawImage(art,(cover%2)*w+2,(Math.floor(cover/2)%2)*h+2,
        w-4,h-4,30,110,1020,548);
    }
  }
  if(photo) {
    ctx.save();
    ctx.translate(780,337);
    ctx.scale(.94,.94);
    ctx.rotate(.085);
    ctx.shadowBlur=25;
    ctx.shadowColor='#24085988';
    panel(ctx,-237,-181,474,362,28,'white');
    ctx.shadowBlur=0;
    panel(ctx,-224,-168,448,336,16,ink);
    ctx.clip();
    ctx.drawImage(photo,-224,-168,448,336);
    ctx.restore();
  }
  ctx.fillStyle=gradient(ctx,465,660,['#481cb100','#321569aa']);
  ctx.fillRect(30,465,1020,195);
  panel(ctx,30,26,1020,96,0,gradient(ctx,15,124,violet));
  ctx.fillStyle='#ffe176';
  ctx.fillRect(30,118,1020,7);
  line(ctx,'KARTU BINTANG',540,80,54,605,'#fff',700);
  for(const sign of [-1,1]){
    sparkle(ctx,540+sign*306,76,25,'#ffde55');
    sparkle(ctx,540+sign*353,78,12,'#fff');
  }
  ctx.restore();
}

function ribbon(ctx,name) {
  ctx.save();
  ctx.fillStyle='#481a9a';
  ctx.fill(new Path2D('M74 586L240 572V706L74 715L119 650ZM1006 586L840 572V706L1006 715L961 650Z'));
  ctx.fillStyle='#2e126c';
  ctx.fill(new Path2D('M155 668L240 706V649ZM925 668L840 706V649Z'));
  panel(ctx,151,537,778,138,34,'#381780');
  panel(ctx,151,530,778,136,34,gradient(ctx,530,666,gold));
  panel(ctx,159,538,762,120,27,gradient(ctx,538,658,violet));
  sparkle(ctx,213,599,24,'#fde86b');
  sparkle(ctx,867,599,24,'#fde86b');
  line(ctx,name,540,603,77,579,'white',650);
  ctx.restore();
}

function paintCard(ctx,data,art,photo) {
  const {song,name}=data;
  panel(ctx,1,1,width-2,height-2,96,'#fff5bc');
  panel(ctx,6,6,width-12,height-12,91,gradient(ctx,0,height,gold));
  panel(ctx,21,21,width-42,height-42,78,'#8d4d12');
  panel(ctx,25,25,width-50,height-50,74,'#fffdf7');
  portrait(ctx,art,photo,song.cover);
  ribbon(ctx,name);
  ctx.save();
  ctx.setLineDash([13,15]);
  ctx.lineWidth=4;
  ctx.strokeStyle='#e4d9f0';
  ctx.beginPath();
  ctx.moveTo(80,1033);ctx.lineTo(1000,1033);ctx.stroke();
  ctx.restore();
  line(ctx,song.title,540,1106,62,909,ink);
  line(ctx,song.channel,540,1178,40,885,'#70658c',850,'Nunito');
  panel(ctx,29,1223,1022,98,[0,0,62,62],gradient(ctx,1223,1321,violet));
  line(ctx,'Ayo Gerak!',315,1276,47,368,'white',700);
  sparkle(ctx,540,1270,20,'#ffe16a');
  line(ctx,'BillBotKids',767,1276,47,368,'#ffe269',700);
  for(const [x,y,r] of [[52,56,29],[1028,521,35],[34,854,24],[991,1316,21]]) sparkle(ctx,x,y,r,'#fff');
}

// A fixed score column keeps the landing point still through 9 → 10 and 99 → 100.
function scoreLayout(total){
  const n=String(total).length;
  const digits=[0,114,208,274,314][n] || 326;
  const size=[0,176,176,146,124][n] || Math.min(108,486/n);
  return {digits,size,x:(width-digits-405)/2,y:790};
}

function tally(ctx,base,layout,data,number,pop){
  const {played,passed,maxCombo}=data;
  const {x,y,digits,size}=layout;
  // Restore the ribbon and empty paper under the growing star on every frame.
  ctx.drawImage(base,48,660,984,364,48,660,984,364);

  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(pop*.19);
  star(ctx,0,0,67+pop*46);
  ctx.restore();
  ctx.save();
  ctx.translate(x+111+digits/2+13*pop,800);
  ctx.scale(1+pop*.085,1+pop*.085);
  line(ctx,String(number),0,7,size,digits,'#d9c3ff',700);
  line(ctx,String(number),0,0,size,digits,'#692ad7',700);
  ctx.restore();
  line(ctx,'Bintang',x+digits+300+pop*6,811,86+pop*4,321,ink);

  const barWidth=806;
  panel(ctx,137,904,barWidth,35,18,'#e8e0f7');
  panel(ctx,137,904,barWidth,28,14,'#dfd5f0');
  const fill=Math.min(1,number/target);
  if (fill>0){
    const len=Math.max(20,fill*barWidth);
    panel(ctx,137,904,len,35,18,gradient(ctx,904,939,['#ffeb54','#ffbd0b','#ed850a']));
    panel(ctx,144,908,len-14,7,4,'#fff4ae');
    sparkle(ctx,131+len,918,16,'#fff');
  }
  const status=passed==null?'Arsip':passed && number>=target?'Tuntas!':'Target '+target+' ★';
  const combo=maxCombo?'Kombo '+maxCombo+(maxCombo>=3?' ×2':''):data.mode==='basic'?'Tanpa kamera':'';
  const details=[status,combo,played==null?'':time(played)].filter(Boolean).join('   •   ');
  line(ctx,details,540,985,42,919,'#645583',850,'Nunito');
}

// These pieces live outside the card so a screenshot of the card and an
// exported PNG have the same artwork after the celebration is over.
function celebrate(layer) {
  const colors=['#ffda42','#f869b0','#4ff5ef','#b898ff','#ff9747'];
  const cx=layer.clientWidth/2, cy=layer.clientHeight/2;
  const spread=Math.min(cx*.28,cy*.5);
  const fragment=document.createDocumentFragment();
  for(let i=0;i<54;i++){
    const bit=document.createElement('i');
    const side=i%2?1:-1;
    const speed=.62+Math.random()*1.02;
    const drift=.22+Math.random()*1.36;
    const x=cx+side*Math.min(cx*.48,202);
    const y=cy+spread*(Math.random()*.65-.4);
    bit.style.background=colors[i%colors.length];
    fragment.append(bit);
    const frames=Array.from({length:24},(_,index)=>{
      const t=index/23;
      const dx=side*(1-Math.pow(1-t,3))*drift*spread;
      const dy=cy*((2+speed*2)*t*t-(1+speed*2)*t);
      return {transform:'translate('+(x+dx)+'px,'+(y+dy)+'px) rotate('+(i*35+530*t)+'deg) rotateX('+(t*810)+'deg)',
        opacity:Math.min(1,(1-t)*4)};
    });
    bit.animate(frames,{duration:1250+Math.random()*540,delay:Math.random()*130,fill:'forwards'});
  }
  layer.append(fragment);
}

// Impact, displayed total, and bounce use the same clock. Pool only visible stars.
function shower(layer,card,layout,count,interval){
  const flight=490;
  const pool=Array.from({length:Math.min(count,Math.ceil(flight/interval)+1,50)},()=>{
    const dot=document.createElement('span');
    dot.textContent='★';layer.append(dot);
    return dot;
  });
  return (ms,landed,impact)=>{
    const box=card.getBoundingClientRect(), parent=layer.getBoundingClientRect();
    const x=box.left-parent.left+box.width*layout.x/width;
    const y=box.top-parent.top+box.height*layout.y/height;
    if(impact) sprinkleStars(layer,x,y,67*box.width/width,landed,landed===count?245:interval);
    pool.forEach((dot,j)=>{
      const i=landed+j;
      const p=1-(650+i*interval-ms)/flight;
      dot.hidden=i>=count || p<0;
      if(dot.hidden) return;
      const side=i%2?1:-1;
      const dx=side*box.width*(.54+.12*(i%3))*(1-p*p);
      const dy=-box.height*(.19+.09*(i%4))*(1-p)-box.height*.11*Math.sin(Math.PI*p);
      dot.style.opacity=String(Math.min(1,p*6));
      dot.style.transform='translate('+(x+dx)+'px,'+(y+dy)+'px) translate(-50%,-50%) rotate('+(side*110*(1-p))+'deg) scale('+(.48+.72*Math.sin(Math.PI*p))+')';
    });
  };
}

export function showCard(data,effects,saveImage) {
  const canvas=document.getElementById('reward');
  const ctx=canvas.getContext('2d');
  const layer=document.getElementById('spray');
  const save=document.getElementById('png');
  const replay=document.getElementById('reveal');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const {stars,song,name,played}=data;
  const cover=song.cover==null?'party':song.cover<4?'covers':'dance';
  const layout=scoreLayout(stars);
  const base=document.createElement('canvas');
  base.width=width;base.height=height;
  const final=document.createElement('canvas');
  final.width=canvas.width=width;
  final.height=canvas.height=height;
  const finalCtx=final.getContext('2d');
  const heading=document.getElementById('dialogTitle');
  const ordinary=heading.textContent;
  const special=data.previousBest>0 && stars>data.previousBest;
  const prize=special?makePrize():null;
  const interval=Math.min(245,7600/Math.max(1,stars-1));
  const countEnd=stars?1180+(stars-1)*interval:550;
  let raf=0,disposed=false;
  const canAnimate=()=>!reduced.matches && typeof canvas.animate==='function';
  function stop(){
    effects?.cancelSounds();
    cancelAnimationFrame(raf);
    raf=0;
    canvas.getAnimations?.().forEach(a=>a.cancel());
    heading.getAnimations?.().forEach(a=>a.cancel());
    layer.replaceChildren();
  }
  function title(won,animate=false){
    heading.classList.toggle('recordTitle',won);
    heading.textContent=won?'Rekor Baru!':ordinary;
    if(won && animate){
      heading.animate([
        {transform:'scale(.46) rotate(-6deg)',opacity:.3},
        {transform:'scale(1.16) rotate(2deg)',opacity:1,offset:.42},
        {transform:'scale(.96)',offset:.76},
        {transform:'none'}
      ],{duration:550,easing:'ease-out'});
    }
  }
  function complete(){
    cancelAnimationFrame(raf);
    raf=0;
    ctx.clearRect(0,0,width,height);
    ctx.drawImage(final,0,0);
    canvas.dataset.shown=stars;
    title(special);
    replay.dataset.playing='false';
    replay.setAttribute('aria-label','Ulangi animasi skor');
    replay.title='Ulangi animasi skor';
  }
  function play(){
    stop();
    title(false);
    replay.hidden=!canAnimate();
    if(!canAnimate()){
      complete();
      if(stars) effects?.playCue(special?'Rekor':'Tuntas');
      return;
    }
    replay.dataset.playing='true';
    replay.setAttribute('aria-label','Lewati animasi skor');
    replay.title='Lewati animasi skor';
    canvas.dataset.shown=0;
    ctx.clearRect(0,0,width,height);
    ctx.drawImage(base,0,0);
    tally(ctx,base,layout,data,0,0);
    const fly=shower(layer,canvas,layout,stars,interval);
    canvas.animate([
      {transform:'translateY(24px) scale(.84) rotate(-6deg)',opacity:.3},
      {transform:'translateY(-3px) scale(1.035) rotate(1.6deg)',opacity:1,offset:.68},
      {transform:'none',opacity:1}
    ],{duration:490,easing:'ease-out'});
    let lastFrame=performance.now(),elapsed=0,previous=0;
    const maxStep=Math.min(120,Math.max(40,interval*.8));
    function frame(now){
      if(disposed) return;
      elapsed+=Math.min(maxStep,Math.max(0,now-lastFrame));
      lastFrame=now;
      const value=Math.min(stars,Math.max(0,1+Math.floor((elapsed-650)/interval)));
      const impact=value>0 && value!==previous;
      fly(elapsed,value,impact);
      if(impact){
        canvas.dataset.shown=value;
        effects?.playStars(value,1,interval);
        if(special && previous<=data.previousBest && value>data.previousBest) title(true,true);
        previous=value;
      }
      const age=elapsed-(650+(value-1)*interval);
      const phase=Math.min(1,Math.max(0,age/Math.min(235,value===stars?235:interval)));
      const strength=value===stars?1:Math.min(1,interval/110);
      const pulse=value?strength*(1-phase)**2*(1+.31*Math.sin(phase*Math.PI*3)):0;
      tally(ctx,base,layout,data,value,pulse);
      if(elapsed<countEnd){raf=requestAnimationFrame(frame);return;}
      layer.replaceChildren();
      if(!stars){complete();return;}
      effects?.playCue(special?'Rekor':'Tuntas');
      if(!special){complete();celebrate(layer);return;}
      // Match the cup and the second confetti burst to the record fanfare.
      const start=now;
      let burst=false;
      function victoryFrame(t){
        if(disposed) return;
        const ms=t-start;
        if(ms>=2330){complete();return;}
        ctx.drawImage(base,0,0,width,658,0,0,width,658);
        paintRecord(ctx,prize,data.previousBest,stars,ms);
        if(!burst && ms>=820){
          burst=true;
          celebrate(layer);
          canvas.animate([{transform:'scale(1)'},{transform:'scale(1.035)',offset:.26},{transform:'none'}],{duration:390});
        }
        raf=requestAnimationFrame(victoryFrame);
      }
      victoryFrame(now);
    }
    raf=requestAnimationFrame(frame);
  }

  canvas.setAttribute('aria-label',[
    'Kartu Bintang',name,stars+' bintang',special?'Rekor baru, sebelumnya '+data.previousBest+' bintang':'',data.passed?'Lagu tuntas':'Target '+target+' bintang',data.maxCombo?'Kombo '+data.maxCombo:'',
    played==null?'':time(played)+' bermain',song.title,song.channel
  ].filter(Boolean).join(', '));
  replay.onclick=()=>{if(raf){stop();complete();}else play();};
  save.onclick=()=>saveImage(final.toDataURL('image/png'),'Kartu-Bintang-BillBotKids.png');
  const motionChange=()=>{if(reduced.matches){stop();complete();} replay.hidden=!canAnimate();};
  reduced.addEventListener?.('change',motionChange);
  Promise.all([
    imageFrom('./assets/'+cover+'.webp'),
    data.photo ? imageFrom(data.photo) : null,
    document.fonts.ready
  ]).then(([art,photo])=>{
    if(disposed) return;
    paintCard(base.getContext('2d'),data,art,photo);
    finalCtx.drawImage(base,0,0);
    tally(finalCtx,base,layout,data,stars,0);
    if(special) paintRecord(finalCtx,prize,data.previousBest,stars);
    save.disabled=false;
    canvas.removeAttribute('aria-busy');
    play();
  });
  return ()=>{
    disposed=true;
    heading.classList.remove('recordTitle');
    stop();
    reduced.removeEventListener?.('change',motionChange);
    effects?.dispose();
  };
}
