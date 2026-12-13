(()=>{
 const choices=[...document.querySelectorAll('.modes button')];
 const messages=[document.getElementById('scenario').textContent,'Когда фамилия уже известна, можно сразу открыть список врачей. Разбираться в структуре больниц и отделений для этого не нужно.','Если на руках направление, удобнее начать с названия исследования или процедуры. Вход в каталог услуг находится рядом с поиском врача.','Для тех, кто ищет дистанционную консультацию, мы выделили отдельный переход в телемедицину.'];
 const cards=[...document.querySelectorAll('.clinic-cards button')];
 function choose(i){
  choices.forEach((c,j)=>c.setAttribute('aria-pressed',String(i===j)));
  cards.forEach(c=>c.setAttribute('aria-pressed',String(+c.dataset.option===i)));
  document.getElementById('scenario').textContent=messages[i];
 }
 choices.forEach((b,i)=>b.onclick=()=>choose(i));
 cards.forEach(b=>b.onclick=()=>choose(+b.dataset.option));
 const stack=document.querySelector('.anatomy'),layers=stack.querySelectorAll('[data-layer]');
 function selectLayer(button){
  const step=button.dataset.layer;
  if(stack.dataset.step===step)return;
  stack.dataset.step=step;
  layers.forEach(other=>other.setAttribute('aria-pressed',String(other.dataset.layer===step)));
 }
 layers.forEach(button=>{
  button.addEventListener('pointerenter',event=>{
   if(event.pointerType==='mouse' || event.pointerType==='pen')selectLayer(button);
  });
  button.addEventListener('click',()=>selectLayer(button));
  button.addEventListener('focus',()=>{if(button.matches(':focus-visible'))selectLayer(button)});
 });

const host=document.querySelector('#reel'),btn=document.querySelector('.player'),cover=host.firstElementChild;
const pref=matchMedia('(prefers-reduced-motion: reduce)'),url=host.dataset.media;
const gif=/\.gif($|\?)/i.test(url);
let playing=false, visible=false, enabled=!pref.matches, ready=false;
const media=document.createElement(gif?'img':'video');
media.setAttribute('aria-label',cover.alt);
if(!gif){media.loop=true;media.muted=true;media.playsInline=true;media.poster=cover.src;media.preload='none'}
else {media.alt=cover.alt;document.querySelectorAll('.reel-controls progress, .reel-controls span').forEach(el=>el.hidden=true)}
function sync(){
 const next=visible&&enabled&&!document.hidden;
 if(next!==playing){
  playing=next;
  if(next){
    if(!ready){media.src=url;ready=true}
    host.replaceChildren(media);
    if(!gif)media.play().catch(()=>{if(playing){enabled=false;sync()}});
  }else if(gif)host.replaceChildren(cover);
  else media.pause();
 }
 btn.classList.toggle("on",playing);
 btn.textContent=playing?(gif?'Остановить':'Пауза'):(gif?'Смотреть':'Воспроизвести');
}
btn.hidden=false;
btn.onclick=()=>{enabled=!playing;sync()};
media.onerror=()=>{enabled=false;sync();host.replaceChildren(cover);btn.hidden=true};
pref.onchange=()=>{enabled=!pref.matches;sync()};
document.addEventListener('visibilitychange',sync);
new IntersectionObserver(entries=>{visible=entries[0].intersectionRatio>=.25;sync()},{threshold:[0,.25]}).observe(host);
 if(!gif)media.ontimeupdate=()=>{document.querySelector('progress').value=media.currentTime};
})();
