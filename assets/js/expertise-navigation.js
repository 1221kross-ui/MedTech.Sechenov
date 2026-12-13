/* Expertise and services share their content and selection. */
(()=>{
 'use strict';
 const services=window.SECHENOV_WAVE_SERVICES;
 document.querySelectorAll('[data-expertise-service]').forEach(link=>{
  const index=Number(link.dataset.expertiseService),service=services[index];
  if(!service)return;
  link.firstChild.nodeValue=service.title;
 });
})();
