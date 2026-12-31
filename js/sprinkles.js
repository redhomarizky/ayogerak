// Small five-pointed stars spring out of the hit icon. Leave the score on its right clear.
const colors=['#ffbd08','#ff64ac','#ffda20','#29cce8','#ac72ff','#ff9630'];
const shape='<svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true"><path d="M12 1.5 15.3 8.4 23 9.4 17.4 14.8 18.9 22.2 12 18.6 5.1 22.2 6.6 14.8 1 9.4 8.7 8.4Z" fill="currentColor" stroke="#fffcec" stroke-width="1.6" stroke-linejoin="round"/></svg>';

export function sprinkleStars(layer,x,y,radius,score,interval=245){
  // Aim away from the digits. Rapid volleys use fewer particles per impact.
  const count=Math.min(12,Math.max(2,Math.ceil(interval/21)));
  const turn=(score*.618)%1;
  const small=layer.id==='arena';
  const radiusPx=Math.max(small?13:19,radius);
  for(let i=0;i<count;i++){
    const index=(i+score)%colors.length;
    const angle=.53+(Math.PI*2-1.06)*(i+turn)/count;
    const strength=((i*7+score*3)%11)/10;
    const distance=radiusPx*(2.85+strength*1.35);
    const size=(small?12:radiusPx*.57)*(1.26-strength*.62);
    const star=document.createElement('div');
    star.className='sprinkle';
    star.setAttribute('aria-hidden','true');
    star.style.left=x+'px';
    star.style.top=y+'px';
    star.style.width=star.style.height=size+'px';
    star.style.color=colors[index];
    star.innerHTML=shape;
    layer.append(star);
    const frames=[];
    for(let k=0;k<=10;k++){
      const t=k/10;
      const length=radiusPx*1.25+(distance-radiusPx*1.25)*(1-(1-t)**2);
      const dx=Math.cos(angle)*length;
      // Keep card sprinkles between the name ribbon and the details under the bar.
      const vertical=small ? length : Math.min(length,radiusPx*(2.12+strength*.55));
      const dy=Math.sin(angle)*vertical+radiusPx*(small?1.15:.46)*t*t;
      const spin=(i%2===0?1:-1)*(t*155+strength*50);
      const scale=.55+.65*Math.sin(Math.PI*Math.min(1,t*1.35))-.45*t;
      frames.push({
        transform:'translate(-50%,-50%) translate('+dx+'px,'+dy+'px) rotate('+spin+'deg) scale('+scale+')',
        opacity:Math.min(1,(1-t)*2.3)
      });
    }
    const animation=star.animate(frames,{duration:380+strength*130,fill:'both'});
    animation.onfinish=animation.oncancel=()=>star.remove();
  }
}
