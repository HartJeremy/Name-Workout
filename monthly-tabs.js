/* AMPED monthly challenges and archive. Existing workouts are preserved. */
(function(){
  'use strict';
  const ZONE='America/New_York';
  const CHALLENGES=window.AMPED_MONTHLY_CHALLENGES||{};
  function monthKey(date=new Date()){
    const parts=new Intl.DateTimeFormat('en-US',{timeZone:ZONE,year:'numeric',month:'2-digit'}).formatToParts(date);
    const data=Object.fromEntries(parts.map(part=>[part.type,part.value]));
    return `${data.year}-${data.month}`;
  }
  function monthName(key){
    const [year,month]=key.split('-').map(Number);
    return new Intl.DateTimeFormat('en-US',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(year,month-1,1)));
  }
  function valid(config){return config&&typeof config.page==='string'&&/^[a-z0-9_-]+\.html$/i.test(config.page);}
  function pastMonths(key){return Object.keys(CHALLENGES).filter(k=>/^\d{4}-(0[1-9]|1[0-2])$/.test(k)&&k<key&&valid(CHALLENGES[k])).sort().reverse();}
  function node(tag,cls,txt){const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el;}
  function init(){
    const app=document.querySelector('main.app-shell');
    const topbar=app&&app.querySelector(':scope > header.topbar');
    if(!app||!topbar||document.getElementById('monthly-tablist'))return;
    let featuredMonth='',archiveMonth='',featuredFrame=null,archiveFrame=null;
    const workoutPanel=node('div','monthly-panel');workoutPanel.id='monthly-workouts-panel';
    while(topbar.nextSibling)workoutPanel.appendChild(topbar.nextSibling);
    const monthPanel=node('section','monthly-panel monthly-featured');monthPanel.id='monthly-featured-panel';
    const archivePanel=node('section','monthly-panel monthly-featured monthly-archive');archivePanel.id='monthly-archive-panel';
    const nav=node('nav','monthly-tabs monthly-tabs-three');nav.id='monthly-tablist';nav.setAttribute('role','tablist');nav.setAttribute('aria-label','AMPED workout categories');
    const tabs=[['month','featured','This Month',monthPanel],['workouts','workouts','Other Workouts',workoutPanel],['archive','archive','Archive',archivePanel]].map(([choice,id,label,panel])=>{
      const button=node('button','monthly-tab',label);button.id=`monthly-${id}-tab`;button.type='button';button.setAttribute('role','tab');button.setAttribute('aria-controls',panel.id);panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',button.id);nav.append(button);return {choice,button,panel};
    });
    app.append(nav,monthPanel,workoutPanel,archivePanel);
    function choiceFromHash(){return ['#workouts','#name-workout'].includes(location.hash)?'workouts':location.hash==='#archive'?'archive':'month';}
    function show(choice,updateHash=false){
      tabs.forEach(({choice:key,button,panel})=>{const on=choice===key;panel.hidden=!on;button.classList.toggle('is-active',on);button.setAttribute('aria-selected',String(on));button.tabIndex=on?0:-1;});
      if(updateHash){const next='#'+choice;if(location.hash!==next)history.replaceState(null,'',next);}
    }
    function makeFrame(config,id){const frame=node('iframe','monthly-challenge-frame');frame.id=id;frame.title=config.title+' - '+config.workout;frame.src=config.page;frame.loading='eager';return frame;}
    function showArchive(){
      archiveMonth='';archiveFrame=null;const list=node('div','monthly-archive-list');
      list.append(node('h2','','Workout Archive'),node('p','monthly-archive-intro','Revisit previous monthly challenges.'));
      const keys=pastMonths(monthKey());
      if(!keys.length)list.append(node('p','monthly-archive-intro','Completed months will appear here automatically.'));
      for(const key of keys){const config=CHALLENGES[key],button=node('button','monthly-archive-item');button.type='button';button.append(node('span','monthly-archive-date',monthName(key)),node('strong','',config.title),node('span','',config.workout));button.addEventListener('click',()=>openArchive(key));list.append(button);}
      archivePanel.replaceChildren(list);
    }
    function openArchive(key){
      if(!pastMonths(monthKey()).includes(key)){showArchive();return;}
      archiveMonth=key;const bar=node('div','monthly-archive-bar'),back=node('button','monthly-archive-back','Back to archive');back.type='button';back.addEventListener('click',()=>{showArchive();archivePanel.querySelector('button')?.focus();});bar.append(back,node('span','',monthName(key)));archiveFrame=makeFrame(CHALLENGES[key],'monthly-archive-frame');archivePanel.replaceChildren(bar,archiveFrame);back.focus();
    }
    function renderMonth(){
      const key=monthKey();if(featuredMonth===key)return;
      featuredMonth=key;const config=CHALLENGES[key];
      if(valid(config)){featuredFrame=makeFrame(config,'monthly-frame');monthPanel.replaceChildren(featuredFrame);}
      else{featuredFrame=null;const empty=node('div','monthly-empty');empty.append(node('span','monthly-kicker',monthName(key).toUpperCase()),node('h2','','Next challenge coming soon'),node('p','','The featured workout for this month has not been announced. You can still choose any of the regular AMPED workouts.'));const b=node('button','monthly-open-workouts','Choose a workout');b.type='button';b.addEventListener('click',()=>show('workouts',true));empty.append(b);monthPanel.replaceChildren(empty);}
      // Refresh the archive at rollover without interrupting an open past challenge.
      if(!archiveMonth||!pastMonths(key).includes(archiveMonth))showArchive();
    }
    tabs.forEach(({choice,button},i)=>{button.addEventListener('click',()=>{renderMonth();show(choice,true);});button.addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const index=event.key==='Home'?0:event.key==='End'?tabs.length-1:(i+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;tabs[index].button.focus();tabs[index].button.click();});});
    window.addEventListener('hashchange',()=>{renderMonth();show(choiceFromHash());});
    const settings=document.getElementById('settingsBtn');
    if(settings){
      const openWorkouts=()=>{show('workouts',true);const panel=document.getElementById('settingsPanel');if(panel){panel.open=true;panel.scrollIntoView({behavior:'smooth'});}};
      const openMonth=()=>{renderMonth();show('month',true);document.getElementById('monthly-featured-tab')?.focus();};
      const settingsReady=import('./amped-settings.js').then(module=>module.installSettings({openWorkouts,openMonth})).catch(error=>{console.warn('AMPED settings could not load.',error);return openWorkouts;});
      settings.addEventListener('click',event=>{event.preventDefault();event.stopImmediatePropagation();settingsReady.then(open=>open());},true);
    }
    window.addEventListener('message',event=>{const frame=[featuredFrame,archiveFrame].find(f=>f&&event.source===f.contentWindow);if(!frame)return;if(event.origin!==location.origin&&!(event.origin==='null'&&location.origin==='null'))return;if(!event.data||event.data.type!=='name-wod-gratitude-height')return;const height=Number(event.data.height);if(Number.isFinite(height)&&height>=400&&height<=10000)frame.style.height=`${Math.ceil(height)}px`;});
    renderMonth();show(choiceFromHash());window.addEventListener('focus',renderMonth);document.addEventListener('visibilitychange',()=>{if(!document.hidden)renderMonth();});setInterval(renderMonth,60000);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
