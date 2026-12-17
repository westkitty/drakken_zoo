import {URBAN,LOTS,PASSAGES,ENTRANCES,initialUrban,sanitizeUrban,urbanSummary,urbanRest,urbanMode,simulateUrban,reclaimUrban} from './urban.js';
const $=id=>document.getElementById(id);
export function createUrbanLab({get,save,getWorld,openPanel,canWitness,faceGallery,calm,notify,record}){
 let running=null,recorded=false;
 const cells=[];
 for(let i=0;i<URBAN.count;i++){const o=document.createElement('option');o.value=i;o.textContent=LOTS[i].name+(ENTRANCES.includes(i)?' · entrance':'');$('cityTarget').append(o);
 const el=document.createElement('button');el.className='urban-cell';el.type='button';const label=document.createElement('b'),info=document.createElement('strong'),delta=document.createElement('small');el.append(label,info,delta);label.textContent=LOTS[i].name;$('cityLots').append(el);el.onclick=()=>edit('target',i);cells.push({el,info,delta});}
 function syncGeometry(){getWorld()?.setUrban(urbanRest(get()));}
 function render(){const s=get(),f=running?running.frames[running.index]:urbanRest(s),q=urbanSummary(f),before=urbanSummary({...s,...(running?{levels:s.levels,husk:s.husk}:s.previous)});
 $('cityTarget').value=s.target;$('cityMode').value=s.mode;$('cityIntensity').value=s.intensity;$('cityCollect').checked=s.collect;
 $('cityTotal').textContent=q.total+' / '+URBAN.total;$('cityReserve').textContent=f.reserve;$('cityFloors').textContent=q.levels;$('cityConnected').textContent=q.connected+' / 16';$('cityAccess').textContent=q.accessible+' / '+q.levels;$('cityBlocked').textContent=q.blocked+' / 24';
 $('cityWaste').textContent='Passage deposits '+f.husk.reduce((x,y)=>x+y,0)+' · collected '+f.collected+' · completed trials '+s.runs;
 $('cityWitnessAccess').textContent=q.accessible+' / '+q.levels+' accessible levels';$('cityWitnessBlocked').textContent=q.blocked+' passages blocked · '+q.connected+'/16 lots reachable';
 $('cityProgress').hidden=!running;$('cityProgress').value=running?(running.index+1)/URBAN.steps:0;
 const status=running?f.phase+' · '+f.built+' levels added':s.last?(s.last.kind==='reclaim'?'Passage deposits collected. Skyline unchanged.':'Growth complete. Physical levels and passage deposits persist.'):'Select a lot and growth pattern.';
 $('cityStatus').textContent=status;$('cityWitnessStatus').textContent=status;
 $('cityComparison').textContent='Before → current: '+before.levels+' → '+q.levels+' levels; '+before.accessible+' → '+q.accessible+' accessible; '+before.blocked+' → '+q.blocked+' blocked passages.';
 $('cityPassages').textContent=PASSAGES.map(([a,b],i)=>f.husk[i]?String(a+1)+'–'+String(b+1)+': '+f.husk[i]+(f.husk[i]>=URBAN.barrier?' (blocked)':''):null).filter(Boolean).join(' · ')||'All passages clear.';
 for(let i=0;i<cells.length;i++){const {el,info,delta}=cells[i],d=f.levels[i]-(running?s.levels[i]:s.previous.levels[i]);el.dataset.reachable=String(q.reachable[i]);el.dataset.active=String(f.active===i);el.setAttribute('aria-pressed',String(s.target===i));el.disabled=!!running;info.textContent=f.levels[i]+' levels';delta.textContent=(q.reachable[i]?'Reachable':'Cut off')+' · '+(d>0?'+':'')+d;}
 for(const id of ['cityTarget','cityMode','cityIntensity','cityCollect','cityRun','cityReset'])$(id).disabled=!!running;
 $('cityReclaim').disabled=!!running||!s.husk.some(Boolean);
 for(const id of ['cityWitnessRun','cityRepeat'])$(id).disabled=!!running||!canWitness();
 $('cityConsole').disabled=!canWitness();$('cityStop').disabled=!running;$('cityWitnessStop').disabled=!running;$('cityRecord').disabled=!!running||!s.last||recorded;$('cityWitnessRecord').disabled=$('cityRecord').disabled;
 }
 function show(){$('cityWitness').hidden=true;render();openPanel('cityPanel');}
 function finish(next){save(next);running=null;recorded=false;syncGeometry();render();notify('Urban transformation trial complete.');}
 function run(witness){if(running||witness&&!canWitness())return;const a=simulateUrban(get());if(witness){if($('cityPanel').open)$('cityPanel').close();faceGallery();$('cityWitness').hidden=false;}if(!witness||calm()){finish(a.next);return;}running={...a,index:0,elapsed:0};getWorld()?.setUrban(a.frames[0]);render();}
 function update(dt){if(!$('cityWitness').hidden&&!canWitness())$('cityWitness').hidden=true;if(!running)return;if(calm()){finish(running.next);return;}running.elapsed+=dt;const i=Math.floor(running.elapsed/URBAN.interval);if(i>=URBAN.steps){finish(running.next);return;}if(i!==running.index){running.index=i;getWorld()?.setUrban(running.frames[i]);render();}}
 function stop(){if(running){running=null;syncGeometry();render();notify('Trial cancelled. Last completed skyline preserved.');}}
 function edit(k,v){if(!running){save(sanitizeUrban({...get(),[k]:v}));render();}}
 function recordResult(){const s=get();if(running||!s.last||recorded)return;const q=urbanSummary(s),l=s.last;record('Spiremolt urban analogue','Action '+l.kind+'; '+urbanMode(l.mode)+', '+l.built+' added levels, '+l.moved+' deposits collected; '+q.accessible+'/'+q.levels+' accessible levels, '+q.blocked+' blocked passages; conserved '+q.total+'. Fictional urban test apparatus, not actual specimen behavior.');recorded=true;render();}
 for(const [id,k] of [['cityTarget','target'],['cityMode','mode'],['cityIntensity','intensity']])$(id).onchange=e=>edit(k,Number(e.target.value));$('cityCollect').onchange=e=>edit('collect',e.target.checked);
 $('cityWitnessRun').onclick=()=>run(true);$('cityRepeat').onclick=()=>run(true);$('cityRun').onclick=()=>run(false);$('cityStop').onclick=stop;$('cityWitnessStop').onclick=stop;
 $('cityReclaim').onclick=()=>{if(!running){finish(reclaimUrban(get()));notify('Passage deposits transferred to collection. No material deleted.');}};
 $('cityReset').onclick=()=>{if(!running){save(initialUrban());recorded=false;syncGeometry();render();}};$('cityRecord').onclick=recordResult;$('cityWitnessRecord').onclick=recordResult;$('cityConsole').onclick=()=>{if(canWitness())show();};$('dismissCityWitness').onclick=()=>{$('cityWitness').hidden=true;};
 render();return {show,update,syncGeometry,hideWitness:()=>{$('cityWitness').hidden=true;}};
}
