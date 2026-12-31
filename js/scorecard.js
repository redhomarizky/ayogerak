// The card is painted once at print resolution. During the reveal only the tally
// area changes. Saving always uses the fully painted card, even mid-animation.
import {time} from './catalog.js';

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

function tally(ctx,data,number,progress,pop) {
  const {stars,rounds,played}=data;
  ctx.fillStyle='#fffdf7';ctx.fillRect(68,716,944,306);
  const size=number>=1000?124:number>=100?146:176;
  ctx.font='700 '+size+'px Fredoka, sans-serif';
  const digits=ctx.measureText(String(number)).width;
  const starX=(width-digits-321)/2-24;
  star(ctx,starX,798,73+pop*7);
  ctx.save();
  ctx.translate(starX+110+digits/2,800);
  ctx.scale(1+pop*.075,1+pop*.075);
  line(ctx,String(number),0,7,size,digits+4,'#d9c3ff',700);
  line(ctx,String(number),0,0,size,digits+4,'#692ad7',700);
  ctx.restore();
  line(ctx,'Bintang',starX+digits+299,811,86,321,ink);
  const barWidth=806;
  panel(ctx,137,904,barWidth,35,18,'#e8e0f7');
  panel(ctx,137,904,barWidth,28,14,'#dfd5f0');
  const fill=rounds ? Math.min(stars/rounds,1)*progress : 0;
  if (fill>0){
    const len=Math.max(20,fill*barWidth);
    panel(ctx,137,904,len,35,18,gradient(ctx,904,939,['#ffeb54','#ffbd0b','#ed850a']));
    panel(ctx,144,908,len-14,7,4,'#fff4ae');
    sparkle(ctx,131+len,918,16,'#fff');
  }
  const details=played == null ? '' : '   •   '+time(played)+' bermain';
  line(ctx,number+' dari '+rounds+' ronde'+details,540,985,41,919,'#645583',850,'Nunito');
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

function sendStars(layer,card,count,duration) {
  const box=card.getBoundingClientRect();
  const parent=layer.getBoundingClientRect();
  const targetX=box.left-parent.left+box.width*.45;
  const targetY=box.top-parent.top+box.height*.595;
  for (let i=0; i<count; i++){
    const dot=document.createElement('span');
    dot.textContent='★';
    layer.append(dot);
    const side=i%2?1:-1;
    const dx=side*Math.min(innerWidth*.47,box.width*(.54+.16*(i%3)));
    const dy=-box.height*(.14+.11*(i%4));
    const at=(x,y,r,s)=>'translate('+x+'px,'+y+'px) translate(-50%,-50%) rotate('+r+'deg) scale('+s+')';
    dot.animate([
      {transform:at(targetX+dx,targetY+dy,side*80,.5),opacity:0},
      {transform:at(targetX+dx*.78,targetY+dy-38,side*35,1.15),opacity:1,offset:.34},
      {transform:at(targetX+dx*.24,targetY+dy*.37,-side*10,.85),opacity:1,offset:.82},
      {transform:at(targetX,targetY,0,.22),opacity:0}
    ],{duration:510,delay:(count===1?duration-510:95+i*(duration-580)/(count-1)),fill:'both',easing:'ease-in'});
  }
}

export function showCard(data,effects,saveImage) {
  const canvas=document.getElementById('reward');
  const ctx=canvas.getContext('2d');
  const layer=document.getElementById('spray');
  const save=document.getElementById('png');
  const replay=document.getElementById('reveal');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const {stars,song,name,rounds,played}=data;
  const cover=song.cover==null?'party':song.cover<4?'covers':'dance';
  const final=document.createElement('canvas');
  final.width=canvas.width=width;
  final.height=canvas.height=height;
  const finalCtx=final.getContext('2d');
  const duration=stars ? Math.min(2370,1210+100*stars) : 550;
  let raf=0, disposed=false;
  const canAnimate=()=>!reduced.matches && typeof canvas.animate==='function';
  function stop(){
    cancelAnimationFrame(raf);
    raf=0;
    canvas.getAnimations?.().forEach(a=>a.cancel());
    layer.replaceChildren();
  }
  function complete(cheer){
    cancelAnimationFrame(raf);
    raf=0;
    ctx.clearRect(0,0,width,height);
    ctx.drawImage(final,0,0);
    canvas.dataset.shown=stars;
    replay.dataset.playing='false';
    replay.setAttribute('aria-label','Ulangi animasi skor');
    replay.title='Ulangi animasi skor';
    layer.replaceChildren();
    if(cheer && stars){
      celebrate(layer);
      effects?.triggerRoar('mega');
    }
  }
  function play(){
    stop();
    replay.hidden=!canAnimate();
    if(!canAnimate()) {complete(false);return;}
    replay.dataset.playing='true';
    replay.setAttribute('aria-label','Lewati animasi skor');
    replay.title='Lewati animasi skor';
    canvas.dataset.shown=0;
    ctx.clearRect(0,0,width,height);
    ctx.drawImage(final,0,0);
    tally(ctx,data,0,0,0);
    sendStars(layer,canvas,Math.min(9,stars),duration);
    canvas.animate([
      {transform:'translateY(24px) scale(.84) rotate(-6deg)',opacity:.3},
      {transform:'translateY(-3px) scale(1.035) rotate(1.6deg)',opacity:1,offset:.68},
      {transform:'none',opacity:1}
    ],{duration:490,easing:'ease-out'});
    const start=performance.now();
    let previous=-1,lastChange=0;
    function frame(now){
      if(disposed) return;
      const elapsed=now-start;
      const t=Math.max(0,Math.min(1,(elapsed-300)/(duration-300)));
      const progress=1-Math.pow(1-t,1.4);
      const value=Math.min(stars,Math.floor(progress*stars+.12));
      if (previous!==value) {
        canvas.dataset.shown=value;
        previous=value;lastChange=now;
      }
      const pulse=value ? Math.sin(Math.PI*Math.min(1,(now-lastChange)/170)) : 0;
      tally(ctx,data,value,progress,pulse);
      if(t<1) raf=requestAnimationFrame(frame);
      else complete(true);
    }
    raf=requestAnimationFrame(frame);
  }
  canvas.setAttribute('aria-label',[
    'Kartu Bintang',name,stars+' bintang dari '+rounds+' ronde',
    played==null?'':time(played)+' bermain',song.title,song.channel
  ].filter(Boolean).join(', '));
  replay.onclick=()=>{if(raf){stop();complete(false);}else play();};
  save.onclick=()=>saveImage(final.toDataURL('image/png'),'Kartu-Bintang-BillBotKids.png');
  const motionChange=()=>{if(reduced.matches){stop();complete(false);} replay.hidden=!canAnimate();};
  reduced.addEventListener?.('change',motionChange);
  Promise.all([
    imageFrom('./assets/'+cover+'.webp'),
    data.photo ? imageFrom(data.photo) : null,
    document.fonts.ready
  ]).then(([art,photo])=>{
    if(disposed) return;
    paintCard(finalCtx,data,art,photo);
    tally(finalCtx,data,stars,1,0);
    save.disabled=false;
    canvas.removeAttribute('aria-busy');
    play();
  });
  return ()=>{
    disposed=true;
    stop();
    reduced.removeEventListener?.('change',motionChange);
    effects?.stop();
    effects?.ctx?.close().catch(()=>{});
  };
}
