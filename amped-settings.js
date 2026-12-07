import {cleanProgress,restoreLightHistory,availableDay,eastDate} from './december-data.js';

// Only the existing, production December progress keys are included. No preview keys.
export const PROGRESS_KEYS=Object.freeze({legacy:'amped-december-2026-progress',choices:'amped-december-2026-progress-choices-v4',colors:'amped-december-2026-progress-light-colors-v12'});
export const VIBRATION_KEY='amped-vibration-enabled';
const FORMAT='amped-december-progress';
const isRecord=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const dayOK=d=>/^(?:[1-9]|[12][0-9]|3[01])$/.test(d);
function validateProgress(raw){
 if(Array.isArray(raw)){
  if(!raw.every(d=>Number.isInteger(d)&&d>=1&&d<=31))throw new Error('Invalid legacy progress.');
 }else if(!isRecord(raw)||!Object.entries(raw).every(([d,v])=>dayOK(d)&&['A','B','legacy'].includes(v)))throw new Error('Invalid workout progress.');
 return cleanProgress(raw);
}
export function readSavedProgress(storage){
 const raw=storage.getItem(PROGRESS_KEYS.choices)??storage.getItem(PROGRESS_KEYS.legacy);
 const progress=raw===null?{}:validateProgress(JSON.parse(raw));
 const rawColors=storage.getItem(PROGRESS_KEYS.colors);
 const colors=rawColors===null?null:JSON.parse(rawColors);
 if(colors!==null&&!isRecord(colors))throw new Error('Invalid saved color history.');
 return {progress,lightHistory:restoreLightHistory(progress,colors)};
}
export function createBackup(storage,date=new Date()){
 return {format:FORMAT,schemaVersion:1,exportedAt:date.toISOString(),...readSavedProgress(storage)};
}
export function validateBackup(value,limit=availableDay(eastDate())){
 if(!isRecord(value)||value.format!==FORMAT||value.schemaVersion!==1||!isRecord(value.progress)||!isRecord(value.lightHistory))throw new Error('Choose an AMPED December progress backup (JSON).');
 const progress=validateProgress(value.progress),lightHistory=restoreLightHistory(progress,value.lightHistory);
 const days=Object.keys(progress);
 if(days.some(d=>Number(d)>limit))throw new Error('This backup contains workouts that are not available yet.');
 if(Object.keys(value.lightHistory).length!==days.length||days.some(d=>{
  const a=value.lightHistory[d],b=lightHistory[d];return !isRecord(a)||a.choice!==b.choice||a.color!==b.color||a.name!==b.name;
 }))throw new Error('The backup contains invalid or missing bulb colors.');
 return {progress,lightHistory};
}
export function mergeProgress(current,incoming){
 const progress={...current.progress},lightHistory={...current.lightHistory};
 let added=0,retained=0,conflicts=0;
 for(const [day,choice] of Object.entries(incoming.progress)){
  if(Object.hasOwn(progress,day)){
   retained++;if(progress[day]!==choice||lightHistory[day]?.color!==incoming.lightHistory[day]?.color)conflicts++;
  }else{progress[day]=choice;lightHistory[day]={...incoming.lightHistory[day]};added++;}
 }
 return {progress,lightHistory,added,retained,conflicts};
}
export function restoreBackup(storage,backup,limit=availableDay(eastDate())){
 const incoming=validateBackup(backup,limit),current=readSavedProgress(storage),merged=mergeProgress(current,incoming);
 // No writes at all when the backup has nothing new to add.
 if(!merged.added)return merged;
 const previous=Object.fromEntries([PROGRESS_KEYS.colors,PROGRESS_KEYS.choices].map(k=>[k,storage.getItem(k)]));
 try{
  // Same write order and keys as the existing workout app. Never touch the legacy key.
  storage.setItem(PROGRESS_KEYS.colors,JSON.stringify(merged.lightHistory));
  storage.setItem(PROGRESS_KEYS.choices,JSON.stringify(merged.progress));
 }catch(error){
  // Best-effort rollback: localStorage has no multi-key transaction.
  let rolledBack=true;
  for(const [key,value] of Object.entries(previous))try{if(value===null)storage.removeItem(key);else storage.setItem(key,value);}catch{rolledBack=false;}
  throw new Error(rolledBack?'Restore could not be saved. Original data was retained.':'Restore could not be saved or fully rolled back. Keep your backup and do not clear site data.');
 }
 return merged;
}
function vibrationEnabled(){try{return localStorage.getItem(VIBRATION_KEY)!=='false';}catch{return true;}}
function downloadJSON(value){
 const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='amped-december-progress-'+eastDate()+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
export function installSettings({openWorkouts,openMonth}){
 const gear=document.getElementById('settingsBtn');
 const css=document.createElement('link');css.rel='stylesheet';css.href='amped-settings.css';document.head.append(css);
 const dialog=document.createElement('dialog');if(typeof dialog.showModal!=='function')throw new Error('Settings dialog is not supported in this browser.');dialog.id='amped-settings-dialog';dialog.setAttribute('aria-labelledby','amped-settings-title');
 dialog.innerHTML=`<div class="as-header"><div><p class="as-kicker">AMPED</p><h2 id="amped-settings-title">Settings</h2></div><button type="button" class="as-close" aria-label="Close settings">×</button></div>
 <section class="as-section"><h3>General</h3><label class="as-row" id="as-vibration-row" hidden><span><b>Workout vibration</b><small>Exercise completion, timers and switch-side cues</small></span><input id="as-vibration" type="checkbox"></label><div class="as-row"><span><b>Workout reminders</b><small>Not enabled in this release</small></span><span class="as-muted">Off</span></div></section>
 <section class="as-section"><h3>Progress and backup</h3><p id="as-count" class="as-note" role="status"></p><p class="as-note">Save your December workout choices and earned bulb colors to a file. Keep it somewhere safe. Restoring adds missing days and never replaces lights already earned on this device.</p><div class="as-actions"><button type="button" id="as-export">Export progress</button><button type="button" id="as-restore">Restore progress</button><input id="as-file" type="file" accept=".json,application/json" hidden></div><p id="as-message" class="as-note" role="status" aria-live="polite"></p><div id="as-confirm" hidden><p id="as-summary" class="as-note"></p><div class="as-actions"><button type="button" id="as-apply">Add missing days</button><button type="button" id="as-cancel">Cancel</button></div></div></section>
 <section class="as-section"><h3>Workouts</h3><button type="button" class="as-link" id="as-month"><span><b>Monthly challenges</b><small>Open this month's challenge and its instructions</small></span><span aria-hidden="true">›</span></button><button type="button" class="as-link" id="as-other"><span><b>Other workout settings</b><small>Default mode, names and exercise libraries</small></span><span aria-hidden="true">›</span></button></section>
 <section class="as-section"><h3>About</h3><div class="as-row"><span>Application version</span><b>v53</b></div><button class="as-link" id="as-update" type="button"><span><b>Check for updates</b><small id="as-update-status">Check for a new app version</small></span><span aria-hidden="true">›</span></button></section>
 <p class="as-footer">Progress is saved on this device. Do not clear site data unless you have a backup.</p>`;
 document.body.append(dialog);gear.setAttribute('aria-haspopup','dialog');gear.setAttribute('aria-controls',dialog.id);
 const el=id=>dialog.querySelector('#'+id),checkbox=el('as-vibration'),oldCheckbox=document.getElementById('vibrationToggle');
 const vibrationSupported=typeof navigator.vibrate==='function';
 el('as-vibration-row').hidden=!vibrationSupported;
 const oldVibrationRow=oldCheckbox?.closest('label');if(oldVibrationRow){oldVibrationRow.hidden=true;oldVibrationRow.style.display='none';}
 let pending=null;
 const syncVibration=()=>{const checked=vibrationSupported&&vibrationEnabled();checkbox.checked=checked;if(oldCheckbox)oldCheckbox.checked=checked;};
 const setVibration=checked=>{try{localStorage.setItem(VIBRATION_KEY,String(checked));}catch{el('as-message').textContent='Vibration preference could not be saved on this device.';}syncVibration();};
 checkbox.addEventListener('change',()=>setVibration(checkbox.checked));oldCheckbox?.addEventListener('change',()=>setVibration(oldCheckbox.checked));
 syncVibration();
 const refresh=()=>{try{const {progress}=readSavedProgress(localStorage);el('as-count').textContent=Object.keys(progress).length+' of 31 December lights earned on this device.';el('as-export').disabled=false;el('as-restore').disabled=false;}catch{el('as-count').textContent='Saved progress could not be read safely. No data has been changed.';el('as-export').disabled=true;el('as-restore').disabled=true;}};
 const cancelRestore=()=>{pending=null;el('as-confirm').hidden=true;el('as-file').value='';};
 const message=text=>{el('as-message').textContent=text;};
 function open(){cancelRestore();message('');syncVibration();refresh();if(!dialog.open)dialog.showModal();}
 dialog.querySelector('.as-close').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',cancelRestore);
 el('as-export').addEventListener('click',()=>{try{downloadJSON(createBackup(localStorage));message('Backup exported. Keep the JSON file somewhere safe.');}catch(error){message('Export failed: '+error.message);}});
 el('as-restore').addEventListener('click',()=>{cancelRestore();message('');el('as-file').click();});
 el('as-file').addEventListener('change',async event=>{
  const file=event.target.files?.[0];if(!file)return;
  try{
   if(file.size>256000)throw new Error('This backup is too large.');
   const data=JSON.parse(await file.text());
   if(!dialog.open)return;
   const incoming=validateBackup(data),merged=mergeProgress(readSavedProgress(localStorage),incoming);
   if(!merged.added){message('No missing days to restore. Your existing '+Object.keys(merged.progress).length+' lights are unchanged.');return;}
   pending=data;el('as-summary').textContent=`Add ${merged.added} missing day(s). Keep every existing light${merged.conflicts?' (including '+merged.conflicts+' conflicting day(s))':''}. A running monthly timer may reset.`;
   el('as-confirm').hidden=false;el('as-apply').focus();
  }catch(error){message('Restore not started: '+error.message);cancelRestore();}
 });
 el('as-cancel').addEventListener('click',()=>{cancelRestore();message('Restore canceled. No changes made.');});
 el('as-apply').addEventListener('click',()=>{
  if(!pending)return;
  try{const runner=document.getElementById('runner');if(runner&&!runner.classList.contains('hidden'))throw new Error('Finish or exit your active workout first.');
   const result=restoreBackup(localStorage,pending);message(`Restored ${result.added} missing day(s). All existing earned lights were kept.`);refresh();
  }catch(error){message('Restore failed: '+error.message);}finally{cancelRestore();}
 });
 el('as-month').addEventListener('click',()=>{dialog.close();openMonth();});
 el('as-other').addEventListener('click',()=>{dialog.close();openWorkouts();});
 el('as-update').addEventListener('click',async()=>{
  const button=el('as-update'),status=el('as-update-status');button.disabled=true;status.textContent='Checking…';
  try{if(!navigator.onLine)throw new Error('You are offline.');if(!('serviceWorker'in navigator))throw new Error('Updates are not supported in this browser.');
   const registration=await navigator.serviceWorker.getRegistration();if(!registration)throw new Error('App update service is not ready. Reopen the app.');
   await registration.update();status.textContent=registration.installing||registration.waiting?'Update found. The app will refresh when ready.':'Update check complete. No pending update found.';
  }catch(error){status.textContent=error.message;}finally{button.disabled=false;}
 });
 window.addEventListener('storage',event=>{if(event.key===VIBRATION_KEY||event.key===null)syncVibration();if(dialog.open&&(Object.values(PROGRESS_KEYS).includes(event.key)||event.key===null))refresh();});
 return open;
}
