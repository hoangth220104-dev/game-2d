import type Phaser from "phaser";

export type ActorFaction = "player" | "ally" | "enemy";

export interface ActorStats {
  maxHp: number;
  moveSpeed: number;
  attackDamage: number;
  attackCooldownMs: number;
  detectionRadius: number;
}

export interface ActorConfig {
  id: string;
  faction: ActorFaction;
  spriteKey: string;
  stats: ActorStats;
}

export type DamageKind = "melee" | "projectile" | "contact" | "special";

export interface DamageEvent {
  amount: number;
  kind: DamageKind;
  source: Phaser.GameObjects.GameObject;
  target: Phaser.GameObjects.GameObject;
  sourceFaction: ActorFaction;
  targetFaction: ActorFaction;
  timestamp: number;
  allowFriendlyFire?: boolean;
}

export interface DamageableData {
  faction: ActorFaction;
  hp: number;
  maxHp: number;
  isDead: boolean;
}

export const COMBAT_DATA_KEY = "combat";
