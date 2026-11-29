import {describe,expect,it} from 'vitest';
import {newSession,decodeSession} from './session';
import {decodeSetupProgress} from './setup';
import {p43History} from './p43';
describe('P43 mode',()=>{
 it('persists new games and setup progress',()=>{
  const session=newSession(undefined,{mode:'p43',starter:1});
  expect(decodeSession(JSON.stringify(session))).toEqual(session);
  expect(decodeSetupProgress(JSON.stringify({pieces:[[],[]],player:1,starter:1,mode:'p43',humanPlayer:1,difficulty:10})).mode).toBe('p43');
 });
 it('counts turn boundaries rather than staged actions',()=>{
  const session=newSession(undefined,{mode:'p43',starter:0});
  session.actions=[{type:'build',system:'north',color:'green'},{type:'end'}];
  const history=p43History(session);
  expect(history).toHaveLength(2);
  expect(history.map(p=>p.player)).toEqual([0,1]);
  expect(history[0].text).not.toBe(history[1].text);
 });
});
