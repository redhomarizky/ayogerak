// BillBot trophy in card coordinates. Rasterize the bevels once per celebration.
const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));

export function makePrize(){
  const art=document.createElement('canvas');
  art.width=1152;art.height=992;
  const c=art.getContext('2d');
  c.scale(2,2);c.translate(288,234);
  c.lineCap=c.lineJoin='round';
  const shade=(x,y,u,v,...colors)=>{
    const g=c.createLinearGradient(x,y,u,v);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  };
  const metal=shade(-165,0,165,0,'#b94b00','#ffb311','#fff8a5','#ffdc2b','#ffaf09','#ffde45','#ae4900');
  const lip=shade(0,-176,0,-115,'#fffcdb','#ffe84a','#ffae0e','#c66300');
  function draw(path,fill,edge,width=5){
    const p=typeof path==='string'?new Path2D(path):path;
    if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke(p);}
    if(fill){c.fillStyle=fill;c.fill(p);}
  }
  function rect(x,y,w,h,r,...style){
    const p=new Path2D();p.roundRect(x,y,w,h,r);draw(p,...style);
  }
  function oval(x,y,w,h,...style){
    const p=new Path2D();p.ellipse(x,y,w,h,0,0,Math.PI*2);draw(p,...style);
  }
  const amber='#ae4a05',light='#fffbc1';
  for(const side of [1,-1]){
    c.save();c.scale(side,1);
    const handle='M142 -117 C317 -178 264 47 107 44';
    draw(handle,null,'#75300d',45);
    draw(handle,null,shade(0,-138,0,46,'#ffed56','#ffc129','#cb5d00'),36);
    draw('M161 -119 C302 -157 245 34 124 36',null,'#fff9a6',8);
    c.restore();
  }
  draw('M-43 68 Q-22 116 -56 136 L-97 163 H97 L56 136 Q22 116 43 68Z',
    shade(-50,0,53,0,amber,'#fff58a','#ffb801',amber),amber,9);
  rect(-58,97,116,29,14,metal,amber,7);
  rect(-103,151,206,39,16,metal,amber,8);
  rect(-126,166,252,72,23,shade(0,165,0,235,'#9551ea','#5326a5','#28115b'),'#37124e',10);
  rect(-132,218,264,26,13,metal,amber,7);
  draw('M-162 -139 Q-164 100 0 108 Q164 100 162 -139 Z',metal,amber,11);
  draw('M-146 -116 Q-131 28 -76 57 Q-123 8 -122 -112Z',light);
  draw('M82 62 Q138 39 153 -98 L131 -87 Q132 9 82 62Z','#e68109');
  rect(-183,-175,366,56,26,lip,amber,9);
  rect(-166,-168,332,12,6,light);
  oval(-129,-144,15,8,'#fff');
  rect(-108,-91,216,142,62,shade(0,-90,0,51,'#ac4604','#ffc544','#fff399'));
  rect(-98,-81,196,119,52,shade(0,-81,0,39,'#393271','#180e38','#171137'),'#ffec88',5);
  draw('M-80 -42 Q-66 -80 23 -66 L-53 -24Z','#ffffff17');
  c.save();c.shadowColor='#00e9ff';c.shadowBlur=18;
  for(const x of [-53,53]){
    c.save();c.translate(x,-26);draw('M-16 4 Q0 -24 16 4',null,'#64fffb',13);c.restore();
    oval(x,-1,12,6,'#ff78b1');
  }
  draw('M-20 -10 Q0 -5 20 -10 Q17 16 0 16 Q-17 16 -20 -10Z','#56f8ff');
  c.restore();
  for(const side of [-1,1]) oval(side*79,193,7,7,light);
  draw('M0 157 L12 181 39 185 19 204 24 231 0 218 -24 231 -19 204 -39 185 -12 181Z',
    shade(0,156,0,231,'#fff4a4','#ffd310','#ff8c0a'),light,6);
  for(const [x,y,r] of [[-148,-160,46],[174,-77,25],[92,159,21],[-62,37,14]]){
    c.save();c.translate(x,y);c.scale(r/30,r/30);
    draw('M0 -30 Q4 -4 28 0 Q4 4 0 30 Q-4 4 -28 0 Q-4 -4 0 -30Z','#fff',light,2);c.restore();
  }
  return art;
}

export function paintRecord(ctx,prize,oldScore,stars,ms=2600){
  // The brass accent lands at 0.82s. The cup then settles clear of the photo.
  const enter=clamp(ms/360), dock=smooth((ms-1630)/700);
  const accent=Math.exp(-(((ms-848)/115)**2));
  ctx.save();
  ctx.beginPath();ctx.roundRect(30,26,1020,624,56);ctx.clip();
  const gold=ctx.createLinearGradient(0,26,0,125);
  ['#fff6a1','#ffd52d','#ffae12'].forEach((color,i)=>gold.addColorStop(i*.5,color));
  ctx.fillStyle=gold;ctx.fillRect(30,26,1020,100);
  ctx.fillStyle='#67250c';ctx.textBaseline='middle';ctx.textAlign='center';
  ctx.font='700 53px Fredoka, sans-serif';
  ctx.fillText('REKOR BARU!',321,80,495);
  ctx.fillStyle='#53209e';ctx.beginPath();ctx.roundRect(570,41,434,71,35);ctx.fill();
  ctx.fillStyle='#fff8c6';ctx.font='900 44px Nunito, sans-serif';
  ctx.fillText(oldScore+'  ★   →   '+stars+'  ★',787,79,384);
  const light=smooth(ms/205)*(1-dock);
  if(light>0){
    ctx.save();
    ctx.beginPath();ctx.rect(30,125,1020,405);ctx.clip();
    ctx.globalAlpha=light;
    const glow=ctx.createRadialGradient(540,338,30,540,338,560);
    glow.addColorStop(0,'#fff4a3');glow.addColorStop(.48,'#a745ceef');glow.addColorStop(1,'#37148aee');
    ctx.fillStyle=glow;ctx.fillRect(30,125,1020,405);
    ctx.translate(540,330);ctx.rotate(ms*.00028);
    ctx.fillStyle='rgba(255,237,152,'+(.12+accent*.17)+')';
    for(let i=0;i<19;i++){
      ctx.rotate(Math.PI*2/19);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(580,-42);ctx.lineTo(580,42);ctx.fill();
    }
    for(let i=0;i<23;i++){
      ctx.rotate(2.4);const r=210+((i*57)%300);
      const s=4+13*(.5+.5*Math.sin(.006*ms+2*i));
      ctx.fillStyle=i%3?'#fff8be':'#ffce32';
      ctx.beginPath();ctx.moveTo(r,-s);ctx.lineTo(r+s*.3,-s*.24);ctx.lineTo(r+s,0);
      ctx.lineTo(r+s*.24,s*.21);ctx.lineTo(r,s);ctx.lineTo(r-s*.25,s*.22);
      ctx.lineTo(r-s,0);ctx.lineTo(r-s*.25,-s*.21);ctx.fill();
    }
    ctx.restore();
  }
  const bounce=1+2.8*(enter-1)**3+1.8*(enter-1)**2;
  const size=(.71*bounce+.1*accent)*(1-dock)+.35*dock;
  ctx.translate(540-390*dock,327-85*dock+80*(1-enter)-78*Math.sin(Math.PI*dock));
  ctx.rotate(-.38*(1-enter)+.05*Math.sin(ms*.009)*(1-dock)-.14*dock);
  ctx.scale(size,size);
  ctx.shadowBlur=16;ctx.shadowOffsetY=8;ctx.shadowColor='#42137688';
  ctx.drawImage(prize,-288,-234,576,496);
  ctx.restore();
}
