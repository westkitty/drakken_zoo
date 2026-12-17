// Fictional closed atmospheric test bed. Integer water-equivalent units, not calibrated meteorology.
export const CLOUD=Object.freeze({zones:6,levels:3,total:180,steps:24,interval:.25,version:1});
export const ZONES=Object.freeze(Array.from({length:6},(_,i)=>Object.freeze({x:-82-Math.floor(i/3)*22,z:-146+(i%3)*20,name:(i<3?'Near ':'Far ')+['north','center','south'][i%3]})));
const N=18,clip=(v,lo,hi,d)=>Number.isInteger(v)&&v>=lo&&v<=hi?v:d;
const sum=a=>a.reduce((x,y)=>x+y,0);
const ix=(z,l)=>z*3+l;
const arr=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(x=>Number.isInteger(x)&&x>=0&&x<=CLOUD.total);
export function initialCloud(){return {version:1,source:0,target:4,heat:2,cold:2,surface:Array(6).fill(30),vapor:Array(N).fill(0),cloud:Array(N).fill(0),rain:Array(6).fill(0),previous:Array(6).fill(0),trials:0,last:null};}
export function sanitizeCloud(raw){
 const b=initialCloud();if(!raw||raw.version!==1)return b;
 const valid=arr(raw.surface,6)&&arr(raw.vapor,N)&&arr(raw.cloud,N)&&sum(raw.surface)+sum(raw.vapor)+sum(raw.cloud)===CLOUD.total;
 const last=raw.last&&typeof raw.last==='object'&&arr(raw.last.rain,6)?{source:clip(raw.last.source,0,5,0),target:clip(raw.last.target,0,5,4),heat:clip(raw.last.heat,0,3,2),cold:clip(raw.last.cold,0,3,2),evaporated:clip(raw.last.evaporated,0,CLOUD.total,0),rain:[...raw.last.rain]}:null;
 return {...b,source:clip(raw.source,0,5,0),target:clip(raw.target,0,5,4),heat:clip(raw.heat,0,3,2),cold:clip(raw.cold,0,3,2),...(valid?{surface:[...raw.surface],vapor:[...raw.vapor],cloud:[...raw.cloud],rain:arr(raw.rain,6)?[...raw.rain]:b.rain,previous:arr(raw.previous,6)?[...raw.previous]:b.previous,trials:clip(raw.trials,0,100000,0),last}: {})};
}
export function cloudTotals(s){return {surface:sum(s.surface),vapor:sum(s.vapor),cloud:sum(s.cloud),rain:sum(s.rain),total:sum(s.surface)+sum(s.vapor)+sum(s.cloud)};}
export function cloudRest(s){return {surface:[...s.surface],vapor:[...s.vapor],cloud:[...s.cloud],rain:Array(6).fill(0),cumulative:[...s.rain],phase:'Rest',evaporated:s.last?.evaporated||0};}
function route(z,target){if(z%3!==target%3)return z+Math.sign(target%3-z%3);if(Math.floor(z/3)!==Math.floor(target/3))return z+Math.sign(target-z)*3;return z;}
function shift(a,target,vertical){
 const out=[...a];
 for(let z=0;z<6;z++)for(let l=0;l<3;l++){const k=ix(z,l),n=route(z,target),to=n!==z?ix(n,l):vertical&&l<2?ix(z,l+1):k;if(to!==k){const q=Math.ceil(a[k]/2);out[k]-=q;out[to]+=q;}}
 return out;
}
export function simulateCloud(raw){
 const s=sanitizeCloud(raw),surface=[...s.surface];let vapor=[...s.vapor],cloud=[...s.cloud],evaporated=0;const cumulative=Array(6).fill(0),frames=[];
 for(let t=0;t<CLOUD.steps;t++){
   const phase=t<8?'Evaporation':t<16?'Transport / condensation':'Precipitation / collection';
   if(t<8){const q=Math.min(surface[s.source],s.heat*2);surface[s.source]-=q;vapor[ix(s.source,0)]+=q;evaporated+=q;}
   vapor=shift(vapor,s.target,true);cloud=shift(cloud,s.target,false);
   for(let z=0;z<6;z++)for(let l=0;l<3;l++){const k=ix(z,l);if(l===0)continue;const q=Math.min(vapor[k],Math.ceil(Math.max(0,vapor[k]-(4-s.cold))*s.cold/3));vapor[k]-=q;cloud[k]+=q;}
   const rain=Array(6).fill(0);
   if(t>=10)for(let z=0;z<6;z++)for(let l=1;l<3;l++){const k=ix(z,l),q=Math.min(cloud[k],t>=16?Math.ceil(cloud[k]/2):Math.floor(cloud[k]/4));cloud[k]-=q;surface[z]+=q;rain[z]+=q;cumulative[z]+=q;}
   frames.push({surface:[...surface],vapor:[...vapor],cloud:[...cloud],rain,cumulative:[...cumulative],phase,evaporated});
 }
 const next=sanitizeCloud({...s,surface,vapor,cloud,rain:cumulative,previous:s.rain,trials:Math.min(100000,s.trials+1),last:{source:s.source,target:s.target,heat:s.heat,cold:s.cold,evaporated,rain:cumulative}});
 return {next,frames};
}
