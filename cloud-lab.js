import {CLOUD,ZONES,initialCloud,sanitizeCloud,cloudTotals,cloudRest,simulateCloud} from './cloud.js';
const $=id=>document.getElementById(id);
export function createCloudLab({get,save,getWorld,openPanel,canWitness,faceGallery,calm,notify,record}){
 let running=null,recorded=false;
 const rows=[];
 for(let i=0;i<6;i++){
  for(const id of ['cloudSource','cloudTarget']){const o=document.createElement('option');o.value=i;o.textContent=ZONES[i].name;$(id).append(o);}
  const row=document.createElement('div');row.className='cloud-row';const name=document.createElement('b');name.textContent=ZONES[i].name;
  const cells=[];for(let l=0;l<3;l++){const cell=document.createElement('span');cell.className='cloud-cell';cells.push(cell);row.append(cell);}
  const stat=document.createElement('span');stat.className='cloud-stat';row.prepend(name);row.append(stat);$('cloudGrid').append(row);rows.push({cells,stat});
 }
 function syncGeometry(){getWorld()?.setCloud(cloudRest(get()));}
 function render(){
 const s=get(),f=running?running.frames[running.index]:cloudRest(s),q=cloudTotals({...f,rain:f.cumulative});
 $('cloudSource').value=s.source;$('cloudTarget').value=s.target;$('cloudHeat').value=s.heat;$('cloudCold').value=s.cold;
 $('cloudSurface').textContent=q.surface;$('cloudVapor').textContent=q.vapor;$('cloudCondensed').textContent=q.cloud;$('cloudRain').textContent=q.rain;$('cloudTotal').textContent=q.total+' / '+CLOUD.total;
 $('cloudTrials').textContent=s.trials;$('cloudWitnessRain').textContent=q.rain+' units collected';$('cloudWitnessVolume').textContent=q.vapor+' vapor / '+q.cloud+' condensate';
 $('cloudProgress').hidden=!running;$('cloudProgress').value=running?(running.index+1)/CLOUD.steps:0;
 const status=running?f.phase+' · '+f.evaporated+' units evaporated':s.last?'Trial complete. Uncondensed moisture and changed catchments persist.':'Select a source and destination, heat and cooling.';
 $('cloudStatus').textContent=status;$('cloudWitnessStatus').textContent=status;
 $('cloudComparison').textContent=s.last?'Last trial: '+ZONES[s.last.source].name+' → '+ZONES[s.last.target].name+'; '+s.last.evaporated+' units evaporated. Catchment readings compare current and previous collected rain.':'No completed trial.';
 for(let z=0;z<6;z++){const row=rows[z];for(let l=0;l<3;l++){const k=z*3+l,v=f.vapor[k],c=f.cloud[k],cell=row.cells[l];cell.textContent=v+' / '+c;cell.style.setProperty('--density',Math.min(1,(v+c)/12));cell.title='Level '+(l+1)+': '+v+' vapor, '+c+' condensate';}row.stat.textContent=f.surface[z]+' | '+f.cumulative[z]+' / '+(running?s.rain[z]:s.previous[z]);}
 for(const id of ['cloudSource','cloudTarget','cloudHeat','cloudCold','cloudRun','cloudReset'])$(id).disabled=!!running;
 for(const id of ['cloudWitnessRun','cloudRepeat','cloudConsole'])$(id).disabled=(id!=='cloudConsole'&&!!running)||!canWitness();
 $('cloudStop').disabled=!running;$('cloudWitnessStop').disabled=!running;$('cloudRecord').disabled=!!running||!s.last||recorded;$('cloudWitnessRecord').disabled=$('cloudRecord').disabled;
 }
 function show(){$('cloudWitness').hidden=true;render();openPanel('cloudPanel');}
 function finish(next){save(next);running=null;recorded=false;syncGeometry();render();notify('Moisture transfer trial complete.');}
 function run(witness){if(running||witness&&!canWitness())return;const a=simulateCloud(get());if(witness){if($('cloudPanel').open)$('cloudPanel').close();faceGallery();$('cloudWitness').hidden=false;}if(!witness||calm()){finish(a.next);return;}running={...a,index:0,elapsed:0};getWorld()?.setCloud(a.frames[0]);render();}
 function update(dt){if(!$('cloudWitness').hidden&&!canWitness())$('cloudWitness').hidden=true;if(!running)return;if(calm()){finish(running.next);return;}running.elapsed+=dt;const i=Math.floor(running.elapsed/CLOUD.interval);if(i>=CLOUD.steps){finish(running.next);return;}if(i!==running.index){running.index=i;getWorld()?.setCloud(running.frames[i]);render();}}
 function stop(){if(running){running=null;syncGeometry();render();notify('Trial cancelled. Last completed moisture inventory preserved.');}}
 function edit(k,v){if(!running){save(sanitizeCloud({...get(),[k]:v}));render();}}
 function recordResult(){const s=get();if(running||!s.last||recorded)return;const q=cloudTotals(s);record('Cloudmaw atmospheric analogue','Trial '+s.trials+'; '+ZONES[s.last.source].name+' → '+ZONES[s.last.target].name+'; heat '+s.last.heat+', cooling '+s.last.cold+'; '+s.last.evaporated+' evaporated, '+q.rain+' collected; '+q.surface+' surface, '+q.vapor+' vapor, '+q.cloud+' condensate. Total '+q.total+'. Fictional closed model, not a creature or forecast.');recorded=true;render();}
 for(const [id,k] of [['cloudSource','source'],['cloudTarget','target'],['cloudHeat','heat'],['cloudCold','cold']])$(id).onchange=e=>edit(k,Number(e.target.value));
 $('cloudWitnessRun').onclick=()=>run(true);$('cloudRepeat').onclick=()=>run(true);$('cloudRun').onclick=()=>run(false);
 $('cloudStop').onclick=stop;$('cloudWitnessStop').onclick=stop;$('cloudReset').onclick=()=>{if(!running){save(initialCloud());recorded=false;syncGeometry();render();}};
 $('cloudRecord').onclick=recordResult;$('cloudWitnessRecord').onclick=recordResult;$('cloudConsole').onclick=()=>{if(canWitness())show();};$('dismissCloudWitness').onclick=()=>{$('cloudWitness').hidden=true;};
 render();return {show,update,syncGeometry,hideWitness:()=>{$('cloudWitness').hidden=true;}};
}
