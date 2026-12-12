(()=>{
  'use strict';
  const root=document.documentElement;
  const artwork=document.querySelector('[data-audience-art],[data-service-art]');
  const syncArt=()=>{if(!artwork)return;const theme=root.dataset.theme==='dark'?'dark':'light';const path='assets/images/'+(artwork.dataset.serviceArt?'services/':'audiences/')+(artwork.dataset.serviceArt||artwork.dataset.audienceArt)+'-'+theme+'.svg';if(artwork.getAttribute('src')!==path)artwork.src=path;};
  syncArt();
  window.addEventListener('sechenov-theme-change',syncArt);
  const motion=matchMedia('(prefers-reduced-motion:reduce)');
  const revealItems=[...document.querySelectorAll('.service-audiences,.solutions>.section-band,.solutions>h2,.solution-card,.case-copy,.case-visual,.case-extra,.expertise-panel,.section-copy,.editorial .timeline>li,body:not(.editorial) .timeline,.faq-list>details,.contact-copy,.contact-brief,.other-heading,.destinations>a')];
  if(!motion.matches&&'IntersectionObserver' in window){
    revealItems.forEach(element=>{
      element.classList.add('reveal-item');
      // Content already on screen never moves after its first paint.
      if(element.getBoundingClientRect().top<innerHeight-24)element.classList.add('is-visible');
      const siblings=[...element.parentElement.children].filter(node=>revealItems.includes(node));
      element.style.setProperty('--reveal-delay',Math.min(siblings.indexOf(element)%3,2)*65+'ms');
    });
    root.classList.add('motion-ready');
    const show=element=>{element.classList.add('is-visible');observer.unobserve(element);};
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting)show(entry.target);}),{threshold:0,rootMargin:'0px 0px -24px 0px'});
    revealItems.filter(element=>!element.classList.contains('is-visible')).forEach(element=>observer.observe(element));
    document.addEventListener('focusin',event=>{const item=event.target.closest('.reveal-item');if(item)show(item);});
    motion.addEventListener('change',event=>{if(event.matches){root.classList.remove('motion-ready');revealItems.forEach(show);observer.disconnect();}});
  }
  const header=document.querySelector('.site-header');
  const articleNav=document.querySelector('.article-nav');
  function sizeFirstScreen(){
    if(!header||!articleNav)return;
    const values=[['--page-header-height',header.getBoundingClientRect().height],['--page-nav-height',articleNav.getBoundingClientRect().height]];
    values.forEach(([key,value])=>{const next=value.toFixed(2)+'px';if(root.style.getPropertyValue(key)!==next)root.style.setProperty(key,next);});
  }
  sizeFirstScreen();
  const firstScreenObserver=new ResizeObserver(sizeFirstScreen);
  if(header)firstScreenObserver.observe(header);
  if(articleNav)firstScreenObserver.observe(articleNav);
  document.fonts.ready.then(sizeFirstScreen);
  window.addEventListener('resize',sizeFirstScreen,{passive:true});
  const links=[...document.querySelectorAll('.article-nav-links a')];
  const sections=links.map(link=>document.querySelector(link.hash)).filter(Boolean);
  const toggle=articleNav.querySelector('.toc-toggle');
  const label=toggle.querySelector('span');
  const mobile=matchMedia('(max-width:700px)');
  const list=articleNav.querySelector('.article-nav-links');
  function close(){
    toggle.setAttribute('aria-expanded','false');
    list.classList.remove('above');
    list.style.removeProperty('max-height');
  }
  function fitMenu(){
    if(toggle.getAttribute('aria-expanded')!=='true')return;
    const rect=articleNav.getBoundingClientRect();
    const below=window.innerHeight-rect.bottom;
    const above=rect.top>below && below<list.scrollHeight+16;
    list.classList.toggle('above',above);
    list.style.maxHeight=Math.max(0,(above?rect.top:below)-4)+'px';
  }

  root.classList.add('with-toc');
  toggle.addEventListener('click',()=>{
    if(toggle.getAttribute('aria-expanded')==='true'){close();return;}
    toggle.setAttribute('aria-expanded','true');
    fitMenu();
  });
  mobile.addEventListener('change',close);
  document.addEventListener('click',e=>{if(!toggle.contains(e.target))close();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape' && toggle.getAttribute('aria-expanded')==='true'){close();toggle.focus();}});
  document.addEventListener('focusin',e=>{if(!articleNav.contains(e.target))close();});
  links.forEach(link=>link.addEventListener('click',()=>{
    if(mobile.matches){
      close();
      const section=document.querySelector(link.hash);
      section.tabIndex=-1;
      section.focus({preventScroll:true});
    }
  }));
  let scheduled=false;
  function updateNav(){
    scheduled=false;
    fitMenu();
    const limit=articleNav.offsetHeight+32;
    let active='';
    for(const section of sections){if(section.getBoundingClientRect().top<=limit)active=section.id;}
    if(document.getElementById('contact').getBoundingClientRect().top<=limit)active='';
    const title=links.find(link=>link.hash==='#'+active)?.textContent||'На этой странице';
    if(label.textContent!==title)label.textContent=title;
    links.forEach(link=>{if(link.hash==='#'+active)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');});
  }
  window.addEventListener('scroll',()=>{if(!scheduled){scheduled=true;requestAnimationFrame(updateNav);}},{passive:true});
  window.addEventListener('resize',updateNav,{passive:true});
  updateNav();
})();

/* Hero orbital field: the same twelve-ellipse motif as the approved home. */
(()=>{
 'use strict';
 const canvas=document.querySelector('.aud-orbits'),ctx=canvas?.getContext('2d');
 if(!ctx)return;
 const stage=canvas.parentElement,root=document.documentElement;
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 let w=0,h=0,raf=0,clock=0,last=0,visible=false,px=0,py=0,tx=0,ty=0;
 function paint(){
  ctx.clearRect(0,0,w,h);
  const dark=root.dataset.theme==='dark';
  ctx.strokeStyle=dark?'#c9b8ff':'#21108e';
  for(let i=0;i<12;i++){
   const angle=i*Math.PI/12-Math.PI/6+clock*.016+Math.sin(clock*.12+i)*.04;
   const rx=Math.min(w,h)*.46,ry=Math.min(w,h)*(.1125+i*.0075+Math.sin(clock*1.3+i*.25)*.008);
   ctx.save();ctx.translate(w*.5+px*w*.012,h*.52+py*h*.01);ctx.rotate(angle);
   ctx.globalAlpha=dark?.23:.16;ctx.lineWidth=i%3===0?1.1:.8;
   ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,0,Math.PI*2);ctx.stroke();
   if(i%3===0){const t=clock*(.25+i*.013)+i*.9;ctx.fillStyle=dark?'#dbff73':'#21108e';ctx.globalAlpha=.7;ctx.beginPath();ctx.arc(Math.cos(t)*rx,Math.sin(t)*ry,2,0,Math.PI*2);ctx.fill();}
   ctx.restore();
  }
  ctx.globalAlpha=1;
 }
 function frame(now){
  raf=0;if(!visible||document.hidden||reduced.matches)return;
  const dt=Math.min((now-(last||now))/1000,.04);last=now;clock+=dt;
  px+=(tx-px)*Math.min(1,dt*4);py+=(ty-py)*Math.min(1,dt*4);paint();raf=requestAnimationFrame(frame);
 }
 function update(){
  cancelAnimationFrame(raf);raf=0;last=0;
  stage.classList.toggle('motion-paused',!visible||document.hidden||reduced.matches);
  if(visible&&!document.hidden&&!reduced.matches)raf=requestAnimationFrame(frame);else paint();
 }
 function resize(){const box=stage.getBoundingClientRect();w=box.width;h=box.height;const dpr=Math.min(devicePixelRatio||1,1.5);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);paint();}
 new ResizeObserver(resize).observe(stage);
 if('IntersectionObserver' in window)new IntersectionObserver(es=>{visible=es[0].isIntersecting;update();}).observe(stage);else{visible=true;update();}
 stage.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const r=stage.getBoundingClientRect();tx=(e.clientX-r.left)/r.width-.5;ty=(e.clientY-r.top)/r.height-.5;},{passive:true});
 stage.addEventListener('pointerleave',()=>{tx=ty=0;});
 document.addEventListener('visibilitychange',update);reduced.addEventListener('change',update);
 window.addEventListener('sechenov-theme-change',paint);
 resize();
})();

/* Animated native FAQ; interrupted clicks reverse from the current height. */
(()=>{
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 document.querySelectorAll('.faq-list details').forEach(details=>{
  const summary=details.querySelector('summary');let animation=null,wanted=details.open;
  function settle(){if(animation){animation.cancel();animation=null;}details.open=wanted;details.style.removeProperty('height');details.style.removeProperty('overflow');}
  summary.addEventListener('click',event=>{
   if(!details.animate||reduced.matches)return;
   event.preventDefault();wanted=!wanted;
   const start=details.getBoundingClientRect().height;
   if(animation)animation.cancel();
   details.open=true;details.style.height='auto';
   const style=getComputedStyle(details),border=parseFloat(style.borderTopWidth)+parseFloat(style.borderBottomWidth);
   const end=wanted?details.getBoundingClientRect().height:summary.getBoundingClientRect().height+border;
   details.style.height=start+'px';details.style.overflow='hidden';
   const current=details.animate({height:[start+'px',end+'px']},{duration:300,easing:'cubic-bezier(.22,.61,.36,1)',fill:'forwards'});
   animation=current;current.onfinish=()=>{if(animation===current)settle();};
  });
  details.addEventListener('toggle',()=>{if(!animation)wanted=details.open;});
  reduced.addEventListener('change',()=>{if(reduced.matches)settle();});
 });
})();
