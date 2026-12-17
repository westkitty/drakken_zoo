import {SONAR,SONAR_COUNT,initialSonar,modelStrip,withStrip,summarizeSonar,nextStrip,depthColor} from './sonar.js';
const $=id=>document.getElementById(id);
export function createSonarLab({get,save,getWorld,openPanel,canWitness,faceGallery,calm,notify,record}){
 let selected=get().selected,running=null,lastMode='',recorded=false;
 function selectRow(r){selected=r;$('sonarStrip').value=String(r);render();}
 for(let r=0;r<SONAR.rows;r++){const o=document.createElement('option');o.value=r;o.textContent='Strip '+String(r+1).padStart(2,'0')+' / north–south index '+(r+1);$('sonarStrip').append(o);}
 const cells=[];
 for(let r=0;r<SONAR.rows;r++){
  const row=document.createElement('tr'),th=document.createElement('th');th.scope='row';th.textContent=String(r+1).padStart(2,'0');row.append(th);
  const arr=[];for(let c=0;c<SONAR.cols;c++){const td=document.createElement('td');td.textContent='—';row.append(td);arr.push(td);}cells.push(arr);$('sonarRows').append(row);
 }
 function displayState(){
  const s=get();if(!running)return s;
  const rows=[...s.rows];rows[running.row]=Array.from({length:SONAR.cols},(_,i)=>i<running.count?running.values[i]:null);
  return {...s,rows};
 }
 function render(){
  const s=get(),view=displayState(),measured=view.rows.flatMap(r=>r||[]).filter(Number.isFinite),q={coverage:measured.length,min:measured.length?Math.min(...measured):null,max:measured.length?Math.max(...measured):null};
  $('sonarCoverage').textContent=q.coverage+' / '+SONAR_COUNT;
  $('sonarRange').textContent=q.min===null?'Not sounded':q.min.toFixed(1)+'–'+q.max.toFixed(1)+' m';
  $('sonarUnknown').textContent=String(SONAR_COUNT-q.coverage);
  $('sonarStrip').value=String(selected);
  for(let r=0;r<SONAR.rows;r++)for(let c=0;c<SONAR.cols;c++){
   const v=view.rows[r]?.[c],td=cells[r][c],known=Number.isFinite(v);
   td.textContent=known?v.toFixed(1):'—';
   if(known){const rgb=depthColor(v);td.style.backgroundColor='rgb('+rgb.r+','+rgb.g+','+rgb.b+')';td.style.color=v>16?'#fff':'#0b1920';}
   else{td.style.backgroundColor='';td.style.color='';}
   td.classList.toggle('selected-strip',r===selected);
  }
  const note=running?'Receiving strip '+(running.row+1)+' · '+running.count+' / '+SONAR.cols+' returns':q.coverage===SONAR_COUNT?'Survey grid complete. This is sampled relief, not exhaustive ocean knowledge.':q.coverage===0?'No measurements yet. Blank cells mean unknown, not empty.':(SONAR_COUNT-q.coverage)+' cells remain unsounded.';
  $('sonarStatus').textContent=note;$('sonarWitnessStatus').textContent=note;$('sonarWitnessCoverage').textContent=q.coverage+' / '+SONAR_COUNT;
  $('sonarMode').textContent=lastMode|| (getWorld()?'Vertical ray measurement from the rendered test surface.':'Deterministic model-derived measurement; 3D unavailable.');
  $('sonarWitnessStrip').textContent='Strip '+(selected+1)+' of '+SONAR.rows;
  $('sonarStrip').disabled=!!running;$('sonarScan').disabled=!!running;$('sonarWitnessRun').disabled=!!running||!canWitness();
  $('sonarNext').disabled=!!running||q.coverage===SONAR_COUNT;$('sonarWitnessNext').disabled=!!running||!canWitness()||q.coverage===SONAR_COUNT;
  $('sonarReset').disabled=!!running||q.coverage===0;$('sonarRecord').disabled=!!running||q.coverage===0||recorded;$('sonarWitnessRecord').disabled=$('sonarRecord').disabled;
  $('sonarWitnessConsole').disabled=!canWitness();
 }
 function syncGeometry(){getWorld()?.setSonar({...get(),selected},running);}
 function show(){$('sonarWitness').hidden=true;render();openPanel('sonarPanel');}
 function finish(){running=null;syncGeometry();render();}
 function scan(witness){
  if(running)return;
  if(witness&&!canWitness()){notify('Reach the Hadal Cathedral gallery to witness the scan.');return;}
  let values,next;
  try{values=getWorld()?getWorld().measureStrip(selected):modelStrip(selected);next=withStrip(get(),selected,values);}
  catch(e){notify('Sounding failed. The existing survey was preserved.');return;}
  lastMode=getWorld()?'Measured against actual rendered relief using vertical rays.':'Model-derived sounding; no 3D renderer.';
  recorded=false;
  if(witness){$('sonarPanel').close();faceGallery();$('sonarWitness').hidden=false;}
  if(witness&&!calm()){running={row:selected,values,count:0,elapsed:0};}
  save(next);syncGeometry();render();
  if(!running)notify('Strip '+(selected+1)+' sounded.');
 }
 function update(dt){
  if(!$('sonarWitness').hidden&&!canWitness())$('sonarWitness').hidden=true;
  if(!running)return;
  if(calm()){finish();return;}
  running.elapsed+=dt;const count=Math.min(SONAR.cols,Math.floor(running.elapsed/.30)+1);
  if(count!==running.count){running.count=count;syncGeometry();render();}
  if(running.elapsed>=SONAR.cols*.30+.6){finish();notify('Strip '+(selected+1)+' sounded.');}
 }
 function recordSurvey(){const q=summarizeSonar(get());if(running||recorded||!q.coverage)return;
  record('Abyssoriel vertical sounding','Measured grid '+q.coverage+' / '+SONAR_COUNT+' cells; sampled depth '+q.min.toFixed(1)+'–'+q.max.toFixed(1)+' m; '+(SONAR_COUNT-q.coverage)+' unsounded. Isolated synthetic relief, not specimen anatomy or real bathymetry.');recorded=true;render();
 }
 $('sonarStrip').onchange=e=>{selectRow(Number(e.target.value));syncGeometry();};
 $('sonarScan').onclick=()=>scan(false);$('sonarWitnessRun').onclick=()=>scan(true);
 $('sonarNext').onclick=()=>{selectRow(nextStrip(get(),selected));syncGeometry();};
 $('sonarWitnessNext').onclick=()=>{selectRow(nextStrip(get(),selected));scan(true);};
 $('sonarRecord').onclick=recordSurvey;$('sonarWitnessRecord').onclick=recordSurvey;
 $('sonarReset').onclick=()=>{if(running)return;selected=0;save(initialSonar());recorded=false;lastMode='';syncGeometry();render();};
 $('dismissSonarWitness').onclick=()=>{$('sonarWitness').hidden=true;};
 $('sonarWitnessConsole').onclick=()=>{if(canWitness())show();};
 render();
 return {show,update,syncGeometry,hideWitness:()=>{$('sonarWitness').hidden=true;}};
}
