// Fictional closed pressure lattice: conserved integer gas-equivalent units, not calibrated fluid dynamics.
export const PRESSURE=Object.freeze({count:18,total:360,steps:24,interval:.24,version:1});
export const CHAMBERS=Object.freeze(Array.from({length:18},(_,i)=>Object.freeze({x:82+(i%3)*20,y:8+Math.floor(i/9)*14,z:-146+Math.floor(i%9/3)*20,name:(i<9?'Low ':'High ')+(i%9+1)})));
const pairs=[];for(let i=0;i<18;i++){if(i%3<2)pairs.push([i,i+1]);if(i%9<6)pairs.push([i,i+3]);if(i<9)pairs.push([i,i+9]);}
export const AIR_LINKS=Object.freeze(pairs.map(Object.freeze));
const LOOP=[0,1,2,5,8,7,6,3],MODES=['Pulse','Alternating','Circulation'];
const sum=a=>a.reduce((x,y)=>x+y,0),int=(v,a,b,d)=>Number.isInteger(v)&&v>=a&&v<=b?v:d;
const bounded=a=>Array.isArray(a)&&a.length===18&&a.every(v=>Number.isInteger(v)&&v>=0&&v<=PRESSURE.total)&&sum(a)===PRESSURE.total;
export function initialPressure(){return {version:1,source:0,mode:0,drive:2,isolate:false,mass:Array(18).fill(20),previous:Array(18).fill(20),runs:0,last:null};}
export function sanitizePressure(raw){
 const s=initialPressure();if(!raw||raw.version!==1)return s;const valid=bounded(raw.mass);
 const last=raw.last&&typeof raw.last==='object'?{source:int(raw.last.source,0,17,0),mode:int(raw.last.mode,0,2,0),drive:int(raw.last.drive,1,3,2),isolate:raw.last.isolate===true,peak:int(raw.last.peak,0,360,0),spread:int(raw.last.spread,0,360,0),circulated:int(raw.last.circulated,0,100000,0)}:null;
 return {...s,source:int(raw.source,0,17,0),mode:int(raw.mode,0,2,0),drive:int(raw.drive,1,3,2),isolate:raw.isolate===true,...(valid?{mass:[...raw.mass],previous:bounded(raw.previous)?[...raw.previous]:s.previous,runs:int(raw.runs,0,100000,0),last}: {})};
}
export function pressureTotals(mass){return {total:sum(mass),min:Math.min(...mass),max:Math.max(...mass),spread:Math.max(...mass)-Math.min(...mass)};}
export const pressureMode=i=>MODES[i];
export function pressureRest(s){return {mass:[...s.mass],flux:AIR_LINKS.map(()=>0),phase:'Rest',peak:s.last?.peak||0,spread:s.last?.spread||0,circulated:s.last?.circulated||0};}
export function simulatePressure(raw){
 const s=sanitizePressure(raw);let mass=[...s.mass],peak=0,spread=0,circulated=0;const frames=[];
 for(let t=0;t<PRESSURE.steps;t++){
  const active=t<16,flux=AIR_LINKS.map(()=>0),input=[...mass],available=[...mass],delta=mass.map(()=>0);
  const transfer=(a,b,q)=>{q=Math.min(q,available[a]);if(q<=0)return;available[a]-=q;delta[a]-=q;delta[b]+=q;const k=AIR_LINKS.findIndex(l=>l[0]===a&&l[1]===b||l[0]===b&&l[1]===a);if(k>=0)flux[k]+=AIR_LINKS[k][0]===a?q:-q;};
  // Driver transfers gas between two same-layer chambers; this is not external injection.
  if(active&&s.mode<2){const opposite=Math.floor(s.source/9)*9+(s.source%9===4?0:8-s.source%9),reverse=s.mode===1&&Math.floor(t/4)%2===1;transfer(reverse?s.source:opposite,reverse?opposite:s.source,s.drive*3);}
  for(let k=0;k<AIR_LINKS.length;k++){
   const [a,b]=AIR_LINKS[k];if(s.isolate&&b-a===9)continue;const diff=input[a]-input[b],q=Math.min(3,Math.floor(Math.abs(diff)/4));if(q)transfer(diff>0?a:b,diff>0?b:a,q);
  }
  if(active&&s.mode===2){
   const offset=Math.floor(s.source/9)*9,reverse=s.source%9>=5,cycle=reverse?[...LOOP].reverse():LOOP;
   for(let j=0;j<cycle.length;j++){const a=offset+cycle[j],b=offset+cycle[(j+1)%cycle.length],q=Math.min(s.drive,available[a]);transfer(a,b,q);circulated+=q;}
  }
  mass=mass.map((v,i)=>v+delta[i]);peak=Math.max(peak,...flux.map(Math.abs));spread=Math.max(spread,pressureTotals(mass).spread);
  frames.push({mass:[...mass],flux,phase:active?MODES[s.mode]+' active':'Equalization / settling',peak,spread,circulated});
 }
 const next=sanitizePressure({...s,mass,previous:s.mass,runs:Math.min(s.runs+1,100000),last:{source:s.source,mode:s.mode,drive:s.drive,isolate:s.isolate,peak,spread,circulated}});
 return {next,frames};
}
