import {power,ready} from "./skills";
import { INITIAL_PLAYER_STATUS, applySupport, takeDamage } from "./battleLogic";
import type { BattleEffect } from "../types/game";

export type EventData = BattleEffect & {
  lines?: number; kind: "skill" | "clear" | "lose" | "again" | "exit";
  side: number; round: number; at: { toMillis(): number };
};

function initial(start: number, round: number, picks:number[]) {
  return { start, round, winner: -1, closed: false, votes: [false,false],
    powers:[power(picks[0]),power(picks[1])], players: [{...INITIAL_PLAYER_STATUS},{...INITIAL_PLAYER_STATUS}] };
}

export function score(start: number, events: EventData[], picks:number[]=[0,0]) {
  let match = initial(start, 1,picks);
  for (const e of events) {
    if (match.closed || match.round !== e.round) continue;
    const me = e.side, other = 1-me;
    const p=match.powers[me], target=match.powers[other], now=e.at.toMillis();
    if (e.kind === "exit") {
      match.closed = true;
      if (match.winner < 0) match.winner = other;
    } else if (match.winner >= 0) {
      if (e.kind === "again") match.votes[me] = true;
      if (match.votes.every(Boolean)) match = initial(e.at.toMillis(),match.round+1,picks);
    } else if (e.kind === "lose") match.winner = other;
    else if(e.kind==="skill"){
      const user=match.players[me];
      if(!ready(p,user.hp,now)) continue;
      p.charge=0;
      switch(p.id){
        case 1: p.guard=50; break;
        case 2: user.hp=user.maxHp; user.shield=user.maxShield; break;
        case 3: p.awake=true; break;
        case 4: target.walls.push(now); break;
        case 5: target.fast=now+30000; break;
        case 6: p.rage=now+10000; break;
      }
    } else if(e.kind==="clear"){
      const lines=e.lines??0;
      if(p.id && !p.awake) p.charge=Math.min(100,p.charge+10*lines);
      if(p.awake && lines===4) p.factor*=2;
      const boost=p.rage>now?2:1;
      const attack=e.attack*boost*p.factor;
      p.damage+=attack;
      const absorbed=Math.min(target.guard,attack);
      target.guard-=absorbed;
      const before=match.players[me];
      p.cleared++;
      match.players[me]=applySupport(match.players[me],{attack,defense:e.defense*boost,heal:e.heal*boost});
      p.last={attack,defense:match.players[me].shield-before.shield,heal:match.players[me].hp-before.hp};
      match.players[other]=takeDamage(match.players[other],attack-absorbed);
      if (!match.players[other].hp) match.winner = me;
    }
  }
  return match;
}
