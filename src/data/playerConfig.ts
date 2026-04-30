export const PLAYER_CONFIG = {
  maxHp: 100,
  moveSpeed: 110,
  dodgeSpeed: 240,
  dodgeDurationMs: 180,
  dodgeCooldownMs: 700,
  invulnerabilityMs: 600,
  meleeDamage: 15,
  meleeCooldownMs: 320,
  meleeActiveMs: 110,
  meleeRange: 16,
  meleeWidth: 18,
  meleeHeight: 14,
  rangedDamage: 10,
  rangedCooldownMs: 520,
  projectileSpeed: 200,
  projectileLifetimeMs: 700
} as const;

export type Facing = "up" | "down" | "left" | "right";

export const FACING_VECTORS: Record<Facing, { x: number; y: number }> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 }
};
