/* Menu labels, destinations and the mobile modal use the same scene navigation. */
(()=>{
 'use strict';
 const indices={audiences:1,projects:3,services:2};
 document.addEventListener('click',event=>{
  const link=event.target.closest('[data-site-scene]');if(!link)return;
  event.preventDefault();
  if(document.getElementById('dialog').open)document.getElementById('dialog-close').click();
  requestAnimationFrame(()=>window.SECHENOV_SITE.navigate(indices[link.dataset.siteScene]));
 });
})();
