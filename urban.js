// Fictional urban transformation model. Floors and husks are abstract material stocks, not building engineering.
export const URBAN=Object.freeze({total:240,count:16,maxLevel:7,steps:18,interval:.29,barrier:2,version:1});
export const LOTS=Object.freeze(Array.from({length:16},(_,i)=>Object.freeze({x:82+(i%4)*15,z:105+Math.floor(i/4)*14,name:'Lot '+(i+1)})));
const links=[];for(let i=0;i<16;i++){if(i%4<3)links.push([i,i+1]);if(i<12)links.push([i,i+4]);}
export const PASSAGES=Object.freeze(links.map(Object.freeze)),ENTRANCES=Object.freeze([4,8]);
const baseLevels=Array.from({length:16},(_,i)=>1+(i%3===1?1:0));
const sum=a=>a.reduce((x,y)=>x+y,0),int=(x,a,b,d)=>Number.isInteger(x)&&x>=a&&x<=b?x:d;
const bounded=(a,n,lo,hi)=>Array.isArray(a)&&a.length===n&&a.every(x=>Number.isInteger(x)&&x>=lo&&x<=hi);
const names=['Concentrated spire','Distributed growth','Peripheral growth'];
export const urbanMode=i=>names[i];
export function urbanSummary(s){
 const reached=new Set(ENTRANCES),todo=[...ENTRANCES];for(let j=0;j<todo.length;j++)for(let i=0;i<PASSAGES.length;i++){if(s.husk[i]>=URBAN.barrier)continue;const [a,b]=PASSAGES[i],v=a===todo[j]?b:b===todo[j]?a:-1;if(v>=0&&!reached.has(v)){reached.add(v);todo.push(v);}}
 const levels=sum(s.levels),blocked=s.husk.filter(v=>v>=URBAN.barrier).length,reachable=LOTS.map((_,i)=>reached.has(i)),accessible=s.levels.reduce((n,v,i)=>n+(reachable[i]?v:0),0);
 return {levels,blocked,reachable,connected:reached.size,accessible,percent:Math.round(100*accessible/Math.max(1,levels)),total:s.reserve+2*levels+sum(s.husk)+s.collected};
}
function initialSnapshot(){return {levels:[...baseLevels],husk:PASSAGES.map(()=>0)};}
export function initialUrban(){const {levels,husk}=initialSnapshot();return {version:1,target:5,mode:0,intensity:2,collect:false,reserve:URBAN.total-2*sum(levels),levels,husk,collected:0,previous:initialSnapshot(),runs:0,last:null};}
export function sanitizeUrban(raw){
 const b=initialUrban();if(!raw||raw.version!==1)return b;
 const valid=bounded(raw.levels,16,1,URBAN.maxLevel)&&bounded(raw.husk,24,0,URBAN.total)&&Number.isInteger(raw.reserve)&&raw.reserve>=0&&Number.isInteger(raw.collected)&&raw.collected>=0&&raw.reserve+2*sum(raw.levels)+sum(raw.husk)+raw.collected===URBAN.total;
 const prev=raw.previous&&bounded(raw.previous.levels,16,1,URBAN.maxLevel)&&bounded(raw.previous.husk,24,0,URBAN.total)?{levels:[...raw.previous.levels],husk:[...raw.previous.husk]}:b.previous;
 const last=raw.last&&typeof raw.last==='object'?{kind:raw.last.kind==='reclaim'?'reclaim':'growth',target:int(raw.last.target,0,15,5),mode:int(raw.last.mode,0,2,0),intensity:int(raw.last.intensity,1,3,2),collect:raw.last.collect===true,built:int(raw.last.built,0,80,0),moved:int(raw.last.moved,0,240,0)}:null;
 return {...b,target:int(raw.target,0,15,5),mode:int(raw.mode,0,2,0),intensity:int(raw.intensity,1,3,2),collect:raw.collect===true,...(valid?{reserve:raw.reserve,levels:[...raw.levels],husk:[...raw.husk],collected:raw.collected,previous:prev,runs:int(raw.runs,0,100000,0),last}: {})};
}
const distance=(a,b)=>Math.abs(a%4-b%4)+Math.abs(Math.floor(a/4)-Math.floor(b/4));
const rim=i=>i%4===0||i%4===3||i<4||i>=12;
function selectLot(levels,s){const available=LOTS.map((_,i)=>i).filter(i=>levels[i]<URBAN.maxLevel);
 available.sort((a,b)=>s.mode===0?distance(a,s.target)-distance(b,s.target)||levels[a]-levels[b]||a-b:s.mode===1?levels[a]-levels[b]||distance(a,s.target)-distance(b,s.target)||a-b:Number(rim(b))-Number(rim(a))||levels[a]-levels[b]||distance(a,s.target)-distance(b,s.target)||a-b);
 return available[0];
}
export function urbanRest(s){return {reserve:s.reserve,levels:[...s.levels],husk:[...s.husk],collected:s.collected,phase:'Rest',built:s.last?.built||0,moved:s.last?.moved||0,active:-1};}
export function simulateUrban(raw){
 const s=sanitizeUrban(raw),levels=[...s.levels],husk=[...s.husk],frames=[];let reserve=s.reserve,collected=s.collected,built=0,moved=0;
 for(let t=0;t<URBAN.steps;t++){
  let active=-1;
  if(t<12)for(let q=0;q<s.intensity;q++){
   const lot=selectLot(levels,s);if(lot===undefined||reserve<3)break;active=lot;levels[lot]++;reserve-=3;built++;
   if(s.collect){collected++;moved++;}else{const candidates=PASSAGES.map(([a,b],i)=>a===lot||b===lot?i:-1).filter(i=>i>=0);candidates.sort((a,b)=>husk[a]-husk[b]||a-b);husk[candidates[0]]++;}
  }
  frames.push({reserve,levels:[...levels],husk:[...husk],collected,phase:t<12?'Architectural growth':'Access survey',built,moved,active});
 }
 const next=sanitizeUrban({...s,reserve,levels,husk,collected,previous:{levels:s.levels,husk:s.husk},runs:Math.min(100000,s.runs+1),last:{kind:'growth',target:s.target,mode:s.mode,intensity:s.intensity,collect:s.collect,built,moved}});
 return {next,frames};
}
export function reclaimUrban(raw){const s=sanitizeUrban(raw),moved=sum(s.husk);return sanitizeUrban({...s,husk:PASSAGES.map(()=>0),collected:s.collected+moved,previous:{levels:s.levels,husk:s.husk},last:{kind:'reclaim',target:s.target,mode:s.mode,intensity:s.intensity,collect:s.collect,built:0,moved}});}
