// Independent symbolic grammar apparatus. No specimen biology, actual natural-language
// understanding or real-world control system is represented.
export const GRAMMAR=Object.freeze({steps:16,interval:.36,version:1});
export const INTENTS=Object.freeze(['REFUSE','REQUEST','REPORT','ORDER']);
export const ACTIONS=Object.freeze(['OPEN','CLOSE','HOLD']);
export const TARGETS=Object.freeze(['Gate A','Gate B','Gate C']);
const integer=(v,min,max,d)=>Number.isInteger(v)&&v>=min&&v<=max?v:d;
const gates=v=>Array.isArray(v)&&v.length===3&&v.every(x=>typeof x==='boolean')?[...v]:[false,false,false];
export function grammarControls(v={}){return {intent:integer(v.intent,0,3,0),action:integer(v.action,0,2,0),target:integer(v.target,0,2,0),mode:integer(v.mode,0,1,1),audit:v.audit===true,silent:v.silent===true};}
export function interpretGrammar(raw,before=[false,false,false]){
 const s=grammarControls(raw),start=gates(before),after=[...start],source=[INTENTS[s.intent],ACTIONS[s.action],TARGETS[s.target]],rewritten=[s.mode===1?'ORDER':source[0],source[1],source[2]],altered=source.reduce((n,x,i)=>n+Number(x!==rewritten[i]),0);
 const outcome=s.silent?'SILENT':s.audit&&altered?'REJECTED':rewritten[0]!=='ORDER'?'OBSERVED':'ACCEPTED';
 if(outcome==='ACCEPTED'&&s.action<2)after[s.target]=s.action===0;
 return {...s,before:start,after,source,rewritten,delivered:s.silent?null:[...rewritten],altered,outcome,actuated:outcome==='ACCEPTED',changedGate:after[s.target]!==start[s.target]};
}
export function initialGrammar(){return {version:1,...grammarControls(),gates:[false,false,false],trials:0,last:null,previous:null};}
export function sanitizeGrammar(raw){
 const b=initialGrammar();if(!raw||raw.version!==1)return b;
 const snapshot=v=>v&&typeof v==='object'&&Number.isInteger(v.intent)&&v.intent>=0&&v.intent<4&&Number.isInteger(v.action)&&v.action>=0&&v.action<3&&Number.isInteger(v.target)&&v.target>=0&&v.target<3&&Number.isInteger(v.mode)&&v.mode>=0&&v.mode<2&&Array.isArray(v.before)&&v.before.length===3&&v.before.every(x=>typeof x==='boolean')?interpretGrammar(v,v.before):null;
 const last=snapshot(raw.last),previous=snapshot(raw.previous);
 return {...b,...grammarControls(raw),last,previous:last?previous:null,gates:last?[...last.after]:[false,false,false],trials:last?integer(raw.trials,1,100000,1):0};
}
export function grammarRest(s){return {measurement:s.last||interpretGrammar(s,s.gates),stage:s.last?4:0,progress:0,active:false,gates:[...s.gates]};}
export function simulateGrammar(raw){
 const s=sanitizeGrammar(raw),measurement=interpretGrammar(s,s.gates),frames=[];
 for(let i=0;i<GRAMMAR.steps;i++){const stage=1+Math.floor(i/4);frames.push({measurement,stage,progress:(i%4+1)/4,active:true,gates:stage===4&&i%4===3?[...measurement.after]:[...measurement.before]});}
 const next=sanitizeGrammar({...s,last:measurement,previous:s.last,trials:Math.min(100000,s.trials+1)});
 return {frames,next};
}
