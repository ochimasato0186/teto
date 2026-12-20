import type {
  Board,
  Block,
  ActiveBlock,
  Cell,
} from "@/types/game";

import {
  BOARD_WIDTH,
  BOARD_HEIGHT,
  getRandomBlock,
} from "@/lib/blocks";

// ==============================
// ゲーム盤の初期化
// ==============================
export function createBoard(): Board {
  return Array.from(
    { length: BOARD_HEIGHT },
    () => Array<Cell>(BOARD_WIDTH).fill(null)
  );
}

// ==============================
// ブロック生成
// ==============================
export function createActiveBlock(
  block: Block = getRandomBlock()
): ActiveBlock {
  return {
    ...block,
    shape: block.shape.map((row) => [...row]),

    position: {
      x: Math.floor(
        (BOARD_WIDTH - block.shape[0].length) / 2
      ),
      y: 0,
    },
  };
}

// ==============================
// 衝突判定
// ==============================
export function checkCollision(
  board: Board,
  block: ActiveBlock
): boolean {
  const { shape, position } = block;

  for (let y = 0; y < shape.length; y++) {
    for (let x = 0; x < shape[y].length; x++) {

      if (shape[y][x] === 0) continue;

      const newX = position.x + x;
      const newY = position.y + y;

      // 左右の壁
      if (newX < 0 || newX >= BOARD_WIDTH) {
        return true;
      }

      // 床
      if (newY >= BOARD_HEIGHT) {
        return true;
      }

      // 固定済みブロック
      if (newY >= 0 && board[newY][newX] !== null) {
        return true;
      }
    }
  }

  return false;
}

// ==============================
// ブロック移動
// ==============================
export function moveBlock(
  board: Board,
  block: ActiveBlock,
  dx: number,
  dy: number
): ActiveBlock {
  const movedBlock: ActiveBlock = {
    ...block,

    position: {
      x: block.position.x + dx,
      y: block.position.y + dy,
    },
  };

  if (checkCollision(board, movedBlock)) {
    return block;
  }

  return movedBlock;
}

// ==============================
// 右回転・左回転
// ==============================
export function rotateBlock(
  board: Board,
  block: ActiveBlock,
  clockwise: boolean = true
): ActiveBlock {

  // 四角は回転不要
  if (block.type === "O") return block;

  const shape = block.shape;

  const rotatedShape = shape[0].map((_, index) =>
    shape.map((row) => row[index])
  );

  if (clockwise) {
    rotatedShape.forEach((row) => row.reverse());
  } else {
    rotatedShape.reverse();
  }

  // 壁際での回転位置補正
  const offsets = [
    { x: 0, y: 0 },
    { x: -1, y: 0 },
    { x: 1, y: 0 },
    { x: -2, y: 0 },
    { x: 2, y: 0 },
    { x: -3, y: 0 },
    { x: 3, y: 0 },
    { x: 0, y: -1 },
    { x: 0, y: -2 },
    { x: 0, y: -3 },
  ];

  for (const offset of offsets) {
    const rotatedBlock: ActiveBlock = {
      ...block,
      shape: rotatedShape,

      position: {
        x: block.position.x + offset.x,
        y: block.position.y + offset.y,
      },
    };

    if (
      rotatedBlock.position.y >= 0 &&
      !checkCollision(board, rotatedBlock)
    ) {
      return rotatedBlock;
    }
  }

  return block;
}

// ==============================
// ハードドロップ
// ==============================
export function hardDrop(
  board: Board,
  block: ActiveBlock
): ActiveBlock {
  let currentBlock = block;

  while (true) {
    const nextBlock = moveBlock(
      board,
      currentBlock,
      0,
      1
    );

    if (nextBlock === currentBlock) {
      break;
    }

    currentBlock = nextBlock;
  }

  return currentBlock;
}

// ==============================
// ブロック固定
// ==============================
export function mergeBlock(
  board: Board,
  block: ActiveBlock
): Board {
  const newBoard = board.map((row) => [...row]);

  const { shape, position, type } = block;

  shape.forEach((row, y) => {
    row.forEach((value, x) => {

      if (value === 0) return;

      const boardX = position.x + x;
      const boardY = position.y + y;

      if (
        boardY >= 0 &&
        boardY < BOARD_HEIGHT &&
        boardX >= 0 &&
        boardX < BOARD_WIDTH
      ) {
        newBoard[boardY][boardX] = type;
      }
    });
  });

  return newBoard;
}

// ==============================
// ライン消去
// ==============================
export function clearLines(board: Board): {
  newBoard: Board;
  clearedRows: Board;
  clearedCount: number;
} {
  const clearedRows: Board = [];
  const remainingRows: Board = [];

  for (const row of board) {

    // 横一列すべて埋まっている
    if (row.every((cell) => cell !== null)) {
      clearedRows.push([...row]);
    } else {
      remainingRows.push([...row]);
    }
  }

  // 消えた分だけ上部に空行を追加
  while (remainingRows.length < BOARD_HEIGHT) {
    remainingRows.unshift(
      Array<Cell>(BOARD_WIDTH).fill(null)
    );
  }

  return {
    newBoard: remainingRows,
    clearedRows,
    clearedCount: clearedRows.length,
  };
}

// ==============================
// ゴーストブロック
// 落下予定位置の取得
// ==============================
export function getGhostBlock(
  board: Board,
  block: ActiveBlock
): ActiveBlock {
  return hardDrop(board, block);
}

// ==============================
// ゲームオーバー判定
// ==============================
export function isGameOver(
  board: Board,
  nextBlock: ActiveBlock
): boolean {
  return checkCollision(board, nextBlock);
}