/* Shared menu and cursor behaviour, matching the approved home page. */
(()=>{
 'use strict';
 const dialog=document.getElementById('dialog'),content=document.getElementById('dialog-content'),close=document.getElementById('dialog-close'),menu=document.getElementById('menu-button');
 let lastFocus=null,savedScroll=0,savedX=0;
 function openDialog(kind){
  if(!window.SECHENOV_SHELL_PANELS[kind])return;
  dialog.dataset.kind=kind;
  if(!dialog.open){
   lastFocus=document.activeElement;savedScroll=scrollY;savedX=scrollX;
   document.body.style.left=(-savedX)+'px';document.body.style.top=(-savedScroll)+'px';document.body.style.width=document.documentElement.clientWidth+'px';
   document.body.classList.add('modal-open');dialog.showModal();
  }
  content.innerHTML=window.SECHENOV_SHELL_PANELS[kind];setupPanel(dialog);dialog.scrollTop=0;close.focus();hideCursor();
  menu?.setAttribute('aria-expanded',String(kind==='menu'));
 }
 function closeDialog(){
  dialog.close();document.body.classList.remove('modal-open');document.body.style.top='';document.body.style.left='';document.body.style.width='';
  scrollTo({top:savedScroll,left:savedX,behavior:'instant'});lastFocus?.focus({preventScroll:true});menu?.setAttribute('aria-expanded','false');
 }
 document.addEventListener('click',event=>{
  const panel=event.target.closest('[data-panel]');
  if(panel&&!(panel.href&&(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey))){event.preventDefault();openDialog(panel.dataset.panel);return;}
  if(dialog.open&&event.target.closest('[data-site-scene]'))closeDialog();
 });
 menu?.setAttribute('aria-haspopup','dialog');menu?.setAttribute('aria-controls','dialog');menu?.setAttribute('aria-expanded','false');
 menu?.addEventListener('click',()=>openDialog('menu'));
 close?.addEventListener('click',closeDialog);
 dialog?.addEventListener('cancel',event=>{event.preventDefault();closeDialog();});
 dialog?.addEventListener('click',event=>{if(event.target===dialog)closeDialog();});

 const ring=document.getElementById('cursor-ring'),glow=document.getElementById('site-cursor-glow'),canvas=document.getElementById('cursor-trail'),ctx=canvas?.getContext('2d');
 const reduced=matchMedia('(prefers-reduced-motion:reduce)'),fine=matchMedia('(hover:hover) and (pointer:fine)');
 const cursor={active:false,x:0,y:0,tx:0,ty:0,hover:false,pressed:false};
 let points=[],width=0,height=0,raf=0,last=0,ready=false;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
 function blocked(){return !ready||reduced.matches||!fine.matches||document.hidden||dialog?.open;}
 function resize(){
  if(!ctx)return;width=innerWidth;height=innerHeight;const dpr=Math.min(devicePixelRatio||1,1.5);
  canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);points=[];
 }
 function hideCursor(){
  cursor.active=false;cursor.pressed=false;if(ring)ring.style.opacity='0';if(glow)glow.style.opacity='0';
  cancelAnimationFrame(raf);raf=0;last=0;points=[];ctx?.clearRect(0,0,width,height);
 }
 function drawTrail(dt){
  points.forEach(p=>p.age+=dt);points=points.filter(p=>p.age<.56);
  const previous=points[points.length-1];
  if(!previous||Math.hypot(cursor.x-previous.x,cursor.y-previous.y)>.55){points.push({x:cursor.x,y:cursor.y,age:0});if(points.length>72)points.shift();}
  ctx.clearRect(0,0,width,height);ctx.strokeStyle=window.SECHENOV_THEME.color('#21108e','#dbff73');ctx.lineWidth=1.35;ctx.lineCap='round';ctx.lineJoin='round';ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=9;
  for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];ctx.globalAlpha=Math.pow(1-b.age/.56,1.5)*.48;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}
  ctx.globalAlpha=1;ctx.shadowBlur=0;
 }
 function frame(now){
  raf=0;if(blocked()||!cursor.active)return;
  const dt=Math.min((now-(last||now-16.67))/1000,.04);last=now;const k=1-Math.exp(-dt*24),ox=cursor.x,oy=cursor.y;
  cursor.x=lerp(cursor.x,cursor.tx,k);cursor.y=lerp(cursor.y,cursor.ty,k);
  const motion=clamp(Math.hypot(cursor.x-ox,cursor.y-oy)/Math.max(dt,.001)*.002,0,1.5),scale=1+Number(cursor.hover)*.35+Number(cursor.pressed)*.32+motion*.13;
  ring.style.transform='translate3d('+cursor.x.toFixed(2)+'px,'+cursor.y.toFixed(2)+'px,0) translate(-50%,-50%) scale('+scale.toFixed(3)+')';ring.style.opacity='1';
  glow.style.transform='translate3d('+cursor.x.toFixed(2)+'px,'+cursor.y.toFixed(2)+'px,0) translate(-50%,-50%)';glow.style.opacity='.65';
  drawTrail(dt);raf=requestAnimationFrame(frame);
 }
 document.addEventListener('pointermove',event=>{
  if(event.pointerType!=='mouse'||blocked()||!ctx){hideCursor();return;}
  if(!cursor.active){cursor.x=event.clientX;cursor.y=event.clientY;}
  cursor.active=true;cursor.tx=event.clientX;cursor.ty=event.clientY;cursor.hover=!!event.target.closest('a,button,summary');
  if(!raf){last=0;raf=requestAnimationFrame(frame);}
 },{passive:true});
 document.addEventListener('pointerdown',event=>{if(event.pointerType==='mouse'&&cursor.active)cursor.pressed=true;},{passive:true});
 window.addEventListener('pointerup',()=>cursor.pressed=false,{passive:true});
 document.addEventListener('mouseleave',hideCursor,{passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)hideCursor();});
 window.addEventListener('resize',resize,{passive:true});
 window.addEventListener('sechenov-theme-change',resize);
 reduced.addEventListener('change',hideCursor);fine.addEventListener('change',hideCursor);
 document.fonts.ready.then(()=>{ready=true;resize();});
})();
