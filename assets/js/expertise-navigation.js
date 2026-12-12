/* Expertise and services share their content and selection. */
(()=>{
 'use strict';
 const services=window.SECHENOV_WAVE_SERVICES;
 document.querySelectorAll('[data-expertise-service]').forEach(link=>{
  const index=Number(link.dataset.expertiseService),service=services[index];
  if(!service)return;
  link.firstChild.nodeValue=service.title;
  link.addEventListener('click',event=>{
   if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button>0)return;
   event.preventDefault();
   window.SECHENOV_LIVE_WAVE.selectService(index,{animate:false});
   window.SECHENOV_SITE.navigate(2);
  });
 });
})();
