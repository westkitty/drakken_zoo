import {spawn} from 'node:child_process';
import {mkdtemp,mkdir,readFile,writeFile,rm} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join,resolve,extname} from 'node:path';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=resolve(process.env.DRAXIS_SITE||'dist-pages'),mode=process.env.DRAXIS_TEST_MODE||'smoke',profile=await mkdtemp(join(tmpdir(),'draxis-brave-'));
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png'};
const requests=[];
const server=createServer(async(req,res)=>{try{let path=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/drakken_zoo\//,'');if(!path)path='index.html';const full=resolve(root,path);if(!full.startsWith(root+'/'))throw Error('outside');const data=await readFile(full);requests.push({path,status:200});res.writeHead(200,{'Content-Type':types[extname(full)]||'application/octet-stream'});res.end(data);}catch{requests.push({path:req.url,status:404});res.writeHead(404);res.end('not found')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/drakken_zoo/';
const executable=process.env.BROWSER_BIN||'/Applications/Brave Browser.app/Contents/MacOS/Brave Browser';
const proc=spawn(executable,['--headless=new','--no-first-run','--disable-background-networking','--disable-component-update','--disable-default-apps','--disable-extensions',...(['water-fallback','sonar-fallback','forest-fallback','geology-fallback','resonance-fallback','cloud-fallback','pressure-fallback','substrate-fallback','urban-fallback','frequency-fallback','grammar-fallback','research-fallback'].includes(mode)?['--disable-webgl']:[]),'--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe']});
let stderr='';proc.stderr.on('data',d=>stderr+=d.toString().slice(0,5000));let ws;
try{
 let port;for(let i=0;i<60;i++){try{port=+(await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];break}catch{await sleep(150)}}assert(port,'DevTools port not available: '+stderr.slice(-1000));
 const targets=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();const target=targets.find(t=>t.type==='page');assert(target);ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.addEventListener('open',r,{once:true});ws.addEventListener('error',j,{once:true})});
 let counter=0;const pending=new Map(),exceptions=[],errors=[],logs=[];
 ws.addEventListener('message',ev=>{const m=JSON.parse(ev.data);if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);m.error?p.reject(Error(JSON.stringify(m.error))):p.resolve(m.result)}}else if(m.method==='Runtime.exceptionThrown')exceptions.push(m.params.exceptionDetails.text);else if(m.method==='Runtime.consoleAPICalled'&&['error','warning'].includes(m.params.type))logs.push(m.params.args.map(a=>a.value??a.description).join(' '));else if(m.method==='Network.loadingFailed'&&!m.params.canceled)errors.push(m.params.errorText);});
 const cmd=(method,params={})=>new Promise((resolve,reject)=>{let id=++counter;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});
 const js=async(expression)=>{const r=await cmd('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 const wait=async(expr,max=18000)=>{const start=Date.now();while(Date.now()-start<max){if(await js(expr))return;await sleep(100)}throw Error('Timeout '+expr+' | '+await js('document.body.innerText.slice(0,500)'));};
 const click=id=>js('document.getElementById('+JSON.stringify(id)+').click()');
 const input=(id,value,evt='input')=>js('(()=>{const e=document.getElementById('+JSON.stringify(id)+'); e.value='+JSON.stringify(value)+';e.dispatchEvent(new Event('+JSON.stringify(evt)+',{bubbles:true}));})()');
 const key=(type,key,code)=>cmd('Input.dispatchKeyEvent',{type,key,code,windowsVirtualKeyCode:({Space:32,ShiftLeft:16,ShiftRight:16,ControlLeft:17,ControlRight:17,ArrowUp:38,ArrowDown:40,ArrowLeft:37,ArrowRight:39,PageUp:33,PageDown:34,Enter:13}[code]||key.toUpperCase().charCodeAt(0))});
 await cmd('Page.enable');await cmd('Runtime.enable');await cmd('Network.enable');await cmd('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
 await cmd('Page.navigate',{url:base+'?qa=1'});await wait("document.getElementById('district')?.options.length===12 && document.getElementById('coord').textContent.includes('meters')");
 const renderer=await js("!document.getElementById('fallback').hidden ? 'fallback' : 'webgl'");assert.equal(renderer,['water-fallback','sonar-fallback','forest-fallback','geology-fallback','resonance-fallback','cloud-fallback','pressure-fallback','substrate-fallback','urban-fallback','frequency-fallback','grammar-fallback','research-fallback'].includes(mode)?'fallback':'webgl');
 if(renderer==='webgl'){await wait("Boolean(document.getElementById('world').dataset.residents)");const residents=JSON.parse(await js("document.getElementById('world').dataset.residents"));assert.equal(residents.length,12,'all twelve precinct residents present');assert.equal(new Set(residents.map(r=>r.siteId)).size,12);assert(residents.every(r=>r.present&&r.size.every(v=>v>10)),'living residents present at titan scale');}
 const evidenceDir=resolve('.local-uplift-evidence');await mkdir(evidenceDir,{recursive:true});
 const screenshot=async(name,quality=66)=>{const shot=await cmd('Page.captureScreenshot',{format:'jpeg',quality});await writeFile(join(evidenceDir,name+'.jpg'),Buffer.from(shot.data,'base64'));};
 const collectFrames=()=>js(`new Promise(resolve=>{let last=0;const values=[];function frame(t){if(last)values.push(t-last);last=t;if(values.length<30)requestAnimationFrame(frame);else{values.sort((a,b)=>a-b);resolve({medianMs:Math.round(values[15]*100)/100,p95Ms:Math.round(values[28]*100)/100,maxMs:Math.round(values.at(-1)*100)/100,render:JSON.parse(document.getElementById('world').dataset.render||'{}')});}}requestAnimationFrame(frame);})`);
 const coords=()=>js("document.getElementById('coord').textContent");
 const goto=async(name,x,z)=>{await click('mapBtn');await js("[...document.querySelectorAll('#mapSites button')].find(b=>b.textContent.includes("+JSON.stringify(name)+")).click()");await wait("document.getElementById('coord').textContent.startsWith("+JSON.stringify(x+' E / '+(-z)+' N')+")",30000);await sleep(300);return coords();};
 if(mode==='research-fallback'){
   await click('enter');await click('photoBtn');assert((await js("document.getElementById('notice').textContent")).includes('requires the 3D renderer'));await click('journalBtn');await click('journalGallery');assert.equal(await js("document.getElementById('galleryCount').textContent"),'0 / 12 precinct assignments captured');await js("document.getElementById('galleryPanel').close()");await click('fallbackMap');await click('mapSpecimens');assert.equal(await js("document.querySelectorAll('#specimenList button').length"),58);await input('specimenFamily','Glitch-Touched','change');assert.equal(await js("document.querySelectorAll('#specimenList button').length"),7);await js("document.getElementById('specimenPanel').close()");await click('researchBtn');assert.equal(await js("document.getElementById('researchObserved').textContent"),'0 / 12');await input('researchRoute','dependency','change');assert((await js("document.getElementById('researchNext').textContent")).includes('Gridsaint'));await click('researchNext');assert(await js("document.getElementById('labPanel').open"));
   const saved=()=>js("JSON.parse(localStorage.getItem('draxis.v1')).research");
   const close=()=>js("document.querySelector('dialog[open]').close()");
   const gotoLab=async name=>{await click('fallbackMap');await js("[...document.querySelectorAll('#mapSites button')].find(b=>b.textContent.includes("+JSON.stringify(name)+")).click()");};
   await click('record');await click('record');assert.equal((await saved()).records['038'].length,1);await input('capacity','100');await click('record');assert.equal((await saved()).records['038'].length,2);await close();
   await gotoLab('Magma Pleuron');await click('geoRelease');await click('geoRecord');await close();
   await gotoLab('Fault-Tongue');await click('resRun');await click('resRecord');await close();
   await gotoLab('Cloudmaw');await click('cloudRun');await click('cloudRecord');await close();
   await gotoLab('Vortenbray');await click('airRun');await click('airRecord');await close();
   await gotoLab('Verdgorge');await click('forestTwelve');await click('forestRecord');await close();
   await gotoLab('Terragullet');await click('earthRun');await click('earthRecord');await close();
   await gotoLab('Abyssoriel');await click('sonarScan');await click('sonarRecord');await close();
   await gotoLab('Glacierthroat');await input('waterPhase','50');await click('waterRun');await click('waterRecord');await close();
   await gotoLab('Spiremolt');await click('cityRun');await click('cityRecord');await click('cityReclaim');await click('cityRecord');await close();
   await gotoLab('Lyriboris');await click('signalRun');await click('signalRecord');await click('signalRecover');await click('signalRun');await click('signalRecord');await close();
   await gotoLab('Lexiclast');await click('grammarRun');await click('grammarRecord');await click('grammarAudit');await input('grammarTarget','1','change');await click('grammarRun');await click('grammarRecord');await close();
   const evidence=await saved();assert.equal(Object.keys(evidence.records).length,12);assert.deepEqual(evidence.records['032'].map(v=>v.values),[[7,12,7],[7,12,12]]);assert.deepEqual(evidence.records['039'].map(v=>v.values),[[45,31,10],[45,45,0]]);
   await click('researchBtn');assert.equal(await js("document.getElementById('researchObserved').textContent"),'12 / 12');assert.equal(await js("document.getElementById('researchCompared').textContent"),'4 / 12');assert.equal(await js("document.getElementById('researchVisited').textContent"),'0 / 12');assert(await js("document.getElementById('researchNext').disabled"));assert((await js(`document.querySelector('[data-site="032"]').innerText`)).includes('+5'));await screenshot('research-circuit');
   const cardButton=async(id,name)=>js("[...document.querySelector('[data-site='+JSON.stringify("+JSON.stringify(id)+")+']').querySelectorAll('button')].find(b=>b.textContent==="+JSON.stringify(name)+").click()");
   await cardButton('045','Bookmark stop');await input('researchRoute','environment','change');await cardButton('003','Bookmark stop');await input('researchRoute','bookmarks','change');await cardButton('003','Move up');assert.deepEqual((await saved()).bookmarks,['003','045']);assert((await js("document.getElementById('researchNext').textContent")).includes('Fault-Tongue'));await click('researchNext');assert(await js("document.getElementById('resPanel').open"));await click('resDamped');await click('resRun');await click('resRecord');await close();
   await click('journalBtn');await click('journalResearch');assert(await js("document.getElementById('researchPanel').open"));assert(await js("document.getElementById('researchNext').disabled"));
   await js("(()=>{const f=URL.createObjectURL.bind(URL);URL.createObjectURL=b=>{b.text().then(t=>window.__passportExport=JSON.parse(t));return f(b)}})()");await click('exportResearch');await wait("window.__passportExport?.metricDefinitions?.['032']");const exported=await js("window.__passportExport");assert.deepEqual(exported.research,await saved());assert.equal(exported.metricDefinitions['032'].metrics[2][0],'Delivered correct');
   const finalState=await saved();await cmd('Page.reload');await wait("document.getElementById('researchRoute')?.options.length===5");await click('enter');await click('researchBtn');assert.deepEqual(await saved(),finalState);assert.equal(await js("document.getElementById('researchCompared').textContent"),'5 / 12');assert.deepEqual(await js("[...document.querySelectorAll('.research-card')].map(c=>c.dataset.site)"),['003','045']);
   await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await sleep(250);const overflow=await js("({document:document.documentElement.scrollWidth,viewport:innerWidth,dialog:document.getElementById('researchPanel').scrollWidth,dialogClient:document.getElementById('researchPanel').clientWidth})");assert(overflow.document<=overflow.viewport+1);assert(overflow.dialog<=overflow.dialogClient+1);await screenshot('research-mobile');
   assert.equal(exceptions.length,0,exceptions.join('\n'));assert.equal(errors.length,0,errors.join('\n'));console.log(JSON.stringify({mode,status:'PASS',renderer,recorded:Object.keys(finalState.records).length,compared:Object.values(finalState.records).filter(a=>a.length===2).length,bookmarks:finalState.bookmarks,overflow,exceptions,errors},null,2));
 } else if(mode==='research'){
   await click('enter');await click('researchBtn');await input('researchRoute','dependency','change');await click('researchNext');
   await wait("document.getElementById('coord').textContent.startsWith('-54 E / -126 N')",30000);await click('interact');assert(await js("document.getElementById('labPanel').open"));await click('record');await input('capacity','100');await click('record');await js("document.getElementById('labPanel').close()");
   await click('mapBtn');assert((await js("[...document.querySelectorAll('#mapSites button')].find(b=>b.textContent.includes('Gridsaint')).innerText")).includes('2 recorded'));await click('mapResearch');assert.equal(await js("document.getElementById('researchVisited').textContent"),'1 / 12');assert.equal(await js("document.getElementById('researchCompared').textContent"),'1 / 12');await screenshot('research-webgl-passport');
   await click('researchNext');await wait("document.getElementById('coord').textContent.startsWith('58 E / -126 N')",30000);await click('interact');await click('cityRun');await click('cityRecord');await js("document.getElementById('cityPanel').close()");await click('researchBtn');assert.equal(await js("document.getElementById('researchObserved').textContent"),'2 / 12');assert.equal(await js("document.getElementById('researchVisited').textContent"),'2 / 12');await screenshot('research-webgl-two');
   assert.equal(exceptions.length,0,exceptions.join('\n'));assert.equal(errors.length,0,errors.join('\n'));console.log(JSON.stringify({mode,status:'PASS',renderer,observed:2,compared:1,visited:2,exceptions,errors},null,2));
 } else if(mode==='grammar-fallback'){
   await click('enter');await click('fallbackMap');await js("[...document.querySelectorAll('#mapSites button')].find(b=>b.textContent.includes('Lexiclast')).click()");
   assert(await js("document.getElementById('grammarPanel').open&&document.getElementById('grammarWitnessRun').disabled"));await click('grammarRun');assert.equal(await js("document.getElementById('grammarOutcome').textContent"),'ACCEPTED');assert((await js("document.getElementById('grammarGates').textContent")).includes('Gate A: OPEN'));await click('grammarRecord');
   await click('grammarAudit');await input('grammarTarget','1','change');await click('grammarRun');assert.equal(await js("document.getElementById('grammarOutcome').textContent"),'REJECTED');assert((await js("document.getElementById('grammarComparison').textContent")).includes('ACCEPTED / 1 altered → REJECTED / 1 altered'));assert((await js("document.getElementById('grammarGates').textContent")).includes('Gate B: CLOSED'));
   await click('grammarSilent');await input('grammarIntent','3','change');await click('grammarRun');assert.equal(await js("document.getElementById('grammarDelivered').textContent"),'NO DELIVERY');assert.equal(await js("document.getElementById('grammarOutcome').textContent"),'SILENT');
   await click('grammarReset');await input('grammarMode','0','change');await click('grammarRun');assert.equal(await js("document.getElementById('grammarOutcome').textContent"),'OBSERVED');assert.equal(await js("document.getElementById('grammarAltered').textContent"),'0 / 3');assert.equal(exceptions.length,0);assert.equal(errors.length,0);console.log(JSON.stringify({mode,status:'PASS',renderer,exceptions,errors},null,2));
 } else if(mode==='grammar'){
   await click('enter');await goto('Lexiclast',54,210);assert.equal(await js("JSON.parse(document.getElementById('world').dataset.player).y"),14);
   const geom=()=>js("JSON.parse(document.getElementById('world').dataset.grammarGeometry||'{}')");
   const initial=await geom();assert.deepEqual(initial.gates,[false,false,false]);assert.equal(initial.shutter,false);await click('interact');assert(await js("document.getElementById('grammarPanel').open"));await screenshot('grammar-console');
   await click('grammarWitnessRun');await wait("JSON.parse(document.getElementById('world').dataset.grammarGeometry).screens[1][0]==='ORDER'");assert.equal((await geom()).screens[0][0],'REFUSE');assert.deepEqual((await geom()).gates,[false,false,false]);await screenshot('grammar-rewrite');
   await wait("!document.getElementById('grammarRepeat').disabled",15000);const first=await geom();assert.deepEqual(first.gates,[true,false,false]);assert(first.doorOffsets[0]>10);assert.equal(first.screens[2][0],'ACCEPTED');assert.equal(first.pulse,null);await screenshot('grammar-accepted');await click('grammarWitnessRecord');await click('grammarConsole');
   await input('grammarTarget','1','change');await click('grammarAudit');await click('grammarWitnessRun');await wait("!document.getElementById('grammarWitnessStop').disabled");await click('grammarWitnessStop');await wait("JSON.parse(document.getElementById('world').dataset.grammarGeometry).pulse===null");assert.deepEqual(await geom(),first);await click('grammarConsole');
   await click('grammarWitnessRun');await wait("!document.getElementById('grammarRepeat').disabled",15000);const denied=await geom();assert.equal(denied.screens[2][0],'REJECTED');assert.deepEqual(denied.gates,first.gates);await screenshot('grammar-guard');await click('grammarConsole');assert((await js("document.getElementById('grammarComparison').textContent")).includes('ACCEPTED / 1 altered → REJECTED / 1 altered'));
   await click('grammarSilent');await input('grammarIntent','3','change');await click('grammarWitnessRun');await wait("JSON.parse(document.getElementById('world').dataset.grammarGeometry).shutter");await wait("!document.getElementById('grammarRepeat').disabled",15000);const silent=await geom();assert.equal(silent.screens[2][0],'SILENT');assert.equal(silent.shutter,true);assert.deepEqual(silent.gates,first.gates);await screenshot('grammar-silence');await click('grammarWitnessRecord');await click('grammarConsole');
   await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await sleep(250);const overflow=await js("({document:document.documentElement.scrollWidth,viewport:innerWidth,dialog:document.getElementById('grammarPanel').scrollWidth,dialogClient:document.getElementById('grammarPanel').clientWidth})");assert(overflow.document<=overflow.viewport+1);assert(overflow.dialog<=overflow.dialogClient+1);await screenshot('grammar-mobile');
   await cmd('Page.reload');await wait("document.getElementById('grammarTarget')?.options.length===3 && document.getElementById('world').dataset.grammarGeometry");assert.deepEqual(await geom(),silent);await click('enter');await click('journalBtn');assert((await js("document.getElementById('journalList').innerText")).includes('Lexiclast grammar analogue'));
   assert.equal(exceptions.length,0);assert.equal(errors.length,0);console.log(JSON.stringify({mode,status:'PASS',renderer,first,denied,silent,overflow,exceptions,errors},null,2));
 } else if(mode==='frequency-fallback'){
   await click('enter');await click('fallbackMap');await js("[...document.querySelectorAll('#mapSites button')].find(b=>b.textContent.includes('Lyriboris')).click()");
   assert(await js("document.getElementById('signalPanel').open&&document.getElementById('signalWitnessRun').disabled"));await click('signalRun');assert.equal(await js("document.getElementById('signalDeliveredScore').textContent"),'7 / 12');await click('signalRecord');
   await click('signalRecover');await click('signalRun');assert.equal(await js("document.getElementById('signalDeliveredScore').textContent"),'12 / 12');assert((await js("document.getElementById('signalComparison').textContent")).includes('7 / 12 → 12 / 12'));
   await click('signalReset');await input('signalDust','0','change');await click('signalRun');assert.equal(await js("document.getElementById('signalRawScore').textContent"),'12 / 12');
   assert.equal(exceptions.length,0);assert.equal(errors.length,0);console.log(JSON.stringify({mode,status:'PASS',renderer,exceptions,errors},null,2));
 } else if(mode==='frequency'){
   await click('enter');await goto('Lyriboris',-54,210);assert.equal(await js("JSON.parse(document.getElementById('world').dataset.player).y"),16);
   const geom=()=>js("JSON.parse(document.getElementById('world').dataset.frequencyGeometry||'{}')");
   const initial=await geom();assert.equal(initial.rings,0);assert(initial.receivers.every(r=>r.every(x=>x===0)));await click('interact');assert(await js("document.getElementById('signalPanel').open"));await screenshot('frequency-console');
   await click('signalWitnessRun');await wait("JSON.parse(document.getElementById('world').dataset.frequencyGeometry).pulse!==null");let live=await geom();assert.equal(live.rings,7);assert.equal(live.dust[1],40);assert.equal(live.selected,1);await screenshot('frequency-pulse');
   await wait("JSON.parse(document.getElementById('world').dataset.frequencyGeometry).receivers[1].some(x=>x===-1)",12000);await screenshot('frequency-interference');
   await wait("!document.getElementById('signalRepeat').disabled",18000);const first=await geom();assert.equal(first.pulse,null);assert.equal(first.receivers[1].filter(x=>x===1).length,7);assert.equal(first.receivers[1].filter(x=>x===-1).length,5);assert.equal(await js("document.getElementById('signalDeliveredScore').textContent"),'7 / 12');await screenshot('frequency-raw');await click('signalWitnessRecord');await click('signalConsole');
   await click('signalRecover');await click('signalWitnessRun');await wait("!document.getElementById('signalWitnessStop').disabled");await click('signalWitnessStop');await wait("JSON.parse(document.getElementById('world').dataset.frequencyGeometry).pulse===null");assert.deepEqual(await geom(),first);await click('signalConsole');
   await click('signalWitnessRun');await wait("!document.getElementById('signalRepeat').disabled",18000);const recovered=await geom();assert(recovered.receivers[1].every(x=>x===1));assert.equal(await js("document.getElementById('signalDeliveredScore').textContent"),'12 / 12');await screenshot('frequency-recovered');await click('signalWitnessRecord');await click('signalConsole');assert((await js("document.getElementById('signalComparison').textContent")).includes('7 / 12 → 12 / 12'));
   await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await sleep(250);const overflow=await js("({document:document.documentElement.scrollWidth,viewport:innerWidth,dialog:document.getElementById('signalPanel').scrollWidth,dialogClient:document.getElementById('signalPanel').clientWidth})");assert(overflow.document<=overflow.viewport+1);assert(overflow.dialog<=overflow.dialogClient+1);await screenshot('frequency-mobile');
   await cmd('Page.reload');await wait("document.getElementById('signalReceiver')?.options.length===3 && document.getElementById('world').dataset.frequencyGeometry");assert.deepEqual(await geom(),recovered);await click('enter');await click('journalBtn');assert((await js("document.getElementById('journalList').innerText")).includes('Lyriboris signal analogue'));
   assert.equal(exceptions.length,0);assert.equal(errors.length,0);console.log(JSON.stringify({mode,status:'PASS',renderer,first,recovered,overflow,exceptions,errors},null,2));
 } else if(mode==='urban-fallback'){
   await click('enter');await click('fallbackMap');await js("[...document.querySelectorAll('#mapSites button')].find(b=>b.textContent.includes('Spiremolt')).click()");
   assert(await js("document.getElementById('cityPanel').open&&document.getElementById('cityWitnessRun').disabled"));await click('cityRun');assert.equal(await js("document.getElementById('cityTotal').textContent"),'240 / 240');assert.equal(await js("document.getElementById('cityAccess').textContent"),'31 / 45');await click('cityRecord');
   await click('cityReclaim');assert.equal(await js("document.getElementById('cityAccess').textContent"),'45 / 45');assert.equal(await js("document.getElementById('cityBlocked').textContent"),'0 / 24');await click('cityReset');await click('cityCollect');await click('cityRun');assert.equal(await js("document.getElementById('cityAccess').textContent"),'45 / 45');
   assert.equal(exceptions.length,0);assert.equal(errors.length,0);console.log(JSON.stringify({mode,status:'PASS',renderer,exceptions,errors},null,2));
 } else if(mode==='urban'){
   await click('enter');await goto('Spiremolt',58,126);assert.equal(await js("JSON.parse(document.getElementById('world').dataset.player).y"),24);
   const geom=()=>js("JSON.parse(document.getElementById('world').dataset.urbanGeometry||'{}')");
   const initial=await geom();assert.equal(initial.levels.reduce((a,b)=>a+b,0),21);assert(initial.reachable.every(Boolean));await click('interact');assert(await js("document.getElementById('cityPanel').open"));await screenshot('urban-console');
   await click('cityWitnessRun');await wait("JSON.parse(document.getElementById('world').dataset.urbanGeometry).levels.reduce((a,b)=>a+b,0)>21");await screenshot('urban-growth');
   await wait("JSON.parse(document.getElementById('world').dataset.urbanGeometry).blocked.some(Boolean)",12000);await screenshot('urban-husks');
   await wait("!document.getElementById('cityRepeat').disabled",18000);const first=await geom();assert.equal(first.levels.reduce((a,b)=>a+b,0),45);assert.equal(first.blocked.filter(Boolean).length,10);assert.equal(first.reachable.filter(Boolean).length,13);assert.equal(await js("document.getElementById('cityAccess').textContent"),'31 / 45');assert.equal(await js("document.getElementById('cityTotal').textContent"),'240 / 240');await screenshot('urban-grown');await click('cityWitnessRecord');await click('cityConsole');
   await input('cityTarget','11','change');await click('cityWitnessRun');await wait("!document.getElementById('cityWitnessStop').disabled");await click('cityWitnessStop');await wait("JSON.parse(document.getElementById('world').dataset.urbanGeometry).levels.reduce((a,b)=>a+b,0)===45");assert.deepEqual(await geom(),first);await click('cityConsole');
   await click('cityReclaim');await wait("JSON.parse(document.getElementById('world').dataset.urbanGeometry).blocked.every(x=>!x)");const repaired=await geom();assert.deepEqual(repaired.levels,first.levels);assert(repaired.reachable.every(Boolean));assert.equal(repaired.collected,24);assert.equal(await js("document.getElementById('cityAccess').textContent"),'45 / 45');await click('cityRecord');await js("document.getElementById('cityPanel').close()");await screenshot('urban-reclaimed');await click('interact');
   await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await sleep(250);const overflow=await js("({document:document.documentElement.scrollWidth,viewport:innerWidth,dialog:document.getElementById('cityPanel').scrollWidth,dialogClient:document.getElementById('cityPanel').clientWidth})");assert(overflow.document<=overflow.viewport+1);assert(overflow.dialog<=overflow.dialogClient+1);await screenshot('urban-mobile');
   await cmd('Page.reload');await wait("document.getElementById('cityTarget')?.options.length===16 && document.getElementById('world').dataset.urbanGeometry");assert.deepEqual(await geom(),repaired);await click('enter');await click('journalBtn');assert((await js("document.getElementById('journalList').innerText")).includes('Spiremolt urban analogue'));
   assert.equal(exceptions.length,0);assert.equal(errors.length,0);console.log(JSON.stringify({mode,status:'PASS',renderer,first,repaired,overflow,exceptions,errors},null,2));
 } else if(mode==='substrate-fallback'){
   await click('enter');await click('fallbackMap');await js("[...document.querySelectorAll('#mapSites button')].find(b=>b.textContent.includes('Terragullet')).click()");
   assert(await js("document.getElementById('earthPanel').open&&document.getElementById('earthWitnessRun').disabled"));await click('earthRun');assert.equal(await js("document.getElementById('earthTotal').textContent"),'240 / 240');assert.equal(await js("document.getElementById('earthSoil').textContent"),'54');await click('earthRecord');
   await click('earthReset');await input('earthMoisture','0','change');await click('earthRun');assert((await js("document.getElementById('earthBeds').innerText")).includes('Stage 0'));assert.equal(await js("document.getElementById('earthResidue').textContent"),'18');
   assert.equal(exceptions.length,0);assert.equal(errors.length,0);console.log(JSON.stringify({mode,status:'PASS',renderer,exceptions,errors},null,2));
 } else if(mode==='substrate'){
   await click('enter');await goto('Terragullet',54,-42);assert.equal(await js("JSON.parse(document.getElementById('world').dataset.player).y"),12);
   const geom=()=>js("JSON.parse(document.getElementById('world').dataset.substrateGeometry||'{}')");
   const initial=await geom();assert.deepEqual(initial.feed,[80,80,80]);assert(initial.beds.every(b=>b.every(x=>x===0)));await click('interact');assert(await js("document.getElementById('earthPanel').open"));await screenshot('substrate-console');
   await click('earthWitnessRun');await wait("JSON.parse(document.getElementById('world').dataset.substrateGeometry).pipeline.some(a=>a.some(x=>x>0))");await screenshot('substrate-intake');
   await wait("JSON.parse(document.getElementById('world').dataset.substrateGeometry).beds[0].some(x=>x>0)",12000);await screenshot('substrate-output');
   await wait("!document.getElementById('earthRepeat').disabled",18000);const first=await geom();assert.deepEqual(first.feed,[56,56,56]);assert.deepEqual(first.beds[0],[18,18,18]);assert.deepEqual(first.residue,[6,6,6]);assert.equal(first.plants[0],4);assert.equal(await js("document.getElementById('earthTotal').textContent"),'240 / 240');await screenshot('substrate-germination');await click('earthWitnessRecord');await click('earthConsole');
   await input('earthTarget','4','change');await click('earthWitnessRun');await wait("!document.getElementById('earthWitnessStop').disabled");await click('earthWitnessStop');await wait("JSON.parse(document.getElementById('world').dataset.substrateGeometry).pipeline.every(a=>a.every(x=>x===0))");assert.deepEqual(await geom(),first);await click('earthConsole');assert.equal(await js("document.getElementById('earthRuns').textContent"),'1');
   await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await sleep(250);const overflow=await js("({document:document.documentElement.scrollWidth,viewport:innerWidth,dialog:document.getElementById('earthPanel').scrollWidth,dialogClient:document.getElementById('earthPanel').clientWidth})");assert(overflow.document<=overflow.viewport+1);assert(overflow.dialog<=overflow.dialogClient+1);await screenshot('substrate-mobile');
   await cmd('Page.reload');await wait("document.getElementById('earthTarget')?.options.length===6 && document.getElementById('world').dataset.substrateGeometry");assert.deepEqual(await geom(),first);await click('enter');await click('journalBtn');assert((await js("document.getElementById('journalList').innerText")).includes('Terragullet substrate analogue'));
   assert.equal(exceptions.length,0);assert.equal(errors.length,0);console.log(JSON.stringify({mode,status:'PASS',renderer,first,overflow,exceptions,errors},null,2));
 } else if(mode==='pressure-fallback'){
   await click('enter');await click('fallbackMap');await js("[...document.querySelectorAll('#mapSites button')].find(b=>b.textContent.includes('Vortenbray')).click()");
   assert(await js("document.getElementById('airPanel').open&&document.getElementById('airWitnessRun').disabled"));await click('airRun');assert.equal(await js("document.getElementById('airTotal').textContent"),'360 / 360');assert(Number(await js("document.getElementById('airSpread').textContent"))>0);await click('airRecord');
   await click('airReset');await input('airMode','2','change');await click('airRun');assert((await js("document.getElementById('airCompare').textContent")).includes('Circulation'));assert.equal(await js("document.getElementById('airRange').textContent"),'20–20');
   assert.equal(exceptions.length,0);assert.equal(errors.length,0);console.log(JSON.stringify({mode,status:'PASS',renderer,exceptions,errors},null,2));
 } else if(mode==='pressure'){
   await click('enter');await goto('Vortenbray',54,-126);assert.equal(await js("JSON.parse(document.getElementById('world').dataset.player).y"),10);
   const geom=()=>js("JSON.parse(document.getElementById('world').dataset.pressureGeometry||'{}')");
   const initial=await geom();assert.equal(initial.heights.length,18);assert(initial.vectors.every(v=>v===null));await click('interact');assert(await js("document.getElementById('airPanel').open"));await screenshot('pressure-console');
   await input('airMode','2','change');await click('airIsolate');await click('airWitnessRun');await wait("JSON.parse(document.getElementById('world').dataset.pressureGeometry).vectors.filter(Boolean).length===8",10000);await screenshot('pressure-circulation');await wait("!document.getElementById('airRepeat').disabled",18000);await click('airConsole');assert.equal(await js("document.getElementById('airRange').textContent"),'20–20');await click('airReset');
   await click('airWitnessRun');await wait("JSON.parse(document.getElementById('world').dataset.pressureGeometry).vectors.some(Boolean)");await screenshot('pressure-pulse');
   await wait("!document.getElementById('airRepeat').disabled",18000);const first=await geom();assert.notDeepEqual(first.heights,initial.heights);assert.equal(await js("document.getElementById('airTotal').textContent"),'360 / 360');await click('airWitnessRecord');await click('airConsole');
   await click('airWitnessRun');await wait("!document.getElementById('airWitnessStop').disabled");await click('airWitnessStop');await wait("JSON.parse(document.getElementById('world').dataset.pressureGeometry).vectors.every(v=>v===null)");assert.deepEqual(await geom(),first);await click('airConsole');assert.equal(await js("document.getElementById('airRuns').textContent"),'1');
   await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await sleep(250);const overflow=await js("({document:document.documentElement.scrollWidth,viewport:innerWidth,dialog:document.getElementById('airPanel').scrollWidth,dialogClient:document.getElementById('airPanel').clientWidth})");assert(overflow.document<=overflow.viewport+1);assert(overflow.dialog<=overflow.dialogClient+1);await screenshot('pressure-mobile');
   await cmd('Page.reload');await wait("document.getElementById('airSource')?.options.length===18 && document.getElementById('world').dataset.pressureGeometry");assert.deepEqual(await geom(),first);await click('enter');await click('journalBtn');assert((await js("document.getElementById('journalList').innerText")).includes('Vortenbray pressure analogue'));await js("document.getElementById('journalPanel').close()");

   assert.equal(exceptions.length,0);assert.equal(errors.length,0);console.log(JSON.stringify({mode,status:'PASS',renderer,first,overflow,exceptions,errors},null,2));
 } else if(mode==='cloud-fallback'){
   await click('enter');await click('fallbackMap');await js("[...document.querySelectorAll('#mapSites button')].find(b=>b.textContent.includes('Cloudmaw')).click()");
   assert(await js("document.getElementById('cloudPanel').open && document.getElementById('cloudWitnessRun').disabled"));
   await input('cloudCold','0','change');await click('cloudRun');assert.equal(await js("document.getElementById('cloudRain').textContent"),'0');assert(Number(await js("document.getElementById('cloudVapor').textContent"))>0);
   await input('cloudCold','3','change');await click('cloudRun');assert(Number(await js("document.getElementById('cloudRain').textContent"))>0);assert.equal(await js("document.getElementById('cloudTotal').textContent"),'180 / 180');await click('cloudRecord');
   assert.equal(exceptions.length,0);assert.equal(errors.length,0);console.log(JSON.stringify({mode,status:'PASS',renderer,exceptions,errors},null,2));
 } else if(mode==='cloud'){
   await click('enter');await goto('Cloudmaw',-54,-126);assert.equal(await js("JSON.parse(document.getElementById('world').dataset.player).y"),12);
   const geom=()=>js("JSON.parse(document.getElementById('world').dataset.cloudGeometry||'{}')");
   assert.deepEqual((await geom()).surface,[30,30,30,30,30,30]);await click('interact');assert(await js("document.getElementById('cloudPanel').open"));await screenshot('cloud-console');
   await click('cloudWitnessRun');await wait("JSON.parse(document.getElementById('world').dataset.cloudGeometry).vapor.some(v=>v>0)");await screenshot('cloud-vapor');
   await wait("JSON.parse(document.getElementById('world').dataset.cloudGeometry).rain.some(v=>v>0)",12000);await screenshot('cloud-rain');
   await wait("!document.getElementById('cloudRepeat').disabled",15000);const first=await geom();assert(first.surface[0]<30&&first.surface[4]>30);
   assert.equal(await js("document.getElementById('cloudTotal').textContent"),'180 / 180');await click('cloudWitnessRecord');await click('cloudConsole');
   await click('cloudWitnessRun');await wait("!document.getElementById('cloudWitnessStop').disabled");await click('cloudWitnessStop');assert.deepEqual(await geom(),first);await click('cloudConsole');assert.equal(await js("document.getElementById('cloudTrials').textContent"),'1');await screenshot('cloud-comparison');
   await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await sleep(250);
   const overflow=await js("({document:document.documentElement.scrollWidth,viewport:innerWidth,dialog:document.getElementById('cloudPanel').scrollWidth,dialogClient:document.getElementById('cloudPanel').clientWidth})");assert(overflow.document<=overflow.viewport+1);assert(overflow.dialog<=overflow.dialogClient+1);await screenshot('cloud-mobile');
   await cmd('Page.reload');await wait("document.getElementById('cloudSource')?.options.length===6 && document.getElementById('world').dataset.cloudGeometry");assert.deepEqual(await geom(),first);assert.equal(await js("document.getElementById('cloudTrials').textContent"),'1');await click('enter');await click('journalBtn');assert((await js("document.getElementById('journalList').innerText")).includes('Cloudmaw atmospheric analogue'));
   assert.equal(exceptions.length,0);assert.equal(errors.length,0);console.log(JSON.stringify({mode,status:'PASS',renderer,first,overflow,exceptions,errors},null,2));
 } else if(mode==='resonance-persist'){
   await click('enter');await goto('Fault-Tongue',58,-210);
   await click('settingsBtn');await js("document.getElementById('calm').checked||document.getElementById('calm').click()");await js("document.getElementById('settingsPanel').close()");
   await click('interact');await click('resWitnessRun');
   assert.equal(await js("document.getElementById('resWitnessRepeat').disabled"),false);
   await wait("JSON.parse(document.getElementById('world').dataset.resonanceGeometry||'{}').broken===2");
   const g=await js("JSON.parse(document.getElementById('world').dataset.resonanceGeometry)");
   assert(g.displacement.some(v=>Math.abs(v)>.1));await click('resWitnessRecord');
   await cmd('Page.reload');await wait("document.getElementById('resSource')?.options.length===6 && document.getElementById('coord').textContent.includes('meters')");
   await wait("JSON.parse(document.getElementById('world').dataset.resonanceGeometry||'{}').broken===2");
   assert.deepEqual(await js("JSON.parse(document.getElementById('world').dataset.resonanceGeometry)"),g);
   assert.equal(await js("document.getElementById('resTrials').textContent"),'1');
   assert.equal(exceptions.length,0);assert.equal(errors.length,0);console.log(JSON.stringify({mode,status:'PASS',calmImmediate:true,fracturedGeometryReloadMatched:true,exceptions,errors},null,2));
 } else if(mode==='resonance-fallback'){
   await click('enter');await click('fallbackMap');await js("[...document.querySelectorAll('#mapSites button')].find(b=>b.textContent.includes('Fault-Tongue')).click()");
   assert(await js("document.getElementById('resPanel').open"));assert(await js("document.getElementById('resWitnessRun').disabled"));
   await click('resRun');assert.equal(await js("document.getElementById('resBroken').textContent"),'2 / 7');await click('resRecord');
   await click('resReconstruct');assert.equal(await js("document.getElementById('resBroken').textContent"),'0 / 7');
   await click('resDamped');await click('resRun');assert.equal(await js("document.getElementById('resConnected').textContent"),'6 / 6');
   assert.equal(exceptions.length,0);assert.equal(errors.length,0);console.log(JSON.stringify({mode,status:'PASS',renderer,exceptions,errors},null,2));
 } else if(mode==='resonance'){
   await click('enter');const geom=()=>js("JSON.parse(document.getElementById('world').dataset.resonanceGeometry||'{}')");
   await click('mapBtn');await click('archiveBtn');await click('archiveResonance');
   await wait("document.getElementById('coord').textContent.startsWith('58 E / 210 N')",40000);await sleep(300);
   assert.equal(await js("JSON.parse(document.getElementById('world').dataset.player).y"),14);
   const initial=await geom();assert.equal(initial.broken,0);assert(initial.displacement.every(v=>Math.abs(v)<.001));await screenshot('resonance-initial');
   await click('interact');assert(await js("document.getElementById('resPanel').open"));await screenshot('resonance-console-initial');
   await click('resWitnessRun');assert(await js("!document.getElementById('resWitness').hidden"));
   await wait("(()=>{const g=JSON.parse(document.getElementById('world').dataset.resonanceGeometry);return g.displacement.slice(1).some(v=>Math.abs(v)>.04)})()",10000);await screenshot('resonance-moving');
   let samples=0,moving=false,brokenWhileMoving=false,finished=false;
   const start=Date.now();
   while(Date.now()-start<22000){
     const g=await geom();assert(g.displacement.every(v=>Number.isFinite(v)&&Math.abs(v)<=4.8));
     if(g.displacement.some(v=>Math.abs(v)>.1))moving=true;
     if(g.broken>0&&!brokenWhileMoving){brokenWhileMoving=true;await screenshot('resonance-fracture');}
     samples++;if(await js("!document.getElementById('resWitnessRepeat').disabled")){finished=true;break;}await sleep(140);
   }
   assert(finished&&moving&&brokenWhileMoving);const fractured=await geom();assert.equal(fractured.broken,2);assert(fractured.displacement.some(v=>Math.abs(v)>.1));
   assert.equal(await js("document.getElementById('resWitnessConnected').textContent"),'1 / 6 plates connected to driver');
   await screenshot('resonance-fractured');await click('resWitnessRecord');await click('resWitnessConsole');
   const peak=await js("Number(document.getElementById('resPeak').textContent)");assert(peak>1.4);
   assert(await js("Array.from(document.querySelectorAll('#resTraces polyline')).every(e=>e.getAttribute('points').split(' ').length>20)"));
   await click('resReconstruct');await wait("JSON.parse(document.getElementById('world').dataset.resonanceGeometry).broken===0");
   assert.equal(await js("Number(document.getElementById('resPeak').textContent)"),peak);
   await click('resDamped');await click('resWitnessRun');
   await wait("document.getElementById('resWitnessRepeat').disabled",5000);
   await wait("!document.getElementById('resWitnessRepeat').disabled",20000);
   const damped=await geom();assert.equal(damped.broken,0);assert(damped.displacement.every(v=>Math.abs(v)<.001));
   assert.equal(await js("document.getElementById('resWitnessConnected').textContent"),'6 / 6 plates connected to driver');
   await click('resWitnessRecord');await click('resWitnessConsole');const dampedPeak=await js("Number(document.getElementById('resPeak').textContent)");assert(dampedPeak<peak);
   assert((await js("document.querySelector('.res-peak').textContent")).endsWith(peak.toFixed(2)));
   await screenshot('resonance-comparison');await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await sleep(250);
   const overflow=await js("({document:document.documentElement.scrollWidth,viewport:innerWidth,dialog:document.getElementById('resPanel').scrollWidth,dialogClient:document.getElementById('resPanel').clientWidth})");
   assert(overflow.document<=overflow.viewport+1);assert(overflow.dialog<=overflow.dialogClient+1);await screenshot('resonance-mobile');
   await cmd('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
   await click('resWitnessRun');await wait("document.getElementById('resWitnessStop').disabled===false");await click('resWitnessStop');
   await click('resWitnessConsole');assert.equal(await js("document.getElementById('resTrials').textContent"),'2');
   await js("document.getElementById('resPanel').close()");
   await cmd('Page.reload');await wait("document.getElementById('resSource')?.options.length===6 && document.getElementById('coord').textContent.includes('meters')");
   await wait("JSON.parse(document.getElementById('world').dataset.resonanceGeometry||'{}').broken===0");
   assert.deepEqual(await geom(),damped);assert.equal(await js("document.getElementById('resTrials').textContent"),'2');
   assert.equal(await js("Number(document.getElementById('resPeak').textContent)"),dampedPeak);
   assert(await js("Array.from(document.querySelectorAll('#resTraces polyline')).every(e=>e.getAttribute('points').split(' ').length>20)"));
   await click('enter');await click('journalBtn');assert((await js("document.getElementById('journalList').innerText")).includes('Fault-Tongue coupled-plate analogue'));await js("document.getElementById('journalPanel').close()");
   assert.equal(exceptions.length,0,exceptions.join(' '));assert.equal(errors.length,0,errors.join(' '));
   console.log(JSON.stringify({mode,status:'PASS',samples,peak,dampedPeak,fracturedJoints:2,dampedJoints:0,connectedBefore:1,connectedDamped:6,cancelPreserved:true,reloadMatched:true,overflow,exceptions,errors,logs},null,2));
 } else if(mode==='geology-fallback'){
   await click('enter');await click('fallbackMap');await js("[...document.querySelectorAll('#mapSites button')].find(b=>b.textContent.includes('Magma Pleuron')).click()");
   assert(await js("document.getElementById('geoPanel').open"));assert(await js("document.getElementById('geoWitnessRun').disabled"));
   await click('geoRelease');for(let i=0;i<12;i++)await click('geoFlow');await click('geoStabilize');
   assert.equal(await js("document.getElementById('geoSolid').textContent"),'36');assert.equal(await js("document.getElementById('geoBuried').textContent"),'4 / 4');await click('geoRecord');
   assert.equal(exceptions.length,0);assert.equal(errors.length,0);console.log(JSON.stringify({mode,status:'PASS',renderer,exceptions,errors},null,2));
 } else if(mode==='geology'){
   await click('enter');const geom=()=>js("JSON.parse(document.getElementById('world').dataset.geologyGeometry||'{}')");
   const total=g=>g.reserve+g.solid.reduce((a,b)=>a+b,0)+g.mobile.reduce((a,b)=>a+b,0);
   const count=g=>g.solid.filter((v,i)=>v+g.mobile[i]>.01).length;
   const sum=a=>a.reduce((x,y)=>x+y,0);
   await click('mapBtn');await click('archiveBtn');await click('archiveGeology');
   await wait("document.getElementById('coord').textContent.startsWith('-58 E / 210 N')",40000);await sleep(300);
   assert.equal(await js("JSON.parse(document.getElementById('world').dataset.player).y"),16);
   const original=await geom();assert.equal(count(original),0);assert(Math.abs(total(original)-120)<.002);
   await screenshot('geology-initial');await click('interact');assert(await js("document.getElementById('geoPanel').open"));
   await screenshot('geology-console-initial');await click('geoWitnessRun');
   assert(await js("!document.getElementById('geoWitness').hidden"));
   const samples=[],start=Date.now();let intermediate=false,done=false;
   while(Date.now()-start<20000){
    const g=await geom();assert(Math.abs(total(g)-120)<.003,JSON.stringify(g));samples.push(total(g));
    if(!intermediate&&g.mobile.some(v=>v>.01&&Math.abs(v-Math.round(v))>.02)){intermediate=true;await screenshot('geology-flow');}
    if(await js("!document.getElementById('geoWitnessCool').disabled")){done=true;break;}await sleep(150);
   }
   assert(done);assert(intermediate);const flowed=await geom();
   assert.equal(count(flowed),13);assert.equal(flowed.buried.filter(Boolean).length,4);
   assert(Math.abs(sum(flowed.mobile)-36)<.003);assert(Math.abs(flowed.reserve-84)<.003);await screenshot('geology-flowed');
   await click('geoWitnessCool');await wait("document.getElementById('geoWitnessInventory').textContent==='84 reserve / 0 mobile / 36 solid'",8000);
   const solid=await geom();assert(Math.abs(sum(solid.solid)-36)<.003);assert.equal(sum(solid.mobile),0);assert.equal(count(solid),13);assert.equal(solid.buried.filter(Boolean).length,4);
   for(let i=0;i<30;i++)assert(Math.abs(solid.tops[i]-flowed.tops[i])<.003);
   await screenshot('geology-stabilized');await click('geoWitnessRecord');await click('geoWitnessConsole');
   assert(await js("document.getElementById('geoPanel').open"));assert.equal(await js("document.getElementById('geoTotal').textContent"),'120 / 120');
   await js("document.querySelectorAll('#geoGrid button')[14].click()");assert((await js("document.getElementById('geoLayerValues').textContent")).includes('stabilized 1.5 m'));
   await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await sleep(250);
   const overflow=await js("({document:document.documentElement.scrollWidth,viewport:innerWidth,dialog:document.getElementById('geoPanel').scrollWidth,dialogClient:document.getElementById('geoPanel').clientWidth})");
   assert(overflow.document<=overflow.viewport+1);assert(overflow.dialog<=overflow.dialogClient+1);await screenshot('geology-mobile');
   await cmd('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});await js("document.getElementById('geoPanel').close()");
   await cmd('Page.reload');await wait("document.getElementById('geoGrid')?.children.length===30 && document.getElementById('coord').textContent.includes('meters')");
   await wait("JSON.parse(document.getElementById('world').dataset.geologyGeometry||'{}').solid?.some(v=>v>0)");
   const reloaded=await geom();assert.deepEqual(reloaded,solid);
   await click('enter');await click('journalBtn');assert((await js("document.getElementById('journalList').innerText")).includes('Magma Pleuron basalt terrain analogue'));await js("document.getElementById('journalPanel').close()");
   assert.equal(exceptions.length,0,exceptions.join(' '));assert.equal(errors.length,0,errors.join(' '));
   console.log(JSON.stringify({mode,status:'PASS',samples:samples.length,conserved:true,changedCells:13,buriedMarkers:4,reserve:84,stabilized:36,topHeightsUnchanged:true,reloadMatched:true,overflow,exceptions,errors,logs},null,2));
 } else if(mode==='forest-fallback'){
   await click('enter');await click('fallbackMap');await js("[...document.querySelectorAll('#mapSites button')].find(b=>b.textContent.includes('Verdgorge')).click()");
   assert(await js("document.getElementById('forestPanel').open"));assert(await js("document.getElementById('forestWitnessRun').disabled"));
   await click('forestTwelve');assert.equal(await js("document.getElementById('forestIntroduced').textContent"),'14 / 30');await click('forestRecord');
   assert.equal(exceptions.length,0);assert.equal(errors.length,0);console.log(JSON.stringify({mode,status:'PASS',renderer,exceptions,errors},null,2));
 } else if(mode==='forest'){
   await click('enter');const geom=()=>js("JSON.parse(document.getElementById('world').dataset.forestGeometry||'{}')");
   const stats=g=>({introduced:g.heights.filter(h=>h>.001).length,existing:g.existing.filter(Boolean).length,mature:g.heights.filter(h=>Math.abs(h-12.5)<.05).length,isolated:g.isolated.filter(Boolean).length});
   await click('mapBtn');await click('archiveBtn');await click('archiveForest');
   await wait("document.getElementById('coord').textContent.startsWith('-54 E / 42 N')",25000);await sleep(250);
   assert.equal(await js("JSON.parse(document.getElementById('world').dataset.player).y"),10);
   assert.deepEqual(stats(await geom()),{introduced:1,existing:12,mature:0,isolated:0});await screenshot('forest-initial');
   await click('interact');assert(await js("document.getElementById('forestPanel').open"));await screenshot('forest-console-initial');
   await click('forestWitnessRun');assert(await js("!document.getElementById('forestWitness').hidden"));
   await wait("(()=>{const g=JSON.parse(document.getElementById('world').dataset.forestGeometry);return g.heights.some(h=>h>1.55&&h<5.15)})()",10000);await screenshot('forest-growing');
   await wait("document.getElementById('forestWitnessSeason').textContent==='Season 12'&&!document.getElementById('forestWitnessAdvance').disabled",18000);
   const wet=stats(await geom());assert.deepEqual(wet,{introduced:14,existing:11,mature:12,isolated:0});await screenshot('forest-wet');
   await click('forestWitnessRecord');await click('forestWitnessConsole');assert(await js("document.getElementById('forestPanel').open"));
   assert.equal(await js("document.getElementById('forestExisting').textContent"),'11 / 30');
   assert((await js("document.getElementById('forestCompare').textContent")).includes('12 → 11'));
   await input('forestMoisture','0','change');for(let j=0;j<3;j++)await click('forestStep');
   await wait("JSON.parse(document.getElementById('world').dataset.forestGeometry).heights.every(h=>h===0)");
   const dry=stats(await geom());assert.equal(dry.introduced,0);assert.equal(dry.existing,11);await screenshot('forest-dry-console');
   await click('forestRecord');await js("document.getElementById('forestPanel').close()");await screenshot('forest-dry');
   await cmd('Page.reload');await wait("document.getElementById('forestGrid')?.children.length===30 && document.getElementById('coord').textContent.includes('meters')");
   await wait("JSON.parse(document.getElementById('world').dataset.forestGeometry||'{}').existing?.filter(Boolean).length===11");
   assert.deepEqual(stats(await geom()),dry);await click('enter');await click('journalBtn');assert((await js("document.getElementById('journalList').innerText")).includes('Verdgorge replacement-ecology analogue'));await js("document.getElementById('journalPanel').close()");
   await goto('Verdgorge',-54,-42);await click('interact');await click('forestReset');await js("document.querySelectorAll('#forestGrid button')[13].click()");await click('forestIsolate');
   await wait("JSON.parse(document.getElementById('world').dataset.forestGeometry).isolated[13]");assert(await js("document.getElementById('forestSeed').disabled"));
   await click('forestTwelve');assert.equal((await geom()).isolated[13],true);assert.equal((await geom()).heights[13],0);
   await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await sleep(200);
   const overflow=await js("({document:document.documentElement.scrollWidth,viewport:innerWidth,dialog:document.getElementById('forestPanel').scrollWidth,dialogClient:document.getElementById('forestPanel').clientWidth})");assert(overflow.document<=overflow.viewport+1);assert(overflow.dialog<=overflow.dialogClient+1);await screenshot('forest-mobile');
   await click('forestReset');await wait("JSON.parse(document.getElementById('world').dataset.forestGeometry).heights.filter(h=>h>0).length===1");
   assert.deepEqual(stats(await geom()),{introduced:1,existing:12,mature:0,isolated:0});
   assert.equal(exceptions.length,0,exceptions.join(' '));assert.equal(errors.length,0,errors.join(' '));
   console.log(JSON.stringify({mode,status:'PASS',wet,dry,reloadMatched:true,isolatedPlot:14,overflow,exceptions,errors,logs},null,2));
 } else if(mode==='sonar-fallback'){
   await click('enter');await click('fallbackMap');await js("[...document.querySelectorAll('#mapSites button')].find(b=>b.textContent.includes('Abyssoriel')).click()");
   assert(await js("document.getElementById('sonarPanel').open"));assert(await js("document.getElementById('sonarWitnessRun').disabled"));
   await click('sonarScan');assert.equal(await js("document.getElementById('sonarCoverage').textContent"),'9 / 63');
   assert((await js("document.getElementById('sonarMode').textContent")).includes('Model-derived'));
   await click('sonarRecord');assert.equal(exceptions.length,0);assert.equal(errors.length,0);
   console.log(JSON.stringify({mode,status:'PASS',renderer,coverage:9,exceptions,errors},null,2));
 } else if(mode==='sonar'){
   await click('enter');
   const geom=()=>js("JSON.parse(document.getElementById('world').dataset.sonarGeometry||'{}')");
   await click('mapBtn');await click('archiveBtn');await click('archiveSonar');
   await wait("document.getElementById('coord').textContent.startsWith('-54 E / -42 N')",25000);await sleep(300);
   assert.equal(await js("JSON.parse(document.getElementById('world').dataset.player).y"),14);
   assert.equal((await geom()).count,0);await screenshot('sonar-empty-gallery');
   await click('interact');assert(await js("document.getElementById('sonarPanel').open"));
   assert.equal(await js("document.getElementById('sonarCoverage').textContent"),'0 / 63');await screenshot('sonar-empty-console');
   await input('sonarStrip','3','change');await click('sonarWitnessRun');
   assert(await js("!document.getElementById('sonarWitness').hidden"));
   await wait("(()=>{const g=JSON.parse(document.getElementById('world').dataset.sonarGeometry);return g.count>0&&g.count<9&&g.beams>0})()",9000);
   await screenshot('sonar-active-beams');const active=await geom();assert(active.count>0&&active.count<=9);
   await wait("document.getElementById('sonarWitnessCoverage').textContent==='9 / 63'&&!document.getElementById('sonarWitnessNext').disabled",10000);
   const first=await geom();assert.equal(first.count,9);assert.equal(first.points.length,27);assert.equal(first.beams,0);assert.equal(first.scannerZ,42);
   await click('sonarWitnessNext');await wait("document.getElementById('sonarWitnessCoverage').textContent==='18 / 63'&&!document.getElementById('sonarWitnessNext').disabled",10000);
   assert.equal((await geom()).count,18);await click('sonarWitnessConsole');
   assert(await js("document.getElementById('sonarPanel').open"));
   const unknown=await js("[...document.querySelectorAll('#sonarRows td')].filter(x=>x.textContent==='—').length");assert.equal(unknown,45);
   for(const row of [0,1,2,5,6]){await input('sonarStrip',String(row),'change');await click('sonarScan');}
   await wait("JSON.parse(document.getElementById('world').dataset.sonarGeometry).count===63");
   const full=await geom();assert.equal(full.count,63);assert.equal(full.points.length,189);
   assert.equal(await js("document.getElementById('sonarCoverage').textContent"),'63 / 63');
   assert.equal(await js("document.getElementById('sonarUnknown').textContent"),'0');
   const chart=await js("[...document.querySelectorAll('#sonarRows td')].map(x=>Number(x.textContent))");
   for(let i=0;i<63;i++){assert(Number.isFinite(chart[i]));assert(Math.abs(26-full.points[i*3+1]+.24-chart[i])<.02);}
   const range=await js("document.getElementById('sonarRange').textContent");await screenshot('sonar-complete-console');await click('sonarRecord');
   await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await sleep(200);
   const overflow=await js("({document:document.documentElement.scrollWidth,viewport:innerWidth,dialog:document.getElementById('sonarPanel').scrollWidth,dialogClient:document.getElementById('sonarPanel').clientWidth})");
   assert(overflow.document<=overflow.viewport+1);assert(overflow.dialog<=overflow.dialogClient+1);await screenshot('sonar-mobile');
   await cmd('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
   await js("document.getElementById('sonarPanel').close()");await screenshot('sonar-complete-gallery');
   await cmd('Page.reload');await wait("document.getElementById('sonarStrip')?.options.length===7&&document.getElementById('coord').textContent.includes('meters')");
   await wait("JSON.parse(document.getElementById('world').dataset.sonarGeometry||'{}').count===63");
   await click('enter');await click('journalBtn');assert((await js("document.getElementById('journalList').innerText")).includes('Abyssoriel vertical sounding'));await js("document.getElementById('journalPanel').close()");
   assert.equal(exceptions.length,0,exceptions.join(' '));assert.equal(errors.length,0,errors.join(' '));
   console.log(JSON.stringify({mode,status:'PASS',initial:0,first:9,second:18,full:63,range,unknownAfterTwo:unknown,geometryMatchesChart:true,reloaded:63,overflow,exceptions,errors,logs},null,2));
 } else if(mode==='water-fallback'){
   await click('enter');await click('fallbackMap');
   await js("[...document.querySelectorAll('#mapSites button')].find(b=>b.textContent.includes('Glacierthroat')).click()");
   assert(await js("document.getElementById('waterPanel').open"));
   assert(await js("document.getElementById('waterWitnessRun').disabled"));
   await input('waterPhase','50');await click('waterRun');
   assert.equal(await js("document.getElementById('waterDelivery').textContent"),'10 / 48');
   assert.equal(await js("document.getElementById('waterInventory').textContent"),'120 / 120');
   await click('waterRecord');await js("document.getElementById('waterPanel').close()");
   await click('fallbackLab');assert(await js("document.getElementById('labPanel').open"));
   await js("document.getElementById('labPanel').close()");
   assert.equal(exceptions.length,0,exceptions.join(' '));assert.equal(errors.length,0,errors.join(' '));
   console.log(JSON.stringify({mode,status:'PASS',renderer,verified:['no-WebGL entry','water console allocation','conserved inventory','witness disabled','original electrical fallback'],exceptions,errors,logs},null,2));
 } else if(mode==='water'){
   await click('enter');
   const geometry=()=>js("JSON.parse(document.getElementById('world').dataset.waterGeometry||'[]')");
   const assertGeometry=(actual,expected)=>{assert.equal(actual.length,5);actual.forEach((v,i)=>assert(Math.abs(v-expected[i])<.01,JSON.stringify({actual,expected})));};
   const player=()=>js("JSON.parse(document.getElementById('world').dataset.player||'{}')");
   await click('mapBtn');await click('archiveBtn');assert(await js("document.getElementById('archivePanel').open"));
   await click('archiveWater');await wait("document.getElementById('coord').textContent.startsWith('54 E / -42 N')",25000);await sleep(300);
   assert.equal((await player()).y,8);assert((await player()).grounded);
   assertGeometry(await geometry(),[60,12,12,16,20]);await screenshot('water-gallery-initial');
   await click('interact');assert(await js("document.getElementById('waterPanel').open"));assert(await js("!document.getElementById('waterWitnessRun').disabled"));
   await screenshot('water-console-initial');await input('waterPhase','50');await input('waterGate','48');await input('waterPriority','0','change');
   await click('waterWitnessRun');assert(await js("!document.getElementById('waterWitness').hidden&&!document.getElementById('waterPanel').open"));
   const samples=[],start=Date.now();let done=false,midshot=false;
   while(Date.now()-start<17000){
     const phase=await js("document.getElementById('waterWitnessPhase').textContent"),v=await geometry();
     assert.equal(v.length,5);assert(Math.abs(v.reduce((a,b)=>a+b,0)-120)<.01,JSON.stringify(v));
     samples.push({phase,v});
     if(phase==='PHASE CONVERSION'&&!midshot){await screenshot('water-phase-conversion');midshot=true;}
     if(phase==='INVENTORY ACCOUNTED'){done=true;break;}await sleep(180);
   }
   assert(done,'water witness did not complete');assert(midshot);assert(samples.some(s=>s.phase==='DOWNSTREAM ALLOCATION'));
   assert(samples.some(s=>s.v[0]>61&&s.v[0]<109),'no intermediate visible ice geometry');
   assertGeometry(await geometry(),[110,0,10,0,0]);
   assert.equal(await js("document.getElementById('waterWitnessDelivery').textContent"),'10 / 48');
   assert.equal(await js("document.getElementById('waterWitnessTotal').textContent"),'120 / 120');
   assert((await js("document.getElementById('waterWitnessDetail').textContent")).includes('Shortfall: 38'));
   await screenshot('water-gallery-frozen');
   await click('waterWitnessRecord');assert(await js("document.getElementById('waterWitnessRecord').disabled"));
   await click('waterWitnessConsole');assert(await js("document.getElementById('waterPanel').open"));await click('waterCompare');
   assert((await js("document.getElementById('waterComparison').textContent")).includes('48 → 10'));
   await js("document.getElementById('waterPanel').close()");
   await click('journalBtn');assert((await js("document.getElementById('journalList').innerText")).includes('Glacierthroat water-budget analogue'));await js("document.getElementById('journalPanel').close()");
   await cmd('Page.reload');await wait("document.getElementById('waterPriority')?.options.length===3 && document.getElementById('coord').textContent.includes('meters')");
   await wait("JSON.parse(document.getElementById('world').dataset.waterGeometry||'[]').length===5");assertGeometry(await geometry(),[110,0,10,0,0]);
   await click('enter');await goto('Glacierthroat',54,42);await click('settingsBtn');await js("document.getElementById('calm').checked||document.getElementById('calm').click()");await js("document.getElementById('settingsPanel').close()");
   await click('interact');await input('waterPhase','-50');await click('waterWitnessRun');
   assert.equal(await js("document.getElementById('waterWitnessPhase').textContent"),'INVENTORY ACCOUNTED');
   await wait("JSON.parse(document.getElementById('world').dataset.waterGeometry||'[]')[0]===60");
   assertGeometry(await geometry(),[60,12,12,16,20]);assert.equal(await js("document.getElementById('waterWitnessDelivery').textContent"),'48 / 48');
   await screenshot('water-gallery-restored');await click('waterWitnessRecord');await click('waterWitnessConsole');
   await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await cmd('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});await sleep(200);
   const overflow=await js("({document:document.documentElement.scrollWidth,viewport:innerWidth,dialog:document.getElementById('waterPanel').scrollWidth,dialogClient:document.getElementById('waterPanel').clientWidth})");
   assert(overflow.document<=overflow.viewport+1);assert(overflow.dialog<=overflow.dialogClient+1);await screenshot('water-console-mobile');
   await click('waterReset');await wait("JSON.parse(document.getElementById('world').dataset.waterGeometry||'[]')[0]===60");assertGeometry(await geometry(),[60,12,12,16,20]);
   await click('waterRecord');await js("document.getElementById('waterPanel').close()");await click('journalBtn');assert((await js("document.getElementById('journalList').innerText")).includes('Test bed reset'));await js("document.getElementById('journalPanel').close()");
   assert.equal(exceptions.length,0,exceptions.join(' '));assert.equal(errors.length,0,errors.join(' '));assert(!requests.some(r=>r.status===404&&!String(r.path).includes('favicon')));
   console.log(JSON.stringify({mode,status:'PASS',sampleCount:samples.length,initial:[60,12,12,16,20],frozen:[110,0,10,0,0],restored:[60,12,12,16,20],allSamplesConserved:true,overflow,verified:['archive route','8m gallery','animated volume geometry','closed inventory','service shortfall','journal and comparison','persisted water state','calm-mode thaw','mobile dialog','reset'],exceptions,errors,logs},null,2));
 } else if(mode==='mouse-lock'){
   await click('enter');
   const player=()=>js("JSON.parse(document.getElementById('world').dataset.player||'{}')");
   await cmd('Input.dispatchMouseEvent',{type:'mousePressed',x:640,y:360,button:'left',buttons:1,clickCount:1});
   await cmd('Input.dispatchMouseEvent',{type:'mouseReleased',x:640,y:360,button:'left',buttons:0,clickCount:1});
   await sleep(700);
   const locked=await js("document.pointerLockElement===document.getElementById('world')");
   if(locked){
     const yaw=(await player()).yaw;
     await cmd('Input.dispatchMouseEvent',{type:'mouseMoved',x:680,y:360,buttons:0});
     await wait("Math.abs(JSON.parse(document.getElementById('world').dataset.player).yaw-"+yaw+")>.02",4000);
     await js("document.exitPointerLock()");
     await wait("document.pointerLockElement===null");
   }
   assert.equal(exceptions.length,0,exceptions.join(' '));assert.equal(errors.length,0,errors.join(' '));
   console.log(JSON.stringify({mode,status:locked?'PASS':'POINTER_LOCK_UNAVAILABLE',locked,exceptions,errors,logs},null,2));
 } else if(mode==='controls'){
   await click('enter');await click('recoverBtn');
   const player=()=>js("JSON.parse(document.getElementById('world').dataset.player||'{}')");
   const waitP=expr=>wait("(()=>{const p=JSON.parse(document.getElementById('world').dataset.player||'{}');return "+expr+"})()",12000);
   const tap=async(k,c)=>{await key('keyDown',k,c);await key('keyUp',k,c)};
   const recover=async()=>{await click('recoverBtn');await waitP("p.x===0&&p.z===271&&p.grounded")};
   await key('keyDown','ArrowUp','ArrowUp');await waitP("p.z<266&&Math.abs(p.vz)>=9");await key('keyUp','ArrowUp','ArrowUp');await waitP("Math.hypot(p.vx,p.vz)<.1");assert(Math.abs((await player()).yaw)<.001);
   await key('keyDown','w','KeyW');await key('keyDown','Shift','ShiftLeft');await waitP("Math.hypot(p.vx,p.vz)>47");const sprint=Math.hypot((await player()).vx,(await player()).vz);await key('keyUp','Shift','ShiftLeft');await waitP("Math.abs(p.vz+10)<.1");await key('keyUp','w','KeyW');
   await recover();await key('keyDown','ArrowRight','ArrowRight');await waitP("p.x>3");await key('keyUp','ArrowRight','ArrowRight');assert(Math.abs((await player()).yaw)<.001);
   await key('keyDown','q','KeyQ');await waitP("p.yaw>.2");await key('keyUp','q','KeyQ');await key('keyDown','e','KeyE');await waitP("p.yaw<0");await key('keyUp','e','KeyE');
   await recover();await tap(' ','Space');await waitP("!p.grounded&&p.y>.15");await tap(' ','Space');await waitP("p.airJumps===1&&!p.grounded");await tap(' ','Space');await waitP("p.grounded&&p.airJumps===0");
   await key('keyDown',' ','Space');await waitP("!p.grounded");await waitP("p.grounded");await sleep(500);assert((await player()).grounded);await key('keyUp',' ','Space');
   await recover();await key('keyDown','ArrowRight','ArrowRight');await waitP("p.x>=6");await key('keyUp','ArrowRight','ArrowRight');await waitP("Math.abs(p.vx)<.1");await key('keyDown','w','KeyW');await waitP("p.flight");await key('keyUp','w','KeyW');await waitP("p.y>.7");await screenshot('control-flight-launch');
   const low=(await player()).y;await key('keyDown',' ','Space');await waitP("p.y>"+(low+6));await key('keyUp',' ','Space');await screenshot('control-flight-high');
   await key('keyDown','PageUp','PageUp');await waitP("p.pitch>.5");await key('keyUp','PageUp','PageUp');const high=(await player()).y;await key('keyDown','w','KeyW');await waitP("p.y>"+(high+2));await key('keyUp','w','KeyW');
   await key('keyDown','Control','ControlLeft');await waitP("p.grounded&&!p.flight");await key('keyUp','Control','ControlLeft');await sleep(400);assert(!(await player()).flight);
   await recover();await tap('m','KeyM');assert(await js("document.getElementById('mapPanel').open"));await js("document.getElementById('mapPanel').close()");await sleep(150);await tap('j','KeyJ');assert(await js("document.getElementById('journalPanel').open"));await js("document.getElementById('journalPanel').close()");
   await cmd('Input.dispatchMouseEvent',{type:'mousePressed',x:640,y:360,button:'left',buttons:1,clickCount:1});await cmd('Input.dispatchMouseEvent',{type:'mouseMoved',x:700,y:375,button:'left',buttons:1});await cmd('Input.dispatchMouseEvent',{type:'mouseReleased',x:700,y:375,button:'left',buttons:0,clickCount:1});await waitP("Math.abs(p.yaw)>.05");
   await recover();await click('settingsBtn');await js("document.getElementById('touchEnabled').checked||document.getElementById('touchEnabled').click()");await js("document.getElementById('settingsPanel').close()");
   await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await cmd('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});await sleep(200);
   const point=await js("(()=>{const b=document.querySelector('[data-action=forward]').getBoundingClientRect();return{x:b.x+b.width/2,y:b.y+b.height/2}})()");
   await cmd('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...point,id:1}]});await waitP("p.z<268");await cmd('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await waitP("Math.abs(p.vz)<.1");
   assert.equal(exceptions.length,0,exceptions.join(' '));assert.equal(errors.length,0,errors.join(' '));console.log(JSON.stringify({mode,status:'PASS',sprint,verified:['arrow keys translate','shift sprint 48','release shift restores walk','Q/E yaw','Space double jump','held Space no auto jump','automatic pad launch','Space ascent','pitch-directed flight','Ctrl landing','map and journal keys','drag look','emulated touch movement'],exceptions,errors,logs},null,2));
 } else if(mode.startsWith('survey-')){
   await click('enter');await screenshot('arrival-day');
   const all=[['Magma Pleuron',-58,-210],['Fault-Tongue',58,-210],['Cloudmaw',-54,-126],['Vortenbray',54,-126],['Verdgorge',-54,-42],['Terragullet',54,-42],['Abyssoriel',-54,42],['Glacierthroat',54,42],['Gridsaint',-54,126],['Spiremolt',58,126],['Lyriboris',-54,210],['Lexiclast',54,210]];
   const groups={'survey-a':all.slice(0,3),'survey-b':all.slice(3,6),'survey-c':all.slice(6,9),'survey-d':all.slice(9,12)};const part=groups[mode];assert(part,'Unknown survey group');
   const order=[...part].sort((a,b)=>b[2]-a[2]);
   const arrived=[];
   for(const [name,x,z] of order){
    await goto(name,x,z);await screenshot('bay-'+name.toLowerCase().replaceAll(' ','-'));
    await click('interact');
    if(name==='Gridsaint'){assert(await js("document.getElementById('labPanel').open"));await js("document.getElementById('labPanel').close()");}
    else if(name==='Glacierthroat'){assert(await js("document.getElementById('waterPanel').open"));await js("document.getElementById('waterPanel').close()");}
    else if(name==='Abyssoriel'){assert(await js("document.getElementById('sonarPanel').open"));await js("document.getElementById('sonarPanel').close()");}
    else if(name==='Verdgorge'){assert(await js("document.getElementById('forestPanel').open"));await js("document.getElementById('forestPanel').close()");}
    else if(name==='Magma Pleuron'){assert(await js("document.getElementById('geoPanel').open"));await js("document.getElementById('geoPanel').close()");}
    else if(name==='Lexiclast'){assert(await js("document.getElementById('grammarPanel').open"));await js("document.getElementById('grammarPanel').close()");}
    else if(name==='Lyriboris'){assert(await js("document.getElementById('signalPanel').open"));await js("document.getElementById('signalPanel').close()");}
    else if(name==='Spiremolt'){assert(await js("document.getElementById('cityPanel').open"));await js("document.getElementById('cityPanel').close()");}
    else if(name==='Terragullet'){assert(await js("document.getElementById('earthPanel').open"));await js("document.getElementById('earthPanel').close()");}
    else if(name==='Vortenbray'){assert(await js("document.getElementById('airPanel').open"));await js("document.getElementById('airPanel').close()");}
    else if(name==='Cloudmaw'){assert(await js("document.getElementById('cloudPanel').open"));await js("document.getElementById('cloudPanel').close()");}
    else if(name==='Fault-Tongue'){assert(await js("document.getElementById('resPanel').open"));await js("document.getElementById('resPanel').close()");}
    else{assert(await js("document.getElementById('surveyPanel').open"));assert((await js("document.getElementById('surveyBody').innerText")).toLowerCase().includes('access boundary'));await click('surveyRecord');}
   // Capture the real render at every precinct; verify assignment survives reload.
    await click('photoBtn');
    const photo=await js("JSON.parse(localStorage.getItem('draxis.v1')).photos["+JSON.stringify(await js("[...document.querySelectorAll('#mapSites button')].find(b=>b.textContent.includes("+JSON.stringify(name)+")).textContent.slice(0,3)"))+"]");
    assert(photo?.image.startsWith('data:image/jpeg;base64,/9j/'),'Missing rendered contact print for '+name);
    arrived.push({name,position:await coords()});
   }
   assert.equal(exceptions.length,0,exceptions.join('\n'));assert.equal(errors.length,0,errors.join('\n'));
   await click('journalBtn');await click('journalGallery');assert.equal(await js("document.getElementById('galleryCount').textContent"),'3 / 12 precinct assignments captured');await screenshot(mode+'-gallery');await js("document.getElementById('galleryPanel').close()");await click('mapBtn');await click('mapSpecimens');assert.equal(await js("document.querySelectorAll('#specimenList button').length"),58);await input('specimenSearch','lexiclast');assert.equal(await js("document.querySelectorAll('#specimenList button').length"),1);await js("document.querySelector('#specimenList button').click()");assert((await js("document.getElementById('specimenDetail').textContent")).includes('Living specimen: unavailable'));await screenshot(mode+'-register');await cmd('Page.reload');await wait("document.getElementById('specimenFamily')?.options.length===9");await click('enter');await click('journalBtn');await click('journalGallery');assert.equal(await js("document.getElementById('galleryCount').textContent"),'3 / 12 precinct assignments captured');await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await sleep(250);assert(await js("document.getElementById('galleryPanel').scrollWidth<=document.getElementById('galleryPanel').clientWidth+1"));assert.equal(exceptions.length,0);assert.equal(errors.length,0);
   console.log(JSON.stringify({mode,status:'PASS',arrived,photos:3,registry:58,render:await js("JSON.parse(document.getElementById('world').dataset.render||'{}')"),exceptions,errors,logs},null,2));
 } else if(mode==='gridsaint'){
   // Representative habitat (Phase 2): creature presence, live network coupling, signature encounter,
   // close-observation gantry and acknowledgment, all through the real UI, input and physics.
   const gs=async()=>JSON.parse(await js("document.getElementById('world').dataset.gridsaint"));
   const pos=()=>js("window.__draxisQA.position()");
   const walk=async(x,z)=>{await js(`window.__draxisQA.walkTo(${x},${z})`);await wait("!window.__draxisQA.walking",65000);return pos();};
   await click('enter');await goto('Gridsaint',-54,126);await sleep(800);
   let g=await gs();assert(g.inView,'Gridsaint visible from the civic gallery');assert(g.links>0,'grid diagram carries the live network links');assert(g.lit>0&&g.arcsFired>=g.lit,'initial districts energised through Gridsaint');assert(g.power>.5);
   await screenshot('gridsaint-gallery');
   await key('keyDown','PageUp','PageUp');await sleep(260);await key('keyUp','PageUp','PageUp');await sleep(300);await screenshot('gridsaint-gallery-up');
   await key('keyDown','PageDown','PageDown');await sleep(260);await key('keyUp','PageDown','PageDown');
   const arcsBefore=g.arcsFired;
   await click('interact');await wait("document.getElementById('labPanel').open");await wait("!document.getElementById('witnessTransfer').disabled");
   await click('witnessTransfer');await wait("document.getElementById('witnessPhase').textContent==='FEEDER ISOLATED'");
   // The QA dataset refreshes once per rendered frame; wait for the frame that reflects the isolation.
   await wait("JSON.parse(document.getElementById('world').dataset.gridsaint).lit===0",1500);
   await sleep(1100);g=await gs();assert(g.lit<=1&&g.power<.75,'blackout dims Gridsaint: '+JSON.stringify(g));const darkPower=g.power;
   await sleep(2600);await screenshot('gridsaint-restoring');
   await wait("document.getElementById('witnessPhase').textContent==='TRANSFER COMPLETE'",40000);await sleep(2500);
   g=await gs();assert(g.lit>0&&g.arcsFired-arcsBefore>=g.lit,'each relit district received an arc: '+(g.arcsFired-arcsBefore)+' arcs for '+g.lit+' districts');assert(g.power>darkPower+.2,'Gridsaint brightens with the restored city');
   const restored={lit:g.lit,arcs:g.arcsFired-arcsBefore,darkPower,power:g.power};
   await click('dismissWitness');
   let p=await walk(-55,143.5);assert(Math.abs(p.y-12)<.05&&p.z>141,'gantry landing reached at 12 m: '+JSON.stringify(p));
   p=await walk(-121,144);assert(p.x<-115&&Math.abs(p.y-12)<.05,'gantry walked to its far end: '+JSON.stringify(p));
   p=await walk(-140,144);assert(p.x>=-124.6,'gantry end bounds the visitor: '+JSON.stringify(p));
   await sleep(5000);g=await gs();assert(g.acknowledge>.4,'Gridsaint acknowledges a close visitor: '+g.acknowledge);
   await key('keyDown','PageUp','PageUp');await sleep(900);await key('keyUp','PageUp','PageUp');await sleep(400);await screenshot('gridsaint-gantry');
   assert.equal(exceptions.length,0,exceptions.join('\n'));assert.equal(errors.length,0,errors.join('\n'));
   console.log(JSON.stringify({mode,status:'PASS',restored,gantryEnd:p,acknowledge:g.acknowledge,exceptions,errors},null,2));
 } else if(mode==='perf'){
   await click('enter');await sleep(400);
   const arrival=await collectFrames();await screenshot('perf-'+(process.env.DRAXIS_TAG||'current')+'-arrival');
   await goto('Gridsaint',-54,126);await sleep(400);const city=await collectFrames();await screenshot('perf-'+(process.env.DRAXIS_TAG||'current')+'-city');
   assert.equal(exceptions.length,0,exceptions.join('\n'));assert.equal(errors.length,0,errors.join('\n'));
   console.log(JSON.stringify({mode,status:'PASS',tag:process.env.DRAXIS_TAG||'current',arrival,city,exceptions,errors,logs},null,2));
 } else if(mode==='witness'){
   await click('enter');
   await click('mapBtn');await click('archiveBtn');assert(await js("document.getElementById('archivePanel').open"));await screenshot('archive-plate');
   await click('archiveCity');await wait("document.getElementById('coord').textContent.startsWith('-54 E / -126 N')",25000);await sleep(250);
   await click('interact');assert(await js("document.getElementById('labPanel').open"));assert(await js("!document.getElementById('witnessTransfer').disabled"));
   await input('capacity','36');await click('witnessTransfer');
   assert(await js("!document.getElementById('witness').hidden && !document.getElementById('labPanel').open"));
   assert.equal(await js("document.getElementById('witnessCount').textContent"),'0 / 12');
   await screenshot('witness-dark');
   await wait("document.getElementById('witnessPhase').textContent==='TRANSFER COMPLETE'",18000);
   const final=await js("document.getElementById('witnessCount').textContent");
   assert.notEqual(final,'0 / 12');assert(await js("document.getElementById('witnessDetail').textContent.includes('Unserved')"));await screenshot('witness-restored');
   await click('witnessRecord');assert(await js("document.getElementById('witnessRecord').disabled"));
   await click('witnessConsole');assert(await js("document.getElementById('labPanel').open"));assert.equal(await js("document.getElementById('capacity').value"),'36');
   await click('compare');assert(await js("!document.getElementById('comparison').hidden"));await js("document.getElementById('labPanel').close()");
   await click('settingsBtn');await js("document.getElementById('calm').click()");await js("document.getElementById('settingsPanel').close()");
   await click('interact');await click('witnessTransfer');assert.equal(await js("document.getElementById('witnessPhase').textContent"),'TRANSFER COMPLETE');
   await click('dismissWitness');await click('journalBtn');assert((await js("document.getElementById('journalList').innerText")).includes('Civic transfer witness'));await js("document.getElementById('journalPanel').close()");
   await cmd('Page.reload');await wait("document.getElementById('district')?.options.length===12 && document.getElementById('coord').textContent.includes('meters')");await click('enter');await click('journalBtn');assert((await js("document.getElementById('journalList').innerText")).includes('Civic transfer witness'));await js("document.getElementById('journalPanel').close()");
   assert.equal(exceptions.length,0,exceptions.join('\n'));assert.equal(errors.length,0,errors.join('\n'));console.log(JSON.stringify({mode,status:'PASS',final,verified:['archive access and route','actual city blackout','sequential restoration','unserved service evidence','journal and reload','calm-mode immediate transfer'],exceptions,errors,logs},null,2));
 } else {
 await click('enter');const start=await js("document.getElementById('coord').textContent");await key('keyDown','w','KeyW');await sleep(650);await key('keyUp','w','KeyW');await wait("document.getElementById('coord').textContent!=="+JSON.stringify(start));
 await click('mapBtn');assert.equal(await js("document.querySelectorAll('#mapSites button').length"),12);await js("[...document.querySelectorAll('#mapSites button')].find(b=>b.textContent.includes('Gridsaint')).click()");await wait("document.getElementById('coord').textContent.startsWith('-54 E') && document.getElementById('interact').textContent==='Open electrical lab'",22000);
 const pos=await js("document.getElementById('coord').textContent");await sleep(250);
 let shot=await cmd('Page.captureScreenshot',{format:'jpeg',quality:68});await writeFile(resolve('.browser-city.jpg'),Buffer.from(shot.data,'base64'));
 await click('interact');assert(await js("document.getElementById('labPanel').open"));
 const prior=await js("document.getElementById('labStats').innerText");await input('capacity','12');assert.notEqual(await js("document.getElementById('labStats').innerText"),prior);
 await click('route');await wait("document.getElementById('labStatus').textContent.includes('stable')",8000);assert((await js("document.getElementById('labStats').innerText")).includes('South'));
 await click('compare');assert(await js("!document.getElementById('comparison').hidden"));await click('record');
 await js("document.getElementById('labPanel').close()");await click('journalBtn');assert((await js("document.getElementById('journalList').innerText")).includes('Gridsaint'));await js("document.getElementById('journalPanel').close()");
 await click('settingsBtn');await input('lighting','night','change');await js("document.getElementById('calm').click()");await js("document.getElementById('settingsPanel').close()");
 await cmd('Page.reload');await wait("document.getElementById('district')?.options.length===12 && document.getElementById('coord').textContent.includes('meters')");assert((await js("document.getElementById('labStats').textContent")).includes('South'));assert.equal(await js("document.getElementById('capacity').value"),'12');await click('enter');await click('journalBtn');assert((await js("document.getElementById('journalList').innerText")).includes('Gridsaint'));await js("document.getElementById('journalPanel').close()");await click('settingsBtn');assert.equal(await js("document.getElementById('lighting').value"),'night');assert(await js("document.getElementById('calm').checked"));await js("document.getElementById('settingsPanel').close()");
 await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await cmd('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});await click('mapBtn');await sleep(150);const overflow=await js("({document:document.documentElement.scrollWidth,viewport:innerWidth,dialog:document.getElementById('mapPanel').scrollWidth,dialogClient:document.getElementById('mapPanel').clientWidth})");assert(overflow.document<=overflow.viewport+1);assert(overflow.dialog<=overflow.dialogClient+1);await js("document.getElementById('mapPanel').close()");await click('settingsBtn');await js("document.getElementById('touchEnabled').checked || document.getElementById('touchEnabled').click()");await js("document.getElementById('settingsPanel').close()");assert(await js("getComputedStyle(document.getElementById('touch')).display==='flex'"));
 shot=await cmd('Page.captureScreenshot',{format:'jpeg',quality:60});await writeFile(resolve('.browser-mobile.jpg'),Buffer.from(shot.data,'base64'));
 assert.equal(exceptions.length,0,exceptions.join('\n'));assert.equal(errors.length,0,errors.join('\n'));assert(!requests.some(r=>r.status===404&&!String(r.path).includes('favicon')),JSON.stringify(requests));
 console.log(JSON.stringify({status:'PASS',base,renderer,position:pos,desktop:'1280x800',mobileViewport:'390x844 emulated',overflow,exceptions,errors,logs:logs.slice(0,8),httpRequests:requests.length,verified:['keyboard travel','12 map destinations','continuous guided walk to Gridsaint','network capacity and reconfiguration','comparison','journal reload','lighting and calm reload','touch controls visible','subpath assets']},null,2));
 }
}finally{ws?.close();proc.kill('SIGTERM');await new Promise(r=>server.close(r));await sleep(500);try{await rm(profile,{recursive:true,force:true})}catch{}}
