// One shared schedule for the group; dates and progress use Eastern Time.
export const START='2026-12-01', END='2026-12-31';
export const ZONE='America/New_York';
const move=(name,amount,unit,alternative)=>Object.freeze({name,amount,unit,alternative});
const r=(n,a,e)=>move(n,a,'reps',e), s=(n,a,e)=>move(n,a,'sec',e);
const days=[
 [r('Air Squats',25,'Squat to a chair or reduce the depth.')],
 [r('Push-Ups',20,'Use a wall or a stable elevated surface.')],
 [s('Forearm Plank',40,'Hold from your knees or use shorter sets.')],
 [r('Jumping Jacks',50,'Step side to side instead of jumping.')],
 [r('Glute Bridges',30,'Use a smaller range of motion.')],
 [r('Reverse Lunges',24,'Alternate legs; use support or shorten the step.')],
 [s('Easy Walk',300,'Walk indoors or march comfortably in place.')],
 [r('Mountain Climbers',30,'Perform standing knee drives instead.')],
 [r('Shoulder Taps',30,'Use an elevated surface or kneel; alternate sides.')],
 [r('Dead Bugs',20,'Move one limb at a time; alternate sides.')],
 [s('Wall Sit',45,'Use a higher position or shorter holds.')],
 [r('Burpees',15,'Step back and forward; omit the jump.')],
 [r('Bird Dogs',20,'Extend just an arm or just a leg; alternate sides.')],
 [s('Gentle Mobility',180,'Move shoulders, ankles and hips gently in a comfortable range.')],
 [r('Good Mornings',30,'Make a small hip hinge with soft knees.')],
 [r('Hand-Release Push-Ups',15,'Substitute wall or elevated push-ups.')],
 [r('Bicycle Crunches',30,'Alternate slow seated knee lifts if preferred.')],
 [s('Fast Feet',45,'March in place at a comfortable pace.')],
 [r('Side Lunges',24,'Use shallow side steps; alternate sides.')],
 [r('Reverse Snow Angels',20,'Use a small range or perform standing arm sweeps.')],
 [s('Easy Walk',300,'Walk indoors or march comfortably in place.')],
 [r('Plank Up-Downs',16,'Use knees or substitute an elevated plank.')],
 [r('Calf Raises',35,'Hold a chair for balance.')],
 [s('Gentle Mobility',180,'Use comfortable shoulder, ankle and hip movements.')],
 [s('Easy Walk',300,'Walk indoors or march comfortably in place.')],
 [r('Air Squats',30,'Use a chair or a smaller range of motion.')],
 [r('Push-Ups',25,'Use a wall or stable elevated surface; split into sets.')],
 [r('Dead Bugs',24,'Alternate sides; shorten the range as needed.')],
 [r('Glute Bridges',35,'Use a smaller range or break into sets.')],
 [r('Burpees',20,'Step back and forward; omit the jump.')],
 [r('Air Squats',15,'Squat to a chair.'),r('Push-Ups',10,'Use a wall or elevated surface.'),s('Forearm Plank',30,'Hold from knees.'),r('Jumping Jacks',25,'Use step jacks.')]
];
export const WORKOUTS=Object.freeze(days.map((moves,i)=>Object.freeze({day:i+1,title:i===30?'Final Charge':moves[0].name,moves:Object.freeze(moves)})));
export function eastDate(date=new Date()){
 const parts=new Intl.DateTimeFormat('en-US',{timeZone:ZONE,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);
 const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));return `${p.year}-${p.month}-${p.day}`;
}
export function availableDay(date){return date<START?0:date>END?31:Number(date.slice(-2));}
export function season(day){
 if(day<=3)return {id:'cocoa',label:'Winter warm-up',colors:['#ffc86b','#b5d8ef']};
 if(day<=12)return {id:'hanukkah',label:'Happy Hanukkah',colors:['#79baff','#f5f8ff','#ffd77d']};
 if(day<=23)return {id:'sweater',label:'Holiday season',colors:['#f7c978','#83d3ab','#ef9094']};
 if(day<=25)return {id:'christmas',label:'Merry Christmas',colors:['#f1a0a0','#9bdcb2','#f9d17b']};
 if(day<=30)return {id:'snow',label:'Winter recharge',colors:['#a5d9ff','#e0f3ff']};
 return {id:'newyear',label:'Happy New Year',colors:['#f5ce79','#ceadff','#a3daff']};
}
export function cleanProgress(raw){if(!Array.isArray(raw))return [];return [...new Set(raw.filter(n=>Number.isInteger(n)&&n>=1&&n<=31))].sort((a,b)=>a-b);}
export function toggleProgress(progress,day,limit){const p=cleanProgress(progress);if(!Number.isInteger(day)||day<1||day>limit||day>31)return p;return cleanProgress(p.includes(day)?p.filter(n=>n!==day):[...p,day]);}
