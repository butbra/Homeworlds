export {};
type Position={text:string;player:number};
type P43Request={kind:'setup'|'move'|'inspect';text:string;player:number;history:Position[];moduleUrl:string};
type Engine={ccall:(name:string,result:string,types:string[],args:(string|number)[])=>string};
self.addEventListener('message',async(event:MessageEvent<P43Request>)=>{
 try {
  const {kind,text,player,history,moduleUrl}=event.data;
  const {default:create}=await import(/* @vite-ignore */ moduleUrl);
  const engine:Engine=await create();
  const call=(command:string,position:string,actor:number,keys='')=>{
   const value=JSON.parse(engine.ccall('p43_call','string',['string','string','number','string'],[command,position,actor,keys]));
   if(value&&typeof value==='object'&&value.error)throw Error(value.error);
   return value;
  };
  let result:string;
  if(kind==='setup')result=call('setup-policy',text,player);
  else if(kind==='inspect')result=JSON.stringify(call('inspect',text,player));
  else {
   const visits=new Map<string,number>();
   for(const position of history){
    const key:string=call('key',position.text,position.player);
    visits.set(key,(visits.get(key)??0)+1);
   }
   const keys=Array.from(visits,([key,count])=>Array(count).fill(key)).flat().join('\n');
   result=call('choose-policy43',text,player,keys).move;
  }
  if(typeof result!=='string'||!result.trim())throw Error('P43 returned an empty or invalid response.');
  self.postMessage({ok:true,result});
 }catch(error){self.postMessage({ok:false,error:(error as Error).message});}
});
