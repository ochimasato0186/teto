"use client";

import { useCallback, useEffect, useReducer } from "react";

import type {
  Board,
  Block,
  ActiveBlock,
  PlayerStatus,
  BattleEffect,
} from "@/types/game";

import { wall } from "@/lib/skills";
import { getRandomBlock } from "@/lib/blocks";

import {
  createBoard,
  createActiveBlock,
  moveBlock,
  rotateBlock,
  hardDrop,
  mergeBlock,
  clearLines,
  isGameOver,
} from "@/lib/gameLogic";

import {
  INITIAL_PLAYER_STATUS,
  calculateBattleEffect,
  applySupport,
} from "@/lib/battleLogic";

interface GameState {
  board: Board;
  activeBlock: ActiveBlock | null;
  nextBlock: Block | null;
  holdBlock: Block | null;
  canHold: boolean;
  player: PlayerStatus;
  lastEffect: BattleEffect;
  totalAttack: number;
  lines: number;
  clears: (BattleEffect & {lines:number})[];
  burst: { rows: Board; indices: number[]; effect: BattleEffect } | null;
  gameOver: boolean;
  playing: boolean;
}

type Action =
  | {type:"WALL";seed:number}
  | {type: 'SYNC'; player: PlayerStatus}
  | { type: "START"; first: Block; next: Block }
  | { type: "LEFT" }
  | { type: "RIGHT" }
  | { type: "DOWN"; next: Block }
  | { type: "ROTATE_RIGHT" }
  | { type: "ROTATE_LEFT" }
  | { type: "DROP"; next: Block }
  | { type: "HOLD"; next: Block };

function createInitialState(): GameState {
  return {
    board: createBoard(),
    activeBlock: null,
    nextBlock: null,
    holdBlock: null,
    canHold: true,
    player: { ...INITIAL_PLAYER_STATUS },
    lastEffect: {
      attack: 0,
      defense: 0,
      heal: 0,
    },
    totalAttack: 0,
    lines: 0,
    clears: [],
    burst: null,
    gameOver: false,
    playing: false,
  };
}

// ブロック固定・ライン消去・戦闘処理
function lockBlock(
  state: GameState,
  block: ActiveBlock,
  next: Block
): GameState {
  if (!state.nextBlock) return state;

  const mergedBoard = mergeBlock(state.board, block);

  const {
    newBoard,
    clearedRows,
    clearedCount,
  } = clearLines(mergedBoard);

  const effect = calculateBattleEffect(clearedRows);

  const newPlayer = applySupport(state.player, effect);

  const newActiveBlock = createActiveBlock(
    state.nextBlock
  );

  const gameOver = isGameOver(
    newBoard,
    newActiveBlock
  );

  return {
    ...state,
    board: newBoard,
    activeBlock: gameOver ? null : newActiveBlock,
    nextBlock: next,
    canHold: true,
    player: newPlayer,
    lastEffect:
      clearedCount > 0 ? effect : state.lastEffect,
    totalAttack: state.totalAttack + effect.attack,
    clears: clearedCount ? [...state.clears, {...effect,lines:clearedCount}] : state.clears,
    lines: state.lines + clearedCount,
    burst: clearedCount ? {
      rows: clearedRows,
      indices: mergedBoard.flatMap((row, i) =>
        row.every(cell => cell !== null) ? [i] : []
      ),
      effect: {
        attack: effect.attack,
        defense: newPlayer.shield - state.player.shield,
        heal: newPlayer.hp - state.player.hp,
      },
    } : state.burst,
    gameOver,
    playing: !gameOver,
  };
}

// ゲーム状態管理
function gameReducer(
  state: GameState,
  action: Action
): GameState {
  if (action.type === "SYNC") return {...state, player: action.player};
  if (action.type === "START") {
    return {
      ...createInitialState(),
      activeBlock: createActiveBlock(action.first),
      nextBlock: action.next,
      playing: true,
    };
  }

  if (
    !state.playing ||
    !state.activeBlock ||
    !state.nextBlock
  ) {
    return state;
  }

  const block = state.activeBlock;

  if(action.type==="WALL"){
    const changed=wall(state.board,state.activeBlock,action.seed);
    return changed ? {...state,...changed} : {...state,activeBlock:null,playing:false,gameOver:true};
  }
  switch (action.type) {
    case "LEFT":
      return {
        ...state,
        activeBlock: moveBlock(
          state.board,
          block,
          -1,
          0
        ),
      };

    case "RIGHT":
      return {
        ...state,
        activeBlock: moveBlock(
          state.board,
          block,
          1,
          0
        ),
      };

    case "DOWN": {
      const moved = moveBlock(
        state.board,
        block,
        0,
        1
      );

      if (moved === block) {
        return lockBlock(state, block, action.next);
      }

      return {
        ...state,
        activeBlock: moved,
      };
    }

    case "ROTATE_RIGHT":
      return {
        ...state,
        activeBlock: rotateBlock(
          state.board,
          block,
          true
        ),
      };

    case "ROTATE_LEFT":
      return {
        ...state,
        activeBlock: rotateBlock(
          state.board,
          block,
          false
        ),
      };

    case "DROP": {
      const droppedBlock = hardDrop(
        state.board,
        block
      );

      return lockBlock(
        state,
        droppedBlock,
        action.next
      );
    }

    case "HOLD": {
      if (!state.canHold) return state;

      const newBlock = createActiveBlock(
        state.holdBlock ?? state.nextBlock
      );

      const gameOver = isGameOver(
        state.board,
        newBlock
      );

      return {
        ...state,
        holdBlock: {
          type: block.type,
          shape: block.shape.map((row) => [...row]),
          color: block.color,
          effect: block.effect,
        },
        activeBlock: gameOver ? null : newBlock,
        nextBlock: state.holdBlock
          ? state.nextBlock
          : action.next,
        canHold: false,
        gameOver,
        playing: !gameOver,
      };
    }

    default:
      return state;
  }
}

export function useGame(paused = false, fast=false) {
  const addWall=useCallback((seed:number)=>dispatch({type:"WALL",seed}),[]);
  const [state, dispatch] = useReducer(
    gameReducer,
    undefined,
    createInitialState
  );

  const sync = useCallback((player: PlayerStatus) => dispatch({type:"SYNC",player}), []);
  const startGame = useCallback(() => {
    dispatch({
      type: "START",
      first: getRandomBlock(),
      next: getRandomBlock(),
    });
  }, []);

  const moveLeft = useCallback(() => {
    dispatch({ type: "LEFT" });
  }, []);

  const moveRight = useCallback(() => {
    dispatch({ type: "RIGHT" });
  }, []);

  const moveDown = useCallback(() => {
    dispatch({
      type: "DOWN",
      next: getRandomBlock(),
    });
  }, []);

  const rotateRight = useCallback(() => {
    dispatch({ type: "ROTATE_RIGHT" });
  }, []);

  const rotateLeft = useCallback(() => {
    dispatch({ type: "ROTATE_LEFT" });
  }, []);

  const drop = useCallback(() => {
    dispatch({
      type: "DROP",
      next: getRandomBlock(),
    });
  }, []);

  const hold = useCallback(() => {
    dispatch({
      type: "HOLD",
      next: getRandomBlock(),
    });
  }, []);

  // 自動落下
  useEffect(() => {
    if (!state.playing || paused) return;

    const timer = setInterval(() => {
      moveDown();
    }, fast?700/3:700);

    return () => clearInterval(timer);
  }, [state.playing, moveDown, paused,fast]);

  // キーボード操作
  useEffect(() => {
    if (!state.playing || paused) return;

    function handleKeyDown(event: KeyboardEvent) {
      const keys = [
        "ArrowLeft",
        "ArrowRight",
        "ArrowDown",
        "ArrowUp",
        "Space",
        "KeyZ",
        "ShiftLeft",
        "ShiftRight",
      ];

      if (!keys.includes(event.code)) return;

      event.preventDefault();

      if (
        event.repeat &&
        !["ArrowLeft", "ArrowRight", "ArrowDown"]
          .includes(event.code)
      ) {
        return;
      }

      switch (event.code) {
        case "ArrowLeft":
          moveLeft();
          break;

        case "ArrowRight":
          moveRight();
          break;

        case "ArrowDown":
          moveDown();
          break;

        case "ArrowUp":
          rotateRight();
          break;

        case "KeyZ":
          rotateLeft();
          break;

        case "Space":
          drop();
          break;

        case "ShiftLeft":
        case "ShiftRight":
          hold();
          break;
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [
    paused,
    state.playing,
    moveLeft,
    moveRight,
    moveDown,
    rotateRight,
    rotateLeft,
    drop,
    hold,
  ]);

  return {
    ...state,
    addWall,
    sync,
    startGame,
    moveLeft,
    moveRight,
    moveDown,
    rotateRight,
    rotateLeft,
    drop,
    hold,
  };
}