import Phaser from "phaser";
import { GAME_HEIGHT, GAME_WIDTH } from "../data/gameConfig";
import { Player } from "../entities/Player";

export class CombatScene extends Phaser.Scene {
  private player?: Player;

  constructor() {
    super("CombatScene");
  }

  create(): void {
    this.cameras.main.setBackgroundColor("#20392d");
    this.physics.world.setBounds(0, 0, GAME_WIDTH, GAME_HEIGHT);

    this.add
      .text(GAME_WIDTH / 2, 12, "Phase 1: Player Controller", {
        color: "#f3ead1",
        fontFamily: "monospace",
        fontSize: "10px"
      })
      .setOrigin(0.5);

    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 14, "WASD/Arrows move · J/LMB melee · Space dodge · K/RMB ranged", {
        color: "#b8d6c0",
        fontFamily: "monospace",
        fontSize: "8px"
      })
      .setOrigin(0.5);

    this.player = new Player(this, GAME_WIDTH / 2, GAME_HEIGHT / 2);

    this.physics.add.sprite(GAME_WIDTH / 2 - 32, GAME_HEIGHT / 2 + 16, "companion-placeholder");
    this.physics.add.sprite(GAME_WIDTH / 2 + 40, GAME_HEIGHT / 2 - 8, "enemy-placeholder");

    this.scene.launch("UIScene");
  }

  update(time: number): void {
    this.player?.update(time);
  }

  getPlayer(): Player | undefined {
    return this.player;
  }
}
