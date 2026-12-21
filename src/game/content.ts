import type { Combo, Item, Scene, Shape } from '../engine/types';

export const START_SCENE = 'camp';

export const items: Record<string, Item> = {
  flashlight:    { id: 'flashlight',    name: 'Flashlight',         icon: '🔦', desc: 'No batteries.' },
  batteries:     { id: 'batteries',     name: 'Batteries',          icon: '🔋', desc: 'Two AAs. Still sealed.' },
  flashlight_on: { id: 'flashlight_on', name: 'Working flashlight', icon: '💡', desc: 'A weak yellow beam.' },
  hatchet:       { id: 'hatchet',       name: 'Hatchet',            icon: '🪓', desc: 'Marcus never goes anywhere without it.' },
  scrap:         { id: 'scrap',         name: 'Torn flannel',       icon: '🧵', desc: "Marcus's shirt. It's wet." },
};

export const combos: Combo[] = [
  {
    a: 'flashlight', b: 'batteries',
    do: { take: ['flashlight', 'batteries'], give: 'flashlight_on', set: ['light'], text: 'You slot the batteries in. The beam is weak and yellow, but it holds.' },
  },
];

const you = (text: string) => ({ who: 'YOU', text });

/** A row of pine silhouettes along the horizon. */
const treeline = (y: number, h: number, color: string, hi: string, seed: number): Shape[] => {
  const out: Shape[] = [];
  for (let x = -4 + (seed % 5); x < 104; x += 7 + ((x * seed) % 4)) out.push({ k: 'pine', x, y: y - ((x * seed) % 5), w: 8, h: h + ((x * seed) % 7), c: color, hi });
  return out;
};

// All art is generated from simple shapes and lights for now, so real pixel art can replace it scene by scene.
export const scenes: Record<string, Scene> = {
  camp: {
    id: 'camp', name: 'Campsite', ambience: 'camp',
    sky: ['#070b18', '#1d2c44'], ground: ['#17231c', '#050806'], horizon: 55,
    ambient: 'rgba(2,4,9,0.7)', fog: 1, stars: true,
    shapes: [
      { k: 'ell', x: 76, y: 5, w: 5, h: 9, c: '#e8eeff' },
      ...treeline(46, 26, '#070d0b', '#12201a', 3),
      ...treeline(50, 20, '#0a1310', '#16261e', 5),
      // your tent
      { k: 'tri', x: 5, y: 36, w: 24, h: 34, c: '#6b5b3a', hi: '#a58f5c' },
      { k: 'tri', x: 14, y: 54, w: 6, h: 16, c: '#120d06' },
      // their tent: door torn open, a dark stain on the ground
      { k: 'tri', x: 35, y: 38, w: 22, h: 32, c: '#4f6247', hi: '#7f9a72' },
      { k: 'tri', x: 42, y: 54, w: 8, h: 16, c: '#030503' },
      { k: 'rect', x: 40, y: 70, w: 5, h: 2, c: '#3a0a0a' },
      // cooler
      { k: 'rect', x: 66, y: 60, w: 14, h: 13, c: '#8a2f2f', hi: '#d46a6a' },
      { k: 'rect', x: 65, y: 58, w: 16, h: 3, c: '#d8d2c4', hi: '#ffffff' },
      // cold fire pit
      { k: 'ell', x: 44, y: 76, w: 15, h: 8, c: '#181818' },
      { k: 'rect', x: 47, y: 77, w: 9, h: 2, c: '#3a2a1c' },
      { k: 'rect', x: 51, y: 77, w: 1, h: 1, c: '#7a2a10' },
      // trail into the trees
      { k: 'rect', x: 88, y: 28, w: 11, h: 44, c: '#020403' },
      { k: 'pine', x: 86, y: 22, w: 12, h: 52, c: '#030605', hi: '#0b1511' },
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
    shapes: [
      ...treeline(60, 34, '#050a08', '#0f1a15', 2),
      ...treeline(66, 40, '#030605', '#0c1511', 4),
      // drag marks
      { k: 'rect', x: 22, y: 72, w: 36, h: 2, c: '#3a0c0c' },
      { k: 'rect', x: 25, y: 77, w: 33, h: 2, c: '#4a1010' },
      // torn fabric on a branch
      { k: 'rect', x: 49, y: 38, w: 1, h: 10, c: '#1c140e' },
      { k: 'rect', x: 50, y: 40, w: 6, h: 9, c: '#a02a2a', hi: '#d05050' },
      // fallen tree, then the cave mouth once it is cleared
      { k: 'rect', x: 66, y: 56, w: 24, h: 11, c: '#3a2b1f', hi: '#6a5238', when: { notFlags: ['logCleared'] } },
      { k: 'tri', x: 72, y: 48, w: 10, h: 10, c: '#2a1f16', when: { notFlags: ['logCleared'] } },
      { k: 'tri', x: 68, y: 36, w: 24, h: 40, c: '#2a2e31', hi: '#4a5156', when: { flags: ['logCleared'] } },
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
        onTap: [{ do: { text: ['The trail narrows into a dark mouth in the rock.', 'The smell is stronger here. Your heart is pounding.', you('Marcus... Dani... please be okay.'), 'You step inside...'], end: true } }],
      },
    ],
  },
};
