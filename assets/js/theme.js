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
 function sync(){document.querySelectorAll('[data-theme-image]').forEach(image=>{const src=new URL(assets[image.dataset.themeImage][dark?'dark':'light'],imageRoot).href;if(image.src!==src)image.src=src;});document.querySelectorAll('[data-theme-toggle]').forEach(button=>{button.setAttribute('aria-checked',String(dark));button.title=dark?'Включить светлую тему':'Включить тёмную тему'});}
 function setTheme(next){
  dark=next==='dark';root.dataset.theme=dark?'dark':'light';
  try{localStorage.setItem(key,root.dataset.theme)}catch{}
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',dark?'#100c1d':'#ffffff');
  sync();window.dispatchEvent(new Event('sechenov-theme-change'));
 }
 window.SECHENOV_THEME={get dark(){return dark},color,waveColor(lane,a){return dark?`rgba(${Math.abs(lane)<2?'130,87,255':'100,48,227'},${a})`:`rgba(82,99,153,${a})`},setTheme};
 document.addEventListener('click',event=>{if(event.target.closest('[data-theme-toggle]')){event.preventDefault();setTheme(dark?'light':'dark')}});
 document.addEventListener('DOMContentLoaded',()=>{sync();const content=document.getElementById('dialog-content');if(content)new MutationObserver(sync).observe(content,{childList:true,subtree:true});});
})();
