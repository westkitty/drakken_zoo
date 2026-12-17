// Abstract damped oscillator exhibit. Values are model units, not site/material frequencies,
// engineering tolerances, real-world failure predictions, or creature capabilities.
export const RES=Object.freeze({count:6,steps:420,dt:1/60,stride:3,version:1});
export const LINKS=Object.freeze([[0,1],[1,2],[3,4],[4,5],[0,3],[1,4],[2,5]].map(Object.freeze));
export const MODES=Object.freeze(['A','B','C']);
export const NODES=Object.freeze(Array.from({length:6},(_,i)=>Object.freeze({x:84+(i%3)*21,z:-223+Math.floor(i/3)*26})));
const OMEGA=[2.4,3.5,4.7],K=[4.3,5.0,4.7,4.5,5.2,4.4],LIMIT=1;
const round=v=>Math.round(v*10000)/10000;
const clip=(v,a,b)=>Math.max(a,Math.min(b,v));
const bounded=(v,a,b,d)=>Number.isInteger(v)?clip(v,a,b):d;
const finite=v=>typeof v==='number'&&Number.isFinite(v);
export function initialResonance(){return {version:1,source:0,mode:1,drive:2,damped:false,selected:0,wear:LINKS.map(()=>0),offset:Array(6).fill(0),peaks:Array(6).fill(0),previous:Array(6).fill(0),runs:0,last:null,trace:[]};}
export function sanitizeResonance(raw){
 const s=initialResonance();if(!raw||raw.version!==1)return s;
 const arr=(a,n,lo,hi)=>Array.isArray(a)&&a.length===n&&a.every(v=>finite(v)&&v>=lo&&v<=hi)?a.map(round):null;
 return {...s,source:bounded(raw.source,0,5,0),mode:bounded(raw.mode,0,2,1),drive:bounded(raw.drive,1,3,2),damped:raw.damped===true,selected:bounded(raw.selected,0,5,0),
 wear:arr(raw.wear,LINKS.length,0,LIMIT)||s.wear,offset:arr(raw.offset,6,-1.8,1.8)||s.offset,peaks:arr(raw.peaks,6,0,5)||s.peaks,previous:arr(raw.previous,6,0,5)||s.previous,runs:bounded(raw.runs,0,100000,0),trace:Array.isArray(raw.trace)&&raw.trace.length<=40&&raw.trace.every(row=>arr(row,6,-4.8,4.8)!==null)?raw.trace.map(row=>row.map(round)):[],last:raw.last&&typeof raw.last==='object'?{source:bounded(raw.last.source,0,5,0),mode:bounded(raw.last.mode,0,2,1),drive:bounded(raw.last.drive,1,3,2),damped:raw.last.damped===true,broken:bounded(raw.last.broken,0,7,0),connected:bounded(raw.last.connected,1,6,6)}:null};
}
export function summarizeResonance(raw){
 const s=sanitizeResonance(raw),broken=s.wear.filter(v=>v>=LIMIT).length,visited=new Set([s.source]),queue=[s.source];
 for(let i=0;i<queue.length;i++)for(let j=0;j<LINKS.length;j++){
  if(s.wear[j]>=LIMIT)continue;const [a,b]=LINKS[j],n=a===queue[i]?b:b===queue[i]?a:-1;
  if(n>=0&&!visited.has(n)){visited.add(n);queue.push(n);}
 }
 return {broken,connected:visited.size,peak:Math.max(...s.peaks),runs:s.runs};
}
export function reconstructResonance(raw){const s=sanitizeResonance(raw);return {...s,wear:LINKS.map(()=>0),offset:Array(6).fill(0)};}
export function restFrame(s){return {displacement:[...s.offset],wear:[...s.wear],peaks:[...s.peaks]};}
export function simulateResonance(raw){
 const s=sanitizeResonance(raw),x=Array(6).fill(0),v=Array(6).fill(0),peaks=Array(6).fill(0),wear=[...s.wear],offset=[...s.offset],frames=[];
 const dt=RES.dt,damping=s.damped?2.25:.64;
 for(let step=0;step<RES.steps;step++){
  const t=step*dt,drive=step<RES.steps-100?Math.sin(OMEGA[s.mode]*t)*Math.min(1,t*2)*s.drive*2.8:0;
  const a=x.map((q,i)=>-K[i]*q-damping*v[i]);
  a[s.source]+=drive;
  for(let j=0;j<LINKS.length;j++){
   if(wear[j]>=LIMIT)continue;
   const [l,r]=LINKS[j],difference=x[r]-x[l],coupling=4.8*(1-.45*wear[j]);
   a[l]+=coupling*difference;a[r]-=coupling*difference;
   // Abstract cumulative wear; no real-world material or frequency units.
   const next=Math.min(1,wear[j]+dt*Math.max(0,Math.abs(difference)-.16)*.85);
   if(next>=1&&wear[j]<1){offset[l]=clip(offset[l]-.22,-1.8,1.8);offset[r]=clip(offset[r]+.22,-1.8,1.8);}
   wear[j]=next;
  }
  for(let i=0;i<6;i++){v[i]=clip(v[i]+dt*a[i],-12,12);x[i]=clip(x[i]+dt*v[i],-3,3);peaks[i]=Math.max(peaks[i],Math.abs(x[i]));}
  if(step%RES.stride===0)frames.push({displacement:x.map((q,i)=>q+offset[i]),wear:[...wear],peaks:[...peaks]});
 }
 const next=sanitizeResonance({...s,wear:wear.map(q=>q>=1?1:Math.min(.9999,round(q))),offset:offset.map(round),previous:s.peaks,peaks:peaks.map(round),runs:Math.min(100000,s.runs+1)});
 const q=summarizeResonance(next);next.last={source:s.source,mode:s.mode,drive:s.drive,damped:s.damped,broken:q.broken,connected:q.connected};
 // Settle remaining visual displacement, while keeping permanent relative offset.
 for(let k=1;k<=12;k++)frames.push({displacement:x.map((v,i)=>v*(1-k/12)+next.offset[i]),wear:[...next.wear],peaks:[...next.peaks]});
 frames.push(restFrame(next));
 next.trace=frames.filter((_,i)=>i%5===0||i===frames.length-1).map(f=>f.displacement.map(round));
 return {next,frames};
}
