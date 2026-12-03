const $=id=>document.getElementById(id), KEY='pyzhik-v1';
const NAMES={food:'Сытость',joy:'Радость',energy:'Энергия',clean:'Чистота'};
let s={name:'Пыжик',born:Date.now(),last:Date.now(),food:70,joy:70,energy:80,clean:80,sleep:false};
try{Object.assign(s,JSON.parse(localStorage.getItem(KEY)))}catch(e){}
const clamp=v=>Math.max(0,Math.min(100,v));
function tick(){
  const now=Date.now(), h=Math.max(0,(now-s.last)/36e5); s.last=now;
  s.food=clamp(s.food-h*(s.sleep?4:10)); s.joy=clamp(s.joy-h*(s.sleep?2:8));
  s.clean=clamp(s.clean-h*5); s.energy=clamp(s.energy+h*(s.sleep?40:-7));
  if(s.sleep&&s.energy>=100){s.sleep=false}
  draw();
}
function draw(){
  $('stats').innerHTML=Object.keys(NAMES).map(k=>`<div class="stat ${s[k]<30?'low':''}"><span>${NAMES[k]}</span><div class="bar"><i style="width:${s[k]}%"></i></div><span>${Math.round(s[k])}</span></div>`).join('');
  $('room').classList.toggle('sleep',s.sleep);
  $('sleepb').textContent=s.sleep?'Разбудить':'Уложить спать';
  const min=Math.min(s.food,s.joy,s.energy,s.clean);
  $('mouth').setAttribute('d',min<30?'M132 182 Q150 166 168 182':'M132 172 Q150 192 168 172');
  $('dirt').setAttribute('opacity',s.clean<40?.7:0);
  const d=Math.floor((Date.now()-s.born)/864e5); $('age').textContent='Дней вместе: '+d;
  if(!busy)$('say').textContent=s.sleep?'Тсс, спит…':s.food<30?'Хочу есть!':s.energy<30?'Глаза слипаются…':s.clean<30?'Пора купаться':s.joy<30?'Мне скучно':'Всё отлично!';
  try{localStorage.setItem(KEY,JSON.stringify(s))}catch(e){}
}
let busy=null;
function act(cls,text,change){
  tick();
  if(s.sleep){$('say').textContent='Сначала разбудите';return}
  clearTimeout(busy); const r=$('room'); r.classList.remove('eat','play','wash'); void r.getBoundingClientRect(); if(cls)r.classList.add(cls);
  for(const k in change)s[k]=clamp(s[k]+change[k]);
  busy=setTimeout(()=>{busy=null;r.classList.remove('eat','play','wash');draw()},1700);
  $('say').textContent=text; draw();
}
$('feed').onclick=()=>s.food>95?act('',"Больше не лезет"):act('eat','Ням-ням!',{food:20,clean:-4});
$('playb').onclick=()=>s.energy<15?act('','Нет сил играть'):act('play','Ура!',{joy:20,energy:-12,food:-5});
$('washb').onclick=()=>act('wash','Буль-буль',{clean:35});
$('sleepb').onclick=()=>{tick();s.sleep=!s.sleep;clearTimeout(busy);busy=null;draw()};
$('room').onclick=()=>{if(!s.sleep)act('play','Хи-хи, щекотно!',{joy:3})};
$('name').value=s.name; $('name').oninput=e=>{s.name=e.target.value;draw()};
tick(); setInterval(tick,5000);