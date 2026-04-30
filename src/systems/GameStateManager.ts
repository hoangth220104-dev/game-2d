export type GameState = "starting" | "playing" | "victory" | "defeat" | "restarting";

export interface GameStateChange {
  previous: GameState;
  current: GameState;
}

const TRANSITIONS: Record<GameState, GameState[]> = {
  starting: ["playing", "restarting"],
  playing: ["victory", "defeat", "restarting"],
  victory: ["restarting"],
  defeat: ["restarting"],
  restarting: ["starting", "playing"]
};

export class GameStateManager {
  private state: GameState = "starting";

  get current(): GameState {
    return this.state;
  }

  is(state: GameState): boolean {
    return this.state === state;
  }

  transition(next: GameState): GameStateChange | undefined {
    if (next === this.state) return undefined;
    if (!TRANSITIONS[this.state].includes(next)) return undefined;

    const previous = this.state;
    this.state = next;
    return { previous, current: next };
  }

  reset(): void {
    this.state = "starting";
  }
}
