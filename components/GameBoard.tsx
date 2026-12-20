"use client";

import { useEffect, useRef } from "react";

import type {
  Board,
  ActiveBlock,
  BlockType,
} from "@/types/game";

import {
  BOARD_WIDTH,
  BOARD_HEIGHT,
  BLOCKS,
  BLOCK_COLORS,
} from "@/lib/blocks";

import { getGhostBlock } from "@/lib/gameLogic";

interface Props {
  board: Board;
  activeBlock: ActiveBlock | null;
}

const CELL_SIZE = 32;

export default function GameBoard({
  board,
  activeBlock,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) return;

    const ctx = canvas.getContext("2d");

    if (!ctx) return;

    // 背景
    ctx.fillStyle = "#080D19";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // グリッド
    ctx.strokeStyle = "#1B2538";
    ctx.lineWidth = 1;

    for (let y = 0; y < BOARD_HEIGHT; y++) {
      for (let x = 0; x < BOARD_WIDTH; x++) {
        ctx.strokeRect(
          x * CELL_SIZE,
          y * CELL_SIZE,
          CELL_SIZE,
          CELL_SIZE
        );
      }
    }

    // 1マス描画
    const drawCell = (
      x: number,
      y: number,
      type: BlockType,
      ghost = false
    ) => {
      const color = BLOCK_COLORS[BLOCKS[type].color];

      const px = x * CELL_SIZE;
      const py = y * CELL_SIZE;

      ctx.save();

      if (ghost) {
        ctx.globalAlpha = 0.35;
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;

        ctx.strokeRect(
          px + 3,
          py + 3,
          CELL_SIZE - 6,
          CELL_SIZE - 6
        );
      } else {
        ctx.fillStyle = color;

        ctx.beginPath();

        ctx.roundRect(
          px + 1.5,
          py + 1.5,
          CELL_SIZE - 3,
          CELL_SIZE - 3,
          4
        );

        ctx.fill();

        // 上部のハイライト
        ctx.fillStyle = "rgba(255,255,255,0.3)";

        ctx.fillRect(
          px + 5,
          py + 4,
          CELL_SIZE - 10,
          3
        );

        // 下部の影
        ctx.fillStyle = "rgba(0,0,0,0.2)";

        ctx.fillRect(
          px + 5,
          py + CELL_SIZE - 7,
          CELL_SIZE - 10,
          3
        );
      }

      ctx.restore();
    };

    // 固定済みブロック
    board.forEach((row, y) => {
      row.forEach((cell, x) => {
        if (cell !== null) {
          drawCell(x, y, cell);
        }
      });
    });

    if (!activeBlock) return;

    // 落下予定位置
    const ghost = getGhostBlock(board, activeBlock);

    ghost.shape.forEach((row, y) => {
      row.forEach((value, x) => {
        if (value) {
          drawCell(
            ghost.position.x + x,
            ghost.position.y + y,
            ghost.type,
            true
          );
        }
      });
    });

    // 落下中のブロック
    activeBlock.shape.forEach((row, y) => {
      row.forEach((value, x) => {
        if (value) {
          drawCell(
            activeBlock.position.x + x,
            activeBlock.position.y + y,
            activeBlock.type
          );
        }
      });
    });
  }, [board, activeBlock]);

  return (
    <canvas
      ref={canvasRef}
      width={BOARD_WIDTH * CELL_SIZE}
      height={BOARD_HEIGHT * CELL_SIZE}
      className="block w-full rounded-lg border-2 border-slate-600"
    />
  );
}