import Phaser from "phaser";

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super("PreloadScene");
  }

  preload(): void {
    this.createPlaceholderTexture("player-placeholder", 0x6fb7ff);
    this.createPlaceholderTexture("companion-placeholder", 0xf8d66d);
    this.createPlaceholderTexture("enemy-placeholder", 0xe45c5c);
    this.createProjectileTexture("projectile-placeholder", 0xfff2a8);
  }

  private createProjectileTexture(key: string, color: number): void {
    const graphics = this.make.graphics({ x: 0, y: 0 }, false);
    graphics.fillStyle(color, 1);
    graphics.fillCircle(4, 4, 3);
    graphics.lineStyle(1, 0x0f1512, 1);
    graphics.strokeCircle(4, 4, 3);
    graphics.generateTexture(key, 8, 8);
    graphics.destroy();
  }

  create(): void {
    this.scene.start("CombatScene");
  }

  private createPlaceholderTexture(key: string, color: number): void {
    const graphics = this.make.graphics({ x: 0, y: 0 }, false);

    graphics.fillStyle(color, 1);
    graphics.fillRect(0, 0, 16, 16);
    graphics.lineStyle(1, 0x0f1512, 1);
    graphics.strokeRect(0.5, 0.5, 15, 15);
    graphics.generateTexture(key, 16, 16);
    graphics.destroy();
  }
}
