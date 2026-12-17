import {WATER_TOTAL,WATER_SERVICES,initialWater,waterValues,waterSummary,calculateCycle,interpolateWater} from './water.js';

const $=id=>document.getElementById(id);
const setText=(id,text)=>{const e=$(id);if(e.textContent!==text)e.textContent=text;};
const names=['Frozen inventory','Liquid reserve',...WATER_SERVICES.map(s=>s.name)];
const durations=[1.45,3.2,2.55];
const phases=['RETURN TO RESERVE','PHASE CONVERSION','DOWNSTREAM ALLOCATION'];
const fmt=v=>Math.abs(v-Math.round(v))<.05?String(Math.round(v)):v.toFixed(1);
const demand=WATER_SERVICES.reduce((n,s)=>n+s.demand,0);
export function createWaterLab({get,save,getWorld,openPanel,canWitness,faceGallery,calm,notify,record}){
 let values=waterValues(get()),running=null,last=null,recorded=false,uiClock=0;
 function makeRows(parent){
   parent.replaceChildren();
   const rows=names.map((name,i)=>{
     const row=document.createElement('div'),head=document.createElement('div'),label=document.createElement('span'),count=document.createElement('strong'),track=document.createElement('div'),fill=document.createElement('span');
     row.className='water-row';head.className='water-row-head';label.textContent=name;head.append(label,count);track.className='water-track';track.setAttribute('aria-hidden','true');fill.className=i===0?'ice':i===1?'liquid':'service';track.append(fill);row.append(head,track);parent.append(row);
     return {row,count,fill,max:i<2?WATER_TOTAL:WATER_SERVICES[i-2].demand};
   });
   return rows;
 }
 const panelRows=makeRows($('waterMeters')),witnessRows=makeRows($('waterWitnessMeters'));
 for(const [i,s] of WATER_SERVICES.entries()){const o=document.createElement('option');o.value=i;o.textContent=s.name;$('waterPriority').append(o);}
 function updateRows(rows){
   for(let i=0;i<rows.length;i++){
     const {row,count,fill,max}=rows[i],v=values[i];count.textContent=fmt(v)+' / '+max;fill.style.width=(100*v/max)+'%';
     row.classList.toggle('unserved',i>=2&&v<max-.0001);
   }
 }
 function stageText(index){
   if(index===0)return 'Previously allocated water returns to the liquid reserve.';
   if(index===1)return last.actualPhase>0?'Liquid water is being stored as ice.':last.actualPhase<0?'Stored ice is returning to the liquid reserve.':'No change of phase was requested.';
   return 'The release gate distributes the available liquid in your chosen priority order.';
 }
 function conclusion(){
   const summary=waterSummary(values);
   if(summary.shortfall<=.0001)return 'All requested model services receive their allocation. The total inventory is unchanged.';
   const missing=WATER_SERVICES.filter((s,i)=>values[i+2]<s.demand-.0001).map(s=>s.name);
   return 'Shortfall: '+fmt(summary.shortfall)+' units. Unfulfilled model services: '+missing.join(', ')+'. The water inventory has not disappeared.';
 }
 function updateReadouts(phase,detail){
   const summary=waterSummary(values);
   $('waterInventory').textContent=fmt(summary.total)+' / '+WATER_TOTAL;
   $('waterDelivery').textContent=fmt(summary.delivered)+' / '+demand;
   $('waterFrozen').textContent=fmt(values[0])+' / '+WATER_TOTAL;
   $('waterServices').textContent=summary.fullyServed+' / 3';
   updateRows(panelRows);
   setText('waterStatus',phase);
   setText('waterConsequence',detail);
   if(!$('waterWitness').hidden){
     updateRows(witnessRows);setText('waterWitnessPhase',phase);
     $('waterWitnessTotal').textContent=fmt(summary.total)+' / '+WATER_TOTAL;
     $('waterWitnessDelivery').textContent=fmt(summary.delivered)+' / '+demand;
     setText('waterWitnessTitle',running?['The water returns.','The water changes state.','The gate opens.'][running.stage]:summary.shortfall>.0001?'The water is still here.':'All model services supplied.');
     setText('waterWitnessDetail',detail);
   }
 }
 function syncGeometry(){
   getWorld()?.setWater(values);
 }
 function setControls(){
   const s=get();$('waterPhase').value=s.phase;$('waterGate').value=s.gate;$('waterPriority').value=s.priority;updateControlLabels();
 }
 function updateControlLabels(){
   const p=Number($('waterPhase').value),g=Number($('waterGate').value);
   $('waterPhaseVal').textContent=p===0?'No phase change':p>0?'Freeze '+p+' units':'Thaw '+(-p)+' units';
   $('waterGateVal').textContent=g+' / 48 units';
 }
 function buttons(){
   for(const id of ['waterPhase','waterGate','waterPriority','waterRun','waterReset'])$(id).disabled=!!running;
   $('waterWitnessRun').disabled=!!running||!canWitness();
   $('waterRecord').disabled=!!running||!last||recorded;
   $('waterWitnessRecord').disabled=!!running||!last||recorded;
   $('waterCompare').disabled=!!running||!last;
   $('waterWitnessConsole').disabled=!canWitness();
 }
 function render(){
   updateReadouts(running?phases[running.stage]:'INVENTORY ACCOUNTED',running?stageText(running.stage):conclusion());buttons();
 }
 function show(){
   $('waterWitness').hidden=true;setControls();render();openPanel('waterPanel');
 }
 function settings(){
   return {phase:Number($('waterPhase').value),gate:Number($('waterGate').value),priority:Number($('waterPriority').value)};
 }
 function finish(){
   values=waterValues(get());running=null;syncGeometry();render();
   if(last){notify(last.kind==='reset'?'Water test bed reset. Inventory restored.':'Water cycle '+get().cycle+' complete. Inventory conserved.');}
 }
 function run(witness){
   if(running)return;
   if(witness&&!canWitness()){notify('Reach the raised Glacierthroat gallery to witness the physical cycle.');return;}
   const previous=get(),cycle=calculateCycle(previous,settings());
   last={kind:'cycle',before:waterValues(previous),next:cycle.next,actualPhase:cycle.actualPhase,order:cycle.order};recorded=false;
   $('waterComparison').hidden=true;$('waterWitnessRecord').textContent='Record this cycle';$('waterRecord').textContent='Record observation';
   // The committed result is durable even if the visitor reloads during presentation.
   save(cycle.next);
   if(witness){
     $('waterPanel').close();faceGallery();$('waterWitness').hidden=false;
   }
   if(!witness||calm()){finish();return;}
   running={stages:cycle.stages,stage:0,elapsed:0};values=[...cycle.stages[0]];uiClock=0;syncGeometry();render();
 }
 function update(dt){
   if(!$('waterWitness').hidden&&!canWitness())$('waterWitness').hidden=true;
   if(!running)return;
   if(calm()){finish();return;}
   running.elapsed+=dt;
   let t=Math.min(1,running.elapsed/durations[running.stage]);
   // Same interpolation coefficient in every cell preserves the inventory at every sample.
   const smooth=t*t*(3-2*t);
   values=interpolateWater(running.stages[running.stage],running.stages[running.stage+1],smooth);
   syncGeometry();uiClock+=dt;
   if(t>=1){
     running.stage++;running.elapsed=0;
     if(running.stage>=durations.length){finish();return;}
     render();uiClock=0;
   }else if(uiClock>=.18){
     updateReadouts(phases[running.stage],stageText(running.stage));uiClock=0;
   }
 }
 function saveObservation(){
   if(running||!last||recorded)return;
   const s=last.next,prior=waterSummary(last.before),after=waterSummary(waterValues(s));
   record('Glacierthroat water-budget analogue',(last.kind==='reset'?'Test bed reset':'Cycle '+s.cycle)+'; frozen '+last.before[0]+' → '+s.ice+'; delivered '+prior.delivered+' → '+after.delivered+' of 48; '+after.fullyServed+' of 3 model services fully allocated; priority '+WATER_SERVICES[s.priority].name+'; total inventory 120 units. Fictional isolated experiment.');
   recorded=true;$('waterWitnessRecord').textContent='Cycle recorded';$('waterRecord').textContent='Observation recorded';buttons();
 }
 $('waterPhase').oninput=updateControlLabels;$('waterGate').oninput=updateControlLabels;
 $('waterRun').onclick=()=>run(false);$('waterWitnessRun').onclick=()=>run(true);
 $('waterRecord').onclick=saveObservation;$('waterWitnessRecord').onclick=saveObservation;
 $('waterReset').onclick=()=>{
   if(running)return;
   const previous=get();last={kind:'reset',before:waterValues(previous),next:initialWater(),actualPhase:initialWater().ice-previous.ice};recorded=false;
   save(last.next);$('waterRecord').textContent='Record observation';$('waterWitnessRecord').textContent='Record this cycle';setControls();$('waterComparison').hidden=true;finish();
 };
 $('waterCompare').onclick=()=>{
   if(running||!last)return;
   const a=waterSummary(last.before),b=waterSummary(waterValues(last.next));
   $('waterComparison').textContent='Before → after: frozen '+last.before[0]+' → '+last.next.ice+'; delivered '+a.delivered+' → '+b.delivered+'; full service '+a.fullyServed+' → '+b.fullyServed+'. Total '+WATER_TOTAL+' → '+WATER_TOTAL+'.';
   $('waterComparison').hidden=false;
 };
 $('dismissWaterWitness').onclick=()=>{$('waterWitness').hidden=true;};
 $('waterWitnessConsole').onclick=()=>{if(canWitness())show();else notify('Return to the Glacierthroat gallery.');};
 return {show,update,syncGeometry,hideWitness:()=>{$('waterWitness').hidden=true;},getValues:()=>[...values]};
}
