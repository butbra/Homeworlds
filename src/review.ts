import {applyAction,createInitialState,type Action,type GameState,type Player} from './game';
import {createLayout,layoutAfter,type MapLayout} from './layout';
import {coachPosition,decodePositionReview,describeTurn,type PositionReview} from './coach';
import type {Session} from './session';

export interface ReplayFrame {state:GameState;layout:MapLayout;action:Action|null;actor:Player|null;description:string;completedTurns:number}
export interface ReviewPoint {frame:number;label:string;north:number|null;error?:boolean;request?:{text:string;player:Player}}
export interface GameReview {frames:ReplayFrame[];points:ReviewPoint[]}

export const reviewCacheKey='homeworlds.review.p43.v2';
/** A score is reusable only for precisely the same positions and mover. */
export function evaluationKey(point:ReviewPoint):string|undefined {
 return point.request?JSON.stringify([point.request.player,point.request.text]):undefined;
}
export function readReviewCache(raw:string|null):Map<string,number> {
 try {const items:unknown=JSON.parse(raw??'[]');if(!Array.isArray(items))return new Map();
  return new Map(items.filter((entry):entry is [string,number]=>Array.isArray(entry)&&typeof entry[0]==='string'&&Number.isInteger(entry[1])&&entry[1]>=0&&entry[1]<=100).slice(-512));
 }catch {return new Map();}
}
export function applyReviewCache(review:GameReview,cache:ReadonlyMap<string,number>):void {
 for(const point of review.points){const key=evaluationKey(point);if(key!==undefined&&cache.has(key))point.north=cache.get(key)!;}
}

/** Reconstruct exact board and map snapshots without changing the saved game. */
export function createGameReview(session:Session):GameReview {
 let state=createInitialState(session.opening,session.starter),layout=createLayout(session.opening),completedTurns=0,turnHasAction=false;
 const frames:ReplayFrame[]=[{state,layout,action:null,actor:null,description:'Starting position — both homeworlds confirmed.',completedTurns}];
 const points:ReviewPoint[]=[{frame:0,label:'Start',north:50}];
 for(const action of session.actions){
  const actor=state.player,after=applyAction(state,action);
  const description=action.type==='end'?'Passed turn.':action.type==='resign'?'Resigned.':action.type==='draw'?'Agreed to a draw.':describeTurn(state,[action])[0];
  if(action.type==='end')completedTurns++;
  layout=layoutAfter(layout,state,action,after);state=after;
  if(action.type==='end'&&turnHasAction){
   // Confirmation is part of the last actual move, not a second replay step.
   // Retain that move's identity and description but use the confirmed board.
   frames[frames.length-1]={...frames[frames.length-1],state,layout,completedTurns};
  }else frames.push({state,layout,action,actor,description,completedTurns});
  turnHasAction=action.type!=='end'&&action.type!=='resign'&&action.type!=='draw';
  if(state.outcome!=='playing'){
   points.push({frame:frames.length-1,label:action.type==='end'?`Turn ${completedTurns}`:'Result',north:state.outcome==='draw'?50:state.outcome===0?100:0});
  }else if(action.type==='end'){
   // Evaluate the actual resulting board, not a hypothetical best move.
   points.push({frame:frames.length-1,label:`Turn ${completedTurns}`,north:null,request:{text:coachPosition(state),player:actor}});
  }
 }
 return {frames,points};
}

/** P43 static score, fitted on archived decisive games. An immediate legal
 * winning reply overrides the curve. This is not a guarantee or a human-skill model. */
export const p43ProbabilityScale=251.29126877073318;
export function northWinEstimate(review:PositionReview,actor:Player):number {
 const own=review.outcome===actor?100:review.outcome===1-actor?0:review.outcome===2?50:review.losesNext?1:Math.max(1,Math.min(99,Math.round(100/(1+Math.exp(-review.score/p43ProbabilityScale)))));
 return actor===0?own:100-own;
}
export function decodeReviewPoint(text:string,actor:Player):number {
 return northWinEstimate(decodePositionReview(text),actor);
}

/** Match each replay action to its own completed turn's resulting position.
 * Intermediate sacrifice/catastrophe actions must not show stale odds from
 * the preceding turn, nor the final resignation of an unconfirmed turn. */
export function resultingTurnPoint(review:GameReview,frameIndex:number):ReviewPoint|undefined {
 const exact=review.points.find(point=>point.frame===frameIndex);
 if(exact)return exact;
 const frame=review.frames[frameIndex];
 if(!frame||frame.actor===null)return undefined;
 return review.points.find(point=>point.frame>frameIndex&&
   point.label===`Turn ${frame.completedTurns+1}`&&
   review.frames[point.frame].actor===frame.actor);
}
