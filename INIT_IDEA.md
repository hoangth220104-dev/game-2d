# 2D Pixel Battle Game V1 Plan

## Summary
Build a web-first 2D pixel action game inspired by the cozy top-down feel of Stardew Valley, but centered on real-time combat. The first playable version will be a focused combat slice: one map, one player, one AI companion NPC, several enemy types, basic loot, health, combat UI, win/lose states, and placeholder pixel art.

Use **Phaser 3 + TypeScript + Vite**. NPC intelligence will be local game AI only: finite-state machines plus simple behavior rules, no LLM/API dependency in V1.

## Core Gameplay
- Player controls a top-down character with keyboard movement, melee attack, dodge, and one ranged/special ability.
- The playable map is a small forest/farm battlefield with obstacles, collision, spawn zones, pickups, and an extraction/win point.
- The main loop:
  - Enter map.
  - Fight enemy waves or patrol groups.
  - AI companion follows and assists.
  - Defeat enough enemies or a mini-boss.
  - Collect reward.
  - Reach exit to win.
- Lose condition: player health reaches zero.
- V1 should feel complete as a 5-10 minute playable prototype, not a full RPG.

## Technical Architecture
- Initialize a Phaser project with:
  - `src/main.ts` for game boot.
  - `src/scenes/BootScene.ts`, `PreloadScene.ts`, `CombatScene.ts`, `UIScene.ts`.
  - `src/entities/Player.ts`, `Companion.ts`, `Enemy.ts`, `Projectile.ts`, `Pickup.ts`.
  - `src/ai/` for local AI states and decision logic.
  - `src/data/` for typed configs.
  - `src/assets/` for placeholder sprites, tilemaps, audio, and UI assets.
- Use Phaser Arcade Physics for movement, collision, hitboxes, projectiles, and pickups.
- Use Tiled-compatible JSON maps or Phaser tilemap data so level content can be expanded without rewriting scene logic.
- Use pixel-art rendering settings:
  - nearest-neighbor scaling,
  - fixed virtual resolution,
  - responsive canvas fit,
  - camera follow with bounds,
  - no texture smoothing.

## Important Interfaces / Types
Define typed config-driven game objects so balancing does not require changing entity logic.

```ts
type ActorFaction = "player" | "ally" | "enemy";

interface ActorStats {
  maxHp: number;
  moveSpeed: number;
  attackDamage: number;
  attackCooldownMs: number;
  detectionRadius: number;
}

interface ActorConfig {
  id: string;
  faction: ActorFaction;
  spriteKey: string;
  stats: ActorStats;
}

type AIState =
  | "idle"
  | "follow"
  | "patrol"
  | "chase"
  | "attack"
  | "retreat"
  | "downed";

interface AIContext {
  self: Actor;
  player: Player;
  allies: Actor[];
  enemies: Actor[];
  obstacles: Phaser.Physics.Arcade.StaticGroup;
}
```

The companion AI should use these rules:
- Follow the player when no enemy is nearby.
- Chase the nearest visible enemy inside detection radius.
- Attack when in range and cooldown is ready.
- Retreat toward the player if health is low.
- Avoid blocking the player by maintaining a small follow offset.
- Never make decisions that depend on external services.

Enemy AI should use these rules:
- Idle or patrol until player/companion enters detection radius.
- Chase nearest hostile target.
- Attack on cooldown when in range.
- Return to spawn/patrol area if target escapes too far.
- Mini-boss can use the same state machine with extra attack patterns.

## Implementation Milestones
1. **Project Foundation**
   - Create Phaser + TypeScript + Vite setup.
   - Add scene lifecycle, asset preload, pixel scaling, camera, and placeholder map.
   - Add basic debug toggles for hitboxes/FPS during development.

2. **Player Combat**
   - Implement movement, facing direction, melee hitbox, dodge, ranged/special attack, health, damage feedback, and death.
   - Add input mapping:
     - WASD/arrow keys: move
     - Mouse/left click or `J`: attack
     - Space: dodge
     - `K` or right click: special/ranged skill

3. **NPC Companion AI**
   - Add one AI companion that follows the player, detects enemies, attacks, retreats, and recovers behavior after combat.
   - Add simple visual feedback for companion state through animation or small UI indicator.

4. **Enemy Combat**
   - Add at least three enemy variants:
     - slow melee enemy,
     - fast melee enemy,
     - ranged enemy.
   - Add one mini-boss using larger stats and a simple area/special attack.
   - Add spawn groups and encounter triggers.

5. **Map, Loot, and Game Flow**
   - Add one complete battlefield map with collisions, decorative tiles, enemy zones, pickups, and exit point.
   - Add health pickups and one reward item.
   - Add start, victory, defeat, and restart flow.

6. **UI and Polish**
   - Add player HP, companion HP/status, enemy/boss HP, pickup prompts, and win/lose screens.
   - Add placeholder sound effects for hit, dodge, pickup, death, and victory.
   - Add sprite animations where placeholder assets allow it.

## Testing Plan
- Unit-test AI transition logic separately from Phaser rendering where practical.
- Manual acceptance tests:
  - Player can move, attack, dodge, take damage, die, and restart.
  - Companion follows without trapping the player.
  - Companion attacks enemies and retreats at low health.
  - Enemies detect, chase, attack, and stop chasing when appropriate.
  - Projectiles and melee hitboxes damage only valid opposing factions.
  - Victory triggers only after objective completion.
  - Game remains playable at desktop and common laptop viewport sizes.
- Run TypeScript checks and production build before considering V1 complete.

## Assumptions
- V1 is single-player only.
- No farming, romance, inventory depth, crafting, town simulation, or procedural generation in the first slice.
- Art will start with placeholders, then be replaced after combat feel is validated.
- AI means local gameplay AI, not LLM-powered dialogue or cloud decision making.
- The project starts from the current mostly empty repo and can choose Phaser 3 as the foundation.
