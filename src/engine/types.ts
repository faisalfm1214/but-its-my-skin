/** Conditions a rule or hotspot needs. All listed parts must hold. */
export interface Cond {
  has?: string[];      // inventory must contain all of these items
  notHas?: string[];
  flags?: string[];    // story flags that must be set
  notFlags?: string[];
}

/** A line of text: plain narration, or dialogue with a speaker name tag. */
export type Line = string | { who: string; text: string };

/** Things that happen when a rule fires. Applied in a fixed order (see Game.apply). */
export interface Effect {
  text?: Line | Line[];
  set?: string[];
  clear?: string[];
  give?: string;
  take?: string[];
  scare?: boolean;     // stinger + screen shake + flash
  goto?: string;       // scene id
  end?: boolean;       // show the end card
  tension?: number;    // 0..1: how far the score has built (heartbeat, dissonance)
  bats?: boolean;      // bats chirping
  sfx?: 'shriek' | 'ring';
  zoom?: [number, number]; // jump-scare zoom toward this point (% of stage), then goto is instant
  then?: Effect;       // runs after this one finishes (lets sound land between lines of text)
}

/** First rule whose `when` holds is the one that runs. */
export interface Rule { when?: Cond; do: Effect }

export interface Hotspot {
  id: string;
  label: string;
  /** [x, y, w, h] as percentages of the stage, so it scales to any screen */
  rect: [number, number, number, number];
  when?: Cond;
  onTap: Rule[];
  /** what happens when the player uses an inventory item on this hotspot */
  onUse?: Record<string, Rule[]>;
}

/** A pixel-art prop. Coordinates are percentages of the stage, like hotspots. */
export interface Shape {
  k: 'rect' | 'ell' | 'tri' | 'pine' | 'stal';
  x: number; y: number; w: number; h: number;
  c: string;          // fill colour
  hi?: string;        // 1px highlight on the lit edge
  when?: Cond;
}

/** A light source. 'flash' follows the pointer (the player's flashlight). */
export interface Light {
  x: number; y: number; r: number;   // position and radius, % of stage width
  color: string; i: number;          // glow colour, intensity 0..1
  kind?: 'static' | 'fire';
  when?: Cond;
}

export interface Scene {
  id: string;
  name: string;
  ambience: 'camp' | 'woods' | 'cave';
  sky: [string, string];
  ground: [string, string];
  horizon: number;                   // % from top where ground starts
  ambient: string;                   // darkness laid over everything (rgba)
  fog?: number;                      // 0..1
  fogColor?: string;                 // 'r,g,b' (the cave haze is sickly green)
  tension?: number;                  // baseline score tension while in this scene
  bats?: boolean;
  stars?: boolean;
  shapes: Shape[];
  lights: Light[];
  hotspots: Hotspot[];
  onEnter?: Rule[];
}

export interface Item { id: string; name: string; icon: string; desc: string }
export interface Combo { a: string; b: string; do: Effect }

export interface State { scene: string; inv: string[]; flags: string[] }
