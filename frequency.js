// Fictional normalized communication analogue: no physical RF, orbital or specimen calibration.
export const FREQ=Object.freeze({count:12,steps:24,interval:.26,version:1});
export const TRANSMITTER=Object.freeze({x:-81,y:17,z:210});
export const RECEIVERS=Object.freeze([{x:-106,y:18,z:189,name:'Near relay'},{x:-126,y:20,z:210,name:'Central relay'},{x:-134,y:22,z:232,name:'Far relay'}].map(Object.freeze));
export const BURSTS=Object.freeze([[1,-1,1,1,-1,-1,1,-1,-1,1,-1,1],[-1,-1,1,-1,1,1,-1,1,1,1,-1,-1],[1,1,-1,-1,1,-1,1,-1,1,1,-1,-1]].map(Object.freeze));
export const BAND_NAMES=Object.freeze(['Low','Middle','High']);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),integer=(n,a,b,d)=>Number.isInteger(n)&&n>=a&&n<=b?n:d;
const round=n=>Math.round(n*1000)/1000;
export function frequencyControls(raw={}){return {receiver:integer(raw.receiver,0,2,1),band:integer(raw.band,0,2,1),burst:integer(raw.burst,0,2,0),dust:integer(raw.dust,0,3,2),recover:raw.recover===true};}
export function signalDistance(receiver){const r=RECEIVERS[receiver];return Math.hypot(r.x-TRANSMITTER.x,r.y-TRANSMITTER.y,r.z-TRANSMITTER.z);}
export function measureBurst(raw){
 const s=frequencyControls(raw),known=BURSTS[s.burst],distance=signalDistance(s.receiver);
 const phase=(s.band+1)*.38+s.receiver*.43,amplitude=clamp(1-distance*.006-s.dust*.09-s.band*.025,.19,1),interference=s.dust*.29;
 const samples=known.map((symbol,i)=>{
  const angle=(i+1)*2.399963+s.receiver*.61+s.band*.41,ni=interference*Math.cos(angle),nq=interference*Math.sin(angle);
  const I=amplitude*symbol*Math.cos(phase)+ni,Q=amplitude*symbol*Math.sin(phase)+nq;
  const rawBit=I>=0?1:-1,projection=I*Math.cos(phase)+Q*Math.sin(phase);
  // Known reference rotates the sample into its original phase and subtracts a bounded
  // fraction of the isolated interference reference; this is a toy calibration control.
  const corrected=projection-.72*(ni*Math.cos(phase)+nq*Math.sin(phase)),recoveredBit=corrected>=0?1:-1;
  return {symbol,raw:rawBit,recovered:recoveredBit,delivered:s.recover?recoveredBit:rawBit,i:round(I),q:round(Q),reference:round(corrected),strength:round(Math.hypot(I,Q))};
 });
 const rawCorrect=samples.filter(v=>v.raw===v.symbol).length,recoveredCorrect=samples.filter(v=>v.recovered===v.symbol).length;
 return {...s,distance:round(distance),phase:round(phase),amplitude:round(amplitude),rawCorrect,recoveredCorrect,deliveredCorrect:s.recover?recoveredCorrect:rawCorrect,samples};
}
export function initialFrequency(){return {version:1,...frequencyControls(),trials:0,last:null,previous:null};}
export function sanitizeFrequency(raw){
 const b=initialFrequency();if(!raw||raw.version!==1)return b;
 const snapshot=v=>v&&typeof v==='object'&&Number.isInteger(v.receiver)&&v.receiver>=0&&v.receiver<=2&&Number.isInteger(v.band)&&v.band>=0&&v.band<=2&&Number.isInteger(v.burst)&&v.burst>=0&&v.burst<=2&&Number.isInteger(v.dust)&&v.dust>=0&&v.dust<=3?measureBurst(v):null;
 return {...b,...frequencyControls(raw),recover:raw.recover===true,trials:integer(raw.trials,0,100000,0),last:snapshot(raw.last),previous:snapshot(raw.previous)};
}
export function frequencyRest(s){return {measurement:s.last||measureBurst(s),received:s.last?FREQ.count:0,active:false,progress:0,symbol:0,phase:'Rest'};}
export function simulateFrequency(raw){
 const s=sanitizeFrequency(raw),measurement=measureBurst(s),frames=[];
 for(let step=0;step<FREQ.steps;step++){const index=Math.floor(step/2),arrived=step%2===1;frames.push({measurement,received:index+Number(arrived),active:true,progress:arrived?.96:.35,symbol:measurement.samples[index].symbol,phase:arrived?'Receiver sample '+(index+1):'Pulse '+(index+1)+' in transit'});}
 const next=sanitizeFrequency({...s,trials:Math.min(100000,s.trials+1),last:measurement,previous:s.last});
 return {next,frames};
}
