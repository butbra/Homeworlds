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

 // Both fortress color/size assignments have exactly the same frozen score.
 const openings=new Set(Array.from({length:24},(_,seed)=>call('setup-tied-'+seed,'',0)));
 assert.equal(openings.size,2,'P43 should vary its highest-rated opening');
 for(const home of openings){
  assert.match(home,/^\w+ \(0, (?:y2b3|b3y2|y3b2|b2y3)\) g3-$/);
 }
 // For every possible enemy star size pair, the sampled choice must have
 // the same opening-policy score as the original deterministic selection.
 function openingScore(home,enemy){
  const stars=home.match(/\([01], ([rygb][123])([rygb][123])\)/).slice(1);
  const y=Number(stars.find(p=>p[0]==='y')[1]),b=Number(stars.find(p=>p[0]==='b')[1]);
  const other=enemy.match(/\([01], ([rygb][123])([rygb][123])\)/).slice(1);
  const overlap=Number(other.some(p=>Number(p[1])===y))+Number(other.some(p=>Number(p[1])===b));
  return (y!==1&&b!==1?4:0)+(overlap===1?1.5:0)-(y===1&&other.includes('y1')?4:0)-(b===1&&other.includes('b1')?4:0);
 }
 for(let a=1;a<=3;a++)for(let b=1;b<=3;b++){
  const enemy='Other (1, y'+a+'b'+b+') -g3\n';
  const reference=call('setup-policy',enemy,0);
  for(let seed=0;seed<6;seed++){
   const chosen=call('setup-tied-'+seed,enemy,0);
   assert.equal(openingScore(chosen,enemy),openingScore(reference,enemy));
  }
 }
