import * as T from './vendor/three.module.js';
import {SITES,COORDS,NAMES,LINKS_A,LINKS_B} from './simulation.js';
export function createWorld(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(67,1,.15,1400);
 camera.rotation.order='YXZ';scene.background=new T.Color(0x899f9d);scene.fog=new T.FogExp2(0x899f9d,.0019);
 const hemi=new T.HemisphereLight(0xd7e6e0,0x594e40,2.05);scene.add(hemi);
 const sun=new T.DirectionalLight(0xffe4b9,3.0);sun.position.set(-150,170,90);scene.add(sun);
 const mats=new Map();function mat(color,rough=.85,metal=.1,em=0,intensity=0){const key=[color,rough,metal,em,intensity].join(':');if(!mats.has(key))mats.set(key,new T.MeshStandardMaterial({color,roughness:rough,metalness:metal,emissive:em,emissiveIntensity:intensity}));return mats.get(key)}
 const stone=mat(0x4c5e5b),lightStone=mat(0x8b9990),dark=mat(0x263632),bronze=mat(0x88775a,.5,.5),road=mat(0x394847),base=mat(0x53625b),pale=mat(0xdbc89c,.65,.25),black=mat(0x131f21),glass=mat(0x4a7779,.25,.45),gold=mat(0xc9b17c,.5,.25,0x6c4f24,.23);
 const boxGeo=new T.BoxGeometry(1,1,1),cylGeo=new T.CylinderGeometry(1,1,1,16),sphereGeo=new T.SphereGeometry(1,14,10),coneGeo=new T.ConeGeometry(1,1,5);
 const staticInstances=new Map(),dummy=new T.Object3D();
 function instance(geo,m,x,y,z,sx,sy,sz,rot=0){const key=geo.uuid+m.uuid;if(!staticInstances.has(key))staticInstances.set(key,{geo,m,items:[]});dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(0,rot,0);dummy.updateMatrix();staticInstances.get(key).items.push(dummy.matrix.clone());}
 const box=(x,y,z,sx,sy,sz,m=stone,r=0)=>instance(boxGeo,m,x,y,z,sx,sy,sz,r);
 const cyl=(x,y,z,r,h,m=stone)=>instance(cylGeo,m,x,y,z,r,h,r);
 function mesh(geo,m,x,y,z,parent=scene){const o=new T.Mesh(geo,m);o.position.set(x,y,z);parent.add(o);return o;}
 function sign(text,sub,x,y,z,angle,width=23){const c=document.createElement('canvas');c.width=1024;c.height=256;const ctx=c.getContext('2d');ctx.fillStyle='#172522';ctx.fillRect(0,0,1024,256);ctx.strokeStyle='#c8b179';ctx.lineWidth=4;ctx.strokeRect(12,12,1000,232);ctx.fillStyle='#d2bb87';ctx.font='bold 24px sans-serif';ctx.fillText(sub.toUpperCase(),42,62);ctx.fillStyle='#f2ecdc';ctx.font='bold 55px Georgia';let size=55;while(ctx.measureText(text).width>925){ctx.font='bold '+(--size)+'px Georgia'}ctx.fillText(text,42,142);ctx.fillStyle='#acbbb1';ctx.font='22px sans-serif';ctx.fillText('DRAXIS  /  PUBLIC SURVEY',42,205);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const o=mesh(new T.PlaneGeometry(width,width/4),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}),x,y,z);o.rotation.y=angle;return o;}
 box(0,-1,0,420,1.8,670,base);box(0,-.22,0,38,.45,554,road);
 for(let z=-258;z<=268;z+=12){box(0,.015,z,.25,.035,5,pale);for(const side of [-1,1]){box(side*16,.035,z,.35,.07,8,gold);if(!SITES.some(s=>s.side===side&&Math.abs(s.z-z)<17)){cyl(side*18.6,3.2,z,0.28,6.4,bronze);box(side*18.6,6.5,z,1.9,.24,1.9,gold);}}}
 for(const side of [-1,1])for(let z=-257;z<274;z+=4){if(SITES.some(s=>s.side===side&&Math.abs(s.z-z)<16))continue;box(side*19,1,z,1,2,4,dark);box(side*19,2.1,z,1.5,.25,4,bronze);}
 // Arrival portico, scale cues, monumental spine.
 for(const x of [-15,15])for(const z of [236,256,273]){box(x,18,z,4,36,4,lightStone);box(x,1.5,z,7,3,7,dark);box(x,33,z,5,2,5,bronze);}
 box(0,34,256,34,5,5,stone);box(0,37,256,38,.9,8,bronze);
 sign('DRAXIS','ARRIVAL / PUBLIC RESEARCH',0,27,259,0,28);
 for(let j=0;j<5;j++){const z=215-j*103;box(0,24,z,42,2.5,3,lightStone);for(const side of [-1,1]){box(side*20,12,z,3,24,3,lightStone);box(side*20,23,z,5,1,5,bronze);}}
 // Outer mountain ridges, generated as architecture-neutral landscape.
 for(let i=0;i<50;i++){const a=i/50*Math.PI*2,r=330+Math.sin(i*7)*35;instance(coneGeo,mat(i%2?0x6c8177:0x788a80),Math.cos(a)*r,18,Math.sin(a)*r,50+(i%4)*13,55+(i%5)*16,50+(i%4)*10,a);}
 for(const s of SITES){const side=s.side,z=s.z,cx=side*106,accent=mat(s.color,.6,.22),em=mat(s.color,.5,.2,s.color,.38);
   if(s.id==='038'){
     const ramp=mesh(boxGeo,road,-33,5.73,z);ramp.scale.set(Math.hypot(28,12),.55,26);ramp.rotation.z=-Math.atan2(12,28);
     box(-53.5,11.75,z,13,.5,26,lightStone);
     for(const dz of [-13,13]){
       const rail=mesh(boxGeo,bronze,-33,7.05,z+dz);rail.scale.set(Math.hypot(28,12),.28,.28);rail.rotation.z=-Math.atan2(12,28);
       box(-53.5,13.1,z+dz,13,.26,.26,bronze);
       for(let q=0;q<7;q++){let x=-19-q*6,h=Math.min(12,Math.max(0,(-x-19)/28*12));box(x,h/2,z+dz,1.2,Math.max(.2,h),1.2,stone);box(x,h+.7,z+dz,.25,1.4,.25,bronze);}
     }
     for(const x of [-24,-34,-44,-54])for(const dz of [-9,9])box(x,Math.min(12,(-x-19)/28*12)/2,z+dz,2,Math.min(12,(-x-19)/28*12),2,stone);
     box(-60.3,13.3,z,.22,.2,26,pale);box(-60.3,12.55,z,.12,.13,26,bronze);for(let k=-12;k<=12;k+=3)box(-60.3,12.65,z+k,.18,1.3,.18,bronze);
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
       const a=mesh(windowGeo,onMat,x+side*(width/2+.03),y,z+k*2.2,city);a.scale.set(.12,.9,1.6);win.push(a);
       const b=mesh(windowGeo,onMat,x+k*2.2,y,z+side*(depth/2+.03),city);b.scale.set(1.6,.9,.12);win.push(b);
     }
     const band=mesh(boxGeo,pillarMat,x,y-1,z,city);band.scale.set(width+.12,.16,depth+.12);
   }
   for(const a of [-1,1])for(const b of [-1,1]){const rib=mesh(boxGeo,pillarMat,x+a*(width/2),height/2,z+b*(depth/2),city);rib.scale.set(.45,height,.45);}
   bulbs.push(win);const plinth=mesh(boxGeo,lightStone,x,.25,z,city);plinth.scale.set(width+2.4,.5,depth+2.4);
 }
 // Isolated transmission lines are rendered above the model, not painted onto it.
 for(const [a,b] of allLinks){
   const u=COORDS[a],v=COORDS[b],ay=heights[a]+3.3,by=heights[b]+3.3;
   const path=new T.CatmullRomCurve3([new T.Vector3(u.x,ay,u.z),new T.Vector3((u.x+v.x)/2,(ay+by)/2+3,(u.z+v.z)/2),new T.Vector3(v.x,by,v.z)]);
   const line=mesh(new T.TubeGeometry(path,12,.075,5,false),lineOff,0,0,0,city);lineMeshes.push({a,b,line});
 }
 const pylon=mesh(new T.CylinderGeometry(.75,2.5,33,8),bronze,0,16.5,0,city);const collar=mesh(new T.TorusGeometry(5,.75,8,24),gold,0,27,0,city);collar.rotation.x=Math.PI/2;
 sign('NETWORK TEST CITY','ISOLATED ANALOGUE / NO SPECIMEN',-63,19,cz+23,Math.PI/2,16);
 // Central avenue lanterns and render-efficient shared geometry.
 for(const {geo,m,items} of staticInstances.values()){const im=new T.InstancedMesh(geo,m,items.length);for(let i=0;i<items.length;i++)im.setMatrixAt(i,items[i]);im.instanceMatrix.needsUpdate=true;im.computeBoundingSphere();scene.add(im);}
 let currentQuality='balanced';function resize(){const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight;renderer.setPixelRatio(Math.min(devicePixelRatio,currentQuality==='low'?1:currentQuality==='high'?1.75:1.25));renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
 function lighting(mode,calm){const night=mode==='night';scene.background.setHex(night?0x13252c:0x899f9d);scene.fog.color.copy(scene.background);hemi.intensity=night?.95:2.05;sun.intensity=night?.32:3;renderer.toneMappingExposure=calm?.87:night?1.05:1.12;onMat.emissiveIntensity=calm?.52:night?1.4:.7;}
 function network(s,visible){for(let i=0;i<12;i++)for(const bulb of bulbs[i])bulb.material=visible[i]?onMat:offMat;for(const {a,b,line} of lineMeshes){line.visible=s.links.some(([c,d])=>a===c&&b===d||a===d&&b===c);line.material=visible.some(Boolean)?lineOn:lineOff;}}
 function quality(v){currentQuality=v;resize()}
 resize();return {renderer,camera,scene,resize,quality,lighting,network,render(){renderer.render(scene,camera)},capture(){renderer.render(scene,camera);return canvas.toDataURL('image/png')},dispose(){scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(o.material.map)o.material.map.dispose();o.material.dispose();}});renderer.dispose();}};
}
