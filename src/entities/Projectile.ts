import Phaser from "phaser";
import type { ActorFaction } from "./types";

export interface ProjectileSpawnOptions {
  x: number;
  y: number;
  velocityX: number;
  velocityY: number;
  damage: number;
  faction: ActorFaction;
  lifetimeMs: number;
  allowFriendlyFire?: boolean;
}

export class Projectile extends Phaser.Physics.Arcade.Sprite {
  damage = 0;
  faction: ActorFaction = "player";
  allowFriendlyFire = false;
  private lifetimeTimer?: Phaser.Time.TimerEvent;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, "projectile-placeholder");
  }

  fire(options: ProjectileSpawnOptions): void {
    this.damage = options.damage;
    this.faction = options.faction;
    this.allowFriendlyFire = options.allowFriendlyFire ?? false;

    this.enableBody(true, options.x, options.y, true, true);
    this.setVelocity(options.velocityX, options.velocityY);
    this.setActive(true);
    this.setVisible(true);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setCircle(3, 1, 1);

    this.lifetimeTimer?.remove(false);
    this.lifetimeTimer = this.scene.time.delayedCall(options.lifetimeMs, () => this.despawn());
  }

  despawn(): void {
    this.lifetimeTimer?.remove(false);
    this.lifetimeTimer = undefined;
    this.setActive(false);
    this.setVisible(false);
    this.disableBody(true, true);
  }
}
