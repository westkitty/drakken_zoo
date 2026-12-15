import {canWalk,floorHeight} from './simulation.js';

// Input semantics from Museum of Me, pinned at 474f4ee0974ee28082b1d26251afa16569dfa0db.
// Speeds are deliberately adapted to DRAXIS's much larger survey axis.
export const MOVEMENT=Object.freeze({walk:10,run:48,flight:18,flightRun:48,accel:112,friction:132,gravity:22,jump:7.2,airJump:6,launch:8.5,launchDecay:12,maxAltitude:68,eye:2.4,radius:.36,height:2.6});
export const FLIGHT_PAD=Object.freeze({x:7,z:260,radius:2.75});
export const BINDINGS=Object.freeze({KeyW:'forward',ArrowUp:'forward',KeyS:'back',ArrowDown:'back',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyQ:'lookLeft',KeyE:'lookRight',PageUp:'lookUp',PageDown:'lookDown',ShiftLeft:'run',ShiftRight:'run',Space:'jump',ControlLeft:'descend',ControlRight:'descend',KeyC:'descend',KeyF:'interact',Enter:'interact',KeyM:'map',KeyJ:'journal',KeyO:'settings'});
export const EDGE_ACTIONS=new Set(['jump','interact','map','journal','settings']);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function keyCode(e){
 if(BINDINGS[e.code])return e.code;
 const k=e.key||'';
 if(k===' ')return 'Space';
 if(k==='Shift')return e.location===2?'ShiftRight':'ShiftLeft';
 if(k==='Control')return e.location===2?'ControlRight':'ControlLeft';
 if(k.length===1&&/[a-z]/i.test(k))return 'Key'+k.toUpperCase();
 return k;
}
// Physical sources remain independent: releasing W cannot cancel held Up.
export class InputState{
 constructor(){this.held=new Map();this.edges=new Set();}
 press(source,action,repeat=false){if(!action||repeat||this.held.has(source))return false;this.held.set(source,action);if(EDGE_ACTIONS.has(action))this.edges.add(action);return true;}
 release(source){this.held.delete(source);}
 down(action){for(const a of this.held.values())if(a===action)return true;return false;}
 consume(action){return this.edges.delete(action);}
 clear(){this.held.clear();this.edges.clear();}
}
export function createPlayer(x=0,z=271,yaw=0,pitch=.09){return {x,z,y:floorHeight(x,z),yaw,pitch,vx:0,vz:0,vy:0,grounded:true,airJumps:0,flight:false,leftGround:false,launch:0,padLatched:false,landing:false,lastSafe:{x,z}};}
export const padDistance=p=>Math.hypot(p.x-FLIGHT_PAD.x,p.z-FLIGHT_PAD.z);
export function onPad(p){return padDistance(p)<=FLIGHT_PAD.radius;}
export function settlePlayer(p,x=p.x,z=p.z){
 p.x=x;p.z=z;p.y=floorHeight(x,z);p.vx=p.vz=p.vy=0;p.grounded=true;p.airJumps=0;p.flight=false;p.leftGround=false;p.launch=0;p.landing=false;p.padLatched=onPad(p);p.lastSafe={x,z};
}
export function launchPlayer(p){
 if(p.flight||!p.grounded)return false;
 p.flight=true;p.grounded=false;p.leftGround=false;p.launch=MOVEMENT.launch;p.vx=p.vz=p.vy=0;p.airJumps=0;p.landing=false;p.padLatched=true;return true;
}
export function motionIntent(p,input){
 let f=Number(!!input.forward)-Number(!!input.back),r=Number(!!input.right)-Number(!!input.left);
 const len=Math.max(1,Math.hypot(f,r));f/=len;r/=len;
 const sin=Math.sin(p.yaw),cos=Math.cos(p.yaw),cp=p.flight?Math.cos(p.pitch):1;
 let x=-sin*f*cp+cos*r,z=-cos*f*cp-sin*r,y=p.flight?Math.sin(p.pitch)*f+Number(!!input.ascend)-Number(!!input.descend):0;
 const norm=Math.max(1,Math.hypot(x,y,z));
 const speed=p.flight?(input.run?MOVEMENT.flightRun:MOVEMENT.flight):(input.run?MOVEMENT.run:MOVEMENT.walk);
 return {x:x/norm*speed,y:y/norm*speed,z:z/norm*speed};
}
export function stepPlayer(p,input,dt,occupy=()=>true,{autoPad=true}={}){
 const event={launched:false,landed:false,jumped:false,blockedLanding:false};
 if(!Number.isFinite(dt)||dt<=0||dt>.1)return event;
 const ground=()=>floorHeight(p.x,p.z);
 if(padDistance(p)>FLIGHT_PAD.radius+.65)p.padLatched=false;
 if(autoPad&&p.grounded&&onPad(p)&&!p.padLatched){event.launched=launchPlayer(p);}
 const m=motionIntent(p,input);
 if(p.flight){
   p.vx=m.x;p.vz=m.z;
   if(input.forward||input.back||input.left||input.right||input.ascend||input.descend)p.landing=false;
 }else{
   const dx=m.x-p.vx,dz=m.z-p.vz,d=Math.hypot(dx,dz),max=(Math.hypot(m.x,m.z)>.01?MOVEMENT.accel:MOVEMENT.friction)*dt;
   const t=d>max?max/d:1;p.vx+=dx*t;p.vz+=dz*t;
   if(input.jumpPress){
     if(p.grounded){p.vy=MOVEMENT.jump;p.grounded=false;p.airJumps=0;event.jumped=true;}
     else if(p.airJumps<1){p.vy=MOVEMENT.airJump;p.airJumps++;event.jumped=true;}
   }
 }
 // Substeps prevent sprint/flight tunnelling through thin architectural solids.
 const dx=p.vx*dt,dz=p.vz*dt,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.24));
 for(let i=0;i<n;i++){
   const x=p.x+dx/n,z=p.z+dz/n;
   const yFor=(xx,zz)=>p.grounded?floorHeight(xx,zz):Math.max(p.y,floorHeight(xx,zz));
   if(canWalk(x,p.z)&&occupy(x,yFor(x,p.z),p.z))p.x=x;else p.vx=0;
   if(canWalk(p.x,z)&&occupy(p.x,yFor(p.x,z),z))p.z=z;else p.vz=0;
 }
 const support=ground();
 if(p.flight){
   const vy=(p.landing?-MOVEMENT.flight:m.y)+p.launch;
   p.launch=Math.max(0,p.launch-MOVEMENT.launchDecay*dt);
   const proposed=clamp(p.y+vy*dt,support,MOVEMENT.maxAltitude);
   if(occupy(p.x,proposed,p.z))p.y=proposed;
   else {p.launch=0;if(p.landing){p.landing=false;event.blockedLanding=true;}}
   if(p.y-support>=1.2)p.leftGround=true;
   if((p.leftGround||input.descend||p.landing)&&p.y<=support+.001){settlePlayer(p);event.landed=true;}
 }else if(p.grounded){p.y=support;p.vy=0;}
 else{
   p.vy-=MOVEMENT.gravity*dt;
   const proposed=p.y+p.vy*dt;
   if(proposed<=support&&p.vy<=0){p.y=support;p.vy=0;p.grounded=true;p.airJumps=0;event.landed=true;}
   else if(occupy(p.x,Math.max(support,proposed),p.z)){p.y=Math.max(support,proposed);}
   else if(p.vy>0)p.vy=0;
   else { // A non-walkable overhead solid blocks descent; recover to real support.
     const safe=p.lastSafe;settlePlayer(p,safe.x,safe.z);event.landed=true;
   }
 }
 if(p.grounded){p.lastSafe={x:p.x,z:p.z};if(autoPad&&onPad(p)&&!p.padLatched){event.launched=launchPlayer(p);}}
 return event;
}
export function makeCollisionQuery(boxes){
 return (x,y,z)=>{const r=MOVEMENT.radius,h=MOVEMENT.height;
  for(const b of boxes)if(x+r>b.minX&&x-r<b.maxX&&z+r>b.minZ&&z-r<b.maxZ&&y+h>b.minY+.001&&y+.018<b.maxY)return false;
  return true;
 };
}
