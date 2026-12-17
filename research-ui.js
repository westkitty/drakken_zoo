import {RESEARCH_SITES,CIRCUITS,ALL_RESEARCH_IDS,researchRouteIds,researchProgress,nextResearchSite,compareObservations,toggleBookmark,moveBookmark,selectResearchRoute} from './research.js';
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const button=(text,fn,disabled=false)=>{const b=el('button',text);b.onclick=fn;b.disabled=disabled;return b;};
const format=n=>Number.isInteger(n)?String(n):String(Math.round(n*10000)/10000);
export function createResearchUI({get,save,sites,route,openPanel,download}){
 const byId=new Map(sites.map(s=>[s.id,s]));
 const select=$('researchRoute');for(const [id,name] of [['all','All research circuits'],...CIRCUITS.map(c=>[c.id,c.name]),['bookmarks','Bookmarked route']]){const o=el('option',name);o.value=id;select.append(o);}
 function change(next){save(next);render();}
 function go(id){const s=byId.get(id);if(!s)return;$('researchPanel').close();route(s);}
 function render(){
  const state=get(),s=state.research,ids=researchRouteIds(s),overall=researchProgress(s),progress=researchProgress(s,ids),next=nextResearchSite(s);
  select.value=s.route;$('researchObserved').textContent=overall.observed+' / '+overall.total;$('researchCompared').textContent=overall.compared+' / '+overall.total;$('researchVisited').textContent=state.visits.length+' / '+ALL_RESEARCH_IDS.length;
  $('researchRouteProgress').textContent=progress.observed+' / '+progress.total+' observed · '+progress.compared+' / '+progress.total+' repeat comparisons';
  $('researchRouteBar').max=Math.max(1,progress.total*2);$('researchRouteBar').value=progress.observed+progress.compared;
  $('researchNext').disabled=!next;$('researchNext').textContent=next?'Guide to '+byId.get(next).name+(s.records[next]?.length?' (repeat)':''):'No outstanding observations on this route';
  const circuits=$('researchCircuits');circuits.replaceChildren();for(const c of CIRCUITS){const p=researchProgress(s,c.sites),b=button(c.name+' · '+p.observed+'/'+p.total+' recorded',()=>change(selectResearchRoute(get().research,c.id)));b.setAttribute('aria-pressed',String(s.route===c.id));circuits.append(b);}
  $('researchQuestion').textContent=s.route==='all'?'Record two distinct observations in each instrument. Compare the same model metric only.':s.route==='bookmarks'?'Your ordered route. Move stops up or down, then guide to the next unfinished observation.':CIRCUITS.find(c=>c.id===s.route).question;
  const list=$('researchList');list.replaceChildren();if(!ids.length)list.append(el('p','No bookmarked stops. Select a circuit and bookmark the precincts to add them.'));
  for(const id of ids){
   const site=byId.get(id),def=RESEARCH_SITES[id],records=s.records[id]||[],delta=compareObservations(s,id),card=el('article',undefined,'research-card');card.dataset.site=id;card.dataset.records=records.length;
   const top=el('div',undefined,'research-card-top'),head=el('div'),title=el('h3',site.name),sub=el('p',site.title+' · '+site.id,'research-sub');head.append(title,sub);
   const status=el('span',records.length===2?'COMPARED':records.length===1?'RECORDED':'AWAITING EVIDENCE','research-status');status.dataset.count=records.length;top.append(head,status);card.append(top,el('p',def.question),el('p',state.visits.includes(id)?'Gallery surveyed':'Gallery not surveyed; remote instrument observations count separately.','research-sub'));
   if(records.length){const table=el('table',undefined,'research-table'),thead=el('thead'),tr=el('tr');for(const v of ['Metric',...(records.length===2?['Previous','Current','Δ']:['Recorded'])])tr.append(el('th',v));thead.append(tr);table.append(thead);
    const body=el('tbody');for(let i=0;i<def.metrics.length;i++){const row=el('tr'),th=el('th',def.metrics[i][0]+' ('+def.metrics[i][1]+')');th.scope='row';row.append(th);for(const r of records)row.append(el('td',format(r.values[i])));if(delta)row.append(el('td',(delta[i]>0?'+':'')+format(delta[i])));body.append(row);}table.append(body);card.append(table);
    for(let i=0;i<records.length;i++)card.append(el('p',(records.length===2?(i===0?'Previous: ':'Current: '):'Recorded: ')+records[i].context,'research-context'));
   }else card.append(el('p','Use the laboratory’s Record button after measuring. Opening a console does not create evidence.','research-context'));
   const actions=el('div',undefined,'research-actions'),marked=s.bookmarks.includes(id),bookmark=button(marked?'Remove bookmark':'Bookmark stop',()=>change(toggleBookmark(get().research,id)));bookmark.setAttribute('aria-pressed',String(marked));actions.append(button('Guide to instrument',()=>go(id)),bookmark);
   if(s.route==='bookmarks'){const i=s.bookmarks.indexOf(id),up=button('Move up',()=>change(moveBookmark(get().research,id,-1)),i===0),down=button('Move down',()=>change(moveBookmark(get().research,id,1)),i===s.bookmarks.length-1);actions.append(up,down);}
   card.append(actions);list.append(card);
  }
 }
 select.onchange=e=>change(selectResearchRoute(get().research,e.target.value));$('researchNext').onclick=()=>{const id=nextResearchSite(get().research);if(id)go(id);};
 $('exportResearch').onclick=()=>{const s=get();download(JSON.stringify({version:1,scope:'Independent fictional apparatus observations',visits:s.visits,research:s.research,metricDefinitions:RESEARCH_SITES},null,2),'draxis-research-passport.json','application/json');};
 return {show(){render();openPanel('researchPanel');},render};
}
