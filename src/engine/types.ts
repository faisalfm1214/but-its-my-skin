/** Conditions a rule or hotspot needs. All listed parts must hold. */
export interface Cond {
  has?: string[];      // inventory must contain all of these items
  notHas?: string[];
  flags?: string[];    // story flags that must be set
  notFlags?: string[];
}

/** A line of text: plain narration, or dialogue with a speaker name tag. A speaker of '*' is an inner thought (italic, no name tag); '!' is the other voice (red, clipped, no name tag). */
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
  sfx?: 'shriek' | 'ring' | 'static' | 'brake' | 'cry';
  card?: string;       // black title card shown before moving on (time jumps)
  reset?: boolean;     // wipe inventory and flags (a new chapter) before applying the rest
  zoom?: [number, number]; // jump-scare zoom toward this point (% of stage), then goto is instant
  clicks?: number;     // the wet clicking motif, 0 (off) .. 1 (right beside you)
  wait?: number;       // pause this many ms before the text
  choose?: { label: string; do: Effect; when?: Cond; voice?: boolean }[]; // `voice` options are drawn red: they come from the other voice // after the text, the player picks one; its effect runs, then `then`
  cut?: number;        // cut to black and hold this many ms (no fade). Follow with goto or end.
  flash?: [string, number]; // set a flag now and clear it again after this many ms, without waiting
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
  /** also shown as a glowing button at the bottom left: use for the way on out of a scene. A condition shows it only while that holds. */
  exit?: boolean | Cond;
  /** text of the exit button, if different from the label */
  exitLabel?: string;
  onTap: Rule[];
  /** what happens when the player uses an inventory item on this hotspot */
  onUse?: Record<string, Rule[]>;
}

/** A pixel-art prop. Coordinates are percentages of the stage, like hotspots. */
export interface Shape {
  k: 'rect' | 'ell' | 'tri' | 'pine' | 'stal' | 'line'; // 'line' runs from (x,y) to (x+w,y+h); w/h may be negative
  x: number; y: number; w: number; h: number;
  c: string;          // fill colour
  hi?: string;        // 1px highlight on the lit (top) edge
  sh?: string;        // shadow colour on the unlit (right) side
  ol?: string;        // 1px outline colour
  tex?: number;       // 0..1: speckle texture density
  when?: Cond;
}

/** A CC0 pixel-art image drawn behind the props, recoloured by a 3-stop gradient map so everything shares one palette. */
export interface Layer {
  src: string;                       // file relative to public/art/own
  tint?: [string, string, string];   // dark, mid, light colours; omit to show the image exactly as drawn
  steps?: number;                    // palette steps (default 6)
  crop?: [number, number, number, number];
  x?: number; y?: number;            // placement in canvas pixels (default 0,0)
  dh?: number;                       // draw height in canvas pixels (stretches the slice vertically)
  tile?: boolean;                    // repeat horizontally to fill the width
  drift?: number;                    // slow horizontal drift, pixels per second
  alpha?: number;
  when?: Cond;                       // only drawn while this holds
  hold?: boolean;                    // flipbook: stay on the last frame instead of vanishing
  frames?: string[]; ms?: number;    // flipbook: plays once, ms per frame, from the moment `when` becomes true (src is ignored)
  patch?: [number, number, number, number]; // [x, y, w, h]: paint over that block with the pixels w to its left (removes a baked-in detail)
}

/** A light source. 'flash' follows the pointer (the player's flashlight). */
export interface Light {
  x: number; y: number; r: number;   // position and radius, % of stage width
  color: string; i: number;          // glow colour, intensity 0..1
  kind?: 'static' | 'fire';
  when?: Cond;
}

/** An arrow at the edge of the view: turn or walk to another view. */
export interface Nav { dir: 'left' | 'right' | 'forward' | 'back'; label: string; to: string; when?: Cond }

export interface Scene {
  id: string;
  name: string;
  ambience: 'camp' | 'woods' | 'cave' | 'house' | 'car';
  road?: { stopFlag?: string };      // animated road ahead (driving scenes); stops while the flag is set
  sky: [string, string];
  ground: [string, string];
  horizon: number;                   // % from top where ground starts
  ambient: string;                   // darkness laid over everything (rgba)
  fog?: number;                      // 0..1
  fogColor?: string;                 // 'r,g,b' (the cave haze is sickly green)
  tension?: number;                  // baseline score tension while in this scene
  clicks?: number;                   // baseline level of the wet clicking motif
  bats?: boolean;
  stars?: boolean;
  batSprites?: [number, number, number, number][]; // animated bats: x, y (canvas px), size, starting wing frame
  hires?: boolean;                   // render this scene at 640x360 for fine detail (close-ups)
  flies?: [number, number, number];  // buzzing flies: centre x, y and radius (% of stage)
  layers?: Layer[];
  shapes: Shape[];
  lights: Light[];
  hotspots: Hotspot[];
  timer?: { ms: number; fail: Effect };   // hesitate this long with nothing tapped and something happens to you
  onEnter?: Rule[];
  nav?: Nav[];
  smell?: Rule[];                    // what he notices when the player uses the nose
  listen?: Rule[];                   // ...and the ears
  pov?: boolean;                     // first-person sway (default off)
}

export interface Item { id: string; name: string; icon: string; desc: string }
export interface Combo { a: string; b: string; do: Effect }

export interface State { scene: string; inv: string[]; flags: string[] }
