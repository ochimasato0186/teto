import type {
  Board,
  BattleEffect,
  PlayerStatus,
} from "@/types/game";

import { BLOCKS } from "@/lib/blocks";

// バランス調整用
export const ATTACK_POWER = 5;
export const DEFENSE_POWER = 3;
export const HEAL_POWER = 3;

// プレイヤー初期値
export const INITIAL_PLAYER_STATUS: PlayerStatus = {
  hp: 100,
  maxHp: 100,
  shield: 0,
  maxShield: 50,
};

// 消去したブロックから効果を計算
export function calculateBattleEffect(
  clearedRows: Board
): BattleEffect {
  let attack = 0;
  let defense = 0;
  let heal = 0;

  for (const row of clearedRows) {
    for (const cell of row) {
      if (cell === null) continue;

      const effect = BLOCKS[cell].effect;

      switch (effect) {
        case "attack":
          attack += ATTACK_POWER;
          break;

        case "defense":
          defense += DEFENSE_POWER;
          break;

        case "heal":
          heal += HEAL_POWER;
          break;

        case "none":
          break;
      }
    }
  }

  return {
    attack,
    defense,
    heal,
  };
}

// ダメージ処理
export function takeDamage(
  player: PlayerStatus,
  damage: number
): PlayerStatus {
  const remainingDamage = Math.max(
    0,
    damage - player.shield
  );

  return {
    ...player,
    shield: Math.max(0, player.shield - damage),
    hp: Math.max(0, player.hp - remainingDamage),
  };
}

// 回復・防御処理
export function applySupport(
  player: PlayerStatus,
  effect: BattleEffect
): PlayerStatus {
  return {
    ...player,

    hp: Math.min(
      player.maxHp,
      player.hp + effect.heal
    ),

    shield: Math.min(
      player.maxShield,
      player.shield + effect.defense
    ),
  };
}