/* Keep short Russian words with the following word, including dynamic copy. */
(()=>{
 'use strict';
 const shortWords=/(^|[\s(«„“"—–])((?:без|для|через|между|перед|при|под|над|про|обо|или|во|ко|со|из|от|до|по|за|об|не|ни|же|бы|но|в|к|с|о|у|на|и|а))[ \t]+(?=[А-Яа-яЁёA-Za-z0-9«„“"(])/giu;
 const excluded='script,style,svg,canvas,textarea,input,pre,code,[contenteditable="true"],[data-typography="off"]';
 function bind(text){
  let next=text;
  for(let i=0;i<5;i++){const current=next;next=next.replace(shortWords,'$1$2\u00a0');if(next===current)break}
  return next;
 }
 function fixNode(node){
  if(!node.parentElement||node.parentElement.closest(excluded))return;
  const next=bind(node.data);if(next!==node.data)node.data=next;
 }
 function apply(node){
  if(node.nodeType===Node.TEXT_NODE){fixNode(node);return}
  if(node.nodeType!==Node.ELEMENT_NODE||node.matches(excluded))return;
  const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
  while(walker.nextNode())fixNode(walker.currentNode);
 }
 apply(document.body);
 const observer=new MutationObserver(records=>{
  for(const record of records){
   if(record.type==='characterData')fixNode(record.target);
   else record.addedNodes.forEach(apply);
  }
 });
 observer.observe(document.body,{childList:true,characterData:true,subtree:true});
})();
