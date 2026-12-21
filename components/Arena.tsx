"use client";

import {useMemo} from "react";
import type {Power} from "@/lib/skills";
import Link from "next/link";
import ClearBurst from "@/components/ClearBurst";
import TouchControls, { RotationControls } from "@/components/TouchControls";
import GameBoard from "@/components/GameBoard";

import type { useGame } from "@/hooks/useGame";

import { BLOCK_COLORS } from "@/lib/blocks";

import type { Block } from "@/types/game";

function BlockPreview({
  block,
}: {
  block: Block | null;
}) {
  return (
    <div className="preview-grid flex h-24 items-center justify-center">
      {!block && <span className="text-slate-500">—</span>}
      {block && (
        <div>
          {block.shape.map((row, y) => (
            <div key={y} className="flex">
              {row.map((value, x) => (
                <div
                  key={x}
                  className={value ? "preview-tile" : "preview-gap"}
                  style={{
                    backgroundColor: value
                      ? BLOCK_COLORS[block.color]
                      : "transparent",
                  }}
                />
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Arena({game, online = false, rival, skill, power}: {power?:Power; skill?: React.ReactNode; rival?: React.ReactNode; game: ReturnType<typeof useGame>; online?: boolean}) {

  const confirmed=power?.id && power.cleared===game.clears.length ? power.last : null;
  const {attack,defense,heal}=confirmed??game.lastEffect;
  const burst=game.burst;
  const show=Boolean(confirmed);
  const pending=!!power?.id && !confirmed;
  const display=useMemo(()=>pending?null:show && burst?
    {...burst,effect:{attack,defense,heal}}:burst,[pending,show,burst,attack,defense,heal]);
  return (
    <main className="arena flex min-h-dvh flex-col items-center justify-center gap-5 p-5">

      <h1 className="text-3xl font-black tracking-widest">
        {online ? "BLOCK BATTLE" : <span className="flex gap-5 text-lg tracking-normal"><Link href="/cpu" className="text-amber-300">CPU対戦</Link><Link href="/room" className="text-cyan-300">オンライン対戦 →</Link></span>}
      </h1>

      <div className="playfield flex items-start gap-5">

        {/* 左側 */}
        <div className="side flex w-36 flex-col gap-4">

          <div className="rounded-xl border border-slate-700 bg-slate-900 p-4">
            <h2 className="text-center font-bold">
              HOLD {game.holdBlock && !game.canHold && <small className="text-amber-300">使用済</small>}
            </h2>

            <BlockPreview block={game.holdBlock} />
          </div>

          {!online && (
          <div className="rounded-xl border border-slate-700 bg-slate-900 p-4">
            <h2 className="mb-4 font-bold">
              STATUS
            </h2>

            <p className="text-sm text-green-400">
              HP
            </p>

            <p className="text-xl font-bold">
              {game.player.hp} / {game.player.maxHp}
            </p>

            <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-700">
              <div
                className="h-full bg-green-500 transition-all"
                style={{
                  width: `${
                    (game.player.hp /
                      game.player.maxHp) *
                    100
                  }%`,
                }}
              />
            </div>

            <p className="mt-5 text-sm text-blue-400">
              SHIELD
            </p>

            <p className="text-xl font-bold">
              {game.player.shield}
            </p>

            <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-700">
              <div
                className="h-full bg-blue-500 transition-all"
                style={{
                  width: `${
                    (game.player.shield /
                      game.player.maxShield) *
                    100
                  }%`,
                }}
              />
            </div>
          </div>
          )}

          {skill ?? <div className="rounded-xl border border-slate-700 bg-slate-900 p-4">
            <p className="text-sm text-slate-400">
              LINES
            </p>

            <p className="text-3xl font-black">
              {game.lines}
            </p>

            <p className="mt-4 text-sm text-red-400">
              ATTACK
            </p>

            <p className="text-3xl font-black">
              {game.totalAttack}
            </p>
          </div>}
          <div className="touch-pad"><TouchControls game={game} /></div>
        </div>

        {/* 中央ゲーム盤 */}
        <div className="board-frame relative w-[min(320px,40vw,38dvh)]">
          <GameBoard
            board={game.board}
            activeBlock={game.activeBlock}
          />

          <ClearBurst burst={display} />

          {!online && !game.playing && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 rounded-lg bg-black/70">

              {game.gameOver && (
                <h2 className="text-3xl font-black text-red-500">
                  GAME OVER
                </h2>
              )}

              <button
                onClick={game.startGame}
                className="rounded-xl bg-blue-600 px-8 py-4 text-xl font-black text-white hover:bg-blue-500"
              >
                {game.gameOver ? "RETRY" : "START"}
              </button>
            </div>
          )}
        </div>

        {/* 右側 */}
        <div className="side flex w-36 flex-col gap-4">

          <div className="rounded-xl border border-slate-700 bg-slate-900 p-4">
            <h2 className="text-center font-bold">
              NEXT
            </h2>

            <BlockPreview block={game.nextBlock} />
          </div>

          <div className="effects-panel rounded-xl border border-slate-700 bg-slate-900 p-4">
            <h2 className="mb-4 font-bold">EFFECT
            </h2>

            <div className="space-y-3 text-sm font-bold">
              <p className="text-red-400">
                攻撃 +{attack}
              </p>

              <p className="text-blue-400">
                防御 +{defense}
              </p>

              <p className="text-green-400">
                回復 +{heal}
              </p>
            </div>
          </div>

          {rival ?? <div className="keyboard-help rounded-xl border border-slate-700 bg-slate-900 p-4">
            <h2 className="mb-3 font-bold">
              操作方法
            </h2>

            <div className="space-y-2 text-xs text-slate-300">
              <p>← →　移動</p>
              <p>↓　高速落下</p>
              <p>↑　右回転</p>
              <p>Z　左回転</p>
              <p>Space　瞬間落下</p>
              <p>Shift　保持</p>
            </div>
          </div>}
          <div className="touch-pad"><RotationControls game={game} /></div>
        </div>
      </div>
      <style>{`
        .duel .arena {min-height:0; padding:6px; gap:0} .duel h1{display:none} .duel .board-frame{width:min(310px,38vw,calc(50dvh - 48px))}
        .touch-pad { display: none; }
        @media (any-pointer: coarse) {
          .arena { padding: 8px; gap: 8px; }
          .arena h1 { font-size: 20px; line-height: 24px; }
          .arena .playfield { align-items: stretch; gap: 14px; }
          .arena .board-frame { width: min(320px, 40vw, calc(50dvh - 28px)); align-self: center; }
          .arena .side { width: clamp(148px, 22vw, 210px); gap: 8px; }
          .arena .side > div:not(.touch-pad) { padding: 8px 12px; }
          .arena .side .h-24 { height: 72px; }
          .arena .side .mb-4 { margin-bottom: 4px; }
          .arena .side .mt-5, .arena .side .mt-4 { margin-top: 4px; }
          .arena .side .text-3xl { font-size: 20px; line-height: 24px; }
          .arena .keyboard-help { display: none; }
          .arena .touch-pad { display: block; margin-top: auto; }
        }
      `}</style>
    </main>
  );
}