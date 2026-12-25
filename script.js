(() => {
'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const room=$('#room'), world=$('#world'), overlay=$('#overlay'), panel=$('#panel'), body=$('#panelBody'), welcome=$('#welcome'), ambience=$('#ambience');
const prefersReduced=matchMedia('(prefers-reduced-motion: reduce)');
const KEY='tropas-coven-v1:';
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
let storeWorks=true;
function read(key,fallback){try{const v=localStorage.getItem(KEY+key);return v===null?fallback:JSON.parse(v)}catch{storeWorks=false;return fallback}}
function write(key,value){try{localStorage.setItem(KEY+key,JSON.stringify(value));return true}catch{storeWorks=false;return false}}
let settings=read('settings',{weather:'rain',volume:.72,dim:false,sign:'',cat:0});
if(!settings||typeof settings!=='object')settings={};
settings={weather:'rain',volume:.72,dim:false,sign:'',cat:0,...settings};
if(!Number.isFinite(settings.volume))settings.volume=.72;
settings.volume=clamp(settings.volume);
function persistSettings(){write('settings',settings)}
let pan=.10, roomW=0, worldW=0, worldH=0, roomH=0, drag=null, ignoreTapUntil=0, active=null,lastFocus=null;
const anchors={cat:.18,window:.32,diary:.64,stars:.80,tarot:.81,tea:.93};
function position(animate=false){const overflow=Math.max(0,worldW-roomW); const x=overflow?-pan*overflow:(roomW-worldW)/2; const y=(roomH-worldH)/2;world.style.transition=animate&&!prefersReduced.matches?'transform .55s cubic-bezier(.22,.75,.22,1)':'none';world.style.transform='translate3d('+x+'px,'+y+'px,0)';$('#cameraThumb').style.left=(pan*67)+'px';$('#panLeft').disabled=pan<.005;$('#panRight').disabled=pan>.995;room.classList.toggle('can-pan',overflow>2);$('.camera-controls').style.display=overflow>2?'flex':'none';}
function fit(){const r=room.getBoundingClientRect();roomW=r.width;roomH=r.height;const ratio=1672/941;if(!roomW||!roomH)return;const mobile=roomW<760;worldW=mobile?Math.max(roomW,roomH*ratio):Math.min(roomW,roomH*ratio);worldH=worldW/ratio;world.style.width=worldW+'px';world.style.height=worldH+'px';position(false)}
function focusArea(name){if(worldW>roomW){pan=clamp((anchors[name]*worldW-roomW/2)/(worldW-roomW));position(true)}dismissWelcome()}
function dismissWelcome(){welcome.classList.add('away')}
room.addEventListener('pointerdown',e=>{if(e.target.closest('button')||worldW<=roomW||e.button>0)return;drag={id:e.pointerId,x:e.clientX,pan,moved:false};room.setPointerCapture(e.pointerId)});
room.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x;if(Math.abs(dx)>5)drag.moved=true;if(drag.moved){pan=clamp(drag.pan-dx/(worldW-roomW));room.classList.add('dragging');position(false);dismissWelcome()}});
function stopDrag(e){if(!drag||e.pointerId!==drag.id)return;if(drag.moved)ignoreTapUntil=Date.now()+250;room.classList.remove('dragging');drag=null}
room.addEventListener('pointerup',stopDrag);room.addEventListener('pointercancel',stopDrag);
$('#panLeft').addEventListener('click',()=>{pan=clamp(pan-.27);position(true);dismissWelcome()});
$('#panRight').addEventListener('click',()=>{pan=clamp(pan+.27);position(true);dismissWelcome()});
window.addEventListener('resize',fit,{passive:true});new ResizeObserver(fit).observe(room);
window.addEventListener('keydown',e=>{if(active||['INPUT','TEXTAREA'].includes(document.activeElement?.tagName))return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){pan=clamp(pan+(e.key==='ArrowRight'?.2:-.2));position(true);dismissWelcome()}});
setTimeout(dismissWelcome,7200);

let toastTimer;
function toast(message){$('#toast').textContent=message;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2750)}
let audioContext=null,audioGain=null;
function applySettings(){room.classList.toggle('dimmed',!!settings.dim);room.classList.toggle('dry',settings.weather==='wind');room.classList.toggle('windy',settings.weather==='gust');$('#light').setAttribute('aria-pressed',String(!!settings.dim));$('#light').setAttribute('aria-label',settings.dim?'Brighten the candlelight':'Dim the candlelight');if(audioGain){audioGain.gain.value=settings.volume;ambience.volume=1}else{ambience.volume=settings.volume}}
applySettings();
function soundStatus(){const playing=!ambience.paused;$('#sound').setAttribute('aria-pressed',String(playing));$('#sound').setAttribute('aria-label',playing?'Mute room ambience':'Enable room ambience');$('#soundLabel').textContent=playing?'Sound on':'Sound off';$('#soundIcon').textContent=playing?'♫':'♩';const b=$('#soundToggleInPanel');if(b)b.textContent=playing?'Pause ambience':'Play ambience'}
async function toggleSound(){if(ambience.paused){try{if(!audioContext){const Ctx=window.AudioContext||window.webkitAudioContext;if(Ctx){try{audioContext=new Ctx();const source=audioContext.createMediaElementSource(ambience);audioGain=audioContext.createGain();source.connect(audioGain).connect(audioContext.destination);applySettings()}catch{audioContext=null;audioGain=null}}}if(audioContext?.state==='suspended')await audioContext.resume();await ambience.play();toast('The wind is here.')}catch{toast('Sound could not start. Tap again to try.')}}else{ambience.pause()}soundStatus()}
$('#sound').addEventListener('click',toggleSound);ambience.addEventListener('play',soundStatus);ambience.addEventListener('pause',soundStatus);ambience.addEventListener('error',()=>{if(!ambience.paused)toast('The ambience is unavailable.');soundStatus()});
$('#light').addEventListener('click',()=>{settings.dim=!settings.dim;persistSettings();applySettings();toast(settings.dim?'Candlelight dimmed.':'A little more warmth.');dismissWelcome()});
soundStatus();

const stations={
cat:{title:'Your little familiar',kicker:'The bed',symbol:'☾',render:renderCat},
window:{title:'The moonlit window',kicker:'A windy night',symbol:'☂',render:renderWindow},
diary:{title:'Your secret diary',kicker:'Just for Tropa',symbol:'▤',render:renderDiary},
tarot:{title:'The tarot table',kicker:'A moment for yourself',symbol:'✷',render:renderTarot},
stars:{title:'The star chart',kicker:'Under the same sky',symbol:'✧',render:renderStars},
tea:{title:'A little cup of comfort',kicker:'The tea corner',symbol:'♨',render:renderTea}
};
function openStation(name){if(!stations[name])return;if(!active)lastFocus=document.activeElement;active=name;focusArea(name);$$('.dock button').forEach(b=>b.classList.toggle('active',b.dataset.room===name));const s=stations[name];$('#panelTitle').textContent=s.title;$('#panelKicker').textContent=s.kicker;$('#panelSymbol').textContent=s.symbol;overlay.hidden=false;$('.app').inert=true;s.render();body.scrollTop=0;$('#closePanel').focus({preventScroll:true})}
function closeStation(){if(!active)return;active=null;overlay.hidden=true;$('.app').inert=false;$$('.dock button').forEach(b=>b.classList.remove('active'));lastFocus?.focus?.({preventScroll:true});}
$$('[data-room]').forEach(b=>b.addEventListener('click',()=>{if(Date.now()>ignoreTapUntil)openStation(b.dataset.room)}));$('#closePanel').addEventListener('click',closeStation);$('#dialogBackdrop').addEventListener('click',closeStation);
document.addEventListener('keydown',e=>{if(!active)return;if(e.key==='Escape'){e.preventDefault();closeStation()}if(e.key==='Tab'){const focusables=[...panel.querySelectorAll('button:not(:disabled),input,textarea,select,[tabindex="0"]')].filter(el=>el.offsetParent!==null);if(!focusables.length)return;const a=focusables[0],z=focusables[focusables.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}});

function renderCat(){
 body.innerHTML='<div class="cat-sleep" id="catArt" aria-hidden="true">🐈‍⬛</div><h3 style="text-align:center">A little sleepy guardian</h3><p style="text-align:center">Curled up on your quilt while the wind rattles the window. Someone is very happy you are home.</p><div class="panel-card"><p id="catMood">The little cat is dreaming.</p><button class="action full" id="petCat">Pet the cat</button></div><p class="small">No rush. Nothing needs to happen tonight.</p>';
 const moods=['A tiny purr escapes.','She stretches her paws, then curls up again.','A sleepy blink just for you.','She nestles closer to your hand.','A little tail flick. She is very content.'];
 $('#petCat').addEventListener('click',()=>{settings.cat=(Number(settings.cat)||0)+1;persistSettings();$('#catMood').textContent=moods[(settings.cat-1)%moods.length];let art=$('#catArt');art.classList.remove('purring');void art.offsetWidth;art.classList.add('purring')});
}
function renderWindow(){
 body.innerHTML='<div class="weather-art"><span class="weather-moon" aria-hidden="true">☾</span></div><p>The trees sway outside. Inside, it is warm and safe. Make the window feel like your kind of night.</p><label>Window weather (visual)</label><div class="weather-options"><button class="selector" data-weather="wind">Soft wind</button><button class="selector" data-weather="rain">Gentle rain</button><button class="selector" data-weather="gust">Wild wind</button></div><div class="divider"></div><label for="volume">Ambience volume</label><input id="volume" class="volume" type="range" min="0" max="100" step="1"><div class="row spread" style="margin-top:12px"><span class="small" id="volumeText"></span><button class="action" id="soundToggleInPanel">Play ambience</button></div><p class="small" style="margin-top:18px">The room ambience is a quiet loop. Sound begins only when you tap play.</p>';
 const setWeather=()=>$$('[data-weather]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.weather===settings.weather)));
 $$('[data-weather]').forEach(b=>b.addEventListener('click',()=>{settings.weather=b.dataset.weather;persistSettings();applySettings();setWeather();toast('Window weather changed.')}));
 setWeather();$('#volume').value=Math.round(settings.volume*100);$('#volumeText').textContent=Math.round(settings.volume*100)+'%';
 $('#volume').addEventListener('input',e=>{settings.volume=Number(e.target.value)/100;persistSettings();applySettings();$('#volumeText').textContent=e.target.value+'%'});
 $('#soundToggleInPanel').addEventListener('click',toggleSound);soundStatus();
}

// Diary entries are stored locally, not uploaded. Text is assigned via value/textContent.
let entries=read('entries',[]);
if(!Array.isArray(entries))entries=[];
entries=entries.filter(e=>e&&typeof e==='object'&&typeof e.id==='string'&&typeof e.title==='string'&&typeof e.text==='string');
let selectedId=entries[0]?.id||null,deleteConfirm=false;
function dateLabel(ts){const d=new Date(ts);return Number.isNaN(d.getTime())?'':d.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})}
function makeEntry(){const now=Date.now();const e={id:String(now)+'-'+Math.random().toString(36).slice(2,7),title:'',text:'',updated:now};entries.unshift(e);selectedId=e.id;write('entries',entries);return e}
function diaryStatus(saved){const status=$('#diaryStatus');if(status)status.textContent=saved?'Saved in this browser.':'Could not save. Storage is unavailable; export your entry before closing.'}
function renderDiary(){
 let e=entries.find(x=>x.id===selectedId);if(!e)e=entries[0]||makeEntry();selectedId=e.id;deleteConfirm=false;
 body.innerHTML='<p class="small">A place for whatever is on your mind. Notes stay in this browser on this device. They are not encrypted; clearing browser data can remove them.</p><div class="row spread"><h3>Your pages</h3><button class="secondary" id="newPage">+ New page</button></div><div class="entry-list" id="entryList"></div><div class="divider"></div><label for="diaryTitle">Title</label><input class="text-input" id="diaryTitle" placeholder="Untitled thought" maxlength="120"><label for="diaryText" style="margin-top:15px">Dear diary...</label><textarea class="entry" id="diaryText" placeholder="Write anything. The room is listening quietly." rows="7"></textarea><span class="note-status" id="diaryStatus" aria-live="polite"></span><div class="row spread"><button class="secondary" id="exportDiary">Export diary</button><button class="secondary delete-btn" id="deleteDiary">Delete page</button></div>';
 const list=$('#entryList'),title=$('#diaryTitle'),text=$('#diaryText');
 function buildList(){list.replaceChildren(); for(const item of entries){const b=document.createElement('button');b.className='entry-tile'+(item.id===selectedId?' active':'');const t=document.createElement('strong');t.textContent=item.title.trim()||'Untitled thought';const dt=document.createElement('span');dt.textContent=dateLabel(item.updated);b.append(t,dt);b.addEventListener('click',()=>{selectedId=item.id;renderDiary()});list.append(b)}}
 buildList();title.value=e.title;text.value=e.text;diaryStatus(storeWorks);
 const update=()=>{e.title=title.value;e.text=text.value;e.updated=Date.now();diaryStatus(write('entries',entries));const t=list.querySelector('.active strong');if(t)t.textContent=e.title.trim()||'Untitled thought';const d=list.querySelector('.active span');if(d)d.textContent=dateLabel(e.updated)};
 title.addEventListener('input',update);text.addEventListener('input',update);
 $('#newPage').addEventListener('click',()=>{makeEntry();renderDiary();$('#diaryTitle').focus();$('#diaryTitle').scrollIntoView({block:'nearest'})});
 $('#deleteDiary').addEventListener('click',()=>{if(!deleteConfirm){deleteConfirm=true;$('#deleteDiary').textContent='Confirm delete';return}entries=entries.filter(x=>x.id!==e.id);selectedId=entries[0]?.id||null;write('entries',entries);renderDiary();toast('Page deleted.')});
 $('#exportDiary').addEventListener('click',()=>{const content=entries.map(item=>(item.title.trim()||'Untitled thought')+'\n'+dateLabel(item.updated)+'\n\n'+item.text).join('\n\n✦ · ✦ · ✦\n\n');const blob=new Blob([content],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Tropas-diary.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);toast('Diary export prepared.')});
}

const tarot=[
['0','The Fool','✧','New beginnings','You do not need to know the whole path before taking the first step. What small thing would you like to try?'],
['I','The Magician','☿','Intention','Notice what is already within your reach. You have permission to make something beautiful with what you have.'],
['II','The High Priestess','☽','Intuition','Make a little space for silence. What is the quiet part of you asking for right now?'],
['III','The Empress','❀','Nurture','Give yourself the tenderness you offer to others. A small ritual of care is enough today.'],
['VI','The Lovers','♥','Connection','Think of someone who makes you feel understood. What kind of love would you like to give and receive?'],
['VIII','Strength','♌','Gentleness','Strength can be soft. Consider where patience, rather than force, might help you.'],
['IX','The Hermit','✦','Rest','Turn away from the noise for a moment. A little solitude can make room for clarity.'],
['X','Wheel of Fortune','⊛','Change','Not every change needs an immediate answer. What could you let unfold at its own pace?'],
['XIV','Temperance','☯','Balance','Find a gentler rhythm between doing and resting. What would a balanced day look like for you?'],
['XVII','The Star','✷','Hope','Imagine a small light that stays with you in the dark. What are you quietly looking forward to?'],
['XVIII','The Moon','☾','Uncertainty','Not everything must be clear tonight. Let the unknown be a soft place to pause, not something to fear.'],
['XIX','The Sun','☀','Joy','Remember a small moment that made you smile. Allow yourself to make room for more of those.'],
['XXI','The World','◉','Wholeness','Take a moment to appreciate how far you have come. You do not need to be finished to be worthy.']
];
let deck=[],drawn=null;
function shuffleDeck(){deck=[...tarot];for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}drawn=null}
function renderTarot(){
 if(!deck.length)shuffleDeck();
 if(!drawn){body.innerHTML='<p>Take a breath, think of a question, and choose one of the three cards. Let it be a little prompt for reflection.</p><div class="tarot-spread">'+[0,1,2].map(i=>'<button class="tarot-back" data-pick="'+i+'" aria-label="Reveal tarot card '+(i+1)+'"><span class="card-dot">✦</span><span class="card-dot">✦</span></button>').join('')+'</div><button class="secondary" id="shuffle">Shuffle cards</button><p class="small" style="margin-top:18px">For fun and quiet reflection, rather than predicting the future.</p>';$$('[data-pick]').forEach(b=>b.addEventListener('click',()=>{drawn=deck[Number(b.dataset.pick)];renderTarot()}));$('#shuffle').addEventListener('click',()=>{shuffleDeck();renderTarot();toast('The cards have been shuffled.')});return}
 const [num,name,sym,theme,reflection]=drawn;
 body.innerHTML='<div class="reading"><div class="tarot-face"><span class="roman">'+num+'</span><span class="card-symbol" aria-hidden="true">'+sym+'</span><span class="card-name">'+name+'</span></div><p class="eyebrow">'+theme+'</p><h3>'+name+'</h3><p>'+reflection+'</p><button class="action full" id="drawAgain">Draw another card</button><p class="small" style="margin-top:14px">A reflection to carry with you, not a prediction.</p></div>';
 $('#drawAgain').addEventListener('click',()=>{shuffleDeck();renderTarot()});
}

const signs=[
['Aries','♈','Mar 21 – Apr 19','Fire','What are you ready to begin, even if it is only a tiny step?'],
['Taurus','♉','Apr 20 – May 20','Earth','What simple pleasure would make today feel more grounded?'],
['Gemini','♊','May 21 – Jun 20','Air','What idea have you been curious about lately?'],
['Cancer','♋','Jun 21 – Jul 22','Water','Where do you feel at home, and how can you bring a little of that feeling here?'],
['Leo','♌','Jul 23 – Aug 22','Fire','What part of yourself would you like to celebrate today?'],
['Virgo','♍','Aug 23 – Sep 22','Earth','What is one small thing you can make easier for yourself?'],
['Libra','♎','Sep 23 – Oct 22','Air','What would balance look like in this moment?'],
['Scorpio','♏','Oct 23 – Nov 21','Water','What feeling deserves space, rather than an explanation?'],
['Sagittarius','♐','Nov 22 – Dec 21','Fire','Where would your curiosity take you if you let it wander?'],
['Capricorn','♑','Dec 22 – Jan 19','Earth','Which dream could you nurture through one patient step?'],
['Aquarius','♒','Jan 20 – Feb 18','Air','What kind of world would you love to help create?'],
['Pisces','♓','Feb 19 – Mar 20','Water','What does your imagination need from you tonight?']
];
function renderStars(){
 body.innerHTML='<p>Pick a zodiac sign to find its traditional element and a little question for your evening.</p><div class="stars-grid" id="signs"></div><div id="starReading"></div><p class="small">Astrological symbols are here for fun and reflection, not factual predictions.</p>';
 const grid=$('#signs');for(const sign of signs){const b=document.createElement('button');b.className='sign';b.dataset.sign=sign[0];b.innerHTML='<span aria-hidden="true">'+sign[1]+'</span>'+sign[0];b.addEventListener('click',()=>{settings.sign=sign[0];persistSettings();showSign()});grid.append(b)}
 function showSign(){const sign=signs.find(s=>s[0]===settings.sign);$$('.sign').forEach(b=>{b.classList.toggle('active',b.dataset.sign===settings.sign);b.setAttribute('aria-pressed',String(b.dataset.sign===settings.sign))});$('#starReading').innerHTML=sign?'<div class="panel-card star-reading"><div class="large-symbol">'+sign[1]+'</div><h3>'+sign[0]+'</h3><p class="small">'+sign[2]+' · '+sign[3]+'</p><p>'+sign[4]+'</p></div>':''}
 showSign();
}

let teaEnd=0,teaRemaining=180,teaReady=false;
function teaUpdate(){
 if(teaEnd){teaRemaining=Math.max(0,Math.ceil((teaEnd-Date.now())/1000));if(!teaRemaining){teaEnd=0;teaReady=true;toast('Your tea is ready, Tropa. ☕')}}
 if(active==='tea'&&$('#timer')){const m=Math.floor(teaRemaining/60),s=teaRemaining%60;$('#timer').textContent=String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');$('#teaStart').textContent=teaEnd?'Pause timer':teaReady?'Brew another cup':'Start brewing';$('#teaNote').textContent=teaReady?'Your tea is ready. Make a quiet moment for yourself.':teaEnd?'Let it steep a little longer.':'A three-minute tea ritual, just for you.'}
}
setInterval(teaUpdate,250);
function renderTea(){
 body.innerHTML='<div class="big-object" aria-hidden="true">☕</div><p style="text-align:center">A warm cup, a soft blanket and the sound of the wind. That is a perfectly good evening.</p><div class="panel-card"><p id="teaNote" style="text-align:center">A three-minute tea ritual, just for you.</p><div id="timer" class="timer" role="timer" aria-label="Tea timer">03:00</div><div class="row" style="justify-content:center"><button class="action" id="teaStart">Start brewing</button><button class="secondary" id="teaReset">Reset</button></div></div><p class="small">You can wander around the room while the timer runs.</p>';
 $('#teaStart').addEventListener('click',()=>{if(teaEnd){teaRemaining=Math.max(1,Math.ceil((teaEnd-Date.now())/1000));teaEnd=0}else{if(teaReady){teaRemaining=180;teaReady=false}teaEnd=Date.now()+teaRemaining*1000}teaUpdate()});
 $('#teaReset').addEventListener('click',()=>{teaEnd=0;teaRemaining=180;teaReady=false;teaUpdate()});teaUpdate();
}
fit();
})();
