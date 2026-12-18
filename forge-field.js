// Native DRAXIS field studies adapted from DEX//FORGE synthetic vector work.
const water="#0d6c83", aqua="#8eedeb", bright="#9bf2bb", brass="#e9a858", rock="#394953";
const rect=(x,y,w,h,fill,stroke='none',r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`;
const path=(d,fill='none',stroke='none',w=1,extra='')=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const oval=(x,y,rx,ry,fill,stroke='none')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}"/>`;
const label=(x,y,s,cls='')=>`<text x="${x}" y="${y}" class="${cls}">${s}</text>`;
const group=(x,y,contents,scale=1,extra='')=>`<g transform="translate(${x} ${y}) scale(${scale})" ${extra}>${contents}</g>`;
const items=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const svg=(id,c,name,freeze=false)=>`<svg viewBox="0 0 720 340" role="img" aria-label="${name}" class="${freeze?'freeze':''}"><defs><linearGradient id="bg${id}" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#10292f"/><stop offset="1" stop-color="#0c121b"/></linearGradient><radialGradient id="shine${id}"><stop stop-color="#78dfbd" stop-opacity=".47"/><stop offset="1" stop-color="#78dfbd" stop-opacity="0"/></radialGradient><linearGradient id="water${id}" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#126976"/><stop offset="1" stop-color="#071a2a"/></linearGradient></defs>${rect(0,0,720,340,'url(#bg'+id+')')}${c}</svg>`;
const person=(x,y,k=1,fill='#f3d6a1')=>group(x,y,oval(0,-29,4,4,fill)+path('M0 -24 v12 M0 -20 l-7 8 M0 -20 l7 7 M0 -12 l-6 12 M0 -12 l6 12','none',fill,3),k);
const stars=(n=40)=>items(n,i=>oval((i*149+37)%690+15,(i*67+11)%190+9,i%5===0?1.7:.7,i%5===0?1.7:.7,i%6===0?'#e9cb8b':'#46616b'));
const floor=(y=264)=>path('M0 '+y+' H720 V340 H0Z','#172930')+items(8,i=>path('M'+i*104+' 340 L'+(265+i*27)+' '+y,'none','#2d4851'))+items(4,i=>path('M0 '+(y+i*17)+'H720','none','#2d4851'));
const dragon=path('M118 265Q119 221 161 214 Q193 135 261 125 Q195 95 141 28 Q243 10 373 157 Q403 181 457 153 Q486 141 493 95 L515 51 528 85 Q556 83 564 102 L602 121 563 143 Q540 185 481 213 Q468 233 473 264 H420 Q410 247 422 223 L338 238 Q310 254 331 264 H281 Q260 252 268 227 Q207 256 117 273 Q53 292 28 271 Q79 285 118 265Z','#72594b','#ffbf88',2)+path('M184 40Q282 54 365 160 M216 67Q267 94 300 152 M320 178 Q389 199 488 167 M486 168 Q513 146 525 128 M552 129l24 -4 M358 217 Q407 201 457 194','none','#d98f65',2)+oval(550,105,4,3,'#ffdb82');
const galleryArt=(y,p)=> floor(268)+path('M14 257L124 74H603L709 263 M124 74H603 M124 74V259 M603 74V259','none','#739295',2)+items(3,i=>rect(159+i*153,117,106,95,['#823f55','#475a83','#618876'][i],'#d2bd8c',4)+path('M'+(165+i*153)+' 203q39 -69 94 -24','none','#f0d58c',4)+oval(189+i*153,145,9,9,'#eec69d'))+path('M28 '+y+'H695','none','#bffade',2,'stroke-dasharray="7 7"')+person(92,301,2.3)+oval(92,y,6,6,bright)+label(24,31,'EYE LINE / '+(p?'1.17 M SEATED':'1.63 M STANDING'))+label(480,y-14,'CAMERA HORIZON','micro');
const hatchArt=open=>floor(277)+rect(92,43,537,247,'#293a42','#608289',14)+path('M101 56H616 M101 270H616 M137 49v227 m27 -227v227 m420 -227v227 m-27 -227v227','none','#405b62',2)+rect(233,62,262,226,'#15262d','#a8bd9e',10)+rect(244,78,239,201,open?'#0b161d':'#465865','#8da597',4)+(open?path('M245 271L304 150H430L481 271Z','#233b3f','#74a094',2)+path('M305 151V109H430V151 M246 270H482 M264 235H459 M286 196H446','none','#63817c',2)+rect(328,122,81,8,'#acf2ca')+path('M245 81L160 119V260L245 277Z','#516776','#9cb3ad',3)+oval(178,186,8,5,'#d1b591'):path('M254 94L466 261 M465 94L255 261','none','#677985',9)+rect(373,169,71,12,'#d1b591','#8e704d',4))+oval(514,106,7,7,open?'#93ffca':'#f1a077')+label(22,30,open?'SERVICE HATCH / OPEN':'SERVICE HATCH / CLOSED')+label(274,316,open?'PASSAGE CLEAR':'PASSAGE BLOCKED','micro');
const diorama=(scan,id)=>rect(0,0,720,340,'url(#water'+id+')')+oval(463,170,281,175,'url(#shine'+id+')')+items(28,i=>oval((i*88+15)%711,(i*41+7)%250,i%5===0?3:1.2,i%5===0?3:1.2,'#6f9d9d'))+path('M0 285 Q122 205 204 262 Q340 227 419 284 Q523 230 720 260V340H0Z','#142b37')+path('M160 299 L176 224 193 292 226 228 231 299 M514 301 L536 244 541 297 572 266 582 309','none','#48746c',5)+group(440,149,silhouette('whale','#315e72','#77abba'),1.6)+group(238,204,silhouette('ray','#679b9d','#8ac2bc'),1)+group(580,241,silhouette('turtle','#548b91','#9ac9ba'),.63)+(scan?rect(308,99,271,103,'#70e7d923','#96faf2',8)+path('M313 151 H575','none',bright,3,'class="scanline"')+label(330,92,'SCAN · CETACEAN'):'')+label(21,31,'DEEPWATER / '+(scan?'TARGET ACQUIRED':'OBSERVATION'));
const silhouette=(type,fill,stroke='none')=>{
  const whale='M-69 3 Q-48 5 -58 -16 Q-12 -34 40 -19 Q66 -12 76 1 Q70 20 32 22 Q11 20 5 14 Q-2 26 -24 30 Q-18 18 -15 10 Q-41 17 -57 5 Q-70 12 -88 5 Q-79 -1 -69 3Z';
  return type==='whale'?path(whale,fill,stroke,1.5)+oval(55,-1,2,2,'#0b454f') :
  type==='turtle'?oval(-5,1,32,17,fill,stroke)+oval(36,-2,12,8,fill,stroke)+path('M-11 -10 Q-22 -42 -34 -29 Q-36 -16 -23 -5 M-8 10 Q-10 40 -30 32 Q-41 24 -20 10 M-24 1 L-46 10 L-37 1 M11 -10 L20 -3 L10 8 L-4 8 L-11 -1 L-4 -9 Z',fill,stroke,2)+oval(39,-4,1.5,1.5,'#123b4c'):
  path('M-69 6 Q-19 3 -11 -13 Q0 -23 11 -13 Q19 3 69 6 Q31 18 13 10 Q9 22 4 25 Q0 42 -21 37 Q-5 39 -8 24 Q-14 18 -13 10 Q-31 18 -69 6Z',fill,stroke,2);
};

const config = new Map([[11,['Titan Measuring Court','Compare a 1.75 m human and a 16 m tractor-trailer to the same titan. The camera scale stays fixed.','Human scale','Trailer scale','Both references']],[12,['Containment Cutaway','Peel back the side of an exhibit to inspect the habitat, visitor gallery, and containment layers.','Outer shell','Visitor cutaway','Full cross-section']],[16,['Deepwater Survey','Scan the whale in this stylized cross-section. Pause the scan if you prefer a still image.','Toggle scan','Pause motion']],[19,['Seated / Standing Gallery','Compare two eye heights for the same artwork. The drawn eye line and camera-height readout change.','Seated view','Standing view']],[20,['Service Hatch','Open the hatch to expose the tunnel and clear passage. Close it to block a test attempt.','Toggle hatch','Test passage','Reset']]]);
export function stepStudy(id,s,k){
 if(!Number.isInteger(k)||k<0||k>=((config.get(id)?.length||2)-2))return s;
 switch(id){
 case 11:case 12:return k;
 case 16:return k===0?[!s[0],s[1]]:[s[0],!s[1]];
 case 19:return Boolean(k);
 case 20:return k===0?[!s[0],null]:k===1?[s[0],s[0]]:[false,null];
 }
 return s;
}
export function drawStudy(id,s,calm=false){
 const title=config.get(id)[0];let g,msg,pressed=[],freeze=false;
 switch(id){
case 11:
g=stars(20)+floor()+dragon+path('M35 57 V265 M35 57H102 M35 265H102','none','#a5ddcc',2)+label(44,73,'32 M')+label(44,100,'TITAN HEIGHT','micro')+
(s!==1?person(601,268,.35)+path('M602 255L624 227H681','none','#f2c588',1)+label(615,222,'1.75 M','micro'):'')+
(s!==0?group(492,277,rect(0,-17,83,17,'#d9c297','#543a29',2)+rect(83,-15,21,15,'#b88260','#543a29',3)+oval(14,0,4,4,'#141b27')+oval(70,0,4,4,'#141b27')+oval(96,0,4,4,'#141b27')+label(14,25,'16 M LONG','micro')):'')+label(19,34,'DRAXIS / SCALE STUDY');
msg=['Human: 1.75 m tall. Titan: 32 m high at the crown.','Tractor-trailer: 16 m long. Titan: 32 m high at the crown.','Same scale: 1.75 m human, 16 m trailer, 32 m titan.'][s];pressed=[s===0,s===1,s===2];break;
case 12:
g=floor()+path('M50 238L90 73H617L675 238Z','#344a51','#86a4a3',4)+path('M91 79H605 L647 222H70Z',s?'#1a3037':'#536367','#9ab2aa',2)+(s?group(178,127,dragon,.33)+path('M99 202H625 L582 94H139Z','none','#6dcbaf',2,'stroke-dasharray="7 6"')+label(135,115,'HABITAT','micro')+rect(111,205,493,26,'#704e44','#cba177',3)+person(174,224,.6)+person(190,224,.56)+label(201,225,'VISITOR GALLERY','micro'):'')+(s===2?path('M46 246H680 L660 276H63Z','#453958','#e8a5da',4)+label(331,269,'ISOLATED SERVICE SPINE','micro')+path('M612 81L671 234','none','#ffd590',6)+label(429,112,'SECONDARY SHELL','micro'):'')+label(24,33,'CONTAINMENT / '+['OUTER SHELL','VISITOR CUTAWAY','FULL CROSS-SECTION'][s]);msg=['Solid exterior shell. Peel it away to inspect the interior.','Visitor gallery revealed below the habitat boundary.','Secondary shell and isolated service spine revealed.'][s];pressed=[s===0,s===1,s===2];break;
case 16:g=diorama(s[0],id);pressed=s;freeze=s[1];msg=(s[0]?'Scan acquired: whale, a cetacean. Manta and turtle remain visible.':'Passive observation: whale, manta, and turtle silhouettes.')+(s[1]?' Motion paused.':'');break;
case 19:g=galleryArt(s?171:206,!s);msg=s?'Standing eye height: 1.63 m.':'Seated eye height: 1.17 m.';pressed=[!s,s];break;
case 20:g=hatchArt(s[0]);msg=s[0]?'Hatch open; passage clear.':'Hatch closed; passage blocked.';msg+=s[1]===null?'':s[1]?' Test crossed the threshold.':' Test stopped at the closed hatch.';pressed=[s[0]];break;

 }
 return {markup:svg(id,g,title+': '+msg,freeze||calm),msg,pressed};
}
const start=new Map([[11,2],[12,0],[16,[false,false]],[19,false],[20,[false,null]]]);
export function createForgeFieldPanel({dialog,list,openPanel,calm}){
 const status=dialog.querySelector('.forge-status'), picture=dialog.querySelector('.forge-picture'), controls=dialog.querySelector('.forge-controls');
 const title=dialog.querySelector('h2'), desc=dialog.querySelector('.forge-desc');
 const state=new Map(start);let active=11;let buttons=[];
 const refresh=()=>{
  const result=drawStudy(active,state.get(active),calm());
  picture.innerHTML=result.markup;
  status.textContent=result.msg;
  buttons.forEach((b,k)=>{if(typeof result.pressed[k]==='boolean')b.setAttribute('aria-pressed',result.pressed[k]);else b.removeAttribute('aria-pressed');});
 };
 function button(label,action){
  const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=action;return b;
 }
 function open(id){
  if(!config.has(id))return;
  active=id;const [name,summary,...labels]=config.get(id);title.textContent=name;desc.textContent=summary;
  buttons=labels.map((label,k)=>button(label,()=>{state.set(active,stepStudy(active,state.get(active),k));refresh();}));
  controls.replaceChildren(...buttons);refresh();
  if(!dialog.open)openPanel(dialog.id);
  buttons[0]?.focus();
 }
 list.replaceChildren(...[11,12,19,20,16].map(id=>button(config.get(id)[0],()=>open(id))));
 return {open,refresh(){if(dialog.open)refresh();}};
}
