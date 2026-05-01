import Phaser from "phaser";

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super("PreloadScene");
  }

  preload(): void {
    this.createPlaceholderTexture("player-placeholder", 0x6fb7ff);
    this.createPlaceholderTexture("companion-placeholder", 0xf8d66d);
    this.createPlaceholderTexture("enemy-placeholder", 0xe45c5c);
    this.createPlaceholderTexture("obstacle-placeholder", 0x7b8a74);
    this.createPickupTexture("pickup-placeholder", 0x7fffb2);
    this.createProjectileTexture("projectile-placeholder", 0xfff2a8);

    // Phase 5 map textures
    this.createTileTexture("tile-grass", 0x2f6b3a, 0x356f3f);
    this.createTileTexture("tile-dirt", 0x6b4a2b, 0x7a5634);
    this.createTreeTexture("decor-tree");
    this.createRockTexture("decor-rock");
    this.createSolidTexture("decor-fence-h", 8, 8, 0x8a6a3a);
    this.createSolidTexture("decor-fence-v", 8, 8, 0x8a6a3a);
    this.createSolidTexture("decor-water", 8, 8, 0x2c6f9b);
    this.createHealthPickupTexture("pickup-health");
    this.createLootPickupTexture("pickup-loot");
  }

  create(): void {
    this.scene.start("CombatScene");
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

  private createPickupTexture(key: string, color: number): void {
    const graphics = this.make.graphics({ x: 0, y: 0 }, false);
    graphics.fillStyle(color, 1);
    graphics.fillCircle(4, 4, 4);
    graphics.lineStyle(1, 0x0f1512, 1);
    graphics.strokeCircle(4, 4, 3.5);
    graphics.generateTexture(key, 8, 8);
    graphics.destroy();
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

  private createTileTexture(key: string, base: number, fleck: number): void {
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(base, 1);
    g.fillRect(0, 0, 16, 16);
    g.fillStyle(fleck, 1);
    g.fillRect(2, 4, 2, 2);
    g.fillRect(10, 9, 2, 2);
    g.fillRect(6, 12, 2, 2);
    g.generateTexture(key, 16, 16);
    g.destroy();
  }

  private createTreeTexture(key: string): void {
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0x4a2e18, 1);
    g.fillRect(7, 14, 4, 6);
    g.fillStyle(0x1f4a25, 1);
    g.fillCircle(9, 9, 8);
    g.fillStyle(0x2f6b3a, 1);
    g.fillCircle(7, 7, 4);
    g.generateTexture(key, 18, 22);
    g.destroy();
  }

  private createRockTexture(key: string): void {
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0x6e6a64, 1);
    g.fillRoundedRect(1, 3, 14, 10, 3);
    g.fillStyle(0x8b8780, 1);
    g.fillRoundedRect(3, 4, 6, 4, 2);
    g.lineStyle(1, 0x2a2826, 1);
    g.strokeRoundedRect(1, 3, 14, 10, 3);
    g.generateTexture(key, 16, 14);
    g.destroy();
  }

  private createSolidTexture(key: string, w: number, h: number, color: number): void {
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(color, 1);
    g.fillRect(0, 0, w, h);
    g.lineStyle(1, 0x0f1512, 0.6);
    g.strokeRect(0.5, 0.5, w - 1, h - 1);
    g.generateTexture(key, w, h);
    g.destroy();
  }

  private createLootPickupTexture(key: string): void {
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0xffd23f, 1);
    g.fillRect(2, 4, 12, 8);
    g.fillStyle(0xb8861a, 1);
    g.fillRect(2, 4, 12, 2);
    g.fillStyle(0xfff2a8, 1);
    g.fillRect(7, 6, 2, 4);
    g.lineStyle(1, 0x4a3a14, 1);
    g.strokeRect(2.5, 4.5, 11, 7);
    g.generateTexture(key, 16, 16);
    g.destroy();
  }

  private createHealthPickupTexture(key: string): void {
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0xc23b3b, 1);
    g.fillRect(2, 4, 8, 4);
    g.fillRect(4, 2, 4, 8);
    g.lineStyle(1, 0xffffff, 1);
    g.strokeRect(2.5, 4.5, 7, 3);
    g.strokeRect(4.5, 2.5, 3, 7);
    g.generateTexture(key, 12, 12);
    g.destroy();
  }
}
