import {PLOTS,FOREST,STAGES,MOISTURE,initialForest,editForest,advanceForest,summarizeForest} from './forest.js';
const $=id=>document.getElementById(id);
export function createForestLab({get,save,getWorld,openPanel,canWitness,faceGallery,calm,notify,record}){
 let running=null,recorded=false,selected=get().selected,previous=null;
 const cells=[];
 for(let i=0;i<PLOTS;i++){
  const b=document.createElement('button');b.type='button';b.className='forest-cell';b.onclick=()=>{if(running)return;selected=i;save({...get(),selected});render();};$('forestGrid').append(b);cells.push(b);
 }
 function syncGeometry(){const s=get();getWorld()?.setForest(s);}
 function render(){
  const s=get(),q=summarizeForest(s),plot=s.stages[selected],blocked=s.barriers[selected];
  $('forestSeason').textContent=q.season;$('forestExisting').textContent=q.existing+' / '+PLOTS;$('forestIntroduced').textContent=q.introduced+' / '+PLOTS;$('forestMature').textContent=q.mature+' / '+PLOTS;
  $('forestMoisture').value=s.moisture;$('forestSelection').textContent='Plot '+String(selected+1).padStart(2,'0')+' · '+(blocked?'Isolated':STAGES[plot]);
  $('forestWitnessSeason').textContent='Season '+q.season;
  $('forestWitnessCover').textContent=q.existing+' existing / '+q.introduced+' introduced';
  const note=q.existing<12?'Existing cover has been displaced in this model.':q.introduced>1?'The introduced growth has spread beyond its original seed.':'The model begins with one introduced seedling.';
  const msg=running?'Advancing season '+(q.season+1)+'; '+running.remaining+' scheduled.':note+' '+q.isolated+' isolated plots.';
  $('forestStatus').textContent=msg;$('forestWitnessStatus').textContent=msg;
  $('forestCompare').textContent=previous?'Before → now: '+previous.existing+' → '+q.existing+' existing; '+previous.introduced+' → '+q.introduced+' introduced; '+previous.mature+' → '+q.mature+' mature.':'';
  for(let i=0;i<PLOTS;i++){const b=cells[i],v=s.stages[i];b.dataset.stage=s.barriers[i]?'isolated':String(v);b.textContent=String(i+1).padStart(2,'0')+' '+(s.barriers[i]?'×':['·','E','S','G','M'][v]);b.setAttribute('aria-label','Plot '+(i+1)+', '+(s.barriers[i]?'Isolated':STAGES[v]));b.setAttribute('aria-pressed',String(i===selected));b.disabled=!!running;}
  for(const id of ['forestMoisture','forestStep','forestTwelve','forestReset'])$(id).disabled=!!running;
  $('forestSeed').disabled=!!running||blocked||plot!==0;$('forestIsolate').disabled=!!running||plot!==0;
  $('forestIsolate').textContent=blocked?'Remove isolation':'Isolate selected plot';
  $('forestWitnessRun').disabled=!!running||!canWitness();$('forestWitnessAdvance').disabled=!!running||!canWitness();
  $('forestStop').disabled=!running;$('forestWitnessStop').disabled=!running;
  $('forestRecord').disabled=!!running||recorded||q.season===0;$('forestWitnessRecord').disabled=$('forestRecord').disabled;
  $('forestWitnessConsole').disabled=!canWitness();
 }
 function show(){$('forestWitness').hidden=true;render();openPanel('forestPanel');}
 function edit(action){if(running)return;save(editForest(get(),selected,action));recorded=false;syncGeometry();render();}
 function finish(){running=null;syncGeometry();render();notify('Ecology experiment at season '+get().season+'.');}
 function run(n,witness){
  if(running)return;if(witness&&!canWitness()){notify('Reach the Verdgorge observation deck.');return;}
  previous=summarizeForest(get());recorded=false;
  if(witness){$('forestPanel').close();faceGallery();$('forestWitness').hidden=false;}
  if(!witness||calm()){
   let s=get();for(let i=0;i<n;i++)s=advanceForest(s);save(s);finish();return;
  }
  running={remaining:n,from:get(),to:advanceForest(get()),elapsed:0,clock:0};render();
 }
 function update(dt){
  if(!$('forestWitness').hidden&&!canWitness())$('forestWitness').hidden=true;
  if(!running)return;
  if(calm()){let s=get();for(let i=0;i<running.remaining;i++)s=advanceForest(s);save(s);finish();return;}
  running.elapsed+=dt;running.clock+=dt;
  const t=Math.min(1,running.elapsed/.62);
  if(running.clock>=.085||t===1){getWorld()?.setForest(running.from,running.to,t*t*(3-2*t));running.clock=0;}
  if(t>=1){save(running.to);running.remaining--;if(!running.remaining){finish();return;}
   running.from=get();running.to=advanceForest(get());running.elapsed=0;render();}
 }
 function stop(){if(running)finish();}
 function recordResult(){if(running||recorded||get().season===0)return;const q=summarizeForest(get());record('Verdgorge replacement-ecology analogue','Season '+q.season+'; '+q.existing+' existing cover, '+q.introduced+' introduced, '+q.mature+' mature, '+q.isolated+' isolated; '+MOISTURE[get().moisture]+' conditions. Fictional local-neighbor plot model, not specimen behavior or biological forecast.');recorded=true;render();}
 $('forestMoisture').onchange=e=>{if(!running){save({...get(),moisture:Number(e.target.value)});recorded=false;render();}};
 $('forestSeed').onclick=()=>edit('seed');$('forestIsolate').onclick=()=>edit('isolate');
 $('forestStep').onclick=()=>run(1,false);$('forestTwelve').onclick=()=>run(12,false);
 $('forestWitnessRun').onclick=()=>run(12,true);$('forestWitnessAdvance').onclick=()=>run(12,true);
 $('forestStop').onclick=stop;$('forestWitnessStop').onclick=stop;
 $('forestRecord').onclick=recordResult;$('forestWitnessRecord').onclick=recordResult;
 $('forestReset').onclick=()=>{if(running)return;save(initialForest());selected=get().selected;previous=null;recorded=false;syncGeometry();render();};
 $('forestWitnessConsole').onclick=()=>{if(canWitness())show();};
 $('dismissForestWitness').onclick=()=>{$('forestWitness').hidden=true;};
 render();return {show,update,syncGeometry,hideWitness:()=>{$('forestWitness').hidden=true;}};
}
