"use client";

import { useEffect, useRef } from "react";
import type { useGame } from "@/hooks/useGame";

type Game = ReturnType<typeof useGame>;

function Control({ label, title, run, repeat = false, accent = false }: {
  label: string; title: string; run: () => void; repeat?: boolean; accent?: boolean;
}) {
  const timer = useRef<number | undefined>(undefined);
  function stop() {
    window.clearTimeout(timer.current);
    timer.current = undefined;
  }
  useEffect(() => {
    window.addEventListener("blur", stop);
    document.addEventListener("visibilitychange", stop);
    return () => {
      stop();
      window.removeEventListener("blur", stop);
      document.removeEventListener("visibilitychange", stop);
    };
  }, []);
  return (
    <button type="button" aria-label={title}
      className={`h-16 rounded-2xl border font-black shadow-lg active:bg-cyan-500 ${accent ? "border-blue-400 bg-blue-600 text-lg" : "border-slate-600 bg-slate-800 text-2xl"}`}
      style={{ touchAction: "none", WebkitTouchCallout: "none" }}
      onContextMenu={e => e.preventDefault()}
      onPointerDown={e => {
        if (e.button !== 0) return;
        stop();
        e.currentTarget.setPointerCapture(e.pointerId);
        run();
        if (repeat) {
          const tick = () => {
            run();
            timer.current = window.setTimeout(tick, 75);
          };
          timer.current = window.setTimeout(tick, 200);
        }
      }}
      onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop}
      onClick={e => { if (e.detail === 0) run(); }}>
      {label}
    </button>
  );
}

export default function TouchControls({ game }: { game: Game }) {
  if (!game.playing) return null;
  return (
    <div className="grid grid-cols-2 gap-2">
      <Control label="←" title="左に移動" run={game.moveLeft} repeat />
      <Control label="→" title="右に移動" run={game.moveRight} repeat />
      <Control label="↓" title="高速落下" run={game.moveDown} repeat />
      <Control label="HOLD" title="保持" run={game.hold} accent />
    </div>
  );
}

export function RotationControls({ game }: { game: Game }) {
  if (!game.playing) return null;
  return (
    <div className="grid grid-cols-2 gap-2">
      <Control label="↶" title="左回転" run={game.rotateLeft} />
      <Control label="↷" title="右回転" run={game.rotateRight} />
      <div className="col-span-2 grid">
        <Control label="DROP" title="瞬間落下" run={game.drop} accent />
      </div>
    </div>
  );
}
