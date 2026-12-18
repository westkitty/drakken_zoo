import {test} from 'node:test';
import assert from 'node:assert/strict';
import {stepStudy,drawStudy} from '../forge-field.js';
test('scale references change while the fictional titan stays fixed',()=>{
 for(let k=0;k<3;k++)assert.match(drawStudy(11,stepStudy(11,2,k)).msg,/32 m/);
 assert.notEqual(drawStudy(11,0).markup,drawStudy(11,1).markup);
});
test('containment layers, scan/pause, and sightline have separate readable states',()=>{
 assert.notEqual(drawStudy(12,0).markup,drawStudy(12,2).markup);
 assert.match(drawStudy(16,stepStudy(16,[false,true],0)).msg,/acquired.*paused/);
 assert.match(drawStudy(16,[true,false],true).markup,/class="freeze"/);
 assert.match(drawStudy(19,false).msg,/1.17 m/);assert.match(drawStudy(19,true).msg,/1.63 m/);
});
test('hatch rejects closed threshold, permits opening, and resets',()=>{
 let s=stepStudy(20,[false,null],1);assert.match(drawStudy(20,s).msg,/Test stopped/);
 s=stepStudy(20,stepStudy(20,s,0),1);assert.match(drawStudy(20,s).msg,/Test crossed/);
 assert.deepEqual(stepStudy(20,s,2),[false,null]);assert.equal(stepStudy(20,s,-1),s);
});
