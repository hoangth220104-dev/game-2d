import Phaser from "phaser";
import { COMPANION_CONFIG } from "../data/companionConfig";
import { nextCompanionState, type CompanionState } from "../ai/companionStates";
import { getCombatData, setCombatData } from "../systems/DamageSystem";
import { SFXHooks } from "../systems/SFXHooks";
import type { ActorFaction } from "./types";
import type { Player } from "./Player";

export interface CompanionContext {
  player: Player;
  enemies: Phaser.Physics.Arcade.Group;
}

export class Companion extends Phaser.Physics.Arcade.Sprite {
  readonly faction: ActorFaction = "ally";
  readonly meleeDamage: number = COMPANION_CONFIG.meleeDamage;
  readonly meleeAllowFriendlyFire = false;

  state: CompanionState = "follow";
  readonly meleeHitbox: Phaser.GameObjects.Zone;

  private readonly facing = new Phaser.Math.Vector2(0, 1);
  private nextAttackAt = 0;
  private meleeActiveUntil = 0;
  private meleeAttackId = 0;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, "companion-placeholder");
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setCollideWorldBounds(true);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(12, 12);
    body.setOffset(2, 4);

    setCombatData(this, {
      faction: this.faction,
      hp: COMPANION_CONFIG.maxHp,
      maxHp: COMPANION_CONFIG.maxHp,
      isDead: false
    });

    this.meleeHitbox = scene.add.zone(x, y, COMPANION_CONFIG.meleeWidth, COMPANION_CONFIG.meleeHeight);
    scene.physics.add.existing(this.meleeHitbox, false);
    const meleeBody = this.meleeHitbox.body as Phaser.Physics.Arcade.Body;
    meleeBody.setAllowGravity(false);
    meleeBody.setEnable(false);
    this.meleeHitbox.setActive(false);

    this.on("combat-defeated", () => this.onDefeated());
  }

  update(time: number, ctx: CompanionContext): void {
    const data = getCombatData(this);
    if (!data) return;

    if (data.isDead) {
      this.state = "downed";
      this.setVelocity(0, 0);
      this.deactivateMeleeHitbox();
      return;
    }

    const target = this.findNearestEnemy(ctx.enemies);
    const targetDist = target ? Phaser.Math.Distance.Between(this.x, this.y, target.x, target.y) : Number.POSITIVE_INFINITY;
    const playerDist = Phaser.Math.Distance.Between(this.x, this.y, ctx.player.x, ctx.player.y);
    const hpPct = data.hp / data.maxHp;

    this.state = nextCompanionState(
      {
        hpPct,
        hasTarget: target !== null,
        targetDistance: targetDist,
        playerDistance: playerDist,
        attackCooldownReady: time >= this.nextAttackAt,
        isInRetreat: this.state === "retreat",
        isDead: false
      },
      {
        attackRange: COMPANION_CONFIG.attackRange,
        followOuterRadius: COMPANION_CONFIG.followOuterRadius,
        retreatTriggerPct: COMPANION_CONFIG.retreatTriggerPct,
        retreatRecoverPct: COMPANION_CONFIG.retreatRecoverPct
      }
    );

    switch (this.state) {
      case "follow":
        this.tickFollow(ctx.player);
        break;
      case "chase":
        if (target) this.moveToward(target.x, target.y, COMPANION_CONFIG.moveSpeed);
        else this.setVelocity(0, 0);
        break;
      case "attack":
        if (target) this.tickAttack(time, target);
        else this.setVelocity(0, 0);
        break;
      case "retreat":
        this.tickRetreat(ctx.player, target);
        break;
      case "idle":
      case "downed":
        this.setVelocity(0, 0);
        break;
    }

    this.updateMeleeHitbox(time);
  }

  isMeleeActive(): boolean {
    return this.scene.time.now < this.meleeActiveUntil;
  }

  getMeleeAttackId(): number {
    return this.meleeAttackId;
  }

  private findNearestEnemy(enemies: Phaser.Physics.Arcade.Group): Phaser.Physics.Arcade.Sprite | null {
    let best: Phaser.Physics.Arcade.Sprite | null = null;
    let bestDist: number = COMPANION_CONFIG.detectionRadius;
    enemies.getChildren().forEach((obj) => {
      if (!(obj instanceof Phaser.Physics.Arcade.Sprite)) return;
      if (!obj.active) return;
      const data = getCombatData(obj);
      if (!data || data.isDead) return;
      const d = Phaser.Math.Distance.Between(this.x, this.y, obj.x, obj.y);
      if (d < bestDist) {
        best = obj;
        bestDist = d;
      }
    });
    return best;
  }

  private tickFollow(player: Player): void {
    let targetX = player.x;
    let targetY = player.y;
    const offset = COMPANION_CONFIG.followBackOffset;
    switch (player.facing) {
      case "right": targetX -= offset; break;
      case "left": targetX += offset; break;
      case "down": targetY -= offset; break;
      case "up": targetY += offset; break;
    }
    const dist = Phaser.Math.Distance.Between(this.x, this.y, targetX, targetY);
    if (dist <= COMPANION_CONFIG.followInnerRadius) {
      this.setVelocity(0, 0);
      return;
    }
    this.moveToward(targetX, targetY, COMPANION_CONFIG.moveSpeed);
  }

  private tickAttack(time: number, target: Phaser.Physics.Arcade.Sprite): void {
    this.setVelocity(0, 0);
    const dx = target.x - this.x;
    const dy = target.y - this.y;
    const len = Math.hypot(dx, dy) || 1;
    this.facing.set(dx / len, dy / len);

    this.nextAttackAt = time + COMPANION_CONFIG.attackCooldownMs;
    this.meleeActiveUntil = time + COMPANION_CONFIG.meleeActiveMs;
    this.meleeAttackId += 1;

    const body = this.meleeHitbox.body as Phaser.Physics.Arcade.Body;
    body.setEnable(true);
    this.meleeHitbox.setActive(true);
  }

  private tickRetreat(player: Player, threat: Phaser.Physics.Arcade.Sprite | null): void {
    let dirX = player.x - this.x;
    let dirY = player.y - this.y;
    if (threat) {
      dirX += this.x - threat.x;
      dirY += this.y - threat.y;
    }
    const len = Math.hypot(dirX, dirY);
    if (len < 0.01) {
      this.setVelocity(0, 0);
      return;
    }
    const speed = COMPANION_CONFIG.moveSpeed * COMPANION_CONFIG.retreatSpeedMultiplier;
    this.setVelocity((dirX / len) * speed, (dirY / len) * speed);
    this.facing.set(dirX / len, dirY / len);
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
    if (time >= this.meleeActiveUntil) {
      this.deactivateMeleeHitbox();
      return;
    }
    const offsetX = this.facing.x * COMPANION_CONFIG.meleeOffset;
    const offsetY = this.facing.y * COMPANION_CONFIG.meleeOffset;
    this.meleeHitbox.setPosition(this.x + offsetX, this.y + offsetY);
  }

  private deactivateMeleeHitbox(): void {
    const body = this.meleeHitbox.body as Phaser.Physics.Arcade.Body;
    body.setEnable(false);
    this.meleeHitbox.setActive(false);
  }

  private onDefeated(): void {
    this.state = "downed";
    this.setVelocity(0, 0);
    this.deactivateMeleeHitbox();
    SFXHooks.play("companion-death");
    this.emit("companion-died");
  }
}
