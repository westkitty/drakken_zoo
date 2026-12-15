import test from 'node:test';
import assert from 'node:assert/strict';
import {SITES,NAMES,initialNetwork,sanitizeNetwork,solve,routeTo,defaultSave,readSave,saveState,canWalk,siteNear,tourWaypoints,floorHeight} from '../simulation.js';
test('12 unique catalog sites, 6 pairs, connected public paths',()=>{
 assert.equal(SITES.length,12);assert.equal(new Set(SITES.map(s=>s.id)).size,12);
 for(const s of SITES){assert.equal(siteNear(s.side*54,s.z),s);for(let x=0;x<=60;x++)assert(canWalk(x*s.side,s.z));assert(!canWalk(61*s.side,s.z));for(let z=-263;z<=274;z++)assert(canWalk(0,z));assert.deepEqual(tourWaypoints(0,0,s).at(-1),{x:s.side*54,z:s.z});}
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

test('elevated civic observation ramp is continuous and bounded',()=>{assert.equal(floorHeight(-19,126),0);assert.equal(floorHeight(-47,126),12);assert.equal(floorHeight(-54,126),12);assert.equal(floorHeight(-54,210),0);for(let x=-20;x>=-47;x--)assert(floorHeight(x,126)>=floorHeight(x+1,126));});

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
