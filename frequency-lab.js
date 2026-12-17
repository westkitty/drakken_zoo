import {FREQ,RECEIVERS,BURSTS,BAND_NAMES,initialFrequency,sanitizeFrequency,frequencyRest,simulateFrequency} from './frequency.js';
const $=id=>document.getElementById(id);
export function createFrequencyLab({get,save,getWorld,openPanel,canWitness,faceGallery,calm,notify,record}){
 let running=null,recorded=false;
 const rows=[];
 RECEIVERS.forEach((r,i)=>{const o=document.createElement('option');o.value=i;o.textContent=r.name;$('signalReceiver').append(o);});
 for(const [id,label] of [['signalSent','Source'],['signalRaw','Raw'],['signalRecovered','Recovered'],['signalDelivered','Delivered']]){
  const row=$(id),cells=[];const b=document.createElement('b');b.textContent=label;row.append(b);for(let i=0;i<FREQ.count;i++){const cell=document.createElement('span');cell.className='frequency-symbol';cell.textContent='·';row.append(cell);cells.push(cell);}rows.push(cells);
 }
 const fmt=v=>v===1?'1':v===-1?'0':'·';
 function syncGeometry(){getWorld()?.setFrequency(frequencyRest(get()));}
 function render(){
 const s=get(),f=running?running.frames[running.index]:frequencyRest(s),m=f.measurement,active=f.received>0,latest=active?m.samples[f.received-1]:null,seen=m.samples.slice(0,f.received);
 const raw=seen.filter(x=>x.raw===x.symbol).length,recovered=seen.filter(x=>x.recovered===x.symbol).length,delivered=seen.filter(x=>x.delivered===x.symbol).length;
 $('signalReceiver').value=s.receiver;$('signalBand').value=s.band;$('signalBurst').value=s.burst;$('signalDust').value=s.dust;$('signalRecover').checked=s.recover;
 $('signalRawScore').textContent=raw+' / '+f.received;$('signalRecoveredScore').textContent=recovered+' / '+f.received;$('signalDeliveredScore').textContent=delivered+' / '+f.received;$('signalReceived').textContent=f.received+' / '+FREQ.count;$('signalTrials').textContent=s.trials;$('signalPath').textContent=m.distance.toFixed(1)+' m';
 $('signalWitnessScore').textContent=delivered+' / '+f.received+' received symbols correct';$('signalWitnessDetails').textContent=RECEIVERS[m.receiver].name+' · '+BAND_NAMES[m.band]+' band · dust '+m.dust;
 $('signalProgress').hidden=!running;$('signalProgress').value=running?(running.index+1)/FREQ.steps:0;
 const status=running?f.phase:s.last?'Burst complete. Receiver readings and previous burst persist.':'Choose a receiver, normalized band and pulse sequence.';
 $('signalStatus').textContent=status;$('signalWitnessStatus').textContent=status;
 $('signalComparison').textContent=s.last?'Previous → current delivered: '+(s.previous?s.previous.deliveredCorrect+' / 12':'—')+' → '+s.last.deliveredCorrect+' / 12. Reference recovery '+(s.last.recover?'enabled':'disabled')+'.':'No completed burst.';
 $('signalIQ').textContent=latest?'Latest sample I '+latest.i.toFixed(3)+' · Q '+latest.q.toFixed(3)+' · reference '+latest.reference.toFixed(3)+' · normalized strength '+latest.strength.toFixed(3):'No received I/Q sample.';
 for(let i=0;i<FREQ.count;i++){const symbol=BURSTS[(running||s.last)?m.burst:s.burst][i],r=m.samples[i];for(let k=0;k<rows.length;k++){const cell=rows[k][i],v=k===0?symbol:i<f.received?[r.raw,r.recovered,r.delivered][k-1]:null;cell.textContent=fmt(v);cell.dataset.correct=k===0?'source':v===null?'pending':String(v===r.symbol);}}
 for(const id of ['signalReceiver','signalBand','signalBurst','signalDust','signalRecover','signalRun','signalReset'])$(id).disabled=!!running;
 for(const id of ['signalWitnessRun','signalRepeat'])$(id).disabled=!!running||!canWitness();$('signalConsole').disabled=!canWitness();$('signalStop').disabled=!running;$('signalWitnessStop').disabled=!running;
 $('signalRecord').disabled=!!running||!s.last||recorded;$('signalWitnessRecord').disabled=$('signalRecord').disabled;
 }
 function show(){$('signalWitness').hidden=true;render();openPanel('signalPanel');}
 function finish(next){save(next);running=null;recorded=false;syncGeometry();render();notify('Signal burst completed.');}
 function run(witness){if(running||witness&&!canWitness())return;const a=simulateFrequency(get());if(witness){if($('signalPanel').open)$('signalPanel').close();faceGallery();$('signalWitness').hidden=false;}if(!witness||calm()){finish(a.next);return;}running={...a,index:0,elapsed:0};getWorld()?.setFrequency(a.frames[0]);render();}
 function update(dt){if(!$('signalWitness').hidden&&!canWitness())$('signalWitness').hidden=true;if(!running)return;if(calm()){finish(running.next);return;}running.elapsed+=dt;const i=Math.floor(running.elapsed/FREQ.interval);if(i>=FREQ.steps){finish(running.next);return;}if(i!==running.index){running.index=i;getWorld()?.setFrequency(running.frames[i]);render();}}
 function stop(){if(running){running=null;syncGeometry();render();notify('Burst cancelled. Last completed reception preserved.');}}
 function edit(k,v){if(!running){save(sanitizeFrequency({...get(),[k]:v}));render();}}
 function recordResult(){const s=get(),l=s.last;if(running||!l||recorded)return;record('Lyriboris signal analogue','Burst '+s.trials+'; '+RECEIVERS[l.receiver].name+', '+BAND_NAMES[l.band]+' band, dust '+l.dust+', reference '+(l.recover?'enabled':'disabled')+'; raw '+l.rawCorrect+'/12, reference '+l.recoveredCorrect+'/12, delivered '+l.deliveredCorrect+'/12. Fictional normalized apparatus, not actual RF or specimen transmission.');recorded=true;render();}
 for(const [id,k] of [['signalReceiver','receiver'],['signalBand','band'],['signalBurst','burst'],['signalDust','dust']])$(id).onchange=e=>edit(k,Number(e.target.value));$('signalRecover').onchange=e=>edit('recover',e.target.checked);
 $('signalWitnessRun').onclick=()=>run(true);$('signalRepeat').onclick=()=>run(true);$('signalRun').onclick=()=>run(false);$('signalStop').onclick=stop;$('signalWitnessStop').onclick=stop;
 $('signalReset').onclick=()=>{if(!running){save(initialFrequency());recorded=false;syncGeometry();render();}};$('signalRecord').onclick=recordResult;$('signalWitnessRecord').onclick=recordResult;$('signalConsole').onclick=()=>{if(canWitness())show();};$('dismissSignalWitness').onclick=()=>{$('signalWitness').hidden=true;};render();return {show,update,syncGeometry,hideWitness:()=>{$('signalWitness').hidden=true;}};
}
