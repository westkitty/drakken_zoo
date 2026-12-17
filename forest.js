// Bounded fictional replacement-ecology demonstration; not a biological forecast.
export const FOREST=Object.freeze({rows:5,cols:6,x:-131,z:-64,dx:10,dz:11,version:1});
export const PLOTS=FOREST.rows*FOREST.cols;
export const STAGES=Object.freeze(['Bare substrate','Existing cover','Seedlings','Young grove','Mature canopy']);
export const MOISTURE=Object.freeze(['Dry','Balanced','Wet']);
export const STAGE_HEIGHTS=Object.freeze([0,.7,1.5,5.2,12.5]);
export function plotPosition(i){
 if(!Number.isInteger(i)||i<0||i>=PLOTS)throw RangeError('Invalid plot');
 return {x:FOREST.x+i%FOREST.cols*FOREST.dx,z:FOREST.z+Math.floor(i/FOREST.cols)*FOREST.dz};
}
export function neighbors(i){
 plotPosition(i);const row=Math.floor(i/FOREST.cols),c=i%FOREST.cols,out=[];
 if(c>0)out.push(i-1);if(c<FOREST.cols-1)out.push(i+1);
 if(row>0)out.push(i-FOREST.cols);if(row<FOREST.rows-1)out.push(i+FOREST.cols);return out;
}
export function initialForest(){
 const stages=Array(PLOTS).fill(0);for(const i of [2,3,4,8,9,10,14,15,16,20,21,22])stages[i]=1;
 stages[12]=2;
 return {version:1,season:0,moisture:2,selected:12,stages,barriers:Array(PLOTS).fill(false)};
}
export function sanitizeForest(raw){
 const b=initialForest();
 if(!raw||raw.version!==1||!Array.isArray(raw.stages)||raw.stages.length!==PLOTS||!raw.stages.every(v=>Number.isInteger(v)&&v>=0&&v<=4)||!Array.isArray(raw.barriers)||raw.barriers.length!==PLOTS||!raw.barriers.every(v=>typeof v==='boolean')||raw.stages.some((v,i)=>v!==0&&raw.barriers[i]))return b;
 return {version:1,season:Number.isInteger(raw.season)?Math.max(0,Math.min(100000,raw.season)):0,moisture:[0,1,2].includes(raw.moisture)?raw.moisture:b.moisture,selected:Number.isInteger(raw.selected)&&raw.selected>=0&&raw.selected<PLOTS?raw.selected:b.selected,stages:[...raw.stages],barriers:[...raw.barriers]};
}
export function editForest(raw,i,action){
 const s=sanitizeForest(raw);plotPosition(i);s.selected=i;
 if(action==='seed'&&s.stages[i]===0&&!s.barriers[i])s.stages[i]=2;
 if(action==='isolate'&&s.stages[i]===0)s.barriers[i]=!s.barriers[i];
 return s;
}
export function advanceForest(raw){
 const s=sanitizeForest(raw);
 if(s.season>=100000)return s;
 // Read only the previous generation, so growth never cascades within a season.
 const stages=s.stages.map((v,i)=>{
  if(s.barriers[i])return 0;
  const adjacent=neighbors(i).map(j=>s.stages[j]),groves=adjacent.filter(v=>v>=3).length,mature=adjacent.filter(v=>v===4).length;
  if(s.moisture===0)return v>=2?v===2?0:v-1:v;
  if(v>=2)return Math.min(4,v+1);
  if(v===0)return groves>0?2:0;
  // Existing cover cannot be replaced by a single seedling; wet conditions and two mature neighbors are needed.
  if(v===1&&s.moisture===2&&mature>=2)return 2;
  return v;
 });
 return {...s,season:s.season+1,stages};
}
export function summarizeForest(raw){
 const s=sanitizeForest(raw),count=Array(5).fill(0);s.stages.forEach(v=>count[v]++);
 return {season:s.season,existing:count[1],introduced:count[2]+count[3]+count[4],mature:count[4],isolated:s.barriers.filter(Boolean).length,bare:count[0]-s.barriers.filter(Boolean).length};
}
