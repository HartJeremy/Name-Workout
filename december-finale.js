// Visual-only renderer from the approved illustrated preview. No storage access.
const W=1086,H=1658,Y=210;
const rows=[{y:315,x:[575]},{y:420,x:[485,660]},{y:530,x:[410,570,740]},{y:640,x:[330,490,650,795]},{y:755,x:[280,425,570,715,865]},{y:865,x:[300,440,585,730,900]},{y:970,x:[350,485,620,755,935]},{y:1070,x:[350,465,580,695,810,935]}];
let day=0;const lights=rows.flatMap((row,r)=>row.x.map((x,i)=>({day:++day,x,y:row.y+Y+Math.sin(i/Math.max(1,row.x.length-1)*Math.PI)*20,row:r})));if(lights.length!==31)throw Error('Expected 31 bulbs');

export function drawDecemberTree(canvas,art,colors){
 if(!art.complete||!art.naturalWidth||!Array.isArray(colors)||colors.length!==31)return false;
 if(canvas.width!==W)canvas.width=W;if(canvas.height!==H)canvas.height=H;
 const c=canvas.getContext('2d');if(!c)return false;
function mix(hex,to,t){const a=hex.slice(1).match(/../g).map(x=>parseInt(x,16));return 'rgb('+a.map((v,i)=>Math.round(v+(to[i]-v)*t)).join(',')+')'}
function rgba(hex,a){const v=hex.slice(1).match(/../g).map(x=>parseInt(x,16));return `rgba(${v.join(',')},${a})`;}
function ellipse(x,y,rx,ry,fill){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();}
function wire(row,r){const xs=row.x;const x0=xs[0]-20,x1=xs.at(-1)+20,y=row.y+Y-32;c.save();c.lineCap='round';c.beginPath();c.moveTo(x0,y);c.quadraticCurveTo((x0+x1)/2,y+40,x1,y);c.strokeStyle='#32251b';c.lineWidth=7;c.stroke();c.shadowColor='#ffbb48';c.shadowBlur=9;c.strokeStyle='#d79a43';c.lineWidth=3;c.stroke();c.shadowBlur=0;c.strokeStyle='#ffdc91';c.lineWidth=1.1;c.stroke();c.restore();}
function bulb(l,color){const {x,y}=l;const r=28;c.save();if(color){let g=c.createRadialGradient(x,y,5,x,y,74);g.addColorStop(0,rgba(color,.55));g.addColorStop(.35,rgba(color,.25));g.addColorStop(1,rgba(color,0));ellipse(x,y,74,74,g);}
// Metal socket and hanging stem.
c.fillStyle='#54452c';c.fillRect(x-3,y-41,6,12);let m=c.createLinearGradient(x-11,0,x+11,0);m.addColorStop(0,'#594f4a');m.addColorStop(.35,'#f3e8c9');m.addColorStop(.65,'#a89d88');m.addColorStop(1,'#443c3b');c.fillStyle=m;c.fillRect(x-11,y-34,22,15);for(let i=0;i<3;i++){c.fillStyle='#655b50';c.fillRect(x-10,y-32+i*5,20,1.5);}
const g=c.createRadialGradient(x-8,y-10,1,x,y,r);if(color){g.addColorStop(0,mix(color,[255,255,255],.9));g.addColorStop(.26,mix(color,[255,255,255],.43));g.addColorStop(.60,color);g.addColorStop(.90,mix(color,[0,0,0],.2));g.addColorStop(1,mix(color,[255,255,255],.65));c.shadowColor=color;c.shadowBlur=19;}else{g.addColorStop(0,'#607386');g.addColorStop(.35,'#35424b');g.addColorStop(.9,'#1b2830');g.addColorStop(1,'#8393a2');}ellipse(x,y,r,r*1.03,g);c.shadowBlur=0;c.strokeStyle=color?rgba(color,.9):'#85949d';c.lineWidth=1.4;c.stroke();
ellipse(x-10,y-13,5,9,color?'rgba(255,255,255,.80)':'rgba(255,255,255,.20)');if(color){c.fillStyle='rgba(255,255,255,.83)';c.beginPath();c.moveTo(x,y-10);c.quadraticCurveTo(x+2,y-2,x+10,y);c.quadraticCurveTo(x+2,y+2,x,y+10);c.quadraticCurveTo(x-2,y+2,x-10,y);c.quadraticCurveTo(x-2,y-2,x,y-10);c.fill();}c.restore();}
const count=colors.filter(Boolean).length;c.fillStyle='#071b38';c.fillRect(0,0,W,H);c.drawImage(art,0,Y,W,1448);let fade=c.createLinearGradient(0,Y-5,0,Y+115);fade.addColorStop(0,'#071b38');fade.addColorStop(1,'#071b3800');c.fillStyle=fade;c.fillRect(0,Y-5,W,120);rows.forEach(wire);lights.forEach(l=>bulb(l,colors[l.day-1]||null));c.textAlign='center';c.fillStyle='#dbeaff';c.font='700 24px system-ui';c.fillText('A M P E D   /   D E C E M B E R   2 0 2 6',W/2,38);c.fillStyle='#ffe3a4';c.font='900 61px system-ui';c.fillText('You Lit Up December!',W/2,111);c.strokeStyle='#e9b94f';c.lineWidth=2.5;c.beginPath();c.roundRect(280,133,526,59,29);c.stroke();c.fillStyle='#f4f7ff';c.font='italic 750 34px system-ui';c.fillText(`${count} lights completed`,W/2,174);canvas.setAttribute('aria-label',`December tree, ${count} of 31 lights completed`);return true;

}
