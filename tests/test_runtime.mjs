import test from 'node:test';
import assert from 'node:assert/strict';
import {SITES,NAMES,initialNetwork,sanitizeNetwork,solve,routeTo,defaultSave,readSave,saveState,canWalk,siteNear,tourWaypoints,floorHeight} from '../simulation.js';
test('12 unique catalog sites, 6 pairs, connected public paths',()=>{
 assert.equal(SITES.length,12);assert.equal(new Set(SITES.map(s=>s.id)).size,12);
 for(const s of SITES){assert.equal(siteNear(s.side*54,s.z),s);for(let x=0;x<=60;x++)assert(canWalk(x*s.side,s.z));assert(!canWalk(61*s.side,s.z));for(let z=-263;z<=274;z++)assert(canWalk(0,z));assert.deepEqual(tourWaypoints(0,0,s).at(-1),{x:s.side*(["001","003","039"].includes(s.id)?58:54),z:s.z});}
 assert(!canWalk(30,0));assert(!canWalk(0,275));
});
test('both feeder graphs are connected trees and change topology',()=>{
 const a=initialNetwork(),b={...a,mode:1};for(const n of [a,b]){const r=solve(n);assert.equal(r.order.length,12);assert.equal(new Set(r.order).size,12);assert.equal(r.links.length,11);for(let i=0;i<12;i++){const path=routeTo(n,i);assert.equal(path[0],r.root);assert.equal(path.at(-1),i);for(let j=1;j<path.length;j++)assert(r.links.some(([x,y])=>x===path[j-1]&&y===path[j]||y===path[j-1]&&x===path[j]));}}
 assert.notDeepEqual(solve(a).links,solve(b).links);
});
test('load allocation conserves supply across 200 cases and respects service requests',()=>{
 for(let j=0;j<200;j++){const n=initialNetwork();n.mode=j%2;n.capacity=12+j%23*4;n.selected=j%12;n.demands=n.demands.map((_,i)=>2+((i+j)*3%12)*2);n.services=n.services.map((_,i)=>(i+j)%4!==0);const s=solve(n);assert(s.used<=n.capacity);assert.equal(s.used+s.remaining,n.capacity);assert.equal(s.used,n.demands.reduce((sum,d,i)=>sum+(s.powered[i]?d:0),0));assert(s.powered.every((p,i)=>!p||n.services[i]));assert.equal(s.count,s.powered.filter(Boolean).length);if(n.services[n.selected]&&n.demands[n.selected]<=n.capacity)assert(s.powered[n.selected]);}
});
test('network changes create actual service state differences',()=>{const n=initialNetwork(),a=solve(n);n.capacity=12;const b=solve(n);assert(b.count<a.count);n.services[n.selected]=false;assert.equal(solve(n).powered[n.selected],false);});
test('save roundtrip, invalid and hostile data are bounded',()=>{const mem=new Map(),storage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)};const d=defaultSave();d.visits=['038'];d.network.mode=1;d.journal=[{title:'Observation',note:'test',date:'2026-12-14'}];d.prefs.calm=true;assert(saveState(storage,d));assert.deepEqual(readSave(storage),d);mem.set('draxis.v1','broken');assert.deepEqual(readSave(storage),defaultSave());mem.set('draxis.v1',JSON.stringify({version:1,network:{mode:9,capacity:999,demands:[-4],selected:999},visits:['038','bogus','038'],prefs:{sensitivity:100,quality:'bogus'}}));const s=readSave(storage);assert.equal(s.network.capacity,100);assert.equal(s.network.demands[0],2);assert.equal(s.network.selected,11);assert.deepEqual(s.visits,['038']);assert.equal(s.prefs.sensitivity,5);assert.equal(s.prefs.quality,'balanced');assert(!saveState({setItem(){throw Error('quota')}},d));});

test('elevated civic observation ramp is continuous and bounded',()=>{assert.equal(floorHeight(-19,126),0);assert.equal(floorHeight(-47,126),12);assert.equal(floorHeight(-54,126),12);assert.equal(floorHeight(-54,210),16);for(let x=-20;x>=-47;x--)assert(floorHeight(x,126)>=floorHeight(x+1,126));});

import {MOVEMENT,FLIGHT_PAD,BINDINGS,keyCode,InputState,createPlayer,stepPlayer,settlePlayer,launchPlayer,motionIntent,makeCollisionQuery} from '../locomotion.js';
const tick=(p,i={},n=1,collision=()=>true,opts={})=>{let e;for(let k=0;k<n;k++)e=stepPlayer(p,i,1/60,collision,opts);return e;};
test('Museum bindings use independent physical keys and one jump per press',()=>{
 assert.equal(BINDINGS.ArrowUp,'forward');assert.equal(BINDINGS.ArrowRight,'right');assert.equal(BINDINGS.KeyE,'lookRight');assert.equal(BINDINGS.KeyF,'interact');
 const i=new InputState();i.press('w','forward');i.press('up','forward');i.release('w');assert(i.down('forward'));i.release('up');assert(!i.down('forward'));
 i.press('space','jump');assert(i.consume('jump'));assert(!i.press('space','jump',true));assert(!i.consume('jump'));i.release('space');i.press('space','jump');assert(i.consume('jump'));i.clear();assert(!i.down('jump'));
 assert.equal(keyCode({key:'Shift',location:2}),'ShiftRight');
});
test('walk and sprint are camera-relative, diagonal-normalized and bounded',()=>{
 const p=createPlayer(0,100);tick(p,{forward:true},60);assert.equal(Math.round(-p.vz),MOVEMENT.walk);
 tick(p,{forward:true,run:true},60);assert.equal(Math.round(-p.vz),48);
 tick(p,{forward:true},60);assert.equal(Math.round(-p.vz),10);
 tick(p,{},60);assert.equal(Math.hypot(p.vx,p.vz),0);
 p.yaw=Math.PI/2;const v=motionIntent(p,{forward:true});assert(v.x< -9.99);assert(Math.abs(v.z)<.01);
 assert(Math.abs(Math.hypot(...Object.values(motionIntent(p,{forward:true,right:true,run:true})))-48)<.001);
 settlePlayer(p,13,100);p.yaw=0;tick(p,{right:true,run:true},120);assert(p.x<=13.5);
});
test('double jump permits exactly one airborne impulse then resets on landing',()=>{
 const p=createPlayer();assert(tick(p,{jumpPress:true}).jumped);tick(p,{},12);assert(p.y>.5&&!p.grounded);
 assert(tick(p,{jumpPress:true}).jumped);assert.equal(p.airJumps,1);
 const vy=p.vy;assert(!tick(p,{jumpPress:true}).jumped);assert(p.vy<vy);
 tick(p,{},120);assert(p.grounded);assert.equal(p.y,0);assert.equal(p.airJumps,0);
 assert(tick(p,{jumpPress:true}).jumped);tick(p,{ascend:true},120);assert(p.grounded);
});
test('flight pad activates automatically, supports climb, descent, and latched landing',()=>{
 const p=createPlayer(FLIGHT_PAD.x,FLIGHT_PAD.z+4);tick(p,{forward:true},45);assert(p.flight);assert(p.y>0);
 const y=p.y;tick(p,{ascend:true},60);assert(p.y>y+8);
 p.pitch=.6;const before=p.y;tick(p,{forward:true},30);assert(p.y>before);
 tick(p,{descend:true},240);assert(!p.flight&&p.grounded);
 settlePlayer(p,FLIGHT_PAD.x,FLIGHT_PAD.z);tick(p,{},60);assert(!p.flight);
 tick(p,{back:true},60);tick(p,{},30);assert(!p.padLatched);
 tick(p,{forward:true},90);assert(p.flight);
});
test('flight collision prevents tunnelling and caps altitude, with safe recovery',()=>{
 const p=createPlayer(0,100);const collision=makeCollisionQuery([{minX:-5,maxX:5,minY:4,maxY:5,minZ:95,maxZ:105}]);assert(launchPlayer(p));
 tick(p,{ascend:true},240,collision);assert(p.y+MOVEMENT.height<=4.001);assert(p.flight);
 tick(p,{descend:true},120,collision);assert(!p.flight&&p.grounded);
 launchPlayer(p);tick(p,{ascend:true,run:true},600);assert(p.y<=MOVEMENT.maxAltitude);
 settlePlayer(p,-54,126);assert.equal(p.y,12);assert(!p.flight&&p.grounded);
});
test('guided transport can cross a flight pad without launching',()=>{
 const p=createPlayer(FLIGHT_PAD.x,FLIGHT_PAD.z);tick(p,{},60,()=>true,{autoPad:false});assert(!p.flight);
});

import {WATER_TOTAL,WATER_SERVICES,initialWater,sanitizeWater,waterValues,waterSummary,calculateCycle,interpolateWater} from '../water.js';
test('Captured Winter: freezing preserves total inventory while downstream delivery collapses',()=>{
 const base=initialWater(),f=calculateCycle(base,{phase:50,gate:48,priority:0});
 assert.deepEqual(waterValues(base),[60,12,12,16,20]);
 assert.deepEqual(waterValues(f.next),[110,0,10,0,0]);
 assert.equal(waterSummary(waterValues(f.next)).fullyServed,0);
 assert.equal(waterSummary(waterValues(f.next)).total,WATER_TOTAL);
 const t=calculateCycle(f.next,{phase:-50,gate:48,priority:0});
 assert.deepEqual(waterValues(t.next),waterValues(base));
});
test('water accounting conserves mass across 1200 sequential cases and all animation stages',()=>{
 let state=initialWater();
 for(let i=0;i<1200;i++){
  const phase=i*37%121-60,gate=i*19%49,priority=i%3;
  const c=calculateCycle(state,{phase,gate,priority});
  for(const stage of c.stages)assert.equal(waterSummary(stage).total,WATER_TOTAL);
  for(let k=1;k<c.stages.length;k++)for(const f of [0,.13,.5,.91,1])assert(Math.abs(waterSummary(interpolateWater(c.stages[k-1],c.stages[k],f)).total-WATER_TOTAL)<1e-8);
  assert(c.next.services.every((v,i)=>v>=0&&v<=WATER_SERVICES[i].demand));
  assert(waterSummary(waterValues(c.next)).delivered<=gate);
  assert(c.next.ice>=0&&c.next.ice<=120&&c.next.reservoir>=0);
  if(c.next.services[priority]<WATER_SERVICES[priority].demand)assert(c.next.services.every((v,i)=>i===priority||v===0));
  assert.deepEqual(sanitizeWater(c.next),c.next);state=c.next;
 }
});
test('closed gate, thaw saturation, priority and malformed or legacy saves',()=>{
 const b=initialWater();assert.deepEqual(calculateCycle(b,{phase:0,gate:0}).next.services,[0,0,0]);
 assert.equal(calculateCycle(b,{phase:-60}).next.ice,0);
 assert.deepEqual(calculateCycle(b,{phase:50,gate:48,priority:2}).next.services,[0,0,10]);
 assert.deepEqual(sanitizeWater({...b,reservoir:999}),b);
 assert.deepEqual(sanitizeWater({...b,services:[100,0,0]}),b);
 const raw=defaultSave();delete raw.water;
 raw.visits=['038'];raw.network.capacity=36;raw.journal=[{title:'Old',note:'Preserve',date:'2026-12-14'}];
 const saved=readSave({getItem:()=>JSON.stringify(raw)});
 assert.deepEqual(saved.water,b);assert.deepEqual(saved.visits,raw.visits);assert.deepEqual(saved.journal,raw.journal);assert.equal(saved.network.capacity,36);
});
test('Glacierthroat raised deck remains a continuous public support, independent of civic deck',()=>{
 assert.equal(floorHeight(19,42),0);assert.equal(floorHeight(47,42),8);assert.equal(floorHeight(54,42),8);assert.equal(floorHeight(54,126),24);
 for(let x=20;x<=47;x++)assert(floorHeight(x,42)>=floorHeight(x-1,42));
 const p=createPlayer(0,42,-Math.PI/2);tick(p,{forward:true},330);assert(p.x>50&&p.x<=60&&p.y===8&&p.grounded);
});

import {SONAR,SONAR_COUNT,soundingPoint,terrainY,modelStrip,initialSonar,sanitizeSonar,withStrip,summarizeSonar,nextStrip} from '../sonar.js';
test('Hadal Cathedral measures bounded relief, unknown strips stay unknown',()=>{
 const state=initialSonar();assert.equal(summarizeSonar(state).coverage,0);assert.equal(summarizeSonar(state).min,null);
 const strip=modelStrip(3);assert.equal(strip.length,9);assert(new Set(strip).size>3);
 const a=withStrip(state,3,strip);assert.equal(summarizeSonar(a).coverage,9);assert.equal(a.rows[2],null);assert.equal(state.rows[3],null);
 assert.throws(()=>withStrip(a,3,strip.map(()=>0)));assert.throws(()=>soundingPoint(7,0));
 assert.deepEqual(withStrip(a,3,strip),a);assert.equal(nextStrip(a,3),4);
});
test('all 63 soundings agree with physical terrain datum; coverage and range update',()=>{
 let s=initialSonar();for(let row=0;row<SONAR.rows;row++){
  const v=modelStrip(row);for(let c=0;c<SONAR.cols;c++){const p=soundingPoint(row,c);assert(Math.abs(v[c]-(SONAR.datum-terrainY(p.x,p.z)))<=.051);assert(v[c]>0&&v[c]<SONAR.datum);}
  s=withStrip(s,row,v);assert.equal(summarizeSonar(s).coverage,(row+1)*9);
 }
 const q=summarizeSonar(s);assert.equal(q.coverage,SONAR_COUNT);assert(q.max-q.min>8);assert.deepEqual(sanitizeSonar(s),s);assert.equal(nextStrip(s,6),6);
 const bad={...s,rows:[...s.rows]};bad.rows[3]=[0];assert.equal(summarizeSonar(bad).coverage,54);
});
test('sonar save migration retains water, electrical configuration and journal',()=>{
 const old=defaultSave();delete old.sonar;old.water=calculateCycle(initialWater(),{phase:50}).next;old.network.capacity=36;old.journal=[{title:'Existing',note:'Preserve',date:'2026-12-14'}];
 const restored=readSave({getItem:()=>JSON.stringify(old)});assert.deepEqual(restored.sonar,initialSonar());assert.deepEqual(restored.water,old.water);assert.deepEqual(restored.journal,old.journal);assert.equal(restored.network.capacity,36);
 assert.equal(floorHeight(-54,42),14);assert.equal(floorHeight(-54,126),12);assert.equal(floorHeight(54,42),8);
});

import {FOREST,PLOTS,STAGE_HEIGHTS,initialForest,neighbors,plotPosition,sanitizeForest,editForest,advanceForest,summarizeForest} from '../forest.js';
test('forest growth propagates locally and never cascades within one model season',()=>{
 const base=initialForest(),a=advanceForest(base),b=advanceForest(a);assert.equal(summarizeForest(a).introduced,1);assert.equal(summarizeForest(b).introduced,4);
 assert.equal(base.stages[12],2);assert.equal(a.stages[12],3);assert.equal(b.stages[12],4);
 assert.deepEqual(neighbors(0),[1,6]);assert(!neighbors(5).includes(6));assert.throws(()=>plotPosition(PLOTS));
 for(let i=0;i<PLOTS;i++)if(a.stages[i]===0&&b.stages[i]===2)assert(neighbors(i).some(j=>a.stages[j]>=3));
});
test('wet replacement differs from balanced growth, isolation blocks spread, dry reverses introduced growth',()=>{
 let wet=initialForest(),balanced={...initialForest(),moisture:1},isolated=editForest(initialForest(),13,'isolate');
 for(let i=0;i<18;i++){wet=advanceForest(wet);balanced=advanceForest(balanced);isolated=advanceForest(isolated);}
 assert(summarizeForest(wet).existing<12);assert.equal(summarizeForest(balanced).existing,12);assert.equal(isolated.stages[13],0);assert(isolated.barriers[13]);
 let dry={...wet,moisture:0};for(let i=0;i<3;i++)dry=advanceForest(dry);assert.equal(summarizeForest(dry).introduced,0);
 assert.equal(summarizeForest(dry).existing,summarizeForest(wet).existing);
 assert.equal(editForest(isolated,13,'seed').stages[13],0);assert.equal(editForest(editForest(isolated,13,'isolate'),13,'seed').stages[13],2);
});
test('forest accounting partitions all 30 plots over varied seasonal controls',()=>{
 for(let variant=0;variant<36;variant++){
  let s=initialForest();for(let t=0;t<48;t++){
   const i=(t*17+variant*3)%PLOTS;s=editForest(s,i,t%2?'seed':'isolate');s=advanceForest({...s,moisture:(t+variant)%3});
   const q=summarizeForest(s);assert.equal(q.bare+q.existing+q.introduced+q.isolated,PLOTS);assert(q.mature<=q.introduced);assert.deepEqual(sanitizeForest(s),s);
  }
 }
 const raw=defaultSave();delete raw.forest;raw.sonar=withStrip(initialSonar(),3,modelStrip(3));raw.water=calculateCycle(initialWater(),{phase:50}).next;raw.network.capacity=36;
 const migrated=readSave({getItem:()=>JSON.stringify(raw)});assert.deepEqual(migrated.forest,initialForest());assert.deepEqual(migrated.sonar,raw.sonar);assert.deepEqual(migrated.water,raw.water);assert.equal(migrated.network.capacity,36);
 assert.equal(floorHeight(-54,-42),10);assert.equal(floorHeight(-54,42),14);
});

import {GEO,GEO_COUNT,BED,STATIONS,initialGeology,sanitizeGeology,geoPosition,adjacentGeo,surfaceUnits,releaseBasalt,flowBasalt,stabilizeBasalt,geoSummary,interpolateGeology} from '../geology.js';
test('Continent Engine pulse flows downhill from a finite reserve and stabilization preserves height',()=>{
 const base=initialGeology();let s=releaseBasalt(base);assert.equal(s.reserve,84);assert.equal(s.mobile[12],36);assert.equal(base.reserve,120);
 const first=flowBasalt(s);assert.equal(first.mobile[13],6);assert.equal(first.mobile[12],30);assert.equal(first.mobile[14],0);
 for(let i=0;i<12;i++)s=flowBasalt(s);
 const q=geoSummary(s);assert.equal(q.changed,13);assert.equal(q.buried,4);assert.equal(q.mobile,36);assert.equal(q.total,120);
 const stabilized=stabilizeBasalt(s);assert.equal(geoSummary(stabilized).solid,36);assert.equal(geoSummary(stabilized).mobile,0);assert.deepEqual(BED.map((_,i)=>surfaceUnits(s,i)),BED.map((_,i)=>surfaceUnits(stabilized,i)));assert.deepEqual(flowBasalt(stabilized).solid,stabilized.solid);
 assert.deepEqual(adjacentGeo(0),[1,6]);assert(!adjacentGeo(5).includes(6));assert.throws(()=>geoPosition(GEO_COUNT));
});
test('geology preserves 120 units across varied pulses, flows, stabilization and intermediate meshes',()=>{
 for(let variant=0;variant<48;variant++){
  let s=initialGeology();
  for(let step=0;step<40;step++){
   const before={...s,vent:(variant+step)%2?12:17,pulse:(variant*7+step*11)%36+1};
   s=step%5===0?releaseBasalt(before):step%7===0?stabilizeBasalt(before):flowBasalt(before);
   assert.equal(geoSummary(s).total,GEO.total);assert.deepEqual(sanitizeGeology(s),s);
   for(const t of [.1,.33,.5,.9]){const v=interpolateGeology(before,s,t);assert(Math.abs(v.reserve+v.solid.reduce((a,b)=>a+b,0)+v.mobile.reduce((a,b)=>a+b,0)-GEO.total)<1e-8);}
  }
 }
 assert.deepEqual(sanitizeGeology({...initialGeology(),reserve:121}),initialGeology());
});
test('geology save migration retains the four existing experiments and public ramps',()=>{
 const old=defaultSave();delete old.geology;old.forest=advanceForest(initialForest());old.sonar=withStrip(initialSonar(),3,modelStrip(3));old.water=calculateCycle(initialWater(),{phase:50}).next;old.network.capacity=36;
 const restored=readSave({getItem:()=>JSON.stringify(old)});assert.deepEqual(restored.geology,initialGeology());for(const k of ['forest','sonar','water','network'])assert.deepEqual(restored[k],old[k]);
 assert.equal(floorHeight(-54,-210),16);assert.equal(floorHeight(-54,-42),10);assert.equal(floorHeight(-54,42),14);
 for(let x=-20;x>=-47;x--)assert(floorHeight(x,-210)>=floorHeight(x+1,-210));
});

import {RES,LINKS,initialResonance,sanitizeResonance,reconstructResonance,simulateResonance,summarizeResonance,restFrame} from '../resonance.js';
test('Singing Crust: propagation, damped comparison, disconnected plates, persistent offset',()=>{
 const base=initialResonance(),a=simulateResonance(base),s=a.next,q=summarizeResonance(s);
 assert.equal(q.broken,2);assert.equal(q.connected,1);assert(s.peaks.slice(1).every(p=>p>0));
 assert(s.offset.some(v=>v!==0));assert.deepEqual(a.frames.at(-1),restFrame(s));
 const repeat=simulateResonance(s);assert(repeat.next.peaks.slice(1).every(p=>p===0));assert.equal(summarizeResonance(repeat.next).broken,2);
 const restored=reconstructResonance(s);assert.equal(summarizeResonance(restored).broken,0);assert.deepEqual(restored.peaks,s.peaks);
 const b=simulateResonance({...restored,damped:true}).next;assert.equal(summarizeResonance(b).connected,6);assert.equal(summarizeResonance(b).broken,0);assert(b.peaks[0]<s.peaks[0]);assert.deepEqual(b.previous,s.peaks);
 assert.deepEqual(simulateResonance(base),a);
});
test('all synthetic modes and source plates produce bounded deterministic frame sequences',()=>{
 for(let source=0;source<6;source++)for(let mode=0;mode<3;mode++)for(let drive=1;drive<=3;drive++)for(const damped of [false,true]){
  let s={...initialResonance(),source,mode,drive,damped};for(let trial=0;trial<3;trial++){
   const a=simulateResonance(s);assert.equal(a.frames.length,153);assert.deepEqual(sanitizeResonance(a.next),a.next);
   let prior=s.wear;for(const f of a.frames){assert(f.displacement.every(v=>Number.isFinite(v)&&Math.abs(v)<=4.8));assert(f.peaks.every(v=>v>=0&&v<=3));assert(f.wear.every((v,i)=>v>=prior[i]-.0001&&v<=1));prior=f.wear;}
   assert(a.next.wear.every((v,i)=>v>=s.wear[i]));s=a.next;
  }
 }
});
test('resonance save migration preserves all five prior experiments',()=>{
 const old=defaultSave();delete old.resonance;old.geology=releaseBasalt(initialGeology());old.forest=advanceForest(initialForest());old.sonar=withStrip(initialSonar(),3,modelStrip(3));old.water=calculateCycle(initialWater(),{phase:50}).next;old.network.capacity=36;
 const restored=readSave({getItem:()=>JSON.stringify(old)});assert.deepEqual(restored.resonance,initialResonance());for(const k of ['geology','forest','sonar','water','network'])assert.deepEqual(restored[k],old[k]);
 assert.equal(floorHeight(58,-210),14);assert.equal(floorHeight(-58,-210),16);assert.deepEqual(sanitizeResonance({...initialResonance(),wear:[Infinity]}).wear,initialResonance().wear);
});

import {CLOUD,initialCloud,sanitizeCloud,simulateCloud,cloudTotals,cloudRest} from '../cloud.js';
test('Ocean Above directs precipitation to a chosen catchment, with a controllable condensation boundary',()=>{
 const b=initialCloud(),a=simulateCloud(b),q=cloudTotals(a.next);
 assert.equal(q.total,180);assert(q.rain>0);assert(a.next.surface[b.source]<30);assert(a.next.surface[b.target]>30);assert(a.frames.some(f=>f.vapor.some(Boolean)));assert(a.frames.some(f=>f.cloud.some(Boolean)));assert(a.frames.some(f=>f.rain.some(Boolean)));
 const hot=simulateCloud({...b,cold:0}).next;assert.equal(cloudTotals(hot).rain,0);assert(cloudTotals(hot).vapor>0);
 const alternate=simulateCloud({...b,target:2}).next;assert(alternate.surface[2]>30);assert.notDeepEqual(alternate.surface,a.next.surface);
 assert.deepEqual(simulateCloud(b),a);assert.equal(cloudRest(a.next).rain.reduce((x,y)=>x+y),0);
});
test('Cloudmaw all control combinations preserve the finite inventory at every step',()=>{
 for(let source=0;source<6;source++)for(let target=0;target<6;target++)for(let heat=0;heat<=3;heat++)for(let cold=0;cold<=3;cold++){
  let s={...initialCloud(),source,target,heat,cold};
  for(let run=0;run<3;run++){const a=simulateCloud(s);assert.equal(a.frames.length,CLOUD.steps);for(const f of a.frames){assert.equal(cloudTotals(f).total,180);assert([...f.surface,...f.vapor,...f.cloud,...f.rain].every(x=>Number.isInteger(x)&&x>=0));}assert.deepEqual(a.next,sanitizeCloud(a.next));assert.deepEqual(a.next.previous,s.rain);s=a.next;}
 }
});
test('Cloudmaw legacy save and corrupted inventory handling preserve six previous labs',()=>{
 const old=defaultSave();delete old.cloud;old.resonance=simulateResonance(initialResonance()).next;old.water=calculateCycle(initialWater(),{phase:50}).next;
 const restored=readSave({getItem:()=>JSON.stringify(old)});assert.deepEqual(restored.cloud,initialCloud());for(const k of ['resonance','geology','forest','sonar','water','network'])assert.deepEqual(restored[k],old[k]);
 const v=simulateCloud(initialCloud()).next;restored.cloud=v;assert.deepEqual(readSave({getItem:()=>JSON.stringify(restored)}).cloud,v);
 assert.deepEqual(sanitizeCloud({...v,surface:[180]}).surface,initialCloud().surface);assert.equal(floorHeight(-54,-126),12);assert.equal(floorHeight(-19,-126),0);
});

import {PRESSURE,AIR_LINKS,initialPressure,sanitizePressure,simulatePressure,pressureTotals,pressureRest} from '../pressure.js';
test('Thinking Atmosphere: pressure pulse, alternating signed flow, circulation, and isolation',()=>{
 const b=initialPressure(),p=simulatePressure(b);
 assert(p.next.last.peak>0&&p.next.last.spread>0);assert(p.frames.some(f=>f.flux.some(v=>v>0)));assert(p.frames.some(f=>f.flux.some(v=>v<0)));
 const a=simulatePressure({...b,mode:1});assert.notDeepEqual(a.frames.map(f=>f.mass),p.frames.map(f=>f.mass));
 const c=simulatePressure({...b,mode:2,isolate:true});assert(c.next.last.circulated>0);assert(c.frames.some(f=>f.flux.filter(Boolean).length===8));
 assert.deepEqual(c.next.mass,b.mass);assert.equal(c.next.last.spread,0);
 const iso=simulatePressure({...b,isolate:true});assert(iso.frames.every(f=>f.mass.slice(9).every(x=>x===20)&&AIR_LINKS.every(([a,b],i)=>b-a!==9||f.flux[i]===0)));
 assert(p.frames.some(f=>f.mass.slice(9).some(x=>x!==20)));assert.deepEqual(simulatePressure(b),p);
});
test('Pressure model conserves inventory and respects layer isolation across all controls',()=>{
 for(let source=0;source<18;source++)for(let mode=0;mode<3;mode++)for(let drive=1;drive<=3;drive++)for(const isolate of [false,true]){
  let s={...initialPressure(),source,mode,drive,isolate};
  for(let run=0;run<3;run++){const r=simulatePressure(s);assert.equal(r.frames.length,PRESSURE.steps);
   for(const f of r.frames){assert.equal(pressureTotals(f.mass).total,360);assert(f.mass.every(x=>Number.isInteger(x)&&x>=0));assert(f.flux.every(Number.isInteger));if(isolate){assert.equal(f.mass.slice(0,9).reduce((a,b)=>a+b,0),s.mass.slice(0,9).reduce((a,b)=>a+b,0));}}
   assert.deepEqual(r.next,sanitizePressure(r.next));assert.deepEqual(r.next.previous,s.mass);s=r.next;}
 }
});
test('Pressure save migration retains all seven previous experiments and rejects corrupt inventories',()=>{
 const old=defaultSave();delete old.pressure;old.cloud=simulateCloud(initialCloud()).next;const v=readSave({getItem:()=>JSON.stringify(old)});
 for(const k of ['cloud','resonance','geology','forest','sonar','water','network'])assert.deepEqual(v[k],old[k]);
 assert.deepEqual(v.pressure,initialPressure());v.pressure=simulatePressure(initialPressure()).next;assert.deepEqual(readSave({getItem:()=>JSON.stringify(v)}).pressure,v.pressure);
 assert.deepEqual(sanitizePressure({...v.pressure,mass:[360]}).mass,initialPressure().mass);assert(pressureRest(v.pressure).flux.every(x=>x===0));assert.equal(floorHeight(54,-126),10);
});

import {SUBSTRATE,initialSubstrate,sanitizeSubstrate,substrateTotals,substrateRest,suitability,simulateSubstrate} from '../substrate.js';
test('Earth Eater: finite feed delivery, isolated output, residue retention, suitability and germination',()=>{
 const b=initialSubstrate(),a=simulateSubstrate(b),q=substrateTotals(a.next);
 assert.equal(q.total,240);assert.equal(a.next.last.delivered,72);assert.equal(a.next.last.product,54);assert.equal(a.next.last.residue,18);
 assert.deepEqual(a.next.beds[0],[18,18,18]);assert.equal(a.next.stage[0],3);assert(a.next.beds.slice(1).every(v=>v.every(x=>x===0)));
 assert(a.frames.some(f=>f.hopper.some(Boolean))&&a.frames.some(f=>f.intake.some(Boolean))&&a.frames.some(f=>f.processor.some(Boolean)));
 const dry=simulateSubstrate({...b,moisture:0}).next;assert.equal(dry.stage[0],0);assert.deepEqual(dry.beds,a.next.beds);assert(suitability(a.next.beds[0],1)>suitability(a.next.beds[0],0));
 const coarse=simulateSubstrate({...b,grade:0}).next;assert(coarse.last.product<a.next.last.product);assert(coarse.last.residue>a.next.last.residue);
 const next=simulateSubstrate({...a.next,target:4}).next;assert.deepEqual(next.beds[0],a.next.beds[0]);assert(next.beds[4].some(Boolean));assert.deepEqual(simulateSubstrate(b),a);
});
test('Substrate total and all three provenance stocks are conserved in all control combinations and every frame',()=>{
 const sum=(a)=>a.reduce((x,y)=>x+y,0);
 for(let recipe=0;recipe<3;recipe++)for(let rate=1;rate<=3;rate++)for(let grade=0;grade<3;grade++)for(let moisture=0;moisture<3;moisture++)for(let target=0;target<6;target++){
  let s={...initialSubstrate(),recipe,rate,grade,moisture,target};
  for(let run=0;run<3;run++){const r=simulateSubstrate(s);assert.equal(r.frames.length,SUBSTRATE.steps);
    for(const f of r.frames){assert.equal(substrateTotals(f).total,240);for(let k=0;k<3;k++)assert.equal(f.feed[k]+f.hopper[k]+f.intake[k]+f.processor[k]+f.residue[k]+sum(f.beds.map(b=>b[k])),80);assert(f.stage.every(x=>Number.isInteger(x)&&x>=0&&x<=4));}
    assert.equal(r.next.last.delivered,r.next.last.product+r.next.last.residue);assert.deepEqual(r.next,sanitizeSubstrate(r.next));assert.deepEqual(r.next.previous,s.stage);assert.equal(substrateTotals(r.next).total,240);s=r.next;
  }
 }
});
test('Substrate legacy save migration, malformed data and raised gallery are bounded',()=>{
 const old=defaultSave();delete old.substrate;old.pressure=simulatePressure(initialPressure()).next;old.cloud=simulateCloud(initialCloud()).next;const v=readSave({getItem:()=>JSON.stringify(old)});
 for(const k of ['pressure','cloud','resonance','geology','forest','sonar','water','network'])assert.deepEqual(v[k],old[k]);
 assert.deepEqual(v.substrate,initialSubstrate());v.substrate=simulateSubstrate(initialSubstrate()).next;assert.deepEqual(readSave({getItem:()=>JSON.stringify(v)}).substrate,v.substrate);
 assert.deepEqual(sanitizeSubstrate({...v.substrate,feed:[240]}).feed,initialSubstrate().feed);assert.deepEqual(sanitizeSubstrate({...initialSubstrate(),feed:[81,79,80]}).feed,initialSubstrate().feed);assert(substrateRest(v.substrate).processor.every(x=>x===0));assert.equal(floorHeight(54,-42),12);
});

import {URBAN,LOTS,PASSAGES,initialUrban,sanitizeUrban,urbanSummary,urbanRest,simulateUrban,reclaimUrban} from '../urban.js';
test('Spiremolt: skyline growth, accessible floors, passage husks and material-preserving reclamation',()=>{
 const b=initialUrban(),a=simulateUrban(b),q=urbanSummary(a.next);
 assert.equal(LOTS.length,16);assert.equal(PASSAGES.length,24);assert.equal(urbanSummary(b).levels,21);
 assert.equal(q.total,240);assert.equal(q.levels,45);assert.equal(q.blocked,10);assert.equal(q.connected,13);assert.equal(q.accessible,31);assert(q.accessible<q.levels);
 assert.equal(a.next.last.built,24);assert.equal(a.next.reserve,b.reserve-72);assert.deepEqual(simulateUrban(b),a);
 const managed=simulateUrban({...b,collect:true}).next,m=urbanSummary(managed);assert.deepEqual(managed.levels,a.next.levels);assert.equal(m.connected,16);assert.equal(m.accessible,m.levels);assert.equal(managed.collected,24);
 const fixed=reclaimUrban(a.next),f=urbanSummary(fixed);assert.deepEqual(fixed.levels,a.next.levels);assert.equal(f.blocked,0);assert.equal(f.accessible,q.levels);assert.equal(fixed.collected,24);assert.equal(f.total,240);
 const distributed=simulateUrban({...b,mode:1}).next;assert.notDeepEqual(distributed.levels,a.next.levels);
});
test('Urban lattice maintains every material unit, bounded geometry, and independent reachability for all controls',()=>{
 for(let target=0;target<16;target++)for(let mode=0;mode<3;mode++)for(let intensity=1;intensity<=3;intensity++)for(const collect of [false,true]){
  let s={...initialUrban(),target,mode,intensity,collect};
  for(let run=0;run<3;run++){const r=simulateUrban(s);assert.equal(r.frames.length,URBAN.steps);
   for(const f of r.frames){const q=urbanSummary(f);assert.equal(q.total,240);assert(f.levels.every(x=>Number.isInteger(x)&&x>=1&&x<=7));assert(f.husk.every(x=>Number.isInteger(x)&&x>=0));assert(f.reserve>=0);assert(q.accessible<=q.levels);assert(q.connected>=2&&q.connected<=16);
    // Independently flood-fill from the two entrances until no new lot is reachable.
    const seen=new Set([4,8]);let changed=true;while(changed){changed=false;PASSAGES.forEach(([a,b],i)=>{if(f.husk[i]>=2)return;if(seen.has(a)&&!seen.has(b)){seen.add(b);changed=true;}else if(seen.has(b)&&!seen.has(a)){seen.add(a);changed=true;}});}
    assert.deepEqual(q.reachable,LOTS.map((_,i)=>seen.has(i)));assert.equal(q.accessible,f.levels.reduce((n,v,i)=>n+(seen.has(i)?v:0),0));
   }
   assert.deepEqual(r.next,sanitizeUrban(r.next));assert.deepEqual(r.next.previous.levels,s.levels);s=r.next;
  }
  const fixed=reclaimUrban(s);assert.equal(urbanSummary(fixed).total,240);assert.equal(urbanSummary(fixed).connected,16);assert.deepEqual(fixed.levels,s.levels);
 }
});
test('Urban save migration retains nine previous labs and rejects malformed inventory',()=>{
 const old=defaultSave();delete old.urban;old.substrate=simulateSubstrate(initialSubstrate()).next;const v=readSave({getItem:()=>JSON.stringify(old)});
 for(const k of ['substrate','pressure','cloud','resonance','geology','forest','sonar','water','network'])assert.deepEqual(v[k],old[k]);assert.deepEqual(v.urban,initialUrban());
 v.urban=simulateUrban(initialUrban()).next;assert.deepEqual(readSave({getItem:()=>JSON.stringify(v)}).urban,v.urban);assert.deepEqual(sanitizeUrban({...v.urban,reserve:10000}).levels,initialUrban().levels);assert.equal(urbanRest(v.urban).active,-1);assert.equal(floorHeight(54,126),24);
});

import {FREQ,TRANSMITTER,RECEIVERS,BURSTS,initialFrequency,sanitizeFrequency,signalDistance,measureBurst,frequencyRest,simulateFrequency} from '../frequency.js';
test('Last Frequency: clear path, dust corruption, reference recovery and selectable spatial path',()=>{
 const b=initialFrequency(),clear=measureBurst({...b,dust:0}),poor=measureBurst(b),corrected=measureBurst({...b,recover:true});
 assert.equal(clear.rawCorrect,12);assert.equal(poor.rawCorrect,7);assert.equal(poor.deliveredCorrect,7);assert.equal(corrected.recoveredCorrect,12);assert.equal(corrected.deliveredCorrect,12);
 assert.deepEqual(poor.samples.map(x=>[x.i,x.q,x.raw,x.recovered]),corrected.samples.map(x=>[x.i,x.q,x.raw,x.recovered]));
 assert.equal(measureBurst({...b,dust:3}).rawCorrect,6);assert(signalDistance(0)<signalDistance(1)&&signalDistance(1)<signalDistance(2));assert.notDeepEqual(measureBurst({...b,band:2}).samples,poor.samples);
 const a=simulateFrequency(b);assert.deepEqual(simulateFrequency(b),a);assert.equal(a.frames.length,24);assert.equal(a.frames.at(-1).received,12);
 const second=simulateFrequency({...a.next,recover:true}).next;assert.equal(second.trials,2);assert.deepEqual(second.previous,a.next.last);assert.equal(second.last.deliveredCorrect,12);
});
test('Signal measurements are deterministic, bounded and count actual decoded symbols for all controls',()=>{
 for(let receiver=0;receiver<3;receiver++)for(let band=0;band<3;band++)for(let burst=0;burst<3;burst++)for(let dust=0;dust<=3;dust++)for(const recover of [false,true]){
  let s={...initialFrequency(),receiver,band,burst,dust,recover};
  for(let run=0;run<3;run++){const r=simulateFrequency(s),m=r.next.last;assert.equal(m.samples.length,12);assert(m.amplitude>=.19&&m.amplitude<=1);assert.equal(m.distance,Math.round(Math.hypot(RECEIVERS[receiver].x-TRANSMITTER.x,RECEIVERS[receiver].y-TRANSMITTER.y,RECEIVERS[receiver].z-TRANSMITTER.z)*1000)/1000);
   for(const [i,f] of r.frames.entries()){assert.equal(f.received,Math.floor((i+1)/2));assert.equal(f.symbol,BURSTS[burst][Math.floor(i/2)]);assert(f.progress>0&&f.progress<=1);assert.deepEqual(f.measurement,m);}
   for(const [i,x] of m.samples.entries()){assert.equal(x.symbol,BURSTS[burst][i]);assert([-1,1].includes(x.raw)&&[-1,1].includes(x.recovered));assert.equal(x.delivered,recover?x.recovered:x.raw);assert([x.i,x.q,x.strength,x.reference].every(Number.isFinite));assert(x.strength>=0&&x.strength<=2);}
   assert.equal(m.rawCorrect,m.samples.filter(x=>x.raw===x.symbol).length);assert.equal(m.recoveredCorrect,m.samples.filter(x=>x.recovered===x.symbol).length);assert.equal(m.deliveredCorrect,m.samples.filter(x=>x.delivered===x.symbol).length);
   assert.deepEqual(r.next,sanitizeFrequency(r.next));assert.deepEqual(r.next.previous,s.last);s=r.next;
  }
 }
});
test('Signal save migration retains ten previous labs and recomputes untrusted saved measurements',()=>{
 const old=defaultSave();delete old.frequency;old.urban=simulateUrban(initialUrban()).next;const v=readSave({getItem:()=>JSON.stringify(old)});
 for(const k of ['urban','substrate','pressure','cloud','resonance','geology','forest','sonar','water','network'])assert.deepEqual(v[k],old[k]);assert.deepEqual(v.frequency,initialFrequency());
 v.frequency=simulateFrequency(initialFrequency()).next;assert.deepEqual(readSave({getItem:()=>JSON.stringify(v)}).frequency,v.frequency);
 const malformed={...v.frequency,last:{...v.frequency.last,rawCorrect:999,samples:[]}};assert.deepEqual(sanitizeFrequency(malformed).last,v.frequency.last);assert.equal(sanitizeFrequency({...v.frequency,last:{receiver:100}}).last,null);
 assert.equal(frequencyRest(v.frequency).received,12);assert.equal(frequencyRest(v.frequency).active,false);assert.equal(floorHeight(-54,210),16);
});

import {GRAMMAR,initialGrammar,sanitizeGrammar,interpretGrammar,grammarRest,simulateGrammar} from '../grammar.js';
test('Lexiclast distinguishes source intent, interpretation and accepted command; guard and silence never actuate',()=>{
 const start=initialGrammar(),first=simulateGrammar(start).next;
 assert.deepEqual(first.last.source,['REFUSE','OPEN','Gate A']);assert.deepEqual(first.last.rewritten,['ORDER','OPEN','Gate A']);assert.equal(first.last.altered,1);assert.equal(first.last.outcome,'ACCEPTED');assert.deepEqual(first.gates,[true,false,false]);
 const guarded=simulateGrammar({...first,audit:true,target:1}).next;assert.equal(guarded.last.outcome,'REJECTED');assert.deepEqual(guarded.gates,first.gates);assert.deepEqual(guarded.previous,first.last);
 const silent=simulateGrammar({...guarded,audit:false,silent:true,intent:3,target:2}).next;assert.equal(silent.last.delivered,null);assert.equal(silent.last.outcome,'SILENT');assert.deepEqual(silent.gates,first.gates);
 const faithful=simulateGrammar({...silent,silent:false,mode:0,action:1,intent:0}).next;assert.equal(faithful.last.outcome,'OBSERVED');assert.equal(faithful.last.altered,0);assert.deepEqual(faithful.gates,first.gates);
 const close=simulateGrammar({...faithful,intent:3,target:0}).next;assert.equal(close.last.outcome,'ACCEPTED');assert(close.last.changedGate);assert.deepEqual(close.gates,[false,false,false]);
});
test('Grammar trials are deterministic and all 288 controls preserve isolated gate invariants, including all prior gate states',()=>{
 for(let intent=0;intent<4;intent++)for(let action=0;action<3;action++)for(let target=0;target<3;target++)for(let mode=0;mode<2;mode++)for(const audit of [false,true])for(const silent of [false,true]){
  const c={intent,action,target,mode,audit,silent},expected=silent?'SILENT':audit&&mode&&intent!==3?'REJECTED':mode||intent===3?'ACCEPTED':'OBSERVED';
  for(let mask=0;mask<8;mask++){const before=[0,1,2].map(i=>!!(mask&(1<<i))),m=interpretGrammar(c,before);assert.equal(m.outcome,expected);assert.equal(m.altered,mode&&intent!==3?1:0);assert.equal(m.actuated,expected==='ACCEPTED');if(silent)assert.equal(m.delivered,null);
   const after=[...before];if(expected==='ACCEPTED'&&action<2)after[target]=action===0;assert.deepEqual(m.after,after);assert.equal(m.changedGate,after[target]!==before[target]);assert.deepEqual(m,interpretGrammar(c,before));
  }
  const s={...initialGrammar(),...c},r=simulateGrammar(s);assert.equal(r.frames.length,GRAMMAR.steps);assert.deepEqual(r,simulateGrammar(s));for(const f of r.frames.slice(0,-1))assert.deepEqual(f.gates,s.gates);assert.deepEqual(r.frames.at(-1).gates,r.next.gates);
 }
});
test('Grammar legacy migration retains eleven prior labs and recomputes untrusted gate snapshots',()=>{
 const old=defaultSave();delete old.grammar;old.frequency=simulateFrequency(initialFrequency()).next;
 const v=readSave({getItem:()=>JSON.stringify(old)});for(const k of ['network','water','sonar','forest','geology','resonance','cloud','pressure','substrate','urban','frequency'])assert.deepEqual(v[k],old[k]);assert.deepEqual(v.grammar,initialGrammar());
 v.grammar=simulateGrammar(initialGrammar()).next;assert.deepEqual(readSave({getItem:()=>JSON.stringify(v)}).grammar,v.grammar);
 const corrupt={...v.grammar,gates:[false,true,true],last:{...v.grammar.last,outcome:'SILENT',after:[false,true,true]}};assert.deepEqual(sanitizeGrammar(corrupt),v.grammar);assert.deepEqual(sanitizeGrammar({...v.grammar,last:{target:99}}).gates,[false,false,false]);assert.equal(grammarRest(v.grammar).stage,4);
 assert.equal(floorHeight(19,210),0);assert.equal(floorHeight(47,210),14);assert.equal(floorHeight(54,210),14);
});

import {RESEARCH_SITES,CIRCUITS,ALL_RESEARCH_IDS,initialResearch,sanitizeResearch,captureObservation,addObservation,toggleBookmark,moveBookmark,selectResearchRoute,researchRouteIds,researchProgress,nextResearchSite,compareObservations} from '../research.js';
test('Research circuits partition all twelve precincts and record actual model fields, not a fabricated cross-model score',()=>{
 const s=defaultSave(),date='2026-12-17T12:00:00.000Z';
 assert.deepEqual([...CIRCUITS.flatMap(c=>c.sites)].sort(),SITES.map(x=>x.id).sort());assert.equal(ALL_RESEARCH_IDS.length,12);
 s.geology=releaseBasalt(s.geology);s.resonance=simulateResonance(s.resonance).next;s.cloud=simulateCloud(s.cloud).next;s.pressure=simulatePressure(s.pressure).next;s.forest=advanceForest(s.forest);s.substrate=simulateSubstrate(s.substrate).next;s.sonar=withStrip(s.sonar,0,modelStrip(0));s.water=calculateCycle(s.water).next;s.urban=simulateUrban(s.urban).next;s.frequency=simulateFrequency(s.frequency).next;s.grammar=simulateGrammar(s.grammar).next;
 let r=initialResearch();for(const id of ALL_RESEARCH_IDS){const snap=captureObservation(id,s,solve(s.network),date);assert(snap,id);assert.equal(snap.values.length,RESEARCH_SITES[id].metrics.length);r=addObservation(r,id,snap);}
 assert.deepEqual(researchProgress(r),{total:12,observed:12,compared:0});assert.deepEqual(r.records['032'][0].values,[7,12,7]);assert.deepEqual(r.records['045'][0].values,[1,1,1]);assert.deepEqual(r.records['039'][0].values,[45,31,10]);assert.equal(r.records['022'][0].values[0],9);
 assert.equal(captureObservation('032',defaultSave(),null,date),null);assert.equal(captureObservation('022',defaultSave(),null,date),null);assert.equal(captureObservation('invalid',s,null,date),null);
});
test('Research passport deduplicates observations, retains two distinct readings, preserves typed deltas and routes',()=>{
 let r=initialResearch();const date='2026-12-17T12:00:00.000Z',a={date,context:'Burst 1',values:[7,12,7]},b={date,context:'Burst 2',values:[7,12,12]},c={date,context:'Burst 3',values:[12,12,12]};
 r=addObservation(r,'032',a);r=addObservation(r,'032',{...a,date:'2026-12-17T12:00:01.000Z'});assert.equal(r.records['032'].length,1);
 r=addObservation(r,'032',b);assert.deepEqual(compareObservations(r,'032'),[0,0,5]);r=addObservation(r,'032',c);assert.deepEqual(r.records['032'],[b,c]);assert.deepEqual(compareObservations(r,'032'),[5,0,0]);
 r=toggleBookmark(toggleBookmark(r,'032'),'045');r=moveBookmark(r,'045',-1);r=selectResearchRoute(r,'bookmarks');assert.deepEqual(researchRouteIds(r),['045','032']);assert.equal(nextResearchSite(r),'045');assert.deepEqual(researchProgress(r,researchRouteIds(r)),{total:2,observed:1,compared:1});
 r=toggleBookmark(r,'045');assert.deepEqual(researchRouteIds(r),['032']);assert.equal(nextResearchSite(r),null);assert.deepEqual(sanitizeResearch(r),r);
});
test('Research storage sanitizes malformed records and preserves previous laboratory and journal data without inventing stamps',()=>{
 const old=defaultSave();delete old.research;old.frequency=simulateFrequency(initialFrequency()).next;old.visits=['032'];old.journal=[{date:'2026-12-17T12:00:00.000Z',title:'Old observation',note:'Legacy note'}];
 const migrated=readSave({getItem:()=>JSON.stringify(old)});assert.deepEqual(migrated.research,initialResearch());for(const k of ['network','water','sonar','forest','geology','resonance','cloud','pressure','substrate','urban','frequency','grammar','visits','journal'])assert.deepEqual(migrated[k],old[k]);
 const good={date:'2026-12-17T12:00:00.000Z',context:'Burst 1',values:[7,12,7]},bad={...good,values:[99,12,7]};
 const s=sanitizeResearch({version:1,route:'bad',bookmarks:['032','032','unknown','045'],records:{'032':[bad,good,{...good,date:'not-a-date'}],unknown:[good],'045':[good]}});assert.equal(s.route,'all');assert.deepEqual(s.bookmarks,['032','045']);assert.deepEqual(s.records,{'032':[good]});migrated.research=s;assert.deepEqual(readSave({getItem:()=>JSON.stringify(migrated)}).research,s);
});

import {SPECIMENS,GENESIS,FAMILIES,RESIDENTS,OWNER_APPROVAL,filterSpecimens,qualification} from '../specimens.js';
import {existsSync,readFileSync} from 'node:fs';
import {PHOTO_SLOTS,PHOTO_LIMIT,recordPrint,sanitizePhotos,photoSlot} from '../photography.js';
test('expanded source register has 58 unique operating strains, eight families and two distinct genesis nodes',()=>{
 assert.equal(SPECIMENS.length,58);assert.equal(new Set(SPECIMENS.map(s=>s.name)).size,58);assert.equal(FAMILIES.length,8);assert.equal(GENESIS.length,2);
 assert.equal(filterSpecimens('', '',true).length,12);assert.equal(filterSpecimens('lexiclast')[0].siteId,'045');assert.equal(filterSpecimens('','Fluxborne').length,8);
 assert.equal(SPECIMENS.filter(s=>s.reference==='header-checked').length,3);assert.equal(SPECIMENS.filter(s=>s.reference==='metadata-located').length,9);
 // Only owner-approved precinct identities with an installed, provenance-recorded model qualify.
 const eligible=SPECIMENS.filter(s=>qualification(s).eligible).map(s=>s.name).sort();
 assert.deepEqual(eligible,RESIDENTS.map(r=>r.name).sort());assert.equal(OWNER_APPROVAL.date,'2026-12-17');
 assert(SPECIMENS.filter(s=>!s.siteId).every(s=>!qualification(s).eligible));
 assert.equal(qualification({pixelsReviewed:true,approvedVisual:true,approvedModel:true,publicReleaseApproved:true}).eligible,false,'an anonymous record without an installed model never qualifies');
 assert.equal(qualification({name:'Granithelion',siteId:null,pixelsReviewed:true,approvedVisual:true,approvedModel:true,publicReleaseApproved:true}).eligible,false,'approval alone without a model does not qualify');
});
test('every resident model is a real precinct identity, shipped by the build and imports only the vendored three module',()=>{
 const build=readFileSync(new URL('../scripts/build.py',import.meta.url),'utf8');assert.match(build,/drakken/);
 for(const r of RESIDENTS){
  const site=SPECIMENS.find(s=>s.name===r.name);assert.equal(site?.siteId,r.siteId);assert.match(r.source,/^westkitty\/(Dex_Sculpt@[0-9a-f]{7} |drakken_zoo original procedural model from Starsilk plate \d{3} )/);
  const url=new URL('../'+r.module,import.meta.url);assert(existsSync(url),r.module);const code=readFileSync(url,'utf8');
  const deps=[...code.matchAll(/^import .* from ["']([^"']+)["']/gm)].map(m=>m[1]);assert.equal(deps.length,1,r.module);assert(['../vendor/three.module.js','./kit.js'].includes(deps[0]),r.module+' imports '+deps[0]);assert.match(code,new RegExp('export\\s*(\\{[^}]*|function\\s+)'+r.factory+'\\b'));
 }
 assert.deepEqual(RESIDENTS.map(r=>r.siteId).sort(),SPECIMENS.filter(s=>s.siteId).map(s=>s.siteId).sort(),'every research precinct has a living resident');
 const habitat=readFileSync(new URL('../drakken-habitat.js',import.meta.url),'utf8');for(const r of RESIDENTS)assert(habitat.includes(r.factory)&&habitat.includes("'"+r.siteId+"'"));
});
test('contact prints are bounded, scoped, migratable and reject malformed records',()=>{
 const img='data:image/jpeg;base64,/9j/AA==',date='2026-12-17T12:00:00.000Z',record={image:img,date,lighting:'day'};
 assert.equal(PHOTO_SLOTS.length,13);assert.deepEqual(sanitizePhotos(null),{});
 assert.equal(photoSlot({id:'045'},true),'045');assert.equal(photoSlot({id:'045'},false),'avenue');assert.equal(photoSlot(null,true),'avenue');
 assert.equal(recordPrint({},'intruder',record),null);assert.equal(recordPrint({},'001',{...record,image:'data:image/svg+xml;base64,AAAA'}),null);
 assert.equal(recordPrint({},'001',{...record,image:'data:image/jpeg;base64,/9j/'+'A'.repeat(PHOTO_LIMIT)}),null);
 assert.equal(recordPrint({},'001',{...record,date:'invalid'}),null);
 let photos=recordPrint({},'001',record);photos=recordPrint(photos,'045',{...record,lighting:'night'});photos=recordPrint(photos,'001',{...record,lighting:'night'});
 assert.equal(Object.keys(photos).length,2);assert.equal(photos['001'].lighting,'night');assert.deepEqual(sanitizePhotos({...photos,unknown:record}),photos);
});
