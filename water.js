// Isolated water-equivalent accounting model; no claim of real watershed kinetics.
export const WATER_TOTAL=120;
export const WATER_SERVICES=Object.freeze([
 Object.freeze({id:'clinic',name:'Clinic',demand:12}),
 Object.freeze({id:'settlement',name:'Settlement',demand:16}),
 Object.freeze({id:'cultivation',name:'Cultivation',demand:20})
]);
const integer=(v,min,max,fallback)=>Number.isFinite(v)?Math.round(Math.max(min,Math.min(max,v))):fallback;
const sum=a=>a.reduce((s,v)=>s+v,0);
export function initialWater(){return {ice:60,reservoir:12,services:[12,16,20],cycle:0,phase:48,gate:48,priority:0};}
export function sanitizeWater(raw){
 const fallback=initialWater();
 if(!raw||typeof raw!=='object')return fallback;
 const ice=integer(raw.ice,0,WATER_TOTAL,-1);
 if(ice<0||!Array.isArray(raw.services)||raw.services.length!==WATER_SERVICES.length)return fallback;
 if(!raw.services.every((v,i)=>Number.isInteger(v)&&v>=0&&v<=WATER_SERVICES[i].demand))return fallback;
 const reservoir=raw.reservoir;
 if(!Number.isInteger(reservoir)||reservoir<0||ice+reservoir+sum(raw.services)!==WATER_TOTAL||raw.ice!==ice)return fallback;
 return {ice,reservoir,services:[...raw.services],cycle:integer(raw.cycle,0,999999,0),phase:integer(raw.phase,-60,60,48),gate:integer(raw.gate,0,48,48),priority:integer(raw.priority,0,2,0)};
}
export function waterValues(state){return [state.ice,state.reservoir,...state.services];}
export function waterSummary(values){
 const delivered=sum(values.slice(2)),fullyServed=WATER_SERVICES.filter((s,i)=>values[i+2]>=s.demand-.0001).length;
 return {total:sum(values),liquid:sum(values.slice(1)),delivered,fullyServed,shortfall:48-delivered};
}
export function calculateCycle(raw,settings={}){
 const s=sanitizeWater(raw),phase=integer(settings.phase,-60,60,s.phase),gate=integer(settings.gate,0,48,s.gate),priority=integer(settings.priority,0,2,s.priority);
 const returned=[s.ice,WATER_TOTAL-s.ice,0,0,0];
 const ice=integer(s.ice+phase,0,WATER_TOTAL,s.ice);
 const converted=[ice,WATER_TOTAL-ice,0,0,0];
 let remaining=Math.min(converted[1],gate),reservoir=converted[1],services=[0,0,0];
 const order=[priority,(priority+1)%3,(priority+2)%3];
 for(const i of order){const take=Math.min(remaining,WATER_SERVICES[i].demand);services[i]=take;remaining-=take;reservoir-=take;}
 const next={ice,reservoir,services,cycle:Math.min(999999,s.cycle+1),phase,gate,priority};
 return {next,actualPhase:ice-s.ice,order,stages:[waterValues(s),returned,converted,waterValues(next)]};
}
export function interpolateWater(from,to,t){
 const q=Math.max(0,Math.min(1,t));return from.map((v,i)=>v+(to[i]-v)*q);
}
