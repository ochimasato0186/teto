"use client";

import { useEffect, useRef } from "react";
import { BLOCKS, BLOCK_COLORS, BOARD_WIDTH, BOARD_HEIGHT } from "@/lib/blocks";
import type { useGame } from "@/hooks/useGame";

type Props = { burst: ReturnType<typeof useGame>["burst"] };
const w = BOARD_WIDTH * 32;
const h = BOARD_HEIGHT * 32;

export default function ClearBurst({ burst }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    const panel = canvas?.parentElement;
    if (!canvas || !ctx || !panel || !burst) return;
    const { indices, rows, effect } = burst;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const strength = Math.min(4, rows.length);
    const shake = reduced ? null : panel.animate(
      [0, -1, 0.8, -0.5, 0.25, 0].map(k => ({
        transform: "translateX(" + k * strength * 2 + "px)"
      })), { duration: 150 + strength * 32 }
    );
    const pieces = rows.flatMap((row, i) => row.flatMap((cell, x) => {
      if (!cell || reduced) return [];
      const color = BLOCK_COLORS[BLOCKS[cell].color];
      return Array.from({ length: 5 }, () => ({
        x: x * 32 + 16, y: indices[i] * 32 + 16,
        vx: Math.random() * 140 - 70,
        vy: -35 - Math.random() * 130,
        size: 3 + Math.random() * 6, color
      }));
    }));
    const labels = [
      ["", "DOUBLE", "TRIPLE", "PERFECT BURST"][strength - 1],
      effect.attack ? "ATTACK +" + effect.attack : "",
      effect.defense ? "SHIELD +" + effect.defense : "",
      effect.heal ? "HEAL +" + effect.heal : ""
    ];
    const colors = ["#ffdf77", "#ff7979", "#72c4ff", "#69ffad"];
    const top = Math.max(66, Math.min(h - 132, indices[0] * 32 - 60));
    const start = performance.now();
    let frame = 0;
    function draw(now: number) {
      if (!ctx) return;
      const ms = Math.max(0, now - start);
      ctx.clearRect(0, 0, w, h);
      if (ms >= 950) return;
      ctx.save();
      if (ms < 180) {
        ctx.fillStyle = "#efffff";
        ctx.globalAlpha = (reduced ? 0.2 : 0.85) * (1 - ms / 180);
        for (const i of indices) ctx.fillRect(0, i * 32, w, 32);
      }
      const t = ms / 640;
      if (t < 1) {
        ctx.globalAlpha = 1 - t * t;
        for (const p of pieces) {
          ctx.save();
          ctx.translate(p.x + p.vx * t, p.y + p.vy * t + 100 * t * t);
          ctx.rotate(t * p.vx * 0.14);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -2, p.size, 4);
          ctx.restore();
        }
      }
      ctx.globalAlpha = Math.min(1, (950 - ms) / 300);
      ctx.textAlign = "center";
      ctx.font = "900 24px Arial, sans-serif";
      ctx.lineWidth = 6;
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#070e20";
      let y = top - (reduced ? 0 : 32 * Math.min(ms / 650, 1));
      labels.forEach((label, i) => {
        if (!label) return;
        ctx.fillStyle = colors[i];
        ctx.strokeText(label, w / 2, y);
        ctx.fillText(label, w / 2, y);
        y += 30;
      });
      ctx.restore();
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      shake?.cancel();
      ctx.clearRect(0, 0, w, h);
    };
  }, [burst]);

  return <canvas ref={ref} width={w} height={h} aria-hidden="true"
    className="pointer-events-none absolute inset-[2px] w-[calc(100%-4px)] rounded-lg" />;
}
