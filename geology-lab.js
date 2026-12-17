import {GEO,GEO_COUNT,BED,VENTS,STATIONS,initialGeology,sanitizeGeology,releaseBasalt,flowBasalt,stabilizeBasalt,geoSummary,interpolateGeology} from './geology.js';
const $=id=>document.getElementById(id);
export function createGeologyLab({get,save,getWorld,openPanel,canWitness,faceGallery,calm,notify,record}){
 let running=null,previous=null,recorded=false;
 const buttons=[];
 for(let i=0;i<GEO_COUNT;i++){
  const b=document.createElement('button');b.type='button';b.className='geology-cell';b.onclick=()=>{if(!running){save({...get(),selected:i});render();}};$('geoGrid').append(b);buttons.push(b);
 }
 function syncGeometry(){getWorld()?.setGeology(get());}
 function render(){
  const s=get(),q=geoSummary(s),i=s.selected;
  for(const [id,v] of [['geoReserve',q.reserve],['geoMobile',q.mobile],['geoSolid',q.solid],['geoTotal',q.total+' / '+GEO.total],['geoChanged',q.changed+' / '+GEO_COUNT],['geoBuried',q.buried+' / '+STATIONS.length],['geoWitnessInventory',q.reserve+' reserve / '+q.mobile+' mobile / '+q.solid+' solid'],['geoWitnessBuried',q.buried+' of 4 original markers buried']])$(id).textContent=v;
  $('geoVent').value=s.vent;$('geoPulse').value=s.pulse;$('geoPulseVal').textContent=s.pulse+' units';
  $('geoSelection').textContent='Cell '+String(i+1).padStart(2,'0')+' · '+((BED[i]+s.solid[i]+s.mobile[i])*GEO.unitHeight).toFixed(1)+' m surface elevation';
  const heights=[BED[i],s.solid[i],s.mobile[i]],total=heights.reduce((a,b)=>a+b,0);
  for(let k=0;k<3;k++){const el=$(['geoBedLayer','geoSolidLayer','geoMobileLayer'][k]);el.style.width=(heights[k]*100/Math.max(1,total))+'%';}
  $('geoLayerValues').textContent='Original '+(BED[i]*GEO.unitHeight).toFixed(1)+' m · stabilized '+(s.solid[i]*GEO.unitHeight).toFixed(1)+' m · mobile '+(s.mobile[i]*GEO.unitHeight).toFixed(1)+' m';
  for(let k=0;k<GEO_COUNT;k++){
   const b=buttons[k],stage=s.mobile[k]?'mobile':s.solid[k]?'solid':'bed';b.dataset.stage=stage;b.textContent=String(k+1).padStart(2,'0')+' '+(s.mobile[k]+s.solid[k]);b.setAttribute('aria-pressed',String(k===i));b.setAttribute('aria-label','Cell '+(k+1)+': '+s.mobile[k]+' mobile, '+s.solid[k]+' stabilized'+(STATIONS.includes(k)?', survey marker':''));b.disabled=!!running;
  }
  const status=running?running.label:q.buried?'Original survey markers are buried. Stabilization will preserve the changed terrain.':q.mobile?'Mobile material follows the model slope. Advance another flow step.':q.solid?'The added basalt is fixed in the surface.': 'Unmodified test bed. All transferable material is in the reserve.';
  $('geoStatus').textContent=status;$('geoWitnessStatus').textContent=status;
  $('geoCompare').textContent=previous?'Before → now: '+previous.changed+' → '+q.changed+' changed cells; '+previous.buried+' → '+q.buried+' buried markers. Total 120 → 120.':'';
  for(const id of ['geoVent','geoPulse','geoReset'])$(id).disabled=!!running;
  $('geoRelease').disabled=!!running||!q.reserve;$('geoFlow').disabled=!!running||!q.mobile;$('geoStabilize').disabled=!!running||!q.mobile;
  $('geoWitnessRun').disabled=!!running||!canWitness()||!q.reserve;$('geoWitnessFlow').disabled=!!running||!canWitness()||!q.mobile;$('geoWitnessCool').disabled=!!running||!canWitness()||!q.mobile;
  $('geoStop').disabled=!running;$('geoWitnessStop').disabled=!running;
  $('geoRecord').disabled=!!running||recorded||!q.changed;$('geoWitnessRecord').disabled=$('geoRecord').disabled;
  $('geoWitnessConsole').disabled=!canWitness();
 }
 function show(){$('geoWitness').hidden=true;render();openPanel('geoPanel');}
 function finish(){running=null;syncGeometry();render();notify('Geological inventory accounted.');}
 function execute(kind,witness){
  if(running)return;if(witness&&!canWitness())return;
  const before=get(),q=geoSummary(before);
  if((kind==='pulse'&&!q.reserve)||(kind!=='pulse'&&!q.mobile))return;
  previous=q;recorded=false;
  if(witness){if($('geoPanel').open)$('geoPanel').close();faceGallery();$('geoWitness').hidden=false;}
  const stages=kind==='pulse'?(witness?[releaseBasalt,...Array(12).fill(flowBasalt)]:[releaseBasalt]):kind==='flow'?Array(witness?6:1).fill(flowBasalt):[stabilizeBasalt];
  if(!witness||calm()){let s=before;for(const f of stages)s=f(s);save(s);finish();return;}
  const first=stages.shift();running={from:before,to:first(before),stages,elapsed:0,clock:0,label:kind==='pulse'?'Releasing finite basalt inventory.':kind==='flow'?'Advancing local downhill transfer.':'Fixing mobile material in place.'};render();
 }
 function update(dt){
  if(!$('geoWitness').hidden&&!canWitness())$('geoWitness').hidden=true;
  if(!running)return;
  if(calm()){let s=running.to;for(const f of running.stages)s=f(s);save(s);finish();return;}
  running.elapsed+=dt;running.clock+=dt;const t=Math.min(1,running.elapsed/.56);
  if(running.clock>=.08||t===1){getWorld()?.setGeology(interpolateGeology(running.from,running.to,t*t*(3-2*t)));running.clock=0;}
  if(t===1){save(running.to);if(!running.stages.length){finish();return;}running.from=get();running.to=running.stages.shift()(running.from);running.elapsed=0;running.label='Transferring material across neighboring cells.';render();}
 }
 function recordResult(){if(running||recorded)return;const q=geoSummary(get());if(!q.changed)return;record('Magma Pleuron basalt terrain analogue','Reserve '+q.reserve+'; mobile '+q.mobile+'; stabilized '+q.solid+'; total '+q.total+' units; '+q.changed+' changed cells; '+q.buried+' of 4 original markers buried. Isolated equal-area model, not volcanic forecasting or specimen behavior.');recorded=true;render();}
 $('geoVent').onchange=e=>{save(sanitizeGeology({...get(),vent:Number(e.target.value)}));render();};
 $('geoPulse').oninput=e=>{save(sanitizeGeology({...get(),pulse:Number(e.target.value)}));render();};
 $('geoRelease').onclick=()=>execute('pulse',false);$('geoFlow').onclick=()=>execute('flow',false);$('geoStabilize').onclick=()=>execute('cool',false);
 $('geoWitnessRun').onclick=()=>execute('pulse',true);$('geoWitnessFlow').onclick=()=>execute('flow',true);$('geoWitnessCool').onclick=()=>execute('cool',true);
 $('geoStop').onclick=()=>{if(running)finish();};$('geoWitnessStop').onclick=$('geoStop').onclick;
 $('geoRecord').onclick=recordResult;$('geoWitnessRecord').onclick=recordResult;
 $('geoReset').onclick=()=>{if(running)return;save(initialGeology());previous=null;recorded=false;syncGeometry();render();};
 $('geoWitnessConsole').onclick=()=>{if(canWitness())show();};$('dismissGeoWitness').onclick=()=>{$('geoWitness').hidden=true;};
 render();return {show,update,syncGeometry,hideWitness:()=>{$('geoWitness').hidden=true;}};
}
