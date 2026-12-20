import type { Block, BlockType, BlockColor } from "@/types/game";

// ゲーム盤のサイズ
export const BOARD_WIDTH = 10;
export const BOARD_HEIGHT = 20;

// ブロックの表示色
export const BLOCK_COLORS: Record<BlockColor, string> = {
  red: "#FF4141",
  blue: "#3185FF",
  green: "#32D977",
  white: "#FFFFFF",
};

// ブロック定義
export const BLOCKS: Record<BlockType, Block> = {
  I: {
    type: "I",
    shape: [
      [1, 1, 1, 1],
    ],
    color: "red",
    effect: "attack",
  },

  T: {
    type: "T",
    shape: [
      [0, 1, 0],
      [1, 1, 1],
    ],
    color: "red",
    effect: "attack",
  },

  S: {
    type: "S",
    shape: [
      [0, 1, 1],
      [1, 1, 0],
    ],
    color: "blue",
    effect: "defense",
  },

  Z: {
    type: "Z",
    shape: [
      [1, 1, 0],
      [0, 1, 1],
    ],
    color: "blue",
    effect: "defense",
  },

  L: {
    type: "L",
    shape: [
      [0, 0, 1],
      [1, 1, 1],
    ],
    color: "green",
    effect: "heal",
  },

  J: {
    type: "J",
    shape: [
      [1, 0, 0],
      [1, 1, 1],
    ],
    color: "green",
    effect: "heal",
  },

  O: {
    type: "O",
    shape: [
      [1, 1],
      [1, 1],
    ],
    color: "white",
    effect: "none",
  },
};

// ランダムなブロックを生成
export function getRandomBlock(): Block {
  const types = Object.keys(BLOCKS) as BlockType[];

  const randomType =
    types[Math.floor(Math.random() * types.length)];

  return {
    ...BLOCKS[randomType],
    shape: BLOCKS[randomType].shape.map((row) => [...row]),
  };
}