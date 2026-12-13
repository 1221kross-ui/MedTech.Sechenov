/* Every button is drawn in its own CSS-pixel coordinate system. */
(()=>{
 'use strict';
 const observed=new WeakSet();
 const arrowPath='M248.91 26.9997L243.294 21.4133L244.705 19.9954L252.038 27.2907C252.227 27.4784 252.333 27.7336 252.333 27.9997C252.333 28.2658 252.227 28.5209 252.038 28.7086L244.705 36.0039L243.294 34.586L248.91 28.9997L231.333 28.9997L231.333 26.9997L248.91 26.9997Z';
 function direction(control){
  const href=control.getAttribute('href');
  let external=false;
  if(href&&!control.hasAttribute('data-panel')){try{const url=new URL(href,location.href);external=url.origin!==location.origin;}catch{}}
  control.classList.toggle('external-link',external);
  const arrow=control.querySelector('.button-arrow')||control.querySelector('svg:not(.button-shape)');
  if(arrow&&!arrow.hasAttribute('data-direction-arrow')){
   arrow.classList.add('button-arrow');arrow.setAttribute('viewBox','230 18 24 20');arrow.setAttribute('aria-hidden','true');
   arrow.setAttribute('data-direction-arrow','');arrow.innerHTML='<path d="'+arrowPath+'"/>';
  }
 }
 const f=value=>Number(value.toFixed(6));
 function size(button){
  const svg=button.querySelector('.button-shape'),path=svg?.querySelector('path');if(!path)return;
  const cs=getComputedStyle(button),width=Number.parseFloat(cs.width),height=Number.parseFloat(cs.height);
  if(!width||!height)return;
  const scale=height/56,cut=Math.min(15*scale,width/5),radius=Math.min(8*scale,cut/2,height/4);
  const polygon=[[cut,0],[width,0],[width,height-cut],[width-cut,height],[0,height],[0,cut]];
  const corners=polygon.map((point,i)=>{
   const previous=polygon[(i+polygon.length-1)%polygon.length],next=polygon[(i+1)%polygon.length];
   const a=[previous[0]-point[0],previous[1]-point[1]],b=[next[0]-point[0],next[1]-point[1]];
   const la=Math.hypot(...a),lb=Math.hypot(...b),angle=Math.acos(Math.max(-1,Math.min(1,(a[0]*b[0]+a[1]*b[1])/(la*lb))));
   const distance=Math.min(radius/Math.tan(angle/2),la/3,lb/3);
   return {r:distance*Math.tan(angle/2),incoming:[point[0]+a[0]*distance/la,point[1]+a[1]*distance/la],outgoing:[point[0]+b[0]*distance/lb,point[1]+b[1]*distance/lb]};
  });
  let d='M'+corners[0].incoming.map(f).join(' ');
  corners.forEach((corner,i)=>{
   if(i)d+='L'+corner.incoming.map(f).join(' ');
   d+='A'+[corner.r,corner.r].map(f).join(' ')+' 0 0 1 '+corner.outgoing.map(f).join(' ');
  });
  d+='Z';
  const viewBox='0 0 '+f(width)+' '+f(height);
  if(svg.getAttribute('viewBox')!==viewBox)svg.setAttribute('viewBox',viewBox);
  if(path.getAttribute('d')!==d)path.setAttribute('d',d);
 }
 const observer=new ResizeObserver(entries=>entries.forEach(entry=>size(entry.target)));
 function prepare(node){
  if(node.nodeType!==1)return;
  const buttons=[...(node.matches('.cut-button')?[node]:[]),...node.querySelectorAll('.cut-button')];
  buttons.forEach(button=>{size(button);if(!observed.has(button)){observed.add(button);observer.observe(button)}});
  const controls=[...(node.matches('.cut-button,.text-link')?[node]:[]),...node.querySelectorAll('.cut-button,.text-link')];
  controls.forEach(direction);
 }
 function init(){
  prepare(document.body);
  new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(prepare))).observe(document.body,{childList:true,subtree:true});
 }
 window.SECHENOV_BUTTONS={size};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

/* Home magnetic interaction is reserved for its header and Hero. */
(()=>{
 'use strict';
 const fine=matchMedia('(hover:hover) and (pointer:fine)'),reduce=matchMedia('(prefers-reduced-motion:reduce)');
 const isHome=Boolean(document.getElementById('site'));
 let active=null,raf=0,last=0;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function tick(now){
  raf=0;if(!active)return;
  const dt=Math.min((now-(last||now-16.67))/1000,.04);last=now;const k=1-Math.exp(-dt*9);
  active.x+=(active.tx-active.x)*k;active.y+=(active.ty-active.y)*k;
  active.el.style.setProperty('--mx',active.x.toFixed(2)+'px');active.el.style.setProperty('--my',active.y.toFixed(2)+'px');
  if(!active.hover&&Math.abs(active.x)+Math.abs(active.y)<.05){active.el.style.removeProperty('--mx');active.el.style.removeProperty('--my');active=null;last=0;return;}
  if(active.hover&&Math.abs(active.x-active.tx)+Math.abs(active.y-active.ty)<.05)return;
  raf=requestAnimationFrame(tick);
 }
 function wake(){if(!raf){last=0;raf=requestAnimationFrame(tick);}}
 function reset(instant=false){
  if(!active)return;
  if(instant){active.el.style.removeProperty('--mx');active.el.style.removeProperty('--my');active=null;cancelAnimationFrame(raf);raf=0;last=0;}
  else{active.hover=false;active.tx=active.ty=0;wake();}
 }
 document.addEventListener('pointermove',event=>{
  if(event.pointerType!=='mouse'||!fine.matches||reduce.matches){reset(true);return;}
  const button=event.target.closest('.cut-button:not(:disabled)');
  if(!button){reset();return;}
  if(isHome&&!button.closest('.site-header,.hero')){reset(true);return;}
  if(active?.el!==button){reset(true);const rect=button.getBoundingClientRect();active={el:button,cx:rect.left+rect.width/2,cy:rect.top+rect.height/2,x:0,y:0,tx:0,ty:0,hover:true};}
  active.hover=true;active.tx=clamp((event.clientX-active.cx)*.15,-8,8);active.ty=clamp((event.clientY-active.cy)*.2,-5,5);wake();
 },{passive:true});
 document.addEventListener('mouseleave',()=>reset());
 document.addEventListener('visibilitychange',()=>{if(document.hidden)reset(true);});
 window.addEventListener('scroll',()=>reset(true),{passive:true});
 window.addEventListener('pagehide',()=>reset(true));
 reduce.addEventListener('change',()=>reset(true));fine.addEventListener('change',()=>reset(true));
})();

function setupPanel(dialog){
 const heading=dialog.querySelector('h2');
 if(heading){heading.id='panel-heading';dialog.setAttribute('aria-labelledby',heading.id)}
 else dialog.removeAttribute('aria-labelledby');
 const address=dialog.querySelector('.contact-email');
 const copy=dialog.querySelector('.copy-email');
 if(!address||!copy)return;
 const email=address.getAttribute('href').slice(7).split('?')[0];
 if(document.documentElement.dataset.project==='clinic'){
  address.href='mailto:'+email+'?subject='+encodeURIComponent('Сайт клиники — обсуждение задачи');
 }
 const status=copy.nextElementSibling;
 copy.onclick=async()=>{
  status.textContent='';
  try{
   await navigator.clipboard.writeText(email);
   status.textContent='Адрес скопирован';
  }catch{
   if(!copy.isConnected||!dialog.open)return;
   const node=address.firstChild;
   const range=document.createRange(),selection=getSelection();
   range.setStart(node,0);range.setEnd(node,email.length);
   selection.removeAllRanges();selection.addRange(range);
   status.textContent='Скопируйте выделенный адрес вручную.';
  }
 };
}
