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

// ===== Звуки (генерируются браузером, без файлов) =====
let audio=null, muted=false;
try{muted=localStorage.getItem('pyzhik-mute')==='1'}catch(e){}
// ноты: [начальная частота, конечная частота, задержка в секундах, длительность]
const SOUNDS={
  feed:[[220,120,0,.1],[220,120,.3,.1],[220,120,.6,.1]],
  playb:[[400,800,0,.15],[500,1000,.2,.15],[600,1200,.4,.2]],
  washb:[[300,700,0,.08],[400,900,.15,.08],[250,600,.3,.08],[450,950,.45,.08]],
  sleepb:[[500,350,0,.4],[350,220,.45,.6]],
  room:[[700,1100,0,.1],[800,1300,.12,.1]]
};
function sound(id){
  if(muted)return;
  const AC=window.AudioContext||window.webkitAudioContext; if(!AC)return;
  audio=audio||new AC(); audio.resume();
  for(const [from,to,delay,len] of SOUNDS[id]){
    const o=audio.createOscillator(), g=audio.createGain(), t=audio.currentTime+delay;
    o.frequency.setValueAtTime(from,t); o.frequency.exponentialRampToValueAtTime(to,t+len);
    g.gain.setValueAtTime(.2,t); g.gain.exponentialRampToValueAtTime(.001,t+len);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t+len);
  }
}
// звук только если действие действительно выполнилось
for(const id of Object.keys(SOUNDS)){
  const el=$(id), run=el.onclick;
  el.onclick=()=>{
    const before=JSON.stringify([s.food,s.joy,s.clean,s.sleep].map(v=>Math.round(v)));
    const asleep=s.sleep; run();
    const after=JSON.stringify([s.food,s.joy,s.clean,s.sleep].map(v=>Math.round(v)));
    if(id==='sleepb'||(!asleep&&(before!==after||id==='washb'||id==='room')))sound(id);
  };
}
const mute=document.createElement('button');
const label=()=>mute.textContent=muted?'Включить звук':'Выключить звук';
mute.onclick=()=>{muted=!muted;label();try{localStorage.setItem('pyzhik-mute',muted?'1':'0')}catch(e){}};
label(); document.querySelector('main').appendChild(mute);

// ===== Мини-игры =====
const css=document.createElement('style');
css.textContent=`
#game{position:fixed;inset:0;background:var(--bg);color:var(--fg);z-index:20;display:flex;flex-direction:column;align-items:center;gap:12px;padding:16px;overflow:auto}
#info{font-weight:700;text-align:center;margin:0}
#field{position:relative;width:100%;max-width:380px;height:420px;flex:none;background:var(--wall);border-radius:20px;overflow:hidden;touch-action:manipulation}
#field .apple{position:absolute;width:56px;height:56px;padding:0;border:0;background:none;font-size:40px}
#field.pairs{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:8px;box-sizing:border-box;height:auto}
.pairs button{aspect-ratio:1;padding:0;font-size:32px}`;
document.head.appendChild(css);

let timers=[];
function stopGame(){timers.forEach(clearInterval);timers=[];const g=$('game');if(g)g.remove()}
function openGame(title){
  tick();
  if(s.sleep){$('say').textContent='Сначала разбудите';return null}
  if(s.energy<15){$('say').textContent='Нет сил играть';return null}
  stopGame();
  const g=document.createElement('div'); g.id='game';
  g.innerHTML=`<h2>${title}</h2><p id="info" aria-live="polite"></p><div id="field"></div><button id="exit">Назад к Пыжику</button>`;
  document.body.appendChild(g); $('exit').onclick=stopGame;
  return $('field');
}
function reward(joy){
  tick(); s.joy=clamp(s.joy+joy); s.energy=clamp(s.energy-10); s.food=clamp(s.food-5);
  draw(); sound('playb');
}

function apples(){
  const field=openGame('Поймай яблоки'); if(!field)return;
  let score=0, left=20;
  const show=()=>$('info').textContent=`Поймано: ${score}. Осталось: ${left} с`;
  show();
  timers.push(setInterval(()=>{
    const a=document.createElement('button'); a.className='apple'; a.textContent='🍎'; a.setAttribute('aria-label','Яблоко');
    a.style.left=Math.random()*(field.clientWidth-56)+'px';
    let y=-56; a.style.top=y+'px';
    const fall=setInterval(()=>{y+=4;a.style.top=y+'px';if(y>field.clientHeight){a.remove();clearInterval(fall)}},25);
    a.onpointerdown=()=>{score++;show();sound('room');a.remove();clearInterval(fall)};
    field.appendChild(a); timers.push(fall);
  },650));
  timers.push(setInterval(()=>{
    left--; show();
    if(left>0)return;
    timers.forEach(clearInterval);timers=[];field.innerHTML='';
    reward(Math.min(30,score*2)); earn(score);
    $('info').textContent=`Готово! Поймано яблок: ${score}. Монет: +${score}`;
  },1000));
}

function pairs(){
  const field=openGame('Найди пары'); if(!field)return;
  field.className='pairs';
  const icons=['🍎','⭐','🎈','🐟','🌸','🍪','🎵','🌙'];
  const cards=[...icons,...icons];
  for(let i=cards.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[cards[i],cards[j]]=[cards[j],cards[i]]}
  let first=null, lock=false, found=0, moves=0;
  $('info').textContent='Открывайте по две карточки';
  for(const icon of cards){
    const c=document.createElement('button'); c.textContent='?';
    c.onclick=()=>{
      if(lock||c.textContent!=='?')return;
      c.textContent=icon;
      if(!first){first=c;return}
      moves++; $('info').textContent='Ходов: '+moves;
      if(first.textContent===icon){
        first=null; found++; sound('room');
        if(found===icons.length){reward(30);earn(20);$('info').textContent=`Победа за ${moves} ходов! Монет: +20`}
      }else{
        lock=true; const other=first; first=null;
        setTimeout(()=>{c.textContent=other.textContent='?';lock=false},800);
      }
    };
    field.appendChild(c);
  }
}

for(const [text,start] of [['Игра: яблоки',apples],['Игра: пары',pairs]]){
  const b=document.createElement('button'); b.textContent=text; b.onclick=start;
  document.querySelector('.btns').appendChild(b);
}

// ===== Монеты и магазин =====
s.coins=s.coins||0; s.owned=s.owned||[]; s.worn=s.worn||{};
// slot: что куда надевается (в одном месте только одна вещь)
const ITEMS={
  bow:{name:'Бантик',price:20,slot:'neck',svg:'<path d="M150 218 L122 204 V232Z M150 218 L178 204 V232Z" fill="#e5484d"/><circle cx="150" cy="218" r="8" fill="#b4232a"/>'},
  glasses:{name:'Очки',price:40,slot:'face',svg:'<g fill="none" stroke="#2b2340" stroke-width="5"><circle cx="122" cy="145" r="20"/><circle cx="178" cy="145" r="20"/><path d="M142 145H158"/></g>'},
  cap:{name:'Кепка',price:60,slot:'head',svg:'<path d="M108 103 Q150 45 192 103Z" fill="#3b82f6"/><rect x="150" y="95" width="72" height="11" rx="5" fill="#1d4ed8"/>'},
  crown:{name:'Корона',price:150,slot:'head',svg:'<path d="M115 102 L108 55 L133 78 L150 45 L167 78 L192 55 L185 102Z" fill="#ffd700" stroke="#b8860b" stroke-width="4"/>'}
};
const wear=document.createElementNS('http://www.w3.org/2000/svg','g');
document.querySelector('.all').appendChild(wear);
const wallet=document.createElement('p');
wallet.style.cssText='margin:0;text-align:center;font-weight:700';
$('stats').before(wallet);

function dress(){
  wear.innerHTML=Object.values(s.worn).map(id=>ITEMS[id]?ITEMS[id].svg:'').join('');
  wallet.textContent='🪙 Монеты: '+s.coins;
}
function save(){try{localStorage.setItem(KEY,JSON.stringify(s))}catch(e){}}
function earn(n){s.coins+=n;dress();save()}

function shop(){
  stopGame();
  const g=document.createElement('div'); g.id='game';
  g.innerHTML='<h2>Магазин</h2><p id="info" aria-live="polite"></p><div id="goods" style="display:flex;flex-direction:column;gap:10px;width:100%;max-width:380px"></div><button id="exit">Назад к Пыжику</button>';
  document.body.appendChild(g); $('exit').onclick=stopGame;
  const list=()=>{
    $('info').textContent='🪙 Монеты: '+s.coins+'. Монеты дают за мини-игры.';
    $('goods').innerHTML='';
    for(const [id,item] of Object.entries(ITEMS)){
      const has=s.owned.includes(id), on=s.worn[item.slot]===id;
      const b=document.createElement('button');
      b.textContent=item.name+': '+(on?'снять':has?'надеть':'купить за '+item.price);
      b.disabled=!has&&s.coins<item.price; b.style.opacity=b.disabled?.5:1;
      b.onclick=()=>{
        if(!has){s.coins-=item.price;s.owned.push(id);s.worn[item.slot]=id}
        else if(on)delete s.worn[item.slot];
        else s.worn[item.slot]=id;
        sound('room'); dress(); save(); list();
      };
      $('goods').appendChild(b);
    }
  };
  list();
}
const shopb=document.createElement('button'); shopb.textContent='Магазин'; shopb.onclick=shop;
shopb.style.gridColumn='1 / -1';
document.querySelector('.btns').appendChild(shopb);
dress(); save();

// ===== Подпись и простая защита =====
document.addEventListener('contextmenu',e=>{if(e.target.id!=='name')e.preventDefault()});
document.addEventListener('keydown',e=>{
  const k=e.code;
  if(k==='F12'||(e.ctrlKey&&e.shiftKey&&['KeyI','KeyJ','KeyC'].includes(k))||(e.ctrlKey&&k==='KeyU'))e.preventDefault();
});
const sign=document.createElement('p');
sign.textContent='© 2026 redin2wear. Все права защищены.';
sign.style.cssText='margin:0;text-align:center;font-size:13px;color:var(--mute)';
document.querySelector('main').appendChild(sign);
