"use client";
import { useEffect, useRef, useState } from "react";
import { collection, onSnapshot, orderBy, query, serverTimestamp, addDoc } from "firebase/firestore";
import type { enter } from "@/lib/firebase";
import { score, type EventData } from "@/lib/score";
import { useGame } from "@/hooks/useGame";
import { Life, Reaction, Waiting, Result, Countdown } from "./DuelUI";
import Arena from "./Arena";

type Room = Awaited<ReturnType<typeof enter>>;
type MatchState = ReturnType<typeof score>;

export default function Match({room}: {room: Room}) {
  const [state,setState] = useState<MatchState>();
  const [error,fail] = useState("");
  useEffect(() => {
    let stop: (()=>void) | undefined;
    const report = (e: Error) => fail("[R2 / 部屋の監視] "+e.message);
    const unsub = onSnapshot(room.ref, snap => {
      const start = snap.data()?.started?.toMillis();
      if (!start || stop) return;
      stop = onSnapshot(query(collection(room.ref,"events"),orderBy("at")),
        {includeMetadataChanges:true}, list => {
          if (!list.metadata.fromCache)
            setState(score(start,list.docs.filter(d=>!d.metadata.hasPendingWrites).map(d=>d.data() as EventData)));
        }, e=>fail("[R2 / 対戦データ読取] "+e.message));
    },report);
    return () => { unsub(); stop?.(); };
  },[room]);

  if (error) return <main className="p-10">{error} <a href="/room">戻る</a></main>;
  if (!state) return <Waiting id={room.id} />;
  return <Round key={state.round} room={room} state={state} fail={fail} />;
}

function Round({room,state,fail}: {room: Room; state: MatchState; fail:(msg:string)=>void}) {
  const game = useGame(state.winner >= 0);
  const {startGame,clears,gameOver} = game;
  const {side,ref} = room;
  const {round,start,winner,players,closed,votes} = state;
  const [count,setCount] = useState(3);
  const sync = game.sync;
  useEffect(()=>{ if (!count) sync(players[side]); },[sync,players,side,count]);
  const sent = useRef(0);
  const lost = useRef(false);
  const queue = useRef(Promise.resolve());
  const opponent = players[1-side];

  function send(kind: EventData["kind"], effect = {attack:0,defense:0,heal:0}) {
    queue.current = queue.current.then(async () => {
      await addDoc(collection(ref,"events"),{...effect,kind,round,side,at:serverTimestamp()});
    }).catch(e=>fail("[R2 / 対戦データ送信] "+e.message));
    return queue.current;
  }

  useEffect(()=>{
    if (winner >= 0) return;
    const timer = window.setInterval(()=>{
      const left = Math.max(0,Math.min(3,Math.ceil((start+3000-Date.now())/1000)));
      setCount(left);
      if (!left) { clearInterval(timer); startGame(); }
    },50);
    return ()=>clearInterval(timer);
  },[start,startGame,winner]);

  useEffect(()=>{
    if (winner >= 0) return;
    while (sent.current < clears.length) send("clear",clears[sent.current++]);
    if (gameOver && !lost.current) { lost.current = true; send("lose"); }
  });

  if (winner >= 0) return (
    <Result won={winner === side} round={round} lines={game.lines}
      attack={game.totalAttack} hp={players[side].hp} closed={closed}
      voted={votes[side]} invited={votes[1-side]}
      again={()=>send("again")}
      leave={async()=>{ if (!closed) await send("exit"); location.assign("/room"); }} />
  );

  return <div className="duel">
    <header className="duel-hud">
      <Life player={players[side]} />
      <div className="round-mark">ROUND {round}
        <button type="button" onClick={()=>{if(confirm("降参して退出しますか？")) send("exit");}}>降参</button>
      </div>
      <Life player={opponent} enemy />
    </header>
    <Reaction hp={players[side].hp} shield={players[side].shield} />
    {count ? <Countdown count={count} /> : <Arena online game={{...game,player:players[side]}} />}
    {gameOver && <p role="status" className="fixed inset-x-0 top-1/2 bg-slate-950 p-3 text-center">結果を同期中…</p>}
  </div>;
}
