export type CompanionState = "idle" | "follow" | "chase" | "attack" | "retreat" | "downed";

export interface CompanionFsmInput {
  hpPct: number;
  hasTarget: boolean;
  targetDistance: number;
  playerDistance: number;
  attackCooldownReady: boolean;
  isInRetreat: boolean;
  isDead: boolean;
}

export interface CompanionFsmThresholds {
  attackRange: number;
  followOuterRadius: number;
  retreatTriggerPct: number;
  retreatRecoverPct: number;
}

export function nextCompanionState(input: CompanionFsmInput, t: CompanionFsmThresholds): CompanionState {
  if (input.isDead) return "downed";

  if (input.isInRetreat) {
    if (!input.hasTarget || input.hpPct >= t.retreatRecoverPct) {
      return input.hasTarget ? "chase" : input.playerDistance > t.followOuterRadius ? "follow" : "idle";
    }
    return "retreat";
  }

  if (input.hasTarget && input.hpPct <= t.retreatTriggerPct) return "retreat";

  if (input.hasTarget) {
    if (input.targetDistance <= t.attackRange && input.attackCooldownReady) return "attack";
    return "chase";
  }

  return input.playerDistance > t.followOuterRadius ? "follow" : "idle";
}
