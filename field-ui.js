import {SPECIMENS,GENESIS,FAMILIES,REGISTER_SOURCE,RESIDENTS,filterSpecimens,qualification,referenceStatus} from './specimens.js';
import {PHOTO_SLOTS} from './photography.js';
const $=id=>document.getElementById(id);
const el=(tag,content,cls)=>{const n=document.createElement(tag);if(content!==undefined)n.textContent=content;if(cls)n.className=cls;return n;};
const action=(label,fn)=>{const b=el('button',label);b.onclick=fn;return b;};
export function createFieldUI({get,sites,openPanel,route}){
 const byId=id=>sites.find(s=>s.id===id);
 let chosen=null;
 for(const family of FAMILIES){const o=el('option',family);o.value=family;$('specimenFamily').append(o);}
 function renderDetail(){
  const box=$('specimenDetail');box.replaceChildren();
  if(!chosen){box.append(el('p','Select a strain to view its evidence and access status.'));return;}
  const s=chosen,site=byId(s.siteId);box.append(el('h3',s.name),el('p',s.family+' · Structural register, canon status unknown'),el('p',referenceStatus(s)));
  const q=qualification(s);
  if(q.eligible){box.append(el('h4','Living resident: on display'),el('p','Owner-approved procedural model, visible from the precinct gallery. Source: '+q.resident.source+'.'));}
  else{box.append(el('h4','Living specimen: not yet on display'));const ul=el('ul');for(const reason of q.reasons)ul.append(el('li',reason));box.append(ul);}
  if(site){box.append(el('p','Research precinct '+site.id+' · '+site.title+'.'+(q.eligible?' Resident on display above the laboratory.':' Laboratory analogue; resident model pending.')),action('Route to research precinct',()=>{$('specimenPanel').close();route(site)}));}
  else box.append(el('p','No dedicated precinct in this reserve.'));
 }
 function renderRegistry(){
  $('specimenSummary').textContent=SPECIMENS.length+' documented names · '+SPECIMENS.filter(x=>x.siteId).length+' research precincts · '+RESIDENTS.length+' living resident'+(RESIDENTS.length===1?'':'s');
  const list=$('specimenList'),rows=filterSpecimens($('specimenSearch').value,$('specimenFamily').value,$('specimenPrecincts').checked);
  list.replaceChildren();$('specimenCount').textContent=rows.length+' of '+SPECIMENS.length+' strains';
  if(chosen&&!rows.includes(chosen))chosen=null;
  for(const s of rows){const b=action(s.name,()=>{chosen=s;renderRegistry();});b.dataset.strain=s.name;b.setAttribute('aria-pressed',String(chosen===s));b.append(el('small',s.family+(s.siteId?' · Precinct '+s.siteId:' · No precinct')));list.append(b);}
  if(!rows.length)list.append(el('p','No strains match this filter.'));
  renderDetail();
 }
 for(const id of ['specimenSearch','specimenFamily','specimenPrecincts'])$(id).addEventListener(id==='specimenSearch'?'input':'change',renderRegistry);
 $('specimenOrigins').textContent=GENESIS.join(' · ')+' — genesis nodes, excluded from the operational strain count.';
 $('specimenSource').href=REGISTER_SOURCE;
 function renderGallery(){
  const box=$('photoGallery'),photos=get().photos;box.replaceChildren();
  $('galleryCount').textContent=sites.filter(s=>photos[s.id]).length+' / '+sites.length+' precinct assignments captured';
  for(const id of PHOTO_SLOTS){
   const photo=photos[id],site=byId(id),name=site?site.name:'Public avenue',a=el('article',undefined,'photo-card');
   a.dataset.photoSlot=id;a.append(el('h3',name));
   if(photo){const figure=el('img');figure.src=photo.image;figure.alt='Recorded architectural view of '+name;figure.loading='lazy';a.append(figure,el('small',photo.lighting+' · '+new Date(photo.date).toLocaleString()),action('Download contact print',()=>{const link=el('a');link.href=photo.image;link.download='draxis-'+id+'-contact.jpg';link.click();}));}
   else a.append(el('p','No photograph recorded.'));
   if(site)a.append(action(photo?'Return to precinct':'Route to assignment',()=>{$('galleryPanel').close();route(site)}));
   box.append(a);
  }
 }
 return {registry(){renderRegistry();openPanel('specimenPanel')},gallery(){renderGallery();openPanel('galleryPanel')}};
}
