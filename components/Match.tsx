"use client";
import { useEffect, useRef, useState } from "react";
import { collection, onSnapshot, orderBy, query, serverTimestamp, addDoc } from "firebase/firestore";
import type { enter } from "@/lib/firebase";
import { score, type EventData } from "@/lib/score";
import { useGame } from "@/hooks/useGame";
import Arena from "./Arena";

type Room = Awaited<ReturnType<typeof enter>>;
type MatchState = ReturnType<typeof score>;
const button = "rounded-xl bg-blue-600 px-5 py-3 font-bold disabled:opacity-50";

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
  if (!state) return <main className="grid min-h-dvh place-content-center gap-6 text-center">
    <p>ルームコード</p><b className="text-5xl tracking-widest text-cyan-300">{room.id}</b>
    <p>対戦相手を待っています</p><a href="/room">戻る</a></main>;
  return <Round key={state.round} room={room} state={state} fail={fail} />;
}

function Round({room,state,fail}: {room: Room; state: MatchState; fail:(msg:string)=>void}) {
  const game = useGame();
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

  if (winner >= 0) return <main className="grid min-h-dvh place-content-center gap-6 text-center">
    <p>ROUND {round}</p>
    <h1 className="text-5xl font-black">{winner===side ? "YOU WIN" : "YOU LOSE"}</h1>
    <p>{game.lines} LINES　/　攻撃 {game.totalAttack}</p>
    {closed ? <p>対戦終了</p> : <button className={button} disabled={votes[side]} onClick={()=>send("again")}>
      {votes[side] ? "相手を待っています" : votes[1-side] ? "再戦を受ける" : "再戦する"}</button>}
    <button onClick={async()=>{if (!closed) await send("exit"); location.assign("/room");}}>ルームに戻る</button>
  </main>;
  return <div className="duel">
    <header className="flex items-center justify-center gap-5 py-3 font-bold">
      <span>ROUND {round}</span><span className="text-red-300">相手 HP {opponent.hp}</span>
      <span className="text-blue-300">防御 {opponent.shield}</span>
      <button onClick={()=>{if(confirm("降参して退出しますか？")) send("exit");}}>退出</button>
    </header>
    {count ? <div className="grid h-[70dvh] place-content-center text-center">READY
      <strong className="text-9xl text-cyan-300">{count}</strong></div>
      : <Arena online game={{...game,player:players[side]}} />}
    {gameOver && <p className="text-center">結果を同期中…</p>}
  </div>;
}
