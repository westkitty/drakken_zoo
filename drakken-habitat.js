// Living drakken residents. Each approved model is placed in its own precinct and animated
// from the shared world clock. A failing model is isolated so the reserve still renders.
import * as T from './vendor/three.module.js';
import {RESIDENTS} from './specimens.js';
import {createMagmaPleuronModel} from './drakken/magma-pleuron.js';
import {createGridsaintModel} from './drakken/gridsaint.js';
import {createLyriborisModel} from './drakken/lyriboris.js';
const FACTORIES={createMagmaPleuronModel,createGridsaintModel,createLyriborisModel};
// Placement inside each precinct: x is measured outward from the avenue (multiplied by side),
// dz along the precinct, y above the precinct floor, scale from native model units to metres.
export const PLACEMENT={
 '001':{x:122,dz:0,y:0,scale:5,yaw:Math.PI/2},
 '038':{x:138,dz:0,y:24,scale:7,yaw:0},
 '032':{x:128,dz:0,y:34,scale:5,yaw:Math.PI/2}
};
function stateFor(siteId,elapsed,calm,tier){
 const base={elapsed,refusing:false,effectsEnabled:!calm,reducedMotion:calm,qualityTier:tier};
 if(siteId==='001')return {...base,thermalPulse:.5+.5*Math.sin(elapsed*.7),channelHeat:[0,1,2,3,4].map(i=>.55+.45*Math.sin(elapsed*.5+i*1.3)),channelCrust:[0,1,2,3,4].map(i=>.35+.3*Math.sin(elapsed*.21+i))};
 if(siteId==='038'){const lit=[0,1,2,3,4,5].map(i=>Math.sin(elapsed*.3+i*1.1)>-.4);return {...base,supplyLevel:.7+.3*Math.sin(elapsed*.25),districtLit:lit,districtIntensity:lit.map((on,i)=>on?.6+.4*Math.sin(elapsed+i):0)};}
 return {...base,resonanceIntensity:.55+.45*Math.sin(elapsed*.6),pitchNormalized:.5+.5*Math.sin(elapsed*.17)};
}
export function createResidents(scene,sites){
 const residents=[],failures=[];
 for(const r of RESIDENTS){
  const site=sites.find(s=>s.id===r.siteId),place=PLACEMENT[r.siteId],factory=FACTORIES[r.factory];
  if(!site||!place||!factory){failures.push(r.name);continue;}
  try{
   const model=factory();const holder=new T.Group();holder.name='resident:'+r.name;
   holder.add(model.root);holder.scale.setScalar(place.scale);holder.rotation.y=place.yaw*(site.side<0?1:-1);
   holder.updateMatrixWorld(true);const box=new T.Box3().setFromObject(holder);
   holder.position.set(site.side*place.x,place.y-box.min.y,site.z+place.dz);
   holder.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
   scene.add(holder);residents.push({record:r,model,holder,site});
  }catch(error){failures.push(r.name);console.warn('Resident unavailable: '+r.name,error);}
 }
 let elapsed=0,tier='medium';
 return {
  residents,failures,
  setQuality(q){tier=q==='low'?'low':q==='high'?'high':'medium';},
  update(dt,calm){elapsed+=calm?dt*.35:dt;for(const {record,model} of residents){try{model.update(dt,stateFor(record.siteId,elapsed,calm,tier));}catch{}}},
  read(){return residents.map(({record,holder})=>{const b=new T.Box3().setFromObject(holder),s=b.getSize(new T.Vector3());return {name:record.name,siteId:record.siteId,visible:holder.visible,position:holder.position.toArray().map(v=>Math.round(v*10)/10),size:s.toArray().map(v=>Math.round(v*10)/10)};});},
  dispose(){for(const {model,holder} of residents){scene.remove(holder);model.dispose();}}
 };
}
