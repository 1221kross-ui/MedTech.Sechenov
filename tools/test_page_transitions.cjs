'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync(__dirname+'/../assets/js/page-transitions.js','utf8');
function page(path='medical-organizations.html',reduce=false){
 const events={},frames=[],timers=new Map(),classes=new Set(),assigned=[];let id=0,preventions=0;
 const on=(key,fn)=>{(events[key]??=[]).push(fn)};
 const root={classList:{add:(...args)=>args.forEach(x=>classes.add(x)),remove:(...args)=>args.forEach(x=>classes.delete(x))}};
 const preference={matches:reduce,addEventListener:(_,fn)=>{preference.change=fn}};
 const location=new URL('https://medtech.sechenov.ru/'+path);location.assign=value=>assigned.push(value);
 const window={addEventListener:on};
 const document={documentElement:root,readyState:'loading',fonts:{ready:Promise.resolve()},addEventListener:on};
 const sandbox={document,window,URL,location,matchMedia:()=>preference,requestAnimationFrame:fn=>frames.push(fn),setTimeout:(fn,delay)=>{timers.set(++id,{fn,delay});return id},clearTimeout:key=>timers.delete(key)};
 vm.runInNewContext(source,sandbox);
 const fire=(name,event={})=>(events[name]||[]).forEach(fn=>fn(event));
 return {classes,assigned,window,preference,timers,fire,
  frame:()=>frames.splice(0).forEach(fn=>fn()),
  time:delay=>{for(const [key,value]of [...timers])if(value.delay===delay){timers.delete(key);value.fn()}},
  click:(href,options={})=>{const before=preventions;const link={href:new URL(href,location).href,target:options.target||'',hasAttribute:key=>!!options[key]};fire('click',{button:0,...options,target:{closest:()=>link},preventDefault:()=>preventions++});return preventions>before}
 };
}
async function loaded(p){p.fire('DOMContentLoaded');await new Promise(setImmediate);p.frame();p.frame();}
(async()=>{
 const themed=page('ai-automation.html');
 let finishArtwork;
 const decoding=new Promise(resolve=>{finishArtwork=resolve;});
 themed.window.SECHENOV_THEME={ready:()=>decoding};
 await loaded(themed);
 assert(themed.classes.has('page-enter-pending'),'wait for the selected illustration before fading in');
 finishArtwork();await new Promise(setImmediate);themed.frame();themed.frame();
 assert(themed.classes.has('page-entering'),'start the fade after decoding');
 const detail=page();assert(detail.classes.has('page-enter-pending'));
 await loaded(detail);assert(!detail.classes.has('page-enter-pending'));assert(detail.classes.has('page-entering'));
 detail.time(220);assert(!detail.classes.has('page-entering'));
 assert(detail.click('science-education.html'));assert(detail.classes.has('page-leaving'));assert.equal(detail.assigned.length,0);
 assert(detail.click('pharmaceutical-companies.html'));detail.time(180);assert.deepEqual(detail.assigned,['https://medtech.sechenov.ru/science-education.html'],'one document navigation after the exit fade');
 for(const [href,opts]of [
  ['#solutions',{}],['medical-organizations.html#contact',{}],['https://sechenovclinic.ru/',{}],['mailto:design@staff.sechenov.ru',{}],
  ['science-education.html',{target:'_blank'}],['science-education.html',{download:true}],['science-education.html',{'data-panel':true}],
  ['science-education.html',{ctrlKey:true}],['science-education.html',{metaKey:true}],['science-education.html',{shiftKey:true}],
  ['science-education.html',{button:1}],['science-education.html',{defaultPrevented:true}]
 ]){const p=page();assert(!p.click(href,opts),href+' retains native navigation');assert.equal(p.assigned.length,0);}
 const alias=page('index.html');assert(!alias.click('/#site'),'home aliases stay within the same document');
 const home=page('index.html');await loaded(home);assert(home.classes.has('page-enter-pending'),'home waits for scene positioning');
 home.window.SECHENOV_TRANSITIONS.reveal();assert(home.classes.has('page-entering'));
 const cached=page();await loaded(cached);cached.fire('pagehide',{persisted:true});assert(cached.classes.has('page-enter-pending'));
 cached.fire('pageshow',{persisted:true});cached.frame();cached.frame();assert(!cached.classes.has('page-enter-pending'));assert(cached.classes.has('page-entering'));
 const fail=page('index.html');fail.time(4500);assert(!fail.classes.has('page-enter-pending'),'fails open when scene code is missing');
 const reduced=page('medical-organizations.html',true);assert(!reduced.classes.has('page-enter-pending'));await loaded(reduced);assert(!reduced.classes.has('page-entering'));
 assert(reduced.click('science-education.html'));assert.equal(reduced.assigned.length,1);assert(!reduced.classes.has('page-leaving'));
 const switching=page();switching.click('science-education.html');switching.preference.matches=true;switching.preference.change();assert.equal(switching.assigned.length,1);switching.time(180);assert.equal(switching.assigned.length,1);
 console.log('PASS: themed artwork readiness, document navigation, 180 ms exit, one destination, anchors, external links, mail, popup actions, modified clicks, cached pages, home readiness, fail-open and reduced motion.');
})().catch(error=>{console.error(error);process.exitCode=1});
