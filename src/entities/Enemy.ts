import Phaser from "phaser";
import { nextEnemyState, type EnemyState } from "../ai/enemyStates";
import type { EnemyVariantConfig } from "../data/enemyConfig";
import { getCombatData, setCombatData } from "../systems/DamageSystem";
import { SFXHooks } from "../systems/SFXHooks";
import { Projectile } from "./Projectile";
import type { ActorFaction } from "./types";

export interface EnemyContext {
  player: Phaser.Physics.Arcade.Sprite;
  companion?: Phaser.Physics.Arcade.Sprite;
  enemyProjectiles: Phaser.Physics.Arcade.Group;
}

export class Enemy extends Phaser.Physics.Arcade.Sprite {
  readonly faction: ActorFaction = "enemy";
  readonly meleeAllowFriendlyFire = false;
  readonly meleeHitbox: Phaser.GameObjects.Zone;
  readonly anchorX: number;
  readonly anchorY: number;
  readonly variantId: string;

  state: EnemyState = "idle";

  private readonly cfg: EnemyVariantConfig;
  private readonly facing = new Phaser.Math.Vector2(0, 1);
  private nextAttackAt = 0;
  private nextSpecialAt = 0;
  private meleeActiveUntil = 0;
  private meleeAttackId = 0;
  private patrolTarget?: { x: number; y: number };
  private nextPatrolAt = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, cfg: EnemyVariantConfig) {
    super(scene, x, y, cfg.spriteKey);
    this.cfg = cfg;
    this.variantId = cfg.id;
    this.anchorX = x;
    this.anchorY = y;

    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setCollideWorldBounds(true);
    if (cfg.tint != null) this.setTint(cfg.tint);
    if (cfg.scale != null) this.setScale(cfg.scale);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(cfg.body.width, cfg.body.height);
    body.setOffset(cfg.body.offsetX, cfg.body.offsetY);

    setCombatData(this, {
      faction: this.faction,
      hp: cfg.maxHp,
      maxHp: cfg.maxHp,
      isDead: false
    });

    const meleeW = cfg.melee?.width ?? 1;
    const meleeH = cfg.melee?.height ?? 1;
    this.meleeHitbox = scene.add.zone(x, y, meleeW, meleeH);
    scene.physics.add.existing(this.meleeHitbox, false);
    const mb = this.meleeHitbox.body as Phaser.Physics.Arcade.Body;
    mb.setAllowGravity(false);
    mb.setEnable(false);
    this.meleeHitbox.setActive(false);

    this.on("combat-defeated", () => this.onDefeated());
  }

  get meleeDamage(): number {
    return this.cfg.melee?.damage ?? 0;
  }

  isMeleeActive(): boolean {
    return this.scene.time.now < this.meleeActiveUntil;
  }

  getMeleeAttackId(): number {
    return this.meleeAttackId;
  }

  update(time: number, ctx: EnemyContext): void {
    const data = getCombatData(this);
    if (!data) return;

    if (data.isDead) {
      this.state = "dead";
      this.setVelocity(0, 0);
      this.deactivateMeleeHitbox();
      return;
    }

    const target = this.selectTarget(ctx);
    const targetDist = target
      ? Phaser.Math.Distance.Between(this.x, this.y, target.x, target.y)
      : Number.POSITIVE_INFINITY;
    const anchorDist = Phaser.Math.Distance.Between(this.x, this.y, this.anchorX, this.anchorY);

    this.state = nextEnemyState(
      {
        isDead: false,
        hasTarget: target !== null,
        targetDistance: targetDist,
        anchorDistance: anchorDist,
        attackCooldownReady: time >= this.nextAttackAt
      },
      {
        attackRange: this.cfg.attackRange,
        loseRadius: this.cfg.loseRadius,
        patrolRadius: this.cfg.patrolRadius,
        returnArrivedRadius: 4
      }
    );

    switch (this.state) {
      case "idle":
        this.setVelocity(0, 0);
        break;
      case "patrol":
        this.tickPatrol(time);
        break;
      case "chase":
        if (target) this.tickChase(target);
        else this.setVelocity(0, 0);
        break;
      case "attack":
        if (target) this.tickAttack(time, target, ctx);
        else this.setVelocity(0, 0);
        break;
      case "return":
        this.moveToward(this.anchorX, this.anchorY, this.cfg.moveSpeed);
        break;
      case "dead":
        this.setVelocity(0, 0);
        break;
    }

    if (
      this.cfg.special &&
      target &&
      this.state !== "return" &&
      this.state !== "dead" &&
      time >= this.nextSpecialAt &&
      Phaser.Math.Distance.Between(this.x, this.y, target.x, target.y) <= this.cfg.special.triggerRange
    ) {
      this.fireSpecial(time, target, ctx);
    }

    this.updateMeleeHitbox(time);
  }

  private selectTarget(ctx: EnemyContext): Phaser.Physics.Arcade.Sprite | null {
    const candidates: Phaser.Physics.Arcade.Sprite[] = [];
    const playerData = getCombatData(ctx.player);
    if (playerData && !playerData.isDead) candidates.push(ctx.player);
    if (ctx.companion) {
      const companionData = getCombatData(ctx.companion);
      if (companionData && !companionData.isDead) candidates.push(ctx.companion);
    }

    let best: Phaser.Physics.Arcade.Sprite | null = null;
    let bestDist: number = this.cfg.detectionRadius;
    for (const c of candidates) {
      const d = Phaser.Math.Distance.Between(this.x, this.y, c.x, c.y);
      if (d < bestDist) {
        best = c;
        bestDist = d;
      }
    }
    return best;
  }

  private tickPatrol(time: number): void {
    if (!this.patrolTarget || time >= this.nextPatrolAt) {
      const angle = Math.random() * Math.PI * 2;
      const r = Math.random() * this.cfg.patrolRadius;
      this.patrolTarget = {
        x: this.anchorX + Math.cos(angle) * r,
        y: this.anchorY + Math.sin(angle) * r
      };
      this.nextPatrolAt = time + this.cfg.patrolWaitMs;
    }
    const dist = Phaser.Math.Distance.Between(this.x, this.y, this.patrolTarget.x, this.patrolTarget.y);
    if (dist < 3) {
      this.setVelocity(0, 0);
      return;
    }
    this.moveToward(this.patrolTarget.x, this.patrolTarget.y, this.cfg.moveSpeed * 0.6);
  }

  private tickChase(target: Phaser.Physics.Arcade.Sprite): void {
    if (!this.cfg.ranged) {
      this.moveToward(target.x, target.y, this.cfg.moveSpeed);
      return;
    }

    const dist = Phaser.Math.Distance.Between(this.x, this.y, target.x, target.y);
    const pref = this.cfg.ranged.preferredDistance;
    const hyst = this.cfg.ranged.kiteHysteresis;

    if (dist < pref - hyst) {
      const dx = this.x - target.x;
      const dy = this.y - target.y;
      const len = Math.hypot(dx, dy) || 1;
      this.setVelocity((dx / len) * this.cfg.moveSpeed, (dy / len) * this.cfg.moveSpeed);
      const aimX = target.x - this.x;
      const aimY = target.y - this.y;
      const aimLen = Math.hypot(aimX, aimY) || 1;
      this.facing.set(aimX / aimLen, aimY / aimLen);
    } else if (dist > pref + hyst) {
      this.moveToward(target.x, target.y, this.cfg.moveSpeed);
    } else {
      this.setVelocity(0, 0);
      const aimX = target.x - this.x;
      const aimY = target.y - this.y;
      const aimLen = Math.hypot(aimX, aimY) || 1;
      this.facing.set(aimX / aimLen, aimY / aimLen);
    }
  }

  private tickAttack(time: number, target: Phaser.Physics.Arcade.Sprite, ctx: EnemyContext): void {
    this.setVelocity(0, 0);
    const dx = target.x - this.x;
    const dy = target.y - this.y;
    const len = Math.hypot(dx, dy) || 1;
    this.facing.set(dx / len, dy / len);

    this.nextAttackAt = time + this.cfg.attackCooldownMs;

    if (this.cfg.melee) {
      this.meleeActiveUntil = time + this.cfg.melee.activeMs;
      this.meleeAttackId += 1;
      const mb = this.meleeHitbox.body as Phaser.Physics.Arcade.Body;
      mb.setEnable(true);
      this.meleeHitbox.setActive(true);
    } else if (this.cfg.ranged) {
      this.fireProjectile(
        ctx,
        this.cfg.ranged.projectileDamage,
        this.cfg.ranged.projectileSpeed,
        this.cfg.ranged.projectileLifetimeMs,
        this.facing.x,
        this.facing.y
      );
    }
  }

  private fireSpecial(time: number, target: Phaser.Physics.Arcade.Sprite, ctx: EnemyContext): void {
    const sp = this.cfg.special;
    if (!sp) return;
    this.nextSpecialAt = time + sp.cooldownMs;
    SFXHooks.play("boss-special");

    const dx = target.x - this.x;
    const dy = target.y - this.y;
    const baseAngle = Math.atan2(dy, dx);
    const spread = Phaser.Math.DegToRad(sp.fanSpreadDeg);

    for (let i = 0; i < sp.fanCount; i++) {
      const t = sp.fanCount === 1 ? 0 : i / (sp.fanCount - 1) - 0.5;
      const angle = baseAngle + t * spread;
      const vx = Math.cos(angle);
      const vy = Math.sin(angle);
      this.fireProjectile(ctx, sp.projectileDamage, sp.projectileSpeed, sp.projectileLifetimeMs, vx, vy);
    }
  }

  private fireProjectile(
    ctx: EnemyContext,
    damage: number,
    speed: number,
    lifetimeMs: number,
    dirX: number,
    dirY: number
  ): void {
    const proj = ctx.enemyProjectiles.get(this.x, this.y, "projectile-placeholder") as Projectile | null;
    if (!proj) return;
    proj.fire({
      x: this.x + dirX * 8,
      y: this.y + dirY * 8,
      velocityX: dirX * speed,
      velocityY: dirY * speed,
      damage,
      faction: this.faction,
      lifetimeMs,
      allowFriendlyFire: false
    });
  }

  private moveToward(x: number, y: number, speed: number): void {
    const dx = x - this.x;
    const dy = y - this.y;
    const len = Math.hypot(dx, dy);
    if (len < 0.01) {
      this.setVelocity(0, 0);
      return;
    }
    const vx = (dx / len) * speed;
    const vy = (dy / len) * speed;
    this.setVelocity(vx, vy);
    this.facing.set(dx / len, dy / len);
  }

  private updateMeleeHitbox(time: number): void {
    if (!this.cfg.melee) return;
    if (time >= this.meleeActiveUntil) {
      this.deactivateMeleeHitbox();
      return;
    }
    const offsetX = this.facing.x * this.cfg.melee.offset;
    const offsetY = this.facing.y * this.cfg.melee.offset;
    this.meleeHitbox.setPosition(this.x + offsetX, this.y + offsetY);
  }

  private deactivateMeleeHitbox(): void {
    const body = this.meleeHitbox.body as Phaser.Physics.Arcade.Body;
    body.setEnable(false);
    this.meleeHitbox.setActive(false);
  }

  private onDefeated(): void {
    this.state = "dead";
    this.setVelocity(0, 0);
    this.deactivateMeleeHitbox();
    this.emit("enemy-died", this);
  }
}
