import type { ActorFaction } from "../entities/types";

export interface MeleeConfig {
  damage: number;
  activeMs: number;
  width: number;
  height: number;
  offset: number;
}

export interface RangedConfig {
  projectileDamage: number;
  projectileSpeed: number;
  projectileLifetimeMs: number;
  preferredDistance: number;
  kiteHysteresis: number;
}

export interface SpecialConfig {
  cooldownMs: number;
  projectileDamage: number;
  projectileSpeed: number;
  projectileLifetimeMs: number;
  fanCount: number;
  fanSpreadDeg: number;
  triggerRange: number;
}

export interface BodyConfig {
  width: number;
  height: number;
  offsetX: number;
  offsetY: number;
}

export interface EnemyVariantConfig {
  id: string;
  spriteKey: string;
  faction: ActorFaction;
  maxHp: number;
  moveSpeed: number;
  detectionRadius: number;
  loseRadius: number;
  attackRange: number;
  attackCooldownMs: number;
  patrolRadius: number;
  patrolWaitMs: number;
  body: BodyConfig;
  tint?: number;
  scale?: number;
  melee?: MeleeConfig;
  ranged?: RangedConfig;
  special?: SpecialConfig;
}

export const SLOW_MELEE: EnemyVariantConfig = {
  id: "slow-melee",
  spriteKey: "enemy-placeholder",
  faction: "enemy",
  maxHp: 45,
  moveSpeed: 55,
  detectionRadius: 100,
  loseRadius: 170,
  attackRange: 18,
  attackCooldownMs: 900,
  patrolRadius: 18,
  patrolWaitMs: 1500,
  body: { width: 12, height: 12, offsetX: 2, offsetY: 4 },
  tint: 0xc23b3b,
  melee: { damage: 16, activeMs: 140, width: 18, height: 16, offset: 14 }
};

export const FAST_MELEE: EnemyVariantConfig = {
  id: "fast-melee",
  spriteKey: "enemy-placeholder",
  faction: "enemy",
  maxHp: 22,
  moveSpeed: 100,
  detectionRadius: 130,
  loseRadius: 200,
  attackRange: 16,
  attackCooldownMs: 480,
  patrolRadius: 32,
  patrolWaitMs: 700,
  body: { width: 12, height: 12, offsetX: 2, offsetY: 4 },
  tint: 0xff7a3d,
  scale: 0.85,
  melee: { damage: 8, activeMs: 100, width: 16, height: 12, offset: 12 }
};

export const RANGED_ENEMY: EnemyVariantConfig = {
  id: "ranged",
  spriteKey: "enemy-placeholder",
  faction: "enemy",
  maxHp: 18,
  moveSpeed: 70,
  detectionRadius: 160,
  loseRadius: 220,
  attackRange: 130,
  attackCooldownMs: 1100,
  patrolRadius: 14,
  patrolWaitMs: 1600,
  body: { width: 12, height: 12, offsetX: 2, offsetY: 4 },
  tint: 0xc56dff,
  ranged: {
    projectileDamage: 9,
    projectileSpeed: 130,
    projectileLifetimeMs: 1100,
    preferredDistance: 90,
    kiteHysteresis: 14
  }
};

export const MINI_BOSS: EnemyVariantConfig = {
  id: "mini-boss",
  spriteKey: "enemy-placeholder",
  faction: "enemy",
  maxHp: 160,
  moveSpeed: 60,
  detectionRadius: 220,
  loseRadius: 320,
  attackRange: 24,
  attackCooldownMs: 850,
  patrolRadius: 0,
  patrolWaitMs: 0,
  body: { width: 14, height: 14, offsetX: 1, offsetY: 3 },
  tint: 0xffce4d,
  scale: 1.4,
  melee: { damage: 18, activeMs: 160, width: 24, height: 20, offset: 16 },
  special: {
    cooldownMs: 4500,
    projectileDamage: 10,
    projectileSpeed: 110,
    projectileLifetimeMs: 1600,
    fanCount: 7,
    fanSpreadDeg: 70,
    triggerRange: 180
  }
};
