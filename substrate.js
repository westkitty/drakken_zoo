// Fictional substrate-processing analogue, not organic chemistry or specimen anatomy.
export const SUBSTRATE=Object.freeze({total:240,beds:6,steps:24,interval:.24,version:1});
export const BED_POSITIONS=Object.freeze(Array.from({length:6},(_,i)=>Object.freeze({x:82+Math.floor(i/3)*18,z:-62+(i%3)*20,name:(i<3?'Near ':'Far ')+['north','center','south'][i%3]})));
export const FEED_NAMES=Object.freeze(['Mineral','Fine matrix','Organic']);
export const RECIPES=Object.freeze([[2,2,2],[4,1,1],[1,1,4]].map(Object.freeze));
const recipeNames=['Balanced','Mineral rich','Organic rich'],moistureNames=['Dry','Balanced','Saturated'],gradeNames=['Coarse','Standard','Refined'];
const sum=a=>a.reduce((x,y)=>x+y,0),zero=()=>[0,0,0],int=(v,a,b,d)=>Number.isInteger(v)&&v>=a&&v<=b?v:d;
const triple=a=>Array.isArray(a)&&a.length===3&&a.every(x=>Number.isInteger(x)&&x>=0&&x<=SUBSTRATE.total);
export const recipeName=i=>recipeNames[i],moistureName=i=>moistureNames[i],gradeName=i=>gradeNames[i];
export function initialSubstrate(){return {version:1,recipe:0,rate:2,grade:1,moisture:1,target:0,feed:[80,80,80],beds:Array.from({length:6},zero),residue:zero(),stage:Array(6).fill(0),previous:Array(6).fill(0),runs:0,last:null};}
export function sanitizeSubstrate(raw){
 const b=initialSubstrate();if(!raw||raw.version!==1)return b;
 const valid=triple(raw.feed)&&triple(raw.residue)&&Array.isArray(raw.beds)&&raw.beds.length===6&&raw.beds.every(triple)&&[0,1,2].every(k=>raw.feed[k]+raw.residue[k]+sum(raw.beds.map(b=>b[k]))===80);
 const stages=a=>Array.isArray(a)&&a.length===6&&a.every(v=>Number.isInteger(v)&&v>=0&&v<=4);
 const last=raw.last&&typeof raw.last==='object'?{target:int(raw.last.target,0,5,0),recipe:int(raw.last.recipe,0,2,0),rate:int(raw.last.rate,1,3,2),grade:int(raw.last.grade,0,2,1),moisture:int(raw.last.moisture,0,2,1),delivered:int(raw.last.delivered,0,240,0),product:int(raw.last.product,0,240,0),residue:int(raw.last.residue,0,240,0)}:null;
 return {...b,recipe:int(raw.recipe,0,2,0),rate:int(raw.rate,1,3,2),grade:int(raw.grade,0,2,1),moisture:int(raw.moisture,0,2,1),target:int(raw.target,0,5,0),...(valid?{feed:[...raw.feed],beds:raw.beds.map(a=>[...a]),residue:[...raw.residue],stage:stages(raw.stage)?[...raw.stage]:b.stage,previous:stages(raw.previous)?[...raw.previous]:b.previous,runs:int(raw.runs,0,100000,0),last}: {})};
}
export function substrateTotals(s){const feed=sum(s.feed),hopper=sum(s.hopper||zero()),intake=sum(s.intake||zero()),processor=sum(s.processor||zero()),soil=sum(s.beds.map(sum)),residue=sum(s.residue);return {feed,hopper,intake,processor,soil,residue,total:feed+hopper+intake+processor+soil+residue};}
export function suitability(bed,moisture){const n=sum(bed);if(n<8)return 0;const ratio=bed[2]/n,matrix=bed[1]/n;return Math.max(0,Math.min(4,Math.round((ratio>=.16&&ratio<=.60?2:0)+(matrix>=.12?1:0)+(moisture===1?1:0)-(moisture===0?2:moisture===2?1:0))));}
export function substrateRest(s){return {feed:[...s.feed],hopper:zero(),intake:zero(),processor:zero(),beds:s.beds.map(a=>[...a]),residue:[...s.residue],stage:[...s.stage],phase:'Rest',delivered:s.last?.delivered||0,product:s.last?.product||0,rejected:s.last?.residue||0};}
export function simulateSubstrate(raw){
 const s=sanitizeSubstrate(raw),feed=[...s.feed],beds=s.beds.map(a=>[...a]),residue=[...s.residue],stage=[...s.stage],frames=[];let hopper=zero(),intake=zero(),processor=zero(),delivered=0,product=0,rejected=0;
 for(let t=0;t<SUBSTRATE.steps;t++){
  // Transfer each provenance unit into product or retained residue; no creation/destruction.
  for(let k=0;k<3;k++){const q=processor[k],yielded=Math.floor(q*[.55,.78,.9][s.grade]);beds[s.target][k]+=yielded;residue[k]+=q-yielded;product+=yielded;rejected+=q-yielded;}
  processor=intake;intake=hopper;hopper=zero();
  if(t<6)for(let k=0;k<3;k++){const q=Math.min(feed[k],RECIPES[s.recipe][k]*s.rate);feed[k]-=q;hopper[k]=q;delivered+=q;}
  if(t===15||t===19||t===23){const potential=suitability(beds[s.target],s.moisture);stage[s.target]=potential>=3?Math.min(4,stage[s.target]+1):potential<=1?Math.max(0,stage[s.target]-1):stage[s.target];}
  const phase=t<6?'Metered feed / intake':t<10?'Conversion / discharge':t<15?'Soil settling':'Germination observation';
  frames.push({feed:[...feed],hopper:[...hopper],intake:[...intake],processor:[...processor],beds:beds.map(a=>[...a]),residue:[...residue],stage:[...stage],phase,delivered,product,rejected});
 }
 const next=sanitizeSubstrate({...s,feed,beds,residue,stage,previous:s.stage,runs:Math.min(100000,s.runs+1),last:{target:s.target,recipe:s.recipe,rate:s.rate,grade:s.grade,moisture:s.moisture,delivered,product,residue:rejected}});
 return {next,frames};
}
