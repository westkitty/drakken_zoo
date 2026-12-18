const parts = [
  {
    "name": "framing-arch",
    "position": [
      -89,
      12,
      144
    ],
    "yaw": 1.5707963267948966,
    "sha256": "e6b34bba106bab271358192a5457b75da011c4074203de3739dbfda41138e3b2",
    "bytes": 105432
  },
  {
    "name": "rail-bay",
    "position": [
      -72,
      12,
      140.9
    ],
    "yaw": 0,
    "sha256": "6a6a8dde5d3a6a92c85625788605657738050e49d6254f18e6b2ddc32459af4b",
    "bytes": 50912
  },
  {
    "name": "service-rib",
    "position": [
      -101,
      12,
      147.7
    ],
    "yaw": 0,
    "sha256": "ba5393915f6fd2c2dfc81a7ae413cd3c8dd3344fee0f16eb5745f8a00c8d052e",
    "bytes": 40384
  }
];

export function addForgeGallery(scene,canvas){
 const controller=new AbortController(), roots=[];
 const mark=s=>canvas.dataset.forgeGallery=s;
 const remove=()=>{for(const o of roots){o.removeFromParent();o.traverse(m=>{if(!m.isMesh)return;m.geometry.dispose();for(const v of [].concat(m.material))v.dispose();});}roots.length=0;};
 mark('loading');
 (async()=>{
  const {GLTFLoader}=await import('./vendor/forge-addons/loaders/GLTFLoader.js');
  const loader=new GLTFLoader();
  for(const part of parts){
   if(!globalThis.crypto?.subtle)throw Error('Source verification unavailable');
   const url=new URL('./art/forge-gallery/'+part.name+'.glb',import.meta.url);
   const r=await fetch(url,{signal:controller.signal});
   if(!r.ok)throw Error('Source missing');
   const data=await r.arrayBuffer();
   const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),x=>x.toString(16).padStart(2,'0')).join('');
   if(data.byteLength!==part.bytes||sha!==part.sha256)throw Error('Source verification failed');
   const {scene:root}=await loader.parseAsync(data,'');
   roots.push(root);
   if(controller.signal.aborted)throw Error('Scene closed');
   root.name='Forge architectural study: '+part.name;
   root.position.set(...part.position);root.rotation.y=part.yaw;
   root.traverse(m=>{if(m.isMesh){m.castShadow=false;m.receiveShadow=true;}});
  }
  scene.add(...roots);mark('ready:3');
 })().catch(()=>{remove();if(!controller.signal.aborted)mark('unavailable');});
 return ()=>{controller.abort();remove();};
}
