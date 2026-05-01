import Phaser from "phaser";

export class LootPickup extends Phaser.Physics.Arcade.Sprite {
  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, "pickup-loot");
    scene.add.existing(this);
    scene.physics.add.existing(this);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setImmovable(true);
    body.setSize(12, 12);
    this.setDepth(2);
    this.scene.tweens.add({
      targets: this,
      scale: { from: 1, to: 1.15 },
      duration: 600,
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
