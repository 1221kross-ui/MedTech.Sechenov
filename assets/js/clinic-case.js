(()=>{
 const panel=document.querySelector('#scenario');
 const routes=[
  [panel.querySelector('strong').textContent,panel.querySelector('p').textContent,'search/?type=symptom','Открыть поиск'],
  ['Врачи → Список специалистов → Профиль','Найдите врача по фамилии и откройте его профиль. Сверьте специальность и выберите «Записаться» в шапке сайта.','expert/','К списку врачей'],
  ['Услуги → Прейскурант','Найдите исследование или процедуру по названию. Для записи воспользуйтесь кнопкой в шапке сайта.','services/','Открыть прейскурант'],
  ['Телемедицина → Дистанционная консультация','Уточните условия дистанционного приёма в разделе «Телемедицина» на сайте клиники.','','На сайт клиники']
 ];
 const cards=[...document.querySelectorAll('.clinic-cards button')];
 cards.forEach(b=>{
  b.setAttribute('aria-controls','scenario');
  b.onclick=()=>{
   cards.forEach(c=>c.setAttribute('aria-pressed',String(c===b)));
   const [heading,text,path,action]=routes[+b.dataset.option];
   panel.querySelector('strong').textContent=heading;
   panel.querySelector('p').textContent=text;
   const link=panel.querySelector('a');
   link.href='https://sechenovclinic.ru/'+path;
   link.textContent=action+' ↗';
  };
 });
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
const pref=matchMedia('(prefers-reduced-motion: reduce)'),light=!!navigator.connection?.saveData||['slow-2g','2g','3g'].includes(navigator.connection?.effectiveType),
url=host.dataset.media==='assets/sechenovclinic.mp4'&&(light||matchMedia('(max-width:760px)').matches)?host.dataset.mobileMedia:host.dataset.media;
const gif=/\.gif($|\?)/i.test(url);
let playing=false, visible=false, enabled=!pref.matches&&!light, ready=false;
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
pref.onchange=()=>{enabled=!pref.matches&&!light;sync()};
document.addEventListener('visibilitychange',sync);
new IntersectionObserver(entries=>{visible=entries[0].intersectionRatio>=.25;sync()},{threshold:[0,.25]}).observe(host);
 if(!gif)media.onloadedmetadata=()=>{
  const seconds=Math.round(media.duration);
  document.querySelector('.reel-controls progress').max=media.duration;
  document.querySelector('.reel-controls span').textContent=[Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
 };
 if(!gif)media.ontimeupdate=()=>{document.querySelector('progress').value=media.currentTime};
})();
