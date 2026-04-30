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

## Phase 9: Testing and Stabilization

Goal: make the prototype stable enough for handoff and iteration.

Tasks:

- `P9-T1` QA Agent: Create manual test checklist.
- `P9-T2` QA Agent: Test player controls.
- `P9-T3` QA Agent: Test combat damage rules.
- `P9-T4` QA Agent: Test companion AI.
- `P9-T5` QA Agent: Test enemy AI.
- `P9-T6` QA Agent: Test victory/defeat/restart loop.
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
