/* Mobile steps fill progressively as each number crosses the reading area. */
(()=>{
 'use strict';
 const scene=document.getElementById('process'),steps=[...scene.querySelectorAll('.process-step')];
 const mobile=matchMedia('(max-width:900px)');
 let raf=0;
 function update(){
  raf=0;
  if(!mobile.matches){steps.forEach(step=>step.classList.remove('is-scroll-filled'));return}
  const bounds=scene.getBoundingClientRect();if(bounds.top>innerHeight||bounds.bottom<0)return;
  const line=innerHeight*.72;
  const filled=steps.map(step=>{const r=step.querySelector('.process-number').getBoundingClientRect();return r.top+r.height*.5<=line});
  steps.forEach((step,i)=>step.classList.toggle('is-scroll-filled',filled[i]));
 }
 function schedule(){if(!raf)raf=requestAnimationFrame(update)}
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});
 mobile.addEventListener('change',schedule);document.fonts.ready.then(schedule);schedule();
})();
