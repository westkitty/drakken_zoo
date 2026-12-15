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
const proc=spawn(executable,['--headless=new','--no-first-run','--disable-background-networking','--disable-component-update','--disable-default-apps','--disable-extensions','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe']});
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
 const renderer=await js("!document.getElementById('fallback').hidden ? 'fallback' : 'webgl'");assert.equal(renderer,'webgl');
 const evidenceDir=resolve('.local-uplift-evidence');await mkdir(evidenceDir,{recursive:true});
 const screenshot=async(name,quality=66)=>{const shot=await cmd('Page.captureScreenshot',{format:'jpeg',quality});await writeFile(join(evidenceDir,name+'.jpg'),Buffer.from(shot.data,'base64'));};
 const collectFrames=()=>js(`new Promise(resolve=>{let last=0;const values=[];function frame(t){if(last)values.push(t-last);last=t;if(values.length<30)requestAnimationFrame(frame);else{values.sort((a,b)=>a-b);resolve({medianMs:Math.round(values[15]*100)/100,p95Ms:Math.round(values[28]*100)/100,maxMs:Math.round(values.at(-1)*100)/100,render:JSON.parse(document.getElementById('world').dataset.render||'{}')});}}requestAnimationFrame(frame);})`);
 const coords=()=>js("document.getElementById('coord').textContent");
 const goto=async(name,x,z)=>{await click('mapBtn');await js("[...document.querySelectorAll('#mapSites button')].find(b=>b.textContent.includes("+JSON.stringify(name)+")).click()");await wait("document.getElementById('coord').textContent.startsWith("+JSON.stringify(x+' E / '+(-z)+' N')+")",30000);await sleep(300);return coords();};
 if(mode==='mouse-lock'){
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
   const all=[['Magma Pleuron',-54,-210],['Fault-Tongue',54,-210],['Cloudmaw',-54,-126],['Vortenbray',54,-126],['Verdgorge',-54,-42],['Terragullet',54,-42],['Abyssoriel',-54,42],['Glacierthroat',54,42],['Gridsaint',-54,126],['Spiremolt',54,126],['Lyriboris',-54,210],['Lexiclast',54,210]];
   const groups={'survey-a':all.slice(0,3),'survey-b':all.slice(3,6),'survey-c':all.slice(6,9),'survey-d':all.slice(9,12)};const part=groups[mode];assert(part,'Unknown survey group');
   const order=[...part].sort((a,b)=>b[2]-a[2]);
   const arrived=[];
   for(const [name,x,z] of order){
    await goto(name,x,z);await screenshot('bay-'+name.toLowerCase().replaceAll(' ','-'));
    await click('interact');
    if(name==='Gridsaint'){assert(await js("document.getElementById('labPanel').open"));await js("document.getElementById('labPanel').close()");}
    else{assert(await js("document.getElementById('surveyPanel').open"));assert((await js("document.getElementById('surveyBody').innerText")).toLowerCase().includes('access boundary'));await click('surveyRecord');}
    arrived.push({name,position:await coords()});
   }
   assert.equal(exceptions.length,0,exceptions.join('\n'));assert.equal(errors.length,0,errors.join('\n'));
   console.log(JSON.stringify({mode,status:'PASS',arrived,render:await js("JSON.parse(document.getElementById('world').dataset.render||'{}')"),exceptions,errors,logs},null,2));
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
