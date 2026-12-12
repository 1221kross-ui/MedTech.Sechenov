'use strict';
// Exercise the actual selection function: keyboard tab order and destination stay coupled.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(__dirname+'/../assets/js/services-wave.js','utf8');
const selected=source.slice(source.indexOf(' function selectService('),source.indexOf(" labels.forEach((label,i)=>"));
const dataSource=fs.readFileSync(__dirname+'/../assets/js/services-data.js','utf8');
const dataContext={window:{}};vm.runInNewContext(dataSource,dataContext);const data=dataContext.window.SECHENOV_WAVE_SERVICES;
const labels=data.map(()=>({attrs:{},setAttribute(k,v){this.attrs[k]=v}})),nodes=data.map(()=>({setAttribute(){}}));
const elements=new Map();const $=s=>{if(!elements.has(s))elements.set(s,{innerHTML:'',textContent:'',classList:{toggle(){}},setAttribute(k,v){this[k]=v},replaceChildren(...v){this.children=v}});return elements.get(s)};
const sandbox={mobile:{matches:false},services:data,lines:data.map(x=>[x.title]),count:8,active:0,scene:{dataset:{}},labels,nodes,$,document:{createElement:()=>({})},focus:{},number:i=>String(i+1).padStart(2,'0'),revealDetail(){},syncServiceSlider(){},measureStems(){},observeButtons(){},wake(){}};
vm.createContext(sandbox);vm.runInContext(selected,sandbox);
for(let i=0;i<8;i++){
 sandbox.selectService(i,{animate:false,announce:false});
 assert.equal(labels.filter(x=>x.tabIndex===0).length,1);
 assert.equal(labels[i].tabIndex,0);
 assert.equal($('.detail-open').href,data[i].page);
 assert.equal(labels[i].attrs['data-active'],'true');
 assert.equal($('#focus-summary').textContent,data[i].summary);
}
sandbox.selectService(1);const tabOrder=labels.filter(x=>x.tabIndex===0);
assert.equal(tabOrder[0],labels[1]);assert.equal($('.detail-open').href,'ux-research-prototyping.html');
sandbox.selectService(NaN);assert.equal($('.detail-open').href,'ux-research-prototyping.html','invalid selection does not change destination');
console.log('PASS: one keyboard entry, matching pressed state, content and service URL for all eight selections; invalid input ignored.');
