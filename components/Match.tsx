"use client";
import { useEffect, useRef, useState } from "react";
import { useConnection } from "@/hooks/useConnection";
import { deleteDoc, collection, onSnapshot, orderBy, query, serverTimestamp, addDoc } from "firebase/firestore";
import type { enter } from "@/lib/firebase";
import { score, type EventData } from "@/lib/score";
import { useGame } from "@/hooks/useGame";
import { Life, Reaction, Waiting, Result, Countdown } from "./DuelUI";
import {SkillPad,useSkillClock,useWalls} from "./SkillPanel";
import Arena from "./Arena";

type Room = Awaited<ReturnType<typeof enter>>;
type MatchState = ReturnType<typeof score>;

export default function Match({room}: {room: Room}) {
  const [state,setState] = useState<MatchState>();
  const {notice,lost,missing}=useConnection(room,!!state?.closed);
  const [error,fail] = useState("");
  useEffect(() => {
    let stop: (()=>void) | undefined;
    const report = (e: Error) => fail("[R2 / 部屋の監視] "+e.message);
    const unsub = onSnapshot(room.ref, {includeMetadataChanges:true}, snap => {
      const start = snap.data()?.started?.toMillis();
      if (!start || stop || snap.metadata.hasPendingWrites || snap.metadata.fromCache) return;
      const picks=[snap.data()?.hostSkill??0,snap.data()?.guestSkill??0];
      stop = onSnapshot(query(collection(room.ref,"events"),orderBy("at")),
        {includeMetadataChanges:true}, list => {
          if (!list.metadata.fromCache)
            setState(score(start,list.docs.filter(d=>!d.metadata.hasPendingWrites).map(d=>d.data() as EventData),picks));
        }, e=>fail("[R2 / 対戦データ読取] "+e.message));
    },report);
    return () => { unsub(); stop?.(); };
  },[room]);

  if (missing || lost) return <main className="duel-scene">
    <div>
      <h1 className="text-3xl font-black">{missing?"ルームの期限が切れました":state && state.winner>=0?"対戦終了":lost===room.uid?"切断負け":"切断勝ち"}</h1>
      <p className="mt-4">{missing?"もう一度ルームを作成してください":lost===room.uid?"通信が60秒以上途絶えました":"相手の通信が60秒以上途絶えました"}</p>
      <a href="/room" className="duel-back">ルームに戻る</a>
    </div>
  </main>;
  if (error) return <main className="p-10">{error} <a href="/room">戻る</a></main>;
  if (!state) return <Waiting id={room.id} cancel={async()=>{
    try {await deleteDoc(room.ref);location.assign("/room");}
    catch {fail("待機を終了できませんでした。入室状況を確認してください");}
  }} />;
  return <Round key={state.round} room={room} state={state} notice={notice} fail={fail} />;
}

function Round({room,state,notice,fail}: {notice:string; room: Room; state: MatchState; fail:(msg:string)=>void}) {
  const p=state.powers[room.side];
  const now=useSkillClock(!!p.id && state.winner<0);
  const game = useGame(state.winner >= 0 || !!notice,p.fast>now);
  useWalls(p.walls,game.playing,game.addWall);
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

  if (winner >= 0 && notice && !closed) return <main className="duel-scene"><div><p role="status">{notice}</p><a className="duel-back" href="/room">ルームに戻る</a></div></main>;
  if (winner >= 0) return (
    <Result won={winner === side} round={round} lines={game.lines}
      attack={p.damage} hp={players[side].hp} closed={closed}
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
    {count ? <Countdown count={count} /> : <Arena online power={p} skill={p.id ? <SkillPad p={p} enemy={state.powers[1-side]} hp={players[side].hp} now={now}
        enabled={game.playing && !notice} fire={()=>send("skill")}/> : undefined} game={{...game,totalAttack:p.damage,playing:game.playing && !notice,player:players[side]}} />}
    {notice && <div role="status" className="fixed inset-0 z-30 grid place-content-center bg-slate-950/85 p-5 text-center">
      <b className="text-xl text-cyan-200">{notice}</b>
      <p className="mt-3">この画面のままお待ちください</p>
      <a href="/room" className="duel-back">退出してルームに戻る</a>
    </div>}
    {gameOver && <p role="status" className="fixed inset-x-0 top-1/2 bg-slate-950 p-3 text-center">結果を同期中…</p>}
  </div>;
}
