import Phaser from "phaser";
import { FACING_VECTORS, PLAYER_CONFIG, type Facing } from "../data/playerConfig";
import { SFXHooks } from "../systems/SFXHooks";
import { Projectile } from "./Projectile";
import type { ActorFaction } from "./types";

type KeyMap = {
  up: Phaser.Input.Keyboard.Key;
  down: Phaser.Input.Keyboard.Key;
  left: Phaser.Input.Keyboard.Key;
  right: Phaser.Input.Keyboard.Key;
  upAlt: Phaser.Input.Keyboard.Key;
  downAlt: Phaser.Input.Keyboard.Key;
  leftAlt: Phaser.Input.Keyboard.Key;
  rightAlt: Phaser.Input.Keyboard.Key;
  melee: Phaser.Input.Keyboard.Key;
  dodge: Phaser.Input.Keyboard.Key;
  ranged: Phaser.Input.Keyboard.Key;
};

export class Player extends Phaser.Physics.Arcade.Sprite {
  facing: Facing = "down";
  hp: number = PLAYER_CONFIG.maxHp;
  isDead = false;
  readonly faction: ActorFaction = "player";
  readonly meleeDamage: number = PLAYER_CONFIG.meleeDamage;
  readonly meleeAllowFriendlyFire = false;

  readonly projectiles: Phaser.Physics.Arcade.Group;
  readonly meleeHitbox: Phaser.GameObjects.Zone;

  private keys!: KeyMap;
  private pointerDownLeft = false;
  private pointerDownRight = false;

  private dodgeUntil = 0;
  private dodgeReadyAt = 0;
  private invulnerableUntil = 0;
  private meleeReadyAt = 0;
  private meleeActiveUntil = 0;
  private meleeAttackId = 0;
  private rangedReadyAt = 0;

  private hitFlashTween?: Phaser.Tweens.Tween;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, "player-placeholder");

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setCollideWorldBounds(true);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(12, 12);
    body.setOffset(2, 4);

    this.setupInput(scene);

    this.projectiles = scene.physics.add.group({
      classType: Projectile,
      runChildUpdate: false,
      maxSize: 16
    });

    this.meleeHitbox = scene.add.zone(x, y, PLAYER_CONFIG.meleeWidth, PLAYER_CONFIG.meleeHeight);
    scene.physics.add.existing(this.meleeHitbox, false);
    const meleeBody = this.meleeHitbox.body as Phaser.Physics.Arcade.Body;
    meleeBody.setAllowGravity(false);
    meleeBody.setEnable(false);
    this.meleeHitbox.setActive(false);
  }

  private setupInput(scene: Phaser.Scene): void {
    const keyboard = scene.input.keyboard;
    if (!keyboard) {
      throw new Error("Keyboard input plugin unavailable");
    }

    this.keys = {
      up: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
      down: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN),
      left: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
      right: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
      upAlt: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      downAlt: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      leftAlt: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      rightAlt: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      melee: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.J),
      dodge: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      ranged: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.K)
    };

    scene.input.mouse?.disableContextMenu();
    scene.input.on(Phaser.Input.Events.POINTER_DOWN, (pointer: Phaser.Input.Pointer) => {
      if (pointer.leftButtonDown()) this.pointerDownLeft = true;
      if (pointer.rightButtonDown()) this.pointerDownRight = true;
    });
    scene.input.on(Phaser.Input.Events.POINTER_UP, (pointer: Phaser.Input.Pointer) => {
      if (pointer.leftButtonReleased()) this.pointerDownLeft = false;
      if (pointer.rightButtonReleased()) this.pointerDownRight = false;
    });
  }

  update(time: number): void {
    if (this.isDead) {
      this.setVelocity(0, 0);
      return;
    }

    this.handleMovement(time);
    this.handleMelee(time);
    this.handleRanged(time);
    this.updateMeleeHitbox(time);
  }

  private handleMovement(time: number): void {
    const dodging = time < this.dodgeUntil;
    const speed = dodging ? PLAYER_CONFIG.dodgeSpeed : PLAYER_CONFIG.moveSpeed;

    let dx = 0;
    let dy = 0;

    if (this.keys.left.isDown || this.keys.leftAlt.isDown) dx -= 1;
    if (this.keys.right.isDown || this.keys.rightAlt.isDown) dx += 1;
    if (this.keys.up.isDown || this.keys.upAlt.isDown) dy -= 1;
    if (this.keys.down.isDown || this.keys.downAlt.isDown) dy += 1;

    if (dodging) {
      const facingVec = FACING_VECTORS[this.facing];
      this.setVelocity(facingVec.x * speed, facingVec.y * speed);
      return;
    }

    if (dx !== 0 || dy !== 0) {
      const length = Math.hypot(dx, dy);
      const vx = (dx / length) * speed;
      const vy = (dy / length) * speed;
      this.setVelocity(vx, vy);
      this.updateFacing(dx, dy);
    } else {
      this.setVelocity(0, 0);
    }

    if (Phaser.Input.Keyboard.JustDown(this.keys.dodge) && time >= this.dodgeReadyAt) {
      this.dodgeUntil = time + PLAYER_CONFIG.dodgeDurationMs;
      this.dodgeReadyAt = time + PLAYER_CONFIG.dodgeCooldownMs;
      this.invulnerableUntil = Math.max(this.invulnerableUntil, this.dodgeUntil);
      SFXHooks.play("dodge");
      this.setAlpha(0.6);
      this.scene.time.delayedCall(PLAYER_CONFIG.dodgeDurationMs, () => {
        if (!this.isDead) this.setAlpha(1);
      });
    }
  }

  private updateFacing(dx: number, dy: number): void {
    if (Math.abs(dx) >= Math.abs(dy)) {
      this.facing = dx < 0 ? "left" : "right";
    } else {
      this.facing = dy < 0 ? "up" : "down";
    }
  }

  private handleMelee(time: number): void {
    const wantsMelee = Phaser.Input.Keyboard.JustDown(this.keys.melee) || this.consumeLeftClick();
    if (!wantsMelee || time < this.meleeReadyAt) return;

    this.meleeReadyAt = time + PLAYER_CONFIG.meleeCooldownMs;
    this.meleeActiveUntil = time + PLAYER_CONFIG.meleeActiveMs;
    this.meleeAttackId += 1;
    SFXHooks.play("melee-swing");

    const meleeBody = this.meleeHitbox.body as Phaser.Physics.Arcade.Body;
    meleeBody.setEnable(true);
    this.meleeHitbox.setActive(true);
  }

  private updateMeleeHitbox(time: number): void {
    if (time >= this.meleeActiveUntil) {
      const meleeBody = this.meleeHitbox.body as Phaser.Physics.Arcade.Body;
      meleeBody.setEnable(false);
      this.meleeHitbox.setActive(false);
      return;
    }

    const facingVec = FACING_VECTORS[this.facing];
    const offsetX = facingVec.x * PLAYER_CONFIG.meleeRange;
    const offsetY = facingVec.y * PLAYER_CONFIG.meleeRange;
    this.meleeHitbox.setPosition(this.x + offsetX, this.y + offsetY);
  }

  private handleRanged(time: number): void {
    const wantsRanged = Phaser.Input.Keyboard.JustDown(this.keys.ranged) || this.consumeRightClick();
    if (!wantsRanged || time < this.rangedReadyAt) return;

    this.rangedReadyAt = time + PLAYER_CONFIG.rangedCooldownMs;

    const proj = this.projectiles.get(this.x, this.y, "projectile-placeholder") as Projectile | null;
    if (!proj) return;
    SFXHooks.play("ranged-fire");

    const facingVec = FACING_VECTORS[this.facing];
    proj.fire({
      x: this.x + facingVec.x * 8,
      y: this.y + facingVec.y * 8,
      velocityX: facingVec.x * PLAYER_CONFIG.projectileSpeed,
      velocityY: facingVec.y * PLAYER_CONFIG.projectileSpeed,
      damage: PLAYER_CONFIG.rangedDamage,
      faction: "player",
      lifetimeMs: PLAYER_CONFIG.projectileLifetimeMs
    });
  }

  private consumeLeftClick(): boolean {
    if (!this.pointerDownLeft) return false;
    this.pointerDownLeft = false;
    return true;
  }

  private consumeRightClick(): boolean {
    if (!this.pointerDownRight) return false;
    this.pointerDownRight = false;
    return true;
  }

  heal(amount: number): number {
    if (this.isDead || amount <= 0) return 0;
    const before = this.hp;
    this.hp = Math.min(PLAYER_CONFIG.maxHp, this.hp + amount);
    return this.hp - before;
  }

  takeDamage(amount: number): boolean {
    if (this.isDead) return false;
    const now = this.scene.time.now;
    if (now < this.invulnerableUntil) return false;

    this.hp = Math.max(0, this.hp - amount);
    this.invulnerableUntil = now + PLAYER_CONFIG.invulnerabilityMs;
    SFXHooks.play("player-hit");
    this.flashHit();

    if (this.hp <= 0) {
      this.die();
    }
    return true;
  }

  private flashHit(): void {
    this.hitFlashTween?.stop();
    this.setTintFill(0xffffff);
    this.hitFlashTween = this.scene.tweens.add({
      targets: this,
      alpha: { from: 0.3, to: 1 },
      duration: PLAYER_CONFIG.invulnerabilityMs,
      onComplete: () => {
        this.clearTint();
        if (!this.isDead) this.setAlpha(1);
      }
    });
  }

  private die(): void {
    this.isDead = true;
    this.hitFlashTween?.stop();
    this.hitFlashTween = undefined;
    this.setVelocity(0, 0);
    this.clearTint();
    this.setTint(0x444444);
    this.setAlpha(0.5);
    const meleeBody = this.meleeHitbox.body as Phaser.Physics.Arcade.Body;
    meleeBody.setEnable(false);
    this.meleeHitbox.setActive(false);
    this.emit("player-died");
  }

  isMeleeActive(): boolean {
    return this.scene.time.now < this.meleeActiveUntil;
  }

  getMeleeAttackId(): number {
    return this.meleeAttackId;
  }

  isDodgeReady(time: number): boolean {
    return time >= this.dodgeReadyAt;
  }

  isRangedReady(time: number): boolean {
    return time >= this.rangedReadyAt;
  }

  isDodging(time: number): boolean {
    return time < this.dodgeUntil;
  }

  getHpFraction(): number {
    return this.hp / PLAYER_CONFIG.maxHp;
  }

  getDodgeCooldownFraction(time: number): number {
    if (time >= this.dodgeReadyAt) return 1;
    const elapsed = PLAYER_CONFIG.dodgeCooldownMs - (this.dodgeReadyAt - time);
    return Math.max(0, Math.min(1, elapsed / PLAYER_CONFIG.dodgeCooldownMs));
  }

  getRangedCooldownFraction(time: number): number {
    if (time >= this.rangedReadyAt) return 1;
    const elapsed = PLAYER_CONFIG.rangedCooldownMs - (this.rangedReadyAt - time);
    return Math.max(0, Math.min(1, elapsed / PLAYER_CONFIG.rangedCooldownMs));
  }
}
