'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const nav=fs.readFileSync(__dirname+'/../assets/js/page-navigation.js','utf8');
const cookies=fs.readFileSync(__dirname+'/../assets/js/cookie-notice.js','utf8');
const scenes=fs.readFileSync(__dirname+'/../assets/js/audiences-and-scenes.js','utf8');
const transitions=fs.readFileSync(__dirname+'/../assets/js/page-transitions.js','utf8');
const shared=new Map(),storage={getItem:k=>shared.get(k)??null,setItem:(k,v)=>shared.set(k,v),removeItem:k=>shared.delete(k)};
function make(path,options={}){
 const events={},win={},frames=[],timers=new Map(),classes=new Set();let timerId=0,scroll=null,y=options.y||0;
 const classList={contains:k=>classes.has(k),add:(...args)=>args.forEach(k=>classes.add(k)),remove:(...args)=>args.forEach(k=>classes.delete(k)),toggle:(k,on)=>on?classes.add(k):classes.delete(k)};
 const on=(key,fn)=>{(events[key]??=[]).push(fn);};
 const notice={hidden:true},accept={addEventListener:(key,fn)=>on('accept',fn)};
 const root={classList,dataset:{},};
 const doc={documentElement:root,referrer:options.referrer||'',cookie:'',body:{style:{},classList:{contains:()=>false}},addEventListener:on,getElementById:id=>id==='cookie-notice'?notice:id==='cookie-accept'?accept:{getBoundingClientRect:()=>({top:1000-y})}};
 const sandbox={window:win,document:doc,history:{scrollRestoration:'auto',state:options.entry||null,replaceState(v){this.state=v}},URL,location:new URL('https://medtech.sechenov.ru/'+path),performance:{getEntriesByType:()=>[{type:options.back?'back_forward':'navigate'}]},sessionStorage:storage,localStorage:storage,innerWidth:options.width||1440,innerHeight:900,scrollY:y,scrollX:0,requestAnimationFrame:fn=>frames.push(fn),setTimeout:(fn,delay)=>{timers.set(++timerId,{fn,delay});return timerId},clearTimeout:id=>timers.delete(id),scrollTo:v=>{scroll=v;y=v.top;sandbox.scrollY=y}};
 win.addEventListener=on;win.SECHENOV_SITE={state:{active:4,scene:1},selectAudience:(i)=>{win.selected=i}};
 vm.createContext(sandbox);
 return {win,notice,doc,sandbox,classes,timers,frames,run:code=>vm.runInContext(code,sandbox),fire:(name,event={})=>(events[name]||[]).forEach(fn=>fn(event)),scroll:()=>scroll,frame:()=>{const pending=frames.splice(0);pending.forEach(fn=>fn())},time:delay=>{for(const [id,t] of [...timers])if(t.delay===delay){timers.delete(id);t.fn()}}};
}
let h=make('index.html',{y:1374});h.run(nav);assert.equal(h.win.SECHENOV_NAVIGATION.returnState,null);assert(!h.classes.has('home-restoring'));h.fire('pagehide');
let d=make('associations-foundations.html');d.run(nav);assert.equal(d.sandbox.history.scrollRestoration,'auto');d.fire('click',{target:{closest:()=>({href:'https://medtech.sechenov.ru/index.html#site'})}});
h=make('index.html#site');h.run(nav);assert.equal(h.win.SECHENOV_NAVIGATION.returnState.audience,4);assert(h.classes.has('home-restoring'),'home hidden before any body paint');assert.equal(h.sandbox.history.scrollRestoration,'manual');assert(h.win.SECHENOV_NAVIGATION.restore());assert.equal(h.scroll().top,1374);assert.equal(h.win.selected,4);
h.win.SECHENOV_NAVIGATION.reveal();assert(!h.classes.has('home-restoring'));assert(h.classes.has('home-return-reveal'));h.time(220);assert(!h.classes.has('home-return-reveal'));
// A logo explicitly requests Hero instead of any stored audience position.
let logo=make('medical-organizations.html');logo.run(nav);
logo.fire('click',{button:0,target:{closest:()=>({href:'https://medtech.sechenov.ru/index.html#site',matches:()=>true})}});
let hero=make('index.html#site',{referrer:'https://medtech.sechenov.ru/medical-organizations.html'});hero.run(nav);
assert.equal(hero.win.SECHENOV_NAVIGATION.returnState,null);assert.equal(hero.sandbox.history.scrollRestoration,'manual');
assert(!hero.win.SECHENOV_NAVIGATION.restore(),'logo entry cannot restore the stored audience');
assert(!hero.classes.has('home-restoring'),'logo opens Hero directly');
let heroNavigated=null;h.win.SECHENOV_SITE.navigate=i=>{heroNavigated=i};
h.fire('click',{button:0,preventDefault:()=>{},target:{closest:()=>({href:'https://medtech.sechenov.ru/index.html#site',matches:()=>true})}});
assert.equal(heroNavigated,0,'logo on home navigates to the first scene');
shared.delete('sechenov.home-hero.v1');
logo.fire('click',{ctrlKey:true,target:{closest:()=>({href:'https://medtech.sechenov.ru/index.html#site',matches:()=>true})}});
assert(!shared.has('sechenov.home-hero.v1'),'modified clicks do not affect the current tab');
let back=make('index.html',{back:true});back.run(nav);assert(back.win.SECHENOV_NAVIGATION.restore());assert.equal(back.scroll().top,1374);
let direct=make('index.html#projects');direct.run(nav);assert.equal(direct.win.SECHENOV_NAVIGATION.returnState,null);assert(!direct.classes.has('home-restoring'));
let resized=make('index.html#site',{width:390,referrer:'https://medtech.sechenov.ru/medical-organizations.html'});resized.run(nav);assert(resized.win.SECHENOV_NAVIGATION.restore());assert.equal(resized.scroll().top,1374);
let fresh=make('index.html');fresh.run(nav);assert.equal(fresh.sandbox.history.scrollRestoration,'auto');assert.equal(fresh.win.SECHENOV_NAVIGATION.returnState,null);assert(!fresh.classes.has('home-restoring'));
// A cached fresh entry must restore the latest position, even though its initial returnState was null.
fresh.fire('pagehide',{persisted:true});assert(fresh.classes.has('home-restoring'));fresh.fire('pageshow',{persisted:true});assert(fresh.classes.has('home-restoring'));fresh.frame();assert.equal(fresh.scroll().top,0);assert(fresh.classes.has('home-restoring'));fresh.frame();assert(!fresh.classes.has('home-restoring'));
// Initial zero scroll must never overwrite the saved return position during startup.
const saved=shared.get('sechenov.home-position.v1');let early=make('index.html',{back:true});early.run(nav);early.fire('pagehide');assert.equal(shared.get('sechenov.home-position.v1'),saved);
early.time(4500);assert(!early.classes.has('home-restoring'),'fails open after script failure');
shared.set('sechenov.home-position.v1','{broken');let broken=make('index.html',{back:true});broken.run(nav);assert.equal(broken.win.SECHENOV_NAVIGATION.returnState,null);assert(!broken.classes.has('home-restoring'));
shared.set('sechenov.home-position.v1',saved);
let c=make('digital-health-ai.html');c.run(cookies);assert.equal(c.notice.hidden,false);c.fire('accept');assert.equal(c.notice.hidden,true);
let c2=make('index.html');c2.run(cookies);assert.equal(c2.notice.hidden,true);
let c3=make('pharmaceutical-companies.html');c3.run(cookies);assert.equal(c3.notice.hidden,true);
shared.delete('sechenov.cookie-notice.v1');c3.fire('storage',{key:'sechenov.cookie-notice.v1'});assert.equal(c3.notice.hidden,false);shared.set('sechenov.cookie-notice.v1','accepted');c3.fire('storage',{key:'sechenov.cookie-notice.v1'});assert.equal(c3.notice.hidden,true);
c3.notice.hidden=false;c3.fire('pageshow');assert.equal(c3.notice.hidden,true);
// A service selection survives full reload; an explicit breadcrumb wins over the older saved service.
const previousRecord=shared.get('sechenov.home-position.v1');
let serviceHome=make('index.html',{y:2010});serviceHome.win.SECHENOV_SITE.state.scene=2;
serviceHome.win.SECHENOV_LIVE_WAVE={state:{service:1},selectService(i){this.state.service=i;}};serviceHome.run(nav);serviceHome.fire('pagehide');
assert.equal(JSON.parse(shared.get('sechenov.home-position.v1')).service,1);
// A menu link to 02 must not restore a saved visit to 03. Back/Forward have separate positions.
const entry03=serviceHome.sandbox.history.state;
for(const path of ['index.html#audiences','#audiences']){
 const menu=make(path,{referrer:'https://medtech.sechenov.ru/web-development.html'});menu.run(nav);
 assert.equal(menu.win.SECHENOV_NAVIGATION.returnState,null,'menu target wins over the previous service');
}
const otherHome=make('index.html#audiences',{y:995});otherHome.run(nav);otherHome.fire('pagehide');
const history03=make('index.html',{back:true,entry:entry03});history03.run(nav);history03.win.SECHENOV_NAVIGATION.restore();
assert.equal(history03.scroll().top,2010,'Back uses the service history entry instead of newer audience state');
serviceHome.fire('pageshow',{persisted:true});serviceHome.frame();serviceHome.frame();assert.equal(serviceHome.scroll().top,2010);
serviceHome.fire('pagehide');
let serviceBack=make('index.html',{back:true});serviceBack.win.SECHENOV_LIVE_WAVE={selectService:i=>{serviceBack.win.selectedService=i}};serviceBack.run(nav);serviceBack.win.SECHENOV_NAVIGATION.restore();assert.equal(serviceBack.win.selectedService,1);
let serviceDetail=make('web-analytics-reporting.html');serviceDetail.run(nav);
serviceDetail.fire('click',{button:0,target:{closest:()=>({href:'https://medtech.sechenov.ru/index.html#services',hasAttribute:k=>k==='data-home-service',dataset:{homeService:'6'}})}});
let serviceCrumb=make('index.html#services',{referrer:'https://medtech.sechenov.ru/web-analytics-reporting.html'});serviceCrumb.win.SECHENOV_LIVE_WAVE={selectService:i=>{serviceCrumb.win.selectedService=i}};serviceCrumb.run(nav);
assert.equal(serviceCrumb.win.SECHENOV_NAVIGATION.initialService,6);serviceCrumb.win.SECHENOV_NAVIGATION.restore();assert.equal(serviceCrumb.win.selectedService,6,'breadcrumb selection wins when a deferred scene restore executes');
assert.equal(serviceCrumb.scroll().top,2010,'service scene position is preserved');
shared.delete('sechenov.home-position.v1');
serviceDetail.fire('click',{button:0,target:{closest:()=>({href:'https://medtech.sechenov.ru/index.html#services',hasAttribute:k=>k==='data-home-service',dataset:{homeService:'6'}})}});
let serviceDirect=make('index.html#services',{referrer:'https://medtech.sechenov.ru/web-analytics-reporting.html'});serviceDirect.run(nav);assert.equal(serviceDirect.win.SECHENOV_NAVIGATION.initialService,6);assert.equal(serviceDirect.win.SECHENOV_NAVIGATION.returnState,null,'direct service entry does not restore an unrelated scene');
shared.set('sechenov.home-position.v1',previousRecord);
console.log('PASS: selected service saved/restored; explicit service breadcrumb overrides older selection; direct service breadcrumb.');
// Run the actual home-scene startup with controlled font loading and animation frames.
async function startup({width=1440,slowFonts=false}={}){
 shared.set('sechenov.home-position.v1',JSON.stringify({path:'/index.html',scene:'audiences',y:1374,x:0,width:1440,height:900,offset:374,audience:4}));
 const test=make('index.html#site',{width,referrer:'https://medtech.sechenov.ru/medical-organizations.html'}),{sandbox:s,doc,win}=test;
 const ids=['site','audiences','services','projects','stats','process','contact-scene'];
 const nodes=Object.fromEntries(ids.map((id,i)=>[id,{getBoundingClientRect:()=>({top:i*1000-s.scrollY,bottom:(i+1)*1000-s.scrollY,height:1000})}]));
 nodes['audience-stage']={querySelectorAll:()=>[]};
 doc.getElementById=id=>nodes[id]||{open:false,querySelectorAll:()=>[]};doc.querySelectorAll=()=>[];
 doc.fonts={ready:slowFonts?new Promise(()=>{}):Promise.resolve()};
 s.reduced={matches:false,addEventListener:()=>{}};
 s.matchMedia=()=>s.reduced;
 s.ResizeObserver=class{observe(){}};s.MutationObserver=class{observe(){}};
 s.DOMParser=class{parseFromString(){return {querySelector:()=>({getAttribute:()=>''})}}};
 win.SECHENOV_BUTTONS={size:()=>{}};win.SECHENOV_AUDIENCES=Array(6).fill({});win.SECHENOV_BUTTON_SHAPE='';
 const moves=[];s.scrollTo=v=>{moves.push(v.top);s.scrollY=v.top};
 test.run(transitions);test.run(nav);test.run(scenes);
 assert.equal(moves.length,0,'no bootstrap scroll to Hero');assert(test.classes.has('home-restoring'));
 assert(test.classes.has('page-enter-pending'),'shared transition waits for the saved scene');
 if(slowFonts)test.time(2000);
 await new Promise(setImmediate);test.frame();
 assert.equal(moves.length,1);assert.equal(moves[0],1374);assert(test.classes.has('home-restoring'));
 test.frame();assert(!test.classes.has('home-restoring'));assert(win.sechenovReady);assert.equal(win.SECHENOV_SITE.state.active,4);assert.equal(win.SECHENOV_SITE.state.scene,1);
 assert(!test.classes.has('page-enter-pending'));assert(test.classes.has('page-entering'),'enter fade starts only after restoration');
 return {width,slowFonts,scrolls:moves};
}
(async()=>{for(const options of [{},{width:768},{width:390},{slowFonts:true}])console.log('PASS scene startup',await startup(options));console.log('PASS: return links, Back, early concealment, single owner of restoration, cached-page frame order, fresh/explicit entries, resize, font timeout, corrupt storage, fail-open and cookies.');})().catch(e=>{console.error(e);process.exitCode=1});
