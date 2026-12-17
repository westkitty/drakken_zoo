// Living drakken residents. Each approved model is placed in its own precinct and animated
// from the shared world clock. A failing model is isolated so the reserve still renders.
import * as T from './vendor/three.module.js';
import {RESIDENTS} from './specimens.js';
import {createMagmaPleuronModel} from './drakken/magma-pleuron.js';
import {createGridsaintCruciformModel} from './drakken/gridsaint-cruciform.js';
import {createLyriborisModel} from './drakken/lyriboris.js';
import {createFaultTongueModel} from './drakken/fault-tongue.js';
import {createCloudmawModel} from './drakken/cloudmaw.js';
import {createVortenbrayModel} from './drakken/vortenbray.js';
import {createVerdgorgeModel} from './drakken/verdgorge.js';
import {createTerragulletModel} from './drakken/terragullet.js';
import {createAbyssorielModel} from './drakken/abyssoriel.js';
import {createGlacierthroatModel} from './drakken/glacierthroat.js';
import {createSpiremoltModel} from './drakken/spiremolt.js';
import {createLexiclastModel} from './drakken/lexiclast.js';
const FACTORIES={createMagmaPleuronModel,createGridsaintCruciformModel,createLyriborisModel,createFaultTongueModel,createCloudmawModel,createVortenbrayModel,createVerdgorgeModel,createTerragulletModel,createAbyssorielModel,createGlacierthroatModel,createSpiremoltModel,createLexiclastModel};
// Placement inside each precinct: x is measured outward from the avenue (multiplied by side),
// dz along the precinct, y above the precinct floor, scale from native model units to metres.
export const PLACEMENT={
 '001':{x:122,dz:0,y:0,scale:5,yaw:Math.PI/2},
 '038':{x:134,dz:10,y:6,scale:1,yaw:0},
 '032':{x:128,dz:0,y:34,scale:5,yaw:Math.PI/2},
 // Original residents are authored in metres and lie along the precinct (head toward -z).
 '003':{x:124,dz:0,y:16,scale:1,yaw:0},
 '009':{x:116,dz:0,y:3,scale:1.6,yaw:0},
 '012':{x:125,dz:0,y:0,scale:1.15,yaw:0},
 '015':{x:124,dz:0,y:0,scale:1.25,yaw:0},
 '019':{x:124,dz:0,y:3,scale:1.2,yaw:0},
 '022':{x:124,dz:0,y:8,scale:1,yaw:0},
 '026':{x:128,dz:0,y:6,scale:1.3,yaw:0.65},
 '039':{x:124,dz:0,y:22,scale:1,yaw:0},
 '045':{x:124,dz:0,y:30,scale:1.1,yaw:0}
};
function stateFor(siteId,elapsed,calm,tier){
 const base={elapsed,refusing:false,effectsEnabled:!calm,reducedMotion:calm,qualityTier:tier};
 if(siteId==='001')return {...base,thermalPulse:.5+.5*Math.sin(elapsed*.7),channelHeat:[0,1,2,3,4].map(i=>.55+.45*Math.sin(elapsed*.5+i*1.3)),channelCrust:[0,1,2,3,4].map(i=>.35+.3*Math.sin(elapsed*.21+i))};
 if(siteId==='038'){const lit=[0,1,2,3,4,5].map(i=>Math.sin(elapsed*.3+i*1.1)>-.4);return {...base,supplyLevel:.7+.3*Math.sin(elapsed*.25),districtLit:lit,districtIntensity:lit.map((on,i)=>on?.6+.4*Math.sin(elapsed+i):0)};}
 if(siteId==='032')return {...base,resonanceIntensity:.55+.45*Math.sin(elapsed*.6),pitchNormalized:.5+.5*Math.sin(elapsed*.17)};
 return base;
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
   holder.traverse(o=>{if(o.isMesh){const glowing=o.material?.transparent||o.material?.blending===T.AdditiveBlending;o.castShadow=!glowing;o.receiveShadow=!glowing;}});
   scene.add(holder);holder.updateMatrixWorld(true);
   // Bounding sphere of the whole posed creature, padded for animation travel; used for per-resident culling.
   const sphere=new T.Box3().setFromObject(holder).getBoundingSphere(new T.Sphere());sphere.radius*=1.15;
   residents.push({record:r,model,holder,site,sphere,pending:0,frame:residents.length,inView:true,tier:'near'});
  }catch(error){failures.push(r.name);console.warn('Resident unavailable: '+r.name,error);}
 }
 let elapsed=0,tier='medium';
 const frustum=new T.Frustum(),projScreen=new T.Matrix4(),NEAR=140,MID=320,visitorLocal=new T.Vector3();
 const gridsaint=residents.find(r=>r.model.gridsaint);
 return {
  residents,failures,
  setQuality(q){tier=q==='low'?'low':q==='high'?'high':'medium';},
  // Distance- and visibility-based budget (spec XXI): residents outside the view are neither
  // animated nor drawn; beyond 140 m they animate at a reduced rate without particle effects.
  // Their silhouettes stay visible at every distance. Elapsed time is shared, so a resident
  // resumes its motion where it would have been rather than restarting.
  update(dt,calm,camera){
   elapsed+=calm?dt*.35:dt;
   if(camera){camera.updateMatrixWorld();projScreen.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(projScreen);}
   for(const r of residents){
    r.pending+=dt;r.frame++;
    r.inView=camera?frustum.intersectsSphere(r.sphere):true;r.holder.visible=r.inView;
    if(!r.inView)continue;
    const distance=camera?Math.max(0,camera.position.distanceTo(r.sphere.center)-r.sphere.radius):0;
    r.tier=distance<NEAR?'near':distance<MID?'mid':'far';
    const every=r.tier==='near'?1:r.tier==='mid'?3:8;
    if(r.frame%every)continue;
    const state=stateFor(r.record.siteId,elapsed,calm,r.tier==='near'?tier:'low');
    state.effectsEnabled=!calm&&r.tier==='near';
    if(r===gridsaint&&camera)r.model.gridsaint.setVisitor(r.holder.worldToLocal(visitorLocal.copy(camera.position)));
    try{r.model.update(r.pending,state);}catch{}
    r.pending=0;
   }
  },
  // The isolated test city: district roof positions and transmission-tower anchors in world space.
  setCity(targets,anchors){if(!gridsaint)return;gridsaint.holder.updateMatrixWorld(true);const local=p=>gridsaint.holder.worldToLocal(p.clone());gridsaint.model.gridsaint.setTargets(targets.map(local),anchors.map(local));},
  // Called with every laboratory network change, including each step of a witnessed transfer.
  network(links,lit){gridsaint?.model.gridsaint.setNetwork(links,lit);},
  readGridsaint(){return gridsaint?{...gridsaint.model.gridsaint.read(),inView:gridsaint.inView,position:gridsaint.holder.position.toArray().map(v=>Math.round(v))}:null;},
  budget(){return residents.reduce((a,r)=>{a[r.inView?r.tier:'culled']++;return a;},{near:0,mid:0,far:0,culled:0});},
  read(){return residents.map(({record,holder})=>{const b=new T.Box3().setFromObject(holder),s=b.getSize(new T.Vector3());return {name:record.name,siteId:record.siteId,present:holder.parent===scene,position:holder.position.toArray().map(v=>Math.round(v*10)/10),size:s.toArray().map(v=>Math.round(v*10)/10)};});},
  dispose(){for(const {model,holder} of residents){scene.remove(holder);model.dispose();}}
 };
}
