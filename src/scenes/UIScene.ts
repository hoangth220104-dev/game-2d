import Phaser from "phaser";
import { GAME_HEIGHT, GAME_WIDTH } from "../data/gameConfig";
import { PLAYER_CONFIG } from "../data/playerConfig";
import { getCombatData } from "../systems/DamageSystem";
import { SFXHooks } from "../systems/SFXHooks";
import type { Player } from "../entities/Player";
import type { Companion } from "../entities/Companion";
import type { CombatScene } from "./CombatScene";
import type { GameStateChange } from "../systems/GameStateManager";
import type { ObjectiveSnapshot } from "../systems/ObjectiveTracker";

export { SFXHooks };

/* ── colour palette ─────────────────────────────────────────────── */
const COL = {
  barBg: 0x1a1a2e,
  playerHp: 0x3bce6d,
  playerHpLow: 0xd63b3b,
  companionHp: 0xf0c24a,
  bossHp: 0xd63b3b,
  bossHpBg: 0x2a1a1a,
  cooldownReady: 0x5bcefa,
  cooldownFill: 0x2e4a5e,
  cooldownEmpty: 0x1a2a3a,
  textMain: "#f3ead1",
  textDim: "#8a8670",
  textVictory: "#7fffb2",
  textDefeat: "#ff6666",
  textTitle: "#f3ead1",
  panelBg: 0x0e1210,
  panelBorder: 0x3a4a3e,
  objComplete: "#7fffb2",
  objPending: "#8a8670",
} as const;

/* ── bar dimensions ─────────────────────────────────────────────── */
const PLAYER_BAR = { x: 14, y: 4, w: 60, h: 6 };
const COMP_BAR = { x: 14, y: 14, w: 44, h: 4 };
const BOSS_BAR = { w: 100, h: 6 };
const CD_BOX = { size: 8, gap: 3, y: 24 };

export class UIScene extends Phaser.Scene {
  /* ── references ───────────────────────────────────────────────── */
  private combat?: CombatScene;
  private player?: Player;
  private companion?: Companion;

  /* ── HUD elements ─────────────────────────────────────────────── */
  private playerBarFill?: Phaser.GameObjects.Rectangle;
  private playerHpLabel?: Phaser.GameObjects.Text;

  private compBarFill?: Phaser.GameObjects.Rectangle;
  private compStatusLabel?: Phaser.GameObjects.Text;

  private bossBarFill?: Phaser.GameObjects.Rectangle;
  private bossGroup?: Phaser.GameObjects.Container;

  private dodgeFill?: Phaser.GameObjects.Rectangle;
  private rangedFill?: Phaser.GameObjects.Rectangle;

  /* ── objectives ───────────────────────────────────────────────── */
  private objText?: Phaser.GameObjects.Text;

  /* ── overlay / flow ───────────────────────────────────────────── */
  private overlayBg?: Phaser.GameObjects.Rectangle;
  private flowTitle?: Phaser.GameObjects.Text;
  private flowSubtitle?: Phaser.GameObjects.Text;
  private controlsHint?: Phaser.GameObjects.Text;

  /* ── damage numbers container ─────────────────────────────────── */
  private dmgLayer?: Phaser.GameObjects.Layer;

  constructor() {
    super("UIScene");
  }

  create(): void {
    /* grab CombatScene references */
    this.combat = this.scene.get("CombatScene") as CombatScene;
    this.player = this.combat.getPlayer();
    this.companion = this.combat.getCompanion();

    this.buildPlayerHpBar();
    this.buildCompanionHpBar();
    this.buildBossBar();
    this.buildCooldownIndicators();
    this.buildObjectivesText();
    this.buildOverlay();
    this.buildControlsHint();

    this.dmgLayer = this.add.layer();
    this.dmgLayer.setDepth(200);

    /* listen for game-state changes from CombatScene */
    this.combat.events.on("game-state-changed", (change: GameStateChange) =>
      this.onGameStateChanged(change)
    );

    /* listen for objective changes */
    const objectives = this.combat.getObjectives();
    if (objectives) {
      objectives.on("changed", (snap: ObjectiveSnapshot) => this.updateObjectiveText(snap));
      this.updateObjectiveText(objectives.snapshot());
    }

    /* listen for damage events for floating numbers */
    this.combat.events.on("combat-damage-feedback", (x: number, y: number, amount: number, defeated: boolean) =>
      this.spawnDamageNumber(x, y, amount, defeated)
    );

    /* initial state */
    const state = this.combat.getGameState();
    this.onGameStateChanged({ previous: "starting", current: state });
  }

  update(time: number): void {
    this.updatePlayerHp();
    this.updateCompanionHp();
    this.updateBossBar();
    this.updateCooldowns(time);
  }

  /* ═══════════════════════════════════════════════════════════════
     P7-T1: Player Health Bar
     ═══════════════════════════════════════════════════════════════ */
  private buildPlayerHpBar(): void {
    const { x, y, w, h } = PLAYER_BAR;

    this.add.image(4, y - 1, "icon-heart").setOrigin(0, 0);

    this.add.rectangle(x, y, w, h, COL.barBg)
      .setOrigin(0, 0).setStrokeStyle(1, COL.panelBorder);

    this.playerBarFill = this.add.rectangle(x + 1, y + 1, w - 2, h - 2, COL.playerHp)
      .setOrigin(0, 0);

    this.playerHpLabel = this.add.text(x + w + 4, y - 1, "", {
      fontSize: "7px", fontFamily: "monospace", color: COL.textMain
    });
  }

  private updatePlayerHp(): void {
    if (!this.player || !this.playerBarFill || !this.playerHpLabel) return;
    const frac = Math.max(0, this.player.getHpFraction());
    const innerW = PLAYER_BAR.w - 2;
    this.playerBarFill.width = innerW * frac;
    this.playerBarFill.fillColor = frac > 0.3 ? COL.playerHp : COL.playerHpLow;
    this.playerHpLabel.setText(`${this.player.hp}/${PLAYER_CONFIG.maxHp}`);
  }

  /* ═══════════════════════════════════════════════════════════════
     P7-T2: Companion Health / Status
     ═══════════════════════════════════════════════════════════════ */
  private buildCompanionHpBar(): void {
    const { x, y, w, h } = COMP_BAR;

    this.add.image(4, y - 1, "icon-shield").setOrigin(0, 0);

    const barX = x;
    this.add.rectangle(barX, y, w, h, COL.barBg)
      .setOrigin(0, 0).setStrokeStyle(1, COL.panelBorder);

    this.compBarFill = this.add.rectangle(barX + 1, y + 1, w - 2, h - 2, COL.companionHp)
      .setOrigin(0, 0);

    this.compStatusLabel = this.add.text(barX + w + 4, y - 1, "", {
      fontSize: "6px", fontFamily: "monospace", color: COL.textDim
    });
  }

  private updateCompanionHp(): void {
    if (!this.companion || !this.compBarFill || !this.compStatusLabel) return;
    const data = getCombatData(this.companion);
    if (!data) return;

    const frac = data.maxHp > 0 ? data.hp / data.maxHp : 0;
    this.compBarFill.width = (COMP_BAR.w - 2) * Math.max(0, frac);

    if (data.isDead) {
      this.compStatusLabel.setText("DOWN").setColor(COL.textDefeat);
    } else if (this.companion.state === "retreat") {
      this.compStatusLabel.setText("RETREAT").setColor("#ffa64d");
    } else if (this.companion.state === "attack" || this.companion.state === "chase") {
      this.compStatusLabel.setText("FIGHT").setColor(COL.textVictory);
    } else {
      this.compStatusLabel.setText("FOLLOW").setColor(COL.textDim);
    }
  }

  /* ═══════════════════════════════════════════════════════════════
     P7-T3: Boss Health Bar (top center)
     ═══════════════════════════════════════════════════════════════ */
  private buildBossBar(): void {
    const cx = GAME_WIDTH / 2;
    const bossY = 6;

    this.bossGroup = this.add.container(0, 0);
    this.bossGroup.setVisible(false);

    const bossLabel = this.add.text(cx, bossY - 4, "MINI-BOSS", {
      fontSize: "6px", fontFamily: "monospace", color: "#ffd23f", align: "center"
    }).setOrigin(0.5, 0);
    this.bossGroup.add(bossLabel);

    const barY = bossY + 5;
    const bossBarBg = this.add.rectangle(cx - BOSS_BAR.w / 2, barY, BOSS_BAR.w, BOSS_BAR.h, COL.bossHpBg)
      .setOrigin(0, 0);
    this.bossGroup.add(bossBarBg);

    this.bossBarFill = this.add.rectangle(cx - BOSS_BAR.w / 2 + 1, barY + 1, BOSS_BAR.w - 2, BOSS_BAR.h - 2, COL.bossHp)
      .setOrigin(0, 0);
    this.bossGroup.add(this.bossBarFill);

    const bossBarBorder = this.add.rectangle(cx - BOSS_BAR.w / 2, barY, BOSS_BAR.w, BOSS_BAR.h)
      .setOrigin(0, 0).setStrokeStyle(1, 0xffd23f).setFillStyle(0, 0);
    this.bossGroup.add(bossBarBorder);
  }

  private updateBossBar(): void {
    if (!this.combat || !this.bossGroup || !this.bossBarFill) return;

    const loaded = this.combat.getLoadedMap();
    if (!loaded || loaded.bossEnemies.length === 0) {
      this.bossGroup.setVisible(false);
      return;
    }

    /* show bar if boss is alive and player is within reasonable distance */
    const boss = loaded.bossEnemies[0];
    const bossData = getCombatData(boss);
    if (!bossData) { this.bossGroup.setVisible(false); return; }

    if (bossData.isDead) {
      this.bossGroup.setVisible(false);
      return;
    }

    const player = this.combat.getPlayer();
    if (!player) return;
    const dist = Phaser.Math.Distance.Between(player.x, player.y, boss.x, boss.y);
    if (dist > 250) { this.bossGroup.setVisible(false); return; }

    this.bossGroup.setVisible(true);
    const frac = bossData.maxHp > 0 ? bossData.hp / bossData.maxHp : 0;
    this.bossBarFill.width = (BOSS_BAR.w - 2) * Math.max(0, frac);
  }

  /* ═══════════════════════════════════════════════════════════════
     P7-T4: Cooldown Indicators (dodge + special/ranged)
     ═══════════════════════════════════════════════════════════════ */
  private buildCooldownIndicators(): void {
    const baseX = 4;
    const y = CD_BOX.y;
    const s = CD_BOX.size;

    /* Dodge indicator */
    this.add.rectangle(baseX, y, s, s, COL.cooldownEmpty)
      .setOrigin(0, 0).setStrokeStyle(1, COL.panelBorder);
    this.dodgeFill = this.add.rectangle(baseX + 1, y + 1, s - 2, s - 2, COL.cooldownReady)
      .setOrigin(0, 0);
    this.add.image(baseX + s + 2, y, "icon-boot").setOrigin(0, 0);
    this.add.text(baseX + s + 11, y + 1, "SPC", {
      fontSize: "5px", fontFamily: "monospace", color: COL.textDim
    });

    /* Ranged/Special indicator */
    const rx = baseX + s + 28;
    this.add.rectangle(rx, y, s, s, COL.cooldownEmpty)
      .setOrigin(0, 0).setStrokeStyle(1, COL.panelBorder);
    this.rangedFill = this.add.rectangle(rx + 1, y + 1, s - 2, s - 2, COL.cooldownReady)
      .setOrigin(0, 0);
    this.add.image(rx + s + 2, y, "icon-arrow").setOrigin(0, 0);
    this.add.text(rx + s + 11, y + 1, "K", {
      fontSize: "5px", fontFamily: "monospace", color: COL.textDim
    });
  }

  private updateCooldowns(time: number): void {
    if (!this.player || !this.dodgeFill || !this.rangedFill) return;
    const maxH = CD_BOX.size - 2;

    const dodgeFrac = this.player.getDodgeCooldownFraction(time);
    this.dodgeFill.height = maxH * dodgeFrac;
    this.dodgeFill.y = CD_BOX.y + 1 + maxH * (1 - dodgeFrac);
    this.dodgeFill.fillColor = dodgeFrac >= 1 ? COL.cooldownReady : COL.cooldownFill;

    const rangedFrac = this.player.getRangedCooldownFraction(time);
    this.rangedFill.height = maxH * rangedFrac;
    this.rangedFill.y = CD_BOX.y + 1 + maxH * (1 - rangedFrac);
    this.rangedFill.fillColor = rangedFrac >= 1 ? COL.cooldownReady : COL.cooldownFill;
  }

  /* ═══════════════════════════════════════════════════════════════
     P7-T5: Damage Numbers (floating)
     ═══════════════════════════════════════════════════════════════ */
  private spawnDamageNumber(worldX: number, worldY: number, amount: number, defeated: boolean): void {
    if (!this.combat) return;

    /* convert world position to camera-relative screen position */
    const cam = this.combat.cameras.main;
    const sx = (worldX - cam.scrollX) * cam.zoom;
    const sy = (worldY - cam.scrollY) * cam.zoom;

    const color = defeated ? COL.textDefeat : "#ffffff";
    const label = defeated ? `${amount} ✘` : `-${amount}`;

    const txt = this.add.text(sx, sy - 4, label, {
      fontSize: "7px", fontFamily: "monospace", color, fontStyle: defeated ? "bold" : "normal"
    }).setOrigin(0.5);

    this.dmgLayer?.add(txt);

    this.tweens.add({
      targets: txt,
      y: txt.y - 14,
      alpha: 0,
      duration: 600,
      ease: "Cubic.Out",
      onComplete: () => txt.destroy()
    });
  }

  /* ═══════════════════════════════════════════════════════════════
     P7-T6: Objective Text (bottom-right)
     ═══════════════════════════════════════════════════════════════ */
  private buildObjectivesText(): void {
    this.objText = this.add.text(GAME_WIDTH - 4, GAME_HEIGHT - 4, "", {
      fontSize: "6px", fontFamily: "monospace", color: COL.textDim,
      align: "right"
    }).setOrigin(1, 1);
  }

  private updateObjectiveText(snap: ObjectiveSnapshot): void {
    if (!this.objText) return;

    const bossIcon = snap.bossDefeated ? "✓" : "○";
    const lootIcon = snap.lootCollected ? "✓" : "○";
    const bossColor = snap.bossDefeated ? COL.objComplete : COL.objPending;
    void bossColor; // used implicitly via text color

    this.objText.setText(
      `Foes ${snap.enemiesDefeated}/${snap.enemiesTotal}\n` +
      `Boss ${bossIcon}\n` +
      `Loot ${lootIcon}`
    );
    this.objText.setColor(snap.complete ? COL.objComplete : COL.objPending);
  }

  /* ═══════════════════════════════════════════════════════════════
     P7-T7: Victory / Defeat Overlay
     ═══════════════════════════════════════════════════════════════ */
  private buildOverlay(): void {
    this.overlayBg = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0)
      .setOrigin(0, 0).setDepth(300).setVisible(false);

    this.flowTitle = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 16, "", {
      fontSize: "16px", fontFamily: "monospace", color: COL.textTitle, align: "center",
      fontStyle: "bold"
    }).setOrigin(0.5).setDepth(301).setVisible(false);

    this.flowSubtitle = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 6, "", {
      fontSize: "8px", fontFamily: "monospace", color: COL.textDim, align: "center"
    }).setOrigin(0.5).setDepth(301).setVisible(false);
  }

  private showOverlay(title: string, titleColor: string, subtitle: string): void {
    if (!this.overlayBg || !this.flowTitle || !this.flowSubtitle) return;

    this.overlayBg.setVisible(true);
    this.tweens.add({ targets: this.overlayBg, fillAlpha: 0.55, duration: 400 });

    this.flowTitle.setText(title).setColor(titleColor).setVisible(true).setAlpha(0);
    this.tweens.add({ targets: this.flowTitle, alpha: 1, y: GAME_HEIGHT / 2 - 14, duration: 500, ease: "Back.Out" });

    this.flowSubtitle.setText(subtitle).setVisible(true).setAlpha(0);
    this.tweens.add({ targets: this.flowSubtitle, alpha: 1, duration: 400, delay: 200 });
  }

  private hideOverlay(): void {
    if (!this.overlayBg || !this.flowTitle || !this.flowSubtitle) return;
    this.overlayBg.setVisible(false).setFillStyle(0x000000, 0);
    this.flowTitle.setVisible(false).setY(GAME_HEIGHT / 2 - 16);
    this.flowSubtitle.setVisible(false);
  }

  /* ═══════════════════════════════════════════════════════════════
     P7-T8: Controls Hint
     ═══════════════════════════════════════════════════════════════ */
  private buildControlsHint(): void {
    this.controlsHint = this.add.text(
      GAME_WIDTH / 2,
      GAME_HEIGHT - 14,
      "WASD move · J / LMB melee · K / RMB ranged · Space dodge",
      { fontSize: "5px", fontFamily: "monospace", color: COL.textDim, align: "center" }
    ).setOrigin(0.5).setAlpha(0.6);
  }

  /* ═══════════════════════════════════════════════════════════════
     Game State Listener
     ═══════════════════════════════════════════════════════════════ */
  private onGameStateChanged(change: GameStateChange): void {
    switch (change.current) {
      case "starting":
        this.showOverlay("BATTLE READY", COL.textTitle, "Press Enter or Space to start");
        this.controlsHint?.setVisible(true);
        break;
      case "playing":
        this.hideOverlay();
        this.controlsHint?.setVisible(true);
        /* fade out controls hint after a few seconds */
        this.time.delayedCall(5000, () => {
          if (this.controlsHint?.visible) {
            this.tweens.add({ targets: this.controlsHint, alpha: 0, duration: 800 });
          }
        });
        break;
      case "victory":
        this.showOverlay("VICTORY!", COL.textVictory, "Level Complete — Press R to restart");
        SFXHooks.play("victory");
        break;
      case "defeat":
        this.showOverlay("DEFEAT", COL.textDefeat, "Press R to restart");
        SFXHooks.play("defeat");
        break;
      case "restarting":
        this.hideOverlay();
        break;
    }
  }
}

