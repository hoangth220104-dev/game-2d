import Phaser from "phaser";

export class HealthPickup extends Phaser.Physics.Arcade.Sprite {
  readonly healAmount: number;

  constructor(scene: Phaser.Scene, x: number, y: number, healAmount = 30) {
    super(scene, x, y, "pickup-health");
    this.healAmount = healAmount;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setImmovable(true);
    body.setSize(10, 10);
    this.scene.tweens.add({
      targets: this,
      y: y - 2,
      duration: 700,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut"
    });
  }

  consume(): void {
    this.scene.tweens.killTweensOf(this);
    this.destroy();
  }
}
