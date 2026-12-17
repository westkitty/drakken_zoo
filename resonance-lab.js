import {RES,LINKS,MODES,initialResonance,sanitizeResonance,reconstructResonance,simulateResonance,summarizeResonance,restFrame} from './resonance.js';
const $=id=>document.getElementById(id);
const fmt=v=>v.toFixed(2);
const svgNS='http://www.w3.org/2000/svg';
export function createResonanceLab({get,save,getWorld,openPanel,canWitness,faceGallery,calm,notify,record}){
 let running=null,recorded=false;
 const rows=[],joints=[];
 for(let i=0;i<RES.count;i++){
  const opt=document.createElement('option');opt.value=i;opt.textContent='Plate '+(i+1);$('resSource').append(opt);
  const row=document.createElement('div');row.className='res-row';
  const label=document.createElement('span');label.textContent='Plate '+(i+1);
  const plot=document.createElementNS(svgNS,'svg');plot.setAttribute('viewBox','0 0 120 32');plot.setAttribute('aria-hidden','true');
  const axis=document.createElementNS(svgNS,'line');axis.setAttribute('x1',0);axis.setAttribute('x2',120);axis.setAttribute('y1',16);axis.setAttribute('y2',16);axis.setAttribute('stroke','#52616f');
  const line=document.createElementNS(svgNS,'polyline');line.setAttribute('fill','none');line.setAttribute('stroke','#a5c8c4');line.setAttribute('stroke-width','1.5');plot.append(axis,line);
  const stat=document.createElement('span');stat.className='res-peak';
  row.append(label,plot,stat);$('resTraces').append(row);rows.push({line,stat});
 }
 for(const [a,b] of LINKS){const el=document.createElement('span');el.className='res-joint';$('resJoints').append(el);joints.push({el,a,b});}
 function syncGeometry(){getWorld()?.setResonance(restFrame(get()));}
 function render(){
   const s=get(),f=running?running.frames[running.index]:restFrame(s),q=summarizeResonance({...s,wear:f.wear.map(w=>w<1?Math.min(.9999,w):1)}),last=s.last;
   const trace=running?running.frames.slice(0,running.index+1).filter((_,i)=>i%5===0).map(x=>x.displacement):s.trace;
   $('resSource').value=s.source;$('resMode').value=s.mode;$('resDrive').value=s.drive;$('resDamped').checked=s.damped;
   $('resBroken').textContent=q.broken+' / '+LINKS.length;$('resConnected').textContent=q.connected+' / '+RES.count;$('resPeak').textContent=fmt(Math.max(...f.peaks));$('resTrials').textContent=s.runs;
   $('resWitnessBroken').textContent=q.broken+' / '+LINKS.length+' joints separated';$('resWitnessConnected').textContent=q.connected+' / '+RES.count+' plates connected to driver';
   $('resProgress').value=running?running.index/(running.frames.length-1):0;
   $('resProgress').hidden=!running;
   const note=running?(running.index<106?'Excitation in progress.':'Input ended; observing settling.'):(q.broken?'Motion has stopped. Separated joints and residual offsets remain.':last?'The apparatus is at rest. Compare the completed trace and previous peak.':'Select a driver and a fictional mode to begin.');
   $('resStatus').textContent=note;$('resWitnessStatus').textContent=note;
   $('resComparison').textContent=last?'Last completed trial: plate '+(last.source+1)+' / mode '+MODES[last.mode]+' / input '+last.drive+' / damping '+(last.damped?'active':'off')+'. '+last.broken+' separated joints, '+last.connected+' connected plates. Current structure may have been reconstructed.':'No completed trial.';
   for(let i=0;i<rows.length;i++){
    rows[i].line.setAttribute('points',trace.map((p,k)=>(k/Math.max(1,31)*120).toFixed(1)+','+(16-p[i]*3.1).toFixed(1)).join(' '));
    rows[i].stat.textContent=fmt(f.peaks[i])+' / '+fmt(s.runs?(running?s.peaks[i]:s.previous[i]):0);
   }
   for(let k=0;k<joints.length;k++){const {el,a,b}=joints[k],broken=f.wear[k]>=1;el.dataset.broken=String(broken);el.textContent=(a+1)+'–'+(b+1)+' '+(broken?'OPEN':'LINKED');}
   for(const id of ['resSource','resMode','resDrive','resDamped','resRun','resReconstruct','resReset'])$(id).disabled=!!running;
   $('resWitnessRun').disabled=!!running||!canWitness();$('resWitnessRepeat').disabled=!!running||!canWitness();
   $('resStop').disabled=!running;$('resWitnessStop').disabled=!running;
   $('resRecord').disabled=!!running||!last||recorded;$('resWitnessRecord').disabled=$('resRecord').disabled;
   $('resWitnessConsole').disabled=!canWitness();
 }
 function show(){$('resWitness').hidden=true;render();openPanel('resPanel');}
 function finish(result){save(result);running=null;recorded=false;syncGeometry();render();notify('Resonance trial recorded in the instrument.');}
 function run(witness){
   if(running||witness&&!canWitness())return;
   const trial=simulateResonance(get());
   if(witness){if($('resPanel').open)$('resPanel').close();faceGallery();$('resWitness').hidden=false;}
   if(!witness||calm()){finish(trial.next);return;}
   running={...trial,index:0,elapsed:0};getWorld()?.setResonance(trial.frames[0]);render();
 }
 function update(dt){
   if(!$('resWitness').hidden&&!canWitness())$('resWitness').hidden=true;
   if(!running)return;
   if(calm()){finish(running.next);return;}
   running.elapsed+=dt;const index=Math.min(running.frames.length-1,Math.floor(running.elapsed/(RES.dt*RES.stride)));
   if(index===running.index)return;
   running.index=index;getWorld()?.setResonance(running.frames[index]);
   if(index===running.frames.length-1){finish(running.next);return;}
   if(index%3===0)render();
 }
 function stop(){if(running){running=null;syncGeometry();render();notify('Trial cancelled. Last completed measurement and structure preserved.');}}
 function edit(key,value){if(!running){save(sanitizeResonance({...get(),[key]:value}));render();}}
 function recordResult(){
   const s=get(),last=s.last;if(running||recorded||!last)return;
   record('Fault-Tongue coupled-plate analogue','Trial '+s.runs+'; driver '+(last.source+1)+', mode '+MODES[last.mode]+', input '+last.drive+', damping '+(last.damped?'active':'off')+'; peak '+fmt(Math.max(...s.peaks))+' model units; '+last.broken+' separated joints, '+last.connected+' connected plates. Fictional apparatus, not the Tholus Fort incident or a structural forecast.');recorded=true;render();
 }
 $('resSource').onchange=e=>edit('source',Number(e.target.value));$('resMode').onchange=e=>edit('mode',Number(e.target.value));$('resDrive').onchange=e=>edit('drive',Number(e.target.value));$('resDamped').onchange=e=>edit('damped',e.target.checked);
 $('resRun').onclick=()=>run(false);$('resWitnessRun').onclick=()=>run(true);$('resWitnessRepeat').onclick=()=>run(true);
 $('resStop').onclick=stop;$('resWitnessStop').onclick=stop;
 $('resReconstruct').onclick=()=>{if(!running){save(reconstructResonance(get()));syncGeometry();render();}};
 $('resReset').onclick=()=>{if(!running){save(initialResonance());recorded=false;syncGeometry();render();}};
 $('resRecord').onclick=recordResult;$('resWitnessRecord').onclick=recordResult;
 $('resWitnessConsole').onclick=()=>{if(canWitness())show();};$('dismissResWitness').onclick=()=>{$('resWitness').hidden=true;};
 render();return {show,update,syncGeometry,hideWitness:()=>{$('resWitness').hidden=true;}};
}
