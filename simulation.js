import {sanitizePhotos} from './photography.js';
import {initialResearch,sanitizeResearch} from './research.js';
import {initialGrammar,sanitizeGrammar} from './grammar.js';
import {initialFrequency,sanitizeFrequency} from './frequency.js';
import {initialUrban,sanitizeUrban} from './urban.js';
import {initialSubstrate,sanitizeSubstrate} from './substrate.js';
import {initialPressure,sanitizePressure} from './pressure.js';
import {initialCloud,sanitizeCloud} from './cloud.js';
import {initialResonance,sanitizeResonance} from './resonance.js';
import {initialGeology,sanitizeGeology} from './geology.js';
import {initialForest,sanitizeForest} from './forest.js';
import {initialSonar,sanitizeSonar} from './sonar.js';
import {initialWater,sanitizeWater} from './water.js';
export const SITES = [
["001","Magma Pleuron","The Continent Engine","Geological","Tectonic transformation",0x9a6043],
["003","Fault-Tongue","The Singing Crust","Geological","Seismic resonance",0xa58e6c],
["009","Cloudmaw","The Ocean Above","Atmospheric","Moisture and precipitation",0x6a9fbb],
["012","Vortenbray","The Thinking Atmosphere","Atmospheric","Pressure and airflow",0x7c9aaf],
["015","Verdgorge","The Forest That Conquers","Biosphere","Ecological transformation",0x77996a],
["019","Terragullet","The Earth Eater","Biosphere","Substrate processing",0xb29a6a],
["022","Abyssoriel","The Hadal Cathedral","Hydrological","Deepwater geological systems",0x4c8490],
["026","Glacierthroat","The Captured Winter","Hydrological","Glacial water storage",0xb4d0dd],
["038","Gridsaint","The Obedient City","Civic","Electrical distribution",0x83c8d8],
["039","Spiremolt","The City That Outgrew Its People","Civic","Architectural transformation",0xc0b8aa],
["032","Lyriboris","The Last Frequency","Special","Communication signals",0x937ea9],
["045","Lexiclast","The Grammar of Surrender","Special","Language and command structures",0xc3ae87]
].map(([id,name,title,family,subject,color],i)=>({id,name,title,family,subject,color,side:i%2===0?-1:1,z:-210+Math.floor(i/2)*84}));
export const NAMES=["Transit","Water","Archive","Foundry","Residential A","Clinic","Relay","Market","Residential B","Workshop","Reservoir","Observatory"];
export const COORDS=NAMES.map((_,i)=>({x:(i%3-1)*18,z:(Math.floor(i/3)-1.5)*18}));
const BASE=[8,12,6,10,10,10,4,8,10,8,6,8];
export const LINKS_A=[[0,1],[1,2],[0,3],[3,4],[4,5],[3,6],[6,7],[7,8],[6,9],[9,10],[10,11]];
export const LINKS_B=[[11,8],[8,5],[5,2],[11,10],[10,7],[7,4],[4,1],[10,9],[9,6],[6,3],[3,0]];
export function initialNetwork(){return {mode:0,capacity:68,demands:[...BASE],services:BASE.map(()=>true),selected:5};}
const integer=(v,min,max,d)=>Number.isFinite(v)?Math.round(Math.max(min,Math.min(max,v))):d;
export function sanitizeNetwork(raw){const b=initialNetwork();if(!raw||typeof raw!=="object")return b;return {mode:raw.mode===1?1:0,capacity:integer(raw.capacity,12,100,b.capacity),demands:b.demands.map((d,i)=>integer(raw.demands?.[i],2,24,d)),services:b.services.map((d,i)=>typeof raw.services?.[i]==="boolean"?raw.services[i]:d),selected:integer(raw.selected,0,11,b.selected)};}
export function solve(network){const n=sanitizeNetwork(network),links=n.mode?LINKS_B:LINKS_A,root=n.mode?11:0,order=[root],parent=Array(12).fill(-1);parent[root]=root;
for(let i=0;i<order.length;i++)for(const [a,b] of links){const next=a===order[i]?b:b===order[i]?a:-1;if(next>=0&&parent[next]<0){parent[next]=order[i];order.push(next);}}
let remaining=n.capacity;const powered=Array(12).fill(false);const ranked=[n.selected,...order.filter(i=>i!==n.selected)];for(const i of ranked){if(parent[i]!==-1&&n.services[i]&&remaining>=n.demands[i]){powered[i]=true;remaining-=n.demands[i];}}
return {root,links,order,parent,powered,used:n.capacity-remaining,remaining,requested:n.demands.reduce((s,d,i)=>s+(n.services[i]?d:0),0),count:powered.filter(Boolean).length};}
export function routeTo(n,id){const s=solve(n),path=[id];while(s.parent[path.at(-1)]!==path.at(-1)&&s.parent[path.at(-1)]>=0)path.push(s.parent[path.at(-1)]);return path.reverse();}
export function defaultSave(){return {version:1,network:initialNetwork(),water:initialWater(),sonar:initialSonar(),forest:initialForest(),geology:initialGeology(),resonance:initialResonance(),cloud:initialCloud(),pressure:initialPressure(),substrate:initialSubstrate(),urban:initialUrban(),frequency:initialFrequency(),grammar:initialGrammar(),research:initialResearch(),photos:{},visits:[],journal:[],prefs:{lighting:"day",quality:"balanced",sensitivity:3,calm:false,touch:false,sound:false}};}
export function readSave(storage){const base=defaultSave();try{const s=JSON.parse(storage.getItem("draxis.v1")||"null");if(!s||s.version!==1)return base;const pref=s.prefs||{};return {version:1,network:sanitizeNetwork(s.network),water:sanitizeWater(s.water),sonar:sanitizeSonar(s.sonar),forest:sanitizeForest(s.forest),geology:sanitizeGeology(s.geology),resonance:sanitizeResonance(s.resonance),cloud:sanitizeCloud(s.cloud),pressure:sanitizePressure(s.pressure),substrate:sanitizeSubstrate(s.substrate),urban:sanitizeUrban(s.urban),frequency:sanitizeFrequency(s.frequency),grammar:sanitizeGrammar(s.grammar),research:sanitizeResearch(s.research),photos:sanitizePhotos(s.photos),visits:Array.isArray(s.visits)?[...new Set(s.visits.filter(id=>SITES.some(a=>a.id===id)))]:[],journal:Array.isArray(s.journal)?s.journal.filter(v=>v&&typeof v.title==="string"&&typeof v.note==="string"&&typeof v.date==="string").slice(-100).map(v=>({title:v.title.slice(0,100),note:v.note.slice(0,600),date:v.date.slice(0,40)})):[],prefs:{lighting:pref.lighting==="night"?"night":"day",quality:["low","balanced","high"].includes(pref.quality)?pref.quality:"balanced",sensitivity:integer(pref.sensitivity,1,5,3),calm:pref.calm===true,touch:pref.touch===true,sound:pref.sound===true}};}catch{return base;}}
export function saveState(storage,s){try{storage.setItem("draxis.v1",JSON.stringify(s));return true}catch{return false}}
// Gridsaint acknowledgment gantry: landing beside the civic gallery and the 12 m walkway (see world.js).
export const GANTRY=Object.freeze({minX:-124,maxX:-47,minZ:141,maxZ:147,landing:{minX:-60,maxX:-47,minZ:138,maxZ:147},height:12});
const onGantry=(x,z)=>(x>=GANTRY.minX&&x<=GANTRY.maxX&&z>=GANTRY.minZ&&z<=GANTRY.maxZ)||(x>=GANTRY.landing.minX&&x<=GANTRY.landing.maxX&&z>=GANTRY.landing.minZ&&z<=GANTRY.landing.maxZ);
export function canWalk(x,z){if(z< -263||z>274)return false;return onGantry(x,z)||Math.abs(x)<=13.5||SITES.some(s=>Math.sign(x)===s.side&&Math.abs(x)<=60&&Math.abs(z-s.z)<=13);}
export function siteNear(x,z){if(onGantry(x,z))return SITES.find(s=>s.id==='038');return SITES.find(s=>Math.sign(x)===s.side&&Math.abs(x)>41&&Math.abs(z-s.z)<13)||null;}
export function tourWaypoints(x,z,site){return [{x:0,z},{x:0,z:site.z},{x:site.side*(["001","003","039"].includes(site.id)?58:54),z:site.z}];}

export function floorHeight(x,z){
 if(onGantry(x,z))return GANTRY.height;
 if(x>19&&Math.abs(z-210)<=13)return Math.min(14,Math.max(0,(x-19)/28*14));
 if(x< -19&&Math.abs(z-210)<=13)return Math.min(16,Math.max(0,(-x-19)/28*16));
 if(x< -19&&Math.abs(z-126)<=13)return Math.min(12,Math.max(0,(-x-19)/28*12));
 if(x< -19&&Math.abs(z+126)<=13)return Math.min(12,Math.max(0,(-x-19)/28*12));
 if(x< -19&&Math.abs(z+210)<=13)return Math.min(16,Math.max(0,(-x-19)/28*16));
 if(x< -19&&Math.abs(z+42)<=13)return Math.min(10,Math.max(0,(-x-19)/28*10));
 if(x< -19&&Math.abs(z-42)<=13)return Math.min(14,Math.max(0,(-x-19)/28*14));
 if(x>19&&Math.abs(z-126)<=13)return Math.min(24,Math.max(0,(x-19)/28*24));
 if(x>19&&Math.abs(z+42)<=13)return Math.min(12,Math.max(0,(x-19)/28*12));
 if(x>19&&Math.abs(z+126)<=13)return Math.min(10,Math.max(0,(x-19)/28*10));
 if(x>19&&Math.abs(z+210)<=13)return Math.min(14,Math.max(0,(x-19)/28*14));
 if(x>19&&Math.abs(z-42)<=13)return Math.min(8,Math.max(0,(x-19)/28*8));
 return 0;
}
