# Asset Requirements

This document is the contract for replacing the procedural placeholder art with production pixel art. Keep the texture keys stable unless the consuming entity, config, scene, or HUD code is updated in the same change.

## Rendering Defaults

- Pixel art must be authored with nearest-neighbor scaling in mind.
- Source art should use transparent backgrounds except for full tiles.
- The Phaser game config already uses `pixelArt: true`; do not add smoothed or antialiased runtime scaling.
- Current world tile size is `16x16` pixels via `MAP_DATA.tileSize`.
- Current placeholder actor sprites are mostly `16x16`; final animated character sheets should use `32x32` frames.
- Recommended character render scale remains controlled by Phaser/camera/UI layout, not by baking enlarged pixels into source art.

## Texture Keys

These keys are currently loaded by `PreloadScene` and consumed by gameplay code.

### Characters

| Key | Current Size | Final Target | Consumer | Notes |
| --- | --- | --- | --- | --- |
| `player-placeholder` | `16x16` | `32x32` frames | `Player` | Keep a readable center body. Current physics body is `12x12`, offset `(2, 4)`. |
| `companion-placeholder` | `16x16` | `32x32` frames | `Companion` | Distinguish clearly from player at small scale. Current physics body is `12x12`, offset `(2, 4)`. |

### Enemies

| Key | Current Size | Final Target | Consumer | Notes |
| --- | --- | --- | --- | --- |
| `enemy-slow` | `16x16` | `32x32` frames | `SLOW_MELEE.spriteKey` | Heavy melee silhouette. Current body is `12x12`, offset `(2, 4)`. |
| `enemy-fast` | `16x16` | `32x32` frames | `FAST_MELEE.spriteKey` | Smaller/faster read. Config uses `scale: 0.85`. |
| `enemy-ranged` | `16x16` | `32x32` frames | `RANGED_ENEMY.spriteKey` | Must read as ranged/caster. |
| `enemy-boss` | `18x18` | `48x48` frames | `MINI_BOSS.spriteKey` | Boss can use larger frames. Config currently uses `scale: 1.4`; revisit scale/body together when replacing art. |
| `enemy-placeholder` | `16x16` | fallback only | Legacy fallback | Keep until all data/config references are guaranteed migrated. |

### Tiles And Decor

| Key | Current Size | Final Target | Consumer | Notes |
| --- | --- | --- | --- | --- |
| `tile-grass` | `16x16` | `16x16` tile | `MapLoader` / `MAP_DATA` | Primary ground. |
| `tile-dirt` | `16x16` | `16x16` tile | `MapLoader` / `MAP_DATA` | Path patches. |
| `tile-stone` | `16x16` | `16x16` tile | Future map data | Boss arena / stone paths. |
| `tile-sand` | `16x16` | `16x16` tile | Future map data | Alternate biome. |
| `tile-grass-flower` | `16x16` | `16x16` tile | Future map data | Decorative variation. |
| `decor-tree` | `18x22` | variable prop | `MAP_DATA.decor` | Static collision uses placement dimensions, not source size. |
| `decor-rock` | `16x14` | variable prop | `MAP_DATA.decor` | Static collision uses placement dimensions. |
| `decor-fence-h` | `8x8` | repeatable prop | `MAP_DATA.decor` | Stretched by `setDisplaySize`; source can be a cap/tile if loader is updated later. |
| `decor-fence-v` | `8x8` | repeatable prop | `MAP_DATA.decor` | Same as horizontal fence. |
| `decor-water` | `8x8` | repeatable tile/prop | `MAP_DATA.decor` | Currently impassable decor. |
| `obstacle-placeholder` | `16x16` | fallback only | Legacy fallback | Keep until unused. |

### Pickups, Projectiles, And UI

| Key | Current Size | Final Target | Consumer | Notes |
| --- | --- | --- | --- | --- |
| `pickup-health` | `12x12` | `12x12` or `16x16` | `HealthPickup` | Keep center point aligned; pickup body is `10x10`. |
| `pickup-loot` | `16x16` | `16x16` | `LootPickup` | Reward chest/drop. |
| `pickup-placeholder` | `8x8` | fallback only | Legacy fallback | Keep until unused. |
| `projectile-placeholder` | `8x8` | `8x8` | `Projectile` | Projectile body is circle radius 3 with offset `(1, 1)`. |
| `icon-heart` | `8x8` | `8x8` | `UIScene` | Player HP. |
| `icon-shield` | `8x8` | `8x8` | `UIScene` | Companion HP/status. |
| `icon-boot` | `8x8` | `8x8` | `UIScene` | Dodge cooldown. |
| `icon-arrow` | `8x8` | `8x8` | `UIScene` | Ranged cooldown. |
| `icon-sword` | `8x8` | `8x8` | Future HUD use | Melee indicator. |
| `icon-skull` | `8x8` | `8x8` | Future HUD use | Defeat/dead state. |

## Animation Contract

Final animated actor art should be delivered as Phaser-loadable spritesheets or atlases. Use one atlas per actor family unless there is a clear build-size reason to split.

Required directions:

- `down`
- `up`
- `left`
- `right`

Required states:

- `idle`
- `walk`
- `attack`
- `hurt`
- `death`

Required animation key format:

```text
<actor-id>-<state>-<direction>
```

Examples:

```text
player-idle-down
player-walk-left
companion-attack-up
enemy-slow-hurt-right
enemy-boss-death-down
```

For non-directional effects or UI, use:

```text
<asset-id>-<state>
```

Examples:

```text
pickup-health-idle
pickup-loot-idle
projectile-player-fly
projectile-enemy-fly
```

## Atlas Layout

Preferred atlas metadata:

- JSON atlas compatible with `this.load.atlas(...)`, or spritesheet compatible with `this.load.spritesheet(...)`.
- Character frames: `32x32`.
- Boss frames: `48x48`.
- Tiles: `16x16`, no spacing/margin unless documented beside the asset.
- UI icons: `8x8`.
- Frame names should match the animation key format plus a zero-padded frame index:

```text
player-walk-down-00
player-walk-down-01
player-walk-down-02
player-walk-down-03
```

Minimum frame counts:

- `idle`: 2 frames
- `walk`: 4 frames
- `attack`: 3 frames
- `hurt`: 1 frame
- `death`: 4 frames

## Replacement Rules

- Preserve texture keys when replacing a static placeholder with a better static image.
- If switching an actor to an atlas/spritesheet, register animations in `PreloadScene` before `CombatScene` starts.
- Keep physics body changes in the relevant config/entity file together with the art change.
- Do not bake scale into source art to fix gameplay size; adjust Phaser scale/config instead.
- Verify `npm run typecheck` and `npm run build` after asset loader changes.
