import { INITIAL_PLAYER_STATUS, applySupport, takeDamage } from "./battleLogic";
import type { BattleEffect } from "../types/game";

export type EventData = BattleEffect & {
  kind: "clear" | "lose" | "again" | "exit";
  side: number; round: number; at: { toMillis(): number };
};

function initial(start: number, round: number) {
  return { start, round, winner: -1, closed: false, votes: [false,false],
    players: [{...INITIAL_PLAYER_STATUS},{...INITIAL_PLAYER_STATUS}] };
}

export function score(start: number, events: EventData[]) {
  let match = initial(start, 1);
  for (const e of events) {
    if (match.closed || match.round !== e.round) continue;
    const me = e.side, other = 1-me;
    if (e.kind === "exit") {
      match.closed = true;
      if (match.winner < 0) match.winner = other;
    } else if (match.winner >= 0) {
      if (e.kind === "again") match.votes[me] = true;
      if (match.votes.every(Boolean)) match = initial(e.at.toMillis(),match.round+1);
    } else if (e.kind === "lose") match.winner = other;
    else if (e.kind === "clear") {
      match.players[me] = applySupport(match.players[me],e);
      match.players[other] = takeDamage(match.players[other],e.attack);
      if (!match.players[other].hp) match.winner = me;
    }
  }
  return match;
}
