// Deterministic synthetic relief; idealized vertical soundings, not physical acoustics.
export const SONAR=Object.freeze({rows:7,cols:9,x:-130,z:18,dx:6,dz:8,datum:26,version:1});
export const SONAR_COUNT=SONAR.rows*SONAR.cols;
export function soundingPoint(row,col){
 if(!Number.isInteger(row)||!Number.isInteger(col)||row<0||row>=SONAR.rows||col<0||col>=SONAR.cols)throw RangeError('Invalid sounding');
 return {x:SONAR.x+col*SONAR.dx,z:SONAR.z+row*SONAR.dz};
}
export function terrainY(x,z){
 const u=(x+106)/24,v=(z-42)/24;
 const trench=2.1+4.9*Math.min(1,Math.abs(u-.3*Math.sin(v*3.1)));
 const ridge=9.8*Math.exp(-((u+.61)**2/.035+(v-.38)**2/.12));
 const chimney=13.2*Math.exp(-((u-.57)**2/.026+(v+.39)**2/.035));
 const shoulder=4.4*Math.exp(-((u-.51)**2/.14+(v-.72)**2/.19));
 return Math.max(.6,Math.min(22,trench+ridge+chimney+shoulder+1.3*Math.sin(u*8+v*2)*Math.cos(v*4)));
}
export const roundDepth=d=>Math.round(d*10)/10;
export function modelStrip(row){
 return Array.from({length:SONAR.cols},(_,col)=>{const p=soundingPoint(row,col);return roundDepth(SONAR.datum-terrainY(p.x,p.z));});
}
export function initialSonar(){return {version:SONAR.version,rows:Array(SONAR.rows).fill(null),selected:0};}
export function sanitizeSonar(raw){
 const b=initialSonar();if(!raw||raw.version!==SONAR.version||!Array.isArray(raw.rows))return b;
 b.selected=Number.isInteger(raw.selected)&&raw.selected>=0&&raw.selected<SONAR.rows?raw.selected:0;
 for(let r=0;r<SONAR.rows;r++){
  const values=raw.rows[r],expected=modelStrip(r);
  if(Array.isArray(values)&&values.length===SONAR.cols&&values.every((v,i)=>Number.isFinite(v)&&Math.abs(v-expected[i])<.11))b.rows[r]=expected;
 }
 return b;
}
export function withStrip(state,row,values){
 if(!Number.isInteger(row)||row<0||row>=SONAR.rows)throw RangeError('Invalid strip');
 const expected=modelStrip(row);
 if(!Array.isArray(values)||values.length!==SONAR.cols||values.some((v,i)=>!Number.isFinite(v)||Math.abs(v-expected[i])>.11))throw Error('Sounding inconsistent with survey surface');
 const s=sanitizeSonar(state);s.rows[row]=values.map(roundDepth);s.selected=row;return s;
}
export function summarizeSonar(state){
 const s=sanitizeSonar(state),samples=s.rows.flatMap(r=>r||[]);
 return {strips:s.rows.filter(Boolean).length,coverage:samples.length,total:SONAR_COUNT,min:samples.length?Math.min(...samples):null,max:samples.length?Math.max(...samples):null};
}
export function nextStrip(state,selected){
 const s=sanitizeSonar(state);for(let k=1;k<=SONAR.rows;k++){const r=(selected+k)%SONAR.rows;if(!s.rows[r])return r;}return selected;
}
export function depthColor(d){const t=Math.max(0,Math.min(1,(d-4)/22));return {r:Math.round(218+(32-218)*t),g:Math.round(188+(116-188)*t),b:Math.round(113+(153-113)*t)};}
