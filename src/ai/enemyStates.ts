export type EnemyState = "idle" | "patrol" | "chase" | "attack" | "return" | "dead";

export interface EnemyFsmInput {
  isDead: boolean;
  hasTarget: boolean;
  targetDistance: number;
  anchorDistance: number;
  attackCooldownReady: boolean;
}

export interface EnemyFsmThresholds {
  attackRange: number;
  loseRadius: number;
  patrolRadius: number;
  returnArrivedRadius: number;
}

export function nextEnemyState(input: EnemyFsmInput, t: EnemyFsmThresholds): EnemyState {
  if (input.isDead) return "dead";

  if (input.hasTarget) {
    if (input.anchorDistance > t.loseRadius) return "return";
    if (input.targetDistance <= t.attackRange && input.attackCooldownReady) return "attack";
    return "chase";
  }

  if (input.anchorDistance > t.returnArrivedRadius) return "return";
  return t.patrolRadius > 0 ? "patrol" : "idle";
}
