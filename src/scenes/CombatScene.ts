import Phaser from "phaser";
import { GAME_HEIGHT, GAME_WIDTH } from "../data/gameConfig";
import { MAP_DATA } from "../data/mapData";
import { PLAYER_CONFIG } from "../data/playerConfig";
import { Companion } from "../entities/Companion";
import { Enemy } from "../entities/Enemy";
import { HealthPickup } from "../entities/HealthPickup";
import { Player } from "../entities/Player";
import { Projectile } from "../entities/Projectile";
import { GameStateManager, type GameState, type GameStateChange } from "../systems/GameStateManager";
import { loadMap, type LoadedMap } from "../systems/MapLoader";
import {
  getCombatData,
  registerMeleeOverlap,
  registerProjectileBlocker,
  registerProjectileOverlap,
  setCombatData
} from "../systems/DamageSystem";

export interface CombatGroups {
  players: Phaser.Physics.Arcade.Group;
  allies: Phaser.Physics.Arcade.Group;
  enemies: Phaser.Physics.Arcade.Group;
  projectiles: Phaser.Physics.Arcade.Group;
  enemyProjectiles: Phaser.Physics.Arcade.Group;
  pickups: Phaser.Physics.Arcade.Group;
  mapCollision: Phaser.Physics.Arcade.StaticGroup;
}

export class CombatScene extends Phaser.Scene {
  private player?: Player;
  private companion?: Companion;
  private combatGroups?: CombatGroups;
  private loadedMap?: LoadedMap;
  private enemyList: Enemy[] = [];
  private exitRect?: Phaser.Geom.Rectangle;
  private exitMarker?: Phaser.GameObjects.Rectangle;
  private exitArmed = false;
  private levelCleared = false;
  private hudHint?: Phaser.GameObjects.Text;
  private readonly gameState = new GameStateManager();

  constructor() {
    super("CombatScene");
  }

  create(): void {
    this.resetLevelState();

    this.cameras.main.setBackgroundColor("#1a2a1f");
    this.physics.world.setBounds(0, 0, MAP_DATA.worldWidth, MAP_DATA.worldHeight);
    this.cameras.main.setBounds(0, 0, MAP_DATA.worldWidth, MAP_DATA.worldHeight);

    this.player = new Player(this, MAP_DATA.playerSpawn.x, MAP_DATA.playerSpawn.y);
    this.player.on("player-died", () => {
      const data = getCombatData(this.player as Player);
      if (data) data.isDead = true;
      this.setGameState("defeat");
    });

    const players = this.physics.add.group();
    const allies = this.physics.add.group();
    const enemies = this.physics.add.group();
    const pickups = this.physics.add.group();
    const mapCollision = this.physics.add.staticGroup();

    players.add(this.player);
    setCombatData(this.player, {
      faction: "player",
      hp: this.player.hp,
      maxHp: PLAYER_CONFIG.maxHp,
      isDead: false
    });

    this.companion = new Companion(this, MAP_DATA.companionSpawn.x, MAP_DATA.companionSpawn.y);
    allies.add(this.companion);

    const enemyProjectiles = this.physics.add.group({
      classType: Projectile,
      runChildUpdate: false,
      maxSize: 32
    });

    const loaded = loadMap(this, MAP_DATA, { enemies, pickups, mapCollision });
    this.loadedMap = loaded;
    this.enemyList = loaded.enemies;
    this.exitRect = loaded.exitRect;
    this.exitMarker = loaded.exitMarker;

    for (const enemy of this.enemyList) {
      enemy.on("combat-defeated", () => this.onEnemyDefeated());
    }

    this.combatGroups = {
      players,
      allies,
      enemies,
      projectiles: this.player.projectiles,
      enemyProjectiles,
      pickups,
      mapCollision
    };

    this.registerCombatPhysics();

    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.cameras.main.setRoundPixels(true);

    this.hudHint = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 14, "Defeat all enemies, then reach the marked exit", {
        color: "#f3ead1",
        fontFamily: "monospace",
        fontSize: "8px"
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(100);

    this.add
      .text(GAME_WIDTH / 2, 12, "Phase 6: Game State", {
        color: "#f3ead1",
        fontFamily: "monospace",
        fontSize: "10px"
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(100);

    this.scene.launch("UIScene");
    this.setGameState("playing");
  }

  update(time: number): void {
    if (!this.gameState.is("playing")) return;

    this.player?.update(time);
    if (this.player && this.companion && this.combatGroups) {
      this.companion.update(time, { player: this.player, enemies: this.combatGroups.enemies });
    }
    if (this.player && this.combatGroups) {
      const ctx = {
        player: this.player,
        companion: this.companion,
        enemyProjectiles: this.combatGroups.enemyProjectiles
      };
      for (const enemy of this.enemyList) enemy.update(time, ctx);
    }

    this.checkExit();
  }

  getPlayer(): Player | undefined {
    return this.player;
  }

  getCompanion(): Companion | undefined {
    return this.companion;
  }

  getCombatGroups(): CombatGroups | undefined {
    return this.combatGroups;
  }

  getLoadedMap(): LoadedMap | undefined {
    return this.loadedMap;
  }

  getGameState(): GameState {
    return this.gameState.current;
  }

  private resetLevelState(): void {
    this.gameState.reset();
    this.enemyList = [];
    this.exitRect = undefined;
    this.exitMarker = undefined;
    this.exitArmed = false;
    this.levelCleared = false;
    this.loadedMap = undefined;
  }

  private registerCombatPhysics(): void {
    const groups = this.combatGroups;
    const player = this.player;
    if (!groups || !player) return;

    this.physics.add.collider(groups.players, groups.mapCollision);
    this.physics.add.collider(groups.allies, groups.mapCollision);
    this.physics.add.collider(groups.enemies, groups.mapCollision);
    this.physics.add.collider(groups.players, groups.allies);
    this.physics.add.collider(groups.players, groups.enemies);
    this.physics.add.collider(groups.allies, groups.enemies);

    const feedback = (target: Phaser.GameObjects.GameObject, result: { defeated: boolean }) =>
      this.showDamageFeedback(target, result.defeated);

    registerMeleeOverlap(this, player, groups.enemies, feedback);
    registerProjectileOverlap(this, player.projectiles, groups.enemies, feedback);
    registerProjectileBlocker(this, player.projectiles, groups.mapCollision);

    if (this.companion) {
      registerMeleeOverlap(this, this.companion, groups.enemies, feedback);
    }

    for (const enemy of this.enemyList) {
      registerMeleeOverlap(this, enemy, groups.players, feedback);
      registerMeleeOverlap(this, enemy, groups.allies, feedback);
    }
    registerProjectileOverlap(this, groups.enemyProjectiles, groups.players, feedback);
    registerProjectileOverlap(this, groups.enemyProjectiles, groups.allies, feedback);
    registerProjectileBlocker(this, groups.enemyProjectiles, groups.mapCollision);

    this.physics.add.overlap(groups.players, groups.pickups, (_p, pickupObject) => {
      if (!(pickupObject instanceof HealthPickup) || !this.player) return;
      const healed = this.player.heal(pickupObject.healAmount);
      if (healed <= 0) return;
      const data = getCombatData(this.player);
      if (data) data.hp = this.player.hp;
      this.flashPickup(pickupObject);
      pickupObject.consume();
    });
  }

  private showDamageFeedback(target: Phaser.GameObjects.GameObject, defeated: boolean): void {
    if (!(target instanceof Phaser.Physics.Arcade.Sprite)) return;

    if (defeated) {
      target.setVelocity(0, 0);
      target.setTint(0x3a3a3a);
      target.setAlpha(0.45);
      target.disableBody(true, false);
      return;
    }

    target.setTintFill(0xffffff);
    this.time.delayedCall(80, () => {
      if (target.active) target.clearTint();
    });
  }

  private flashPickup(pickup: HealthPickup): void {
    const flash = this.add
      .text(pickup.x, pickup.y - 8, "+HP", {
        color: "#7fffb2",
        fontFamily: "monospace",
        fontSize: "8px"
      })
      .setOrigin(0.5);
    this.tweens.add({
      targets: flash,
      y: flash.y - 10,
      alpha: 0,
      duration: 500,
      onComplete: () => flash.destroy()
    });
  }

  private onEnemyDefeated(): void {
    if (this.exitArmed) return;
    const remaining = this.enemyList.filter((e) => {
      const d = getCombatData(e);
      return d && !d.isDead;
    });
    if (remaining.length === 0) this.armExit();
  }

  private armExit(): void {
    this.exitArmed = true;
    if (this.exitMarker) {
      this.exitMarker.setFillStyle(0x7fffb2, 0.45);
      this.exitMarker.setStrokeStyle(1, 0x7fffb2, 1);
      this.tweens.add({
        targets: this.exitMarker,
        alpha: { from: 0.6, to: 1 },
        duration: 500,
        yoyo: true,
        repeat: -1
      });
    }
    this.hudHint?.setText("Exit unlocked! Reach the green marker");
  }

  private checkExit(): void {
    if (!this.exitArmed || this.levelCleared || !this.player || !this.exitRect) return;
    if (Phaser.Geom.Rectangle.Contains(this.exitRect, this.player.x, this.player.y)) {
      this.levelCleared = true;
      this.hudHint?.setText("Level cleared!");
      this.setGameState("victory");
      this.events.emit("level-cleared");
    }
  }

  private setGameState(next: GameState): void {
    const change = this.gameState.transition(next);
    if (!change) return;

    this.applyGameState(change);
    this.events.emit("game-state-changed", change);
  }

  private applyGameState(change: GameStateChange): void {
    switch (change.current) {
      case "starting":
        this.hudHint?.setText("Preparing battlefield...");
        break;
      case "playing":
        this.hudHint?.setText("Defeat all enemies, then reach the marked exit");
        break;
      case "victory":
        this.hudHint?.setText("Level cleared!");
        this.stopCombatActors();
        break;
      case "defeat":
        this.hudHint?.setText("Defeated");
        this.stopCombatActors();
        break;
      case "restarting":
        this.hudHint?.setText("Restarting...");
        break;
    }
  }

  private stopCombatActors(): void {
    this.player?.setVelocity(0, 0);
    this.companion?.setVelocity(0, 0);
    for (const enemy of this.enemyList) enemy.setVelocity(0, 0);
  }
}
