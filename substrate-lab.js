import {SUBSTRATE,BED_POSITIONS,FEED_NAMES,initialSubstrate,sanitizeSubstrate,substrateTotals,substrateRest,suitability,recipeName,gradeName,moistureName,simulateSubstrate} from './substrate.js';
const $=id=>document.getElementById(id);
export function createSubstrateLab({get,save,getWorld,openPanel,canWitness,faceGallery,calm,notify,record}){
 let running=null,recorded=false;
 const rows=[];
 for(let i=0;i<SUBSTRATE.beds;i++){const o=document.createElement('option');o.value=i;o.textContent=BED_POSITIONS[i].name;$('earthTarget').append(o);
 const row=document.createElement('div');row.className='earth-bed';const label=document.createElement('b');label.textContent=BED_POSITIONS[i].name;const mix=document.createElement('span'),growth=document.createElement('strong');row.append(label,mix,growth);$('earthBeds').append(row);rows.push({mix,growth});}
 function syncGeometry(){getWorld()?.setSubstrate(substrateRest(get()));}
 function render(){const s=get(),f=running?running.frames[running.index]:substrateRest(s),q=substrateTotals(f);
 $('earthRecipe').value=s.recipe;$('earthRate').value=s.rate;$('earthGrade').value=s.grade;$('earthMoisture').value=s.moisture;$('earthTarget').value=s.target;
 $('earthTotal').textContent=q.total+' / '+SUBSTRATE.total;$('earthFeed').textContent=q.feed;$('earthPipeline').textContent=q.hopper+q.intake+q.processor;$('earthSoil').textContent=q.soil;$('earthResidue').textContent=q.residue;$('earthRuns').textContent=s.runs;
 $('earthStock').textContent=FEED_NAMES.map((v,i)=>v+' '+f.feed[i]).join(' · ');$('earthStages').textContent='Hopper '+q.hopper+' → intake '+q.intake+' → processor '+q.processor;
 $('earthWitnessOutput').textContent=f.product+' delivered soil / '+f.rejected+' retained residue';$('earthWitnessGrowth').textContent=BED_POSITIONS[s.target].name+' · Stage '+f.stage[s.target]+' / 4';
 $('earthProgress').hidden=!running;$('earthProgress').value=running?(running.index+1)/SUBSTRATE.steps:0;
 const status=running?f.phase+' · '+f.delivered+' transferred':s.last?'Trial complete. Soil, residue and growth stages persist.':'Select feed mixture, process grade and a destination bed.';
 $('earthStatus').textContent=status;$('earthWitnessStatus').textContent=status;
 $('earthCompare').textContent=s.last?'Last: '+recipeName(s.last.recipe)+' / '+gradeName(s.last.grade)+' / '+moistureName(s.last.moisture)+' · '+s.last.delivered+' feed, '+s.last.product+' output, '+s.last.residue+' retained.':'No completed trial.';
 for(let i=0;i<rows.length;i++){const b=f.beds[i],d=f.stage[i]-(running?s.stage[i]:s.previous[i]);rows[i].mix.textContent=b.join(' / ');rows[i].growth.textContent='Stage '+f.stage[i]+' · '+(d>0?'+':'')+d;}
 $('earthSuitability').textContent='Selected bed suitability '+suitability(f.beds[s.target],s.moisture)+' / 4 (fictional index).';
 for(const id of ['earthRecipe','earthRate','earthGrade','earthMoisture','earthTarget','earthRun','earthReset'])$(id).disabled=!!running;
 for(const id of ['earthWitnessRun','earthRepeat'])$(id).disabled=!!running||!canWitness();$('earthConsole').disabled=!canWitness();
 $('earthStop').disabled=!running;$('earthWitnessStop').disabled=!running;$('earthRecord').disabled=!!running||!s.last||recorded;$('earthWitnessRecord').disabled=$('earthRecord').disabled;}
 function show(){$('earthWitness').hidden=true;render();openPanel('earthPanel');}
 function finish(next){save(next);running=null;recorded=false;syncGeometry();render();notify('Substrate processing trial complete.');}
 function run(witness){if(running||witness&&!canWitness())return;const a=simulateSubstrate(get());if(witness){if($('earthPanel').open)$('earthPanel').close();faceGallery();$('earthWitness').hidden=false;}if(!witness||calm()){finish(a.next);return;}running={...a,index:0,elapsed:0};getWorld()?.setSubstrate(a.frames[0]);render();}
 function update(dt){if(!$('earthWitness').hidden&&!canWitness())$('earthWitness').hidden=true;if(!running)return;if(calm()){finish(running.next);return;}running.elapsed+=dt;const i=Math.floor(running.elapsed/SUBSTRATE.interval);if(i>=SUBSTRATE.steps){finish(running.next);return;}if(i!==running.index){running.index=i;getWorld()?.setSubstrate(running.frames[i]);render();}}
 function stop(){if(running){running=null;syncGeometry();render();notify('Trial cancelled. Last completed material inventory preserved.');}}
 function edit(k,v){if(!running){save(sanitizeSubstrate({...get(),[k]:v}));render();}}
 function recordResult(){const s=get();if(running||!s.last||recorded)return;const q=substrateTotals(s),l=s.last;record('Terragullet substrate analogue','Trial '+s.runs+'; '+recipeName(l.recipe)+', '+gradeName(l.grade)+', '+moistureName(l.moisture)+'; '+BED_POSITIONS[l.target].name+' — '+l.delivered+' feed, '+l.product+' soil, '+l.residue+' residue; conserved '+q.total+'. Fictional conversion and germination index, not anatomy or real chemistry.');recorded=true;render();}
 for(const [id,k] of [['earthRecipe','recipe'],['earthRate','rate'],['earthGrade','grade'],['earthMoisture','moisture'],['earthTarget','target']])$(id).onchange=e=>edit(k,Number(e.target.value));
 $('earthWitnessRun').onclick=()=>run(true);$('earthRepeat').onclick=()=>run(true);$('earthRun').onclick=()=>run(false);$('earthStop').onclick=stop;$('earthWitnessStop').onclick=stop;
 $('earthReset').onclick=()=>{if(!running){save(initialSubstrate());recorded=false;syncGeometry();render();}};
 $('earthRecord').onclick=recordResult;$('earthWitnessRecord').onclick=recordResult;$('earthConsole').onclick=()=>{if(canWitness())show();};$('dismissEarthWitness').onclick=()=>{$('earthWitness').hidden=true;};render();return {show,update,syncGeometry,hideWitness:()=>{$('earthWitness').hidden=true;}};
}
