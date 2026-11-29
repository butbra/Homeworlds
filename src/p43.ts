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

/** Independent clients keep background analysis from cancelling live play. */
export class P43Client {
 private worker:Worker|null=null;
 private cancel:((error:Error)=>void)|null=null;
 stop():void {this.worker?.terminate();this.worker=null;this.cancel?.(Error('P43 request cancelled.'));this.cancel=null;}
 ask(kind:'setup'|'move'|'inspect',text:string,player:Player,history:Position[]=[],difficulty=10):Promise<string>{
  this.stop();
  return new Promise((resolve,reject)=>{
   const active=new Worker(new URL('./p43-worker.ts',import.meta.url),{type:'module'});this.worker=active;
   const timer=setTimeout(()=>finish(Error('P43 needs more time. Retry the request.')),60_000);
   const finish=(error:Error|null,result?:string)=>{
    clearTimeout(timer);active.terminate();
    if(this.worker===active){this.worker=null;this.cancel=null;}
    if(error)reject(error);else resolve(result!);
   };
   this.cancel=error=>finish(error);
   active.onmessage=event=>event.data.ok?finish(null,event.data.result):finish(Error(event.data.error));
   active.onerror=()=>finish(Error('Could not run P43. Reload the site or retry.'));
   active.postMessage({kind,text,player,history,difficulty,moduleUrl:new URL('p43/p43.mjs',document.baseURI).href});
  });
 }
}
const playingClient=new P43Client();
export const stopP43=()=>playingClient.stop();
export const askP43=(kind:'setup'|'move',text:string,player:Player,history:Position[]=[],difficulty=10)=>playingClient.ask(kind,text,player,history,difficulty);
