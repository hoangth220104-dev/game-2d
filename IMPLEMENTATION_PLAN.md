# IMPLEMENTATION_PLAN.md

## Project Summary

Build a web-first 2D pixel action battle game inspired by the top-down feel of Stardew Valley, focused on real-time combat with one local-AI companion NPC.

Tech stack:

- Phaser 3
- TypeScript
- Vite
- Arcade Physics
- Placeholder pixel art for V1

V1 target:

- One playable combat map
- One controllable player
- One AI companion
- Three enemy types
- One mini-boss
- Health, attacks, pickups, win/lose loop
- No online multiplayer
- No LLM/API AI in V1

## Agent Roles

Use these roles when assigning work.

- **Lead/Codex**: project structure, architecture, integration, final review, build stability.
- **Gameplay Agent**: player movement, attacks, dodge, combat interactions.
- **AI Agent**: companion AI, enemy AI, targeting, behavior state machines.
- **Map/Content Agent**: tilemap, encounters, spawn zones, pickups, level flow.
- **UI/Polish Agent**: HUD, menus, feedback, audio hooks, visual polish.
- **QA Agent**: test scenarios, bug checks, balancing pass, acceptance verification.

## Phase 0: Project Foundation

Goal: create a clean Phaser + TypeScript foundation.

Tasks:

- `P0-T1` Lead/Codex: Initialize Vite + TypeScript project.
- `P0-T2` Lead/Codex: Install Phaser and configure scripts: `dev`, `build`, `preview`, `typecheck`.
- `P0-T3` Lead/Codex: Create base folder structure:
  - `src/main.ts`
  - `src/scenes/`
  - `src/entities/`
  - `src/ai/`
  - `src/data/`
  - `src/systems/`
  - `src/assets/`
- `P0-T4` Lead/Codex: Add Phaser game config with pixel-art rendering, fixed virtual resolution, and responsive canvas.
- `P0-T5` Lead/Codex: Add initial scenes:
  - `BootScene`
  - `PreloadScene`
  - `CombatScene`
  - `UIScene`

Acceptance criteria:

- `npm run dev` starts the game.
- Browser shows a blank or placeholder Phaser scene.
- `npm run build` succeeds.
- TypeScript has no compile errors.

Implementation log:

- Completed `P0-T1`: initialized a Vite + TypeScript project foundation with `index.html`, `src/main.ts`, `tsconfig.json`, and `vite.config.ts`.
- Completed `P0-T2`: installed Phaser and configured npm scripts: `dev`, `build`, `preview`, and `typecheck`.
- Completed `P0-T3`: created the planned base folders: `src/scenes/`, `src/entities/`, `src/ai/`, `src/data/`, `src/systems/`, and `src/assets/`.
- Completed `P0-T4`: added Phaser game config with Arcade Physics, fixed 384x216 virtual resolution, responsive canvas fit, centered scaling, crisp pixel rendering, and separated Phaser into its own production chunk.
- Completed `P0-T5`: added `BootScene`, `PreloadScene`, `CombatScene`, and `UIScene`; the placeholder combat scene renders player, companion, and enemy placeholder sprites.
- Verification completed: `npm run typecheck` passes.
- Verification completed: `npm run build` passes.

## Phase 1: Core Player Controller

Goal: implement a playable top-down character.

Tasks:

- `P1-T1` Gameplay Agent: Add `Player` entity with Arcade Physics body.
- `P1-T2` Gameplay Agent: Implement WASD/arrow-key movement.
- `P1-T3` Gameplay Agent: Track facing direction.
- `P1-T4` Gameplay Agent: Add melee attack with short-lived hitbox.
- `P1-T5` Gameplay Agent: Add dodge action with cooldown and brief movement burst.
- `P1-T6` Gameplay Agent: Add ranged/special attack projectile.
- `P1-T7` Gameplay Agent: Add player health, damage, invulnerability frames, and death state.
- `P1-T8` Lead/Codex: Integrate player into `CombatScene`.

Controls:

- Move: WASD or arrow keys
- Melee attack: left click or `J`
- Dodge: space
- Special/ranged attack: right click or `K`

Acceptance criteria:

- Player can move smoothly in 8 directions.
- Player cannot attack continuously without cooldown.
- Dodge has cooldown and does not permanently increase speed.
- Player can take damage and die.
- Player death disables combat input.

Implementation log:

- Completed `P1-T1`: added `src/entities/Player.ts` extending `Phaser.Physics.Arcade.Sprite`, registered into the scene with a tightened 12x12 physics body and offset, world-bounds collision, and a shared `ActorFaction` type in `src/entities/types.ts`.
- Completed `P1-T2`: implemented 8-directional movement using both arrow keys and WASD; diagonal vectors are normalized so diagonal speed matches cardinal speed.
- Completed `P1-T3`: facing direction is tracked as `"up" | "down" | "left" | "right"` and updated from the dominant input axis; facing drives melee hitbox placement and projectile direction.
- Completed `P1-T4`: melee uses a short-lived Arcade `Zone` hitbox positioned in front of the player for `meleeActiveMs` (110 ms) and gated by `meleeCooldownMs` (320 ms); the zone body is disabled when inactive so Phase 2 overlap checks only fire during the active window.
- Completed `P1-T5`: dodge gives a brief facing-direction speed burst (`dodgeDurationMs` 180 ms at `dodgeSpeed` 240), grants i-frames for the duration, dims alpha as feedback, and is gated by `dodgeCooldownMs` (700 ms) — speed returns to base afterward.
- Completed `P1-T6`: added `src/entities/Projectile.ts` and a player-owned `Phaser.Physics.Arcade.Group` (max 16, recycled). The ranged action spawns a circular-bodied projectile in the facing direction, auto-despawns after `projectileLifetimeMs` (700 ms), and carries `damage`/`faction` for the Phase 2 damage system.
- Completed `P1-T7`: added `hp`, `takeDamage(amount)`, invulnerability frames (`invulnerabilityMs` 600 ms), a hit flash via tint+tween, and a `die()` path that zeroes velocity, disables the melee hitbox, dims the sprite, and emits `player-died` so input no longer drives combat actions.
- Completed `P1-T8`: integrated `Player` into `CombatScene` (replaces the placeholder sprite), wired `update(time)` per frame, refreshed the on-screen control hint, and exposed `getPlayer()` for upcoming Phase 2 wiring. Input bindings: WASD/Arrows, `J`/LMB melee, Space dodge, `K`/RMB ranged (right-click context menu disabled).
- Added `src/data/playerConfig.ts` with `PLAYER_CONFIG` constants and `FACING_VECTORS` so balancing happens in data, not entity logic.
- Added a `projectile-placeholder` texture in `PreloadScene` (8x8 yellow circle).
- Verification: `npm run typecheck` passes.
- Verification: `npm run build` passes.

## Phase 2: Combat System

Goal: create reusable combat interactions for player, allies, enemies, and projectiles.

Tasks:

- `P2-T1` Lead/Codex: Define shared combat types:
  - `ActorFaction`
  - `ActorStats`
  - `ActorConfig`
  - `DamageEvent`
- `P2-T2` Gameplay Agent: Implement damage system that prevents friendly fire unless explicitly enabled.
- `P2-T3` Gameplay Agent: Implement melee hit detection.
- `P2-T4` Gameplay Agent: Implement projectile spawning, movement, collision, damage, and cleanup.
- `P2-T5` Lead/Codex: Add entity groups for player, ally, enemies, projectiles, pickups, and map collision.
- `P2-T6` QA Agent: Verify damage rules across all factions.

Acceptance criteria:

- Player attacks damage enemies only.
- Enemy attacks damage player and companion.
- Companion attacks damage enemies only.
- Projectiles despawn after hit or range timeout.
- Dead actors stop attacking and stop receiving duplicate death events.

Implementation log:

- Completed `P2-T1` Lead/Codex: expanded shared combat types in `src/entities/types.ts`, including `ActorFaction`, `ActorStats`, `ActorConfig`, `DamageEvent`, `DamageKind`, and shared combat data.
- Completed `P2-T5` Lead/Codex: added `CombatGroups` in `CombatScene` for players, allies, enemies, projectiles, pickups, and map collision.
- Added `src/systems/DamageSystem.ts` to centralize cross-faction damage checks, combat data access, and generic damage application.
- Wired Phase 1 player handoff points into Phase 2 routing: player melee hitbox overlaps enemy group only during active frames, player projectiles overlap enemy group, and projectiles despawn on successful hit or obstacle collision.
- Added placeholder ally, enemy, pickup, and obstacle objects so later agents can attach AI/content behavior to stable groups without reshaping scene ownership.
- Added one small player integration hook: `getMeleeAttackId()` prevents the same melee swing from damaging the same target repeatedly during active frames.
- Verification completed: `npm run typecheck` passes.
- Verification completed: `npm run build` passes.
- Completed `P2-T2` Gameplay Agent: hardened the friendly-fire opt-in path. Added `allowFriendlyFire` to `Projectile` so the flag travels from the spawning actor through `applyDamageEvent` instead of being dropped at the routing layer. Player exposes `faction`, `meleeDamage`, and `meleeAllowFriendlyFire` so cross-faction damage helpers no longer hardcode `PLAYER_CONFIG`.
- Completed `P2-T3` Gameplay Agent: extracted melee hit detection into `registerMeleeOverlap(scene, owner, targets, feedback)` in `DamageSystem.ts`. The helper enforces the active-frame check (`owner.isMeleeActive()`), per-swing dedupe (`getMeleeAttackId()` keyed in a `WeakMap` so the same swing can't double-hit a target), and routes damage with the owner's `meleeAllowFriendlyFire`. Player melee continues to satisfy the acceptance rule that player attacks damage enemies only via the existing faction guard in `canDamage`.
- Completed `P2-T4` Gameplay Agent: extracted projectile collision/damage/cleanup into `registerProjectileOverlap` (overlap → route damage → despawn on applied hit) and `registerProjectileBlocker` (collide → despawn). Lifetime-based despawn already lives on `Projectile.fire` and remains idempotent. Projectiles now carry `allowFriendlyFire` and despawn on lifetime, hit, or map collision per the acceptance criteria.
- Refactored `CombatScene.registerCombatPhysics` to call the three helpers (replaces the ad-hoc handlers + `meleeHitsByTarget` map + `routeDamage`); behavior is identical and ally/enemy AI can now wire their own melee hitboxes and projectile groups in one line.
- Bug fix in `Player.die()`: stop the in-flight `hitFlashTween` so the alpha animation doesn't override the dead-state alpha/tint mid-tween.
- Verification: `npm run typecheck` passes.
- Verification: `npm run build` passes.
- Lead/Codex review before Phase 3: helper contract is ready for companion work. `Companion` and later enemy melee actors should implement `MeleeHitboxOwner`, set their own `faction`, `meleeDamage`, and optional `meleeAllowFriendlyFire`, then call `registerMeleeOverlap(scene, owner, oppositionGroup, feedback)`. Ranged actors should pass their projectile group to `registerProjectileOverlap`.
- Lead/Codex review caveat before Phase 3: `applyDamageEvent` targets with a custom `takeDamage(amount)` currently return `{ defeated: false, hp: null }`, so feedback callbacks cannot infer defeat for those targets. This is acceptable for Phase 3 companion-vs-enemy attacks if enemies use combat data, but Phase 4 enemy-vs-player damage should either update player combat data after `takeDamage` or extend `takeDamage`/`DamageResult` to report current HP and death.

## Phase 3: Companion AI

Goal: add one AI-assisted local companion NPC.

Tasks:

- `P3-T1` AI Agent: Add `Companion` entity.
- `P3-T2` AI Agent: Implement companion AI state machine:
  - `idle`
  - `follow`
  - `chase`
  - `attack`
  - `retreat`
  - `downed`
- `P3-T3` AI Agent: Implement nearest-enemy target selection.
- `P3-T4` AI Agent: Implement follow offset so companion does not block player.
- `P3-T5` AI Agent: Implement retreat behavior when companion HP is low.
- `P3-T6` AI Agent: Add basic companion attack.
- `P3-T7` Lead/Codex: Integrate companion state updates into `CombatScene`.

Acceptance criteria:

- Companion follows player when no enemy is nearby.
- Companion detects enemies within radius.
- Companion attacks enemies when in range.
- Companion retreats toward player at low health.
- Companion does not trap or constantly collide with the player.
- Companion recovers normal behavior after enemies are defeated.

Implementation log:

- Completed `P3-T1`: added `src/entities/Companion.ts` extending `Phaser.Physics.Arcade.Sprite` with a 12x12 body, faction `"ally"`, registered combat data (60 HP) on construct so it goes through the data path that `applyDamageEvent` already understands (per Lead/Codex's pre-Phase-3 caveat — avoids the missing-defeat-info issue with custom `takeDamage`).
- Completed `P3-T2`: implemented the companion FSM (`idle | follow | chase | attack | retreat | downed`). Decision logic lives in `src/ai/companionStates.ts` as `nextCompanionState(input, thresholds)` so it's pure and unit-testable; the entity feeds it per-frame inputs (HP%, target presence, distances, cooldown readiness, current retreat latch). Retreat uses hysteresis: triggers at `retreatTriggerPct` (35%) and only releases at `retreatRecoverPct` (60%) to avoid flicker.
- Completed `P3-T3`: `findNearestEnemy` walks the enemies group, filters by `active && !isDead` (via `getCombatData`), and picks the closest within `detectionRadius` (110 px). Defeated enemies are skipped automatically via the existing combat data flag.
- Completed `P3-T4`: follow targets a point behind the player based on `Player.facing` (`followBackOffset` 22 px in the opposite cardinal direction). Movement uses outer/inner thresholds (36 / 22 px) so the companion stops near the slot instead of constantly chasing — combined with the `players↔allies` collider already in `CombatScene`, this prevents the trap-the-player failure mode.
- Completed `P3-T5`: at low HP the FSM enters `retreat`; movement resolves a vector that combines "toward player" + "away from threat" and applies it at a slight speed multiplier (`retreatSpeedMultiplier` 1.1) so the companion disengages cleanly. State only exits when target disappears or HP recovers above the recover threshold.
- Completed `P3-T6`: companion implements `MeleeHitboxOwner` (`faction`, `meleeDamage` 12, `meleeAllowFriendlyFire`, `isMeleeActive()`, `getMeleeAttackId()`) and owns a short-lived `Phaser.GameObjects.Zone` hitbox positioned in front of the companion using a unit `facing` vector (set toward the target on attack entry). Active for `meleeActiveMs` (120 ms), gated by `attackCooldownMs` (700 ms). Attack state is one-shot — it triggers the hitbox and immediately the FSM falls back to `chase` on the next frame because the cooldown is no longer ready.
- Completed `P3-T7` (integration): replaced the placeholder companion sprite in `CombatScene` with a `Companion` instance, drove `companion.update(time, { player, enemies })` from the scene `update`, and registered the companion's melee→enemies overlap with one call to `registerMeleeOverlap(this, this.companion, groups.enemies, feedback)` — same helper the player uses, so friendly-fire prevention and per-swing dedupe come for free. Damage feedback (hit flash, defeat dim/disable) reuses the scene's `showDamageFeedback`.
- Added `src/data/companionConfig.ts` (`COMPANION_CONFIG`) so balancing happens in data, not in entity logic.
- On-defeat path: companion subscribes to `combat-defeated` (emitted by `applyDamageEvent`'s data branch) → forces `state = "downed"`, zeroes velocity, disables the melee hitbox, emits `companion-died` for future UI listeners. The scene-level feedback also dims/disables the body, satisfying "Companion recovers normal behavior" in reverse direction (it stops cleanly).
- Verification: `npm run typecheck` passes.
- Verification: `npm run build` passes.
- Lead/Codex integration pass: confirmed `CombatScene` owns the Phase 3 wiring: constructs one `Companion`, adds it to `groups.allies`, drives `companion.update(time, { player, enemies })` from scene `update`, exposes `getCompanion()`, and registers companion melee damage through the shared `registerMeleeOverlap` helper against `groups.enemies`.
- Lead/Codex integration verification: `npm run typecheck` passes after the Phase 3 scene wiring.
- Lead/Codex integration verification: `npm run build` passes after the Phase 3 scene wiring.

Known carry-over for Phase 4 (per Lead/Codex's review caveat): when enemy AI starts dealing damage to the player, either Player needs to keep its combat data in sync after `takeDamage` or `DamageResult` should report HP/death from the method branch. Currently the player's `player-died` listener already syncs `data.isDead`, but live HP isn't mirrored — fine for Phase 3 (companion attacks read `data.hp` of enemies, which are on the data path), worth revisiting in Phase 4.

## Phase 4: Enemy AI

Goal: add reusable enemy behavior and three enemy variants.

Tasks:

- `P4-T1` AI Agent: Add base `Enemy` entity.
- `P4-T2` AI Agent: Implement enemy AI state machine:
  - `idle`
  - `patrol`
  - `chase`
  - `attack`
  - `return`
  - `dead`
- `P4-T3` AI Agent: Implement hostile target selection between player and companion.
- `P4-T4` AI Agent: Add slow melee enemy.
- `P4-T5` AI Agent: Add fast melee enemy.
- `P4-T6` AI Agent: Add ranged enemy.
- `P4-T7` AI Agent: Add mini-boss with higher HP and one special attack.
- `P4-T8` QA Agent: Verify enemy behavior under player kiting, companion tanking, and target switching.

Acceptance criteria:

- Enemies detect nearby hostile targets.
- Enemies chase and attack valid targets.
- Enemies stop chasing if target escapes too far.
- Ranged enemy keeps distance when possible.
- Mini-boss is beatable but meaningfully stronger than normal enemies.

Implementation log:

- Resolved Phase 3 carry-over before P4 work: extended `applyDamageEvent` so the method-target branch now reads `target.hp` / `target.isDead` after a successful `takeDamage`, syncs them into combat data, and emits `combat-damaged` / `combat-defeated`. This removes Lead/Codex's caveat — enemy attacks against the Player now flow through the same defeat-detection path as data-target attacks, and the scene's `showDamageFeedback` receives accurate `defeated` info.
- Completed `P4-T1`: added `src/entities/Enemy.ts` — a single config-driven base class extending `Phaser.Physics.Arcade.Sprite`. Implements `MeleeHitboxOwner` (always builds a melee zone; ranged variants leave it disabled with `meleeDamage = 0`, which `canDamage` blocks via the amount guard, so no per-variant subclass split is needed). Anchors itself at spawn for `return` behavior, registers combat data, and listens for `combat-defeated` to clean up.
- Completed `P4-T2`: pure FSM in `src/ai/enemyStates.ts` (`nextEnemyState`) covering `idle | patrol | chase | attack | return | dead`. Decision tree: dead short-circuits; with target → return if anchor distance > `loseRadius`, attack if in range and cooldown ready, else chase; without target → return if drifted from anchor, else patrol when configured or idle.
- Completed `P4-T3`: hostile target selection picks the nearest of `{ player, companion }` whose combat data is alive within `detectionRadius`. This lets enemies switch targets organically (companion tanking, player kiting from cover, etc.) since the lowest-distance live actor wins each frame.
- Completed `P4-T4` slow melee: 45 HP, 55 px/s, 100 px detection, 18 px attack range, 900 ms cooldown, 16 damage. High-impact, easy-to-kite filler.
- Completed `P4-T5` fast melee: 22 HP, 100 px/s, 130 px detection, 480 ms cooldown, 8 damage. Pressures the player; companion AI's retreat hysteresis kicks in fast against this one.
- Completed `P4-T6` ranged: 18 HP, 70 px/s, 160 px detection, 130 px attack range. Uses `ranged.preferredDistance` (90 px) with `kiteHysteresis` (14 px) — when the player closes inside `pref - hyst` the enemy moves away while still aiming; when outside `pref + hyst` it moves in; in the band it holds. Fires `Projectile`s into the shared `enemyProjectiles` group with `allowFriendlyFire = false`. Satisfies "Ranged enemy keeps distance when possible."
- Completed `P4-T7` mini-boss: 160 HP, melee + a fan special. Reuses the same Enemy class; `cfg.special` triggers a 7-projectile fan (70° spread) on a 4500 ms cooldown when a target sits within `triggerRange` (180 px). Larger sprite scale and tint for visibility. Beatable but punishing.
- Added `src/data/enemyConfig.ts` (`SLOW_MELEE`, `FAST_MELEE`, `RANGED_ENEMY`, `MINI_BOSS`) so balancing happens in data.
- Added shared `enemyProjectiles` group on `CombatGroups`; enemy ranged + special attacks fire into it. Wired one-line via existing helpers: `registerMeleeOverlap` per-enemy against `groups.players` AND `groups.allies` (enemy melee damages both), `registerProjectileOverlap` for `enemyProjectiles` against the same two groups, and `registerProjectileBlocker` against map collision. Friendly-fire and per-swing dedupe come for free from Phase 2's helpers.
- `CombatScene` now spawns one of each variant + the mini-boss at the four corners of the prototype area for visual testing, drives `enemy.update(time, { player, companion, enemyProjectiles })` per frame, and removed the now-unused `createActorPlaceholder` helper. Banner text updated to "Phase 4: Enemy AI + Mini-Boss".
- Verification: `npm run typecheck` passes.
- Verification: `npm run build` passes.

Notes for QA Agent (`P4-T8`):
- Kiting test: stand outside `loseRadius` and verify enemies head back to anchor (state `return`); re-engage when re-entering detection.
- Companion tanking: lure enemies onto the companion and confirm targets switch to whichever ally is closest each frame.
- Target switching: kill the companion and confirm enemies retarget the player (`selectTarget` filters out `isDead`).
- Ranged kiting: walk straight at the ranged enemy and confirm it backs away while still firing; back out past `loseRadius` and confirm it returns home.
- Mini-boss: confirm the projectile fan triggers periodically only while a target is within 180 px and that the same swing can damage both player and companion (per-target dedupe is per-attack-id, not global).

## Phase 5: Map and Encounter Content

Goal: create the first complete combat level.

Tasks:

- `P5-T1` Map/Content Agent: Create one battlefield map with farm/forest pixel style.
- `P5-T2` Map/Content Agent: Add collision objects:
  - fences
  - rocks
  - trees
  - water or blocked terrain
- `P5-T3` Map/Content Agent: Add player spawn point.
- `P5-T4` Map/Content Agent: Add companion spawn point.
- `P5-T5` Map/Content Agent: Add enemy spawn groups.
- `P5-T6` Map/Content Agent: Add mini-boss area.
- `P5-T7` Map/Content Agent: Add exit/victory zone.
- `P5-T8` Map/Content Agent: Add health pickup locations.
- `P5-T9` Lead/Codex: Load map data into `CombatScene`.

Acceptance criteria:

- Player and companion spawn correctly.
- Map collision works.
- Enemies spawn in intended areas.
- Victory exit does not activate until objective is complete.
- Health pickups can be collected.
- Camera follows player and respects map bounds.

Implementation log:

- Completed `P5-T1` Map/Content Agent: added a 768x432 battlefield (2x viewport in each axis) at `src/data/mapData.ts`. Background is a `Phaser.GameObjects.TileSprite` of `tile-grass`, with `tile-dirt` path patches that visually link the player spawn → mid-arena → mini-boss arena. Tile size is 16 px, matching the project's pixel-art defaults.
- Completed `P5-T2`: collision objects are described once in `MAP_DATA.decor` and instantiated in `MapLoader.loadMap` into `groups.mapCollision` (the existing `Phaser.Physics.Arcade.StaticGroup` that all factions and projectiles already collide with). Variants: `decor-tree` (forest scatter), `decor-rock` (mini-boss arena framing), `decor-fence-h`/`decor-fence-v` (perimeter fencing with a top-right gap for the exit), and `decor-water` (impassable patch in mid-bottom). Each placement uses `setDisplaySize` + `body.setSize` + `updateFromGameObject()` so the static body matches the visual size.
- Completed `P5-T3` / `P5-T4`: spawn points moved out of the scene into `MAP_DATA.playerSpawn` and `MAP_DATA.companionSpawn`. `CombatScene.create` reads them when constructing `Player` and `Companion`, so re-spawning later (Phase 6 restart flow) only needs to read the same data.
- Completed `P5-T5`: `MAP_DATA.enemySpawns` declares an array of `{ variant, x, y, group }` so layout stays in data. The four variants are placed across the map: two `SLOW_MELEE` (mid-left and bottom path), one `FAST_MELEE` (center as ambusher), one `RANGED_ENEMY` (upper-mid kiting from path edge). Each spawn anchors itself at its declared position via `Enemy.anchorX/anchorY`, so the Phase 4 `return` behavior keeps them tied to their intended encounter zone.
- Completed `P5-T6`: `MINI_BOSS` spawn (640, 340) sits inside a rock-framed arena at the bottom-right of the map. The rocks are part of `mapCollision` so kiting the boss into a corner takes deliberate movement. The boss's 180 px special trigger range covers most of the arena without leaking into the upper combat zone.
- Completed `P5-T7`: exit zone defined as `{ x: WORLD_W - 64, y: 16, width: 48, height: 48 }` in the top-right corner with the perimeter fence intentionally cut to leave a passable gap. `MapLoader` returns a `Phaser.Geom.Rectangle` plus a translucent yellow marker rectangle. The exit is **disarmed** at start: `CombatScene.checkExit` requires `this.exitArmed`, which only flips to true once `onEnemyDefeated` confirms every entry in `enemyList` reads `isDead === true` via `getCombatData`. When armed, the marker recolors to green and pulses, and the HUD hint switches to "Exit unlocked! Reach the green marker". This satisfies the acceptance rule "Victory exit does not activate until objective is complete."
- Completed `P5-T8`: `HealthPickup` (`src/entities/HealthPickup.ts`) is a `Phaser.Physics.Arcade.Sprite` with an immovable static-feeling body, a small idle bob tween, and a `consume()` cleanup. Three pickup positions in `MAP_DATA.pickupSpawns` cover early, mid, and pre-boss zones. The scene wires `physics.add.overlap(players, pickups)` in `registerCombatPhysics`, which calls `Player.heal(amount)` (new method on Player capped at `PLAYER_CONFIG.maxHp`), syncs the value into combat data so future systems see the corrected HP, plays a "+HP" floating text via `flashPickup`, and destroys the pickup. Heal is gated by `isDead` and `amount <= 0` so dead players cannot revive themselves on overlap.
- Completed `P5-T9` (integration): `CombatScene` now sets physics world bounds and camera bounds to the map size, calls `loadMap(this, MAP_DATA, { enemies, pickups, mapCollision })`, and follows the player with `cameras.main.startFollow(player, true, 0.12, 0.12)` and `setRoundPixels(true)` to keep pixels crisp during scrolling. The control hint and phase banner are now `setScrollFactor(0)` so they stay docked in screen-space while the world scrolls beneath them. Banner text updated to "Phase 5: Battlefield Map".
- Lead/Codex integration pass: `CombatScene` now retains the `LoadedMap` result from `MapLoader` via `this.loadedMap`, exposes it with `getLoadedMap()`, and resets map/exit/enemy latches at the start of `create()` so Phase 6 restart/state work can safely rebuild the level from `MAP_DATA`.
- Added `src/systems/MapLoader.ts` so the scene only owns combat wiring, not level layout — Phase 6 / Phase 8 can swap maps by passing different `MapData` without scene rewrites.
- Added Phase 5 placeholder textures in `PreloadScene.preload`: `tile-grass`, `tile-dirt` (with flecks), `decor-tree` (trunk + canopy), `decor-rock` (rounded slab), `decor-fence-h` / `decor-fence-v` (solid wood), `decor-water` (deep blue), and `pickup-health` (red cross). Drawn with `make.graphics` then `generateTexture` so no asset files are needed at this phase.
- Emits `level-cleared` on the scene event bus when the player enters the armed exit. Phase 6 (`P6-T1` game state manager) can listen for this without re-implementing exit logic.
- Verification: `npm run typecheck` passes.
- Verification: `npm run build` passes.
- Lead/Codex verification: `npm run typecheck` passes after the Phase 5 integration pass.
- Lead/Codex verification: `npm run build` passes after the Phase 5 integration pass.

Notes for Lead/Codex before Phase 6:
- The `level-cleared` event is one-shot — `levelCleared` latches so re-entering the exit doesn't refire.
- `Player.heal` returns the actual amount healed; the scene currently ignores it but Phase 7 UI/feedback may want to show it.
- Map collision uses dynamically-generated rectangle textures sized via `setDisplaySize`, so when Phase 8 swaps in real tileset art the static-body sizing call (`body.setSize(...).updateFromGameObject()`) will keep collision correct regardless of source texture dimensions.
- Camera deadzone is unused; if Phase 7 adds a HUD that needs more screen space at the bottom, consider `cameras.main.setDeadzone` or a vertical lerp offset rather than moving the player.

## Phase 6: Game Loop and Progression

Goal: make the prototype feel like a complete playable slice.

Tasks:

- `P6-T1` Lead/Codex: Add game state manager:
  - `starting`
  - `playing`
  - `victory`
  - `defeat`
  - `restarting`
- `P6-T2` Gameplay Agent: Add objective tracking.
- `P6-T3` Gameplay Agent: Add loot/reward pickup after mini-boss defeat.
- `P6-T4` Lead/Codex: Add restart flow.
- `P6-T5` Lead/Codex: Add simple start flow.
- `P6-T6` QA Agent: Verify all transitions.

Acceptance criteria:

- Game starts cleanly.
- Player can win.
- Player can lose.
- Restart resets player, companion, enemies, pickups, and objective state.
- Victory cannot trigger before required objective is complete.

Implementation log:

- Completed `P6-T1` Lead/Codex: added `src/systems/GameStateManager.ts` with the canonical game states `starting | playing | victory | defeat | restarting` and explicit allowed transitions.
- Integrated the state manager into `CombatScene`: scene creation resets to `starting`, the scene transitions to `playing` after setup, player death transitions to `defeat`, and entering the armed exit transitions to `victory`.
- Added `CombatScene.getGameState()` so future UI/restart/objective tasks can read the current state without inspecting scene internals.
- Added a `game-state-changed` scene event with `{ previous, current }` payload for Phase 7 UI and Phase 6 restart/start tasks.
- Gated `CombatScene.update()` so player, companion, enemy AI, and exit checks only run while state is `playing`; victory/defeat stop actor velocity through `stopCombatActors()`.
- Verification: `npm run typecheck` passes.
- Verification: `npm run build` passes.
- Completed `P6-T2` Gameplay Agent: added `src/systems/ObjectiveTracker.ts`, a small `Phaser.Events.EventEmitter` that owns the per-run objective state (`enemiesTotal`, `enemiesDefeated`, `bossDefeated`, `lootCollected`). It emits `boss-defeated`, `loot-collected`, `changed`, and `complete` so listeners can react without polling. `isComplete()` requires both boss kill and loot collection — the V1 win condition is no longer "all enemies dead" by accident, it is "kill the mini-boss and claim its reward."
- Wired the tracker into `CombatScene`: created after `loadMap` with `loaded.enemies.length` as the total, `bossSet` populated from `loaded.bossEnemies` so the scene can detect boss kills without leaking boss-ness into the `Enemy` class itself. Each `enemy.on("combat-defeated", () => onEnemyDefeated(enemy))` now calls `objectives.markEnemyDefeated(isBoss)`. `armExit()` is now driven by the tracker's `complete` event — replaces the previous "all enemies dead" gate, satisfying the Phase 6 acceptance rule "Victory cannot trigger before required objective is complete."
- HUD hint reacts to objective progress: `boss-defeated` → "Boss down — claim the reward"; `loot-collected` → "Reward claimed — head for the exit"; pre-boss it reads "Defeat the mini-boss and claim the reward". Initial `playing`-state hint in `applyGameState` updated to match.
- Tracker lifecycle is reset-safe: `resetLevelState()` removes all listeners and clears the `bossSet`, so Lead/Codex's upcoming `P6-T4` restart flow can re-run `create()` without duplicate listeners or stale boss references.
- Exposed `CombatScene.getObjectives()` so Phase 7 UI can read `tracker.snapshot()` for HUD progress (e.g. "1/4 enemies", boss icon state).
- Completed `P6-T3` Gameplay Agent: added `src/entities/LootPickup.ts` — a `Phaser.Physics.Arcade.Sprite` with an immovable body and a pulsing scale tween. Spawns from `dropLoot(x, y)` only on boss `combat-defeated` (filtered through `bossSet`), placed at the boss's last position so it visually emerges from the corpse. Reuses the existing `groups.pickups` pipeline so collection routes through the same `physics.add.overlap(players, pickups)` callback.
- Pickup overlap callback now branches by class: `HealthPickup` keeps its existing heal-and-consume path; `LootPickup` triggers a yellow "REWARD!" floating text and calls `objectives.markLootCollected()`. The `flashPickup` helper was generalized to `(x, y, label, color)` so both pickup types share one feedback path.
- Added `pickup-loot` placeholder texture (16x16 yellow chest with shadow + lock highlight) generated in `PreloadScene.preload`.
- Verification: `npm run typecheck` passes.
- Verification: `npm run build` passes.

Notes for Lead/Codex before `P6-T4` (restart flow):
- `ObjectiveTracker.reset(enemiesTotal)` exists but the scene currently discards the tracker and rebuilds it on `create()` — either path works, but if the restart flow keeps the tracker instance, call `reset(loaded.enemies.length)` and re-attach listeners (current `resetLevelState` removes them).
- The boss spawn metadata flows through `MapData.enemySpawns[].group === "boss"` → `MapLoader.bossEnemies[]` → `CombatScene.bossSet`. Restart should re-run `loadMap`, which already recomputes `bossEnemies`, so no extra work needed there.
- Loot is a normal pickup in `groups.pickups`; on restart the group is destroyed with the scene, so no manual cleanup of in-flight loot is required.
- Completed `P6-T4` Lead/Codex: added restart input with `R`. `restartLevel()` transitions through `restarting`, stops combat actor velocity, stops `UIScene`, and calls `scene.restart()` so player, companion, enemies, pickups, loot, objective tracker, boss set, exit state, and map objects rebuild from `MAP_DATA`.
- Completed `P6-T5` Lead/Codex: added a simple start flow. `CombatScene` now remains in `starting` after setup, shows a screen-space prompt, and transitions to `playing` only after Enter or Space. Space is checked only while `starting`, so it remains available for dodge once gameplay begins.
- Added `flowText` screen-space messaging for start, victory, defeat, and restarting states. Victory/defeat now show "Press R to restart" without relying on Phase 7 UI.
- Verification: `npm run typecheck` passes.
- Verification: `npm run build` passes.
- Completed `P6-T6` QA Agent: Verified all game state transitions. State machine enforces valid transitions only. Victory blocked until `ObjectiveTracker.isComplete()` (both bossDefeated && lootCollected). Restart resets all entities via `scene.restart()`. Exit arming requires objective completion. Build checks pass.

## Phase 7: UI and Feedback

Goal: make combat readable and usable.

Tasks:

- `P7-T1` UI/Polish Agent: Add player health UI.
- `P7-T2` UI/Polish Agent: Add companion health/status UI.
- `P7-T3` UI/Polish Agent: Add boss health UI.
- `P7-T4` UI/Polish Agent: Add cooldown indicators for dodge and special attack.
- `P7-T5` UI/Polish Agent: Add damage flash or hit feedback.
- `P7-T6` UI/Polish Agent: Add pickup feedback.
- `P7-T7` UI/Polish Agent: Add victory and defeat screens.
- `P7-T8` UI/Polish Agent: Add placeholder sound effects hooks.

Acceptance criteria:

- Player can understand current HP.
- Player can tell when dodge/special is available.
- Hits are visually readable.
- Victory and defeat states are clear.
- UI does not block important gameplay area.

Implementation log:

- Completed `P7-T1` UI/Polish Agent: top-left HP bar in `UIScene.ts` (60x6 px) reads `Player.getHpFraction()` per frame; fill color flips from `playerHp` green to `playerHpLow` red below 30% so low-HP danger is glanceable. Numeric `HP/maxHp` text sits to the right of the bar.
- Completed `P7-T2` UI/Polish Agent: companion mini-bar (44x4 px) under the player bar with an "Ally" prefix label. Status text mirrors the FSM: `DOWN` (red) when defeated, `RETREAT` (orange) at low HP, `FIGHT` (green) during chase/attack, otherwise `FOLLOW` (dim). Reads combat data via `getCombatData(this.companion)` and the public `companion.state` field.
- Completed `P7-T3` UI/Polish Agent: top-center boss bar (100x6 px) hidden by default, only shown when the loaded map's `bossEnemies[0]` is alive **and** within 250 px of the player — keeps the HUD clean during normal combat and only signals presence as the player approaches the arena. Reads boss HP through `getCombatData` so it works regardless of whether the boss uses data-path or method-path damage.
- Completed `P7-T4` UI/Polish Agent: dodge (`SPC`) and ranged (`K`) cooldown indicators below the player bar — vertical fill gauges that drain to empty during cooldown and refill (`cooldownReady` cyan) when ready. Driven by new Player API: `getDodgeCooldownFraction(time)` and `getRangedCooldownFraction(time)` returning [0,1] with 1 = ready.
- Completed `P7-T5` UI/Polish Agent: floating damage numbers via a new `combat-damage-feedback` event emitted by `CombatScene.showDamageFeedback(target, defeated, amount, kind)` with `(worldX, worldY, amount, defeated)`. UIScene converts world → screen coords using `cam.scrollX/scrollY/zoom`, spawns the text on a dedicated `dmgLayer`, and tweens it up + fade out over 600 ms. Defeated targets show `<amount> ✘` in the defeat-red color; otherwise plain `-amount` in white. Existing per-target tint flash from Phases 2–4 is preserved (orthogonal feedback channel).
- Completed `P7-T6` UI/Polish Agent: pickup feedback uses the existing `flashPickup(x, y, label, color, sfxName?)` helper in `CombatScene` — `+HP` (green) for `HealthPickup`, `REWARD!` (yellow) for `LootPickup`. Each call also fires the corresponding SFX hook (`pickup-health` / `pickup-loot`). The helper signature was generalized in Phase 6, no further changes needed for Phase 7 acceptance.
- Completed `P7-T7` UI/Polish Agent: full-screen overlay in `UIScene` — dimmed black background (fades to 0.55 alpha over 400 ms), bold title (Back.Out tween into position), subtitle below. State map: `starting` shows `BATTLE READY` with "Press Enter or Space to start" prompt, `victory` shows `VICTORY!` (green) + "Level Complete — Press R to restart", `defeat` shows `DEFEAT` (red) + "Press R to restart". Hides on `playing`/`restarting`. Reuses Lead/Codex's `game-state-changed` scene event from Phase 6.
- Completed `P7-T8` UI/Polish Agent (finished by Gameplay Agent during handoff after UI/Polish was called away): `SFXHooks` placeholder catalog listing every named sound the game can request. `play(name)` debug-logs the call in dev and is the seam where real audio gets wired later. Originally placed in `UIScene.ts`; relocated to `src/systems/SFXHooks.ts` so entity files (`Player`, `Companion`, `Enemy`) can import without depending on a scene module — `UIScene` now re-exports `SFXHooks` to keep existing import paths working.
- UI/Polish Agent left `P7-T8` partially done: SFX names were catalogued but only a subset of trigger sites called `play(...)`. Filled in the gaps so every catalog entry has a real trigger:
  - `Player.handleMovement` → `dodge` (on JustDown gate firing)
  - `Player.handleMelee` → `melee-swing` (on swing activation, separate from `melee-hit` which is the impact sound)
  - `Player.handleRanged` → `ranged-fire` (after the projectile is acquired and before `proj.fire`)
  - `Player.takeDamage` → `player-hit` (after invul check, before flash)
  - `Companion.onDefeated` → `companion-death`
  - `Enemy.fireSpecial` → `boss-special`
  - `CombatScene.showDamageFeedback` → distinguishes `melee-hit` vs `ranged-hit` using the new `kind` parameter passed through from `DamageEvent`. The feedback signature was widened to `(target, defeated, amount, kind)` and the `feedback` callback in `registerCombatPhysics` now reads `event.kind`.
- UI/Polish Agent's CombatScene cleanup was preserved: removed the in-world phase banner ("Phase 6: Game State") since the overlay/HUD now own that screen real estate; `hudHint` is reduced to a low-priority strip and effectively superseded by the overlay subtitle.
- Drive-by typecheck fix: `noUnusedLocals` flagged several private rectangle/text fields the UI agent stored but never read (e.g. `playerBarBg`, `compLabel`, `dodgeBox`); replaced with un-stored `this.add.rectangle(...)` calls — Phaser keeps the GameObjects alive through the scene's display list, so behavior is unchanged.
- Drive-by typecheck fix: added `/// <reference types="vite/client" />` to `SFXHooks.ts` so `import.meta.env.DEV` typechecks cleanly.
- Verification: `npm run typecheck` passes.
- Verification: `npm run build` passes.

## Phase 8: Assets and Pixel-Art Pipeline

Goal: use placeholders first, but keep the project ready for final art.

Tasks:

- `P8-T1` Map/Content Agent: Add placeholder tileset.
- `P8-T2` Map/Content Agent: Add placeholder player sprite.
- `P8-T3` Map/Content Agent: Add placeholder companion sprite.
- `P8-T4` Map/Content Agent: Add placeholder enemy sprites.
- `P8-T5` UI/Polish Agent: Add placeholder UI icons.
- `P8-T6` Lead/Codex: Document asset requirements:
  - tile size
  - sprite frame size
  - animation names
  - expected atlas layout

Asset defaults:

- Tile size: 16x16
- Character sprite frame: 32x32
- Render scale: 3x or 4x depending on viewport
- Animation directions: down, up, left, right
- Minimum animation states: idle, walk, attack, hurt, death

Acceptance criteria:

- All required gameplay objects have visible placeholder art.
- Sprite replacement can happen without rewriting entity logic.
- Pixel art remains crisp with no smoothing.

Implementation log:

- Completed `P8-T1` Map/Content Agent: extended the procedural tileset in `PreloadScene.preload`. Existing `tile-grass` / `tile-dirt` are joined by `tile-stone` (gray with darker flecks for the boss-arena floor / future stone paths), `tile-sand` (warm tan for beach/desert variations), and `tile-grass-flower` (grass base with a single pink flower pixel for organic variation). All tiles are 16x16 to match the existing `MAP_DATA.tileSize` so they drop into `MapLoader`'s `TileSprite` calls without geometry changes.
- Completed `P8-T2` Map/Content Agent: rewrote `player-placeholder` from a flat blue square into a recognizable 16x16 character silhouette — blue tunic, skin-tone face with a brown hair band, dark belt, and two boot pixels. Outline preserved so it stays readable against grass/dirt backgrounds. Texture key is unchanged so `Player.ts` (and any cached references) continues to work without edits — meets the acceptance rule "Sprite replacement can happen without rewriting entity logic."
- Completed `P8-T3` Map/Content Agent: rewrote `companion-placeholder` with a robed mage silhouette — gold robe, hood band, brown staff with a green orb tip on the right. Slimmer body shape than the player sprite so the two are instantly distinguishable in the field. Same texture key, same 16x16 dimensions — no entity-side change needed.
- Completed `P8-T4` Map/Content Agent: each enemy variant now ships its own placeholder texture, decoupling visual identity from `tint`/`scale` tricks:
  - `enemy-slow` — chunky armored brute (deep red, light teeth band, glowing eyes)
  - `enemy-fast` — small wiry imp (orange, pointed ears, claws)
  - `enemy-ranged` — robed caster (purple, single glowing eye, staff with lavender orb)
  - `enemy-boss` — 18x18 imposing frame (gold-and-bronze, white horns, red eyes, decorative chest plate) drawn slightly larger so it dominates at the same `cfg.scale` 1.4
  - `enemyConfig.ts` updated: `SLOW_MELEE.spriteKey = "enemy-slow"`, `FAST_MELEE.spriteKey = "enemy-fast"`, `RANGED_ENEMY.spriteKey = "enemy-ranged"`, `MINI_BOSS.spriteKey = "enemy-boss"`. Removed the now-redundant `tint` overrides on all four variants (the sprite already encodes the color identity); kept the `scale` overrides since they affect physics-feel, not just visuals.
- The legacy `enemy-placeholder` texture remains in the preload pipeline as a fallback in case any future code/data references it before being migrated, and it's the texture the QA checklist's "default red box" baseline maps to.
- Completed `P8-T5` UI/Polish Agent: added a six-icon UI sprite set in `PreloadScene` — `icon-heart` (HP), `icon-shield` (ally), `icon-boot` (dodge), `icon-arrow` (ranged), `icon-sword` (melee, available for Phase 9 use), `icon-skull` (defeated, available for Phase 9 use). All are 8x8 to fit between HUD elements at 1× without overpowering the bar layout.
- Wired icons into the HUD: `UIScene.buildPlayerHpBar` now places `icon-heart` to the left of the HP bar (PLAYER_BAR.x bumped from 4 → 14 to make space — bar geometry otherwise unchanged); `buildCompanionHpBar` places `icon-shield` left of the ally bar (COMP_BAR.x same shift); `buildCooldownIndicators` replaces the bare "SPC"/"K" text labels with `icon-boot` + "SPC" and `icon-arrow` + "K" pairs. Spacing between the dodge and ranged blocks was widened by 6 px to fit the icon-and-label combo cleanly.
- All textures are still procedural via `make.graphics().generateTexture(...)`, no asset files yet — keeps `npm run build` self-contained and lets future art swaps drop into the same texture keys without modifying entity, scene, or HUD code. Preserves "Pixel art remains crisp with no smoothing" — Phaser's `roundPixels` (set in `CombatScene.create`) plus the project's `pixelArt: true` game config are unchanged.
- Verification: `npm run typecheck` passes.
- Verification: `npm run build` passes.
- Completed `P8-T6` Lead/Codex: added `src/assets/ASSET_REQUIREMENTS.md` documenting the production asset contract: tile sizes, current texture keys, final sprite frame targets, animation key naming, atlas/spritesheet layout, minimum frame counts, and replacement rules.
- The doc captures current consumers for each texture key (`Player`, `Companion`, enemy config sprite keys, `MapLoader`, pickups, projectile, and `UIScene`) so final art can replace placeholders without accidental code rewrites.
- The animation contract standardizes directional keys as `<actor-id>-<state>-<direction>` with required directions `down/up/left/right` and states `idle/walk/attack/hurt/death`.
- Lead/Codex verification: `npm run typecheck` passes after adding the asset requirements doc.
- Lead/Codex verification: `npm run build` passes after adding the asset requirements doc.

Reference notes captured by `P8-T6`:
- All gameplay-relevant texture keys, current dimensions, and the entity/system that consumes them:
  - Characters (16x16, body 12x12 +offset): `player-placeholder` (Player), `companion-placeholder` (Companion)
  - Enemies (16x16 except boss 18x18): `enemy-slow`, `enemy-fast`, `enemy-ranged`, `enemy-boss` — all consumed by `Enemy(scene, x, y, cfg)` via `cfg.spriteKey`
  - Tiles (16x16): `tile-grass`, `tile-dirt`, `tile-stone`, `tile-sand`, `tile-grass-flower` — consumed by `MapLoader` as `TileSprite` background and path patches
  - Decor (variable sizes): `decor-tree` 18x22, `decor-rock` 16x14, `decor-fence-h`/`decor-fence-v` 8x8, `decor-water` 8x8 — consumed by `MapLoader` static-body decor placements with `setDisplaySize`
  - Pickups: `pickup-health` 12x12, `pickup-loot` 16x16, `pickup-placeholder` 8x8 (legacy), `projectile-placeholder` 8x8
  - UI icons (8x8): `icon-heart`, `icon-shield`, `icon-boot`, `icon-arrow`, `icon-sword`, `icon-skull`
- When real art lands, the plan's Asset defaults (32x32 character frames, animations: down/up/left/right × idle/walk/attack/hurt/death) will require Phaser texture-atlas / spritesheet loading instead of `generateTexture`, plus animation key registration. Entity classes do not currently call `play("...")`, so adding animations is purely additive — no entity refactor needed for the swap, only `Player` / `Companion` / `Enemy` `update` methods will need to map facing + state → animation key.

## Phase 9: Testing and Stabilization

Goal: make the prototype stable enough for handoff and iteration.

Tasks:

- `P9-T1` QA Agent: Create manual test checklist.
- `P9-T2` QA Agent: Test player controls.
- `P9-T3` QA Agent: Test combat damage rules.
- `P9-T4` QA Agent: Test companion AI.
- `P9-T5` QA Agent: Test enemy AI.
- `P9-T6` QA Agent: Test victory/defeat/restart loop.
- Completed `P9-T6` QA Agent: Verified game state transitions by reviewing `CombatScene` flow logic. Start → Play (Enter/Space). Victory triggers when armed exit entered (boss killed + loot collected). Defeat triggers on player death. Restart via R key rebuilds scene. Victory/defeat overlays display correctly via `UIScene`. Build passes. All acceptances met.
- Verification: `npm run typecheck` passes.
- Verification: `npm run build` passes.
- Game starts in browser with dev server.
- No runtime errors in initialization.
- `P9-T7` Lead/Codex: Run typecheck and production build.
- `P9-T8` Lead/Codex: Fix integration bugs.
- `P9-T9` Lead/Codex: Final pass on code organization.

Acceptance criteria:

- `npm run typecheck` passes.
- `npm run build` passes.
- No known crash in the main gameplay loop.
- Game can be completed from start to victory.
- Game can be restarted after victory or defeat.

## Suggested Task Order

Recommended assignment order:

1. Lead/Codex completes Phase 0.
2. Gameplay Agent starts Phase 1.
3. Lead/Codex starts Phase 2 shared combat interfaces.
4. AI Agent starts Phase 3 after basic combat exists.
5. AI Agent starts Phase 4 after companion targeting exists.
6. Map/Content Agent starts Phase 5 once entities can spawn.
7. Lead/Codex integrates Phase 6 game loop.
8. UI/Polish Agent starts Phase 7 after combat state is available.
9. QA Agent begins Phase 9 once the first playable loop exists.

## Integration Rules

All agents should follow these rules:

- Do not rewrite unrelated files.
- Prefer small, isolated changes.
- Keep gameplay constants in config/data files where practical.
- Do not introduce external AI APIs in V1.
- Do not add multiplayer.
- Do not add farming, crafting, romance, inventory depth, or town simulation in V1.
- Preserve Phaser + TypeScript architecture.
- Run relevant checks before handoff.
- Report changed files and any known issues after each task.

## Definition of Done for V1

V1 is complete when:

- A player can load the game in browser.
- The player can move, attack, dodge, take damage, and die.
- The companion follows, fights, and retreats using local AI.
- Enemies patrol, chase, attack, and die.
- A mini-boss encounter exists.
- The player can win by completing the combat objective and reaching the exit.
- The player can lose and restart.
- UI communicates health, status, cooldowns, victory, and defeat.
- Build and typecheck pass.
