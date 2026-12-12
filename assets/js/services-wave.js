(() => {
 'use strict';
 const services=window.SECHENOV_WAVE_SERVICES,lines=window.SECHENOV_WAVE_LINES,coords=window.SECHENOV_WAVE_COORDS,count=services.length;
 let curveCache=new Map(),highlightX=null;
 const $=s=>s==='.wave-scene'?document.getElementById('services'):document.getElementById('services').querySelector(s),$$=s=>[...document.getElementById('services').querySelectorAll(s)];
 const scene=$('.wave-scene'),layer=$('.node-layer'),labels=$$('.service-label'),nodes=$$('.wave-node'),focus=$('.focus-detail'),dialog=$('#service-dialog'),canvas=$('#wave-canvas'),ctx=canvas.getContext('2d');
 const trailCanvas=document.createElement('canvas'),trailCtx=trailCanvas.getContext('2d'),ring=document.createElement('span');
 const contactDialog=document.getElementById('dialog');
 const reduced=matchMedia('(prefers-reduced-motion:reduce)'),mobile=matchMedia('(max-width:900px)'),fine=matchMedia('(pointer:fine)');
 let waveVisible=false,active=0,ready=false,raf=0,lastFrame=0,lastPaint=0,hoverTimer=0,openedBy=null,entryTime=0,anchors=[],stems=[],sampleXs=[],geometryKey='',geometryRaf=0,w=innerWidth,h=innerHeight;
 const pointer={active:false,x:innerWidth*.5,y:innerHeight*.45,tx:innerWidth*.5,ty:innerHeight*.45,localX:innerWidth*.5,localY:innerHeight*.45,hover:false,pressed:false,trace:[]};
 const shapePath=new DOMParser().parseFromString(window.SECHENOV_BUTTON_SHAPE,'image/svg+xml').querySelector('path').getAttribute('d');
 const buttonObserver=new ResizeObserver(entries=>entries.forEach(({target})=>sizeButton(target)));
 function sizeButton(button){window.SECHENOV_BUTTONS.size(button)}
 function observeButtons(root=scene){root.querySelectorAll('.cut-button').forEach(b=>buttonObserver.observe(b))}
 function number(i){return String(i+1).padStart(2,'0')}
 function revealDetail(){
   if(reduced.matches)return;
   [focus.querySelector('.focus-copy'),focus.querySelector('.focus-actions')].forEach((el,i)=>{
     el.getAnimations().forEach(a=>a.cancel());
     el.animate([{opacity:0,transform:'translateY(12px)',filter:'blur(3px)'},{opacity:1,transform:'translateY(0)',filter:'blur(0)'}],{duration:440,delay:i*35,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'});
   });
 }
 function selectService(i,{animate=true,announce=true}={}){
   i=Math.max(0,Math.min(count-1,Number(i)));if(!Number.isInteger(i))return;
   const changed=active!==i;active=i;scene.dataset.active=i;
   labels.forEach((label,k)=>{label.setAttribute('data-active',String(k===i));
     if(mobile.matches)label.setAttribute('aria-pressed',String(k===i));
     label.tabIndex=k===i?0:-1});
   nodes.forEach((node,k)=>{node.setAttribute('aria-pressed',String(k===i));node.tabIndex=-1});
   $('#focus-title').innerHTML=lines[i].map(line=>`<span>${line}</span>`).join('');
   $('#focus-title').classList.toggle('long',i===2);$('#focus-title').classList.toggle('medium',[4,5].includes(i));
   $('#focus-summary').textContent=services[i].summary;
   $('#focus-scope').replaceChildren(...services[i].scope.map(text=>{const li=document.createElement('li');li.textContent=text;return li}));
   $('#focus-case-count').textContent=services[i].casesLabel;
   $('.detail-open').setAttribute('aria-label',`Подробнее: ${services[i].title}`);
   $('.detail-open').href=services[i].page;
   if(changed&&animate)revealDetail();
   if(changed&&announce)$('#service-live').textContent=`${number(i)}. ${services[i].title}. ${services[i].summary}`;
   syncServiceSlider(i,animate);measureStems();observeButtons(focus);wake();
 }

 labels.forEach((label,i)=>{label.setAttribute('aria-label',`${number(i)}. ${services[i].title}`);label.tabIndex=i===0?0:-1});
 function configureLabels(){
   labels.forEach((label,i)=>{
     if(mobile.matches){
       label.removeAttribute('href');label.setAttribute('role','button');
       label.setAttribute('aria-pressed',String(i===active));
     }else{
       label.removeAttribute('role');label.removeAttribute('aria-pressed');
       label.href=services[i].page;
     }
   });
 }
 configureLabels();
 const serviceSlider=$('.service-map');
 function syncServiceSlider(i,animate=true){
   if(!mobile.matches)return;
   const label=labels[i];
   const left=Math.max(0,Math.min(serviceSlider.scrollWidth-serviceSlider.clientWidth,label.offsetLeft-(serviceSlider.clientWidth-label.offsetWidth)/2));
   serviceSlider.scrollTo({left,behavior:animate&&!reduced.matches?'smooth':'instant'});
 }
 let swipeStart=null,suppressClickUntil=0,wheelSwipe=0;
 scene.addEventListener('touchstart',e=>{
   if(!mobile.matches||dialog.open||contactDialog.open||e.touches.length!==1||e.target.closest('.section-top'))return;
   const t=e.touches[0];swipeStart={x:t.clientX,y:t.clientY,index:active};
 },{passive:true});
 scene.addEventListener('touchmove',e=>{
   if(!swipeStart||e.touches.length!==1)return;
   const t=e.touches[0],dx=t.clientX-swipeStart.x,dy=t.clientY-swipeStart.y;
   if(Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)*1.3)e.preventDefault();
 },{passive:false});
 scene.addEventListener('touchend',e=>{
   if(!swipeStart)return;const start=swipeStart;swipeStart=null;
   const t=e.changedTouches[0],dx=t.clientX-start.x,dy=t.clientY-start.y;
   if(Math.abs(dx)<32||Math.abs(dx)<Math.abs(dy)*1.3)return;
   suppressClickUntil=performance.now()+400;
   selectService(Math.max(0,Math.min(count-1,start.index+(dx<0?1:-1))));
 },{passive:true});
 scene.addEventListener('touchcancel',()=>{swipeStart=null},{passive:true});
 scene.addEventListener('click',e=>{if(performance.now()<suppressClickUntil){e.preventDefault();e.stopImmediatePropagation()}},true);
 serviceSlider.addEventListener('wheel',e=>{
   if(!mobile.matches||Math.abs(e.deltaX)<=Math.abs(e.deltaY)||!e.deltaX)return;
   e.preventDefault();wheelSwipe+=e.deltaX;
   if(Math.abs(wheelSwipe)>45){selectService(active+(wheelSwipe>0?1:-1));wheelSwipe=0}
 },{passive:false});

 labels.forEach((label,i)=>{
   label.addEventListener('pointerenter',e=>{if(mobile.matches||e.pointerType==='touch')return;clearTimeout(hoverTimer);hoverTimer=setTimeout(()=>selectService(i),75)});
   
   label.addEventListener('pointerleave',()=>clearTimeout(hoverTimer));
   label.addEventListener('focus',()=>selectService(i));
   label.addEventListener('click',e=>{
     if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button>0)return;
     clearTimeout(hoverTimer);
     if(mobile.matches)e.preventDefault();
     if(active!==i)selectService(i);
   });
   label.addEventListener('keydown',e=>{
     if(mobile.matches&&(e.key===' '||e.key==='Enter')){e.preventDefault();selectService(i);}
   });
 });
 nodes.forEach((node,i)=>{node.addEventListener('pointerenter',e=>{if(!mobile.matches&&e.pointerType!=='touch')selectService(i)});node.addEventListener('click',()=>selectService(i));node.addEventListener('focus',()=>selectService(i))});
 function focusSelection(){labels[active].focus({preventScroll:true})}
 addEventListener('keydown',e=>{
   if(scene.getBoundingClientRect().bottom<=0||scene.getBoundingClientRect().top>=innerHeight||dialog.open||contactDialog.open||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,textarea,select'))return;
   if(/^[1-8]$/.test(e.key)){e.preventDefault();selectService(Number(e.key)-1);return}
   if(!e.target.closest('.service-label,.wave-node'))return;
   if(['ArrowLeft','ArrowUp','ArrowRight','ArrowDown','Home','End'].includes(e.key)){
     e.preventDefault();const i=e.key==='Home'?0:e.key==='End'?count-1:(active+(['ArrowLeft','ArrowUp'].includes(e.key)?(count-1):1))%count;selectService(i);focusSelection();
   }
 });
 function openDetail(){
   const s=services[active];openedBy=document.activeElement;
   $('.dialog-body').innerHTML=`<span class="mono">${number(active)} / УСЛУГИ ЦЕНТРА</span><h2 id="dialog-title">${s.title}</h2><p>${s.summary}</p><span class="scope-label mono">ЧТО ВХОДИТ В НАПРАВЛЕНИЕ</span><ul class="scope-list">${s.scope.map((x,k)=>`<li><span>${number(k)}</span>${x}</li>`).join('')}</ul><p class="dialog-cases"><strong>${s.casesLabel}</strong><span>по направлению</span></p><button type="button" class="cut-button dialog-return">${window.SECHENOV_BUTTON_SHAPE}<span class="button-label">ВЕРНУТЬСЯ К УСЛУГАМ</span>${window.SECHENOV_BUTTON_ARROW}</button>`;
   dialog.showModal();document.body.style.overflow='hidden';scene.classList.add('modal-open');dialog.scrollTop=0;observeButtons(dialog);$('.dialog-close').focus();
   $('.dialog-return').addEventListener('click',()=>dialog.close());hideCursor();cancelAnimationFrame(raf);raf=0;
   if(!reduced.matches)dialog.animate([{opacity:0,transform:'translateY(14px) scale(.98)'},{opacity:1,transform:'translateY(0) scale(1)'}],{duration:350,easing:'cubic-bezier(.2,.8,.2,1)'});
 }
 $('.dialog-close').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()});
 dialog.addEventListener('close',()=>{document.body.style.overflow='';scene.classList.remove('modal-open');openedBy?.focus({preventScroll:true});wake()});
 function layoutNodes(){
   const pad=parseFloat(getComputedStyle(scene).getPropertyValue('--pad')),nodeSize=nodes[0].offsetWidth,firstX=pad+nodeSize/2,step=(layer.clientWidth-2*pad-nodeSize)/(nodes.length-1);
   const mobileY=nodes.map(()=>.5);
   nodes.forEach((node,i)=>{
     node.style.left=mobile.matches?`${firstX+i*step}px`:`${coords[i][0]*100}%`;
     node.style.top=`${(mobile.matches?mobileY[i]:coords[i][1])*100}%`;
   });
 }

 function layoutServiceLabels(){
   if(mobile.matches){labels.forEach(label=>{label.style.left='';label.style.top='';label.style.bottom=''});return}
   const pad=parseFloat(getComputedStyle(scene).getPropertyValue('--pad'));
   labels.forEach((label,i)=>{
     const width=label.offsetWidth,height=label.offsetHeight,p=anchors[i],below=i%2===1;
     label.style.left=Math.max(pad,Math.min(w-pad-width,p.x-8))+'px';
     label.style.top=(below?p.y+44:p.y-height-95)+'px';label.style.bottom='auto';
   });
 }
 function measureStems(){
   const sr=scene.getBoundingClientRect();stems=[];
   if(mobile.matches||!anchors.length)return;
   labels.forEach((label,i)=>{
     const rect=label.getBoundingClientRect(),below=[1,3,5,7].includes(i);
     stems.push({i,x:anchors[i].x,start:anchors[i].y+(below?18:-18),end:below?rect.top-sr.top-12:rect.bottom-sr.top+18});
   });
 }
 
 function measureDetailHeight(){
   if(!mobile.matches){focus.style.height='';return}
   const copy=focus.querySelector('.focus-copy'),title=$('#focus-title'),summary=$('#focus-summary');
   const probe=document.createElement('div');probe.className='focus-copy';probe.setAttribute('aria-hidden','true');
   Object.assign(probe.style,{position:'absolute',left:'0',top:'0',width:copy.clientWidth+'px',height:'auto',visibility:'hidden',pointerEvents:'none',zIndex:'-1'});
   const pt=document.createElement('h2'),pp=document.createElement('p'),ul=document.createElement('ul');ul.className='focus-scope';
   for(const [to,from] of [[pt,title],[pp,summary]]){
     const cs=getComputedStyle(from);for(const prop of ['fontFamily','fontSize','fontWeight','lineHeight','letterSpacing'])to.style[prop]=cs[prop];
     to.style.margin='0';to.style.minHeight='0';to.style.maxWidth='none';
   }
   probe.append(pt,pp,ul);scene.append(probe);let tallest=0;
   services.forEach(service=>{
     pt.textContent=service.title;pp.textContent=service.summary;
     ul.replaceChildren(...service.scope.map(text=>{const li=document.createElement('li');li.textContent=text;return li}));
     tallest=Math.max(tallest,probe.getBoundingClientRect().height);
   });
   probe.remove();const cs=getComputedStyle(focus),gap=parseFloat(getComputedStyle(focus.querySelector('.focus-content')).gap)||18;
   const height=Math.ceil(tallest+gap+focus.querySelector('.focus-actions').getBoundingClientRect().height+parseFloat(cs.paddingTop)+6);
   focus.style.height=Math.max(260,height)+'px';
 }

 function resize(){
   measureDetailHeight();layoutNodes();w=scene.clientWidth;h=scene.clientHeight;const dpr=Math.min(devicePixelRatio||1,1.65);
   const lr=layer.getBoundingClientRect();geometryKey=[w,h,lr.width,lr.height,lr.top-scene.getBoundingClientRect().top,dpr].join('|');
   canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
   const trailDpr=Math.min(devicePixelRatio||1,1.5);
   trailCanvas.width=Math.round(innerWidth*trailDpr);trailCanvas.height=Math.round(innerHeight*trailDpr);trailCtx.setTransform(trailDpr,0,0,trailDpr,0,0);pointer.trace=[];
   if(mobile.matches)hideCursor();
   const sr=scene.getBoundingClientRect();
   anchors=nodes.map((node,i)=>{const r=node.getBoundingClientRect();return {x:r.left-sr.left+r.width/2,y:r.top-sr.top+r.height/2,i}});
   const xs=[-7,w+7,...anchors.map(point=>point.x)];
   anchors.slice(0,-1).forEach((a,i)=>{const b=anchors[i+1];[.11,.18,.25,.36,.392,.406,.422,.45,.57,.675,.78].forEach(t=>xs.push(a.x+(b.x-a.x)*t))});
   for(let x=0;x<w;x+=(mobile.matches?.6:1.25))xs.push(x);
   sampleXs=[...new Set(xs)].sort((a,b)=>a-b);
   curveCache.clear();sampleXs.forEach(x=>{const nearest=Math.min(...anchors.map(p=>Math.abs(x-p.x))),f=Math.min(1,nearest/(w*.04));curveCache.set(x,{base:baselineAt(x),ecg:ecgOffset(x),gate:f*f*(3-2*f)})});
   highlightX=anchors[active].x;layoutServiceLabels();
   measureStems();$$('.cut-button').forEach(sizeButton);lastPaint=0;draw(performance.now());wake();
 }
 function baselineAt(x){
   const a=anchors[0],b=anchors.at(-1);
   return a.y+(b.y-a.y)*(x-a.x)/(b.x-a.x);
 }
 // The medical trace meets every measured node exactly; selection never changes geometry.
 function ecgOffset(x){
   let i=0;while(i<anchors.length-2&&x>anchors[i+1].x)i++;
   if(x<=anchors[0].x||x>=anchors.at(-1).x||(mobile.matches&&i%2))return 0;
   const a=anchors[i],b=anchors[i+1],t=(x-a.x)/(b.x-a.x),amp=mobile.matches?15:Math.min(48,Math.max(32,h*.042));
   let v=0;
   if(t>.11&&t<.25)v=.14*Math.sin(Math.PI*(t-.11)/.14);
   else if(t>=.36&&t<.392)v=-.18*(t-.36)/.032;
   else if(t>=.392&&t<.406)v=-.18+1.58*(t-.392)/.014;
   else if(t>=.406&&t<.422)v=1.40-1.84*(t-.406)/.016;
   else if(t>=.422&&t<.45)v=-.44+.44*(t-.422)/.028;
   else if(t>=.57&&t<.675)v=.25*(t-.57)/.105;
   else if(t>=.675&&t<.78)v=.25*(.78-t)/.105;
   return -amp*v;
 }
 function displacement(x,lane,time){
   const cached=curveCache.get(x),base=cached?.base??baselineAt(x);
   let gate=cached?.gate;
   if(gate===undefined){const near=Math.min(...anchors.map(p=>Math.abs(x-p.x))),f=Math.min(1,near/(w*.04));gate=f*f*(3-2*f)}
   let y=(cached?.ecg??ecgOffset(x))+(lane*(mobile.matches?1.3:4.4)*Math.sin(x/w*11+lane*.22)+(lane===0?0:Math.sin(x/w*17+time+lane*.3)*(mobile.matches?2:4)))*gate;
   if(lane!==0&&pointer.active&&!mobile.matches){const distance=(x-pointer.localX)/(w*.09),force=Math.exp(-distance*distance)*Math.min(12,Math.max(-12,(pointer.localY-base)*.055));y+=force*gate}
   return y;
 }
 function traceCurve(lane,time,color,width=1,shadow=0){
   ctx.lineJoin=lane===0?"miter":"round";ctx.miterLimit=4;ctx.lineCap="round";ctx.beginPath();
   sampleXs.forEach((x,i)=>{const y=(curveCache.get(x)?.base??baselineAt(x))+displacement(x,lane,time);if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)});
   ctx.strokeStyle=color;ctx.lineWidth=width;ctx.shadowColor=typeof color==='string'?color:window.SECHENOV_THEME.color("#21108e","#dbff73");ctx.shadowBlur=shadow;ctx.stroke();ctx.shadowBlur=0;
 }
 function bezier(t,p){const q=1-t;return {x:q*q*q*p[0][0]+3*q*q*t*p[1][0]+3*q*t*t*p[2][0]+t*t*t*p[3][0],y:q*q*q*p[0][1]+3*q*q*t*p[1][1]+3*q*t*t*p[2][1]+t*t*t*p[3][1]}}
 function drawOrbit(p,color,phase,dotted=false){
   ctx.beginPath();ctx.moveTo(...p[0]);ctx.bezierCurveTo(...p[1],...p[2],...p[3]);ctx.strokeStyle=color;ctx.lineWidth=.85;ctx.setLineDash(dotted?[1,5]:[]);ctx.stroke();ctx.setLineDash([]);
   const v=bezier(phase%1,p);ctx.beginPath();ctx.arc(v.x,v.y,2.2,0,Math.PI*2);ctx.fillStyle=window.SECHENOV_THEME.color("#8c9ebf","#c4a2ff");ctx.shadowColor=window.SECHENOV_THEME.color("#879ac0","#aa73ff");ctx.shadowBlur=10;ctx.fill();ctx.shadowBlur=0;
 }
 const medicalMarks=$$('.wave-medical-icon');
 function draw(now){
   if(!anchors.length)return;ctx.clearRect(0,0,w,h);const time=reduced.matches?0:now*.0005;
   const flow=reduced.matches?.42:(now*.000025)%1;
   const paths=mobile.matches?[
     [[w*.1,h*.2],[w*.8,-h*.1],[w*1.12,h*.8],[w*.03,h*.94]],
     [[-w*.05,h*.69],[w*.95,h*.42],[w*.78,h*.96],[w*.1,h*.53]]
   ]:[
     [[-w*.1,h*.56],[w*.48,-h*.1],[w*.95,h*1.36],[w*1.1,h*.56]],
     [[w*.66,-h*.12],[w*.61,h*.59],[w*.88,-h*.02],[w*1.08,h*.32]],
     [[w*.04,h*.99],[w*.1,h*.31],[w*.43,h*.43],[w*.55,h*1.07]],
     [[w*1.08,h*.04],[w*.51,h*.08],[w*.61,h*1.31],[w*.98,h*.83]],
     [[-w*.12,h*.9],[w*.44,-h*.3],[w*.77,h*1.53],[w*1.12,h*.57]]
   ];
   // Widen only the background paths; ECG and service nodes retain measured coordinates.
   const orbitPaths=mobile.matches?paths.map(path=>path.map(([px,py])=>[w*.5+(px-w*.5)*1.8,py])):paths;
   orbitPaths.forEach((p,i)=>drawOrbit(p,i%2?window.SECHENOV_THEME.color("#8d98c75e","#6d42c172"):window.SECHENOV_THEME.color("#adb8da65","#65408c43"),flow+i*.19,i===3||i===4));
   ctx.save();
   if(!reduced.matches&&now-entryTime<1350){const p=Math.min(1,(now-entryTime)/1350);ctx.beginPath();ctx.rect(0,0,w*(1-Math.pow(1-p,3)),h);ctx.clip()}
   for(let lane=(mobile.matches?-2:-5);lane<=(mobile.matches?2:5);lane++){
     const alpha=lane===0?.38:.115;
     traceCurve(lane,time,window.SECHENOV_THEME.waveColor(lane,alpha),lane===0?1.15:.65,0);
   }
   traceCurve(0,time,window.SECHENOV_THEME.color("#21108e75","#a074ff70"),1.5,3);
   const target=anchors[active].x;highlightX=reduced.matches?target:highlightX+(target-highlightX)*.12;
   const center=highlightX,reach=w*.195;
   const glow=ctx.createLinearGradient(center-reach,0,center+reach,0);glow.addColorStop(0,window.SECHENOV_THEME.color("#21108e00","#dbff7300"));glow.addColorStop(.28,window.SECHENOV_THEME.color("#21108e77","#dbff7377"));glow.addColorStop(.54,window.SECHENOV_THEME.color("#21108e","#dbff73"));glow.addColorStop(.78,window.SECHENOV_THEME.color("#21108ebb","#dbff73bb"));glow.addColorStop(1,window.SECHENOV_THEME.color("#21108e00","#dbff7300"));
   traceCurve(0,time,glow,2.15,5);
   const sweep=reduced.matches?w*.54:((now*.000065)%1)*w,spread=w*.09;
   const beam=ctx.createLinearGradient(sweep-spread,0,sweep+spread,0);
   beam.addColorStop(0,window.SECHENOV_THEME.color("#21108e00","#dbff7300"));beam.addColorStop(.5,window.SECHENOV_THEME.color("#21108ebb","#dbff73bb"));beam.addColorStop(1,window.SECHENOV_THEME.color("#21108e00","#dbff7300"));
   traceCurve(0,time,beam,2.4,7);
   if(!reduced.matches){
     for(let k=0;k<14;k++){
       const x=((now*.000047+k*.0714)%1)*w,lane=k-3,y=baselineAt(x)+displacement(x,lane,time);
       ctx.beginPath();ctx.arc(x,y,k%3===0?2:1.2,0,Math.PI*2);ctx.fillStyle=Math.abs(x-center)<reach*.7?window.SECHENOV_THEME.color("#21108e","#dbff73"):window.SECHENOV_THEME.color("#879ac0","#b38dff");ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=8;ctx.fill();ctx.shadowBlur=0;
     }
   }
   ctx.restore();
   ctx.save();ctx.strokeStyle=window.SECHENOV_THEME.color("#21108e3b","#c4a2ff3b");ctx.lineWidth=1;
   for(let k=0;k<(mobile.matches?2:4);k++){
     const cx=w*(.14+k*.23),cy=mobile.matches?h*.22:h*(.18+(k%2)*.36),drift=reduced.matches?0:Math.sin(time*.65+k)*6;
     ctx.beginPath();ctx.moveTo(cx-4,cy+drift);ctx.lineTo(cx+4,cy+drift);ctx.moveTo(cx,cy-4+drift);ctx.lineTo(cx,cy+4+drift);ctx.stroke();
   }
   if(!mobile.matches){ctx.translate(w*.79,h*.32);ctx.rotate(-.34);ctx.beginPath();ctx.ellipse(0,0,w*.165,h*.105,0,0,Math.PI*2);ctx.strokeStyle=window.SECHENOV_THEME.color("#8792bd3d","#aa73ff3d");ctx.stroke();const t=flow*Math.PI*2;ctx.beginPath();ctx.arc(Math.cos(t)*w*.165,Math.sin(t)*h*.105,2.3,0,Math.PI*2);ctx.fillStyle=window.SECHENOV_THEME.color("#21108e80","#dbff7380");ctx.fill()}
   ctx.restore();
   stems.forEach(s=>{
     const below=[1,3,5,7].includes(s.i);if(below?s.end<s.start:s.end>s.start)return;
     ctx.beginPath();ctx.moveTo(s.x,s.start);ctx.lineTo(s.x,s.end);ctx.lineWidth=.8;ctx.strokeStyle=s.i===active?window.SECHENOV_THEME.color("#21108e99","#dbff7399"):window.SECHENOV_THEME.color("#8594b66b","#b69de68f");ctx.setLineDash([1.5,6]);ctx.stroke();ctx.setLineDash([]);
   });
   medicalMarks.forEach((el,k)=>{
     const t=time*.9+k*1.8,m=reduced.matches?0:1;
     el.style.transform=`translate(calc(-50% + ${Math.sin(t)*4*m}px),calc(-50% + ${Math.cos(t*.85)*6*m}px)) rotate(${Math.sin(t*.7)*5*m}deg)`;
   });
   for(let k=0;k<30;k++){
     const x=((Math.sin(k*73.77)*43758.5453)%1+1)%1*w,y=((Math.sin(k*21.97+1)*19341.13)%1+1)%1*h;
     ctx.globalAlpha=.3+(reduced.matches?.12:Math.sin(time*.4+k)*.16);ctx.fillStyle=window.SECHENOV_THEME.color("#8295b4","#a982ff");ctx.beginPath();ctx.arc(x,y,k%4? .7:1.2,0,Math.PI*2);ctx.fill();
   }ctx.globalAlpha=1;
 }
 function drawCursor(now,dt){
   trailCtx.clearRect(0,0,innerWidth,innerHeight);if(!pointer.active||!fine.matches||reduced.matches||mobile.matches)return;
   dt=Math.min(dt,.04);
   const rate=1-Math.exp(-dt*24),ox=pointer.x,oy=pointer.y;
   pointer.x+=(pointer.tx-pointer.x)*rate;pointer.y+=(pointer.ty-pointer.y)*rate;
   const motion=Math.min(1.5,Math.hypot(pointer.x-ox,pointer.y-oy)/Math.max(dt,.001)*.002);
   const scale=1+Number(pointer.hover)*.35+Number(pointer.pressed)*.32+motion*.13;
   const sr=scene.getBoundingClientRect();pointer.localX=pointer.x-sr.left;pointer.localY=pointer.y-sr.top;
   scene.style.setProperty('--cursor-x',pointer.localX.toFixed(2)+'px');scene.style.setProperty('--cursor-y',pointer.localY.toFixed(2)+'px');scene.style.setProperty('--cursor-active','.65');
   ring.style.transform=`translate3d(${pointer.x.toFixed(2)}px,${pointer.y.toFixed(2)}px,0) translate(-50%,-50%) scale(${scale.toFixed(3)})`;ring.style.opacity='1';
   pointer.trace.forEach(p=>p.age+=dt);pointer.trace=pointer.trace.filter(p=>p.age<.56);
   const prev=pointer.trace.at(-1);if(!prev||Math.hypot(pointer.x-prev.x,pointer.y-prev.y)>.55){pointer.trace.push({x:pointer.x,y:pointer.y,age:0});if(pointer.trace.length>72)pointer.trace.shift()}
   trailCtx.strokeStyle=window.SECHENOV_THEME.color("#21108e","#dbff73");trailCtx.lineWidth=1.35;trailCtx.lineCap='round';trailCtx.lineJoin='round';trailCtx.shadowColor=window.SECHENOV_THEME.color("#21108e","#dbff73");trailCtx.shadowBlur=9;
   for(let k=1;k<pointer.trace.length;k++){const a=pointer.trace[k-1],b=pointer.trace[k];trailCtx.globalAlpha=Math.pow(1-b.age/.56,1.5)*.48;trailCtx.beginPath();trailCtx.moveTo(a.x,a.y);trailCtx.lineTo(b.x,b.y);trailCtx.stroke()}
   trailCtx.globalAlpha=1;trailCtx.shadowBlur=0;
 }
 function hideCursor(){pointer.active=false;pointer.pressed=false;pointer.trace=[];ring.style.opacity='0';scene.style.setProperty('--cursor-active','0');trailCtx.clearRect(0,0,innerWidth,innerHeight)}
 function frame(now){
   raf=0;if(!ready||!waveVisible||document.hidden||dialog.open||contactDialog.open)return;
   const dt=Math.min((now-(lastFrame||now-16.67))/1000,.045);lastFrame=now;
   if(now-lastPaint>33||reduced.matches){draw(now);lastPaint=now}
   if(!reduced.matches)raf=requestAnimationFrame(frame);
 }
 contactDialog.addEventListener('close',()=>wake());
 function wake(){if(ready&&waveVisible&&!raf&&!document.hidden&&!dialog.open&&!contactDialog.open){lastFrame=0;raf=requestAnimationFrame(frame)}}
 function scheduleGeometry(){
   if(geometryRaf)return;
   geometryRaf=requestAnimationFrame(()=>{
     geometryRaf=0;if(!ready)return;
     const r=layer.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,1.65);
     const key=[scene.clientWidth,scene.clientHeight,r.width,r.height,r.top-scene.getBoundingClientRect().top,dpr].join('|');
     if(key!==geometryKey)resize();
   });
 }
 addEventListener('pointermove',e=>{
   if(!e.target.closest('#services')||!fine.matches||e.pointerType!=='mouse'||reduced.matches||dialog.open||contactDialog.open||mobile.matches){hideCursor();return}
   pointer.tx=e.clientX;pointer.ty=e.clientY;if(!pointer.active){pointer.x=pointer.tx;pointer.y=pointer.ty;pointer.active=true}
   pointer.hover=!!e.target.closest('a,button');const bounds=scene.getBoundingClientRect();pointer.localX=e.clientX-bounds.left;pointer.localY=e.clientY-bounds.top;
   
   if(!e.target.closest('button')){
     const sr=scene.getBoundingClientRect(),x=e.clientX-sr.left,y=e.clientY-sr.top;
     let nearest=-1,distance=38;anchors.forEach((p,i)=>{const d=Math.hypot(x-p.x,y-p.y);if(d<distance){distance=d;nearest=i}});if(nearest>=0&&nearest!==active)selectService(nearest);
   }wake();
 });
 addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&pointer.active)pointer.pressed=true},{passive:true});
 addEventListener('pointerup',()=>{pointer.pressed=false},{passive:true});
 document.documentElement.addEventListener('pointerleave',hideCursor);
 addEventListener('resize',resize);mobile.addEventListener('change',()=>{configureLabels();selectService(active,{animate:false,announce:false});resize()});
 const sceneObserver=new ResizeObserver(scheduleGeometry);sceneObserver.observe(scene);sceneObserver.observe(layer);
 reduced.addEventListener('change',()=>{if(reduced.matches)document.getAnimations().forEach(a=>a.cancel());hideCursor();resize();wake()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;hideCursor()}else wake()});
 new IntersectionObserver(entries=>{waveVisible=entries[0].isIntersecting;if(waveVisible)wake();else{cancelAnimationFrame(raf);raf=0}},{threshold:.01}).observe(scene);

 const swipeHint=$('.swipe-hint');let hintAnimation=null,hintStarted=false,hintVisible=false;
 function updateSwipeHint(){
   if(!mobile.matches||!hintVisible){hintAnimation?.pause();return}
   if(reduced.matches)return;
   if(hintStarted){if(hintAnimation?.playState==='paused')hintAnimation.play();return}
   hintStarted=true;swipeHint.dataset.state='playing';
   hintAnimation=swipeHint.querySelector('.swipe-hint-hand').animate([
     {transform:'translateX(0)',opacity:.35,offset:0},
     {transform:'translateX(0)',opacity:1,offset:.12},
     {transform:'translateX(-24px)',opacity:1,offset:.35},
     {transform:'translateX(24px)',opacity:1,offset:.7},
     {transform:'translateX(0)',opacity:1,offset:.9},
     {transform:'translateX(0)',opacity:.35,offset:1}
   ],{duration:1800,iterations:3,easing:'ease-in-out',fill:'none'});
   hintAnimation.finished.then(()=>{swipeHint.dataset.state='done';swipeHint.classList.add('is-finished')}).catch(()=>{});
 }
 new IntersectionObserver(entries=>{hintVisible=entries[0].isIntersecting;updateSwipeHint()},{threshold:.65}).observe(swipeHint);
 mobile.addEventListener('change',updateSwipeHint);
 reduced.addEventListener('change',()=>{if(reduced.matches){hintAnimation?.cancel();swipeHint.dataset.state='static';swipeHint.classList.remove('is-finished')}else updateSwipeHint()});

 document.fonts.ready.then(()=>{
   ready=true;entryTime=performance.now();selectService(window.SECHENOV_NAVIGATION?.initialService??window.SECHENOV_NAVIGATION?.returnState?.service??active,{animate:false,announce:false});resize();observeButtons();
   if(!reduced.matches){
     $('#services-title').animate([{opacity:0,transform:'translateY(30px)',filter:'blur(4px)'},{opacity:1,transform:'translateY(0)',filter:'blur(0)'}],{duration:1000,easing:'cubic-bezier(.16,1,.3,1)'});
     labels.forEach((label,i)=>label.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'translateY(0)'}],{duration:650,delay:120+i*50,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'}));
     revealDetail();
   }
   window.sechenovWaveReady=true;wake();
 });
 window.addEventListener('sechenov-theme-change',()=>{resize();wake()});
 window.SECHENOV_LIVE_WAVE={selectService,get state(){return {service:active,reducedMotion:reduced.matches,mobile:mobile.matches}},get geometry(){return {anchors:anchors.map(point=>({...point})),curveAtNodes:anchors.map(point=>({x:point.x,y:baselineAt(point.x),offset:displacement(point.x,0,performance.now()*.0005)})),canvas:{width:w,height:h},samples:anchors.map(point=>sampleXs.includes(point.x))}}};
})();
