(()=>{
 'use strict';
 const section=document.getElementById('stats');if(!section)return;
 const metrics=[...section.querySelectorAll('.stats-metric')];
 const reduce=matchMedia('(prefers-reduced-motion:reduce)'),played=new WeakSet(),running=new Map();
 let observer=null,raf=0;
 function write(metric,value){
  const output=metric.querySelector('.stats-count-value');
  if(output.textContent!==String(value))output.textContent=String(value);
  const unit=metric.querySelector('[data-count-unit] .stats-unit-value');
  if(unit){const label=value===1?'год':value>=2&&value<=4?'года':'лет';if(unit.textContent!==label)unit.textContent=label}
 }
 function finish(metric){
  write(metric,Number(metric.querySelector('[data-count-to]').dataset.countTo));
  metric.dataset.countState='done';played.add(metric);metric.classList.add('is-visible');
 }
 function frame(now){
  for(const [metric,state] of running){
   if(now<state.start)continue;
   const progress=Math.min(1,(now-state.start)/1700),eased=1-Math.pow(1-progress,3);
   write(metric,progress===1?state.target:Math.floor(state.target*eased));
   if(progress===1){finish(metric);running.delete(metric)}
  }
  raf=running.size?requestAnimationFrame(frame):0;
 }
 function enter(metric){
  const delay=metrics.indexOf(metric)*70;
  metric.style.setProperty('--metric-delay',delay+'ms');
  if(!played.has(metric)){
   played.add(metric);write(metric,0);metric.dataset.countState='running';
   running.set(metric,{start:performance.now()+delay,target:Number(metric.querySelector('[data-count-to]').dataset.countTo)});
   if(!raf)raf=requestAnimationFrame(frame);
  }
  metric.classList.add('is-visible');
 }
 function prepare(){
  if(reduce.matches||!('IntersectionObserver'in window)){
   observer?.disconnect();observer=null;cancelAnimationFrame(raf);raf=0;running.clear();
   section.classList.remove('stats-motion');metrics.forEach(finish);return;
  }
  if(observer)return;
  section.classList.add('stats-motion');
  observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
   if(!entry.isIntersecting)return;
   enter(entry.target);observer.unobserve(entry.target);
  }),{threshold:.12});
  metrics.forEach(metric=>{if(played.has(metric))finish(metric);else observer.observe(metric)});
 }
 prepare();reduce.addEventListener('change',prepare);
})();
