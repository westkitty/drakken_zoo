import {SITES,NAMES,COORDS,solve,routeTo,initialNetwork,defaultSave,readSave,saveState,canWalk,siteNear,tourWaypoints,floorHeight} from './simulation.js';
import {createGridsaintVoice,GRIDSAINT_POSITION} from './gridsaint-voice.js';
import {MOVEMENT,FLIGHT_PAD,BINDINGS,EDGE_ACTIONS,keyCode,InputState,createPlayer,padDistance,onPad,settlePlayer,launchPlayer,stepPlayer} from './locomotion.js';
import {createWaterLab} from './water-lab.js';
import {createSonarLab} from './sonar-lab.js';
import {createForestLab} from './forest-lab.js';
import {createGeologyLab} from './geology-lab.js';
import {captureObservation,addObservation} from './research.js';
import {createResearchUI} from './research-ui.js';
import {createFieldUI} from './field-ui.js';
import {photoSlot,recordPrint} from './photography.js';
import {createGrammarLab} from './grammar-lab.js';
import {createFrequencyLab} from './frequency-lab.js';
import {createUrbanLab} from './urban-lab.js';
import {createSubstrateLab} from './substrate-lab.js';
import {createPressureLab} from './pressure-lab.js';
import {createCloudLab} from './cloud-lab.js';
import {createResonanceLab} from './resonance-lab.js';
import {createForgeFieldPanel} from './forge-field.js';
const $=id=>document.getElementById(id);
const qaMode=new URLSearchParams(location.search).get('qa')==='1';
let qaWalk=null;
if(qaMode)window.__draxisQA={walkTo(x,z,ms=60000){qaWalk={x,z,until:performance.now()+ms};},get walking(){return !!qaWalk;},position(){return {x:player.x,y:player.y,z:player.z};}};
let storage;try{storage=localStorage}catch{storage={getItem:()=>null,setItem:()=>{throw Error('storage unavailable')}}}
let state=readSave(storage),result=solve(state.network),visible=[...result.powered],before=null,transition=null,world=null,renderFailure=false,entered=false,zoom=false;
let witnessData=null,waterLab=null,sonarLab=null,forestLab=null,geoLab=null,resLab=null,cloudLab=null,airLab=null,earthLab=null,cityLab=null,freqLab=null,grammarLab=null;
let player=createPlayer(),input=new InputState(),tour=[],tourTarget=null,last=0,stepCarry=0,noticeUntil=0,selectedSite=null,uiClock=0,lastLocation='',audio=null,voice=null,lastArcs=0;
const motionMedia=matchMedia('(prefers-reduced-motion: reduce)');
const calm=()=>state.prefs.calm||motionMedia.matches;
function notify(text){$('notice').textContent=text;noticeUntil=performance.now()+4500;}
function persist(){if(!saveState(storage,state))notify('Browser storage is unavailable. Export your journal to keep records.')}
function releaseLook(){if(document.pointerLockElement===$('world'))document.exitPointerLock?.();}
function focusWorld(){if(entered&&!activePanel())$('world').focus({preventScroll:true});}
const openPanel=id=>{input.clear();releaseLook();if(!$(id).open)$(id).showModal();};
const activePanel=()=>document.querySelector('dialog[open]');
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>b.closest('dialog').close();
for(const d of document.querySelectorAll('dialog'))d.addEventListener('close',()=>{input.clear();focusWorld();});
function visit(s){if(!state.visits.includes(s.id)){state.visits.push(s.id);persist();notify('Precinct surveyed · '+s.name);}}
function log(title,note,date=new Date().toISOString()){state.journal.push({title,note,date});state.journal=state.journal.slice(-100);persist();notify('Observation recorded.');}
function recordLab(id,title,note){const date=new Date().toISOString(),observation=captureObservation(id,state,result,date);if(observation)state.research=addObservation(state.research,id,observation);log(title,note,date);}
function applyPrefs(){const p=state.prefs;$('lighting').value=p.lighting;$('quality').value=p.quality;$('sensitivity').value=p.sensitivity;$('calm').checked=p.calm;$('touchEnabled').checked=p.touch;$('sound').checked=p.sound;$('touch').classList.toggle('active',p.touch);world?.quality(p.quality);world?.lighting(p.lighting,calm());if(!p.sound&&voice)voice.setLevel(Infinity,0);}
function updatePref(k,v){state.prefs[k]=v;applyPrefs();persist();}
function enableAudio(){if(!state.prefs.sound)return;try{if(!audio){audio=new AudioContext();voice=createGridsaintVoice(audio);}audio.resume().catch(()=>{});}catch{notify('Audio is unavailable on this device.')}}
$('lighting').onchange=e=>updatePref('lighting',e.target.value);
$('quality').onchange=e=>updatePref('quality',e.target.value);
$('sensitivity').oninput=e=>updatePref('sensitivity',+e.target.value);
$('calm').onchange=e=>updatePref('calm',e.target.checked);
$('touchEnabled').onchange=e=>updatePref('touch',e.target.checked);
$('sound').onchange=e=>{updatePref('sound',e.target.checked);if(e.target.checked)enableAudio();};
$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{notify('Fullscreen is not available here.')}};
motionMedia.addEventListener?.('change',()=>applyPrefs());
function enter(event){entered=true;$('intro').hidden=true;focusWorld();enableAudio();notify('WASD / arrows move. Shift runs. Space jumps. Flight pad ahead, on the right.');if(event?.isTrusted&&!matchMedia('(pointer:coarse)').matches)requestLook();}

$('enter').onclick=enter;
$('mapBtn').onclick=()=>{renderMap();openPanel('mapPanel')};
$('settingsBtn').onclick=()=>{applyPrefs();openPanel('settingsPanel')};
$('journalBtn').onclick=()=>{renderJournal();openPanel('journalPanel')};
$('fallbackMap').onclick=$('mapBtn').onclick;$('fallbackLab').onclick=()=>openLab();
$('recoverBtn').onclick=()=>{$('witness').hidden=true;waterLab?.hideWitness();sonarLab?.hideWitness();forestLab?.hideWitness();geoLab?.hideWitness();resLab?.hideWitness();cloudLab?.hideWitness();airLab?.hideWitness();earthLab?.hideWitness();cityLab?.hideWitness();freqLab?.hideWitness();grammarLab?.hideWitness();player=createPlayer();input.clear();tour=[];tourTarget=null;focusWorld();notify('Returned to arrival.');};
$('zoomBtn').onclick=()=>{zoom=!zoom;$('zoomBtn').setAttribute('aria-pressed',String(zoom));$('zoomBtn').textContent=zoom?'Close binoculars':'Binoculars';focusWorld();};
function download(data,name,type){const url=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('photoBtn').onclick=()=>{if(!world){notify('Photography requires the 3D renderer.');return;}try{const date=new Date().toISOString(),slot=photoSlot(siteNear(player.x,player.z),player.grounded&&!player.flight),previous=state.photos;const next=recordPrint(previous,slot,{image:world.capturePrint(),date,lighting:state.prefs.lighting});if(!next)throw Error('Invalid contact print');const a=document.createElement('a');a.href=world.capture();a.download='draxis-observation-'+Date.now()+'.png';a.click();state.photos=next;if(!saveState(storage,state)){state.photos=previous;notify('PNG requested; local gallery could not be saved.');return;}log('Photograph captured',slot==='avenue'?'Public avenue':SITES.find(s=>s.id===slot).name,date);}catch{notify('Photography could not be completed.')}};
function renderJournal(){const box=$('journalList');box.replaceChildren();if(!state.journal.length){box.textContent='No observations recorded. Survey a precinct or record a research experiment.';return;}for(const item of [...state.journal].reverse()){const a=document.createElement('article'),h=document.createElement('b'),p=document.createElement('p'),t=document.createElement('small');h.textContent=item.title;p.textContent=item.note;t.textContent=item.date;a.append(h,p,t);box.append(a);}}
$('exportJournal').onclick=()=>download(JSON.stringify({version:1,visits:state.visits,journal:state.journal,network:state.network,water:state.water,sonar:state.sonar,forest:state.forest,geology:state.geology,resonance:state.resonance,cloud:state.cloud,pressure:state.pressure,substrate:state.substrate,urban:state.urban,frequency:state.frequency,grammar:state.grammar,research:state.research,photoAssignments:Object.fromEntries(Object.entries(state.photos).map(([id,p])=>[id,{date:p.date,lighting:p.lighting}]))},null,2),'draxis-field-journal.json','application/json');
const fieldUI=createFieldUI({get:()=>state,sites:SITES,route:startTour,openPanel});
$('mapSpecimens').onclick=()=>{$('mapPanel').close();fieldUI.registry();};
$('journalGallery').onclick=()=>{$('journalPanel').close();fieldUI.gallery();};
const forgeField=createForgeFieldPanel({dialog:$('forgeFieldPanel'),list:$('forge-study-list'),openPanel,calm});
$('forgeDeepwater').onclick=()=>forgeField.open(16);
$('forgeCivic').onclick=()=>forgeField.open(11);
$('fallbackForge').onclick=()=>forgeField.open(11);
motionMedia.addEventListener?.('change',()=>forgeField.refresh());
const researchUI=createResearchUI({get:()=>state,save:next=>{state.research=next;persist();},sites:SITES,route:startTour,openPanel,download});
function showResearch(){for(const id of ['mapPanel','journalPanel','archivePanel'])if($(id).open)$(id).close();researchUI.show();}
$('researchBtn').onclick=showResearch;$('mapResearch').onclick=showResearch;$('journalResearch').onclick=showResearch;
function renderMap(){const px=x=>210+x*1.1,pz=z=>330+z*1.08;let svg='<svg viewBox="0 0 420 640" role="img" aria-label="Map of twelve paired observation precincts, arrival at bottom"><rect width="420" height="640" fill="#0e1d1e"/><path d="M210 45 V623" stroke="#879c90" stroke-width="26" fill="none"/><path d="M210 45 V623" stroke="#d0b67b" stroke-width="1.3" stroke-dasharray="9 8"/>';
 for(const s of SITES){const x=px(s.side*112),y=pz(s.z),color='#'+s.color.toString(16).padStart(6,'0');svg+='<path d="M210 '+y+' H'+x+'" stroke="#83938a" stroke-width="10"/><rect x="'+(x-61)+'" y="'+(y-32)+'" width="122" height="64" fill="'+color+'" fill-opacity=".25" stroke="'+color+'"/><text x="'+x+'" y="'+(y-5)+'" text-anchor="middle" fill="#e5e6da" font-size="12">'+s.id+' / '+s.name.split(' ')[0]+'</text><text x="'+x+'" y="'+(y+13)+'" text-anchor="middle" fill="#b9c9c3" font-size="10">'+(state.research.records[s.id]?.length===2?'COMPARED':state.research.records[s.id]?.length?'RECORDED':'ACTIVE LAB')+'</text>';}
 svg+='<circle cx="'+px(FLIGHT_PAD.x)+'" cy="'+pz(FLIGHT_PAD.z)+'" r="5" fill="#5aa9d6" stroke="#f1f3f8"/><text x="'+(px(FLIGHT_PAD.x)+11)+'" y="'+(pz(FLIGHT_PAD.z)-3)+'" fill="#c8ceda" font-size="11">FLIGHT PAD</text>';
 svg+='<circle cx="'+px(player.x)+'" cy="'+pz(player.z)+'" r="6" fill="#f6d992" stroke="#fff" stroke-width="2"/><text x="210" y="632" fill="#cbb783" text-anchor="middle" font-size="12">ARRIVAL</text></svg>';$('mapGraphic').innerHTML=svg;
 const list=$('mapSites');list.replaceChildren();for(const s of SITES){const b=document.createElement('button'),sm=document.createElement('small');b.textContent=s.id+' · '+s.name;sm.textContent=s.title+((['038','026','022','015','001','003','009','012','019','039','032','045'].includes(s.id))?' / active lab':'')+(state.visits.includes(s.id)?' / surveyed':'')+(state.research.records[s.id]?.length?' / '+state.research.records[s.id].length+' recorded':'')+(state.research.bookmarks.includes(s.id)?' / bookmarked':'');b.append(sm);b.onclick=()=>startTour(s);list.append(b);}
}
function startTour(s){waterLab?.hideWitness();sonarLab?.hideWitness();forestLab?.hideWitness();geoLab?.hideWitness();resLab?.hideWitness();cloudLab?.hideWitness();airLab?.hideWitness();earthLab?.hideWitness();cityLab?.hideWitness();freqLab?.hideWitness();grammarLab?.hideWitness();if($('mapPanel').open)$('mapPanel').close();if(!world){selectedSite=s;if(s.id==='038')openLab();else if(s.id==='026')waterLab.show();else if(s.id==='022')sonarLab.show();else if(s.id==='015')forestLab.show();else if(s.id==='001')geoLab.show();else if(s.id==='003')resLab.show();else if(s.id==='009')cloudLab.show();else if(s.id==='012')airLab.show();else if(s.id==='019')earthLab.show();else if(s.id==='039')cityLab.show();else if(s.id==='032')freqLab.show();else if(s.id==='045')grammarLab.show();else openSurvey(s);return;}// A map-guided walk explicitly returns flight/jump to a valid ground route.
 if(player.flight||!player.grounded){
   const safe=world.canOccupy(player.x,floorHeight(player.x,player.z),player.z)?{x:player.x,z:player.z}:player.lastSafe;
   settlePlayer(player,safe.x,safe.z);
 }
 input.clear();tour=tourWaypoints(player.x,player.z,s);tourTarget=s;notify('Guided walk to '+s.name+'. Press a movement key to take control.');$('world').focus();}
$('cancelTour').onclick=()=>{tour=[];tourTarget=null;$('mapPanel').close();notify('Guided walk cancelled.');};
const SURVEY_NOTES={
 '001':['Exposed strata and heavy sample rigs','A continent is not merely the surface on which something lives. It can be the material a terraforming function acts upon.'],
 '003':['Segmented seismic apparatus','The position and stability of the test substrate matter as much as the visible mass. How would a fracture propagate through an occupied landscape?'],
 '009':['Pressure masts and moisture sampling volume','Water is a distribution problem. A change in where rain falls can affect every dependent system beneath it.'],
 '012':['Isolated atmospheric instrumentation','Weather is not just a backdrop. Changes in pressure and circulation can reorganize the conditions that life depends upon.'],
 '015':['Separated cultivation lanes','A forest is a system of dependencies. What is lost when the biological conditions that supported an existing ecology are replaced?'],
 '019':['Processing conduits and isolated substrate beds','The same ground may have a different ecological function after its material has been rewritten. Compare the premise, not an invented outcome.'],
 '022':['Basin ribs and hydrographic references','Depth is an environmental condition, not just a distance. Changes below the visible surface may alter the systems above it.'],
 '026':['Water storage markers and isolated reservoirs','Water that remains present but inaccessible can be as consequential as water that has vanished.'],
 '039':['Fixed skyline and isolated architectural surfaces','A city is both a physical structure and a network of uses. More structure does not necessarily mean more habitable space.'],
 '032':['Isolated communications apparatus','A signal links separated systems. The apparatus shown is a survey fixture; orbital proximity and specimen form remain unrepresented.'],
 '045':['Separated signal and language work areas','A command can fail without a structure being physically destroyed. The proposed research question concerns communication, not a demonstrated power.']
};
 function openSurvey(s){selectedSite=s;$('surveyTitle').textContent=s.name+' / '+s.title;const body=$('surveyBody');body.replaceChildren();const note=SURVEY_NOTES[s.id]||['Electrical distribution test bed','The civic network can be inspected from the elevated gallery.'];for(const [label,value] of [['Catalog',s.id+' · '+s.family+' precinct'],['Visible apparatus',note[0]],['Research question',note[1]],['Access boundary','Architectural survey only. No living specimen, approved anatomy or specimen-specific demonstration is present. Apparatus and reserve layout are proposed design, not canonical history.']]){const block=document.createElement('div');block.className='evidence-block';const b=document.createElement('b'),p=document.createElement('p');b.textContent=label;p.textContent=value;block.append(b,p);body.append(block);}openPanel('surveyPanel');}
 $('archiveBtn').onclick=()=>{$('mapPanel').close();$('archiveProgress').textContent=state.visits.length+' of 12 architectural precincts surveyed. '+(state.visits.includes('038')?'Civic test bed visited.':'Civic test bed not yet visited.');openPanel('archivePanel');};
 $('archiveCity').onclick=()=>{$('archivePanel').close();startTour(SITES.find(s=>s.id==='038'));};
 $('archiveWater').onclick=()=>{$('archivePanel').close();startTour(SITES.find(s=>s.id==='026'));};
 $('archiveSonar').onclick=()=>{$('archivePanel').close();startTour(SITES.find(s=>s.id==='022'));};
 $('archiveForest').onclick=()=>{$('archivePanel').close();startTour(SITES.find(s=>s.id==='015'));};
 $('archiveGeology').onclick=()=>{$('archivePanel').close();startTour(SITES.find(s=>s.id==='001'));};
 $('archiveGrammar').onclick=()=>{$('archivePanel').close();startTour(SITES.find(s=>s.id==='045'));};
 $('archiveFrequency').onclick=()=>{$('archivePanel').close();startTour(SITES.find(s=>s.id==='032'));};
 $('archiveCityGrowth').onclick=()=>{$('archivePanel').close();startTour(SITES.find(s=>s.id==='039'));};
 $('archiveEarth').onclick=()=>{$('archivePanel').close();startTour(SITES.find(s=>s.id==='019'));};
 $('archiveAir').onclick=()=>{$('archivePanel').close();startTour(SITES.find(s=>s.id==='012'));};
 $('archiveCloud').onclick=()=>{$('archivePanel').close();startTour(SITES.find(s=>s.id==='009'));};
 $('archiveResonance').onclick=()=>{$('archivePanel').close();startTour(SITES.find(s=>s.id==='003'));};
$('surveyRecord').onclick=()=>{if(selectedSite)log(selectedSite.name,'Architectural survey of '+selectedSite.title+'; specimen not present.');$('surveyPanel').close();};
function interact(){
 if(player.flight){player.landing=true;input.clear();notify('Descending to the public route. Move to cancel landing.');focusWorld();return;}
 if(world&&player.grounded&&padDistance(player)<4.5){if(launchPlayer(player)){tour=[];tourTarget=null;notify('Flight enabled. Look up + forward, or hold Space to climb. Ctrl / C descends.');focusWorld();}return;}
 const s=siteNear(player.x,player.z);if(s){visit(s);if(s.id==='038')openLab();else if(s.id==='026')waterLab.show();else if(s.id==='022')sonarLab.show();else if(s.id==='015')forestLab.show();else if(s.id==='001')geoLab.show();else if(s.id==='003')resLab.show();else if(s.id==='009')cloudLab.show();else if(s.id==='012')airLab.show();else if(s.id==='019')earthLab.show();else if(s.id==='039')cityLab.show();else if(s.id==='032')freqLab.show();else if(s.id==='045')grammarLab.show();else openSurvey(s);}else{$('mapBtn').click();}}
$('interact').onclick=interact;
for(let i=0;i<NAMES.length;i++){const o=document.createElement('option');o.value=i;o.textContent=NAMES[i];$('district').append(o);}
function openLab(){renderLab();openPanel('labPanel');}
function renderLab(){const n=state.network,s=result,i=n.selected;$('district').value=i;$('capacity').value=n.capacity;$('demand').value=n.demands[i];$('capacityVal').textContent=n.capacity+' units';$('demandVal').textContent=n.demands[i]+' units';$('service').checked=n.services[i];
 $('labStats').innerHTML='<div><strong>'+visible.filter(Boolean).length+' / 12</strong>Districts illuminated</div><div><strong>'+s.used+' / '+n.capacity+'</strong>Allocated / supply</div><div><strong>'+s.requested+'</strong>Requested</div><div><strong>'+ (n.mode?'South':'North')+'</strong>Feeder topology</div>';
 const pos=i=>({x:78+(i%3)*122,y:46+Math.floor(i/3)*66});
 let svg='<svg viewBox="0 0 400 290" role="img" aria-label="Electrical topology; illuminated nodes indicate allocated service"><rect width="400" height="290" fill="#0d191a"/>';
 for(const [a,b] of s.links){const u=pos(a),v=pos(b);svg+='<path d="M'+u.x+' '+u.y+' V'+v.y+' H'+v.x+'" stroke="'+(visible.some(Boolean)?'#8ad9dd':'#527071')+'" stroke-width="3" fill="none"/>';}
 for(let j=0;j<12;j++){const q=pos(j);svg+='<g><rect x="'+(q.x-48)+'" y="'+(q.y-22)+'" width="96" height="44" rx="2" fill="'+(visible[j]?'#bda56b':'#233b3b')+'" stroke="'+(j===i?'#f4f0c5':'#77938a')+'" stroke-width="'+(j===i?2:1)+'"/><text x="'+q.x+'" y="'+(q.y-3)+'" text-anchor="middle" fill="'+(visible[j]?'#182322':'#e1e9dc')+'" font-size="11">'+NAMES[j]+'</text><text x="'+q.x+'" y="'+(q.y+12)+'" text-anchor="middle" fill="'+(visible[j]?'#182322':'#a8c6bb')+'" font-size="10">'+(j===s.root?'FEEDER / ':'')+(visible[j]?'ON':'OFF')+'</text></g>';}
 $('networkMap').innerHTML=svg+'</svg>';
 const dark=NAMES.filter((_,j)=>!visible[j]);$('consequence').textContent=dark.length?'Present but unserved in this analogue: '+dark.join(', ')+'. Buildings remain physically intact.':'Every district is illuminated in this analogue.';
 const path=routeTo(n,i).map(k=>NAMES[k]).join(' → ');$('dependency').textContent=NAMES[i]+': '+(n.services[i]?'service requested':'service not requested')+' · '+n.demands[i]+' units. '+(visible[i]?'Currently illuminated. ':'Currently dark. ')+'Transmission path: '+path+'. Consumer allocation is separate from transmission connectivity.';
 $('record').disabled=!!transition;$('route').disabled=!!transition;$('witnessTransfer').disabled=!!transition||!world||siteNear(player.x,player.z)?.id!=='038';$('resetLab').disabled=!!transition;$('compare').disabled=!before;
 if(!transition)$('labStatus').textContent='Test bed stable. Change load or reconfigure the feeder.';
}
function changeNetwork(mutate){if(transition){transition=null;visible=[...result.powered];}if(witnessData){witnessData=null;$('witness').hidden=true;}before={network:structuredClone(state.network),result};mutate(state.network);result=solve(state.network);visible=[...result.powered];world?.network(result,visible);persist();renderLab();}
$('district').onchange=e=>changeNetwork(n=>n.selected=+e.target.value);
$('capacity').oninput=e=>changeNetwork(n=>n.capacity=+e.target.value);
$('demand').oninput=e=>changeNetwork(n=>n.demands[n.selected]=+e.target.value);
$('service').onchange=e=>changeNetwork(n=>n.services[n.selected]=e.target.checked);
function beginTransfer(witness=false){
 if(transition)return;
 before={network:structuredClone(state.network),result};
 state.network.mode=1-state.network.mode;result=solve(state.network);persist();$('comparison').hidden=true;
 if(witness){$('witnessRecord').textContent='Record this transfer';witnessData={before:before.result,after:result,mode:state.network.mode,capacity:state.network.capacity,finished:false};$('labPanel').close();$('witness').hidden=false;$('witnessRecord').disabled=true;input.clear();tour=[];tourTarget=null;player.yaw=Math.PI/2;player.pitch=-.16;}
 if(calm()){visible=[...result.powered];world?.network(result,visible);renderLab();if(witnessData&&witness){witnessData.finished=true;updateWitness('complete');}notify('Network reconfigured.');return;}
 transition={time:0,index:0,order:result.order.filter(i=>result.powered[i]),delay:witness?1.15:.19,witness};
 visible=Array(12).fill(false);world?.network(result,visible);renderLab();$('labStatus').textContent='Feeder isolated. City is dark; restoring service in transmission order.';
 if(witness)updateWitness('isolated');
}
 $('route').onclick=()=>beginTransfer(false);
 $('witnessTransfer').onclick=()=>{const s=siteNear(player.x,player.z);if(world&&s?.id==='038')beginTransfer(true);else notify('Walk to the civic gallery to observe the transfer.');};
 function updateWitness(phase){if(!witnessData)return;const finished=phase==='complete',count=visible.filter(Boolean).length;const dark=NAMES.filter((_,i)=>!visible[i]);
 $('witnessPhase').textContent=finished?'TRANSFER COMPLETE':phase==='isolated'?'FEEDER ISOLATED':'SERVICE RESTORATION';
 $('witnessTitle').textContent=finished?'The buildings are still there.':phase==='isolated'?'A city without service.':'Service returns in sequence.';
 $('witnessCount').textContent=count+' / 12';
 const cells=$('witnessCells');cells.replaceChildren();for(let i=0;i<12;i++){const c=document.createElement('span');c.className=visible[i]?'energized':'';cells.append(c);}
 $('witnessCaption').textContent=finished?'The same city. '+count+' districts with allocated service.':phase==='isolated'?'All model consumers are temporarily dark.':'Allocated services are returning in feeder order.';
 $('witnessDetail').textContent=finished?(dark.length?'Unserved in this model: '+dark.join(', ')+'.':'All requested services are illuminated.'):'Fictional test network; no inhabited district or real infrastructure is affected.';
 $('witnessRecord').disabled=!finished;
 }
 $('dismissWitness').onclick=()=>{$('witness').hidden=true;};
 $('witnessConsole').onclick=()=>{$('witness').hidden=true;if(siteNear(player.x,player.z)?.id==='038')openLab();else notify('Return to the civic gallery to operate the console.');};
 $('witnessRecord').onclick=()=>{if(!witnessData?.finished)return;recordLab('038','Civic transfer witness',witnessData.before.count+' districts before; '+witnessData.after.count+' after, '+witnessData.after.used+' of '+witnessData.capacity+' units allocated. Isolated analogue.');$('witnessRecord').disabled=true;$('witnessRecord').textContent='Transfer recorded';};
$('resetLab').onclick=()=>{if(transition)return;before={network:structuredClone(state.network),result};state.network=initialNetwork();result=solve(state.network);visible=[...result.powered];world?.network(result,visible);persist();renderLab();$('comparison').hidden=true;};
$('compare').onclick=()=>{if(!before)return;const old=before.result;const changed=NAMES.filter((_,i)=>old.powered[i]!==result.powered[i]);$('comparison').hidden=false;$('comparison').textContent='Previous: '+old.count+' districts, '+old.used+' units, '+(before.network.mode?'south':'north')+' feeder. Current: '+result.count+' districts, '+result.used+' units, '+(state.network.mode?'south':'north')+' feeder. Changed consumer states: '+(changed.join(', ')||'none')+'.';};
$('record').onclick=()=>{if(transition)return;recordLab('038','Gridsaint network analogue',(state.network.mode?'South':'North')+' feeder; '+result.count+' of 12 districts allocated, '+result.used+' of '+state.network.capacity+' units; selected '+NAMES[state.network.selected]+'. No living specimen depicted.');};
function updateNetwork(dt){
 if(!transition)return;
 // If low-stimulation is enabled mid-transfer, restore immediately.
 const immediate=calm();transition.time+=dt;if(!immediate&&transition.time<transition.delay)return;transition.time=0;
 const i=transition.order[transition.index++];if(i!==undefined)visible[i]=true;
 const finished=immediate||transition.index>=transition.order.length,witness=transition.witness;
 if(finished){transition=null;visible=[...result.powered];notify('Electrical topology reconfigured.');}
 world?.network(result,visible);
 if(witness&&witnessData){if(finished)witnessData.finished=true;updateWitness(finished?'complete':'restoring');}
 if($('labPanel').open||finished){renderLab();if(transition)$('labStatus').textContent='Restoring service · '+visible.filter(Boolean).length+' districts illuminated.';}
}
function moveTour(dx,dz){
 const nx=player.x+dx,nz=player.z+dz;
 if(canWalk(nx,player.z))player.x=nx;
 if(canWalk(player.x,nz))player.z=nz;
 settlePlayer(player);
}
const stopTour=()=>{tour=[];tourTarget=null;};
function simulate(dt){
 updateNetwork(dt);waterLab?.update(dt);sonarLab?.update(dt);forestLab?.update(dt);geoLab?.update(dt);resLab?.update(dt);cloudLab?.update(dt);airLab?.update(dt);earthLab?.update(dt);cityLab?.update(dt);freqLab?.update(dt);grammarLab?.update(dt);if(!entered||activePanel())return;
 if(tour.length){
   const w=tour[0],dx=w.x-player.x,dz=w.z-player.z,d=Math.hypot(dx,dz);
   if(d<.3){settlePlayer(player,w.x,w.z);tour.shift();if(!tour.length&&tourTarget){player.yaw=-tourTarget.side*Math.PI/2;player.pitch=tourTarget.id==='038'?-.13:tourTarget.id==='026'?-.12:tourTarget.id==='022'?-.20:tourTarget.id==='015'?-.18:tourTarget.id==='001'?-.36:tourTarget.id==='003'?-.24:.1;visit(tourTarget);notify('Arrived · '+tourTarget.name);tourTarget=null;}}
   else{const step=Math.min(d,35*dt);player.yaw=Math.atan2(-dx,-dz);moveTour(dx/d*step,dz/d*step);}
   return;
 }
 const down=a=>input.down(a);
 const turn=Number(down('lookLeft'))-Number(down('lookRight')),tilt=Number(down('lookUp'))-Number(down('lookDown'));
 player.yaw+=turn*dt*110*Math.PI/180;
 player.pitch=Math.max(-1.5,Math.min(1.5,player.pitch+tilt*dt*110*Math.PI/180));
 // QA only (?qa=1): walk toward a target through the real input and physics, so walkable bounds and
 // collision are exercised exactly as a visitor would meet them.
 if(qaMode&&qaWalk){const dx=qaWalk.x-player.x,dz=qaWalk.z-player.z;if(Math.hypot(dx,dz)<.8||performance.now()>qaWalk.until){input.release('qa');qaWalk.done=true;qaWalk=null;}else{player.yaw=Math.atan2(-dx,-dz);input.press('qa','forward');}}
 const ev=stepPlayer(player,{forward:down('forward'),back:down('back'),left:down('left'),right:down('right'),run:down('run'),ascend:down('jump'),descend:down('descend'),jumpPress:input.consume('jump')},dt,world?.canOccupy,{autoPad:!!world});
 if(ev.launched)notify('Flight enabled. W follows your view. Space climbs; Ctrl / C descends.');
 if(ev.landed)notify('Landed. Walking controls restored.');
 if(ev.blockedLanding)notify('A structure blocks the descent. Move into clear air, then descend.');
 const s=siteNear(player.x,player.z);if(s&&!player.flight&&player.grounded)visit(s);
}
function locationUI(now){
 if(now-uiClock<100)return;uiClock=now;
 const s=siteNear(player.x,player.z),near=padDistance(player)<4.5;
 const label=player.flight?'Aerial survey':s?s.name:near?'Arrival flight pad':'Arrival and archive avenue';
 if(label!==lastLocation){const loc=$('location');loc.querySelector('b').textContent=label;loc.querySelector('span').textContent=player.flight?'Space climb / Ctrl or C descend · W follows view':s?s.title+' · '+(s.id==='038'?'Network analogue online':s.id==='026'?'Water-budget analogue online':s.id==='022'?'Sounding instrument online':s.id==='015'?'Ecology experiment online':s.id==='001'?'Geological test bed online':s.id==='003'?'Resonance instrument online':s.id==='009'?'Atmospheric instrument online':s.id==='012'?'Pressure instrument online':s.id==='019'?'Substrate instrument online':s.id==='039'?'Urban instrument online':s.id==='032'?'Signal instrument online':s.id==='045'?'Grammar instrument online':'Specimen unavailable'):near?'Step onto the illuminated pad to launch.':'Public survey paths / twelve precincts';
 $('contextText').textContent=player.flight?'Flight active':s?s.id+' · '+s.title:near?'Aerial survey / launch pad':'Explore the reserve';
 $('interact').textContent=player.flight?'Land here':s?s.id==='038'?'Open electrical lab':s.id==='026'?'Open water laboratory':s.id==='022'?'Open hydrographic lab':s.id==='015'?'Open ecology lab':s.id==='001'?'Open geology lab':s.id==='003'?'Open resonance lab':s.id==='009'?'Open atmospheric lab':s.id==='012'?'Open pressure lab':s.id==='019'?'Open substrate lab':s.id==='039'?'Open urban lab':s.id==='032'?'Open signal lab':s.id==='045'?'Open grammar lab':'Inspect precinct':near?'Activate flight pad':'Open map';lastLocation=label;}
 $('flightStatus').textContent=player.flight?'FLIGHT · '+Math.round(player.y)+' m altitude':player.grounded?(input.down('run')?'SPRINT':'WALK'):'AIR · '+(player.airJumps?'2/2 jumps':'1/2 jumps');
 $('coord').textContent=Math.round(player.x)+' E / '+Math.round(-player.z)+' N · meters';$('visits').textContent=state.visits.length+' / 12 bays surveyed';
 if(noticeUntil&&now>noticeUntil){$('notice').textContent='';noticeUntil=0;}
 if(audio&&voice){const d=Math.hypot(player.x-GRIDSAINT_POSITION.x,MOVEMENT.eye+player.y-GRIDSAINT_POSITION.y,player.z-GRIDSAINT_POSITION.z);voice.setLevel(state.prefs.sound?d:Infinity,visible.filter(Boolean).length/12);const arcs=world?.readGridsaint?.()?.arcsFired??0;if(arcs>lastArcs&&state.prefs.sound)voice.crackle();lastArcs=arcs;}
}
function frame(now){
 const delta=last?Math.min(.25,Math.max(0,(now-last)/1000)):0;last=now;stepCarry=Math.min(.25,stepCarry+delta);
 while(stepCarry+1e-9>=1/60){simulate(1/60);stepCarry-=1/60;}
 if(world){world.camera.position.set(player.x,MOVEMENT.eye+player.y,player.z);world.camera.rotation.set(player.pitch,player.yaw,0,'YXZ');const fov=zoom?26:67;if(world.camera.fov!==fov){world.camera.fov=fov;world.camera.updateProjectionMatrix();}world.render(now);
 if(qaMode){const r=world.renderer.info;if(!canvas.dataset.residents)canvas.dataset.residents=JSON.stringify(world.readResidents());canvas.dataset.gridsaint=JSON.stringify(world.readGridsaint());canvas.dataset.waterGeometry=JSON.stringify(world.readWaterGeometry());canvas.dataset.sonarGeometry=JSON.stringify(world.readSonarGeometry());canvas.dataset.forestGeometry=JSON.stringify(world.readForestGeometry());canvas.dataset.geologyGeometry=JSON.stringify(world.readGeologyGeometry());canvas.dataset.resonanceGeometry=JSON.stringify(world.readResonanceGeometry());canvas.dataset.cloudGeometry=JSON.stringify(world.readCloudGeometry());canvas.dataset.pressureGeometry=JSON.stringify(world.readPressureGeometry());canvas.dataset.substrateGeometry=JSON.stringify(world.readSubstrateGeometry());canvas.dataset.urbanGeometry=JSON.stringify(world.readUrbanGeometry());canvas.dataset.frequencyGeometry=JSON.stringify(world.readFrequencyGeometry());canvas.dataset.grammarGeometry=JSON.stringify(world.readGrammarGeometry());document.getElementById('world').dataset.player=JSON.stringify({...player,pointerLocked:document.pointerLockElement===canvas});if(now-uiClock>=100)document.getElementById('world').dataset.render=JSON.stringify({calls:r.render.calls,triangles:r.render.triangles,geometries:r.memory.geometries,textures:r.memory.textures});}}
 locationUI(now);requestAnimationFrame(frame);
}
function textControl(target){return target instanceof Element&&!!target.closest('input,select,textarea,[contenteditable="true"]');}
function semanticControl(target){return target instanceof Element&&!!target.closest('button,a,[role="button"],[role="link"]');}
const moveActions=new Set(['forward','back','left','right','lookLeft','lookRight','lookUp','lookDown','run','jump','descend']);
function handleEdge(a){
 if(a==='interact')interact();else if(a==='map')$('mapBtn').click();else if(a==='journal')$('journalBtn').click();else if(a==='settings')$('settingsBtn').click();
 if(a!=='jump')input.consume(a);
}
window.addEventListener('keydown',e=>{
 if(!entered||activePanel()||textControl(e.target)||e.metaKey||e.altKey)return;
 const code=keyCode(e),a=BINDINGS[code];if(!a)return;
 if((code==='Space'||code==='Enter')&&semanticControl(e.target))return;
 e.preventDefault();
 if(input.press('key:'+code,a,e.repeat)){if(moveActions.has(a))stopTour();if(EDGE_ACTIONS.has(a))handleEdge(a);}
});
window.addEventListener('keyup',e=>input.release('key:'+keyCode(e)));
window.addEventListener('blur',()=>{input.clear();drag=null;});
document.addEventListener('visibilitychange',()=>{input.clear();drag=null;last=0;stepCarry=0;if(document.hidden)stopTour();});
let drag=null,dragMoved=false;const canvas=$('world');
function requestLook(){
 if(!entered||activePanel()||!world||matchMedia('(pointer:coarse)').matches||document.pointerLockElement===canvas)return;
 focusWorld();
 try{const request=canvas.requestPointerLock?.();request?.catch?.(()=>{});}catch{}
}
function applyLook(dx,dy){const scale=.0022*state.prefs.sensitivity/3;player.yaw-=dx*scale;player.pitch=Math.max(-1.5,Math.min(1.5,player.pitch-dy*scale));stopTour();}
canvas.addEventListener('pointerdown',e=>{if(!entered||activePanel()||document.pointerLockElement===canvas||e.button!==0)return;focusWorld();drag={id:e.pointerId,x:e.clientX,y:e.clientY};dragMoved=false;canvas.setPointerCapture?.(e.pointerId);});
canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(dx||dy){dragMoved=true;applyLook(dx,dy);}drag.x=e.clientX;drag.y=e.clientY;});
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>drag=null);
canvas.addEventListener('click',e=>{if(!dragMoved&&e.pointerType!=='touch')requestLook();dragMoved=false;});
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas&&!activePanel())applyLook(e.movementX,e.movementY);});
document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement!==canvas){input.clear();drag=null;} $('lookStatus').textContent=document.pointerLockElement===canvas?'Mouse look · Esc releases':'Click world to mouse-look';});
document.addEventListener('pointerlockerror',()=>{$('lookStatus').textContent='Drag to look · Q/E turn';});
for(const b of document.querySelectorAll('[data-action]')){
 const a=b.dataset.action;const press=source=>{if(!entered||activePanel())return;if(input.press(source,a)){stopTour();if(EDGE_ACTIONS.has(a))handleEdge(a);}};
 b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture?.(e.pointerId);press('touch:'+e.pointerId);});
 for(const name of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(name,e=>input.release('touch:'+e.pointerId));
 b.addEventListener('keydown',e=>{if((e.code==='Space'||e.code==='Enter')&&!e.repeat){e.preventDefault();e.stopPropagation();press('button:'+a);}});
 b.addEventListener('keyup',e=>{if(e.code==='Space'||e.code==='Enter'){e.stopPropagation();input.release('button:'+a);}});
 b.addEventListener('blur',()=>input.release('button:'+a));
}
function failRenderer(){renderFailure=true;world=null;$('fallback').hidden=false;notify('3D unavailable. The map and research experiments remain usable.');}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();failRenderer();});canvas.addEventListener('webglcontextrestored',()=>location.reload());
waterLab=createWaterLab({
 get:()=>state.water,save:next=>{state.water=next;persist();},getWorld:()=>world,openPanel,
 canWitness:()=>!!world&&player.grounded&&!player.flight&&player.x>=47&&siteNear(player.x,player.z)?.id==='026',
 faceGallery:()=>{resLab?.hideWitness();cloudLab?.hideWitness();airLab?.hideWitness();earthLab?.hideWitness();cityLab?.hideWitness();freqLab?.hideWitness();grammarLab?.hideWitness();geoLab?.hideWitness();forestLab?.hideWitness();sonarLab?.hideWitness();input.clear();stopTour();player.vx=player.vz=0;player.yaw=-Math.PI/2;player.pitch=-.12;$('witness').hidden=true;if(zoom){zoom=false;$('zoomBtn').textContent='Binoculars';$('zoomBtn').setAttribute('aria-pressed','false');}},
 calm,notify,record:(title,note)=>recordLab('026',title,note)
});
sonarLab=createSonarLab({
 get:()=>state.sonar,save:next=>{state.sonar=next;persist();},getWorld:()=>world,openPanel,
 canWitness:()=>!!world&&player.grounded&&!player.flight&&player.x<=-47&&siteNear(player.x,player.z)?.id==='022',
 faceGallery:()=>{resLab?.hideWitness();cloudLab?.hideWitness();airLab?.hideWitness();earthLab?.hideWitness();cityLab?.hideWitness();freqLab?.hideWitness();grammarLab?.hideWitness();geoLab?.hideWitness();forestLab?.hideWitness();waterLab?.hideWitness();$('witness').hidden=true;input.clear();stopTour();player.vx=player.vz=0;player.yaw=Math.PI/2;player.pitch=-.20;if(zoom){zoom=false;$('zoomBtn').textContent='Binoculars';$('zoomBtn').setAttribute('aria-pressed','false');}},
 calm,notify,record:(title,note)=>recordLab('022',title,note)
});
forestLab=createForestLab({
 get:()=>state.forest,save:next=>{state.forest=next;persist();},getWorld:()=>world,openPanel,
 canWitness:()=>!!world&&player.grounded&&!player.flight&&player.x<=-47&&siteNear(player.x,player.z)?.id==='015',
 faceGallery:()=>{resLab?.hideWitness();cloudLab?.hideWitness();airLab?.hideWitness();earthLab?.hideWitness();cityLab?.hideWitness();freqLab?.hideWitness();grammarLab?.hideWitness();geoLab?.hideWitness();waterLab?.hideWitness();sonarLab?.hideWitness();$('witness').hidden=true;input.clear();stopTour();player.vx=player.vz=0;player.yaw=Math.PI/2;player.pitch=-.18;if(zoom){zoom=false;$('zoomBtn').textContent='Binoculars';$('zoomBtn').setAttribute('aria-pressed','false');}},
 calm,notify,record:(title,note)=>recordLab('015',title,note)
});
geoLab=createGeologyLab({
 get:()=>state.geology,save:next=>{state.geology=next;persist();},getWorld:()=>world,openPanel,
 canWitness:()=>!!world&&player.grounded&&!player.flight&&player.x<=-47&&siteNear(player.x,player.z)?.id==='001',
 faceGallery:()=>{resLab?.hideWitness();cloudLab?.hideWitness();airLab?.hideWitness();earthLab?.hideWitness();cityLab?.hideWitness();freqLab?.hideWitness();grammarLab?.hideWitness();waterLab?.hideWitness();sonarLab?.hideWitness();forestLab?.hideWitness();$('witness').hidden=true;input.clear();stopTour();player.vx=player.vz=0;player.yaw=Math.PI/2;player.pitch=-.36;if(zoom){zoom=false;$('zoomBtn').textContent='Binoculars';$('zoomBtn').setAttribute('aria-pressed','false');}},
 calm,notify,record:(title,note)=>recordLab('001',title,note)
});
resLab=createResonanceLab({
 get:()=>state.resonance,save:next=>{state.resonance=next;persist();},getWorld:()=>world,openPanel,
 canWitness:()=>!!world&&player.grounded&&!player.flight&&player.x>=47&&siteNear(player.x,player.z)?.id==='003',
 faceGallery:()=>{cloudLab?.hideWitness();airLab?.hideWitness();earthLab?.hideWitness();cityLab?.hideWitness();freqLab?.hideWitness();grammarLab?.hideWitness();waterLab?.hideWitness();sonarLab?.hideWitness();forestLab?.hideWitness();geoLab?.hideWitness();$('witness').hidden=true;input.clear();stopTour();player.vx=player.vz=0;player.yaw=-Math.PI/2;player.pitch=-.24;if(zoom){zoom=false;$('zoomBtn').textContent='Binoculars';$('zoomBtn').setAttribute('aria-pressed','false');}},
 calm,notify,record:(title,note)=>recordLab('003',title,note)
});
cloudLab=createCloudLab({
 get:()=>state.cloud,save:next=>{state.cloud=next;persist();},getWorld:()=>world,openPanel,
 canWitness:()=>!!world&&player.grounded&&!player.flight&&player.x<=-47&&siteNear(player.x,player.z)?.id==='009',
 faceGallery:()=>{airLab?.hideWitness();earthLab?.hideWitness();cityLab?.hideWitness();freqLab?.hideWitness();grammarLab?.hideWitness();resLab?.hideWitness();geoLab?.hideWitness();forestLab?.hideWitness();waterLab?.hideWitness();sonarLab?.hideWitness();$('witness').hidden=true;input.clear();stopTour();player.vx=player.vz=0;player.yaw=Math.PI/2;player.pitch=.08;if(zoom){zoom=false;$('zoomBtn').textContent='Binoculars';$('zoomBtn').setAttribute('aria-pressed','false');}},
 calm,notify,record:(title,note)=>recordLab('009',title,note)
});
airLab=createPressureLab({
 get:()=>state.pressure,save:next=>{state.pressure=next;persist();},getWorld:()=>world,openPanel,
 canWitness:()=>!!world&&player.grounded&&!player.flight&&player.x>=47&&siteNear(player.x,player.z)?.id==='012',
 faceGallery:()=>{earthLab?.hideWitness();cityLab?.hideWitness();freqLab?.hideWitness();grammarLab?.hideWitness();cloudLab?.hideWitness();resLab?.hideWitness();geoLab?.hideWitness();forestLab?.hideWitness();waterLab?.hideWitness();sonarLab?.hideWitness();$('witness').hidden=true;input.clear();stopTour();player.vx=player.vz=0;player.yaw=-Math.PI/2;player.pitch=.03;if(zoom){zoom=false;$('zoomBtn').textContent='Binoculars';$('zoomBtn').setAttribute('aria-pressed','false');}},
 calm,notify,record:(title,note)=>recordLab('012',title,note)
});
earthLab=createSubstrateLab({
 get:()=>state.substrate,save:next=>{state.substrate=next;persist();},getWorld:()=>world,openPanel,
 canWitness:()=>!!world&&player.grounded&&!player.flight&&player.x>=47&&siteNear(player.x,player.z)?.id==='019',
 faceGallery:()=>{cityLab?.hideWitness();freqLab?.hideWitness();grammarLab?.hideWitness();airLab?.hideWitness();cloudLab?.hideWitness();resLab?.hideWitness();geoLab?.hideWitness();forestLab?.hideWitness();waterLab?.hideWitness();sonarLab?.hideWitness();$('witness').hidden=true;input.clear();stopTour();player.vx=player.vz=0;player.yaw=-Math.PI/2;player.pitch=-.09;if(zoom){zoom=false;$('zoomBtn').textContent='Binoculars';$('zoomBtn').setAttribute('aria-pressed','false');}},
 calm,notify,record:(title,note)=>recordLab('019',title,note)
});
cityLab=createUrbanLab({
 get:()=>state.urban,save:next=>{state.urban=next;persist();},getWorld:()=>world,openPanel,
 canWitness:()=>!!world&&player.grounded&&!player.flight&&player.x>=47&&siteNear(player.x,player.z)?.id==='039',
 faceGallery:()=>{freqLab?.hideWitness();grammarLab?.hideWitness();earthLab?.hideWitness();airLab?.hideWitness();cloudLab?.hideWitness();resLab?.hideWitness();geoLab?.hideWitness();forestLab?.hideWitness();waterLab?.hideWitness();sonarLab?.hideWitness();$('witness').hidden=true;input.clear();stopTour();player.vx=player.vz=0;player.yaw=-Math.PI/2;player.pitch=-.43;if(zoom){zoom=false;$('zoomBtn').textContent='Binoculars';$('zoomBtn').setAttribute('aria-pressed','false');}},
 calm,notify,record:(title,note)=>recordLab('039',title,note)
});
freqLab=createFrequencyLab({
 get:()=>state.frequency,save:next=>{state.frequency=next;persist();},getWorld:()=>world,openPanel,
 canWitness:()=>!!world&&player.grounded&&!player.flight&&player.x<=-47&&siteNear(player.x,player.z)?.id==='032',
 faceGallery:()=>{grammarLab?.hideWitness();cityLab?.hideWitness();earthLab?.hideWitness();airLab?.hideWitness();cloudLab?.hideWitness();resLab?.hideWitness();geoLab?.hideWitness();forestLab?.hideWitness();waterLab?.hideWitness();sonarLab?.hideWitness();$('witness').hidden=true;input.clear();stopTour();player.vx=player.vz=0;player.yaw=Math.PI/2;player.pitch=.02;if(zoom){zoom=false;$('zoomBtn').textContent='Binoculars';$('zoomBtn').setAttribute('aria-pressed','false');}},
 calm,notify,record:(title,note)=>recordLab('032',title,note)
});
grammarLab=createGrammarLab({
 get:()=>state.grammar,save:next=>{state.grammar=next;persist();},getWorld:()=>world,openPanel,
 canWitness:()=>!!world&&player.grounded&&!player.flight&&player.x>=47&&siteNear(player.x,player.z)?.id==='045',
 faceGallery:()=>{freqLab?.hideWitness();cityLab?.hideWitness();earthLab?.hideWitness();airLab?.hideWitness();cloudLab?.hideWitness();resLab?.hideWitness();geoLab?.hideWitness();forestLab?.hideWitness();waterLab?.hideWitness();sonarLab?.hideWitness();$('witness').hidden=true;input.clear();stopTour();player.vx=player.vz=0;player.yaw=-Math.PI/2-.13;player.pitch=-.05;if(zoom){zoom=false;$('zoomBtn').textContent='Binoculars';$('zoomBtn').setAttribute('aria-pressed','false');}},
 calm,notify,record:(title,note)=>recordLab('045',title,note)
});
try{const module=await import('./world.js');world=module.createWorld(canvas);world.network(result,visible);waterLab.syncGeometry();sonarLab.syncGeometry();forestLab.syncGeometry();geoLab.syncGeometry();resLab.syncGeometry();cloudLab.syncGeometry();airLab.syncGeometry();earthLab.syncGeometry();cityLab.syncGeometry();freqLab.syncGeometry();grammarLab.syncGeometry();window.addEventListener('resize',()=>world?.resize());}catch(e){console.warn('3D initialization unavailable',e.message);failRenderer();}
applyPrefs();renderLab();locationUI(performance.now()+200);requestAnimationFrame(frame);
