import type { ActiveBlock, Block, Board, PlayerStatus } from "@/types/game";
import { checkCollision, clearLines, createActiveBlock, hardDrop, mergeBlock, moveBlock, rotateBlock } from "./gameLogic";
import { calculateBattleEffect } from "./battleLogic";

export const levels = {
  EASY: {ms:3000, best:0.6, help:"ゆっくり練習・ホールドなし"},
  NORMAL: {ms:2000, best:0.85, help:"ホールドと回復を使う標準戦"},
  HARD: {ms:1000, best:1, help:"次の一手まで読む高速戦"},
};
export type Level = keyof typeof levels;
type Input = "rotateRight" | "moveLeft" | "moveRight" | "hold";
type Choice = {actions:Input[]; board:Board; value:number};

function cost(board:Board) {
  const heights = board[0].map(()=>0);
  let holes=0, rough=0, sum=0;
  for (let y=0;y<board.length;y++) {
    for (let x=0;x<heights.length;x++) {
      if (board[y][x]) heights[x] ||= board.length-y;
      else if (heights[x]) holes++;
    }
  }
  heights.forEach((h,x)=>{ sum+=h; if(x) rough+=Math.abs(h-heights[x-1]); });
  return holes*58 + rough*9 + Math.max(...heights)*6 + sum*2;
}

// Only consider paths executable through the same buttons as the human player.
function options(board:Board, start:ActiveBlock, self:PlayerStatus, level:Level) {
  const choices:Choice[]=[];
  if (checkCollision(board,start)) return choices;
  let piece=start;
  const rotations:Input[]=[];
  const seen=new Set<string>();
  for(let turn=0;turn<4;turn++) {
    const key=JSON.stringify([piece.shape,piece.position]);
    if(seen.has(key)) break;
    seen.add(key);
    for(const dir of [-1,1]) {
      let moving=piece;
      const actions=rotations.slice();
      for(;;) {
        if(dir===-1 || moving!==piece) {
          const {newBoard,clearedRows,clearedCount}=clearLines(mergeBlock(board,hardDrop(board,moving)));
          const e=calculateBattleEffect(clearedRows);
          const heal=level==="EASY"?e.heal:Math.min(e.heal,self.maxHp-self.hp);
          const guard=level==="EASY"?e.defense:Math.min(e.defense,self.maxShield-self.shield);
          const value=[0,100,250,450,700][Math.min(4,clearedCount)]+3*e.attack+guard*3+
            heal*(level!=="EASY" && self.hp<=35?7:3)-cost(newBoard);
          choices.push({board:newBoard,value,actions:actions.slice()});
        }
        const next=moveBlock(board,moving,dir,0);
        if(next===moving) break;
        moving=next;
        actions.push(dir===1?"moveRight":"moveLeft");
      }
    }
    piece=rotateBlock(board,piece);
    rotations.push("rotateRight");
  }
  return choices;
}

export function plan(board:Board, active:ActiveBlock, next:Block, held:Block|null,
  self:PlayerStatus, level:Level, random=Math.random):Input[] {
  const moves=options(board,active,self,level);
  if(level!=="EASY") {
    const swaps=options(board,createActiveBlock(held??next),self,level);
    for(const m of swaps) {
      m.actions.unshift("hold");
      m.value-=7;
      moves.push(m);
    }
  }
  if(!moves.length) return [];
  if(level==="HARD") {
    const upcoming=createActiveBlock(next);
    for(const move of moves) {
      if(move.actions[0]==="hold" && !held) continue;
      const future=options(move.board,upcoming,self,level);
      move.value+=future.length ? 0.55*(Math.max(...future.map(f=>f.value))+cost(move.board)) : -10000;
    }
  }
  moves.sort((a,b)=>b.value-a.value || a.actions.length-b.actions.length);
  if(random()<levels[level].best || moves.length===1) return moves[0].actions;
  const limit=Math.min(moves.length-1,level==="EASY"?12:4);
  return moves[1+Math.floor(random()*limit)].actions;
}
