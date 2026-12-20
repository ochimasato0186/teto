"use client";
import { useEffect, useState } from "react";
import { enter } from "@/lib/firebase";

export default function RoomPage() {
  const [code, setCode] = useState("");
  const [room, setRoom] = useState<Awaited<ReturnType<typeof enter>> | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => room?.watch(setReady, e => setError(e.message)), [room]);
  async function connect(create: boolean) {
    setBusy(true);
    setError("");
    try { setRoom(await enter(code, create)); }
    catch (e) { setError(e instanceof Error ? e.message : "接続失敗"); }
    finally { setBusy(false); }
  }
  return <main className="grid min-h-dvh place-items-center p-5">
    <section className="grid w-full max-w-sm gap-5 rounded-3xl border border-slate-700 bg-slate-900 p-7 text-center">
      <h1 className="text-2xl font-black tracking-widest">BLOCK BATTLE</h1>
      {room ? <>
        <p>ルームコード</p>
        <strong className="select-text font-mono text-5xl tracking-widest">{room.id}</strong>
        <p className="text-cyan-300">{ready ? "2 / 2　マッチング成功！" : "1 / 2　対戦相手を待っています"}</p>
      </> : <>
        <button disabled={busy} className="rounded-xl bg-blue-600 p-4 font-bold" onClick={() => connect(true)}>ルームを作成</button>
        <label className="grid gap-3 border-t border-slate-700 pt-5">合言葉で参加
          <input className="rounded-xl bg-slate-950 p-3 text-center font-mono text-3xl tracking-widest" placeholder="000000" inputMode="numeric" value={code} onChange={e => setCode(e.target.value.replace(/\D/g,"").slice(0,6))}/>
        </label>
        <button disabled={busy || code.length !== 6} className="rounded-xl bg-cyan-400 p-4 font-bold text-slate-950 disabled:opacity-40" onClick={() => connect(false)}>参加する</button>
      </>}
      {busy && <p>接続中…</p>}
      {error && <p role="alert" className="break-words text-red-300">{error}</p>}
    </section>
  </main>;
}
