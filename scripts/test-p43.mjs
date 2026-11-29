import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import create from '../public/p43/p43.mjs';
const engine=await create({wasmBinary:await readFile(new URL('../public/p43/p43.wasm',import.meta.url))});
const call=(kind,position,player,history='')=>JSON.parse(engine.ccall('p43_call','string',['string','string','number','string'],[kind,position,player,history]));
const position='N0 (0, r2g3) b3-\nN1 (1, b1g3) -y3\n';
const key=call('key',position,0);
assert.equal(key,'0|BI\\|IJf|');
assert.match(call('setup-policy','',0),/^\w+ \(0, [rygb][123][rygb][123]\) [rygb]3-$/);
const result=call('choose-policy43',position,0,key);
assert.ok(typeof result.move==='string'&&result.move.length>0,JSON.stringify(result));
assert.equal(result.outcome,-1);
assert.equal(call('key',result.state,1),result.key);
assert.ok(result.depth>=1);
console.log('P43 WASM smoke test passed:',result.move);

const inspection=call('inspect',position,0);
assert.ok(Math.abs(inspection.score-result.root_evaluation)<1e-6,'analysis uses the exact P43 root evaluator');
assert.equal(inspection.outcome,-1);
assert.equal(inspection.losesNext,false);
const opposite=call('inspect',position,1);
assert.ok(Math.abs(inspection.score+opposite.score)<1e-6,'P43 board score must be zero-sum');
const terminal=call('inspect','N0 (0, r2g3) b3-\nN1 (1, b1g3) -\n',0);
assert.equal(terminal.outcome,0);assert.equal(terminal.losesNext,false);

for(const level of [1,2,3,4,5,6,7,8,9]){
 const weak=call('choose-level-'+level+'-42',position,0,key);
 assert.ok(typeof weak.move==='string'&&weak.move.length>0,JSON.stringify(weak));
 if(!weak.relaxed)assert.ok(weak.depth<=[0,1,1,1,2,2,3,3,4,6,8][level]);
}
const weakChoices=new Set(Array.from({length:12},(_,seed)=>call('choose-level-1-'+seed,position,0,key).move));
assert.ok(weakChoices.size>1,'Level 1 should vary its legal moves');
assert.throws(()=>{const bad=call('choose-level-0-42',position,0,key);if(bad.error)throw Error(bad.error);});
