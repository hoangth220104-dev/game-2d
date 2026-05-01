/// <reference types="vite/client" />

export class SFXHooks {
  private static readonly catalog: Record<string, string> = {
    "melee-hit": "placeholder",
    "melee-swing": "placeholder",
    "ranged-fire": "placeholder",
    "ranged-hit": "placeholder",
    "dodge": "placeholder",
    "pickup-health": "placeholder",
    "pickup-loot": "placeholder",
    "enemy-death": "placeholder",
    "player-hit": "placeholder",
    "player-death": "placeholder",
    "companion-death": "placeholder",
    "boss-special": "placeholder",
    "victory": "placeholder",
    "defeat": "placeholder"
  };

  static play(name: string): void {
    if (import.meta.env.DEV && SFXHooks.catalog[name]) {
      // eslint-disable-next-line no-console
      console.debug(`[SFX] ${name}`);
    }
  }

  static list(): string[] {
    return Object.keys(SFXHooks.catalog);
  }
}
