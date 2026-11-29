import {WORKOUTS,START,END,eastDate,availableDay,season,cleanProgress,toggleProgress} from './december-data.js';
const $=id=>document.getElementById(id);
const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
const params=new URLSearchParams(location.search);
const preview=local&&params.has('preview');
const key='amped-december-2026-progress'+(preview?'-preview':'');
let mockDate=preview&&/^2026-12-(0[1-9]|[12][0-9]|3[01])$/.test(params.get('preview'))?params.get('preview'):START;
let selected=0,lastDate='',progress=[],storageOK=true,activeTimers=[],guides=null;
function read(){try{return cleanProgress(JSON.parse(localStorage.getItem(key)||'[]'));}catch(e){if(e instanceof SyntaxError)return [];storageOK=false;return progress;}}
function save(){try{localStorage.setItem(key,JSON.stringify(progress));}catch(e){storageOK=false;} $('storage-warning').hidden=storageOK;}
progress=read();$('storage-warning').hidden=storageOK;
function today(){return preview?mockDate:eastDate();}
function node(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;}
// Date-specific artwork is bundled locally for offline access.
const mascotLooks=Object.freeze({
 cocoa:'Max wearing earmuffs and mittens, holding a mug of hot cocoa',
 hanukkah:'Max wearing a blue and white Hanukkah sweater and holding a dreidel',
 sweater:'Max wearing a festive red and green sweater',
 christmas:'Max wearing a Santa hat and red jacket',
 snow:'Max wearing a winter jacket and snow goggles',
 newyear:'Max wearing a party hat with confetti'
});
function drawMax(id){
 const mascot=$('mascot');
 if(mascot.dataset.season===id)return;
 const img=node('img','max-art');
 img.alt=mascotLooks[id]||'Max';img.width=512;img.height=512;
 img.src=`assets/max-${id}.webp`;
 mascot.replaceChildren(img);mascot.dataset.season=id;
}
function clearTimers(){for(const t of activeTimers)t();activeTimers=[];}
function addTimer(el,seconds){const row=node('div','timer'),out=node('output'),start=node('button','small-button','Start timer'),reset=node('button','small-button','Reset');start.type=reset.type='button';let remaining=seconds,deadline=0,interval=0;
 function show(){out.textContent=`${Math.floor(remaining/60)}:${String(remaining%60).padStart(2,'0')}`;}
 function stop(){clearInterval(interval);interval=0;}
 function tick(){remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));show();if(!remaining){stop();start.textContent='Restart timer';}}
 start.addEventListener('click',()=>{if(interval){tick();stop();start.textContent='Resume timer';return;}if(!remaining)remaining=seconds;deadline=Date.now()+remaining*1000;start.textContent='Pause timer';interval=setInterval(tick,200);show();});
 reset.addEventListener('click',()=>{stop();remaining=seconds;start.textContent='Start timer';show();});activeTimers.push(stop);show();row.append(out,start,reset);el.append(row);
}
function renderLights(limit){const lights=$('lights');lights.replaceChildren();for(const workout of WORKOUTS){const d=workout.day,done=progress.includes(d)&&d<=limit,b=node('button','light'+(done?' done':'')+(d===limit?' today':'')+(d===selected?' selected':''));b.type='button';b.disabled=d>limit;b.setAttribute('aria-label',`December ${d}: ${d>limit?'upcoming':done?'completed':'available'}`);b.setAttribute('aria-pressed',String(d===selected));const bulb=node('span','bulb',String(d));const colors=season(d).colors;bulb.style.setProperty('--bulb',colors[(d-1)%colors.length]);b.append(bulb);b.addEventListener('click',()=>{selected=d;render(false);});lights.append(b);} $('progress-count').textContent=`${progress.filter(d=>d<=limit).length} / 31`;}
function renderDaily(limit){clearTimers();const moves=$('moves'),complete=$('complete');moves.replaceChildren();$('feedback').textContent='';if(!limit){$('day-label').textContent='STARTS DECEMBER 1';$('day-status').textContent='Coming soon';$('daily-title').textContent='Get ready to light up!';$('daily-note').textContent='A new workout unlocks each day in December. Come back on December 1.';complete.hidden=true;return;}
 complete.hidden=false;const workout=WORKOUTS[selected-1],done=progress.includes(selected);$('day-label').textContent=`DECEMBER ${selected}`;$('day-status').textContent=done?'Light illuminated':selected===limit?'Today':'Catch-up day';$('daily-title').textContent=workout.moves.length===1?`${workout.moves[0].unit==='sec'?formatDuration(workout.moves[0].amount):workout.moves[0].amount} ${workout.title}`:workout.title;
 for(const m of workout.moves){const el=node('div','move');if(workout.moves.length>1)el.append(node('h3','',`${m.unit==='sec'?formatDuration(m.amount):m.amount} ${m.name}`));el.append(node('p','','Modify: '+m.alternative));const guide=guides?.[m.name];if(guide){const det=node('details','guide');det.append(node('summary','','How to do it'),node('p','',guide.how),node('p','',guide.cue));el.append(det);}if(m.unit==='sec'&&!done)addTimer(el,m.amount);moves.append(el);}
 $('daily-note').textContent=workout.moves.length>1?'Complete the circuit once, at your own pace.':'Break into smaller sets or modify as needed. Count both sides together for alternating movements.';complete.textContent=done?'Undo completion':'Complete workout & light up';complete.classList.toggle('undo',done);
}
function formatDuration(s){return s%60===0?`${s/60} min`:`${s} sec`;}
function render(dateChanged){const date=today(),limit=availableDay(date);if(dateChanged||!selected||selected>limit)selected=limit;if(limit===0)selected=0;lastDate=date;const theme=season(Math.max(1,limit));drawMax(theme.id);$('season-label').textContent=theme.label;renderLights(limit);renderDaily(limit);}
function checkDate(){if(today()!==lastDate)render(true);}
$('complete').addEventListener('click',()=>{const limit=availableDay(today());if(!selected||selected>limit)return;progress=storageOK?read():progress;progress=toggleProgress(progress,selected,limit);save();const done=progress.includes(selected);render(false);$('feedback').textContent=done?(progress.length===31?'All 31 lights illuminated!':'One more light shining!'):'Completion removed.';if(done){$('progress-card')?.classList.add('confetti');setTimeout(()=>$('progress-card')?.classList.remove('confetti'),800);}});
if(preview){$('preview-panel').hidden=false;$('preview-date').value=mockDate;$('preview-date').addEventListener('change',e=>{if(!e.target.value)return;mockDate=e.target.value;render(true);});}
render(true);
// Reuse existing guides when this is installed inside AMPED. The standalone preview has modifications regardless.
import('./exercise-guides.js').then(m=>{guides=m.EXERCISE_GUIDES;/* Keep active timers uninterrupted; guides appear at the next selection. */if(!activeTimers.length)renderDaily(availableDay(today()));}).catch(()=>{});
window.addEventListener('focus',checkDate);document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkDate();});setInterval(checkDate,30000);
window.addEventListener('storage',e=>{if(e.key===key||e.key===null){progress=read();render(false);}});
// Existing monthly-tabs.js listens for this message (historical name retained).
if(window.parent!==window){const report=()=>window.parent.postMessage({type:'name-wod-gratitude-height',height:Math.max(400,Math.ceil($('december').getBoundingClientRect().height))},location.origin);if('ResizeObserver'in window)new ResizeObserver(report).observe($('december'));window.addEventListener('load',report);report();}
