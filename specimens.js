// Published structural register, not an approval of specimen anatomy or canon.
import {SITES} from './simulation.js';
export const REGISTER_SOURCE='https://westkitty.github.io/Starsilk_Character_Dossier/entities/drakken-registry/';
export const GENESIS=['The Egg','Mother'];
const families={
 'Crust-Binders':['Magma Pleuron','Granithelion','Fault-Tongue','Obsidian Gul','Tremorhound','Glassspine','Quarrymind'],
 'Atmos-Engines':['Aerokarst','Cloudmaw','Atmantid','Weathernode','Vortenbray','Fumericus','Skymourn'],
 'Seedcarriers':['Verdgorge','Pollenvault','Mycethron','Raintaster','Terragullet','Petalnest','Feralseed'],
 'Fluxborne':['Abyssoriel','Brinechoir','Currenthalo','Shelfcarver','Glacierthroat','Veilcurrent','Coronaxis','Ringthroat'],
 'Orbital-Wyrms':['Solnexus','Nullthorn','Lyriboris','Helionth','Umbrakrael','Cinderverge','Singularch'],
 'Civiformers':['Ironcant','Gridsaint','Spiremolt','Roadthorn','Habitarch','Archivore','Harborhex','Gorevault'],
 'Noosphere-Cantors':['Lexiclast','Calendarion','Dreamtaxon','Crownmute','Hymnlock','Memorialvein','Shrinehunger'],
 'Glitch-Touched':['Redacted Grin','Spinal Loop','Cradle.exe','Foldhowl','Manifest.Discord','Gloryfail','Viral Bastion']
};
export const FAMILIES=Object.keys(families);
const headerChecked=new Set(['Magma Pleuron','Fault-Tongue','Cloudmaw']);
export const SPECIMENS=Object.entries(families).flatMap(([family,names])=>names.map(name=>{
 const site=SITES.find(s=>s.name===name);
 return Object.freeze({name,family,siteId:site?.id??null,reference:site?(headerChecked.has(name)?'header-checked':'metadata-located'):'not-surveyed',canonStatus:'unknown',pixelsReviewed:false,approvedVisual:false,approvedModel:false,publicReleaseApproved:false});
}));
export function qualification(record){
 const reasons=[];
 if(!record?.pixelsReviewed)reasons.push('Original visual continuity review not established.');
 if(!record?.approvedVisual)reasons.push('Written visual approval not established.');
 if(!record?.approvedModel)reasons.push('Approved model and rig validation not established.');
 if(!record?.publicReleaseApproved)reasons.push('Permission to publish specimen assets not established.');
 // A future approval manifest will require source hashes, written approvals and a validated model.
 // No record from this structural registry can open a living display.
 return {eligible:false,reasons:[...reasons,'Living-display asset gate is closed in this build.']};
}
export function filterSpecimens(query='',family='',precinctOnly=false){
 const needle=String(query).trim().toLowerCase();
 return SPECIMENS.filter(s=>(!family||s.family===family)&&(!precinctOnly||s.siteId)&&(!needle||[s.name,s.family,s.siteId??''].some(v=>v.toLowerCase().includes(needle))));
}
export function referenceStatus(s){return ({'header-checked':'Candidate PNG header and file size checked; pixels not reviewed','metadata-located':'Candidate illustration located by metadata; pixels not reviewed','not-surveyed':'Visual candidate not surveyed in this audit'})[s.reference];}
