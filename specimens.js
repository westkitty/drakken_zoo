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
// Owner approval recorded 2026-12-17: all twelve precinct identities are approved for public display.
// A living display additionally requires a ported, provenance-recorded model listed in RESIDENTS.
export const OWNER_APPROVAL=Object.freeze({date:'2026-12-17',scope:'All twelve precinct identities; procedural 3D models only (no reference illustrations published).'});
export const RESIDENTS=Object.freeze([
 {name:'Magma Pleuron',siteId:'001',module:'drakken/magma-pleuron.js',factory:'createMagmaPleuronModel',source:'westkitty/Dex_Sculpt@838cbc5 src/menagerie/MagmaPleuronModel.ts'},
 {name:'Gridsaint',siteId:'038',module:'drakken/gridsaint-cruciform.js',factory:'createGridsaintCruciformModel',source:'westkitty/drakken_zoo original procedural model from Starsilk plate 038 and dossier drk-gridsaint; anatomy per Source B integrated compendium'},
 {name:'Lyriboris',siteId:'032',module:'drakken/lyriboris.js',factory:'createLyriborisModel',source:'westkitty/Dex_Sculpt@838cbc5 src/menagerie/LyriborisModel.ts'},
 {name:'Fault-Tongue',siteId:'003',module:'drakken/fault-tongue.js',factory:'createFaultTongueModel',source:'westkitty/drakken_zoo original procedural model from Starsilk plate 003 and dossier drk-fault-tongue; anatomy per Source B integrated compendium'},
 {name:'Cloudmaw',siteId:'009',module:'drakken/cloudmaw.js',factory:'createCloudmawModel',source:'westkitty/drakken_zoo original procedural model from Starsilk plate 009 and dossier drk-cloudmaw; anatomy per Source B integrated compendium'},
 {name:'Vortenbray',siteId:'012',module:'drakken/vortenbray.js',factory:'createVortenbrayModel',source:'westkitty/drakken_zoo original procedural model from Starsilk plate 012 and dossier drk-vortenbray; anatomy per Source B integrated compendium'},
 {name:'Verdgorge',siteId:'015',module:'drakken/verdgorge.js',factory:'createVerdgorgeModel',source:'westkitty/drakken_zoo original procedural model from Starsilk plate 015 and dossier drk-verdgorge; anatomy per Source B integrated compendium'},
 {name:'Terragullet',siteId:'019',module:'drakken/terragullet.js',factory:'createTerragulletModel',source:'westkitty/drakken_zoo original procedural model from Starsilk plate 019 and dossier drk-terragullet; anatomy per Source B integrated compendium'},
 {name:'Abyssoriel',siteId:'022',module:'drakken/abyssoriel.js',factory:'createAbyssorielModel',source:'westkitty/drakken_zoo original procedural model from Starsilk plate 022 and dossier drk-abyssoriel; anatomy per Source B integrated compendium'},
 {name:'Glacierthroat',siteId:'026',module:'drakken/glacierthroat.js',factory:'createGlacierthroatModel',source:'westkitty/drakken_zoo original procedural model from Starsilk plate 026 and dossier drk-glacierthroat; anatomy per Source B integrated compendium'},
 {name:'Spiremolt',siteId:'039',module:'drakken/spiremolt.js',factory:'createSpiremoltModel',source:'westkitty/drakken_zoo original procedural model from Starsilk plate 039 and dossier drk-spiremolt; anatomy per Source B integrated compendium'},
 {name:'Lexiclast',siteId:'045',module:'drakken/lexiclast.js',factory:'createLexiclastModel',source:'westkitty/drakken_zoo original procedural model from Starsilk plate 045 and dossier drk-lexiclast; anatomy per Source B integrated compendium'}
].map(Object.freeze));
export const SPECIMENS=Object.entries(families).flatMap(([family,names])=>names.map(name=>{
 const site=SITES.find(s=>s.name===name);
 return Object.freeze({name,family,siteId:site?.id??null,reference:site?(headerChecked.has(name)?'header-checked':'metadata-located'):'not-surveyed',canonStatus:'unknown',pixelsReviewed:Boolean(site),approvedVisual:Boolean(site),approvedModel:RESIDENTS.some(r=>r.name===name),publicReleaseApproved:Boolean(site)});
}));
export function qualification(record){
 const reasons=[];
 if(!record?.pixelsReviewed)reasons.push('Original visual continuity review not established.');
 if(!record?.approvedVisual)reasons.push('Written visual approval not established.');
 if(!record?.approvedModel)reasons.push('Approved model and rig validation not established.');
 if(!record?.publicReleaseApproved)reasons.push('Permission to publish specimen assets not established.');
 const resident=RESIDENTS.find(r=>r.name===record?.name&&r.siteId===record?.siteId);
 if(!resident)reasons.push('No ported, provenance-recorded model is installed in this build.');
 return {eligible:reasons.length===0,reasons,resident:reasons.length===0?resident:null};
}
export function filterSpecimens(query='',family='',precinctOnly=false){
 const needle=String(query).trim().toLowerCase();
 return SPECIMENS.filter(s=>(!family||s.family===family)&&(!precinctOnly||s.siteId)&&(!needle||[s.name,s.family,s.siteId??''].some(v=>v.toLowerCase().includes(needle))));
}
export function referenceStatus(s){return ({'header-checked':'Candidate PNG header and file size checked; pixels not reviewed','metadata-located':'Candidate illustration located by metadata; pixels not reviewed','not-surveyed':'Visual candidate not surveyed in this audit'})[s.reference];}
