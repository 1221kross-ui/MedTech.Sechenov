/* A single shared preference across all pages and tabs of this site. */
(()=>{
 'use strict';
 const notice=document.getElementById('cookie-notice'),accept=document.getElementById('cookie-accept');
 if(!notice||!accept)return;
 const key='sechenov.cookie-notice.v1';
 function accepted(){try{return localStorage.getItem(key)==='accepted';}catch{return document.cookie.split(';').some(v=>v.trim()==='sechenov_cookie_notice=accepted');}}
 function sync(){notice.hidden=accepted();}
 accept.addEventListener('click',()=>{
  try{localStorage.setItem(key,'accepted');}catch{document.cookie='sechenov_cookie_notice=accepted; Max-Age=31536000; Path=/; SameSite=Lax';}
  notice.hidden=true;
 });
 window.addEventListener('storage',event=>{if(event.key===key||event.key===null)sync();});
 window.addEventListener('pageshow',sync);
 sync();
})();
