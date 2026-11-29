import {describe,it,expect} from 'vitest';
import {lastOpponentMove,lastOpponentTurn} from './last-move';
import {newSession} from './session';

describe('last opponent move',()=>{
 it('highlights the exact built ship only after the turn has ended',()=>{
  const session=newSession();
  session.actions.push({type:'build',system:'north',color:'green'});
  expect(lastOpponentMove(session,1)).toBeNull();
  session.actions.push({type:'end'});
  expect(lastOpponentMove(session,1)).toMatchObject({system:'north',ship:1});
  session.actions.push({type:'build',system:'south',color:'green'});
  expect(lastOpponentMove(session,1)).toMatchObject({system:'north',ship:1});
  session.actions.push({type:'end'});
  expect(lastOpponentMove(session,0)).toMatchObject({system:'south',ship:1});
 });
 it('tracks a discovery and a subsequently moved ship',()=>{
  const session=newSession([{stars:[{color:'yellow',size:1},{color:'blue',size:3}],shipColor:'green'},{stars:[{color:'red',size:2},{color:'blue',size:1}],shipColor:'green'}]);
  session.actions.push({type:'build',system:'north',color:'green'},{type:'end'},{type:'end'},{type:'discover',system:'north',ship:1,star:{color:'red',size:2}},{type:'end'});
  expect(lastOpponentMove(session,1)).toMatchObject({system:'system-1',ship:0});
 });
 it('falls back to the system when the last action sacrificed a ship',()=>{
  const session=newSession();
  session.actions.push({type:'build',system:'north',color:'green'},{type:'end'},{type:'end'},{type:'sacrifice',system:'north',ship:1},{type:'end'});
  expect(lastOpponentMove(session,1)).toMatchObject({system:'north',ship:null});
 });
});

describe('opponent turn replay',()=>{
 it('shows the original board, every action, and the confirmed turn, not later staged actions',()=>{
  const session=newSession();
  session.actions.push({type:'build',system:'north',color:'green'},{type:'end'},{type:'end'},
   {type:'sacrifice',system:'north',ship:1},{type:'build',system:'north',color:'green'},{type:'end'},
   {type:'build',system:'south',color:'green'});
  const saved=JSON.stringify(session),turn=lastOpponentTurn(session,1)!;
  expect(turn.frames.map(f=>f.action?.type??'start')).toEqual(['start','sacrifice','build','end']);
  expect(turn.frames.map(f=>f.state.systems.find(s=>s.id==='north')!.ships.length)).toEqual([2,1,2,2]);
  expect(turn.frames.at(-1)!.state.systems.find(s=>s.id==='south')!.ships).toHaveLength(1);
  expect(turn.mark).toMatchObject({system:'north',ship:1});
  expect(JSON.stringify(session)).toBe(saved);
 });
 it('replays passes without reusing an old highlight and ignores incomplete turns',()=>{
  const session=newSession();
  session.actions.push({type:'build',system:'north',color:'green'});
  expect(lastOpponentTurn(session,1)).toBeNull();
  session.actions.push({type:'end'},{type:'end'},{type:'end'});
  const turn=lastOpponentTurn(session,1)!;
  expect(turn.frames).toHaveLength(2);expect(turn.mark).toBeNull();
 });
});
