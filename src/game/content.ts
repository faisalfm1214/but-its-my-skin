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
        onTap: [{ do: { text: ['The trail narrows into a dark mouth in the rock.', 'The smell is stronger here. Your heart is pounding.', you('Marcus... Dani... please be okay.'), 'You step inside...'], goto: 'cave' } }],
      },
    ],
  },

  // ───────────────────────── THE CAVE ─────────────────────────
  cave: {
    id: 'cave', name: 'The Cave', ambience: 'cave', tension: 0.3, bats: true,
    sky: ['#040506', '#0c0e10'], ground: ['#18181b', '#040405'], horizon: 60,
    ambient: 'rgba(1,2,3,0.88)', fog: 1.2, fogColor: '120,150,60',
    shapes: [
      { k: 'rect', x: 0, y: 0, w: 100, h: 14, c: '#08090a' },
      ...[4, 13, 22, 31, 40, 52, 61, 70, 79, 90].map((x, i): Shape => ({ k: 'stal', x, y: 8, w: 5 + (i % 3) * 2, h: 10 + (i % 4) * 4, c: '#0d0e10', hi: '#1c1f22' })),
      // bats hanging from the ceiling
      ...[24, 29, 35, 47, 55, 63, 74].map((x, i): Shape => ({ k: 'stal', x, y: 17 + (i % 3) * 3, w: 2, h: 4, c: '#1a1318' })),
      { k: 'rect', x: 0, y: 14, w: 7, h: 56, c: '#0a0b0c' },
      { k: 'rect', x: 93, y: 14, w: 7, h: 56, c: '#0a0b0c' },
      // gouges in the wall, too high to be human
      { k: 'rect', x: 8, y: 26, w: 1, h: 22, c: '#3a3d40' }, { k: 'rect', x: 10, y: 24, w: 1, h: 24, c: '#3a3d40' },
      { k: 'rect', x: 12, y: 27, w: 1, h: 21, c: '#3a3d40' }, { k: 'rect', x: 14, y: 25, w: 1, h: 23, c: '#3a3d40' },
      // the dark puddle
      { k: 'ell', x: 40, y: 74, w: 22, h: 8, c: '#2a0707', hi: '#5a1010' },
      { k: 'rect', x: 66, y: 80, w: 6, h: 1, c: '#2a0707' },
      // the way deeper
      { k: 'tri', x: 86, y: 34, w: 14, h: 44, c: '#000' },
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
    sky: ['#030304', '#09090b'], ground: ['#141417', '#030304'], horizon: 58,
    ambient: 'rgba(1,1,2,0.92)', fog: 1.5, fogColor: '120,150,60',
    shapes: [
      { k: 'rect', x: 0, y: 0, w: 100, h: 16, c: '#060607' },
      ...[6, 18, 30, 44, 58, 72, 86].map((x, i): Shape => ({ k: 'stal', x, y: 10, w: 6 + (i % 2) * 3, h: 14 + (i % 3) * 5, c: '#0b0b0d', hi: '#1a1c1f' })),
      { k: 'rect', x: 0, y: 16, w: 12, h: 54, c: '#08080a' },
      { k: 'rect', x: 88, y: 16, w: 12, h: 54, c: '#08080a' },
      // bloody handprint dragged down the wall
      { k: 'rect', x: 27, y: 28, w: 6, h: 6, c: '#4a0808' }, { k: 'rect', x: 28, y: 34, w: 2, h: 12, c: '#380606' },
      // drag marks along the floor
      { k: 'rect', x: 14, y: 76, w: 58, h: 2, c: '#2a0707' }, { k: 'rect', x: 18, y: 81, w: 54, h: 2, c: '#350909' },
      // the shape at the end of the tunnel
      { k: 'ell', x: 70, y: 56, w: 22, h: 24, c: '#150b0b', hi: '#2a1a1a' },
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
      { k: 'ell', x: 4, y: 60, w: 92, h: 34, c: '#3a0606', hi: '#6a1212' },            // pool of blood
      // legs and boots, one bent wrong
      { k: 'rect', x: 62, y: 62, w: 26, h: 9, c: '#2a3548', hi: '#3c4c66' },
      { k: 'rect', x: 80, y: 70, w: 14, h: 8, c: '#2a3548' },
      { k: 'rect', x: 88, y: 60, w: 9, h: 9, c: '#1a1410' }, { k: 'rect', x: 92, y: 76, w: 7, h: 7, c: '#1a1410' },
      // torso in torn red-and-black flannel
      { k: 'ell', x: 28, y: 46, w: 40, h: 28, c: '#7a1c1c', hi: '#a82a2a' },
      { k: 'rect', x: 34, y: 48, w: 3, h: 24, c: '#1a0808' }, { k: 'rect', x: 46, y: 48, w: 3, h: 24, c: '#1a0808' }, { k: 'rect', x: 58, y: 49, w: 3, h: 22, c: '#1a0808' },
      { k: 'rect', x: 32, y: 56, w: 32, h: 3, c: '#1a0808' }, { k: 'rect', x: 33, y: 65, w: 30, h: 3, c: '#1a0808' },
      { k: 'tri', x: 40, y: 52, w: 12, h: 14, c: '#1c0404' }, { k: 'tri', x: 54, y: 58, w: 8, h: 10, c: '#240606' },    // torn open
      // head, turned away, hair matted dark
      { k: 'ell', x: 12, y: 46, w: 18, h: 20, c: '#6a5448', hi: '#8a7060' },
      { k: 'ell', x: 11, y: 44, w: 19, h: 10, c: '#1a120e' },
      { k: 'rect', x: 14, y: 58, w: 9, h: 5, c: '#3a0a0a' },
      // the arm flung toward you: sleeve, pale hand, and the watch
      { k: 'rect', x: 26, y: 34, w: 26, h: 7, c: '#7a1c1c', hi: '#a82a2a' },
      { k: 'ell', x: 52, y: 31, w: 10, h: 9, c: '#b9a79a', hi: '#e0d0c4' },
      { k: 'rect', x: 47, y: 34, w: 5, h: 6, c: '#cfd8e0', hi: '#ffffff' },
      // the other arm, tucked under
      { k: 'rect', x: 22, y: 70, w: 24, h: 6, c: '#5a1414' },
    ],
    lights: [{ x: 48, y: 52, r: 62, color: '#a05848', i: 0.8 }],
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
        id: 'marcus', label: 'Marcus', rect: [8, 30, 90, 54],
        onTap: [{ do: { text: [you("I'm sorry. I'm so sorry. I should have woken up."), 'He cannot hear you.'] } }],
      },
      {
        id: 'watch', label: 'Watch', rect: [45, 30, 9, 13],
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
    shapes: [
      ...treeline(50, 28, '#0a1210', '#1c2d25', 6),
      ...treeline(56, 24, '#070c0a', '#16241d', 8),
      { k: 'tri', x: -4, y: 26, w: 30, h: 50, c: '#2a2e31', hi: '#4a5156' },       // the cave mouth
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
