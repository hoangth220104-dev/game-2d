import Phaser from "phaser";

export class UIScene extends Phaser.Scene {
  constructor() {
    super("UIScene");
  }

  create(): void {
    this.add
      .text(8, 8, "HP 100", {
        color: "#ffffff",
        fontFamily: "monospace",
        fontSize: "10px"
      })
      .setScrollFactor(0);
  }
}
