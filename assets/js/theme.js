(()=>{
 'use strict';
 const imageRoot=new URL("../images/",document.currentScript.src);
 const assets={
  "brand": {
    "light": "university-logo-light.svg",
    "dark": "university-logo-dark.svg"
  },
  "core": {
    "light": "university-mark-light.svg",
    "dark": "university-mark-dark.svg"
  },
  "building": {
    "light": "university-building-light.svg",
    "dark": "university-building-dark.svg"
  }
};
 const root=document.documentElement,key='sechenov-theme';
 let dark=false;try{dark=localStorage.getItem(key)==='dark'}catch{}
 root.dataset.theme=dark?'dark':'light';
 function color(value,darkValue){return dark?(darkValue||value):value;}
 const requested=new WeakMap();
 function selectImage(img){
  const variant=dark?'dark':'light';
  const base=img.dataset.themeImage?assets[img.dataset.themeImage][variant]:
    (img.dataset.serviceArt?'services/':'audiences/')+(img.dataset.serviceArt||img.dataset.audienceArt)+'-'+variant+'.svg';
  const url=new URL(base,imageRoot).href;
  const previous=requested.get(img);
  if(previous?.url===url)return previous.done;
  if(img.src!==url){
   img.classList.add('theme-image-loading');
   img.src=url;
  }
  const done=(typeof img.decode==='function'?img.decode():Promise.resolve()).catch(()=>{}).then(()=>{
   if(requested.get(img)?.url===url)img.classList.remove('theme-image-loading');
  });
  requested.set(img,{url,done});
  return done;
 }
 function sync(){
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',dark?'#110c24':'#ffffff');
  const pending=Array.from(document.querySelectorAll('[data-theme-image],[data-audience-art],[data-service-art]'),selectImage);
  document.querySelectorAll('[data-theme-toggle]').forEach(button=>{button.setAttribute('aria-checked',String(dark));button.title=dark?'Включить светлую тему':'Включить тёмную тему'});
  return Promise.all(pending);
 }
 function restoreTheme(){
  let next=dark;try{next=localStorage.getItem(key)==='dark'}catch{}
  if(next!==dark){
   dark=next;root.dataset.theme=dark?'dark':'light';
   window.dispatchEvent(new Event('sechenov-theme-change'));
  }
  return sync();
 }
 function setTheme(next){
  dark=next==='dark';root.dataset.theme=dark?'dark':'light';
  try{localStorage.setItem(key,root.dataset.theme)}catch{}
  sync();window.dispatchEvent(new Event('sechenov-theme-change'));
 }
 window.addEventListener('pageshow',event=>{if(event.persisted)restoreTheme();});
 window.addEventListener('storage',event=>{if(event.key===key)restoreTheme();});
 window.SECHENOV_THEME={ready:sync,get dark(){return dark},color,waveColor(lane,a){return dark?`rgba(${Math.abs(lane)<2?'130,87,255':'100,48,227'},${a})`:`rgba(82,99,153,${a})`},setTheme};
 document.addEventListener('click',event=>{if(event.target.closest('[data-theme-toggle]')){event.preventDefault();setTheme(dark?'light':'dark')}});
 document.addEventListener('DOMContentLoaded',()=>{sync();const content=document.getElementById('dialog-content');if(content)new MutationObserver(sync).observe(content,{childList:true,subtree:true});});
})();
