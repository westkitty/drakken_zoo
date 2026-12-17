// Fictional conservative equal-area terrain cells, not a volcanic hazard forecast.
export const GEO=Object.freeze({rows:5,cols:6,x:-131,z:-232,dx:10,dz:11,unitHeight:.3,total:120,version:1});
export const GEO_COUNT=GEO.rows*GEO.cols;
export const BED=Object.freeze([15,14,13,12,12,11,12,10,9,8,9,10,9,7,5,3,2,1,13,10,8,6,5,4,16,14,13,12,10,9]);
export const VENTS=Object.freeze([12,17]);
export const STATIONS=Object.freeze([13,14,15,16]);
const sum=a=>a.reduce((n,v)=>n+v,0);
const bound=(v,a,b,d)=>Number.isInteger(v)?Math.min(b,Math.max(a,v)):d;
export function geoPosition(i){
 if(!Number.isInteger(i)||i<0||i>=GEO_COUNT)throw RangeError('Invalid terrain cell');
 return {x:GEO.x+i%GEO.cols*GEO.dx,z:GEO.z+Math.floor(i/GEO.cols)*GEO.dz};
}
export function adjacentGeo(i){
 geoPosition(i);const c=i%GEO.cols,r=Math.floor(i/GEO.cols),out=[];
 if(c>0)out.push(i-1);if(c<GEO.cols-1)out.push(i+1);if(r>0)out.push(i-GEO.cols);if(r<GEO.rows-1)out.push(i+GEO.cols);
 return out.sort((a,b)=>a-b);
}
export function initialGeology(){return {version:GEO.version,reserve:GEO.total,solid:Array(GEO_COUNT).fill(0),mobile:Array(GEO_COUNT).fill(0),step:0,selected:12,vent:12,pulse:36};}
export function sanitizeGeology(raw){
 const s=initialGeology();
 const valid=a=>Array.isArray(a)&&a.length===GEO_COUNT&&a.every(v=>Number.isInteger(v)&&v>=0&&v<=GEO.total);
 if(!raw||raw.version!==GEO.version||!valid(raw.solid)||!valid(raw.mobile)||!Number.isInteger(raw.reserve)||raw.reserve<0||raw.reserve+sum(raw.solid)+sum(raw.mobile)!==GEO.total)return s;
 return {version:GEO.version,reserve:raw.reserve,solid:[...raw.solid],mobile:[...raw.mobile],step:bound(raw.step,0,100000,0),selected:bound(raw.selected,0,GEO_COUNT-1,12),vent:VENTS.includes(raw.vent)?raw.vent:12,pulse:bound(raw.pulse,1,36,36)};
}
export function surfaceUnits(s,i){return BED[i]+s.solid[i]+s.mobile[i];}
export function releaseBasalt(raw){
 const s=sanitizeGeology(raw),n=Math.min(s.reserve,s.pulse);s.reserve-=n;s.mobile[s.vent]+=n;return s;
}
export function flowBasalt(raw){
 const s=sanitizeGeology(raw);if(s.step>=100000)return s;
 const delta=Array(GEO_COUNT).fill(0),surface=BED.map((_,i)=>surfaceUnits(s,i));
 // Independent transfers from the preceding state, never using newly received material.
 for(let i=0;i<GEO_COUNT;i++){
  if(!s.mobile[i])continue;
  const ranked=adjacentGeo(i).sort((a,b)=>surface[a]-surface[b]||a-b),j=ranked[0];
  const amount=Math.min(s.mobile[i],6,Math.max(0,Math.floor((surface[i]-surface[j])/2)));
  delta[i]-=amount;delta[j]+=amount;
 }
 return {...s,step:s.step+1,mobile:s.mobile.map((v,i)=>v+delta[i])};
}
export function stabilizeBasalt(raw){
 const s=sanitizeGeology(raw);return {...s,solid:s.solid.map((v,i)=>v+s.mobile[i]),mobile:Array(GEO_COUNT).fill(0)};
}
export function geoSummary(raw){
 const s=sanitizeGeology(raw),mobile=sum(s.mobile),solid=sum(s.solid);
 return {reserve:s.reserve,mobile,solid,total:s.reserve+mobile+solid,changed:s.mobile.filter((v,i)=>v+s.solid[i]>0).length,buried:STATIONS.filter(i=>s.mobile[i]+s.solid[i]>=2).length,highest:Math.max(...BED.map((_,i)=>surfaceUnits(s,i)))*GEO.unitHeight};
}
export function interpolateGeology(a,b,t){
 const q=Math.max(0,Math.min(1,t)),mix=(x,y)=>x+(y-x)*q;
 return {...b,reserve:mix(a.reserve,b.reserve),solid:a.solid.map((v,i)=>mix(v,b.solid[i])),mobile:a.mobile.map((v,i)=>mix(v,b.mobile[i]))};
}
