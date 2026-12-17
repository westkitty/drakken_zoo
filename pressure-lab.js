import {PRESSURE,CHAMBERS,AIR_LINKS,initialPressure,sanitizePressure,pressureTotals,pressureRest,pressureMode,simulatePressure} from './pressure.js';
const $=id=>document.getElementById(id);
export function createPressureLab({get,save,getWorld,openPanel,canWitness,faceGallery,calm,notify,record}){
 let running=null,recorded=false;
 const cells=[];
 for(let i=0;i<18;i++){
  const opt=document.createElement('option');opt.value=i;opt.textContent=CHAMBERS[i].name;$('airSource').append(opt);
  const cell=document.createElement('div');cell.className='air-cell';
  const h=document.createElement('b');h.textContent=CHAMBERS[i].name;
  const v=document.createElement('strong'),delta=document.createElement('small');cell.append(h,v,delta);$(i<9?'airLow':'airHigh').append(cell);cells.push({cell,v,delta});
 }
 function syncGeometry(){getWorld()?.setPressure(pressureRest(get()));}
 function render(){
  const s=get(),f=running?running.frames[running.index]:pressureRest(s),q=pressureTotals(f.mass);
  $('airSource').value=s.source;$('airMode').value=s.mode;$('airDrive').value=s.drive;$('airIsolate').checked=s.isolate;
  $('airTotal').textContent=q.total+' / '+PRESSURE.total;$('airRange').textContent=q.min+'–'+q.max;$('airPeak').textContent=f.peak;$('airSpread').textContent=f.spread;$('airRuns').textContent=s.runs;
  $('airWitnessRange').textContent=q.min+'–'+q.max+' model units';$('airWitnessFlux').textContent=f.flux.filter(Boolean).length+' active flow vectors · peak '+f.peak;
  $('airProgress').hidden=!running;$('airProgress').value=running?(running.index+1)/PRESSURE.steps:0;
  const status=running?f.phase+' · '+f.circulated+' circulation transfers':s.last?'Trial complete. Remaining pressure differences persist.':'Choose a fictional driver mode and chamber.';
  $('airStatus').textContent=status;$('airWitnessStatus').textContent=status;
  $('airCompare').textContent=s.last?'Last: '+pressureMode(s.last.mode)+' / '+CHAMBERS[s.last.source].name+' / input '+s.last.drive+' / vertical gate '+(s.last.isolate?'closed':'open')+'. Peak spread '+s.last.spread+', circulation transfers '+s.last.circulated+'.':'No completed trial.';
  for(let i=0;i<18;i++){const {cell,v,delta}=cells[i],d=f.mass[i]-(running?s.mass[i]:s.previous[i]);v.textContent=f.mass[i];delta.textContent=(d>0?'+':'')+d+' vs prior';cell.style.setProperty('--pressure',Math.min(1,f.mass[i]/40));}
  $('airFlowList').textContent=f.flux.map((n,i)=>n?CHAMBERS[AIR_LINKS[i][n>0?0:1]].name+' → '+CHAMBERS[AIR_LINKS[i][n>0?1:0]].name+' ('+Math.abs(n)+')':null).filter(Boolean).join(' · ')||'No active vectors at rest.';
  for(const id of ['airSource','airMode','airDrive','airIsolate','airRun','airReset'])$(id).disabled=!!running;
  for(const id of ['airWitnessRun','airRepeat'])$(id).disabled=!!running||!canWitness();
  $('airConsole').disabled=!canWitness();$('airStop').disabled=!running;$('airWitnessStop').disabled=!running;
  $('airRecord').disabled=!!running||!s.last||recorded;$('airWitnessRecord').disabled=$('airRecord').disabled;
 }
 function show(){$('airWitness').hidden=true;render();openPanel('airPanel');}
 function finish(next){save(next);running=null;recorded=false;syncGeometry();render();notify('Pressure trial complete.');}
 function run(witness){if(running||witness&&!canWitness())return;const a=simulatePressure(get());if(witness){if($('airPanel').open)$('airPanel').close();faceGallery();$('airWitness').hidden=false;}if(!witness||calm()){finish(a.next);return;}running={...a,index:0,elapsed:0};getWorld()?.setPressure(a.frames[0]);render();}
 function update(dt){if(!$('airWitness').hidden&&!canWitness())$('airWitness').hidden=true;if(!running)return;if(calm()){finish(running.next);return;}running.elapsed+=dt;const i=Math.floor(running.elapsed/PRESSURE.interval);if(i>=PRESSURE.steps){finish(running.next);return;}if(i!==running.index){running.index=i;getWorld()?.setPressure(running.frames[i]);render();}}
 function stop(){if(running){running=null;syncGeometry();render();notify('Trial cancelled. Last completed distribution preserved.');}}
 function edit(k,v){if(!running){save(sanitizePressure({...get(),[k]:v}));render();}}
 function recordResult(){const s=get();if(running||!s.last||recorded)return;const q=pressureTotals(s.mass);record('Vortenbray pressure analogue','Trial '+s.runs+'; '+pressureMode(s.last.mode)+', '+CHAMBERS[s.last.source].name+', input '+s.last.drive+', vertical gate '+(s.last.isolate?'closed':'open')+'; final range '+q.min+'–'+q.max+', peak spread '+s.last.spread+', peak link flux '+s.last.peak+', inventory '+q.total+'. Fictional model, not measured weather or specimen behavior.');recorded=true;render();}
 for(const [id,k] of [['airSource','source'],['airMode','mode'],['airDrive','drive']])$(id).onchange=e=>edit(k,Number(e.target.value));$('airIsolate').onchange=e=>edit('isolate',e.target.checked);
 $('airWitnessRun').onclick=()=>run(true);$('airRepeat').onclick=()=>run(true);$('airRun').onclick=()=>run(false);
 $('airStop').onclick=stop;$('airWitnessStop').onclick=stop;$('airReset').onclick=()=>{if(!running){save(initialPressure());recorded=false;syncGeometry();render();}};
 $('airRecord').onclick=recordResult;$('airWitnessRecord').onclick=recordResult;$('airConsole').onclick=()=>{if(canWitness())show();};$('dismissAirWitness').onclick=()=>{$('airWitness').hidden=true;};
 render();return {show,update,syncGeometry,hideWitness:()=>{$('airWitness').hidden=true;}};
}
