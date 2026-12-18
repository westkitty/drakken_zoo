import * as T from './vendor/three.module.js';
import {SITES,COORDS,NAMES,LINKS_A,LINKS_B} from './simulation.js';
import {FLIGHT_PAD,makeCollisionQuery} from './locomotion.js';
import {initialGrammar,grammarRest,TARGETS} from './grammar.js';
import {FREQ,TRANSMITTER,RECEIVERS,initialFrequency,frequencyRest} from './frequency.js';
import {URBAN,LOTS,PASSAGES,initialUrban,urbanRest,urbanSummary} from './urban.js';
import {BED_POSITIONS,initialSubstrate,substrateRest} from './substrate.js';
import {CHAMBERS,AIR_LINKS,initialPressure,pressureRest} from './pressure.js';
import {ZONES as CLOUD_ZONES,initialCloud,cloudRest} from './cloud.js';
import {NODES as RES_NODES,LINKS as RES_LINKS,initialResonance,restFrame} from './resonance.js';
import {GEO,GEO_COUNT,BED,VENTS,STATIONS,geoPosition,initialGeology} from './geology.js';
import {FOREST,PLOTS,STAGE_HEIGHTS,plotPosition,initialForest} from './forest.js';
import {SONAR,SONAR_COUNT,soundingPoint,terrainY,roundDepth,depthColor} from './sonar.js';
import {WATER_SERVICES,WATER_TOTAL,waterValues,initialWater} from './water.js';
import {createResidents} from './drakken-habitat.js';
import {addForgeGallery} from './forge-gallery.js';
export function createWorld(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(67,1,.15,2000);
 camera.rotation.order='YXZ';scene.background=new T.Color(0xa5afb2);scene.fog=new T.FogExp2(0xa5afb2,.0017);
 const hemi=new T.HemisphereLight(0xc3d4e3,0x746351,1.65);scene.add(hemi);
 const sun=new T.DirectionalLight(0xffdfb9,3.3);sun.position.set(-185,270,155);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-310,right:310,top:330,bottom:-330,near:10,far:850});
 sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.12;sun.shadow.bias=-.0002;sun.shadow.camera.updateProjectionMatrix();scene.add(sun);
 const skyUniforms={horizon:{value:new T.Color(0xa5afb2)},zenith:{value:new T.Color(0x253448)},sunlight:{value:new T.Color(0xf1c99a)}};
 const sky=new T.Mesh(new T.SphereGeometry(1700,32,16),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,fog:false,uniforms:skyUniforms,
 vertexShader:'varying vec3 vDirection;void main(){vDirection=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
 fragmentShader:`varying vec3 vDirection;uniform vec3 horizon;uniform vec3 zenith;uniform vec3 sunlight;
 void main(){vec3 d=normalize(vDirection);float h=pow(max(0.0,d.y),0.58);vec3 c=mix(horizon,zenith,h);float ss=pow(max(0.0,dot(d,normalize(vec3(-0.64,0.38,0.54)))),24.0);c+=sunlight*ss*0.19;gl_FragColor=vec4(c,1.0);
 #include <colorspace_fragment>
 }`
 }));sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);
 // Deterministic manufactured finish. Shared by all structural materials.
 const plate=document.createElement('canvas');plate.width=plate.height=128;const pc=plate.getContext('2d'),pi=pc.createImageData(128,128);
 let seed=9713;for(let y=0;y<128;y++)for(let x=0;x<128;x++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const v=Math.round(220+(seed>>>24)/255*31-((x%64===0||y%64===0)?18:0));const i=(y*128+x)*4;pi.data[i]=pi.data[i+1]=pi.data[i+2]=v;pi.data[i+3]=255;}
 pc.putImageData(pi,0,0);const finish=new T.CanvasTexture(plate);finish.wrapS=finish.wrapT=T.RepeatWrapping;finish.colorSpace=T.SRGBColorSpace;finish.repeat.set(2,2);
 const mats=new Map();function mat(color,rough=.85,metal=.1,em=0,intensity=0){const key=[color,rough,metal,em,intensity].join(':');if(!mats.has(key))mats.set(key,new T.MeshStandardMaterial({color,roughness:rough,metalness:metal,emissive:em,emissiveIntensity:intensity}));return mats.get(key)}
 const stone=mat(0x47535a),lightStone=mat(0xa6a395),dark=mat(0x263039),bronze=mat(0x907963,.48,.35),road=mat(0x444b4e),base=mat(0x555c58),pale=mat(0xc6c0ac,.68,.18),black=mat(0x171f28),glass=mat(0x526f7b,.34,.3),gold=mat(0xc6a866,.55,.24,0x6c4f24,.15);
 const slate=mat(0x687680),oxide=mat(0x83614d),steel=mat(0x53616b,.48,.37),ceramic=mat(0xc0c5b9,.7,.05),signal=mat(0x5aa9d6,.55,.14,0x5aa9d6,.5),warmLamp=mat(0xd8cdaf,.7,.05,0xd8cdaf,.55);
 for(const m of [stone,lightStone,dark,bronze,road,base,pale,slate,oxide,steel,ceramic])m.map=finish;
 const boxGeo=new T.BoxGeometry(1,1,1),cylGeo=new T.CylinderGeometry(1,1,1,16),sphereGeo=new T.SphereGeometry(1,14,10),coneGeo=new T.ConeGeometry(1,1,5);
 const staticInstances=new Map(),dummy=new T.Object3D();
 function instance(geo,m,x,y,z,sx,sy,sz,rot=0){const key=geo.uuid+m.uuid;if(!staticInstances.has(key))staticInstances.set(key,{geo,m,items:[]});dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(0,rot,0);dummy.updateMatrix();staticInstances.get(key).items.push(dummy.matrix.clone());}
 const collisionBoxes=[];
 const box=(x,y,z,sx,sy,sz,m=stone,r=0)=>{
   instance(boxGeo,m,x,y,z,sx,sy,sz,r);
   const hx=(Math.abs(Math.cos(r))*sx+Math.abs(Math.sin(r))*sz)/2,hz=(Math.abs(Math.sin(r))*sx+Math.abs(Math.cos(r))*sz)/2;
   if(x-hx<61&&x+hx>-61&&z-hz<275&&z+hz>-264&&y+sy/2>.22&&y-sy/2<71)
    collisionBoxes.push({minX:x-hx,maxX:x+hx,minY:y-sy/2,maxY:y+sy/2,minZ:z-hz,maxZ:z+hz});
 };
 const cyl=(x,y,z,r,h,m=stone)=>instance(cylGeo,m,x,y,z,r,h,r);
 function mesh(geo,m,x,y,z,parent=scene){const o=new T.Mesh(geo,m);o.position.set(x,y,z);parent.add(o);return o;}
 function sign(text,sub,x,y,z,angle,width=23){const c=document.createElement('canvas');c.width=1024;c.height=256;const ctx=c.getContext('2d');ctx.fillStyle='#151a2b';ctx.fillRect(0,0,1024,256);ctx.strokeStyle='#c6a866';ctx.lineWidth=4;ctx.strokeRect(12,12,1000,232);ctx.fillStyle='#c6a866';ctx.font='bold 24px sans-serif';ctx.fillText(sub.toUpperCase(),42,62);ctx.fillStyle='#f1f3f8';ctx.font='bold 55px Georgia';let size=55;while(ctx.measureText(text).width>925){ctx.font='bold '+(--size)+'px Georgia'}ctx.fillText(text,42,142);ctx.fillStyle='#c8ceda';ctx.font='22px sans-serif';ctx.fillText('DRAXIS  /  PUBLIC SURVEY',42,205);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const o=mesh(new T.PlaneGeometry(width,width/4),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}),x,y,z);o.rotation.y=angle;return o;}
 box(0,-1,0,420,1.8,670,base);box(0,-.22,0,38,.45,554,road);
 // Flush public flight pad, offset from the guided central walking route.
 const padBase=mesh(new T.CylinderGeometry(FLIGHT_PAD.radius,FLIGHT_PAD.radius,.12,48),dark,FLIGHT_PAD.x,.06,FLIGHT_PAD.z);
 const padRing=mesh(new T.TorusGeometry(FLIGHT_PAD.radius-.14,.075,8,48),signal,FLIGHT_PAD.x,.14,FLIGHT_PAD.z);padRing.rotation.x=Math.PI/2;
 const padInner=mesh(new T.TorusGeometry(1.9,.045,6,40),warmLamp,FLIGHT_PAD.x,.14,FLIGHT_PAD.z);padInner.rotation.x=Math.PI/2;
 for(let i=0;i<8;i++){const a=i*Math.PI/4;box(FLIGHT_PAD.x+Math.cos(a)*2.24,.13,FLIGHT_PAD.z+Math.sin(a)*2.24,.32,.045,.66,signal,a);}
 const labelCanvas=document.createElement('canvas');labelCanvas.width=512;labelCanvas.height=256;const lc=labelCanvas.getContext('2d');lc.clearRect(0,0,512,256);lc.textAlign='center';lc.fillStyle='#f1f3f8';lc.font='bold 60px Georgia';lc.fillText('FLIGHT',256,115);lc.font='30px sans-serif';lc.fillText('STEP ON TO LAUNCH',256,170);
 const labelTex=new T.CanvasTexture(labelCanvas);labelTex.colorSpace=T.SRGBColorSpace;const padLabel=mesh(new T.PlaneGeometry(4.6,2.3),new T.MeshBasicMaterial({map:labelTex,transparent:true,depthWrite:false}),FLIGHT_PAD.x,.145,FLIGHT_PAD.z);padLabel.rotation.x=-Math.PI/2;
 sign('FLIGHT PAD','PUBLIC AERIAL SURVEY / STEP ON',14.1,3.5,FLIGHT_PAD.z-2.8,-Math.PI/2,6);

 for(let z=-258;z<=268;z+=12){box(0,.015,z,.25,.035,5,pale);for(const side of [-1,1]){box(side*16,.035,z,.35,.07,8,gold);if(!SITES.some(s=>s.side===side&&Math.abs(s.z-z)<17)){cyl(side*18.6,3.2,z,0.28,6.4,bronze);box(side*18.6,6.5,z,1.9,.24,1.9,gold);}}}
 for(const side of [-1,1])for(let z=-257;z<274;z+=4){if(SITES.some(s=>s.side===side&&Math.abs(s.z-z)<16))continue;box(side*19,1,z,1,2,4,dark);box(side*19,2.1,z,1.5,.25,4,bronze);}
 // Arrival portico, scale cues, monumental spine.
 for(const x of [-15,15])for(const z of [236,256,273]){box(x,18,z,4,36,4,lightStone);box(x,1.5,z,7,3,7,dark);box(x,33,z,5,2,5,bronze);}
 box(0,34,256,34,5,5,stone);box(0,37,256,38,.9,8,bronze);
 sign('DRAXIS','ARRIVAL / PUBLIC RESEARCH',0,27,259,0,28);
 for(let j=0;j<5;j++){const z=215-j*103;box(0,24,z,42,2.5,3,lightStone);for(const side of [-1,1]){box(side*20,12,z,3,24,3,lightStone);box(side*20,23,z,5,1,5,bronze);}}
 // Outer mountain ridges, generated as architecture-neutral landscape.
 function ridge(radius,height,variation,seed,m){
  const n=128,pos=[],idx=[];
  for(let i=0;i<n;i++){const a=i/n*Math.PI*2;const h=height+variation*(Math.sin(a*7+seed)*.43+Math.sin(a*19+seed*3)*.23+Math.sin(a*31+seed)*.13);const r=radius+18*Math.sin(a*11+seed);for(let j=0;j<3;j++){const rr=r+(j===0?-56:j===2?65:0);pos.push(Math.cos(a)*rr,j===1?h:-3,Math.sin(a)*rr);}}
  for(let i=0;i<n;i++){const a=i*3,b=((i+1)%n)*3;for(let j=0;j<2;j++)idx.push(a+j,b+j,a+j+1,b+j,b+j+1,a+j+1);}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();m.side=T.DoubleSide;mesh(geo,m,0,0,0);
 }
 ridge(520,155,165,1,mat(0x697780,.95,0));ridge(400,88,102,7,mat(0x4c595f,.95,0));
 // Built forms form an axial sequence, with no solids added to the public floor.
 for(const side of [-1,1]){
  for(let z=-258;z<275;z+=21){
   if(!SITES.some(s=>s.side===side&&Math.abs(s.z-z)<18)){
     box(side*23,10,z,7,20,12,stone);box(side*22.5,20.6,z,8.2,1.2,13.5,slate);
     box(side*19.8,5,z,1.2,8,5.8,dark);box(side*19,2.2,z,.18,.34,3.9,warmLamp);
     for(let k=0;k<4;k++)box(side*20,5+k*3.5,z-5.6,.4,.16,1.2,bronze);
   }
   box(side*154,22,z,5.5,44,5.5,stone);box(side*154,44,z,7.4,2,7.4,steel);
   box(side*158,13,z,2,26,15,dark);
  }
  box(side*154,45,-3,7,2.3,560,slate);box(side*161,39,-3,2.5,4.5,560,dark);
  for(let z=-250;z<=267;z+=8){
   box(side*11.6,.018,z,.17,.045,5.5,bronze);box(side*12.3,.018,z,.11,.04,5.5,pale);
   for(let i=0;i<3;i++)box(side*10.6,.021,z+i*.33,.4,.025,.12,black);
  }
  for(let z=-215;z<235;z+=84){
   for(let j=0;j<2;j++){const x=side*(177+j*14);cyl(x,19+j*5,z+10,4.4,38+j*10,steel);cyl(x,38+j*10,z+10,5.2,2,bronze);for(let k=1;k<5;k++)cyl(x,k*7,z+10,4.65,.48,dark);}
  }
 }
 // A deep ceremonial threshold, structured lintels and small service access doors.
 for(const side of [-1,1])for(const z of [246,264]){
  box(side*22,26,z,9,52,10,stone);box(side*22,52,z,10.5,1.7,11.4,bronze);
  box(side*16.5,24,z,1.1,48,4,slate);box(side*17.4,16,z,1.4,28,6,lightStone);
  box(side*20,2.2,z+5.15,3.1,4.4,.25,black);box(side*20,5,z+5.25,2.5,.26,.24,warmLamp);
  for(let i=0;i<5;i++)box(side*22,8+i*8,z+5.1,8.6,.25,.23,steel);
 }
 box(0,50,246,53,4,12,stone);box(0,53,246,57,1.3,14,slate);
 for(let k=-5;k<=5;k++)box(k*4.2,47.7,246,1.4,.45,10.5,black);
 // Wide open axial frames leave the walking route and sightline unobstructed.
 for(let z=218;z>=-225;z-=74){
  if(SITES.some(s=>Math.abs(s.z-z)<20))continue;
  for(const side of [-1,1]){
   box(side*25,20,z,8,40,8,stone);box(side*22,38,z,2,4,11,slate);box(side*25,41,z,10,2,12,bronze);box(side*20.8,4,z+4.1,2.3,8,.2,dark);
  }
  box(0,42,z,57,5,8,stone);box(0,45,z,61,1.5,9.4,slate);
  for(let i=-5;i<=5;i++)box(i*5,39.4,z,1.1,.4,7.3,black);
  for(const side of [-1,1])box(side*9,39.05,z,.4,.13,5.5,warmLamp);
 }
 // Visible public boundary, not a fake exit.
 box(0,24,-279,70,48,12,stone);box(0,49,-279,77,2,14,slate);box(0,13,-272,20,26,1.2,black);
 for(const side of [-1,1])for(let k=0;k<4;k++){box(side*(15+k*7),23,-271.5,3.4,46,1.8,dark);box(side*(15+k*7),43,-270.3,3.8,.38,.4,signal);}
 sign('CONTAINMENT SERVICES','PUBLIC LIMIT / NO SPECIMEN ACCESS',0,31,-272.7,0,24);
 for(const s of SITES){const yy=s.id==='038'?13.8:s.id==='026'?9.8:s.id==='022'?15.8:s.id==='015'?11.8:s.id==='001'?17.8:s.id==='003'?15.8:s.id==='009'?13.8:s.id==='012'?11.8:s.id==='019'?13.8:s.id==='039'?25.8:s.id==='032'?17.8:1.8;sign(s.id+' / '+s.name,'SURVEY ACCESS / SPECIMEN UNAVAILABLE',s.side*60.5,yy,s.z-9,-s.side*Math.PI/2,4.5);}
 for(const s of SITES){const side=s.side,z=s.z,cx=side*106,accent=mat(s.color,.6,.22),em=mat(s.color,.5,.2,s.color,.38),raised=s.id==='038'?12:s.id==='026'?8:s.id==='022'?14:s.id==='015'?10:s.id==='001'?16:s.id==='003'?14:s.id==='009'?12:s.id==='012'?10:s.id==='019'?12:s.id==='039'?24:s.id==='032'?16:s.id==='045'?14:0;
   if(raised){
     const h=raised,angle=side*Math.atan2(h,28);
     const ramp=mesh(boxGeo,road,side*33,h/2-.27,z);ramp.scale.set(Math.hypot(28,h),.55,26);ramp.rotation.z=angle;ramp.castShadow=true;ramp.receiveShadow=true;
     box(side*53.5,h-.25,z,13,.5,26,lightStone);
     for(const dz of [-13,13]){
       const rail=mesh(boxGeo,bronze,side*33,h/2+1.05,z+dz);rail.scale.set(Math.hypot(28,h),.28,.28);rail.rotation.z=angle;
       // Gridsaint's gallery opens on its +z side onto the acknowledgment gantry (x -50.5 to -60).
       const gantryGap=s.id==='038'&&dz>0;
       if(gantryGap)box(side*48.75,h+1.1,z+dz,3.5,.26,.26,bronze);else box(side*53.5,h+1.1,z+dz,13,.26,.26,bronze);
       for(let q=0;q<7;q++){const d=19+q*6;if(gantryGap&&d>50)continue;const hh=Math.min(h,Math.max(0,(d-19)/28*h));box(side*d,hh/2,z+dz,1.2,Math.max(.2,hh),1.2,stone);box(side*d,hh+.7,z+dz,.25,1.4,.25,bronze);}
     }
     for(const d of [24,34,44,54])for(const dz of [-9,9]){const hh=Math.min(h,(d-19)/28*h);box(side*d,hh/2,z+dz,2,hh,2,stone);}
     box(side*60.3,h+1.3,z,.16,.11,26,pale);box(side*60.3,h+.55,z,.12,.1,26,bronze);for(let k=-12;k<=12;k+=3)box(side*60.3,h+.65,z+k,.18,1.3,.18,bronze);
   }else{
     box(side*39,-.04,z,42,.35,26,road);box(side*53,-.04,z,15,.35,26,lightStone);
     for(const dz of [-13,13]){box(side*40,1.2,z+dz,42,2.4,.45,dark);box(side*40,2.5,z+dz,42,.2,.6,bronze)}
   }
   // Physical scale reference: service doors, retaining wall, gantry.
   for(const dz of [-25,25]){box(side*63,9,z+dz,2,18,3,stone);box(side*63,18.7,z+dz,3,.6,4,bronze);}
   box(side*63,raised?raised+16:19,z,2.6,2.6,53,lightStone);if(raised)for(const dz of [-25,25])box(side*63,raised+10.5,z+dz,2,10,3,stone);
   sign(s.name,s.id+' / '+s.family,side*61,raised?raised+8:10,z-21,-side*Math.PI/2,15);
   const deckY=raised;box(side*61,deckY+1.1,z+10,1.4,2.2,2.5,bronze);box(side*61,deckY+2.25,z+10,1.8,.22,2.8,em);
   box(cx,-.5,z,78,1,66,dark);
   // Unique containment infrastructure; none depicts a specimen.
   if(s.family==='Atmospheric'&&s.id!=='009'&&s.id!=='012'){
     for(let k=0;k<5;k++){const h=26+k*4;cyl(cx+side*(k-2)*13,h/2,z,1.2,h,accent);cyl(cx+side*(k-2)*13,h,z,6,.7,glass);}
     for(let i=0;i<3;i++){const ring=mesh(new T.TorusGeometry(25-i*4,.55,6,48),accent,cx,9+i*12,z);ring.rotation.x=Math.PI/2;}
   }else if(s.family==='Biosphere'&&s.id!=='015'&&s.id!=='019'){
     for(let a=0;a<6;a++)for(let b=0;b<5;b++){const xx=cx+(a-2.5)*11,zz=z+(b-2)*10;box(xx,.35,zz,10,.7,9,a%2?accent:base);if((a+b)%3===0){cyl(xx,2,zz,.35,4,bronze);instance(sphereGeo,mat(0x576f4e),xx,5.2,zz,2.7,2.7,2.7);}}
     for(let k=0;k<4;k++){const o=mesh(new T.TorusGeometry(17,.6,6,40,Math.PI),accent,cx,0,z-24+k*16);o.rotation.y=0;}
   }else if(s.id==='039'){
     // Active urban model is constructed below.
   }else if(s.family==='Special'&&!['032','045'].includes(s.id)){
     for(let i=0;i<5;i++){const ring=mesh(new T.TorusGeometry(13+i*2,.62,6,40),accent,cx+side*(i-2)*12,19,z);ring.rotation.y=Math.PI/2;}
     box(cx,4,z,60,8,10,black);for(let i=0;i<7;i++)box(cx+side*(i-3)*8,8.4,z,.45,.6,9,em);
   }
   // Full-reserve visual pass. Shared containment grammar, distinct laboratory equipment.
   const back=side*143;
   for(const dz of [-30,30]){
    box(back,22,z+dz,7,44,6,stone);box(back,45,z+dz,9,2,8,slate);
    box(side*70,15,z+dz,5,30,5,dark);box(side*70,30.7,z+dz,6,1.4,6,bronze);
    box(cx,33,z+dz,77,3,4,steel);
    for(let q=0;q<8;q++)box(side*(75+q*9),31,z+dz,1.4,3,2.4,bronze);
   }
   for(let q=0;q<5;q++){
    const zz=z-24+q*12;box(side*145.65,3,zz,.7,6,6,slate);
    box(side*145.12,2,zz,.25,4,3,black);box(side*144.95,4.3,zz,.22,.28,2.5,warmLamp);
    for(let k=0;k<4;k++)box(side*145,8+k*2.6,zz,.25,.2,6,dark);
   }
   if(s.id==='009'||s.id==='012'){
    for(let q=0;q<7;q++){const zz=z-27+q*9;const h=13+(q*11%19);cyl(side*134,h/2,zz,2.2,h,steel);cyl(side*134,h,zz,2.9,.8,ceramic);for(let t=1;t<h;t+=5)cyl(side*134,t,zz,2.35,.24,bronze);}
    box(cx,37,z,4,2,60,slate);for(let k=0;k<7;k++)box(cx,33,z-27+k*9,.25,8,.25,signal);
   }else if(s.id==='019'){
    // The bounded processing test bed below supplies the active infrastructure.
   }else if(s.id==='039'){
     // Active urban model is constructed below.
   }else if(s.family==='Special'&&!['032','045'].includes(s.id)){
    for(let q=0;q<6;q++){const zz=z-25+q*10;cyl(side*133,7,zz,2.2,14,steel);cyl(side*133,14.6,zz,3.2,1.2,ceramic);box(side*123,14,zz,19,.6,.6,bronze);}
    box(cx,26,z,58,1.5,2,slate);for(let q=0;q<8;q++)box(cx+(q-3.5)*7,24,z,.4,4,.4,signal);
   }
   // Individual apparatus silhouettes: engineering objects, not surrogate creatures.
   if(s.id==='009'){
     // Moisture volumes and catchments are constructed below.
   }else if(s.id==='012'){
     // Pressure chambers and vector links are constructed below.
   }else if(s.id==='019'){
     // Feed, processor and output bed geometry is constructed below.
   }else if(s.id==='039'){
     // Active urban model is constructed below.
   }else if(s.id==='032'){
     // Active isolated communications array is constructed below.
   }else if(s.id==='045'){
     // Active grammar instrument is constructed below.
   }
   for(const dz of [-33,33]){box(cx,4,z+dz,82,8,2,stone);box(cx,8.3,z+dz,82,.6,3,bronze)}
   box(side*147,5,z,2,10,68,dark);if(!raised){box(side*60.25,.75,z,.2,.17,26,bronze);box(side*60.25,1.45,z,.22,.2,26,pale);for(let k=-12;k<=12;k+=3)box(side*60.25,.7,z+k,.2,1.4,.2,bronze);}
 }
 // Lexiclast: physically isolated staged interpretation and three model gate actuators.
 const grammarGroup=new T.Group();scene.add(grammarGroup);
 const grammarPending=new T.MeshBasicMaterial({color:0x4d5866}),grammarGood=new T.MeshBasicMaterial({color:0x89e1e4}),grammarAltered=new T.MeshBasicMaterial({color:0xf2bd70}),grammarMuted=new T.MeshBasicMaterial({color:0xb5a2d9}),grammarNeutral=new T.MeshBasicMaterial({color:0xd8ded7});
 const grammarStations=[],grammarGates=[];
 const grammarX=91,grammarY=22,grammarZ=[194,210,226];
 function grammarBox(x,y,z,sx,sy,sz,m){const o=mesh(boxGeo,m,x,y,z,grammarGroup);o.scale.set(sx,sy,sz);return o;}
 function grammarScreen(title,z){
   grammarBox(grammarX+.65,grammarY,z,2.3,7.7,14.5,black);
   grammarBox(grammarX+1.4,9.7,z,4.2,19.4,2.6,steel);
   grammarBox(grammarX+.5,18.1,z,2.7,.34,14.6,bronze);
   const c=document.createElement('canvas');c.width=768;c.height=384;const ctx=c.getContext('2d'),tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
   const display=mesh(new T.PlaneGeometry(13.6,6.8),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}),grammarX-.54,grammarY,z,grammarGroup);display.rotation.y=-Math.PI/2;
   const lamp=grammarBox(grammarX-.8,grammarY+4.15,z,.65,.45,9.1,grammarPending);
   return {title,ctx,tex,display,lamp};
 }
 for(let i=0;i<3;i++)grammarStations.push(grammarScreen(['SOURCE STATEMENT','INSTITUTIONAL READING','DELIVERY / ACTUATOR'][i],grammarZ[i]));
 function paintGrammar(st,lines,m){
   const key=lines.join('|')+':'+m.color.getHex();if(st.display.userData.key===key)return;
   st.display.userData.key=key;st.display.userData.lines=[...lines];st.lamp.material=m;
   const c=st.ctx;c.fillStyle='#101922';c.fillRect(0,0,768,384);c.strokeStyle='#98836a';c.lineWidth=5;c.strokeRect(10,10,748,364);
   c.fillStyle='#c5b58b';c.font='bold 32px sans-serif';c.textAlign='center';c.fillText(st.title,384,62);
   c.fillStyle='#'+m.color.getHexString();for(let i=0;i<lines.length;i++){let size=i===0?58:40;c.font='bold '+size+'px sans-serif';while(c.measureText(lines[i]).width>700)c.font='bold '+(--size)+'px sans-serif';c.fillText(lines[i],384,136+i*77);}
   st.tex.needsUpdate=true;
 }
 for(let i=0;i<3;i++){
   const z=grammarZ[i],x=114;
   grammarBox(x,7,z,5.2,14,14.4,black);grammarBox(x-2.9,8.3,z,.8,13.4,12.8,bronze);
   grammarBox(x-3.35,8.3,z,.85,11.9,10.8,black);
   const leaves=[grammarBox(x-3.9,8.3,z-2.55,.7,10.5,5.05,slate),grammarBox(x-3.9,8.3,z+2.55,.7,10.5,5.05,slate)];
   const lamp=grammarBox(x-4,15.2,z,.65,.8,8.4,grammarPending);
   sign(TARGETS[i].toUpperCase(),'ISOLATED ACTUATOR',x-4.15,1.7,z,-Math.PI/2,8);
   grammarGates.push({z,leaves,lamp});
 }
 const grammarLinks=[];
 for(let i=0;i<2;i++){const link=grammarBox(grammarX-1,grammarY-4.6,(grammarZ[i]+grammarZ[i+1])/2,.45,.45,16,grammarPending);grammarLinks.push(link);}
 const grammarShutter=grammarBox(grammarX-1,grammarY-4.6,218,.9,3.3,1.05,grammarMuted);
 const grammarPulse=mesh(sphereGeo,grammarGood,grammarX-1,grammarY-4.6,194,grammarGroup);grammarPulse.scale.setScalar(.72);
 const grammarLabel=(v)=>v?[''+v[0],v[1]+' · '+v[2].toUpperCase()]:['NO DELIVERY'];
 function setGrammar(f){
   const m=f.measurement,st=f.stage,outcome=m.outcome==='SILENT'?grammarMuted:m.outcome==='REJECTED'?grammarAltered:m.outcome==='ACCEPTED'?grammarGood:grammarNeutral;
   paintGrammar(grammarStations[0],st>=1?grammarLabel(m.source):['AWAITING','STATEMENT'],st>=1?grammarNeutral:grammarPending);
   paintGrammar(grammarStations[1],st>=2?grammarLabel(m.rewritten):['AWAITING','INTERPRETATION'],st>=2?(m.altered?grammarAltered:grammarGood):grammarPending);
   paintGrammar(grammarStations[2],st>=4?[m.outcome,m.delivered?m.delivered[1]+' · '+m.delivered[2].toUpperCase():'NO DELIVERY']:st>=3?grammarLabel(m.delivered):['AWAITING','DELIVERY'],st>=4?outcome:st>=3?(m.silent?grammarMuted:grammarNeutral):grammarPending);
   grammarLinks[0].material=st>=2?grammarGood:grammarPending;grammarLinks[1].material=st>=3?(m.silent?grammarMuted:grammarGood):grammarPending;
   grammarShutter.visible=st>=3&&m.silent;
   grammarPulse.visible=f.active&&st<4;if(grammarPulse.visible){const z=st===1?194:st===2?194+16*f.progress:210+(m.silent?8:16)*f.progress;grammarPulse.position.set(grammarX-1,grammarY-4.6,z);grammarPulse.material=st===3&&m.silent?grammarMuted:grammarGood;}
   for(let i=0;i<3;i++){const g=grammarGates[i],gap=f.gates[i]?5.3:2.55;g.leaves[0].position.z=g.z-gap;g.leaves[1].position.z=g.z+gap;g.lamp.material=f.gates[i]?grammarGood:grammarPending;}
 }
 function readGrammarGeometry(){return {screens:grammarStations.map(s=>s.display.userData.lines),lamps:grammarStations.map(s=>s.lamp.material.color.getHex()),gates:grammarGates.map(g=>Math.abs(g.leaves[1].position.z-g.z)>4),doorOffsets:grammarGates.map(g=>g.leaves[1].position.z-g.leaves[0].position.z),shutter:grammarShutter.visible,pulse:grammarPulse.visible?grammarPulse.position.toArray():null};}
 sign('THE GRAMMAR OF SURRENDER','CONTROLLED VOCABULARY / ISOLATED GATES',66,23,187,-Math.PI/2,15);
 setGrammar(grammarRest(initialGrammar()));
 // The Last Frequency: isolated directed relays, spatial rings, dust and actual receiver readback.
 const freqGroup=new T.Group();scene.add(freqGroup);
 const freqSource=new T.Vector3(TRANSMITTER.x,TRANSMITTER.y,TRANSMITTER.z),freqAxis=new T.Vector3(0,0,1),freqUp=new T.Vector3(0,1,0);
 const signalGood=new T.MeshBasicMaterial({color:0x8de9e5}),signalBad=new T.MeshBasicMaterial({color:0xefab62}),signalPending=new T.MeshBasicMaterial({color:0x455667});
 const signalPositive=new T.MeshBasicMaterial({color:0x9be9fa,transparent:true,opacity:.77,depthWrite:false}),signalNegative=new T.MeshBasicMaterial({color:0xfac78d,transparent:true,opacity:.74,depthWrite:false});
 const signalIdle=new T.MeshBasicMaterial({color:0x7796ac,transparent:true,opacity:.35,depthWrite:false});
 const dishMaterial=new T.MeshStandardMaterial({color:0xbdc6ca,metalness:.38,roughness:.6,side:T.DoubleSide});
 const signalPedestal=mesh(cylGeo,steel,freqSource.x,7.8,freqSource.z,freqGroup);signalPedestal.scale.set(3.6,15.6,3.6);
 const emitter=new T.Group();emitter.position.copy(freqSource);freqGroup.add(emitter);
 for(let k=0;k<3;k++){const ring=mesh(new T.TorusGeometry(2.6+k*.58,.22,8,44),k===1?bronze:signal,0,0,-k*.6,emitter);}
 const emitterCore=mesh(sphereGeo,signalGood,0,0,.35,emitter);emitterCore.scale.setScalar(.92);
 sign('TRANSMITTER','ISOLATED BURST SOURCE',freqSource.x+4,11,freqSource.z,Math.PI/2,7);
 const freqReceivers=[];
 for(const [i,p] of RECEIVERS.entries()){
   const center=new T.Vector3(p.x,p.y,p.z),direction=freqSource.clone().sub(center).normalize();
   const base=mesh(cylGeo,steel,p.x,(p.y-4)/2,p.z,freqGroup);base.scale.set(2.9,p.y-4,2.9);
   const g=new T.Group();g.position.copy(center);g.quaternion.setFromUnitVectors(freqUp,direction);freqGroup.add(g);
   const dish=mesh(new T.SphereGeometry(5.2,30,16,0,Math.PI*2,0,Math.PI/2.9),dishMaterial,0,-2.2,0,g);
   const rim=mesh(new T.TorusGeometry(4.65,.22,8,50),bronze,0,.18,0,g);rim.rotation.x=Math.PI/2;
   const feed=mesh(cylGeo,steel,0,1.9,0,g);feed.scale.set(.22,4,.22);
   const lens=mesh(sphereGeo,signalPending,0,3.75,0,g);lens.scale.setScalar(.53);
   const panel=mesh(boxGeo,dark,p.x+4,p.y-5.8,p.z,freqGroup);panel.scale.set(.8,2.7,13);
   const bars=[];
   for(let k=0;k<FREQ.count;k++){const bar=mesh(boxGeo,signalPending,p.x+4.47,p.y-5.8,p.z+(k-5.5),freqGroup);bar.scale.set(.18,1.35,.75);bars.push(bar);}
   sign(p.name.toUpperCase(),'RECEIVER READBACK',p.x+4.65,p.y-8.4,p.z,Math.PI/2,7.5);
   const positions=[],dx=center.x-freqSource.x,dy=center.y-freqSource.y,dz=center.z-freqSource.z;
   for(let k=0;k<60;k++){const t=.22+((k*37)%59)/59*.60,angle=k*2.399963,rad=1.8+((k*17)%11)*.24;positions.push(freqSource.x+dx*t+Math.sin(angle)*rad*.62,freqSource.y+dy*t+Math.cos(angle)*rad,freqSource.z+dz*t+Math.sin(angle)*rad);}
   const dustGeometry=new T.BufferGeometry();dustGeometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));dustGeometry.setDrawRange(0,0);
   const dust=new T.Points(dustGeometry,new T.PointsMaterial({color:0xccadf1,size:.6,transparent:true,opacity:.8,depthWrite:false}));freqGroup.add(dust);
   freqReceivers.push({center,lens,bars,dust});
 }
 const freqSpatialRings=[];const ringGeometry=new T.TorusGeometry(1.75,.11,7,36);
 for(let i=0;i<10;i++)freqSpatialRings.push(mesh(ringGeometry,signalIdle,0,0,0,freqGroup));
 const freqBeamGeometry=new T.BufferGeometry().setFromPoints([freqSource,freqReceivers[0].center]);const freqBeam=new T.Line(freqBeamGeometry,new T.LineBasicMaterial({color:0x91bbd2,transparent:true,opacity:.43}));freqGroup.add(freqBeam);
 const freqPulse=mesh(sphereGeo,signalPositive,0,0,0,freqGroup);freqPulse.scale.setScalar(1.1);
 function setFrequency(f){
   const m=f.measurement,target=freqReceivers[m.receiver],dir=target.center.clone().sub(freqSource).normalize(),present=f.active||f.received>0,ringCount=4+m.band*3;
   emitter.quaternion.setFromUnitVectors(freqAxis,dir);
   const attr=freqBeam.geometry.attributes.position;attr.setXYZ(0,freqSource.x,freqSource.y,freqSource.z);attr.setXYZ(1,target.center.x,target.center.y,target.center.z);attr.needsUpdate=true;freqBeam.geometry.computeBoundingSphere();freqBeam.visible=present;
   for(let i=0;i<freqSpatialRings.length;i++){const o=freqSpatialRings[i];o.visible=present&&i<ringCount;if(!o.visible)continue;const t=(i+1)/(ringCount+1);o.position.copy(freqSource).lerp(target.center,t);o.quaternion.setFromUnitVectors(freqAxis,dir);o.scale.setScalar(1+.11*Math.sin(i*.8+m.band));o.material=f.active?(f.symbol>0?signalPositive:signalNegative):signalIdle;}
   freqPulse.visible=f.active;if(f.active){freqPulse.position.copy(freqSource).lerp(target.center,f.progress);freqPulse.material=f.symbol>0?signalPositive:signalNegative;}
   for(let i=0;i<3;i++){const r=freqReceivers[i],sel=i===m.receiver;r.dust.geometry.setDrawRange(0,sel&&present?m.dust*20:0);r.dust.visible=sel&&present&&m.dust>0;r.lens.material=sel&&present?signalGood:signalPending;
     for(let k=0;k<FREQ.count;k++){const bar=r.bars[k],sample=m.samples[k],received=sel&&k<f.received;bar.material=received?(sample.delivered===sample.symbol?signalGood:signalBad):signalPending;bar.scale.y=received?1.35+Math.min(1,sample.strength):1.35;}
   }
 }
 function readFrequencyGeometry(){return {rings:freqSpatialRings.filter(r=>r.visible).length,pulse:freqPulse.visible?freqPulse.position.toArray():null,dust:freqReceivers.map(r=>r.dust.visible?r.dust.geometry.drawRange.count:0),receivers:freqReceivers.map(r=>r.bars.map(b=>b.material===signalGood?1:b.material===signalBad?-1:0)),selected:freqReceivers.findIndex(r=>r.lens.material===signalGood)};}
 sign('THE LAST FREQUENCY','ISOLATED COMMUNICATION / RECEIVER ARRAY',-66,23,187,Math.PI/2,15);
 setFrequency(frequencyRest(initialFrequency()));
 // Spiremolt: a sixteen-lot physical skyline and material-driven blocked passages.
 const urbanGroup=new T.Group();scene.add(urbanGroup);
 const urbanTowers=[],urbanLinks=[];
 const accessibleMat=mat(0x79bed3,.43,.15,0x22536a,.65),cutoffMat=mat(0xb47c51,.70,.13,0x5d2e1f,.25);
 const facadeCanvas=document.createElement('canvas');facadeCanvas.width=96;facadeCanvas.height=24;const facadeContext=facadeCanvas.getContext('2d');facadeContext.fillStyle='#343d42';facadeContext.fillRect(0,0,96,24);facadeContext.fillStyle='#f0f1eb';for(let i=0;i<6;i++)facadeContext.fillRect(3+i*16,3,11,18);
 const facadeTexture=new T.CanvasTexture(facadeCanvas);facadeTexture.colorSpace=T.SRGBColorSpace;accessibleMat.map=facadeTexture;cutoffMat.map=facadeTexture;accessibleMat.emissiveMap=facadeTexture;cutoffMat.emissiveMap=facadeTexture;accessibleMat.needsUpdate=true;cutoffMat.needsUpdate=true;
 const huskMat=mat(0xc38c5c,.78,.17,0x543019,.15),plazaMat=mat(0x3e555c,.88),routeMat=mat(0x779b9b,.65),sealedMat=mat(0xb47a4f,.72);
 const cityLift=3.8,levelH=3.45;
 for(const [i,p] of LOTS.entries()){
   box(p.x,cityLift/2,p.z,10,cityLift,10,stone);box(p.x,cityLift+.18,p.z,11,.36,11,bronze);
   const levels=[],windows=[],style=i%3;
   for(let k=0;k<URBAN.maxLevel;k++){const y=cityLift+.36+k*levelH,w=style===0?8.7-k*.17:style===1?8.4:9.1-k*.23;
    const g=new T.Group();g.position.set(p.x,y,p.z);urbanGroup.add(g);
    const shell=mesh(boxGeo,k%2?slate:lightStone,0,levelH*.48,0,g);shell.scale.set(w,levelH*.91,w);
    const band=mesh(boxGeo,bronze,0,levelH-.16,0,g);band.scale.set(w+.44,.32,w+.44);
    const window=mesh(boxGeo,accessibleMat,-w/2-.025,levelH*.51,0,g);window.scale.set(.09,1.12,w*.78);
    const window2=mesh(boxGeo,accessibleMat,0,levelH*.51,-w/2-.025,g);window2.scale.set(w*.78,1.12,.09);
    levels.push(g);windows.push(window,window2);
   }
   const roof=mesh(boxGeo,steel,p.x,0,p.z,urbanGroup);roof.scale.set(6.3,.48,6.3);
   const mast=mesh(cylGeo,bronze,p.x,0,p.z,urbanGroup);mast.scale.set(.28,1.8,.28);
   urbanTowers.push({levels,windows,roof,mast,p});
   sign(String(i+1),'URBAN TEST LOT',p.x-5.6,cityLift-1,p.z,-Math.PI/2,4.7);
 }
 for(const [a,b] of PASSAGES){
   const p=LOTS[a],q=LOTS[b],dx=q.x-p.x,dz=q.z-p.z,x=(p.x+q.x)/2,z=(p.z+q.z)/2,len=Math.hypot(dx,dz)-10;
   const baseLink=mesh(boxGeo,routeMat,x,cityLift-.12,z,urbanGroup);baseLink.scale.set(dx?len:5,.44,dx?5:len);
   const deposit=mesh(boxGeo,huskMat,x,cityLift+.2,z,urbanGroup);deposit.rotation.y=dx?Math.PI/2:0;
   const blockMarker=mesh(boxGeo,sealedMat,x,cityLift+.05,z,urbanGroup);blockMarker.scale.set(dx?.32:5,.16,dx?5:.32);
   urbanLinks.push({deposit,baseLink,blockMarker,x,z});
 }
 const storePlatform=mesh(boxGeo,steel,139,2,126,urbanGroup);storePlatform.scale.set(5.5,4,10);
 const storeFrame=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(5.5,14,10)),new T.LineBasicMaterial({color:0xd7c599,transparent:true,opacity:.5}));storeFrame.position.set(139,11,126);urbanGroup.add(storeFrame);
 const storedHusk=mesh(boxGeo,huskMat,139,4,126,urbanGroup);
 const cityReserve=mesh(boxGeo,plazaMat,139,5,143,urbanGroup);
 const reserveFrame=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(5.5,15,9)),new T.LineBasicMaterial({color:0xb5d2d6,transparent:true,opacity:.5}));reserveFrame.position.set(139,7.5,143);urbanGroup.add(reserveFrame);
 sign('HUSK COLLECTION','RETAINED INVENTORY',136,5,126,-Math.PI/2,6);
 sign('BUILD RESERVE','FINITE INVENTORY',136,3,143,-Math.PI/2,6);
 function setUrban(f){
   const q=urbanSummary(f);
   for(let i=0;i<16;i++){const t=urbanTowers[i],n=f.levels[i];for(let j=0;j<t.levels.length;j++)t.levels[j].visible=j<n;
     for(const w of t.windows)w.material=q.reachable[i]?accessibleMat:cutoffMat;
     const roofY=cityLift+.36+n*levelH;t.roof.position.y=roofY+.20;t.mast.position.y=roofY+1.25;
   }
   for(let i=0;i<urbanLinks.length;i++){const l=urbanLinks[i],v=f.husk[i],h=v*.8;l.deposit.visible=v>0;l.deposit.scale.set(4.8,Math.max(.012,h),2.2);l.deposit.position.y=cityLift+.13+h/2;l.baseLink.material=v>=URBAN.barrier?sealedMat:routeMat;l.blockMarker.visible=v>=URBAN.barrier;}
   const h=f.collected*.15;storedHusk.scale.set(5.1,Math.max(.01,h),9.6);storedHusk.position.y=4+h/2;storedHusk.visible=f.collected>0;
   const reserveH=f.reserve*.055;cityReserve.scale.set(5.1,Math.max(.01,reserveH),8.5);cityReserve.position.y=reserveH/2;cityReserve.visible=f.reserve>0;
 }
 function readUrbanGeometry(){return {levels:urbanTowers.map(t=>t.levels.filter(g=>g.visible).length),reachable:urbanTowers.map(t=>t.windows[0].material===accessibleMat),husk:urbanLinks.map(l=>l.deposit.visible?Math.round(l.deposit.scale.y/.8):0),blocked:urbanLinks.map(l=>l.blockMarker.visible),reserve:cityReserve.visible?Math.round(cityReserve.scale.y/.055):0,collected:storedHusk.visible?Math.round(storedHusk.scale.y/.15):0};}
 sign('THE CITY THAT OUTGREW ITS PEOPLE','URBAN GROWTH / ACCESSIBILITY',66,31,103,-Math.PI/2,16);
 setUrban(urbanRest(initialUrban()));
 // Earth Eater: bounded material stacks, processing chambers, six soil beds and germination indicators.
 const earthGroup=new T.Group();scene.add(earthGroup);
 const earthFeed=[],earthLine=[],earthBeds=[],earthResidues=[];
 const earthMats=[mat(0xc2a16e,.82),mat(0x9d8065,.86),mat(0x546f48,.9)],soilMats=[mat(0x9c764a,.95),mat(0x735c46,.95),mat(0x4e633c,.94)];
 function earthTank(x,z,width,height,label,materials,lift=0){
   const frame=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(width,height,width)),new T.LineBasicMaterial({color:0xc4b593,transparent:true,opacity:.56}));frame.position.set(x,lift+height/2+.5,z);earthGroup.add(frame);
   const baseMesh=mesh(boxGeo,steel,x,lift+.25,z,earthGroup);baseMesh.scale.set(width+.6,.5,width+.6);if(lift)box(x,lift/2,z,width+.4,lift,width+.4,slate);
   const stocks=materials.map(m=>mesh(boxGeo,m,x,lift+.5,z,earthGroup));sign(label,'MATERIAL INVENTORY',x-width/2-.15,lift+2.7,z,-Math.PI/2,4.8);
   return {stocks,x,z,width,height,lift};
 }
 for(let i=0;i<3;i++){earthFeed.push(earthTank(133,-64+i*22,7.5,14,['MINERAL','FINE MATRIX','ORGANIC'][i],[earthMats[i]]));}
 for(let i=0;i<3;i++){const z=-64+i*22;earthLine.push(earthTank(116,z,10,12,['HOPPER','INTAKE','PROCESSOR'][i],earthMats,4));
   const belt=mesh(boxGeo,steel,124,5.25,z,earthGroup);belt.scale.set(13,1,3.2);
   if(i<2){const link=mesh(boxGeo,bronze,116,5.25,z+11,earthGroup);link.scale.set(2.3,1,12);}
 }
 earthResidues.push(earthTank(139,-31,5,10,'RESIDUE',soilMats,4));
 for(const [i,p] of BED_POSITIONS.entries()){
   box(p.x,2,p.z,15.4,4,15.4,slate);box(p.x,4.28,p.z,16,.54,16,black);for(const d of [-8,8]){box(p.x+d,4.65,p.z,.35,1.3,16.2,bronze);box(p.x,4.65,p.z+d,16.2,1.3,.35,bronze);}
   const layers=soilMats.map(m=>mesh(boxGeo,m,p.x,4.52,p.z,earthGroup));
   const plants=[];for(let k=0;k<5;k++){const g=new T.Group();g.position.set(p.x+(k%3-1)*3.8,0,p.z+(Math.floor(k/3)*2-1)*3);earthGroup.add(g);
    const stem=mesh(cylGeo,mat(0x657c43),0,.6,0,g);stem.scale.set(.13,1.2,.13);
    for(const d of [-1,1]){const leaf=mesh(sphereGeo,mat(0x91b166),d*.38,1.05,0,g);leaf.scale.set(.57,.19,.25);leaf.rotation.z=d*.38;}
    plants.push(g);}
   earthBeds.push({layers,plants,p});sign(String(i+1)+' / '+p.name,'OUTPUT BED',p.x-8.25,6.2,p.z,-Math.PI/2,6);
 }
 function earthStack(t,amounts,scale){
   let at=.51;for(let i=0;i<t.stocks.length;i++){const m=t.stocks[i],v=amounts[i]||0,h=Math.min(t.height-at+.5,v*scale);m.visible=v>0&&h>0;m.scale.set(t.width-.6,Math.max(.01,h),t.width-.6);m.position.set(t.x,t.lift+at+Math.max(0,h)/2,t.z);at+=Math.max(0,h);}
 }
 function setSubstrate(f){
   for(let i=0;i<3;i++)earthStack(earthFeed[i],[f.feed[i]],.13);
   [f.hopper,f.intake,f.processor].forEach((a,i)=>earthStack(earthLine[i],a,.38));
   earthStack(earthResidues[0],f.residue,.035);
   for(let i=0;i<6;i++){const {layers,plants,p}=earthBeds[i];let y=4.52;for(let k=0;k<3;k++){const v=f.beds[i][k],h=v*.008;layers[k].visible=v>0;layers[k].scale.set(15.3,Math.max(.007,h),15.3);layers[k].position.y=y+h/2;y+=h;}
    for(let k=0;k<plants.length;k++){const g=plants[k],stage=f.stage[i];g.visible=stage>0&&k<=stage;g.position.y=y;g.scale.setScalar(.45+stage*.45);}
   }
 }
 function readSubstrateGeometry(){const vol=(t,s)=>t.stocks.map(m=>m.visible?Math.round(m.scale.y/s):0);
   return {feed:earthFeed.map(t=>vol(t,.13)[0]),pipeline:earthLine.map(t=>vol(t,.38)),residue:vol(earthResidues[0],.035),beds:earthBeds.map(({layers})=>layers.map(m=>m.visible?Math.round(m.scale.y/.008):0)),plants:earthBeds.map(({plants})=>plants.filter(g=>g.visible).length)};}
 sign('THE EARTH EATER','CLOSED SUBSTRATE PROCESSING / BIOLOGICAL INDEX',66,19,-65,-Math.PI/2,15);
 setSubstrate(substrateRest(initialSubstrate()));
 // Thinking Atmosphere: physical pressure cylinders and signed transfer vectors.
 const airGroup=new T.Group();scene.add(airGroup);
 const airChambers=[],airArrows=[],airLow=new T.Color(0x476b9c),airHigh=new T.Color(0x81eadc);
 const airFrame=new T.LineBasicMaterial({color:0x7797a5,transparent:true,opacity:.35});
 const airTubeGeo=new T.CylinderGeometry(3,3,1,20);
 for(const [i,p] of CHAMBERS.entries()){
   const support=mesh(boxGeo,steel,p.x,p.y-3.7,p.z,airGroup);support.scale.set(7,.45,7);
   const m=new T.MeshStandardMaterial({color:0x699fb1,metalness:.15,roughness:.33,emissive:0x1d4754,emissiveIntensity:.45});
   const piston=mesh(airTubeGeo,m,p.x,p.y,p.z,airGroup);
   const frame=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(7,10,7)),airFrame);frame.position.set(p.x,p.y+1,p.z);airGroup.add(frame);
   const ring=mesh(new T.TorusGeometry(3.7,.14,6,32),bronze,p.x,p.y-3,p.z,airGroup);ring.rotation.x=Math.PI/2;
   airChambers.push({piston,m,p});sign(String(i%9+1)+' / '+(i<9?'LOW':'HIGH'),'PRESSURE CHAMBER',p.x-3.9,p.y-2,p.z,-Math.PI/2,4.7);
 }
 for(const [i,j] of AIR_LINKS){
   const a=CHAMBERS[i],b=CHAMBERS[j],from=new T.Vector3(a.x,a.y+1,a.z),to=new T.Vector3(b.x,b.y+1,b.z);
   const path=new T.Line(new T.BufferGeometry().setFromPoints([from,to]),airFrame);airGroup.add(path);
   const arrow=new T.ArrowHelper(new T.Vector3(1,0,0),from,1,0x9aedff,.8,.5);airGroup.add(arrow);airArrows.push({arrow,from,to});
 }
 function setPressure(f){
   for(let i=0;i<18;i++){const {piston,m,p}=airChambers[i],amount=f.mass[i],h=Math.max(.05,amount/40*7);piston.scale.set(1,Math.min(9,h),1);piston.position.y=p.y-3+piston.scale.y/2;piston.visible=amount>0;m.color.copy(airLow).lerp(airHigh,Math.min(1,amount/40));m.emissiveIntensity=.15+Math.min(1,amount/40)*.55;}
   for(let i=0;i<airArrows.length;i++){const {arrow,from,to}=airArrows[i],q=f.flux[i];arrow.visible=q!==0;if(!q)continue;const a=q>0?from:to,b=q>0?to:from,dir=new T.Vector3().subVectors(b,a),len=dir.length();dir.normalize();arrow.position.copy(a).addScaledVector(dir,len*.25);arrow.setDirection(dir);arrow.setLength(len*.5,2.4,1.1);arrow.setColor(new T.Color(q>0?0x86edff:0xf7cf8b));arrow.line.material.opacity=Math.min(1,.4+Math.abs(q)*.15);}
 }
 function readPressureGeometry(){return {heights:airChambers.map(({piston})=>piston.visible?piston.scale.y:0),vectors:airArrows.map(({arrow})=>arrow.visible?arrow.quaternion.toArray():null)};}
 sign('THE THINKING ATMOSPHERE','PRESSURE LATTICE / SIGNED FLOW',66,17,-149,-Math.PI/2,15);
 setPressure(pressureRest(initialPressure()));
 // The Ocean Above: six separated catchments beneath three levels of sampled moisture.
 const cloudGroup=new T.Group();scene.add(cloudGroup);
 const cloudVolumes=[],cloudBasins=[],cloudRains=[];
 const mistMat=new T.MeshBasicMaterial({color:0x72c9f4,transparent:true,opacity:.28,depthWrite:false});
 const condensateMat=new T.MeshBasicMaterial({color:0xdeebf1,transparent:true,opacity:.58,depthWrite:false});
 const poolMat=new T.MeshStandardMaterial({color:0x2b9ab4,metalness:.35,roughness:.26,emissive:0x12465b,emissiveIntensity:.42});
 const frameMat=new T.LineBasicMaterial({color:0x7aa4b4,transparent:true,opacity:.30});
 const rainMat=new T.LineBasicMaterial({color:0x99dbff,transparent:true,opacity:.85});
 const volumeGeo=new T.EdgesGeometry(new T.BoxGeometry(16,8,16));
 for(const [i,p] of CLOUD_ZONES.entries()){
   box(p.x,.26,p.z,17,.5,17,black);for(const d of [-8.5,8.5]){box(p.x+d,2.3,p.z,.35,4,17.6,bronze);box(p.x,2.3,p.z+d,17.6,4,.35,bronze);}
   const pool=mesh(boxGeo,poolMat,p.x,.7,p.z,cloudGroup);cloudBasins.push(pool);
   for(let l=0;l<3;l++){
    const y=8+l*10;const outline=new T.LineSegments(volumeGeo,frameMat);outline.position.set(p.x,y,p.z);cloudGroup.add(outline);
    const vapor=mesh(sphereGeo,mistMat,p.x-2,y,p.z,cloudGroup),condense=mesh(sphereGeo,condensateMat,p.x+2,y+.8,p.z,cloudGroup);
    cloudVolumes.push({vapor,condense});
    for(const dz of [-7.8,7.8]){const beam=mesh(boxGeo,steel,p.x-8.2,y-4,p.z+dz,cloudGroup);beam.scale.set(.18,.22,16);}
   }
   const lines=[];for(let k=0;k<32;k++){const x=p.x+(k%8-3.5)*1.7,z=p.z+(Math.floor(k/8)-1.5)*3.8;lines.push(x,25-(k%5)*1.6,z,x,2+(k%6)*1.1,z);}
   const rg=new T.BufferGeometry();rg.setAttribute('position',new T.Float32BufferAttribute(lines,3));const rain=new T.LineSegments(rg,rainMat);cloudGroup.add(rain);cloudRains.push(rain);
   sign(String(i+1)+' / '+p.name,'SURFACE CATCHMENT',p.x+9,3.9,p.z,Math.PI/2,7);
 }
 function setCloud(f){
    for(let i=0;i<6;i++){const pool=cloudBasins[i],h=Math.max(.015,f.surface[i]*.020);pool.scale.set(15.8,h,15.8);pool.position.y=.52+h/2;pool.visible=f.surface[i]>0;
     const rain=cloudRains[i];rain.geometry.setDrawRange(0,Math.min(32,f.rain[i]*4)*2);rain.visible=f.rain[i]>0;}
    for(let i=0;i<18;i++){const v=cloudVolumes[i],a=f.vapor[i],b=f.cloud[i];v.vapor.visible=a>0;v.condense.visible=b>0;const d=x=>Math.min(7,Math.cbrt(x)*2.3);v.vapor.scale.set(d(a),d(a)*.54,d(a));v.condense.scale.set(d(b),d(b)*.66,d(b));}
 }
 function readCloudGeometry(){return {surface:cloudBasins.map(p=>p.visible?Math.round(p.scale.y/.020):0),vapor:cloudVolumes.map(p=>p.vapor.visible?p.vapor.scale.x:0),condensate:cloudVolumes.map(p=>p.condense.visible?p.condense.scale.x:0),rain:cloudRains.map(p=>p.visible?p.geometry.drawRange.count/2:0)};}
 sign('THE OCEAN ABOVE','ATMOSPHERIC VOLUMES / CLOSED MOISTURE MODEL',-66,19,-149,Math.PI/2,15);
 setCloud(cloudRest(initialCloud()));
 // Singing Crust: six abstract layered test plates connected by seven visible joints.
 // All motion is confined to apparatus; the public deck is not part of the solver.
 const resGroup=new T.Group();scene.add(resGroup);
 const resPlates=[],resJoints=[],resMaterials=[mat(0x554f48,.92),mat(0x8a7760,.94),mat(0x56646d,.89)],resJointGood=new T.Color(0x99aaa6),resJointWarn=new T.Color(0xc87844),resJointBroken=new T.Color(0xdab06a);
 const resBase=6.6,resScale=1.35;
 for(const [i,p] of RES_NODES.entries()){
   const g=new T.Group();g.position.set(p.x,resBase,p.z);resGroup.add(g);resPlates.push(g);
   for(let l=0;l<3;l++){const b=mesh(boxGeo,resMaterials[l],0,l*1.45+.725,0,g);b.scale.set(14-l*.18,1.45,17-l*.18);}
   const cap=mesh(boxGeo,bronze,0,4.47,0,g);cap.scale.set(14.1,.24,17.1);
   const mark=mesh(boxGeo,signal,0,5.02,0,g);mark.scale.set(1.3,.85,1.3);
   const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;const ctx=canvas.getContext('2d');ctx.fillStyle='#17202b';ctx.fillRect(0,0,128,128);ctx.strokeStyle='#dfc791';ctx.lineWidth=5;ctx.strokeRect(5,5,118,118);ctx.fillStyle='#f4e7c5';ctx.textAlign='center';ctx.font='bold 76px Georgia';ctx.fillText(String(i+1),64,91);
   const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
   const label=mesh(new T.PlaneGeometry(3.4,3.4),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}),-7.15,2.4,0,g);label.rotation.y=-Math.PI/2;
   const topLabel=mesh(new T.PlaneGeometry(2.7,2.7),label.material,0,4.61,-4,g);topLabel.rotation.x=-Math.PI/2;
   box(p.x,1.1,p.z,9.5,2.2,11,dark);
 }
 // Physical connectors are shortened at fracture, leaving a visible gap rather than a color-only state.
 const resAxis=new T.Vector3(1,0,0);
 for(const [a,b] of RES_LINKS){
   const m=new T.MeshStandardMaterial({color:0x99aaa6,roughness:.65,metalness:.24});
   const left=mesh(boxGeo,m,0,0,0,resGroup),right=mesh(boxGeo,m,0,0,0,resGroup);
   resJoints.push({a,b,left,right,m});
 }
 function placeResLink(o,from,to){
   const delta=new T.Vector3().subVectors(to,from),len=delta.length();o.position.copy(from).addScaledVector(delta,.5);o.quaternion.setFromUnitVectors(resAxis,delta.normalize());o.scale.set(Math.max(.001,len),.95,1.35);
 }
 function setResonance(frame){
   for(let i=0;i<resPlates.length;i++)resPlates[i].position.y=resBase+frame.displacement[i]*resScale;
   for(let k=0;k<resJoints.length;k++){
     const j=resJoints[k],a=resPlates[j.a].position,b=resPlates[j.b].position,dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),pad=dx?7:8.5;
     const left=new T.Vector3(a.x+dx/d*pad,a.y+3.5,a.z+dz/d*pad),right=new T.Vector3(b.x-dx/d*pad,b.y+3.5,b.z-dz/d*pad);
     const broken=frame.wear[k]>=1,amount=broken?.26:.5;
     placeResLink(j.left,left,left.clone().lerp(right,amount));placeResLink(j.right,right,right.clone().lerp(left,amount));
     j.m.color.copy(broken?resJointBroken:resJointGood).lerp(resJointWarn,broken?0:frame.wear[k]);
   }
 }
 function readResonanceGeometry(){
   const gaps=resJoints.map(j=>j.left.position.distanceTo(j.right.position)-(j.left.scale.x+j.right.scale.x)/2);
   return {displacement:resPlates.map(g=>(g.position.y-resBase)/resScale),gaps,broken:gaps.filter(v=>v>.15).length};
 }
 for(const z of [-240,-180]){box(106,.42,z,67,.8,1.2,bronze);box(139,12,z,1.4,24,1.4,steel);}
 box(139,24,-210,1.4,.8,60,steel);
 sign('THE SINGING CRUST','COUPLED PLATES / CONTROLLED MODEL TRIAL',63,21,-186,-Math.PI/2,16);
 setResonance(restFrame(initialResonance()));
 // The Continent Engine: equal-footprint strata, mobile basalt and persistent cooled deposits.
 const geologyGroup=new T.Group();scene.add(geologyGroup);
 const geoTransform=new T.Object3D();
 function geoBatch(m,n){const o=new T.InstancedMesh(boxGeo,m,n);o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.frustumCulled=false;geologyGroup.add(o);return o;}
 function geoPlace(o,i,x,y,z,sx,sy,sz){
  geoTransform.position.set(x,y,z);geoTransform.rotation.set(0,0,0);geoTransform.scale.set(sx,sy,sz);geoTransform.updateMatrix();o.setMatrixAt(i,geoTransform.matrix);
 }
 const bedMaterials=[mat(0x685442,.95),mat(0x8b735b,.92),mat(0x4f5155,.91)];
 const bedLayers=bedMaterials.map(m=>geoBatch(m,GEO_COUNT));
 const solidBasalt=geoBatch(mat(0x77838e,.89,.12),GEO_COUNT);
 const mobileBasalt=geoBatch(new T.MeshStandardMaterial({color:0xdf6029,roughness:.54,emissive:0xb32d09,emissiveIntensity:.65}),GEO_COUNT);
 const markers=geoBatch(mat(0xf3d68a,.6,.12,0x947a37,.6),STATIONS.length);
 const reservoir=mesh(boxGeo,new T.MeshStandardMaterial({color:0xc8672b,roughness:.6,emissive:0x81300c,emissiveIntensity:.35}),-139,.5,-210,geologyGroup);
 reservoir.scale.set(3.2,1,8);
 // These two reference vents and four low survey markers are test equipment, not a depicted organism.
 for(const i of VENTS){const p=geoPosition(i);const r=mesh(new T.TorusGeometry(2.1,.18,7,36),bronze,p.x,BED[i]*GEO.unitHeight+.06,p.z,geologyGroup);r.rotation.x=-Math.PI/2;}
 for(let i=0;i<GEO_COUNT;i++){
  const p=geoPosition(i),h=BED[i]*GEO.unitHeight;let y=0;
  for(let j=0;j<3;j++){const a=h*[.38,.34,.28][j];geoPlace(bedLayers[j],i,p.x,y+a/2,p.z,9.78,a,10.78);y+=a;}
 }
 for(const o of bedLayers)o.instanceMatrix.needsUpdate=true;
 for(const z of [-239,-181]){box(-106,.35,z,69,.7,.9,bronze);box(-140,9,z,2,18,2,steel);}
 box(-140,18,-210,2,1,59,steel);
 sign('THE CONTINENT ENGINE','EQUAL-AREA BASALT TEST BED / 30 CELLS',-63,23,-187,Math.PI/2,15);
 sign('DEEP RESERVE','FINITE MATERIAL INVENTORY',-137,10,-210,Math.PI/2,10);
 function setGeology(s){
  for(let i=0;i<GEO_COUNT;i++){
   const p=geoPosition(i),baseY=BED[i]*GEO.unitHeight,solid=s.solid[i]*GEO.unitHeight,mobile=s.mobile[i]*GEO.unitHeight;
   geoPlace(solidBasalt,i,p.x,baseY+solid/2,p.z,solid>0?9.78:0,solid,solid>0?10.78:0);
   geoPlace(mobileBasalt,i,p.x,baseY+solid+mobile/2,p.z,mobile>0?9.78:0,mobile,mobile>0?10.78:0);
  }
  for(let k=0;k<STATIONS.length;k++){const i=STATIONS[k],p=geoPosition(i),h=BED[i]*GEO.unitHeight;geoPlace(markers,k,p.x,h+.22,p.z,1.35,.44,1.35);}
  for(const o of [solidBasalt,mobileBasalt,markers])o.instanceMatrix.needsUpdate=true;
  const height=s.reserve*GEO.unitHeight*.23;reservoir.scale.y=Math.max(.001,height);reservoir.position.y=height/2;reservoir.visible=height>0;
 }
 function readGeologyGeometry(){
  const m=new T.Matrix4(),solid=[],mobile=[],tops=[],buried=[];
  for(let i=0;i<GEO_COUNT;i++){
   solidBasalt.getMatrixAt(i,m);const a=Math.hypot(m.elements[4],m.elements[5],m.elements[6])/GEO.unitHeight;
   mobileBasalt.getMatrixAt(i,m);const b=Math.hypot(m.elements[4],m.elements[5],m.elements[6])/GEO.unitHeight;
   solid.push(a);mobile.push(b);tops.push(m.elements[13]+Math.abs(m.elements[5])/2);
  }
  for(let k=0;k<STATIONS.length;k++){const i=STATIONS[k];markers.getMatrixAt(k,m);buried.push(tops[i]>=m.elements[13]+m.elements[5]/2);}
  return {solid,mobile,tops,reserve:reservoir.visible?reservoir.scale.y/(GEO.unitHeight*.23):0,buried};
 }
 setGeology(initialGeology());
 // The Forest That Conquers: bounded plot ecology, not canonical creature anatomy.
 const forestGroup=new T.Group();scene.add(forestGroup);
 function batch(geo,m,n){const o=new T.InstancedMesh(geo,m,n);o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.frustumCulled=false;forestGroup.add(o);return o;}
 const plotTiles=batch(boxGeo,new T.MeshStandardMaterial({color:0xffffff,roughness:.96}),PLOTS);
 const trunks=batch(new T.CylinderGeometry(.42,1,1,7),mat(0x665443),PLOTS);
 const crowns=batch(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({color:0xffffff,roughness:.87}),PLOTS*3);
 const groundcover=batch(new T.IcosahedronGeometry(1,1),mat(0x51786c,.92),PLOTS*3);
 const partitions=batch(boxGeo,mat(0xb7a67a,.65,.3),PLOTS);
 const plantTransform=new T.Object3D(),plotColors=[0x594c3e,0x384e53,0x414c37,0x414c37,0x414c37].map(c=>new T.Color(c)),partitionColor=new T.Color(0x82765d),crownColors=[0x66843a,0x9c9f4d,0x4d723c].map(c=>new T.Color(c));
 function place(o,i,x,y,z,sx,sy,sz,rot=0){
  plantTransform.position.set(x,y,z);plantTransform.rotation.set(0,rot,0);plantTransform.scale.set(sx,sy,sz);plantTransform.updateMatrix();o.setMatrixAt(i,plantTransform.matrix);
 }
 function setForest(state,next=state,t=1){
  const mix=(a,b)=>a+(b-a)*t;
  for(let i=0;i<PLOTS;i++){
   const p=plotPosition(i),a=state.stages[i],b=next.stages[i],height=mix(a>=2?STAGE_HEIGHTS[a]:0,b>=2?STAGE_HEIGHTS[b]:0);
   const original=mix(a===1?1:0,b===1?1:0),barrier=state.barriers[i],r=Math.min(4.35,height*.36),rot=i*2.39996;
   place(plotTiles,i,p.x,.23,p.z,9.35,.45,10.35);
   plotTiles.setColorAt(i,barrier?partitionColor:plotColors[b]);
   for(let k=0;k<3;k++){
    const ang=rot+k*Math.PI*2/3,off=1.9*original,h=(.6+.23*k)*original;
    place(groundcover,i*3+k,p.x+Math.cos(ang)*off,.46+h*.78,p.z+Math.sin(ang)*off,1.8*original,h,2.05*original,ang);
   }
   place(trunks,i,p.x,.46+height*.31,p.z,.38*height/5,height*.62,.38*height/5,rot);
   for(let k=0;k<3;k++){
    const angle=rot+k*2*Math.PI/3,offset=k===0?0:r*.42,hy=k===0?height*.77:height*.65,ry=k===0?height*.23:height*.16;
    place(crowns,i*3+k,p.x+Math.cos(angle)*offset,.46+hy,p.z+Math.sin(angle)*offset,r*(k===0?1:.72),ry,r*(k===0?1:.72),angle);
    crowns.setColorAt(i*3+k,crownColors[k]);
   }
   place(partitions,i,p.x,.46+(barrier?.55:0),p.z,barrier?9.1:0,barrier?1.1:0,barrier?10.1:0);
  }
  for(const o of [plotTiles,trunks,crowns,groundcover,partitions]){o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true;}
 }
 function readForestGeometry(){
  const heights=[],existing=[],isolated=[],m=new T.Matrix4();
  for(let i=0;i<PLOTS;i++){
   crowns.getMatrixAt(i*3,m);const sy=Math.hypot(m.elements[4],m.elements[5],m.elements[6]);heights.push(sy>0?Math.round((m.elements[13]+sy-.46)*100)/100:0);
   groundcover.getMatrixAt(i*3,m);existing.push(m.elements[5]>0);partitions.getMatrixAt(i,m);isolated.push(m.elements[5]>0);
  }return {heights,existing,isolated};
 }
 // Calibrated observation grid and perimeter anchors outside the public route.
 for(let c=0;c<FOREST.cols;c++){const p=plotPosition(c);box(p.x,.1,-69.8,9.3,.2,.4,bronze);box(p.x,.1,-14.2,9.3,.2,.4,bronze);}
 sign('THE FOREST THAT CONQUERS','REPLACEMENT ECOLOGY / 30 PLOTS',-63,17,-18,Math.PI/2,15);
 setForest(initialForest());
 // Hadal Cathedral: one real triangulated test surface, measured by vertical rays.
 const sonarGroup=new T.Group();scene.add(sonarGroup);
 const reliefGeometry=new T.BufferGeometry(),reliefVertices=[],reliefIndices=[],reliefColors=[];
 // Subdivide between sounding positions. All 63 sampled vertices remain exactly anchored.
 const subX=3,subZ=4,reliefCols=(SONAR.cols+1)*subX+1,reliefRows=(SONAR.rows+1)*subZ+1;
 for(let r=0;r<reliefRows;r++)for(let c=0;c<reliefCols;c++){
  const x=SONAR.x-SONAR.dx+c*SONAR.dx/subX,z=SONAR.z-SONAR.dz+r*SONAR.dz/subZ,y=terrainY(x,z);
  reliefVertices.push(x,y,z);
  // Material variation only: the instrument, not a precolored depth surface, supplies evidence.
  const vein=.5+.5*Math.sin(x*.31+z*.22+Math.sin(z*.43)*1.9),strata=.5+.5*Math.sin(y*2.4+x*.1);
  reliefColors.push(.09+vein*.055+strata*.022,.145+vein*.072+strata*.022,.175+vein*.07+strata*.025);
 }
 for(let r=0;r<reliefRows-1;r++)for(let c=0;c<reliefCols-1;c++){
  const a=r*reliefCols+c,b=a+1,d=a+reliefCols,e=d+1;reliefIndices.push(a,d,b,b,d,e);
 }
 reliefGeometry.setAttribute('position',new T.Float32BufferAttribute(reliefVertices,3));
 reliefGeometry.setAttribute('color',new T.Float32BufferAttribute(reliefColors,3));
 reliefGeometry.setIndex(reliefIndices);reliefGeometry.computeVertexNormals();
 const relief=mesh(reliefGeometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.94,metalness:.05,side:T.DoubleSide}),0,0,0,sonarGroup);relief.castShadow=true;relief.receiveShadow=true;relief.updateMatrixWorld(true);
 // Fixed equipment is outside public circulation. The depth datum is architectural, not canonical Titan scale.
 box(-106,.28,42,64,.56,66,dark);
 for(const x of [-139,-73])for(const z of [12,72]){box(x,13,z,1.4,26,1.4,steel);box(x,26.2,z,2.4,.6,2.4,bronze);}
 for(const x of [-139,-73])box(x,26.3,42,.75,.65,61,bronze);
 for(let r=0;r<SONAR.rows;r++){const z=SONAR.z+r*SONAR.dz;box(-137,26.7,z,1.4,.3,.8,signal);box(-75,26.7,z,1.4,.3,.8,signal);}
 sign('HADAL CATHEDRAL','VERTICAL SOUNDING DATUM / 26 M',-63,21,65,Math.PI/2,15);
 const scanner=mesh(boxGeo,steel,-106,26.4,SONAR.z,sonarGroup);scanner.scale.set(66,.55,.65);
 const markerGeometry=new T.BufferGeometry(),markerPos=new Float32Array(SONAR_COUNT*3),markerColors=new Float32Array(SONAR_COUNT*3);
 markerGeometry.setAttribute('position',new T.BufferAttribute(markerPos,3));markerGeometry.setAttribute('color',new T.BufferAttribute(markerColors,3));markerGeometry.setDrawRange(0,0);
 const soundingMarkers=new T.Points(markerGeometry,new T.PointsMaterial({size:1.65,vertexColors:true,sizeAttenuation:true}));soundingMarkers.frustumCulled=false;soundingMarkers.visible=false;sonarGroup.add(soundingMarkers);
 const beamGeometry=new T.BufferGeometry(),beamPos=new Float32Array(SONAR.cols*6);beamGeometry.setAttribute('position',new T.BufferAttribute(beamPos,3));beamGeometry.setDrawRange(0,0);
 const beam=new T.LineSegments(beamGeometry,new T.LineBasicMaterial({color:0xa7f1ed,transparent:true,opacity:.88}));beam.frustumCulled=false;beam.visible=false;sonarGroup.add(beam);
 const sonarRay=new T.Raycaster(),downRay=new T.Vector3(0,-1,0);
 function measureStrip(row){
  return Array.from({length:SONAR.cols},(_,c)=>{
   const p=soundingPoint(row,c);sonarRay.set(new T.Vector3(p.x,SONAR.datum,p.z),downRay);
   const hit=sonarRay.intersectObject(relief,false)[0];if(!hit)throw Error('No return at sounding '+row+':'+c);
   return roundDepth(hit.distance);
  });
 }
 function setSonar(state,active=null){
  let k=0;
  for(let r=0;r<SONAR.rows;r++){
   const values=active?.row===r?active.values.slice(0,active.count):state.rows[r];
   if(!values)continue;
   for(let c=0;c<values.length;c++){
    const p=soundingPoint(r,c),depth=values[c],color=depthColor(depth),i=k++*3;
    markerPos.set([p.x,SONAR.datum-depth+.24,p.z],i);
    const rgb=new T.Color().setRGB(color.r/255,color.g/255,color.b/255,T.SRGBColorSpace);markerColors.set([rgb.r,rgb.g,rgb.b],i);
   }
  }
  markerGeometry.attributes.position.needsUpdate=true;markerGeometry.attributes.color.needsUpdate=true;markerGeometry.setDrawRange(0,k);soundingMarkers.visible=k>0;
  scanner.position.z=SONAR.z+(active?.row??state.selected)*SONAR.dz;
  const count=active?active.count:0;
  for(let c=0;c<count;c++){const p=soundingPoint(active.row,c),y=SONAR.datum-active.values[c];beamPos.set([p.x,SONAR.datum,p.z,p.x,y+.24,p.z],c*6);}
  beamGeometry.attributes.position.needsUpdate=true;beamGeometry.setDrawRange(0,count*2);beam.visible=count>0;
 }
 function readSonarGeometry(){return {count:markerGeometry.drawRange.count,points:Array.from(markerPos.slice(0,markerGeometry.drawRange.count*3)),beams:beam.visible?beamGeometry.drawRange.count/2:0,scannerZ:scanner.position.z};}
 // The Captured Winter: five identical-footprint water-equivalent volume cells.
 // This is inanimate test equipment, not Glacierthroat anatomy.
 const waterZ=42,waterGroup=new T.Group();scene.add(waterGroup);
 const waterBodies=[],waterTops=[],waterReadback=[],serviceIndicators=[];
 const liquidMat=new T.MeshStandardMaterial({color:0x28677b,roughness:.28,metalness:.25,emissive:0x12313b,emissiveIntensity:.28});
 const iceMat=new T.MeshStandardMaterial({color:0xa9cddc,roughness:.49,metalness:.08});
 const liquidSurface=new T.MeshStandardMaterial({color:0x70b9c9,roughness:.23,metalness:.32,emissive:0x153d4b,emissiveIntensity:.28});
 const iceSurface=new T.MeshStandardMaterial({color:0xe0eef2,roughness:.68,metalness:.08});
 const serviceGood=mat(0x7bb699,.65,.1,0x4a8b68,.65),serviceLow=mat(0xb68b56,.6,.1,0x9e5a25,.38);
 const waterCells=[
  {name:'ICE STORAGE',x:122,z:waterZ-15,max:120,ice:true},
  {name:'LIQUID RESERVE',x:122,z:waterZ+15,max:120},
  ...WATER_SERVICES.map((service,i)=>({name:service.name.toUpperCase(),x:88,z:waterZ+(i-1)*20,max:service.demand}))
 ];
 // Deterministic mineral bands and fracture-like marks in the ice material, local procedural asset.
 const frost=document.createElement('canvas');frost.width=128;frost.height=256;
 const fc=frost.getContext('2d');fc.fillStyle='#b8d1dc';fc.fillRect(0,0,128,256);
 for(let i=0;i<28;i++){fc.fillStyle=i%3===0?'rgba(54,112,151,.24)':'rgba(244,252,255,.4)';fc.fillRect(0,i*9+Math.sin(i*4)*2,128,1+i%3);}
 for(let i=0;i<12;i++){fc.strokeStyle='rgba(62,108,143,.22)';fc.lineWidth=.8;fc.beginPath();fc.moveTo(i*31%128,0);fc.lineTo((i*31+43)%128,256);fc.stroke();}
 const frostTex=new T.CanvasTexture(frost);frostTex.colorSpace=T.SRGBColorSpace;iceMat.map=frostTex;
 // All cells are 10 x 16 metres in footprint; .2 m per model unit, consistent across phases.
 // Deliberately open-cutaway frames keep the measured state visible from the gallery.
 for(let i=0;i<waterCells.length;i++){
  const c=waterCells[i],h=c.max*.2,x=c.x,z=c.z;
  box(x,.28,z,12,.56,18,slate);box(x,.62,z,10.2,.12,16.2,black);
  for(const dx of [-5.7,5.7])for(const dz of [-8.7,8.7])box(x+dx,.65+h/2,z+dz,.38,h+.5,.38,steel);
  box(x,.65+h,z+8.7,12,.26,.36,bronze);box(x,.65+h,z-8.7,12,.26,.36,bronze);
  box(x+5.7,.65+h/2,z,.36,h+.3,16,steel);
  for(let y=0;y<=h+.001;y+=i<2?4:1){for(const dz of [-8.7,8.7])box(x-5.72,.65+y,z+dz,.12,.08,1.1,pale);}
  const body=mesh(boxGeo,c.ice?iceMat:liquidMat,x,.65,z,waterGroup);body.scale.set(10,.01,16);waterBodies.push(body);
  const top=mesh(boxGeo,c.ice?iceSurface:liquidSurface,x,.66,z,waterGroup);top.scale.set(10,.055,16);waterTops.push(top);
  if(i<2){
    sign(c.name,'CLOSED INVENTORY / 120 UNITS',x-5.95,h+.9,z,-Math.PI/2,13);
    // Reference ticks remain visible even when the material is absent.
    for(let q=0;q<=6;q++)box(x-5.91,.65+q*4,z-8.5,.16,.1,.95,signal);
  }else{
    // Raised instruments clear the public railing at the actual visitor eye height.
    for(const dz of [-4.8,4.8])box(x-5.8,3.4,z+dz,.18,5.6,.18,steel);
    sign(c.name,'SERVICE BASIN / '+c.max+' UNITS',x-6.05,6.5,z,-Math.PI/2,11);
    const lamp=mesh(boxGeo,serviceGood,x-6.05,8,z,waterGroup);lamp.scale.set(.12,.32,3.7);serviceIndicators.push(lamp);
  }
 }
 // Physical closed-loop conduits: no particles and no unsupported depiction of a living creature.
 box(122,.45,waterZ,15,.9,13,black);
 box(100,.33,waterZ,31,.66,2.2,steel);
 for(const z of [waterZ-20,waterZ,waterZ+20]){
  box(101,.33,z,16,.66,1.15,steel);box(109,.33,(z+waterZ)/2,1.15,.66,Math.abs(z-waterZ)+1.15,steel);
 }
 for(const z of [waterZ-27,waterZ+27]){
  box(105,14,z,1.8,28,1.8,steel);box(105,27.7,z,3,.6,3,bronze);
 }
 box(105,28,waterZ,3,.9,56,steel);
 // A calibrated reference human-height door and small platform beside the machinery.
 box(139,2,waterZ,1.1,4,3.2,dark);box(138.35,1.3,waterZ,.2,2.6,1.9,bronze);
 sign('CAPTURED WINTER','ISOLATED WATER-BUDGET ANALOGUE',63,15,waterZ+23,-Math.PI/2,16);
 function setWater(values){
  for(let i=0;i<waterBodies.length;i++){
   const v=Math.max(0,values[i]),height=v*.2,body=waterBodies[i],top=waterTops[i];
   body.visible=v>.001;top.visible=body.visible;body.scale.y=Math.max(.001,height);body.position.y=.65+height/2;top.position.y=.65+height+.0275;
   if(i>=2)serviceIndicators[i-2].material=v>=WATER_SERVICES[i-2].demand-.0001?serviceGood:serviceLow;
  }
 }
 function readWaterGeometry(){return waterBodies.map(b=>b.visible?b.scale.y/.2:0);}
 setWater(waterValues(initialWater()));
 // The electrical test city is a real, isolated, inspectable graph.
 const site=SITES.find(s=>s.id==='038'),cx=-107,cz=site.z;
 const city=new T.Group();city.position.set(cx,0,cz);scene.add(city);
 const onMat=new T.MeshStandardMaterial({color:0xb7975e,emissive:0xffc774,emissiveIntensity:.85,roughness:.5});
 const offMat=new T.MeshStandardMaterial({color:0x253537,roughness:.65});
 const lineOn=new T.MeshBasicMaterial({color:0x85d5de});
 const lineOff=new T.MeshBasicMaterial({color:0x36585a});
 const bulbs=[],lineMeshes=[],allLinks=[...LINKS_A,...LINKS_B].filter(([a,b],i,arr)=>arr.findIndex(([c,d])=>a===c&&b===d||a===d&&b===c)===i);
 const heights=COORDS.map((_,i)=>5+(i*7%11));
 const windowGeo=new T.BoxGeometry(1,1,1),pillarMat=mat(0x333d39,.5,.4),cityRoad=mat(0x1e3233),windowGroups=[];
 const cityBase=mesh(boxGeo,cityRoad,0,.08,0,city);cityBase.scale.set(74,.16,65);
 for(let k=0;k<4;k++){const stripe=mesh(boxGeo,pale,0,.19,(k-1.5)*18+8,city);stripe.scale.set(67,.025,.12);}
 for(let i=0;i<12;i++){
   const {x,z}=COORDS[i],height=heights[i],width=9+(i%2),depth=8+(i%3);
   const obj=mesh(boxGeo,i%3===0?lightStone:stone,x,height/2,z,city);obj.scale.set(width,height,depth);
   const lower=mesh(boxGeo,dark,x,.6,z,city);lower.scale.set(width+2,1.2,depth+2);
   const roof=mesh(boxGeo,bronze,x,height+.25,z,city);roof.scale.set(width+1.5,.5,depth+1.5);
   const upper=mesh(boxGeo,black,x,height+1.05,z,city);upper.scale.set(width*.58,1.2,depth*.6);
   const spire=mesh(cylGeo,pale,x,height+2.5,z,city);spire.scale.set(.14,2,.14);
   const win=[];
   for(let y=2;y<height-.5;y+=2.2){
     for(let k=-1;k<=1;k++)for(const side of [-1,1]){
       win.push([x+side*(width/2+.03),y,z+k*2.2,.12,.9,1.6]);
       win.push([x+k*2.2,y,z+side*(depth/2+.03),1.6,.9,.12]);
     }
     const band=mesh(boxGeo,pillarMat,x,y-1,z,city);band.scale.set(width+.12,.16,depth+.12);
   }
   for(const a of [-1,1])for(const b of [-1,1]){const rib=mesh(boxGeo,pillarMat,x+a*(width/2),height/2,z+b*(depth/2),city);rib.scale.set(.45,height,.45);}
   const windows=new T.InstancedMesh(windowGeo,onMat,win.length);win.forEach(([xx,yy,zz,sx,sy,sz],j)=>{dummy.position.set(xx,yy,zz);dummy.rotation.set(0,0,0);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();windows.setMatrixAt(j,dummy.matrix);});windows.instanceMatrix.needsUpdate=true;windows.computeBoundingSphere();city.add(windows);bulbs.push(windows);const plinth=mesh(boxGeo,lightStone,x,.25,z,city);plinth.scale.set(width+2.4,.5,depth+2.4);
   sign(NAMES[i],String(i+1).padStart(2,'0')+' / DISTRICT',cx+x+width/2+.06,height-.5,cz+z,Math.PI/2,4.2);
 }
 // Isolated transmission lines are rendered above the model, not painted onto it.
 for(const [a,b] of allLinks){
   const u=COORDS[a],v=COORDS[b],ay=heights[a]+3.3,by=heights[b]+3.3;
   const path=new T.CatmullRomCurve3([new T.Vector3(u.x,ay,u.z),new T.Vector3((u.x+v.x)/2,(ay+by)/2+3,(u.z+v.z)/2),new T.Vector3(v.x,by,v.z)]);
   const line=mesh(new T.TubeGeometry(path,12,.075,5,false),lineOff,0,0,0,city);lineMeshes.push({a,b,line});
 }
 const pylon=mesh(new T.CylinderGeometry(.75,2.5,33,8),bronze,0,16.5,0,city);const collar=mesh(new T.TorusGeometry(5,.75,8,24),gold,0,27,0,city);collar.rotation.x=Math.PI/2;
 sign('NETWORK TEST CITY','ISOLATED ANALOGUE / SPECIMEN 038 SUSPENDED ABOVE',-63,19,cz+23,Math.PI/2,16);
 // Physical transmission infrastructure makes the miniature city legible in context.
 for(let q=0;q<7;q++){const zz=cz-27+q*9;
  box(-140,13,zz,3,26,2,steel);box(-140,26,zz,6,1.2,3.4,bronze);
  for(let k=0;k<3;k++)cyl(-140,26.5+k*.55,zz,.75,.23,ceramic);
 }
 box(-140,27.8,cz,3.8,.8,65,slate);
 // Acknowledgment gantry (feature 054): a 12 m walkway from the civic gallery through the canyon between
 // district rows (z 141-147) to within ~20 m of Gridsaint's suspended spine. Walkable bounds are in
 // simulation.js; beyond x = -61 they, not collision boxes, keep visitors on the deck.
 box(-85.5,11.75,144,77,.5,6,lightStone);box(-55,11.75,140.5,10,.5,3.2,lightStone);
 for(const zz of [141.15,146.85]){const from=zz<144?-61:-47;box((from-124)/2,13.1,zz,from+124,.26,.26,bronze);}
 box(-124.1,13.1,144,.26,.26,6,bronze);
 for(let gx=-66;gx>=-122;gx-=14)for(const zz of [141.6,146.4])box(gx,5.8,zz,.7,11.6,.7,steel);
 sign('ACKNOWLEDGMENT GANTRY','038 / CLOSE OBSERVATION',-62,15.2,147.2,Math.PI,7);
 box(-70,1,cz,9,2,62,dark);for(let q=0;q<10;q++)box(-70,2.15,cz-27+q*6,5,.22,.55,bronze);
 for(let q=0;q<4;q++){const zz=cz-25+q*16;box(-74,.6,zz,4,1.2,3.6,oxide);box(-74,1.45,zz,3.4,.5,3.1,steel);}
 // Slow maintenance carriage moves along real rails, not in visitor circulation.
 const shuttle=new T.Group();scene.add(shuttle);
 const shell=mesh(boxGeo,slate,0,0,0,shuttle);shell.scale.set(3.6,2.1,12);
 const roof=mesh(boxGeo,bronze,0,1.2,0,shuttle);roof.scale.set(3.9,.35,12.3);
 for(let i=-2;i<=2;i++){const w=mesh(boxGeo,warmLamp,-1.84,.2,i*2,shuttle);w.scale.set(.09,.65,1.3);}
 const headlamp=mesh(boxGeo,signal,0,-.4,-6.05,shuttle);headlamp.scale.set(2.2,.22,.1);
 shuttle.position.set(154,47,-190);
 let quietMotion=false,motionTime=0,lastAnim=0;
 function animate(t){if(!lastAnim)lastAnim=t;const dt=Math.max(0,Math.min(.05,(t-lastAnim)/1000));lastAnim=t;residents.update(dt,quietMotion,camera);if(!quietMotion){motionTime+=dt;shuttle.position.z=-206+440*(.5-.5*Math.cos(motionTime*.028));}}
 // Central avenue lanterns and render-efficient shared geometry.
 for(const {geo,m,items} of staticInstances.values()){const im=new T.InstancedMesh(geo,m,items.length);for(let i=0;i<items.length;i++)im.setMatrixAt(i,items[i]);im.instanceMatrix.needsUpdate=true;im.computeBoundingSphere();im.castShadow=true;im.receiveShadow=true;scene.add(im);}
 city.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&o.material!==lineOn&&o.material!==lineOff){o.castShadow=true;o.receiveShadow=true;}});renderer.shadowMap.needsUpdate=true;
 const residents=createResidents(scene,SITES);
 {const tv=(x,y,z)=>new T.Vector3(x,y,z);
  residents.setCity(COORDS.map(({x,z},i)=>tv(cx+x,heights[i]+2.5,cz+z)),[0,2,4,6,1,5].map(q=>tv(-140,27,cz-27+q*9)).concat([tv(cx,33,cz)]));}
 let currentQuality='balanced';function resize(){const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight;renderer.setPixelRatio(Math.min(devicePixelRatio,currentQuality==='low'?1:currentQuality==='high'?1.75:1.25));renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
 function lighting(mode,calm){const night=mode==='night';quietMotion=calm;scene.background.setHex(night?0x263547:0xa5afb2);scene.fog.color.copy(scene.background);
 skyUniforms.horizon.value.copy(scene.background);skyUniforms.zenith.value.setHex(night?0x101928:0x253448);skyUniforms.sunlight.value.setHex(night?0x34445c:0xf1c99a);
 hemi.intensity=night?1.55:2.12;sun.intensity=night?.65:3.3;renderer.toneMappingExposure=calm?.9:1.05;onMat.emissiveIntensity=calm?.45:night?1.55:.84;renderer.shadowMap.needsUpdate=true;}
 function network(s,visible){residents.network(s.links,visible);for(let i=0;i<12;i++)bulbs[i].material=visible[i]?onMat:offMat;for(const {a,b,line} of lineMeshes){line.visible=s.links.some(([c,d])=>a===c&&b===d||a===d&&b===c);line.material=visible.some(Boolean)?lineOn:lineOff;}}
 function quality(v){currentQuality=v;residents.setQuality(v);renderer.shadowMap.enabled=v!=='low';renderer.shadowMap.needsUpdate=true;resize()}
 const abortGallery=addForgeGallery(scene,canvas);
 resize();return {renderer,camera,scene,resize,quality,readResidents:()=>residents.read(),readGridsaint:()=>residents.readGridsaint(),residentBudget:()=>residents.budget(),lighting,network,setWater,readWaterGeometry,measureStrip,setSonar,readSonarGeometry,setForest,readForestGeometry,setGeology,readGeologyGeometry,setResonance,readResonanceGeometry,setCloud,readCloudGeometry,setPressure,readPressureGeometry,setSubstrate,readSubstrateGeometry,setUrban,readUrbanGeometry,setFrequency,readFrequencyGeometry,setGrammar,readGrammarGeometry,canOccupy:makeCollisionQuery(collisionBoxes),render(t=performance.now()){animate(t);renderer.render(scene,camera)},capture(){renderer.render(scene,camera);return canvas.toDataURL('image/png')},capturePrint(){renderer.render(scene,camera);const print=document.createElement('canvas');print.width=Math.min(640,canvas.width);print.height=Math.max(1,Math.round(print.width*canvas.height/canvas.width));if(print.height>640){print.width=Math.max(1,Math.round(print.width*640/print.height));print.height=640;}const ctx=print.getContext('2d');if(!ctx)throw Error('Contact print unavailable');ctx.drawImage(canvas,0,0,print.width,print.height);for(const q of [.72,.5,.3]){const image=print.toDataURL('image/jpeg',q);if(image.length<=120000)return image;}throw Error('Contact print exceeds storage budget')},dispose(){abortGallery();const geos=new Set(),ms=new Set(),textures=new Set();scene.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)geos.add(o.geometry);if(o.material)ms.add(o.material);});for(const m of ms){if(m.map)textures.add(m.map);m.dispose();}for(const t of textures)t.dispose();for(const g of geos)g.dispose();sun.shadow.map?.dispose();renderer.dispose();}};
}
