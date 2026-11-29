export {};
type Position={text:string;player:number};
type P43Request={kind:'setup'|'move'|'inspect';text:string;player:number;history:Position[];difficulty:number;moduleUrl:string};
type Engine={ccall:(name:string,result:string,types:string[],args:(string|number)[])=>string};
self.addEventListener('message',async(event:MessageEvent<P43Request>)=>{
 try {
  const {kind,text,player,history,difficulty,moduleUrl}=event.data;
  const {default:create}=await import(/* @vite-ignore */ moduleUrl);
  const engine:Engine=await create();
  const call=(command:string,position:string,actor:number,keys='')=>{
   const value=JSON.parse(engine.ccall('p43_call','string',['string','string','number','string'],[command,position,actor,keys]));
   if(value&&typeof value==='object'&&value.error)throw Error(value.error);
   return value;
  };
  let result:string;
  if(kind==='setup')result=call(`setup-tied-${crypto.getRandomValues(new Uint32Array(1))[0]}`,text,player);
  else if(kind==='inspect')result=JSON.stringify(call('inspect',text,player));
  else {
   const visits=new Map<string,number>();
   for(const position of history){
    const key:string=call('key',position.text,position.player);
    visits.set(key,(visits.get(key)??0)+1);
   }
   const keys=Array.from(visits,([key,count])=>Array(count).fill(key)).flat().join('\n');
   const level=Number.isInteger(difficulty)&&difficulty>=1&&difficulty<=10?difficulty:10;
   const seed=crypto.getRandomValues(new Uint32Array(1))[0];
   result=call(level===10?'choose-policy43':`choose-level-${level}-${seed}`,text,player,keys).move;
  }
  if(typeof result!=='string'||!result.trim())throw Error('P43 returned an empty or invalid response.');
  self.postMessage({ok:true,result});
 }catch(error){self.postMessage({ok:false,error:(error as Error).message});}
});
