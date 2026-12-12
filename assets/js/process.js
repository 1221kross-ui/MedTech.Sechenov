(()=>{
 'use strict';
 const scene=document.getElementById('process'),steps=[...scene.querySelectorAll('.process-step')];
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 let sceneObserver=null,stepObserver=null,inScene=false;
 function disconnect(){sceneObserver?.disconnect();stepObserver?.disconnect();sceneObserver=null;stepObserver=null;inScene=false}
 function enter(){
  if(inScene)return;
  inScene=true;scene.classList.add('process-entered');
  steps.forEach((step,i)=>{
   step.classList.remove('is-visible');step.style.setProperty('--step-delay',`${i*90}ms`);
   stepObserver.observe(step);
  });
 }
 function leave(){
  inScene=false;scene.classList.remove('process-entered');stepObserver.disconnect();
  steps.forEach(step=>step.classList.remove('is-visible'));
 }
 function prepare(){
  disconnect();
  if(reduced.matches){scene.classList.remove('process-inview');scene.classList.add('process-entered');steps.forEach(step=>step.classList.add('is-visible'));return}
  scene.classList.add('process-inview');scene.classList.remove('process-entered');steps.forEach(step=>step.classList.remove('is-visible'));
  stepObserver=new IntersectionObserver(entries=>{
   if(!inScene)return;
   entries.forEach(entry=>{if(entry.intersectionRatio<.12)return;entry.target.classList.add('is-visible');stepObserver.unobserve(entry.target)});
  },{threshold:[0,.12]});
  sceneObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{
   if(entry.intersectionRatio>=.18)enter();
   else if(entry.intersectionRatio<=0&&inScene)leave();
  }),{threshold:[0,.18]});
  sceneObserver.observe(scene);
 }
 prepare();reduced.addEventListener('change',prepare);
})();
