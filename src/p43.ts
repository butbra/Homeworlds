import {applyAction,createInitialState,type Player} from './game';
import {quuxPosition} from './quux';
import type {Session} from './session';
type Position={text:string;player:Player};
/** Include the initial position and every completed turn, including the current position. */
export function p43History(session:Session):Position[]{
 let state=createInitialState(session.opening,session.starter);
 const positions:Position[]=[{text:quuxPosition(state).text,player:state.player}];
 for(const action of session.actions){
  state=applyAction(state,action);
  if(action.type==='end'&&state.outcome==='playing')positions.push({text:quuxPosition(state).text,player:state.player});
 }
 return positions;
}
let worker:Worker|null=null;
let cancel:((error:Error)=>void)|null=null;
export function stopP43():void {worker?.terminate();worker=null;cancel?.(Error('P43 request cancelled.'));cancel=null;}
export function askP43(kind:'setup'|'move',text:string,player:Player,history:Position[]=[]):Promise<string>{
 stopP43();
 return new Promise((resolve,reject)=>{
  const active=new Worker(new URL('./p43-worker.ts',import.meta.url),{type:'module'});worker=active;
  const timer=setTimeout(()=>finish(Error('P43 needs more time. Retry the turn.')),60_000);
  const finish=(error:Error|null,result?:string)=>{
   clearTimeout(timer);active.terminate();
   if(worker===active){worker=null;cancel=null;}
   if(error)reject(error);else resolve(result!);
  };
  cancel=error=>finish(error);
  active.onmessage=event=>event.data.ok?finish(null,event.data.result):finish(Error(event.data.error));
  active.onerror=()=>finish(Error('Could not run P43. Reload the site or retry.'));
  active.postMessage({kind,text,player,history,moduleUrl:new URL('p43/p43.mjs',document.baseURI).href});
 });
}
