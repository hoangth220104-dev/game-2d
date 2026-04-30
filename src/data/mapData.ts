import { FAST_MELEE, MINI_BOSS, RANGED_ENEMY, SLOW_MELEE, type EnemyVariantConfig } from "./enemyConfig";

export interface Vec2 {
  x: number;
  y: number;
}

export interface DecorPlacement {
  textureKey: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface EnemySpawn {
  variant: EnemyVariantConfig;
  x: number;
  y: number;
  group: "patrol" | "boss";
}

export interface ExitZone {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface MapData {
  worldWidth: number;
  worldHeight: number;
  tileSize: number;
  groundTextureKey: string;
  pathTextureKey: string;
  pathPatches: { x: number; y: number; width: number; height: number }[];
  playerSpawn: Vec2;
  companionSpawn: Vec2;
  enemySpawns: EnemySpawn[];
  exitZone: ExitZone;
  pickupSpawns: Vec2[];
  decor: DecorPlacement[];
}

const WORLD_W = 768;
const WORLD_H = 432;

export const MAP_DATA: MapData = {
  worldWidth: WORLD_W,
  worldHeight: WORLD_H,
  tileSize: 16,
  groundTextureKey: "tile-grass",
  pathTextureKey: "tile-dirt",
  pathPatches: [
    { x: 80, y: 220, width: 320, height: 24 },
    { x: 380, y: 100, width: 24, height: 240 },
    { x: 520, y: 320, width: 180, height: 28 }
  ],
  playerSpawn: { x: 96, y: 220 },
  companionSpawn: { x: 76, y: 240 },
  enemySpawns: [
    { variant: SLOW_MELEE, x: 280, y: 140, group: "patrol" },
    { variant: SLOW_MELEE, x: 240, y: 320, group: "patrol" },
    { variant: FAST_MELEE, x: 420, y: 220, group: "patrol" },
    { variant: RANGED_ENEMY, x: 470, y: 110, group: "patrol" },
    { variant: MINI_BOSS, x: 640, y: 340, group: "boss" }
  ],
  exitZone: { x: WORLD_W - 64, y: 16, width: 48, height: 48 },
  pickupSpawns: [
    { x: 200, y: 110 },
    { x: 360, y: 360 },
    { x: 560, y: 220 }
  ],
  decor: [
    // perimeter fences (top & bottom edges, leaving exit gap top-right)
    { textureKey: "decor-fence-h", x: 0, y: 0, width: WORLD_W - 80, height: 8 },
    { textureKey: "decor-fence-h", x: 0, y: WORLD_H - 8, width: WORLD_W, height: 8 },
    { textureKey: "decor-fence-v", x: 0, y: 0, width: 8, height: WORLD_H },
    { textureKey: "decor-fence-v", x: WORLD_W - 8, y: 64, width: 8, height: WORLD_H - 64 },
    // trees scattered (forest feel)
    { textureKey: "decor-tree", x: 140, y: 60, width: 18, height: 22 },
    { textureKey: "decor-tree", x: 60, y: 150, width: 18, height: 22 },
    { textureKey: "decor-tree", x: 180, y: 380, width: 18, height: 22 },
    { textureKey: "decor-tree", x: 320, y: 60, width: 18, height: 22 },
    { textureKey: "decor-tree", x: 460, y: 380, width: 18, height: 22 },
    { textureKey: "decor-tree", x: 700, y: 200, width: 18, height: 22 },
    // rocks (mini-boss arena framing)
    { textureKey: "decor-rock", x: 540, y: 280, width: 16, height: 14 },
    { textureKey: "decor-rock", x: 720, y: 290, width: 16, height: 14 },
    { textureKey: "decor-rock", x: 600, y: 400, width: 16, height: 14 },
    { textureKey: "decor-rock", x: 90, y: 320, width: 16, height: 14 },
    // water patch (impassable)
    { textureKey: "decor-water", x: 250, y: 360, width: 56, height: 32 }
  ]
};
