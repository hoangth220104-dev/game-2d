import Phaser from "phaser";

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super("PreloadScene");
  }

  preload(): void {
    // P8-T2 / T3: distinguishable player + companion silhouettes
    this.createPlayerSprite("player-placeholder");
    this.createCompanionSprite("companion-placeholder");

    // Legacy generic enemy box (fallback / not used by variants after P8-T4)
    this.createPlaceholderTexture("enemy-placeholder", 0xe45c5c);

    this.createPlaceholderTexture("obstacle-placeholder", 0x7b8a74);
    this.createPickupTexture("pickup-placeholder", 0x7fffb2);
    this.createProjectileTexture("projectile-placeholder", 0xfff2a8);

    // P8-T1: tileset placeholders
    this.createTileTexture("tile-grass", 0x2f6b3a, 0x356f3f);
    this.createTileTexture("tile-dirt", 0x6b4a2b, 0x7a5634);
    this.createTileTexture("tile-stone", 0x5a5a5a, 0x6e6e6e);
    this.createTileTexture("tile-sand", 0xc9a86a, 0xd6b87a);
    this.createGrassFlowerTile("tile-grass-flower");

    this.createTreeTexture("decor-tree");
    this.createRockTexture("decor-rock");
    this.createSolidTexture("decor-fence-h", 8, 8, 0x8a6a3a);
    this.createSolidTexture("decor-fence-v", 8, 8, 0x8a6a3a);
    this.createSolidTexture("decor-water", 8, 8, 0x2c6f9b);
    this.createHealthPickupTexture("pickup-health");
    this.createLootPickupTexture("pickup-loot");

    // P8-T4: distinct sprite per enemy variant
    this.createSlowEnemySprite("enemy-slow");
    this.createFastEnemySprite("enemy-fast");
    this.createRangedEnemySprite("enemy-ranged");
    this.createBossEnemySprite("enemy-boss");

    // P8-T5: UI icon set
    this.createHeartIcon("icon-heart");
    this.createBootIcon("icon-boot");
    this.createArrowIcon("icon-arrow");
    this.createSwordIcon("icon-sword");
    this.createShieldIcon("icon-shield");
    this.createSkullIcon("icon-skull");
  }

  create(): void {
    this.scene.start("CombatScene");
  }

  private createProjectileTexture(key: string, color: number): void {
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(color, 1);
    g.fillCircle(4, 4, 3);
    g.lineStyle(1, 0x0f1512, 1);
    g.strokeCircle(4, 4, 3);
    g.generateTexture(key, 8, 8);
    g.destroy();
  }

  private createPickupTexture(key: string, color: number): void {
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(color, 1);
    g.fillCircle(4, 4, 4);
    g.lineStyle(1, 0x0f1512, 1);
    g.strokeCircle(4, 4, 3.5);
    g.generateTexture(key, 8, 8);
    g.destroy();
  }

  private createPlaceholderTexture(key: string, color: number): void {
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(color, 1);
    g.fillRect(0, 0, 16, 16);
    g.lineStyle(1, 0x0f1512, 1);
    g.strokeRect(0.5, 0.5, 15, 15);
    g.generateTexture(key, 16, 16);
    g.destroy();
  }

  private createPlayerSprite(key: string): void {
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    // body / tunic
    g.fillStyle(0x2c6cb5, 1);
    g.fillRect(3, 7, 10, 7);
    // head
    g.fillStyle(0xf2c08d, 1);
    g.fillRect(4, 2, 8, 6);
    // hair
    g.fillStyle(0x5a3a18, 1);
    g.fillRect(4, 2, 8, 2);
    // belt
    g.fillStyle(0x1a3a5a, 1);
    g.fillRect(3, 11, 10, 1);
    // boots
    g.fillStyle(0x2a1a0a, 1);
    g.fillRect(4, 14, 3, 2);
    g.fillRect(9, 14, 3, 2);
    // outline
    g.lineStyle(1, 0x0f1512, 1);
    g.strokeRect(0.5, 0.5, 15, 15);
    g.generateTexture(key, 16, 16);
    g.destroy();
  }

  private createCompanionSprite(key: string): void {
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    // robe (taller, slimmer than player)
    g.fillStyle(0xd9a23a, 1);
    g.fillRect(4, 6, 8, 9);
    // head
    g.fillStyle(0xf2c08d, 1);
    g.fillRect(5, 2, 6, 5);
    // hood overlay
    g.fillStyle(0xb37f1f, 1);
    g.fillRect(4, 5, 8, 2);
    g.fillRect(4, 2, 1, 5);
    g.fillRect(11, 2, 1, 5);
    // staff (right side)
    g.fillStyle(0x6b4a2b, 1);
    g.fillRect(13, 3, 1, 12);
    g.fillStyle(0x7fffb2, 1);
    g.fillRect(12, 2, 3, 2);
    g.lineStyle(1, 0x0f1512, 1);
    g.strokeRect(0.5, 0.5, 15, 15);
    g.generateTexture(key, 16, 16);
    g.destroy();
  }

  private createSlowEnemySprite(key: string): void {
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    // chunky armored brute
    g.fillStyle(0x8a2828, 1);
    g.fillRect(2, 3, 12, 12);
    g.fillStyle(0xb84545, 1);
    g.fillRect(3, 4, 10, 4);
    // eyes
    g.fillStyle(0xfff2a8, 1);
    g.fillRect(5, 6, 2, 2);
    g.fillRect(9, 6, 2, 2);
    // teeth band
    g.fillStyle(0xf3ead1, 1);
    g.fillRect(4, 11, 8, 1);
    g.lineStyle(1, 0x0f1512, 1);
    g.strokeRect(0.5, 0.5, 15, 15);
    g.generateTexture(key, 16, 16);
    g.destroy();
  }

  private createFastEnemySprite(key: string): void {
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    // small wiry silhouette
    g.fillStyle(0xff7a3d, 1);
    g.fillRect(5, 4, 6, 9);
    g.fillStyle(0xffae6e, 1);
    g.fillRect(5, 4, 6, 3);
    // pointed ears
    g.fillStyle(0xff7a3d, 1);
    g.fillRect(4, 3, 2, 2);
    g.fillRect(10, 3, 2, 2);
    // eyes
    g.fillStyle(0x0f1512, 1);
    g.fillRect(6, 6, 1, 1);
    g.fillRect(9, 6, 1, 1);
    // claws
    g.fillStyle(0xf3ead1, 1);
    g.fillRect(4, 12, 1, 2);
    g.fillRect(11, 12, 1, 2);
    g.lineStyle(1, 0x0f1512, 1);
    g.strokeRect(0.5, 0.5, 15, 15);
    g.generateTexture(key, 16, 16);
    g.destroy();
  }

  private createRangedEnemySprite(key: string): void {
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    // robed caster
    g.fillStyle(0x6b3aa3, 1);
    g.fillRect(3, 5, 10, 10);
    g.fillStyle(0x9560d1, 1);
    g.fillRect(4, 4, 8, 4);
    // glowing eye
    g.fillStyle(0xfff2a8, 1);
    g.fillRect(7, 6, 2, 2);
    // staff orb
    g.fillStyle(0xc56dff, 1);
    g.fillCircle(13, 4, 2);
    g.fillStyle(0x6b4a2b, 1);
    g.fillRect(13, 5, 1, 10);
    g.lineStyle(1, 0x0f1512, 1);
    g.strokeRect(0.5, 0.5, 15, 15);
    g.generateTexture(key, 16, 16);
    g.destroy();
  }

  private createBossEnemySprite(key: string): void {
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    // larger imposing frame (rendered in 18x18 then scaled by Enemy cfg.scale)
    g.fillStyle(0xb8861a, 1);
    g.fillRect(2, 4, 14, 12);
    g.fillStyle(0xffce4d, 1);
    g.fillRect(3, 5, 12, 5);
    // horns
    g.fillStyle(0xf3ead1, 1);
    g.fillRect(2, 1, 2, 4);
    g.fillRect(14, 1, 2, 4);
    // glowing eyes
    g.fillStyle(0xff3030, 1);
    g.fillRect(5, 7, 2, 2);
    g.fillRect(11, 7, 2, 2);
    // chest plate
    g.fillStyle(0x6b4a2b, 1);
    g.fillRect(6, 11, 6, 4);
    g.fillStyle(0xffd23f, 1);
    g.fillRect(8, 12, 2, 2);
    g.lineStyle(1, 0x0f1512, 1);
    g.strokeRect(0.5, 0.5, 17, 17);
    g.generateTexture(key, 18, 18);
    g.destroy();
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

  private createGrassFlowerTile(key: string): void {
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0x2f6b3a, 1);
    g.fillRect(0, 0, 16, 16);
    g.fillStyle(0x356f3f, 1);
    g.fillRect(2, 4, 2, 2);
    g.fillRect(10, 9, 2, 2);
    // pink flower
    g.fillStyle(0xff8fb3, 1);
    g.fillRect(7, 7, 2, 2);
    g.fillStyle(0xfff2a8, 1);
    g.fillRect(7, 7, 1, 1);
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

  /* ── P8-T5: UI icon set (8x8 each) ─────────────────────────── */
  private createHeartIcon(key: string): void {
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0xff4a4a, 1);
    g.fillRect(1, 2, 2, 2);
    g.fillRect(5, 2, 2, 2);
    g.fillRect(1, 3, 6, 2);
    g.fillRect(2, 5, 4, 1);
    g.fillRect(3, 6, 2, 1);
    g.generateTexture(key, 8, 8);
    g.destroy();
  }

  private createBootIcon(key: string): void {
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0xa37038, 1);
    g.fillRect(2, 1, 2, 5);
    g.fillRect(2, 5, 5, 2);
    g.fillStyle(0x5a3a18, 1);
    g.fillRect(2, 6, 5, 1);
    g.generateTexture(key, 8, 8);
    g.destroy();
  }

  private createArrowIcon(key: string): void {
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0xfff2a8, 1);
    g.fillRect(1, 3, 5, 2);
    g.fillRect(5, 2, 1, 4);
    g.fillRect(6, 3, 1, 2);
    g.fillStyle(0x6b4a2b, 1);
    g.fillRect(0, 3, 1, 2);
    g.generateTexture(key, 8, 8);
    g.destroy();
  }

  private createSwordIcon(key: string): void {
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0xc8d4e0, 1);
    g.fillRect(3, 0, 2, 5);
    g.fillStyle(0xffd23f, 1);
    g.fillRect(2, 5, 4, 1);
    g.fillStyle(0x5a3a18, 1);
    g.fillRect(3, 6, 2, 2);
    g.generateTexture(key, 8, 8);
    g.destroy();
  }

  private createShieldIcon(key: string): void {
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0x4a6cb5, 1);
    g.fillRect(1, 1, 6, 4);
    g.fillRect(2, 5, 4, 1);
    g.fillRect(3, 6, 2, 1);
    g.fillStyle(0xc8d4e0, 1);
    g.fillRect(3, 2, 2, 2);
    g.generateTexture(key, 8, 8);
    g.destroy();
  }

  private createSkullIcon(key: string): void {
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0xf3ead1, 1);
    g.fillRect(1, 1, 6, 4);
    g.fillRect(2, 5, 4, 1);
    g.fillStyle(0x0f1512, 1);
    g.fillRect(2, 2, 1, 2);
    g.fillRect(5, 2, 1, 2);
    g.fillRect(3, 5, 1, 1);
    g.fillRect(4, 5, 1, 1);
    g.generateTexture(key, 8, 8);
    g.destroy();
  }
}
