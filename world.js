import * as T from './vendor/three.module.js';
import {SITES,COORDS,NAMES,LINKS_A,LINKS_B} from './simulation.js';
import {FLIGHT_PAD,makeCollisionQuery} from './locomotion.js';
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
 for(const s of SITES){const yy=s.id==='038'?13.8:1.8;sign(s.id+' / '+s.name,'SURVEY ACCESS / SPECIMEN UNAVAILABLE',s.side*60.5,yy,s.z-9,-s.side*Math.PI/2,4.5);}
 for(const s of SITES){const side=s.side,z=s.z,cx=side*106,accent=mat(s.color,.6,.22),em=mat(s.color,.5,.2,s.color,.38);
   if(s.id==='038'){
     const ramp=mesh(boxGeo,road,-33,5.73,z);ramp.scale.set(Math.hypot(28,12),.55,26);ramp.rotation.z=-Math.atan2(12,28);ramp.castShadow=true;ramp.receiveShadow=true;
     box(-53.5,11.75,z,13,.5,26,lightStone);
     for(const dz of [-13,13]){
       const rail=mesh(boxGeo,bronze,-33,7.05,z+dz);rail.scale.set(Math.hypot(28,12),.28,.28);rail.rotation.z=-Math.atan2(12,28);
       box(-53.5,13.1,z+dz,13,.26,.26,bronze);
       for(let q=0;q<7;q++){let x=-19-q*6,h=Math.min(12,Math.max(0,(-x-19)/28*12));box(x,h/2,z+dz,1.2,Math.max(.2,h),1.2,stone);box(x,h+.7,z+dz,.25,1.4,.25,bronze);}
     }
     for(const x of [-24,-34,-44,-54])for(const dz of [-9,9])box(x,Math.min(12,(-x-19)/28*12)/2,z+dz,2,Math.min(12,(-x-19)/28*12),2,stone);
     box(-60.3,13.3,z,.16,.11,26,pale);box(-60.3,12.55,z,.12,.10,26,bronze);for(let k=-12;k<=12;k+=3)box(-60.3,12.65,z+k,.18,1.3,.18,bronze);
   }else{
     box(side*39,-.04,z,42,.35,26,road);box(side*53,-.04,z,15,.35,26,lightStone);
   }
   if(s.id!=='038')for(const dz of [-13,13]){box(side*40,1.2,z+dz,42,2.4,.45,dark);box(side*40,2.5,z+dz,42,.2,.6,bronze)}
   // Physical scale reference: service doors, retaining wall, gantry.
   for(const dz of [-25,25]){box(side*63,9,z+dz,2,18,3,stone);box(side*63,18.7,z+dz,3,.6,4,bronze);}
   box(side*63,s.id==='038'?28:19,z,2.6,2.6,53,lightStone);if(s.id==='038')for(const dz of [-25,25])box(side*63,22.5,z+dz,2,10,3,stone);
   sign(s.name,s.id+' / '+s.family,side*61,s.id==='038'?20:10,z-21,-side*Math.PI/2,15);
   const deckY=s.id==='038'?12:0;box(side*61,deckY+1.1,z+10,1.4,2.2,2.5,bronze);box(side*61,deckY+2.25,z+10,1.8,.22,2.8,em);
   box(cx,-.5,z,78,1,66,dark);
   // Unique containment infrastructure; none depicts a specimen.
   if(s.family==='Geological'){
     for(let k=0;k<7;k++){let h=8+k*3;box(cx+side*(k-3)*9,h/2,z-17,8,h,12,k%2?accent:stone);box(cx+side*(k-3)*9,.3,z+12,8,.6,21,accent);}
     for(let k=0;k<5;k++)box(cx,4+k*2,z+25+k*1.5,72,2.5,3,stone);
   }else if(s.family==='Atmospheric'){
     for(let k=0;k<5;k++){const h=26+k*4;cyl(cx+side*(k-2)*13,h/2,z,1.2,h,accent);cyl(cx+side*(k-2)*13,h,z,6,.7,glass);}
     for(let i=0;i<3;i++){const ring=mesh(new T.TorusGeometry(25-i*4,.55,6,48),accent,cx,9+i*12,z);ring.rotation.x=Math.PI/2;}
   }else if(s.family==='Biosphere'){
     for(let a=0;a<6;a++)for(let b=0;b<5;b++){const xx=cx+(a-2.5)*11,zz=z+(b-2)*10;box(xx,.35,zz,10,.7,9,a%2?accent:base);if((a+b)%3===0){cyl(xx,2,zz,.35,4,bronze);instance(sphereGeo,mat(0x576f4e),xx,5.2,zz,2.7,2.7,2.7);}}
     for(let k=0;k<4;k++){const o=mesh(new T.TorusGeometry(17,.6,6,40,Math.PI),accent,cx,0,z-24+k*16);o.rotation.y=0;}
   }else if(s.family==='Hydrological'){
     box(cx,.08,z,74,.16,61,mat(0x37616d,.17,.4));for(let k=0;k<5;k++){box(cx+side*25,3+k*3,z-24+k*12,6,6+k*6,7,accent);box(cx-side*28,2,z-24+k*12,4,4,5,lightStone);}
     const tube=mesh(new T.TorusGeometry(20,.7,8,40,Math.PI),glass,cx,1,z);tube.rotation.y=Math.PI/2;
   }else if(s.id==='039'){
     for(let k=0;k<16;k++){const xx=cx+(k%4-1.5)*15,zz=z+(Math.floor(k/4)-1.5)*14,h=3+(k*7%17);box(xx,h/2,zz,8,h,8,k%3?stone:accent);box(xx,h+.4,zz,9,.8,9,bronze);}
   }else if(s.family==='Special'){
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
   if(s.id==='001'||s.id==='003'){
    // Layered geology: visibly inanimate cores and inactive sample rigs.
    for(let q=0;q<10;q++){const xx=cx+(q-4.5)*6.8;let h=4+(q*17%8);for(let layer=0;layer<4;layer++)box(xx,layer*h/4+h/8,z+12,6.35,h/4,17,layer%2?oxide:stone);box(xx,h+.25,z+12,6.6,.5,17.5,accent);}
    for(let q=0;q<5;q++){const xx=cx+(q-2)*13;box(xx,15,z-24,2.2,30,2.2,steel);box(xx,28,z-14,2.4,2.4,22,bronze);}
   }else if(s.id==='009'||s.id==='012'){
    for(let q=0;q<7;q++){const zz=z-27+q*9;const h=13+(q*11%19);cyl(side*134,h/2,zz,2.2,h,steel);cyl(side*134,h,zz,2.9,.8,ceramic);for(let t=1;t<h;t+=5)cyl(side*134,t,zz,2.35,.24,bronze);}
    box(cx,37,z,4,2,60,slate);for(let k=0;k<7;k++)box(cx,33,z-27+k*9,.25,8,.25,signal);
   }else if(s.id==='015'||s.id==='019'){
    for(let q=0;q<8;q++){const zz=z-26+q*7.5;box(cx,.32,zz,63,.64,1.1,black);box(cx,.68,zz,63,.1,.22,bronze);}
    for(let q=0;q<5;q++){const zz=z-23+q*11.5;box(side*135,5,zz,5,10,6,steel);cyl(side*133,11,zz,2,2,ceramic);box(side*128,7.5,zz,12,1.6,1.6,oxide);}
    for(let q=0;q<12;q++){const xx=cx+(q%6-2.5)*10,zz=z+(Math.floor(q/6)*2-1)*17;box(xx,.5,zz,8,1,4,mat(0x515647));for(let r=0;r<3;r++)instance(sphereGeo,mat(0x465d43),xx-2.5+r*2.5,1.8,zz,.75,1.3,.8);}
   }else if(s.id==='022'||s.id==='026'){
    for(let q=0;q<9;q++){const zz=z-28+q*7;box(cx,0.24,zz,71,.45,.45,steel);box(side*139,2.5,zz,4,5,.6,ceramic);}
    for(let q=0;q<6;q++){const zz=z-25+q*10;const hh=s.id==='022'?5+q*3:11+(q*5%12);box(side*129,hh/2,zz,7,hh,6,q%2?glass:accent);box(side*129,hh+.4,zz,8,.8,7,ceramic);}
   }else if(s.id==='039'){
    for(let q=0;q<8;q++){const xx=cx+(q-3.5)*8;box(xx,.25,z,6,.5,63,black);box(xx,.55,z,5,.08,63,bronze);}
    for(let q=0;q<5;q++){const zz=z-25+q*12;box(side*135,14,zz,2,28,2,steel);box(side*123,28,zz,26,1.5,2,slate);}
   }else if(s.family==='Special'){
    for(let q=0;q<6;q++){const zz=z-25+q*10;cyl(side*133,7,zz,2.2,14,steel);cyl(side*133,14.6,zz,3.2,1.2,ceramic);box(side*123,14,zz,19,.6,.6,bronze);}
    box(cx,26,z,58,1.5,2,slate);for(let q=0;q<8;q++)box(cx+(q-3.5)*7,24,z,.4,4,.4,signal);
   }
   // Individual apparatus silhouettes: engineering objects, not surrogate creatures.
   if(s.id==='001'){
     for(let q=0;q<5;q++){const xx=cx+(q-2)*12;const h=12+Math.abs(q-2)*4;box(xx,h/2,z-12,10,h,14,stone);box(xx,h+.3,z-12,10.5,.6,14.5,oxide);for(let k=0;k<4;k++)box(xx,2+k*2.2,z-4.9,9,.25,.26,bronze);}
     for(let q=0;q<5;q++)box(cx+(q-2)*12,.6,z+20,8,1.2,13,oxide);
   }else if(s.id==='003'){
     for(let q=0;q<6;q++){let xx=cx+(q-2.5)*10,h=7+q*2;box(xx,h/2,z-6,8,h,24,slate);box(xx,h+.4,z-6,9,.8,24,bronze);box(xx,h+4,z-6,.8,8,.8,steel);}
   }else if(s.id==='009'){
     for(let q=0;q<3;q++){const zz=z-17+q*17;cyl(cx-10,11,zz,4.5,22,slate);cyl(cx-10,22,zz,5.3,.6,ceramic);cyl(cx-10,21.5,zz,4.8,.6,dark);}
   }else if(s.id==='012'){
     for(let q=0;q<3;q++){const ring=mesh(new T.TorusGeometry(15+q*2,.42,6,48),steel,cx,10+q*10,z);ring.rotation.x=Math.PI/2;ring.rotation.z=.1*q;}
     for(const zz of [-18,18])box(cx,18,z+zz,.9,36,.9,ceramic);
   }else if(s.id==='015'){
     for(let q=0;q<8;q++){const xx=cx+(q%4-1.5)*11,zz=z+(Math.floor(q/4)*2-1)*11;const h=6+(q*13%7);cyl(xx,h/2,zz,.4,h,oxide);instance(sphereGeo,mat(0x556c50),xx,h,zz,3.3,h*.34,3.1);}
   }else if(s.id==='019'){
     for(let q=0;q<4;q++){const zz=z-23+q*15;box(cx,3.2,zz,52,2,5,steel);for(let k=0;k<12;k++)cyl(cx-25+k*4.5,4.4,zz,1.2,.45,oxide);box(cx+26,5,zz,4,10,7,slate);}
   }else if(s.id==='022'){
     const chamber=mesh(new T.CylinderGeometry(7.5,7.5,19,20,1,true),glass,cx,9.5,z);chamber.material.side=T.DoubleSide;
     for(let q=0;q<5;q++)cyl(cx,q*4.5+.3,z,8,.55,steel);
     for(let k=0;k<8;k++){const a=k*Math.PI/4;box(cx+Math.cos(a)*7.7,9.5,z+Math.sin(a)*7.7,.5,19,.5,bronze);}
   }else if(s.id==='026'){
     for(let q=0;q<8;q++){const zz=z-25+q*7;const h=7+q*2;box(cx-6,h/2,zz,13,h,5.8,ceramic);box(cx+8,h/2,zz,12,h,5.8,glass);}
     box(cx,22,z,34,1,60,slate);
   }else if(s.id==='039'){
     for(let q=0;q<3;q++){const zz=z-22+q*22;box(cx+17,20,zz,1.6,40,1.6,steel);box(cx+3,40,zz,30,1.6,1.6,bronze);box(cx-9,32,zz,.28,16,.28,steel);box(cx-9,23,zz,2.4,2,2.4,oxide);}
   }else if(s.id==='032'){
     for(let q=0;q<3;q++){const zz=z-18+q*18;const dish=mesh(new T.SphereGeometry(7,20,10,0,Math.PI*2,0,Math.PI/3),ceramic,cx,18,zz);dish.rotation.z=Math.PI/2;dish.material.side=T.DoubleSide;box(cx,7,zz,1.5,14,1.5,steel);}
   }else if(s.id==='045'){
     for(let q=0;q<9;q++){const zz=z-24+q*6;box(cx,10,zz,4,20,4.5,slate);box(cx-side*2.2,14,zz,.3,6,3.6,pale);for(let k=0;k<5;k++)box(cx-side*2.4,12+k*.8,zz,.12,.16,2.6,dark);}
   }
   for(const dz of [-33,33]){box(cx,4,z+dz,82,8,2,stone);box(cx,8.3,z+dz,82,.6,3,bronze)}
   box(side*147,5,z,2,10,68,dark);if(s.id!=='038'){box(side*60.25,.75,z,.2,.17,26,bronze);box(side*60.25,1.45,z,.22,.2,26,pale);for(let k=-12;k<=12;k+=3)box(side*60.25,.7,z+k,.2,1.4,.2,bronze);}
 }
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
 sign('NETWORK TEST CITY','ISOLATED ANALOGUE / NO SPECIMEN',-63,19,cz+23,Math.PI/2,16);
 // Physical transmission infrastructure makes the miniature city legible in context.
 for(let q=0;q<7;q++){const zz=cz-27+q*9;
  box(-140,13,zz,3,26,2,steel);box(-140,26,zz,6,1.2,3.4,bronze);
  for(let k=0;k<3;k++)cyl(-140,26.5+k*.55,zz,.75,.23,ceramic);
 }
 box(-140,27.8,cz,3.8,.8,65,slate);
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
 function animate(t){if(!lastAnim)lastAnim=t;const dt=Math.max(0,Math.min(.05,(t-lastAnim)/1000));lastAnim=t;if(!quietMotion){motionTime+=dt;shuttle.position.z=-206+440*(.5-.5*Math.cos(motionTime*.028));}}
 // Central avenue lanterns and render-efficient shared geometry.
 for(const {geo,m,items} of staticInstances.values()){const im=new T.InstancedMesh(geo,m,items.length);for(let i=0;i<items.length;i++)im.setMatrixAt(i,items[i]);im.instanceMatrix.needsUpdate=true;im.computeBoundingSphere();im.castShadow=true;im.receiveShadow=true;scene.add(im);}
 city.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&o.material!==lineOn&&o.material!==lineOff){o.castShadow=true;o.receiveShadow=true;}});renderer.shadowMap.needsUpdate=true;
 let currentQuality='balanced';function resize(){const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight;renderer.setPixelRatio(Math.min(devicePixelRatio,currentQuality==='low'?1:currentQuality==='high'?1.75:1.25));renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
 function lighting(mode,calm){const night=mode==='night';quietMotion=calm;scene.background.setHex(night?0x263547:0xa5afb2);scene.fog.color.copy(scene.background);
 skyUniforms.horizon.value.copy(scene.background);skyUniforms.zenith.value.setHex(night?0x101928:0x253448);skyUniforms.sunlight.value.setHex(night?0x34445c:0xf1c99a);
 hemi.intensity=night?1.55:2.12;sun.intensity=night?.65:3.3;renderer.toneMappingExposure=calm?.9:1.05;onMat.emissiveIntensity=calm?.45:night?1.55:.84;renderer.shadowMap.needsUpdate=true;}
 function network(s,visible){for(let i=0;i<12;i++)bulbs[i].material=visible[i]?onMat:offMat;for(const {a,b,line} of lineMeshes){line.visible=s.links.some(([c,d])=>a===c&&b===d||a===d&&b===c);line.material=visible.some(Boolean)?lineOn:lineOff;}}
 function quality(v){currentQuality=v;renderer.shadowMap.enabled=v!=='low';renderer.shadowMap.needsUpdate=true;resize()}
 resize();return {renderer,camera,scene,resize,quality,lighting,network,canOccupy:makeCollisionQuery(collisionBoxes),render(t=performance.now()){animate(t);renderer.render(scene,camera)},capture(){renderer.render(scene,camera);return canvas.toDataURL('image/png')},dispose(){const geos=new Set(),ms=new Set(),textures=new Set();scene.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)geos.add(o.geometry);if(o.material)ms.add(o.material);});for(const m of ms){if(m.map)textures.add(m.map);m.dispose();}for(const t of textures)t.dispose();for(const g of geos)g.dispose();sun.shadow.map?.dispose();renderer.dispose();}};
}
