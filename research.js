// Evidence is a record of the existing independent model, never a specimen sighting.
import {geoSummary} from './geology.js';
import {summarizeSonar} from './sonar.js';
import {summarizeForest} from './forest.js';
import {waterSummary,waterValues} from './water.js';
import {cloudTotals} from './cloud.js';
import {pressureTotals} from './pressure.js';
import {urbanSummary} from './urban.js';
const spec=(question,metrics)=>Object.freeze({question,metrics:Object.freeze(metrics.map(Object.freeze))});
export const RESEARCH_SITES=Object.freeze({
 '001':spec('Compare mobile and stabilized material while retaining the same inventory.',[['Mobile basalt','model units',100000],['Stabilized basalt','model units',100000],['Changed cells','cells',30]]),
 '003':spec('Compare structural response and junction separation under a different driver or damping.',[['Peak response','model units',5],['Separated joints','joints',7],['Connected plates','plates',6]]),
 '009':spec('Compare collected precipitation and retained atmospheric moisture under different inputs.',[['Evaporated','model units',180],['Collected rain','model units',1080],['Atmospheric stock','model units',180]]),
 '012':spec('Compare final pressure spread and peak transfer under different circulation or isolation.',[['Final spread','model units',360],['Peak transfer','model units',360],['Inventory','model units',360]]),
 '015':spec('Compare existing cover and introduced growth across seasons or moisture conditions.',[['Existing cover','plots',30],['Introduced growth','plots',30],['Mature canopy','plots',30]]),
 '019':spec('Compare product soil and residue from different feedstock or conversion settings.',[['Feed delivered','model units',240],['Output soil','model units',240],['Residue','model units',240]]),
 '022':spec('Compare measured coverage and sampled depths after a second sounding.',[['Measured cells','cells',63],['Shallowest sample','model m',26],['Deepest sample','model m',26]]),
 '026':spec('Compare stored ice and water allocated to dependent services over two observations.',[['Frozen stock','model units',120],['Delivered water','model units',48],['Fully served','services',3]]),
 '038':spec('Compare available service after changing capacity, priority or feeder.',[['Illuminated districts','districts',12],['Allocated supply','model units',100],['Supply budget','model units',100]]),
 '039':spec('Compare built levels, reachable levels and blocked passages after growth or reclamation.',[['Built levels','levels',112],['Accessible levels','levels',112],['Blocked passages','passages',24]]),
 '032':spec('Compare source-symbol reception and reference recovery under different conditions.',[['Raw correct','symbols',12],['Reference correct','symbols',12],['Delivered correct','symbols',12]]),
 '045':spec('Compare explicit intent changes, accepted commands and actual open gates with different safeguards.',[['Altered tokens','tokens',3],['Accepted order','0 / 1',1],['Open gates','gates',3]])
});
export const CIRCUITS=Object.freeze([
 Object.freeze({id:'material',name:'Material & continuity',question:'What changes when the stock survives but its distribution or function changes?',sites:Object.freeze(['001','019','026','009'])}),
 Object.freeze({id:'environment',name:'Environmental consequence',question:'What is revealed by measuring change, propagation and ecological replacement?',sites:Object.freeze(['003','012','015','022'])}),
 Object.freeze({id:'dependency',name:'Access & interpretation',question:'When can infrastructure remain intact while service, accessibility or meaning fails?',sites:Object.freeze(['038','039','032','045'])})
]);
export const ALL_RESEARCH_IDS=Object.freeze(Object.keys(RESEARCH_SITES).sort());
const routes=['all',...CIRCUITS.map(c=>c.id),'bookmarks'];
const round=v=>Math.round(v*10000)/10000;
const validId=id=>typeof id==='string'&&Object.hasOwn(RESEARCH_SITES,id);
const validDate=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(v)&&Number.isFinite(Date.parse(v));
export const initialResearch=()=>({version:1,route:'all',bookmarks:[],records:{}});
function normalizeObservation(id,v){
 if(!validId(id)||!v||!validDate(v.date)||typeof v.context!=='string'||!v.context.trim()||v.context.length>180||!Array.isArray(v.values)||v.values.length!==RESEARCH_SITES[id].metrics.length)return null;
 if(!v.values.every((x,i)=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=RESEARCH_SITES[id].metrics[i][2]))return null;
 return {date:v.date,context:v.context,values:v.values.map(round)};
}
const same=(a,b)=>a&&b&&a.context===b.context&&a.values.every((v,i)=>v===b.values[i]);
export function sanitizeResearch(raw){
 const s=initialResearch();if(!raw||raw.version!==1)return s;
 s.route=routes.includes(raw.route)?raw.route:'all';
 s.bookmarks=Array.isArray(raw.bookmarks)?[...new Set(raw.bookmarks.filter(validId))].slice(0,12):[];
 for(const id of ALL_RESEARCH_IDS){const list=raw.records?.[id];if(!Array.isArray(list))continue;const accepted=[];for(const item of list.slice(-24)){const v=normalizeObservation(id,item);if(v&&!same(accepted.at(-1),v))accepted.push(v);}if(accepted.length)s.records[id]=accepted.slice(-2);}
 return s;
}
export function captureObservation(id,s,networkResult,date){
 let values,context,q,m;
 switch(id){
  case '001':q=geoSummary(s.geology);if(!q.changed)return null;values=[q.mobile,q.solid,q.changed];context='Terrain step '+s.geology.step+' · reserve '+q.reserve;break;
  case '003':m=s.resonance.last;if(!m)return null;values=[Math.max(...s.resonance.peaks),m.broken,m.connected];context='Trial '+s.resonance.runs+' · driver '+(m.source+1)+' · mode '+(m.mode+1)+' · input '+m.drive+' · damping '+(m.damped?'on':'off');break;
  case '009':m=s.cloud.last;if(!m)return null;q=cloudTotals(s.cloud);values=[m.evaporated,q.rain,q.vapor+q.cloud];context='Trial '+s.cloud.trials+' · zone '+(m.source+1)+' → '+(m.target+1)+' · heat '+m.heat+' · cooling '+m.cold;break;
  case '012':m=s.pressure.last;if(!m)return null;q=pressureTotals(s.pressure.mass);values=[q.spread,m.peak,q.total];context='Trial '+s.pressure.runs+' · source '+(m.source+1)+' · mode '+(m.mode+1)+' · input '+m.drive+' · isolation '+(m.isolate?'closed':'open');break;
  case '015':q=summarizeForest(s.forest);if(!q.season)return null;values=[q.existing,q.introduced,q.mature];context='Season '+q.season+' · moisture '+s.forest.moisture+' · isolated '+q.isolated;break;
  case '019':m=s.substrate.last;if(!m)return null;values=[m.delivered,m.product,m.residue];context='Trial '+s.substrate.runs+' · recipe '+(m.recipe+1)+' · grade '+(m.grade+1)+' · moisture '+(m.moisture+1)+' · bed '+(m.target+1);break;
  case '022':q=summarizeSonar(s.sonar);if(!q.coverage)return null;values=[q.coverage,q.min,q.max];context=q.strips+' sounded strips · rows '+s.sonar.rows.map((v,i)=>v?i+1:null).filter(Boolean).join(', ');break;
  case '026':q=waterSummary(waterValues(s.water));values=[s.water.ice,q.delivered,q.fullyServed];context='Cycle '+s.water.cycle+' · reservoir '+s.water.reservoir;break;
  case '038':if(!networkResult)return null;values=[networkResult.count,networkResult.used,s.network.capacity];context=(s.network.mode?'South':'North')+' feeder · requested '+networkResult.requested+' · priority '+(s.network.selected+1)+' · allocations '+networkResult.powered.map(v=>Number(v)).join('');break;
  case '039':m=s.urban.last;if(!m)return null;q=urbanSummary(s.urban);values=[q.levels,q.accessible,q.blocked];context='Action '+m.kind+' · trial '+s.urban.runs+' · moved '+m.moved+' · built '+m.built;break;
  case '032':m=s.frequency.last;if(!m)return null;values=[m.rawCorrect,m.recoveredCorrect,m.deliveredCorrect];context='Burst '+s.frequency.trials+' · relay '+(m.receiver+1)+' · band '+(m.band+1)+' · sequence '+(m.burst+1)+' · dust '+m.dust+' · reference '+(m.recover?'on':'off');break;
  case '045':m=s.grammar.last;if(!m)return null;values=[m.altered,Number(m.actuated),m.after.filter(Boolean).length];context='Trial '+s.grammar.trials+' · '+m.source.join(' ')+' → '+m.rewritten.join(' ')+' · '+m.outcome;break;
  default:return null;
 }
 return normalizeObservation(id,{date,context,values});
}
export function addObservation(raw,id,observation){
 const s=sanitizeResearch(raw),v=normalizeObservation(id,observation);if(!v)return s;
 const list=s.records[id]||[];if(!same(list.at(-1),v))s.records[id]=[...list,v].slice(-2);return s;
}
export function toggleBookmark(raw,id){const s=sanitizeResearch(raw);if(!validId(id))return s;s.bookmarks=s.bookmarks.includes(id)?s.bookmarks.filter(x=>x!==id):[...s.bookmarks,id];return s;}
export function moveBookmark(raw,id,dir){const s=sanitizeResearch(raw),i=s.bookmarks.indexOf(id),j=i+dir;if((dir===-1||dir===1)&&i>=0&&j>=0&&j<s.bookmarks.length)[s.bookmarks[i],s.bookmarks[j]]=[s.bookmarks[j],s.bookmarks[i]];return s;}
export function selectResearchRoute(raw,route){const s=sanitizeResearch(raw);if(routes.includes(route))s.route=route;return s;}
export function researchRouteIds(raw){const s=sanitizeResearch(raw);return s.route==='bookmarks'?[...s.bookmarks]:s.route==='all'?CIRCUITS.flatMap(c=>c.sites):[...(CIRCUITS.find(c=>c.id===s.route)?.sites||[])];}
export function researchProgress(raw,ids=ALL_RESEARCH_IDS){const s=sanitizeResearch(raw),list=[...new Set(ids.filter(validId))];return {total:list.length,observed:list.filter(id=>s.records[id]?.length).length,compared:list.filter(id=>s.records[id]?.length===2).length};}
export function nextResearchSite(raw){const s=sanitizeResearch(raw),ids=researchRouteIds(s);return ids.find(id=>!s.records[id]?.length)||ids.find(id=>s.records[id].length===1)||null;}
export function compareObservations(raw,id){const s=sanitizeResearch(raw),list=s.records[id]||[];if(list.length!==2)return null;return list[1].values.map((x,i)=>round(x-list[0].values[i]));}
