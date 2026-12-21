import type { Combo, Item, Scene, Shape } from '../engine/types';

export const START_SCENE = 'camp';

export const items: Record<string, Item> = {
  flashlight:    { id: 'flashlight',    name: 'Flashlight',         icon: '🔦', desc: 'No batteries.' },
  batteries:     { id: 'batteries',     name: 'Batteries',          icon: '🔋', desc: 'Two AAs. Still sealed.' },
  flashlight_on: { id: 'flashlight_on', name: 'Working flashlight', icon: '💡', desc: 'A weak yellow beam.' },
  hatchet:       { id: 'hatchet',       name: 'Hatchet',            icon: '🪓', desc: 'Marcus never goes anywhere without it.' },
  scrap:         { id: 'scrap',         name: 'Torn flannel',       icon: '🧵', desc: "Marcus's shirt. It's wet." },
  bracelet:      { id: 'bracelet',      name: 'Woven bracelet',     icon: '📿', desc: "Dani's. She never takes it off." },
};

export const combos: Combo[] = [
  {
    a: 'flashlight', b: 'batteries',
    do: { take: ['flashlight', 'batteries'], give: 'flashlight_on', set: ['light'], text: 'You slot the batteries in. The beam is weak and yellow, but it holds.' },
  },
];

const you = (text: string) => ({ who: 'YOU', text });

// The close-up is composed in canvas pixels (320x180); these convert to the percentages shapes use.
const X = (px: number): number => px / 3.2;
const Y = (py: number): number => py / 1.8;
const box = (px: number, py: number, pw: number, ph: number, rest: Omit<Shape, 'k' | 'x' | 'y' | 'w' | 'h'>, k: Shape['k'] = 'rect'): Shape => ({ k, x: X(px), y: Y(py), w: X(pw), h: Y(ph), ...rest });
const seg = (x0: number, y0: number, x1: number, y1: number, c: string): Shape => ({ k: 'line', x: X(x0), y: Y(y0), w: X(x1 - x0), h: Y(y1 - y0), c });

/** Torn red-and-black flannel with a ragged right edge. */
const flannel = (px: number, py: number, pw: number, ph: number): Shape[] => {
  const out: Shape[] = [box(px, py, pw, ph, { c: '#8a2020', hi: '#c04040', sh: '#561212', ol: '#1a0606', tex: 0.05 })];
  for (let i = 5; i < pw - 2; i += 9) out.push(box(px + i, py, 3, ph, { c: '#1c0a0a' }));
  for (let j = 7; j < ph - 2; j += 11) out.push(box(px, py + j, pw, 3, { c: '#1c0a0a' }));
  for (let j = 0; j < ph; j += 12) out.push(box(px + pw - 2, py + j, 9, 7, { c: '#8a2020', ol: '#1a0606' }, 'tri')); // torn teeth
  return out;
};

// Backgrounds are CC0 pixel art (see CREDITS.md) recoloured per scene; props are drawn from shaded pixel shapes.
export const scenes: Record<string, Scene> = {
  camp: {
    id: 'camp', name: 'Campsite', ambience: 'camp',
    sky: ['#070b18', '#1d2c44'], ground: ['#17231c', '#050806'], horizon: 55,
    ambient: 'rgba(2,4,9,0.7)', fog: 1, stars: true,
    layers: [
      { src: 'parallax-forest-back-trees.png', tint: ['#04070f', '#13213a', '#2c4768'], tile: true, steps: 5 },
      { src: 'parallax-forest-middle-trees.png', tint: ['#020405', '#07100f', '#102020'], tile: true, steps: 3 },
    ],
    shapes: [
      { k: 'ell', x: 76, y: 4, w: 5, h: 9, c: '#e8eeff', hi: '#ffffff' },                       // moon
      // your tent
      { k: 'tri', x: 5, y: 36, w: 24, h: 34, c: '#7a6a44', hi: '#c4b080', sh: '#4a3f26', ol: '#120e08', tex: 0.05 },
      { k: 'tri', x: 14, y: 53, w: 6, h: 17, c: '#0c0905', ol: '#2a2214' },
      { k: 'rect', x: 4, y: 70, w: 26, h: 1, c: '#1a140a' },
      // their tent: door torn open, a dark stain on the ground
      { k: 'tri', x: 35, y: 38, w: 22, h: 32, c: '#5f7656', hi: '#9fc090', sh: '#384a33', ol: '#0b110a', tex: 0.05 },
      { k: 'tri', x: 41, y: 53, w: 9, h: 17, c: '#020402', ol: '#1e2a1b' },
      { k: 'rect', x: 40, y: 54, w: 2, h: 14, c: '#5f7656', sh: '#384a33' },
      { k: 'rect', x: 39, y: 71, w: 7, h: 2, c: '#4a0c0c' },
      // cooler
      { k: 'rect', x: 66, y: 61, w: 14, h: 12, c: '#9a3434', hi: '#d86a6a', sh: '#6a2020', ol: '#180606' },
      { k: 'rect', x: 65, y: 58, w: 16, h: 4, c: '#d8d2c4', hi: '#ffffff', sh: '#a8a294', ol: '#1a1a1a' },
      { k: 'rect', x: 70, y: 56, w: 6, h: 2, c: '#222', ol: '#000' },
      // cold fire pit
      { k: 'ell', x: 44, y: 77, w: 16, h: 7, c: '#262626', sh: '#141414', ol: '#050505', tex: 0.25 },
      { k: 'rect', x: 47, y: 76, w: 10, h: 2, c: '#54402c', hi: '#7a5e40', ol: '#1a110a' },
      { k: 'rect', x: 51, y: 77, w: 2, h: 1, c: '#c0481a' },
      // the trail
      { k: 'rect', x: 90, y: 40, w: 10, h: 40, c: '#020403' },
    ],
    lights: [
      { x: 78, y: 10, r: 75, color: '#6f8fff', i: 0.7 },       // moonlight
      { x: 38, y: 62, r: 55, color: '#7a8fb8', i: 0.45 },        // faint glow on the tents
      { x: 51, y: 77, r: 9, color: '#ff7a2a', i: 0.35, kind: 'fire' }, // last embers
    ],
    onEnter: [{
      when: { notFlags: ['intro'] },
      do: { set: ['intro'], text: [
        'You wake to silence.',
        'No birds. No wind. No one snoring in the next tent.',
        you('Marcus? Dani?'),
        'Nothing answers. The fog is thick enough to taste.',
      ] },
    }],
    hotspots: [
      {
        id: 'tent_mine', label: 'Your tent', rect: [5, 36, 24, 34],
        onTap: [
          { when: { notFlags: ['gotFlashlight'] }, do: { set: ['gotFlashlight'], give: 'flashlight', text: 'Under your sleeping bag: your flashlight. The battery compartment is empty. You are certain you loaded it last night.' } },
          { do: { text: 'Your sleeping bag. Still warm. Theirs were not.' } },
        ],
      },
      {
        id: 'tent_theirs', label: 'Their tent', rect: [35, 38, 22, 32],
        onTap: [
          { when: { notFlags: ['gotHatchet'] }, do: { set: ['gotHatchet'], give: 'hatchet', text: [
            'The flap is torn open. Not unzipped. Torn.',
            'The fabric is ripped outward, as if something inside wanted out.',
            "Marcus's hatchet is lying in the dirt by the doorway. He'd never leave it behind.",
          ] } },
          { do: { text: 'Two empty sleeping bags. One is stained dark near the hood. You look away.' } },
        ],
      },
      {
        id: 'cooler', label: 'Cooler', rect: [65, 58, 16, 15],
        onTap: [
          { when: { notFlags: ['gotBatteries'] }, do: { set: ['gotBatteries'], give: 'batteries', text: [
            'The lid is open. The food is untouched, still sealed.',
            'Your stomach twists anyway. You feel hungry, but the sandwiches smell wrong somehow.',
            'Taped inside the lid: a pack of batteries.',
          ] } },
          { do: { text: 'The food is untouched. You are starving. You do not want any of it.' } },
        ],
      },
      {
        id: 'firepit', label: 'Fire pit', rect: [44, 74, 15, 12],
        onTap: [{ do: { text: ['Cold ashes. The fire went out hours ago.', 'Something smells sweet and coppery on the air. You decide not to think about it.'] } }],
      },
      {
        id: 'trail', label: 'Trail', rect: [86, 26, 13, 48],
        onTap: [
          { when: { flags: ['light'] }, do: { goto: 'woods' } },
          { do: { text: 'The trail disappears into the trees. Too dark to follow without a light.' } },
        ],
      },
    ],
  },

  woods: {
    id: 'woods', name: 'The Woods', ambience: 'woods',
    sky: ['#040605', '#0d1511'], ground: ['#0c1410', '#020403'], horizon: 62,
    ambient: 'rgba(1,2,3,0.95)', fog: 1.4,
    layers: [
      { src: 'parallax-forest-back-trees.png', tint: ['#030806', '#10201a', '#27483e'], tile: true, steps: 5 },
      { src: 'parallax-forest-middle-trees.png', tint: ['#010302', '#040a08', '#0a1612'], tile: true, steps: 3 },
      { src: 'parallax-forest-front-trees.png', tint: ['#010202', '#050b09', '#0d1a15'], tile: true, steps: 4 },
    ],
    shapes: [
      // drag marks
      { k: 'rect', x: 22, y: 72, w: 36, h: 2, c: '#4a0f0f', sh: '#2e0808' },
      { k: 'rect', x: 25, y: 77, w: 33, h: 2, c: '#5a1212', sh: '#2e0808' },
      // torn fabric on a branch
      { k: 'rect', x: 46, y: 37, w: 12, h: 1, c: '#1c140e' },
      { k: 'rect', x: 50, y: 38, w: 3, h: 8, c: '#a02a2a', hi: '#d05050', sh: '#6a1818', ol: '#1a0808' },
      { k: 'rect', x: 54, y: 38, w: 2, h: 5, c: '#7a1c1c', sh: '#4a1010' },
      { k: 'rect', x: 51, y: 46, w: 1, h: 3, c: '#a02a2a' },
      // fallen tree, then the cave mouth once it is cleared
      { k: 'rect', x: 66, y: 57, w: 24, h: 11, c: '#4a3724', hi: '#7a5c3a', sh: '#2e2216', ol: '#120c07', tex: 0.12, when: { notFlags: ['logCleared'] } },
      { k: 'ell', x: 65, y: 57, w: 5, h: 11, c: '#8a6a44', ol: '#120c07', when: { notFlags: ['logCleared'] } },
      { k: 'rect', x: 76, y: 52, w: 1, h: 5, c: '#2a1f16', when: { notFlags: ['logCleared'] } },
      { k: 'rect', x: 82, y: 53, w: 1, h: 4, c: '#2a1f16', when: { notFlags: ['logCleared'] } },
      { k: 'tri', x: 68, y: 36, w: 24, h: 40, c: '#3a3f44', hi: '#7a838a', sh: '#22262a', ol: '#0b0c0d', tex: 0.1, when: { flags: ['logCleared'] } },
      { k: 'tri', x: 74, y: 46, w: 12, h: 30, c: '#000', when: { flags: ['logCleared'] } },
    ],
    lights: [
      { x: 4, y: 52, r: 16, color: '#7a8fb8', i: 0.3 },        // the camp, a pale glow behind you
    ],
    onEnter: [{
      when: { notFlags: ['enteredWoods'] },
      do: { set: ['enteredWoods'], text: ['The fog swallows the camp behind you.', 'Somewhere ahead, something drips.'] },
    }],
    hotspots: [
      { id: 'back', label: 'Back to camp', rect: [0, 30, 9, 44], onTap: [{ do: { goto: 'camp' } }] },
      {
        id: 'drag', label: 'Drag marks', rect: [22, 70, 36, 11],
        onTap: [{ do: { set: ['sawDrag'], text: ['Two long furrows in the dirt, dark and wet.', "Something was pulled this way. Something heavy. Something that didn't want to go."] } }],
      },
      {
        id: 'fabric', label: 'Fabric', rect: [48, 36, 10, 14],
        onTap: [
          { when: { notFlags: ['gotScrap'] }, do: { set: ['gotScrap'], give: 'scrap', scare: true, text: ["A scrap of flannel snagged on a branch. Marcus's.", 'It is still warm.'] } },
          { do: { text: 'Just bark and mist.' } },
        ],
      },
      {
        id: 'log', label: 'Fallen tree', rect: [66, 46, 24, 24],
        when: { notFlags: ['logCleared'] },
        onTap: [{ do: { text: 'A fallen pine blocks the trail. Beyond it, the dragging marks continue.' } }],
        onUse: {
          hatchet: [{ do: { set: ['logCleared'], scare: true, text: ['You swing. Again. Again.', 'The wood splits, and for a moment the whole forest goes quiet, as if it heard you.'] } }],
        },
      },
      {
        id: 'cave_path', label: 'Path to the cave', rect: [68, 36, 24, 40],
        when: { flags: ['logCleared'] },
        onTap: [{ do: { text: ['The trail narrows into a dark mouth in the rock.', 'The smell is stronger here. Your heart is pounding.', you('Marcus... Dani... please be okay.'), 'You step inside...'], goto: 'cave' } }],
      },
    ],
  },

  // ───────────────────────── THE CAVE ─────────────────────────
  cave: {
    id: 'cave', name: 'The Cave', ambience: 'cave', tension: 0.3, bats: true,
    sky: ['#040506', '#0c0e10'], ground: ['#0a0c0a', '#020302'], horizon: 60,
    ambient: 'rgba(1,2,3,0.88)', fog: 1.2, fogColor: '120,150,60',
    layers: [
      { src: 'caverns.png', crop: [96, 100, 320, 40], y: 14, dh: 92, tint: ['#020303', '#0d120e', '#2e3a28'], steps: 6 },
      { src: 'caverns.png', crop: [96, 84, 320, 16], y: 0, tint: ['#020303', '#0d120e', '#2e3a28'], steps: 6 },
      { src: 'caverns.png', crop: [96, 140, 320, 40], y: 106, tint: ['#020303', '#0d120e', '#2e3a28'], steps: 6 },
    ],
    shapes: [
      // bats hanging under the rock
      ...[24, 29, 35, 47, 55, 63, 74].flatMap((x, i): Shape[] => [
        { k: 'stal', x, y: 11 + (i % 3) * 2, w: 3, h: 6, c: '#1c1419', ol: '#050304' },
        { k: 'rect', x: x + 1, y: 13 + (i % 3) * 2, w: 0.4, h: 0.6, c: '#d03030' },
      ]),
      // the dark puddle on the ledge
      { k: 'ell', x: 40, y: 74, w: 22, h: 8, c: '#3a0909', hi: '#7a1818', ol: '#140404' },
      { k: 'rect', x: 66, y: 80, w: 6, h: 1, c: '#3a0909' },
    ],
    lights: [{ x: 0, y: 55, r: 40, color: '#8aa0c8', i: 0.45 }],
    onEnter: [{
      when: { notFlags: ['enteredCave'] },
      do: { set: ['enteredCave'], text: [
        'The smell hits you first.',
        'Rotten. Sweet. Rancid, like meat left out in the sun for days. You gag into your sleeve.',
        'Overhead, something chitters in the dark.',
      ] },
    }],
    hotspots: [
      { id: 'out', label: 'Back outside', rect: [0, 30, 7, 48], onTap: [{ do: { goto: 'woods' } }] },
      {
        id: 'bats', label: 'Ceiling', rect: [18, 2, 62, 24],
        onTap: [{ do: { text: ['Bats. Dozens of them, packed tight against the stone, shifting and chirping.', 'Something has disturbed them. Something has been disturbing them for days.'] } }],
      },
      {
        id: 'claws', label: 'Gouges', rect: [7, 22, 9, 30],
        onTap: [{ do: { text: ['Four deep gouges raked into the rock. Fresh stone dust underneath.', 'They are higher than you can reach. You do not want to think about what made them.'] } }],
      },
      {
        id: 'puddle', label: 'Dark puddle', rect: [38, 70, 26, 14],
        onTap: [{ do: { text: ['Something dark and thick. The smell is strongest here.', 'You retch, and your eyes water, and you keep looking anyway.'] } }],
      },
      {
        id: 'deeper', label: 'Go deeper', rect: [85, 32, 15, 48],
        onTap: [{ do: { text: 'You hold the flashlight in both hands and go deeper.', goto: 'cave_deep' } }],
      },
    ],
  },

  cave_deep: {
    id: 'cave_deep', name: 'Deeper In', ambience: 'cave', tension: 0.65, bats: true,
    sky: ['#030304', '#09090b'], ground: ['#080a08', '#020302'], horizon: 58,
    ambient: 'rgba(1,1,2,0.92)', fog: 1.5, fogColor: '120,150,60',
    layers: [
      { src: 'caverns.png', crop: [96, 100, 320, 40], y: 14, dh: 92, tint: ['#010101', '#080a08', '#1c2318'], steps: 5 },
      { src: 'caverns.png', crop: [96, 84, 320, 16], y: 0, tint: ['#010101', '#080a08', '#1c2318'], steps: 5 },
      { src: 'caverns.png', crop: [96, 140, 320, 40], y: 106, tint: ['#010101', '#080a08', '#1c2318'], steps: 5 },
    ],
    shapes: [
      // bloody handprint dragged down the wall, drag marks along the ledge
      { k: 'rect', x: 27, y: 28, w: 6, h: 6, c: '#5a0a0a', ol: '#1a0404' }, { k: 'rect', x: 28, y: 34, w: 2, h: 10, c: '#440808' },
      { k: 'rect', x: 14, y: 76, w: 58, h: 2, c: '#3a0909' }, { k: 'rect', x: 18, y: 81, w: 54, h: 2, c: '#470b0b' },
      // the shape at the end of the tunnel
      { k: 'ell', x: 70, y: 58, w: 22, h: 20, c: '#1a0e0e', hi: '#3a2a2a', ol: '#060303' },
    ],
    lights: [],
    onEnter: [{
      when: { notFlags: ['enteredDeep'] },
      do: { set: ['enteredDeep'], text: ['The tunnel narrows. The chirping gets louder, faster, like it is warning you.', 'The smell is almost solid now.'] },
    }],
    hotspots: [
      { id: 'back', label: 'Back', rect: [0, 30, 9, 48], onTap: [{ do: { goto: 'cave' } }] },
      {
        id: 'hand', label: 'Handprint', rect: [24, 26, 12, 22],
        onTap: [{ do: { text: ['A bloody handprint, smeared downward.', 'Whoever left it was sliding down the wall. Trying to hold on.'] } }],
      },
      {
        id: 'drag', label: 'Drag marks', rect: [12, 74, 62, 10],
        onTap: [{ do: { text: ['The drag marks run deeper, all the way down the tunnel.', 'Something was pulled this way. It stopped fighting before the end.'] } }],
      },
      {
        id: 'shape', label: 'Something ahead', rect: [68, 52, 26, 32],
        when: { notFlags: ['approach'] },
        onTap: [{ do: { set: ['approach'], tension: 0.9, bats: false, text: [
          'Your light catches something at the end of the tunnel.',
          'A shape. Slumped against the rock.',
          'The chirping stops. All at once.',
        ] } }],
      },
      {
        id: 'shape2', label: 'Step closer', rect: [68, 52, 26, 32],
        when: { flags: ['approach'] },
        onTap: [{ do: { set: ['sawBody'], zoom: [80, 66], goto: 'body_close' } }],
      },
    ],
  },

  body_close: {
    id: 'body_close', name: 'Marcus', ambience: 'cave', tension: 0, bats: false,
    sky: ['#0a0606', '#150b0b'], ground: ['#120a0a', '#050303'], horizon: 70,
    ambient: 'rgba(2,1,1,0.72)', fog: 0.6, fogColor: '120,150,60',
    shapes: [
      box(8, 112, 304, 64, { c: '#3a0606', hi: '#7a1616', sh: '#240404', tex: 0.08 }, 'ell'),             // pool of blood on the stone
      ...flannel(0, 34, 96, 92),                                                                          // what is left of his shirt
      box(86, 70, 190, 34, { c: '#bba797', hi: '#e2d4c4', sh: '#7e6c5e', ol: '#1a1410' }),                // forearm
      box(86, 94, 190, 6, { c: '#8a786a' }),                                                              // underside shadow
      box(256, 64, 54, 46, { c: '#bba797', hi: '#e2d4c4', sh: '#7e6c5e', ol: '#1a1410' }, 'ell'),         // hand, palm up
      ...[0, 1, 2, 3].map((i): Shape => box(296, 68 + i * 10, 26, 8, { c: '#bba797', hi: '#e2d4c4', sh: '#7e6c5e', ol: '#1a1410' })),
      // claw gouges across the forearm
      seg(112, 71, 140, 100, '#4a0808'), seg(122, 70, 150, 99, '#5a0a0a'), seg(132, 70, 160, 98, '#4a0808'),
      seg(113, 71, 141, 100, '#240404'), seg(123, 70, 151, 99, '#240404'),
      box(150, 100, 3, 9, { c: '#5a0a0a' }), box(160, 98, 2, 12, { c: '#4a0808' }),                      // drips
      // the watch: strap, glass, cracks, and the hands stopped at 3:12
      box(176, 66, 56, 40, { c: '#2a2420', hi: '#4a403a', ol: '#0a0806' }),
      box(184, 64, 40, 44, { c: '#cfd8e0', hi: '#ffffff', sh: '#8a96a2', ol: '#101418' }, 'ell'),
      box(189, 70, 30, 32, { c: '#eef3f8', ol: '#8a96a2' }, 'ell'),
      seg(204, 86, 214, 86, '#101418'), seg(204, 86, 204, 73, '#101418'), seg(205, 86, 205, 73, '#101418'),
      seg(196, 72, 212, 98, '#3a4048'), seg(199, 96, 216, 82, '#3a4048'), seg(204, 86, 197, 98, '#3a4048'),
      box(207, 90, 3, 5, { c: '#7a1010' }),
    ],
    lights: [{ x: 58, y: 48, r: 70, color: '#a05848', i: 0.85 }],
    onEnter: [{
      when: { notFlags: ['knowsMarcus'] },
      do: { set: ['knowsMarcus'], tension: 0, sfx: 'ring', text: [
        'Your light shakes across it.',
        'Something that used to be a person.',
        'Torn flannel. Red and black plaid. Dark and wet.',
        'On the wrist: a watch. Cracked glass. Stopped at 3:12.',
        'You bought him that watch. Last Christmas. He said it was too nice to wear camping.',
        you('...Marcus?'),
        "It's Marcus.",
        you('No. No, no, no, no.'),
        'Your knees give out. The scrap of his shirt is still in your pocket. The rest of him is right here.',
      ] },
    }],
    hotspots: [
      {
        id: 'marcus', label: 'Marcus', rect: [0, 20, 100, 70],
        onTap: [{ do: { text: [you("I'm sorry. I'm so sorry. I should have woken up."), 'He cannot hear you.'] } }],
      },
      {
        id: 'watch', label: 'Watch', rect: [54, 34, 17, 26],
        onTap: [{ do: { text: '3:12. The second hand is gone. Everything else is, too.' } }],
      },
      {
        id: 'leave', label: 'Leave the cave', rect: [0, 84, 28, 16],
        when: { flags: ['knowsMarcus'] },
        onTap: [{ do: { text: 'You do not remember standing up. You do not remember the tunnel. Only the light, getting brighter.', goto: 'cave_out' } }],
      },
    ],
  },

  cave_out: {
    id: 'cave_out', name: 'Outside the Cave', ambience: 'woods', tension: 0,
    sky: ['#1b2631', '#4a5b6c'], ground: ['#1d2b23', '#0a100d'], horizon: 58,
    ambient: 'rgba(3,5,8,0.5)', fog: 1, stars: false,
    layers: [
      { src: 'parallax-forest-back-trees.png', tint: ['#0a121a', '#27384a', '#5a7488'], tile: true, steps: 5 },
      { src: 'parallax-forest-middle-trees.png', tint: ['#05090c', '#0e1a20', '#1c2e36'], tile: true, steps: 3 },
    ],
    shapes: [
      { k: 'tri', x: -4, y: 26, w: 30, h: 50, c: '#3a3f44', hi: '#8a939a', sh: '#22262a', ol: '#0b0c0d', tex: 0.1 },       // the cave mouth
      { k: 'tri', x: 4, y: 44, w: 14, h: 32, c: '#000' },
      // marks leading away from the cave: a dragged smear, handprints, one boot
      { k: 'rect', x: 18, y: 76, w: 50, h: 3, c: '#3a0a0a', when: { flags: ['heardDani'] } },
      { k: 'rect', x: 24, y: 81, w: 3, h: 3, c: '#5a0a0a', when: { flags: ['heardDani'] } },
      { k: 'rect', x: 38, y: 79, w: 3, h: 3, c: '#5a0a0a', when: { flags: ['heardDani'] } },
      { k: 'rect', x: 52, y: 82, w: 3, h: 3, c: '#5a0a0a', when: { flags: ['heardDani'] } },
      { k: 'rect', x: 44, y: 84, w: 4, h: 2, c: '#120d0a', when: { flags: ['heardDani'] } },
      { k: 'rect', x: 58, y: 77, w: 3, h: 2, c: '#e0a030', hi: '#ffd070', when: { notFlags: ['gotBracelet'], flags: ['heardDani'] } },
      { k: 'rect', x: 86, y: 38, w: 12, h: 38, c: '#030504' },
    ],
    lights: [{ x: 60, y: 14, r: 80, color: '#9ab0c8', i: 0.55 }],
    onEnter: [{
      when: { notFlags: ['heardDani'] },
      do: { set: ['heardDani'], text: [
        'Cold air. Gray light. You drag in breath after breath.',
        you('He is dead. Marcus is dead.'),
      ], then: { sfx: 'shriek', scare: true, text: [
        'Behind you, a branch snaps.',
        'Then a sound. Thin. Wet. Not an animal. Not quite human, either.',
        'It rises, cracks, and stops.',
        'Something crashes away through the trees. Then silence.',
      ], then: { text: [you('Hello?! Dani?!'), 'Nothing. Only your own voice, coming back from the rocks.'] } } },
    }],
    hotspots: [
      {
        id: 'marks', label: 'Marks in the dirt', rect: [16, 70, 54, 18],
        when: { flags: ['heardDani'] },
        onTap: [{ do: { set: ['sawMarks'], text: [
          'A wide, uneven smear in the mud, as if someone hauled themselves along on their elbows.',
          'Handprints pressed into the dirt, fingers splayed. Blood, fresh enough to still shine.',
          'One boot print. Then a dragged line where the other foot should be.',
          'Whoever made these is alive. And badly, badly hurt.',
        ] } }],
      },
      {
        id: 'bracelet', label: 'Something shiny', rect: [56, 74, 7, 7],
        when: { flags: ['heardDani'], notFlags: ['gotBracelet'] },
        onTap: [{ do: { set: ['gotBracelet'], give: 'bracelet', text: ['A woven bracelet, the string snapped. Dani made one for each of you last summer.', 'She was here. She was alive.'] } }],
      },
      {
        id: 'follow', label: 'Follow the trail', rect: [84, 36, 15, 42],
        when: { flags: ['sawMarks'] },
        onTap: [{ do: { text: ['The trail leads uphill, toward the ridge where you saw the watchtower.', 'Your legs are shaking. Something hungry stirs behind your ribs.'], end: true } }],
      },
    ],
  },
};
