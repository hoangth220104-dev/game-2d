import Phaser from "phaser";
import { Projectile } from "../entities/Projectile";
import {
  COMBAT_DATA_KEY,
  type ActorFaction,
  type DamageEvent,
  type DamageKind,
  type DamageableData
} from "../entities/types";

export interface MeleeHitboxOwner {
  meleeHitbox: Phaser.GameObjects.Zone;
  faction: ActorFaction;
  meleeDamage: number;
  meleeAllowFriendlyFire?: boolean;
  isMeleeActive(): boolean;
  getMeleeAttackId(): number;
}

export interface DamageFeedback {
  (target: Phaser.GameObjects.GameObject, result: DamageResult, event: DamageEvent): void;
}

export interface DamageResult {
  applied: boolean;
  defeated: boolean;
  hp: number | null;
}

type DamageableMethod = {
  takeDamage?: (amount: number) => boolean;
  hp?: number;
  isDead?: boolean;
};

export function setCombatData(target: Phaser.GameObjects.GameObject, data: DamageableData): void {
  target.setData(COMBAT_DATA_KEY, data);
}

export function getCombatData(target: Phaser.GameObjects.GameObject): DamageableData | undefined {
  return target.getData(COMBAT_DATA_KEY) as DamageableData | undefined;
}

export function getFaction(target: Phaser.GameObjects.GameObject): ActorFaction | undefined {
  return getCombatData(target)?.faction;
}

export function canDamage(event: DamageEvent): boolean {
  if (event.amount <= 0) return false;
  if (!event.allowFriendlyFire && event.sourceFaction === event.targetFaction) return false;
  if (getCombatData(event.target)?.isDead) return false;
  return true;
}

export function applyDamageEvent(event: DamageEvent): DamageResult {
  if (!canDamage(event)) {
    return { applied: false, defeated: false, hp: getCombatData(event.target)?.hp ?? null };
  }

  const methodTarget = event.target as DamageableMethod;
  if (typeof methodTarget.takeDamage === "function") {
    const applied = methodTarget.takeDamage(event.amount);
    const data = getCombatData(event.target);
    if (applied && data) {
      if (typeof methodTarget.hp === "number") data.hp = methodTarget.hp;
      if (typeof methodTarget.isDead === "boolean") data.isDead = methodTarget.isDead;
      event.target.emit("combat-damaged", event, data);
      if (data.isDead) event.target.emit("combat-defeated", event, data);
    }
    return { applied, defeated: data?.isDead ?? false, hp: data?.hp ?? null };
  }

  const data = getCombatData(event.target);
  if (!data) return { applied: false, defeated: false, hp: null };

  data.hp = Math.max(0, data.hp - event.amount);
  data.isDead = data.hp <= 0;
  event.target.emit("combat-damaged", event, data);

  if (data.isDead) {
    event.target.emit("combat-defeated", event, data);
  }

  return { applied: true, defeated: data.isDead, hp: data.hp };
}

function toGameObject(value: unknown): Phaser.GameObjects.GameObject | undefined {
  return value instanceof Phaser.GameObjects.GameObject ? value : undefined;
}

function buildEvent(opts: {
  amount: number;
  kind: DamageKind;
  source: Phaser.GameObjects.GameObject;
  target: Phaser.GameObjects.GameObject;
  sourceFaction: ActorFaction;
  scene: Phaser.Scene;
  allowFriendlyFire?: boolean;
}): DamageEvent | undefined {
  const targetFaction = getFaction(opts.target);
  if (!targetFaction) return undefined;
  return {
    amount: opts.amount,
    kind: opts.kind,
    source: opts.source,
    target: opts.target,
    sourceFaction: opts.sourceFaction,
    targetFaction,
    timestamp: opts.scene.time.now,
    allowFriendlyFire: opts.allowFriendlyFire
  };
}

export function registerMeleeOverlap(
  scene: Phaser.Scene,
  owner: MeleeHitboxOwner,
  targets: Phaser.Physics.Arcade.Group,
  feedback?: DamageFeedback
): Phaser.Physics.Arcade.Collider {
  const hitsByTarget = new WeakMap<Phaser.GameObjects.GameObject, number>();

  return scene.physics.add.overlap(
    owner.meleeHitbox,
    targets,
    (_hitboxObject, targetObject) => {
      const target = toGameObject(targetObject);
      if (!target || !owner.isMeleeActive()) return;

      const attackId = owner.getMeleeAttackId();
      if (hitsByTarget.get(target) === attackId) return;

      const event = buildEvent({
        amount: owner.meleeDamage,
        kind: "melee",
        source: owner.meleeHitbox,
        target,
        sourceFaction: owner.faction,
        scene,
        allowFriendlyFire: owner.meleeAllowFriendlyFire
      });
      if (!event) return;

      const result = applyDamageEvent(event);
      if (result.applied) {
        hitsByTarget.set(target, attackId);
        feedback?.(target, result, event);
      }
    }
  );
}

export function registerProjectileOverlap(
  scene: Phaser.Scene,
  projectiles: Phaser.Physics.Arcade.Group,
  targets: Phaser.Physics.Arcade.Group,
  feedback?: DamageFeedback
): Phaser.Physics.Arcade.Collider {
  return scene.physics.add.overlap(
    projectiles,
    targets,
    (projectileObject, targetObject) => {
      const projectile = toGameObject(projectileObject);
      const target = toGameObject(targetObject);
      if (!(projectile instanceof Projectile) || !target) return;

      const event = buildEvent({
        amount: projectile.damage,
        kind: "projectile",
        source: projectile,
        target,
        sourceFaction: projectile.faction,
        scene,
        allowFriendlyFire: projectile.allowFriendlyFire
      });
      if (!event) {
        projectile.despawn();
        return;
      }

      const result = applyDamageEvent(event);
      if (result.applied) {
        projectile.despawn();
        feedback?.(target, result, event);
      }
    }
  );
}

export function registerProjectileBlocker(
  scene: Phaser.Scene,
  projectiles: Phaser.Physics.Arcade.Group,
  blockers: Phaser.Physics.Arcade.StaticGroup
): Phaser.Physics.Arcade.Collider {
  return scene.physics.add.collider(projectiles, blockers, (projectileObject) => {
    const projectile = toGameObject(projectileObject);
    if (projectile instanceof Projectile) projectile.despawn();
  });
}
