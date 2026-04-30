import Phaser from "phaser";
import type { MapData } from "../data/mapData";
import { Enemy } from "../entities/Enemy";
import { HealthPickup } from "../entities/HealthPickup";

export interface LoadedMap {
  enemies: Enemy[];
  bossEnemies: Enemy[];
  pickups: HealthPickup[];
  exitRect: Phaser.Geom.Rectangle;
  exitMarker: Phaser.GameObjects.Rectangle;
}

export interface MapGroups {
  enemies: Phaser.Physics.Arcade.Group;
  pickups: Phaser.Physics.Arcade.Group;
  mapCollision: Phaser.Physics.Arcade.StaticGroup;
}

export function loadMap(
  scene: Phaser.Scene,
  data: MapData,
  groups: MapGroups
): LoadedMap {
  // Ground tile sprite (cheap, large area)
  scene.add
    .tileSprite(0, 0, data.worldWidth, data.worldHeight, data.groundTextureKey)
    .setOrigin(0, 0)
    .setDepth(-10);

  // Path patches for visual variety
  for (const patch of data.pathPatches) {
    scene.add
      .tileSprite(patch.x, patch.y, patch.width, patch.height, data.pathTextureKey)
      .setOrigin(0, 0)
      .setDepth(-9);
  }

  // Decorative collision objects
  for (const decor of data.decor) {
    const rect = groups.mapCollision.create(
      decor.x + decor.width / 2,
      decor.y + decor.height / 2,
      decor.textureKey
    ) as Phaser.Physics.Arcade.Sprite;
    rect.setDisplaySize(decor.width, decor.height);
    const body = rect.body as Phaser.Physics.Arcade.StaticBody;
    body.setSize(decor.width, decor.height);
    body.updateFromGameObject();
  }

  // Enemy spawns
  const enemies: Enemy[] = [];
  const bossEnemies: Enemy[] = [];
  for (const spawn of data.enemySpawns) {
    const enemy = new Enemy(scene, spawn.x, spawn.y, spawn.variant);
    groups.enemies.add(enemy);
    enemies.push(enemy);
    if (spawn.group === "boss") bossEnemies.push(enemy);
  }

  // Pickups
  const pickups: HealthPickup[] = [];
  for (const p of data.pickupSpawns) {
    const pickup = new HealthPickup(scene, p.x, p.y);
    groups.pickups.add(pickup);
    pickups.push(pickup);
  }

  // Exit zone (visual marker only — physics overlap handled by scene)
  const exitRect = new Phaser.Geom.Rectangle(
    data.exitZone.x,
    data.exitZone.y,
    data.exitZone.width,
    data.exitZone.height
  );
  const exitMarker = scene.add
    .rectangle(
      data.exitZone.x + data.exitZone.width / 2,
      data.exitZone.y + data.exitZone.height / 2,
      data.exitZone.width,
      data.exitZone.height,
      0xffd23f,
      0.25
    )
    .setStrokeStyle(1, 0xffd23f, 0.9)
    .setDepth(-1);

  return { enemies, bossEnemies, pickups, exitRect, exitMarker };
}
