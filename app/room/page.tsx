"use client";

import { useState } from "react";
import {Pick} from "@/components/SkillPanel";
import Match from "@/components/Match";
import { enter } from "@/lib/firebase";

function normalizeCode(value: string) {
  return value.normalize("NFKC").replace(/[^0-9]/g, "").slice(0, 6);
}

const button = "min-h-14 w-full rounded-xl px-4 py-3 text-lg font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white disabled:cursor-not-allowed";

export default function RoomPage() {
  const [skill,choose]=useState(0);
  const [code, setCode] = useState("");
  const [room, setRoom] = useState<Awaited<ReturnType<typeof enter>> | null>(null);
  const [busy, setBusy] = useState<"create" | "join" | null>(null);
  const [error, setError] = useState("");

  async function connect(create: boolean) {
    if (busy || (!create && code.length !== 6)) return;
    setBusy(create ? "create" : "join");
    setError("");
    try {
      setRoom(await enter(code, create, skill));
    } catch (e) {
      setError(e instanceof Error ? e.message : "接続に失敗しました");
    } finally {
      setBusy(null);
    }
  }

  if (room) return <Match room={room} />;

  return (
    <main className="flex min-h-dvh items-center justify-center px-6 py-8 text-center">
      <section aria-labelledby="room-title" className="w-full min-w-0 max-w-sm">
        <header className="mb-9">
          <div aria-hidden="true" className="mb-4 flex justify-center gap-1.5">
            {["#ff5353", "#499aff", "#43dc93", "#f1f5f9"].map(color => (
              <span key={color} className="size-3 rounded-[3px]" style={{backgroundColor: color}} />
            ))}
          </div>
          <h1 id="room-title" className="text-[clamp(1.5rem,7vw,2rem)] font-black tracking-wider">
            BLOCK BATTLE
          </h1>
          <p className="mt-2 text-sm text-slate-300">1対1 オンライン対戦</p>
        </header>
        <Pick id={skill} choose={choose}/>

        <button type="button" disabled={!!busy} onClick={() => connect(true)}
          className={button + " bg-blue-600 hover:bg-blue-500 disabled:opacity-60"}>
          {busy === "create" ? "作成中…" : "ルームを作成"}
        </button>
        <p className="mt-3 text-sm text-slate-300">作成したら、相手に合言葉を伝えよう</p>

        <form className="mt-8" onSubmit={event => { event.preventDefault(); void connect(false); }}>
          <label htmlFor="room-code" className="mb-4 flex items-center gap-4 text-sm font-bold">
            <span className="h-px flex-1 bg-slate-700" />
            6桁の合言葉で参加
            <span className="h-px flex-1 bg-slate-700" />
          </label>
          <input id="room-code" type="text" inputMode="numeric" autoComplete="off"
            placeholder="000000" value={code} disabled={!!busy}
            onChange={event => { setCode(normalizeCode(event.target.value)); setError(""); }}
            className="block min-h-16 w-full min-w-0 select-text rounded-xl border border-slate-600 bg-slate-900 py-3 pl-[0.22em] text-center font-mono text-3xl tracking-[0.22em] text-white placeholder:text-slate-500 focus:border-cyan-300 focus:outline-2 focus:outline-cyan-300/30" />
          <button type="submit" disabled={!!busy || code.length !== 6}
            className={button + " mt-4 bg-cyan-300 text-slate-950 enabled:hover:bg-cyan-200 disabled:bg-slate-800 disabled:text-slate-400"}>
            {busy === "join" ? "参加中…" : "参加する"}
          </button>
        </form>
        {error && <p role="alert" className="mt-4 text-sm text-red-300 [overflow-wrap:anywhere]">{error}</p>}
      </section>
    </main>
  );
}
