import {drawDecemberTree} from './december-finale.js';
import {WORKOUTS,START,END,eastDate,availableDay,season,GUIDES,cleanProgress,setCompletion,lightColor,restoreLightHistory,updateLightHistory,earnedLight,bulbInk} from './december-data.js';
const $=id=>document.getElementById(id);
const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
const params=new URLSearchParams(location.search);
const preview=local&&params.has('preview');
const oldKey='amped-december-2026-progress'+(preview?'-preview':'');
const key=oldKey+'-choices-v4';
const colorKey=oldKey+'-light-colors-v12';
const helpKey=oldKey+'-help-seen-v6';
let helpSeen=false;
try{helpSeen=localStorage.getItem(helpKey)==='1';}catch(e){}
let mockDate=preview&&/^2026-12-(0[1-9]|[12][0-9]|3[01])$/.test(params.get('preview'))?params.get('preview'):START;
let selected=0,lastDate='',progress={},lightHistory={},storageOK=true,activeTimers=[],choice=null,editing=false;
function read(){try{
 const stored=cleanProgress(JSON.parse(localStorage.getItem(key)??localStorage.getItem(oldKey)??'{}'));
 let colors=null;try{colors=JSON.parse(localStorage.getItem(colorKey)??'null');}catch(e){if(!(e instanceof SyntaxError))throw e;}
 lightHistory=restoreLightHistory(stored,colors);return stored;
 }catch(e){if(e instanceof SyntaxError){lightHistory={};return {};}storageOK=false;return progress;}}
function save(){try{localStorage.setItem(colorKey,JSON.stringify(lightHistory));localStorage.setItem(key,JSON.stringify(progress));}catch(e){storageOK=false;} $('storage-warning').hidden=storageOK;}
progress=read();$('storage-warning').hidden=storageOK;
function today(){return preview?mockDate:eastDate();}
function canShareLights(date,completed){return date===END?Boolean(completed[31]):date>END&&Object.keys(completed).length>0;}
function updateHelp(){ $('help-bubble').hidden=helpSeen||today()<START||today()>END||!$('help-panel').hidden; }
function openHelp(){helpSeen=true;try{localStorage.setItem(helpKey,'1');}catch(e){} $('help-panel').hidden=false;$('challenge-help').setAttribute('aria-expanded','true');updateHelp();$('close-help').focus();}
function closeHelp(){ $('help-panel').hidden=true;$('challenge-help').setAttribute('aria-expanded','false');updateHelp();$('challenge-help').focus(); }
$('challenge-help').addEventListener('click',()=> $('help-panel').hidden?openHelp():closeHelp());
$('help-bubble').addEventListener('click',openHelp);$('close-help').addEventListener('click',closeHelp);

function node(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;}
// Date-specific artwork is bundled locally for offline access.
const carolAppearances=Object.freeze({
 10:{id:'carol-scrooge',label:'Scrooge'},
 11:{id:'carol-past',label:'Ghost of Christmas Past'},
 12:{id:'carol-present',label:'Ghost of Christmas Present'},
 13:{id:'carol-future',label:'Ghost of Christmas Yet to Come'}
});
function heroAppearance(day){
 if(carolAppearances[day])return {...carolAppearances[day],scene:'carol'};
 if(day>=4&&day<=9)return {id:'hanukkah',label:'Festival of Lights',scene:'hanukkah'};
 const theme=season(day);return {id:theme.id,label:theme.label,scene:'winter'};
}
const mascotLooks=Object.freeze({
 'carol-scrooge':'Max as Ebenezer Scrooge, holding a candle',
 'carol-past':'Max as the Ghost of Christmas Past, holding an hourglass',
 'carol-present':'Max as the Ghost of Christmas Present in green robes and holly',
 'carol-future':'Max as the Ghost of Christmas Yet to Come in a dark hood',
 cocoa:'Max wearing earmuffs and mittens, holding a mug of hot cocoa',
 hanukkah:'Max wearing a blue and white Hanukkah sweater and holding a dreidel',
 sweater:'Max wearing a festive red and green sweater',
 christmas:'Max wearing a Santa hat and red jacket, holding a wrapped present',
 snow:'Max wearing a winter jacket, beanie and snow goggles',
 newyear:'Max celebrating with a 2027 party hat and gold and purple confetti'
});
function drawMax(id){
 const mascot=$('mascot');
 if(mascot.dataset.season===id)return;
 const img=node('img','max-art');
 img.alt=mascotLooks[id]||'Max';img.width=512;img.height=512;
 img.src=`assets/max-${id}.webp`;
 mascot.replaceChildren(img);mascot.dataset.season=id;
}
function workoutVibrate(pattern){try{if(typeof navigator.vibrate==='function'&&localStorage.getItem('amped-vibration-enabled')!=='false')navigator.vibrate(pattern);}catch{}}
function clearTimers(){for(const t of activeTimers)t();activeTimers=[];}
function addTimer(el,seconds,perSide=false){const sideDuration=seconds;if(perSide)seconds*=2;const row=node('div','timer'),out=node('output'),start=node('button','small-button','Start timer'),reset=node('button','small-button','Reset');start.type=reset.type='button';let remaining=seconds,deadline=0,interval=0;
 function show(){out.textContent=`${Math.floor(remaining/60)}:${String(remaining%60).padStart(2,'0')}`+(perSide?(remaining>sideDuration?' · Side 1':remaining>0?' · Side 2 (switch!)':' · Done'):'');}
 function stop(){clearInterval(interval);interval=0;}
 function tick(){const previous=remaining;remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));show();if(!remaining){stop();start.textContent='Restart timer';workoutVibrate([120,80,120]);}else if(perSide&&previous>sideDuration&&remaining<=sideDuration){workoutVibrate([100,60,100]);}}
 start.addEventListener('click',()=>{if(interval){tick();if(interval){stop();start.textContent='Resume timer';}return;}if(!remaining)remaining=seconds;deadline=Date.now()+remaining*1000;start.textContent='Pause timer';interval=setInterval(tick,200);show();});
 reset.addEventListener('click',()=>{stop();remaining=seconds;start.textContent='Start timer';show();});activeTimers.push(stop);show();row.append(out,start,reset);el.append(row);
}
// The finale is a read-only projection of the existing saved light history.
let finaleArt=null,finaleStatus='idle',finaleColors=[];
function renderFinale(limit,ready){
 const canvas=$('finale-tree'),status=$('finale-status'),share=$('share');
 if(!ready){canvas.hidden=true;share.disabled=true;return;}
 finaleColors=Array.from({length:31},(_,i)=>i+1<=limit?earnedLight(i+1,progress[i+1],lightHistory)?.color||null:null);
 if(finaleStatus==='idle'){
  finaleStatus='loading';finaleArt=new Image();
  finaleArt.onload=()=>{finaleStatus='ready';renderFinale(availableDay(today()),canShareLights(today(),progress));};
  finaleArt.onerror=()=>{finaleStatus='failed';renderFinale(availableDay(today()),canShareLights(today(),progress));};
  finaleArt.src='assets/december-finale.webp';
 }
 if(finaleStatus==='ready'&&drawDecemberTree(canvas,finaleArt,finaleColors)){
  canvas.hidden=false;status.textContent='';share.disabled=false;
 }else{
  canvas.hidden=true;share.disabled=finaleStatus==='loading';
  status.textContent=finaleStatus==='loading'?'Preparing your December tree…':'Tree artwork unavailable. You can still share your original light display.';
 }
}
function renderLights(limit){
 const lights=$('lights');lights.replaceChildren();let count=0;
 for(const workout of WORKOUTS){const d=workout.day,done=Boolean(progress[d])&&d<=limit,b=node('button','light'+(done?' done':'')+(d===limit&&today()<=END?' today':'')+(d===selected?' selected':''));b.type='button';b.disabled=d>limit;const earned=earnedLight(d,progress[d],lightHistory),name=earned?.name||'';b.setAttribute('aria-label',`December ${d}: ${d>limit?'upcoming':done?'completed, '+name:'available'}`);b.setAttribute('aria-pressed',String(d===selected));const bulb=node('span','bulb',String(d));if(done){count++;bulb.style.setProperty('--bulb',earned.color);bulb.style.setProperty('--bulb-ink',bulbInk(earned.color));}else bulb.style.setProperty('--bulb','#53677d');b.append(bulb);b.addEventListener('click',()=>{selected=d;choice=null;editing=false;render(false);$('daily').scrollIntoView({block:'start',behavior:'instant'});});lights.append(b);}
 $('progress-count').textContent=`${count} / 31`;const shareReady=canShareLights(today(),progress);$('recap').hidden=!shareReady;renderFinale(limit,shareReady);
}
function renderDaily(limit){
 clearTimers();const moves=$('moves'),complete=$('complete'),undo=$('undo-completion'),cancel=$('cancel-change');undo.hidden=true;cancel.hidden=true;moves.replaceChildren();$('feedback').textContent='';if(!limit){$('day-label').textContent='STARTS DECEMBER 1';$('day-status').textContent='Coming soon';$('daily-title').textContent='Get ready to light up!';$('daily-note').textContent='A new workout unlocks each day in December. Come back on December 1.';complete.hidden=true;return;}
 complete.hidden=false;const workout=WORKOUTS[selected-1],done=Boolean(progress[selected]),theme=season(selected);if(done&&!editing)choice=progress[selected];
 $('day-label').textContent=new Intl.DateTimeFormat('en-US',{weekday:'long',month:'long',day:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(2026,11,selected))).toUpperCase();$('day-status').textContent=done?'Light illuminated':selected===limit&&today()<=END?'Today':'Catch-up day';$('daily-title').textContent='Choose your exercise';
 const grid=node('div','choice-grid');
 for(const [i,m] of workout.moves.entries()){
  const id=i===0?'A':'B',chosen=choice===id,card=node('div','choice-card'+(chosen?' chosen':''));const earned=done&&progress[selected]===id?earnedLight(selected,id,lightHistory):null;const colorValue=earned?.color||lightColor(selected,id),colorName=earned?.name||theme.names[i];card.style.setProperty('--choice',colorValue);card.style.setProperty('--choice-ink',bulbInk(colorValue));
  const top=node('div','choice-top'),label=node('span','choice-label',m.focus),info=node('button','info-button','i');info.type='button';info.setAttribute('aria-label',`About ${m.name}`);info.setAttribute('aria-expanded','false');top.append(label,info);
  const amount=node('strong','choice-amount',m.unit==='sec'?formatDuration(m.amount):String(m.amount)),title=node('h3','choice-name',m.name),unit=node('span','choice-unit',m.unit==='sec'?(m.perSide?'PER SIDE':'HOLD / MOVE'):(m.alternating?'TOTAL REPS':'REPS'));
  const color=node('div','choice-color'),swatch=node('span','choice-swatch');swatch.style.setProperty('--preview-color',colorValue);swatch.setAttribute('aria-hidden','true');color.append(swatch,node('span','choice-color-name',colorName+' light'));
  const choose=node('button','choose-button',chosen?(done&&!editing?'Completed':'Selected'):(done&&!editing?'Not selected':'Choose'));choose.type='button';choose.disabled=done&&!editing;choose.setAttribute('aria-pressed',String(chosen));choose.addEventListener('click',()=>{choice=id;renderDaily(limit);document.querySelector('.choice-card.chosen .choose-button')?.focus();});
  const guide=GUIDES[m.name],details=node('div','guide choice-guide');details.id=`guide-${id}`;details.hidden=true;info.setAttribute('aria-controls',details.id);details.append(node('strong','','How to do it'),node('p','',guide.how),node('strong','','Form tip'),node('p','',guide.cue),node('strong','','Modification (optional)'),node('p','',guide.modification));if(m.alternating)details.append(node('p','','Count both sides together.'));if(m.perSide)details.append(node('p','',`${m.amount} seconds on each side.`));info.addEventListener('click',()=>{details.hidden=!details.hidden;info.setAttribute('aria-expanded',String(!details.hidden));});
  card.append(top,amount,title,unit,color,choose,details);grid.append(card);
 }
 moves.append(grid);if(!done&&['A','B'].includes(choice)){const m=workout.moves[choice==='A'?0:1];if(m.unit==='sec')addTimer(moves,m.amount,m.perSide);}
 $('daily-note').textContent=editing?'Choose the exercise you actually completed, then confirm. Your light stays unchanged until you confirm.':done?(choice==='legacy'?'Completed in an earlier version. Your original choice was not recorded.':'Your workout is saved.'): 'Choose the movement that works for you today. Both count equally. Modify or skip movements that cause pain.';
 complete.textContent=editing?'Confirm change':done?'Change exercise':'Complete workout & light up';complete.classList.toggle('undo',false);complete.disabled=editing?(!['A','B'].includes(choice)||choice===progress[selected]):!done&&!['A','B'].includes(choice);undo.hidden=!done||editing;cancel.hidden=!editing;
}
function formatDuration(s){return s%60===0?`${s/60} min`:`${s} sec`;}
function render(dateChanged){const date=today(),limit=availableDay(date);if(dateChanged||!selected||selected>limit){selected=limit;choice=null;editing=false;}if(limit===0)selected=0;lastDate=date;const day=Math.max(1,limit),theme=season(day),appearance=heroAppearance(day),hero=document.querySelector('.hero-main');drawMax(appearance.id);hero.dataset.scene=appearance.scene;hero.style.setProperty('--season-halo',theme.colors[0]+'26');$('season-label').textContent=appearance.label;renderLights(limit);renderDaily(limit);updateHelp();}
function checkDate(){if(today()!==lastDate)render(true);}
function refreshAfter(message,celebrate=false){choice=null;editing=false;render(false);$('feedback').textContent=message;if(celebrate){$('progress-card').classList.add('confetti');setTimeout(()=>$('progress-card').classList.remove('confetti'),800);}}
$('complete').addEventListener('click',()=>{
 const limit=availableDay(today());if(!selected||selected>limit)return;
 progress=storageOK?read():progress;const already=Boolean(progress[selected]);
 if(already&&!editing){editing=true;choice=progress[selected];renderDaily(limit);document.querySelector('.choice-card:not(.chosen) .choose-button')?.focus();return;}
 if(editing&&!already){refreshAfter('Completion changed in another window. Please select your exercise again.');return;}
 if(!['A','B'].includes(choice)||choice===progress[selected])return;
 progress=setCompletion(progress,selected,limit,choice);lightHistory=updateLightHistory(lightHistory,progress,selected);save();
 const finishedFinalDay=!already&&selected===31&&canShareLights(today(),progress);
 refreshAfter(already?'Exercise choice updated.':Object.keys(progress).length===31?'All 31 lights illuminated!':finishedFinalDay?'Final workout complete! Your lights are ready to share.':'One more light shining!',!already);
 if(finishedFinalDay)$('recap').scrollIntoView({block:'nearest',behavior:'instant'});
 if(!already)workoutVibrate(finishedFinalDay?[100,70,100,70,180]:40);
});
$('cancel-change').addEventListener('click',()=>{editing=false;choice=null;renderDaily(availableDay(today()));$('complete').focus();});
$('undo-completion').addEventListener('click',()=>{const limit=availableDay(today());if(!selected||selected>limit)return;progress=storageOK?read():progress;progress=setCompletion(progress,selected,limit,null);lightHistory=updateLightHistory(lightHistory,progress,selected);save();refreshAfter('Completion removed.');});
// Draw a shareable image locally, without uploading any participant data.
$('share').addEventListener('click',()=>{
 if(!canShareLights(today(),progress))return;
 const tree=$('finale-tree');if(!tree.hidden){exportLights(tree,'amped-december-tree.png');return;}
 const limit=availableDay(today()),canvas=document.createElement('canvas');canvas.width=900;canvas.height=870;const c=canvas.getContext('2d');if(!c)return;const bg=c.createLinearGradient(0,0,0,870);bg.addColorStop(0,'#203b58');bg.addColorStop(1,'#101e31');c.fillStyle=bg;c.fillRect(0,0,900,870);c.textAlign='center';c.fillStyle='#ffe3ac';c.font='bold 52px system-ui';c.fillText('Light Up December',450,100);c.fillStyle='#c5d6e8';c.font='26px system-ui';c.fillText('AMPED • December 2026',450,145);let count=0;
 for(let row=0;row<5;row++){const n=Math.min(7,31-row*7),y=220+row*108;c.strokeStyle='#657b78';c.lineWidth=4;c.beginPath();c.moveTo(85,y);c.quadraticCurveTo(450,y+30,815,y);c.stroke();for(let col=0;col<n;col++){const d=row*7+col+1,x=100+col*116+(7-n)*58,yy=y+30;const color=d<=limit?earnedLight(d,progress[d],lightHistory)?.color:null;if(color)count++;c.fillStyle='#718378';c.fillRect(x-10,yy-29,20,14);c.fillStyle=color||'#35485e';c.shadowColor=color||'transparent';c.shadowBlur=color?26:0;c.beginPath();c.ellipse(x,yy,23,28,0,0,Math.PI*2);c.fill();c.shadowBlur=0;c.fillStyle=color?bulbInk(color):'#bdc9d6';c.font='bold 18px system-ui';c.fillText(String(d),x,yy+7);}}
 c.font='bold 38px system-ui';c.fillStyle='#ffe3ac';c.fillText(`${count} of 31 lights illuminated`,450,790);c.font='23px system-ui';c.fillStyle='#c5d6e8';c.fillText('Two choices. Equal credit. Your own pattern.',450,835);
 exportLights(canvas,'amped-december-lights.png');
});
function exportLights(canvas,filename){
 canvas.toBlob(async blob=>{if(!blob){$('finale-status').textContent='Could not create the image. Please try again.';return;}const file=new File([blob],filename,{type:'image/png'});if(navigator.canShare?.({files:[file]})&&navigator.share){try{await navigator.share({files:[file],title:'My December Lights'});return;}catch(e){if(e.name==='AbortError')return;}}const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);},'image/png');
}

if(preview){$('preview-panel').hidden=false;$('preview-date').value=mockDate;$('preview-date').addEventListener('change',e=>{if(!e.target.value)return;mockDate=e.target.value;render(true);});}
render(true);
window.addEventListener('focus',checkDate);document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkDate();});setInterval(checkDate,30000);
window.addEventListener('storage',e=>{if(e.key===key||e.key===oldKey||e.key===colorKey||e.key===null){progress=read();choice=null;editing=false;render(false);}});
// Existing monthly-tabs.js listens for this message (historical name retained).
if(window.parent!==window){const report=()=>window.parent.postMessage({type:'name-wod-gratitude-height',height:Math.max(400,Math.ceil($('december').getBoundingClientRect().height))},location.origin);if('ResizeObserver'in window)new ResizeObserver(report).observe($('december'));window.addEventListener('load',report);report();}
