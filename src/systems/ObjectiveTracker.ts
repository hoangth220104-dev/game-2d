import Phaser from "phaser";

export type ObjectiveId = "defeat-boss" | "collect-loot" | "defeat-all-enemies";

export interface ObjectiveSnapshot {
  enemiesTotal: number;
  enemiesDefeated: number;
  bossDefeated: boolean;
  lootCollected: boolean;
  complete: boolean;
}

export class ObjectiveTracker extends Phaser.Events.EventEmitter {
  private enemiesTotal: number;
  private enemiesDefeated = 0;
  private bossDefeated = false;
  private lootCollected = false;

  constructor(enemiesTotal: number) {
    super();
    this.enemiesTotal = enemiesTotal;
  }

  markEnemyDefeated(isBoss: boolean): void {
    this.enemiesDefeated = Math.min(this.enemiesTotal, this.enemiesDefeated + 1);
    if (isBoss && !this.bossDefeated) {
      this.bossDefeated = true;
      this.emit("boss-defeated");
    }
    this.emit("changed", this.snapshot());
    if (this.isComplete()) this.emit("complete", this.snapshot());
  }

  markLootCollected(): void {
    if (this.lootCollected) return;
    this.lootCollected = true;
    this.emit("loot-collected");
    this.emit("changed", this.snapshot());
    if (this.isComplete()) this.emit("complete", this.snapshot());
  }

  isComplete(): boolean {
    return this.bossDefeated && this.lootCollected;
  }

  snapshot(): ObjectiveSnapshot {
    return {
      enemiesTotal: this.enemiesTotal,
      enemiesDefeated: this.enemiesDefeated,
      bossDefeated: this.bossDefeated,
      lootCollected: this.lootCollected,
      complete: this.isComplete()
    };
  }

  reset(enemiesTotal: number): void {
    this.enemiesTotal = enemiesTotal;
    this.enemiesDefeated = 0;
    this.bossDefeated = false;
    this.lootCollected = false;
    this.emit("changed", this.snapshot());
  }
}
