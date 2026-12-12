/* The project gallery uses the page's shared pointer, theme and scroll controllers. */
(()=>{
 'use strict';
 const section=document.getElementById('projects');
 const reduce=matchMedia('(prefers-reduced-motion:reduce)');
 const items=[...section.querySelectorAll('.project-item')];
 let observer=null;
 function reveal(){
  if(reduce.matches){observer?.disconnect();section.classList.remove('projects-animate');items.forEach(item=>item.classList.add('is-visible'));return}
  if(observer)return;
  section.classList.add('projects-animate');
  observer=new IntersectionObserver(entries=>{
   entries.forEach(entry=>{
    if(!entry.isIntersecting)return;
    const item=entry.target;
    item.style.setProperty('--project-reveal-delay',`${items.indexOf(item)%4*65}ms`);
    item.classList.add('is-visible');observer.unobserve(item);
   });
  },{threshold:.06});
  items.forEach(item=>observer.observe(item));
 }
 reveal();reduce.addEventListener('change',reveal);
 document.addEventListener('click',event=>{
  const link=event.target.closest('[data-projects-nav]');if(!link)return;
  event.preventDefault();
  if(document.getElementById('dialog').open)document.getElementById('dialog-close').click();
  requestAnimationFrame(()=>window.SECHENOV_SITE.navigate(3));
 });
})();
