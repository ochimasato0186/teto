// ブロックの種類
export type BlockType =
  | "I"
  | "T"
  | "S"
  | "Z"
  | "L"
  | "J"
  | "O";

// ブロックの色
export type BlockColor =
  | "red"
  | "blue"
  | "green"
  | "white";

// ブロックの効果
export type BlockEffect =
  | "attack"
  | "defense"
  | "heal"
  | "none";

// ブロック情報
export interface Block {
  type: BlockType;
  shape: number[][];
  color: BlockColor;
  effect: BlockEffect;
}

// 座標
export interface Position {
  x: number;
  y: number;
}

// 落下中のブロック
export interface ActiveBlock extends Block {
  position: Position;
}

// ゲーム盤のマス
export type Cell = BlockType | null;

// ゲーム盤
export type Board = Cell[][];

// プレイヤー情報
export interface PlayerStatus {
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
}

// 戦闘結果
export interface BattleEffect {
  attack: number;
  defense: number;
  heal: number;
}

// ゲーム状態
export type GameStatus =
  | "waiting"
  | "playing"
  | "win"
  | "lose";