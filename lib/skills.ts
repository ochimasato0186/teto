import type {Board,ActiveBlock} from "../types/game";
import {checkCollision} from "./gameLogic";

export const skills=[
  ["通常ルール","スキルなし"],
  ["絶対防御","次の50ダメージを無効化"],
  ["完全復活","HPと防御を全回復"],
  ["覚醒","発動後、4列同時消去ごとに攻撃力が倍増"],
  ["障壁","相手の各縦列に白を2〜3個追加"],
  ["超加速","30秒間、相手の落下速度を3倍に"],
  ["背水の陣","HP25以下で発動。10秒間、攻撃・防御獲得・回復が2倍"],
] as const;

export function power(id=0){
  return {id,cleared:0,last:{attack:0,defense:0,heal:0},charge:0,guard:0,awake:false,factor:1,fast:0,rage:0,walls:[] as number[],damage:0};
}
export type Power=ReturnType<typeof power>;
export function ready(p:Power,hp:number,now:number) {
  return p.id>0 && p.charge>=100 && hp>0 && !p.awake &&
    !(p.id===6 && (hp>25 || p.rage>now)) && !p.guard;
}

// A stable seed keeps event replays identical.
export function wall(board:Board,active:ActiveBlock,seed:number){
  const copy=board.map(row=>row.slice());
  let n=seed>>>0;
  for(let x=0;x<board[0].length;x++){
    n=(Math.imul(n,1664525)+1013904223)>>>0;
    const first=board.findIndex(row=>row[x]!==null);
    const top=first<0?board.length:first;
    const count=2+(n>>>31);
    if(top<count) return null;
    for(let i=1;i<=count;i++) copy[top-i][x]="O";
  }
  let piece=active;
  while(checkCollision(copy,piece)){
    if(piece.position.y<=0) return null;
    piece={...piece,position:{...piece.position,y:piece.position.y-1}};
  }
  return {board:copy,activeBlock:piece};
}
