import {describe,it,expect} from 'vitest';
import {createGameReview,decodeReviewPoint,northWinEstimate,evaluationKey,readReviewCache,applyReviewCache,resultingTurnPoint} from './review';
import {newSession,replay} from './session';
import {coachPosition} from './coach';

const game=()=>{
 const session=newSession([{stars:[{color:'yellow',size:1},{color:'blue',size:3}],shipColor:'green'},{stars:[{color:'red',size:2},{color:'blue',size:1}],shipColor:'green'}]);
 session.actions.push({type:'build',system:'north',color:'green'},{type:'end'},{type:'build',system:'south',color:'green'},{type:'end'},{type:'discover',system:'north',ship:1,star:{color:'red',size:2}},{type:'end'},{type:'resign'});
 return session;
};
describe('post-game review',()=>{
 it('retains every actual move, folding confirmations into the preceding move',()=>{
  const session=game(),before=structuredClone(session),review=createGameReview(session);
  expect(review.frames.map(f=>f.action?.type??'start')).toEqual(['start','build','build','discover','resign']);
  expect(review.frames[0].state.systems).toHaveLength(2);
  expect(review.frames[1].state.systems[0].ships).toHaveLength(2);
  expect(review.frames[3].state.systems).toHaveLength(3);
  expect(review.frames[3].layout.slots['system-1']).toBeDefined();
  expect(review.frames[2].layout.slots['system-1']).toBeUndefined();
  expect(review.frames.at(-1)!.state).toEqual(replay(session));
  expect(review.points.map(p=>p.frame)).toEqual([0,1,2,3,4]);
  expect(review.frames[1].state.turn).toBe(2);
  expect(review.frames[1].description).toContain('Build');
  expect(review.points[0].north).toBe(50);expect(review.points.at(-1)!.north).toBe(100);
  expect(session).toEqual(before);
 });
 it('keeps separate moves within a sacrifice turn and recognizes actual passes',()=>{
  const session=game();session.actions.splice(4,2,{type:'sacrifice',system:'north',ship:0},{type:'build',system:'north',color:'green'},{type:'build',system:'north',color:'green'},{type:'end'},{type:'end'});
  const review=createGameReview(session);
  expect(review.frames.map(f=>f.action?.type??'start')).toEqual(['start','build','build','sacrifice','build','build','end','resign']);
  expect(review.frames[4].state.turn).toBe(3);expect(review.frames[5].state.turn).toBe(4);
  expect(review.frames[6].description).toBe('Passed turn.');
  expect(review.points.map(p=>p.frame)).toEqual([0,1,2,5,6,7]);
  expect(review.frames.at(-1)!.state).toEqual(replay(session));
 });
 it('converts scores from either player perspective and recognizes immediate winning replies',()=>{
  const review={score:160,outcome:-1 as const,losesNext:false,winningReply:''};
  expect(northWinEstimate(review,0)).toBe(65);expect(northWinEstimate(review,1)).toBe(35);
  expect(northWinEstimate({...review,losesNext:true},1)).toBe(99);
  expect(northWinEstimate({...review,outcome:2},0)).toBe(50);
  expect(northWinEstimate({...review,outcome:0},1)).toBe(100);
 });
 it('reuses exact completed-turn evaluations after later turns and a reload, never for a different mover',()=>{
  const session=game(),partial={...session,actions:session.actions.slice(0,2)};
  const first=createGameReview(partial).points[1],key=evaluationKey(first)!;
  const cache=readReviewCache(JSON.stringify([[key,73],['bad',101],['wrong','73']]));
  expect(cache.size).toBe(1);
  const finished=createGameReview(session);applyReviewCache(finished,cache);
  expect(finished.points.map(p=>p.north)).toEqual([50,73,null,null,100]);
  expect(evaluationKey({...first,request:{...first.request!,player:1}})).not.toBe(key);
  expect(readReviewCache('not JSON').size).toBe(0);
 });

 it('requests the actual resulting board and decodes P43 position scores',()=>{
  const review=createGameReview(game());
  for(const point of review.points.filter(p=>p.request)){
   const request=point.request!;
   expect(request.text).toBe(coachPosition(review.frames[point.frame].state));
   expect(request.player).toBe(1-review.frames[point.frame].state.player);
   const estimate=decodeReviewPoint(JSON.stringify({score:251.29126877073318,outcome:-1,losesNext:false,winningReply:''}),request.player);
   expect(estimate).toBe(request.player===0?73:27);
  }
  expect(()=>decodeReviewPoint('{}',0)).toThrow();
 });
});

describe('resulting turn odds',()=>{
 it('uses the final board of the same turn for every action in a sacrifice sequence',()=>{
  const session=game();
  session.actions.splice(4,2,{type:'sacrifice',system:'north',ship:0},{type:'build',system:'north',color:'green'},{type:'build',system:'north',color:'green'},{type:'end'},{type:'end'});
  const review=createGameReview(session);
  const expected=['Start','Turn 1','Turn 2','Turn 3','Turn 3','Turn 3','Turn 4','Result'];
  expect(review.frames.map((_,i)=>resultingTurnPoint(review,i)?.label)).toEqual(expected);
  for(const i of [3,4,5]){
   const point=resultingTurnPoint(review,i)!;
   expect(point.frame).toBe(5);
   expect(point.request?.text).toBe(coachPosition(review.frames[5].state));
   expect(point.request?.player).toBe(0);
  }
 });
 it('does not assign the resignation result or previous turn to unconfirmed actions',()=>{
  const session=game();session.actions.splice(4,session.actions.length-4,{type:'discover',system:'north',ship:1,star:{color:'red',size:2}},{type:'resign'});
  const review=createGameReview(session);
  expect(resultingTurnPoint(review,3)).toBeUndefined();
  expect(resultingTurnPoint(review,4)?.label).toBe('Result');
 });
});
