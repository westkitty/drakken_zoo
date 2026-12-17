import {GRAMMAR,INTENTS,ACTIONS,TARGETS,initialGrammar,sanitizeGrammar,grammarRest,simulateGrammar} from './grammar.js';
const $=id=>document.getElementById(id),phrase=t=>t?t.join(' · '):'—';
const reason=m=>({SILENT:'Silent chamber interrupted delivery. No command reached the actuator.',REJECTED:'Integrity guard rejected a changed intent. The target remains unchanged.',OBSERVED:'Statement delivered without an executable order. Target unchanged.',ACCEPTED:m.changedGate?'Command accepted; selected test gate changed.':'Command accepted; selected test gate unchanged.'})[m.outcome];
export function createGrammarLab({get,save,getWorld,openPanel,canWitness,faceGallery,calm,notify,record}){
 let running=null,recorded=false;
 const fields=[['grammarIntent','intent',INTENTS],['grammarAction','action',ACTIONS],['grammarTarget','target',TARGETS],['grammarMode','mode',['Faithful reading','Institutional compression']]];
 for(const [id,k,values] of fields){values.forEach((value,i)=>{const o=document.createElement('option');o.value=i;o.textContent=value;$(id).append(o);});$(id).onchange=e=>edit(k,Number(e.target.value));}
 function syncGeometry(){getWorld()?.setGrammar(grammarRest(get()));}
 function render(){
  const s=get(),f=running?running.frames[running.index]:grammarRest(s),m=f.measurement;
  for(const [id,k] of fields)$(id).value=s[k];$('grammarAudit').checked=s.audit;$('grammarSilent').checked=s.silent;
  $('grammarSource').textContent=f.stage>=1?phrase(m.source):'Awaiting statement';$('grammarInterpreted').textContent=f.stage>=2?phrase(m.rewritten):'—';
  $('grammarInterpreted').dataset.changed=String(f.stage>=2&&m.altered>0);
  $('grammarDelivered').textContent=f.stage>=3?(m.delivered?phrase(m.delivered):'NO DELIVERY'):'—';
  $('grammarOutcome').textContent=f.stage>=4?m.outcome:'PENDING';$('grammarAltered').textContent=f.stage>=2?m.altered+' / 3':'—';$('grammarTrials').textContent=s.trials;
  const gs=f.gates.map((v,i)=>TARGETS[i]+': '+(v?'OPEN':'CLOSED')).join(' · ');$('grammarGates').textContent=gs;
  $('grammarWitnessScore').textContent=f.stage>=4?m.outcome:'Stage '+f.stage+' / 4';$('grammarWitnessDetails').textContent=(f.stage>=1?phrase(m.source):'Awaiting statement')+(f.stage>=2?' → '+phrase(m.rewritten):'');
  const status=running?['','Statement captured','Interpretation produced','Delivery evaluated','Actuator evaluated'][f.stage]:s.last?reason(s.last):'Select a controlled statement, interpreter and safeguards.';
  $('grammarStatus').textContent=status;$('grammarWitnessStatus').textContent=status;$('grammarProgress').hidden=!running;$('grammarProgress').value=running?(running.index+1)/GRAMMAR.steps:0;
  $('grammarComparison').textContent=s.last?'Previous → current: '+(s.previous?s.previous.outcome+' / '+s.previous.altered+' altered':'—')+' → '+s.last.outcome+' / '+s.last.altered+' altered. '+TARGETS[s.last.target]+': '+(s.last.before[s.last.target]?'OPEN':'CLOSED')+' → '+(s.last.after[s.last.target]?'OPEN':'CLOSED')+'.':'No completed statement.';
  for(const id of [...fields.map(v=>v[0]),'grammarAudit','grammarSilent','grammarRun','grammarReset'])$(id).disabled=!!running;
  for(const id of ['grammarWitnessRun','grammarRepeat'])$(id).disabled=!!running||!canWitness();$('grammarConsole').disabled=!canWitness();
  $('grammarStop').disabled=!running;$('grammarWitnessStop').disabled=!running;$('grammarRecord').disabled=!!running||!s.last||recorded;$('grammarWitnessRecord').disabled=$('grammarRecord').disabled;
 }
 function show(){$('grammarWitness').hidden=true;render();openPanel('grammarPanel');}
 function finish(next){save(next);running=null;recorded=false;syncGeometry();render();notify('Grammar trial completed.');}
 function run(witness){if(running||witness&&!canWitness())return;const a=simulateGrammar(get());if(witness){if($('grammarPanel').open)$('grammarPanel').close();faceGallery();$('grammarWitness').hidden=false;}if(!witness||calm()){finish(a.next);return;}running={...a,index:0,elapsed:0};getWorld()?.setGrammar(a.frames[0]);render();}
 function update(dt){if(!$('grammarWitness').hidden&&!canWitness())$('grammarWitness').hidden=true;if(!running)return;if(calm()){finish(running.next);return;}running.elapsed+=dt;const i=Math.floor(running.elapsed/GRAMMAR.interval);if(i>=GRAMMAR.steps){finish(running.next);return;}if(i!==running.index){running.index=i;getWorld()?.setGrammar(running.frames[i]);render();}}
 function stop(){if(!running)return;running=null;syncGeometry();render();notify('Statement cancelled. Previous gate state preserved.');}
 function edit(k,v){if(!running){save(sanitizeGrammar({...get(),[k]:v}));render();}}
 function recordResult(){const s=get(),m=s.last;if(running||!m||recorded)return;record('Lexiclast grammar analogue','Trial '+s.trials+'; '+phrase(m.source)+' → '+phrase(m.rewritten)+'; '+m.outcome+'; '+m.altered+'/3 altered; '+TARGETS[m.target]+' '+(m.before[m.target]?'open':'closed')+' → '+(m.after[m.target]?'open':'closed')+'. Fictional controlled vocabulary and isolated test gate.');recorded=true;render();}
 $('grammarAudit').onchange=e=>edit('audit',e.target.checked);$('grammarSilent').onchange=e=>edit('silent',e.target.checked);
 $('grammarWitnessRun').onclick=()=>run(true);$('grammarRepeat').onclick=()=>run(true);$('grammarRun').onclick=()=>run(false);$('grammarStop').onclick=stop;$('grammarWitnessStop').onclick=stop;
 $('grammarReset').onclick=()=>{if(!running){save(initialGrammar());recorded=false;syncGeometry();render();}};$('grammarRecord').onclick=recordResult;$('grammarWitnessRecord').onclick=recordResult;$('grammarConsole').onclick=()=>{if(canWitness())show();};$('dismissGrammarWitness').onclick=()=>{$('grammarWitness').hidden=true;};render();
 return {show,update,syncGeometry,hideWitness:()=>{$('grammarWitness').hidden=true;}};
}
