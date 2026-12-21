import type { Combo, Effect, Item, Rule, Scene, Shape } from '../engine/types';

/** The pre-camping story: a talk on the couch, packing at home, and the drive up. */

// ───────── helpers (shapes are authored in canvas pixels, 320x180) ─────────
const X = (px: number): number => px / 3.2;
const Y = (py: number): number => py / 1.8;
type Style = Omit<Shape, 'k' | 'x' | 'y' | 'w' | 'h'>;
const box = (px: number, py: number, pw: number, ph: number, st: Style, k: Shape['k'] = 'rect'): Shape =>
  ({ k, x: X(px), y: Y(py), w: X(pw), h: Y(ph), ...st });
const seg = (x0: number, y0: number, x1: number, y1: number, c: string): Shape =>
  ({ k: 'line', x: X(x0), y: Y(y0), w: X(x1 - x0), h: Y(y1 - y0), c });

const M = (text: string) => ({ who: 'MARCUS', text });
const D = (text: string) => ({ who: 'DANI', text });
const you = (text: string) => ({ who: 'YOU', text });

// ───────── items ─────────
export const prologueItems: Record<string, Item> = {
  sleeping_bag: { id: 'sleeping_bag', name: 'Sleeping bag', icon: '🛏️', desc: 'It smells like every trip you have ever taken.' },
  jacket:       { id: 'jacket',       name: 'Warm jacket',  icon: '🧥', desc: 'The nights up there get cold.' },
  trailmix:     { id: 'trailmix',     name: 'Trail mix',    icon: '🥜', desc: "Dani's favourite: too many chocolate bits." },
  photo:        { id: 'photo',        name: 'Photo',        icon: '🖼️', desc: 'The three of you at the lake.' },
};
export const prologueCombos: Combo[] = [];

// ───────── packing ─────────
const REQUIRED = ['sleeping_bag', 'flashlight_on', 'jacket', 'trailmix', 'photo'];
const pack = (id: string, line: string): Rule[] => [
  {
    when: { flags: REQUIRED.filter((r) => r !== id).map((r) => `packed_${r}`) },
    do: { take: [id], set: [`packed_${id}`, 'ready'], text: [line, "That's everything.", 'Outside, a car horn: two short beeps.', M("You coming, or are we camping in your driveway?")] },
  },
  { do: { take: [id], set: [`packed_${id}`], text: line } },
];

// ───────── the drive ─────────
const ROAD_SCARE: Effect = {
  text: [
    D('Huh. No bars. Not even one.'),
    M('Told you. Off the grid. Just us and the trees.'),
    'The sun slides behind the ridge. The dashboard glows blue in the dusk.',
  ],
  then: {
    sfx: 'static',
    text: ['The radio hisses on by itself, a thin crawl of static.', M('That is... weird. I turned that off.'), D('Marcus...')],
    then: {
      sfx: 'brake', scare: true, set: ['roadThing', 'stopped'], text: [M('HOLD ON-')],
      then: {
        text: [
          'The tyres scream. Everything lurches forward. The seatbelt bites into your chest.',
          'Silence. The engine ticks.',
          'In the headlights, in the middle of the road: something tall and pale, standing perfectly still.',
        ],
        then: {
          clear: ['roadThing'],
          text: [
            'You blink. The road is empty.',
            D('Was that... a deer?'),
            M('Deer do not stand like that.'),
            D('...It was a deer.'),
            M('Yeah. Sure. A deer.'),
            'Nobody laughs. Marcus checks the mirror, then the road, then puts the car back in gear.',
            'You keep looking back at the spot until the trees swallow it. For a second you were sure it had antlers.',
            'For a second you were sure it was looking at you.',
          ],
          then: {
            clear: ['stopped'],
            text: ['By the time you reach the ridge, the last of the light is gone.'],
            then: { reset: true, goto: 'arrival' },
          },
        },
      },
    },
  },
};

const marcusTalk: Effect = {
  text: [
    M('Okay. Real question. Why do you get that look every time we pass a treeline? Like you are going home.'),
    you('Because I am, kind of. It is the only place my head goes quiet.'),
    M('That is the most you have said all week.'),
    M('Hey. Still ticking.'),
    'He taps the watch on his wrist without taking his eyes off the road.',
    M('Told you it was too nice for camping.'),
    you('That is exactly why I bought it.'),
    M('...You are a good friend. You know that?'),
  ],
};
const daniTalk: Effect = {
  text: [
    D('Okay, last chance to back out. I read about this place last night.'),
    M('No scary stories.'),
    D('The locals call it Hungry Ridge. Apparently, back when the winters up there got really bad, people would...'),
    M('Nope. Nope. No stories.'),
    D('I did not even say anything.'),
    M('You were about to say something with a lot of teeth in it.'),
    D('Fine. Fine! Here.'),
    'She turns around and presses a handful of trail mix into your palm. All the chocolate bits.',
    D('Eat. You get weird when you are hungry.'),
  ],
};

// ───────── scenes ─────────
export const prologueScenes: Record<string, Scene> = {
  // Thursday night: the couch
  livingroom: {
    id: 'livingroom', name: 'Marcus\u2019s Place', ambience: 'house',
    sky: ['#26192a', '#43304a'], ground: ['#3a2818', '#160e07'], horizon: 70,
    ambient: 'rgba(4,3,8,0.12)', fog: 0,
    layers: [{ src: 'own/the_house.png' }],
    shapes: [],
    lights: [{ x: 52, y: 64, r: 30, color: '#ff8a30', i: 0.5, kind: 'fire' }],
    onEnter: [{
      when: { notFlags: ['talked'] },
      do: {
        text: [
          'Thursday night. Marcus\u2019s couch. A half-eaten pizza on the table, and the same argument you have been having for three weeks.',
          M('Okay. Final offer. Two nights up at Pinewood Ridge. No phones, no work, no excuses.'),
          D('No phones? You have checked yours four times since I sat down.'),
          M('Five. But it is a sacrifice I am willing to make.'),
          D('And "Pinewood Ridge" is where, exactly?'),
          M('Past the old logging road. One trail, one creek, zero cell service.'),
          D('So if something happens to us, nobody knows.'),
          M('Nobody knows for days. Very romantic.'),
          'They both look at you. Waiting, the way they always do when they already know your answer.',
          you('I am in.'),
          D('That was fast.'),
          you('The woods are the one place I have ever felt... quiet. When things got loud at home, I used to walk out to the treeline and just breathe.'),
          you('Nothing out there asks anything of me. It is the only place my head goes still.'),
          M('Yeah. I remember. You would vanish for hours and come back like a different person.'),
          you('A calmer one, hopefully.'),
          M('The best one.'),
          D('Okay, okay, we get it, you love trees. But I am bringing the good marshmallows, and Marcus is not allowed anywhere near the fire.'),
          M('I am an excellent fire starter.'),
          D('You set a tent on fire.'),
          M('One time. And the tent was already compromised.'),
          D('Hold on, before I forget.'),
          'She digs through her bag and pulls out three woven bracelets, thread braided tight.',
          D('I made these. One each. Do not be weird about it.'),
          M('Too late. I am already being weird about it.'),
          'Marcus ties his on beside the watch you gave him last Christmas.',
          M('I wore it. Even though it is way too nice for camping.'),
          you('That is why I bought it.'),
          'Dani is already knotting yours around your wrist. It is a little crooked. You like it that way.',
          M('Saturday. Three o\u2019clock. I am driving.'),
          D('Your car makes that noise.'),
          M('It is a charming noise.'),
          'For the first time in a long while, you cannot wait for what comes next.',
        ],
        then: { set: ['talked'], card: 'Saturday', goto: 'house' },
      },
    }],
    hotspots: [],
  },

  // Saturday: packing
  house: {
    id: 'house', name: 'Home', ambience: 'house',
    sky: ['#b8a78f', '#d6c6ae'], ground: ['#7a5a3a', '#46301e'], horizon: 72,
    ambient: 'rgba(10,8,6,0.22)', fog: 0,
    shapes: [
      // window
      box(132, 22, 56, 50, { c: '#5a4430', ol: '#1a1008' }), box(136, 26, 48, 42, { c: '#9fd0f0', hi: '#d0ecff' }), box(158, 26, 2, 42, { c: '#5a4430' }),
      box(150, 32, 8, 8, { c: '#fff4c8' }, 'ell'),
      // closet
      box(10, 34, 54, 96, { c: '#6a5a4a', hi: '#8a7a68', sh: '#46382c', ol: '#1a120c', tex: 0.03 }), box(36, 36, 2, 92, { c: '#2a1e14' }),
      box(30, 82, 3, 8, { c: '#d8c070' }), box(41, 82, 3, 8, { c: '#d8c070' }),
      // shelf, desk
      box(78, 54, 52, 3, { c: '#5a4028', hi: '#8a6a44', ol: '#1a1008' }),
      box(84, 46, 20, 6, { c: '#3a3d44', hi: '#6a6e78', ol: '#0a0a0c' }), box(104, 44, 6, 10, { c: '#8a8d94', hi: '#d0d4dc', ol: '#0a0a0c' }),  // flashlight
      box(112, 38, 16, 14, { c: '#3a2a1c', ol: '#0e0804' }), box(114, 40, 12, 10, { c: '#a8c8a0' }), box(117, 44, 2, 3, { c: '#d06050' }), box(121, 43, 2, 4, { c: '#4a6aa0' }), box(124, 44, 2, 3, { c: '#e0c050' }), // photo
      box(70, 80, 64, 5, { c: '#7a5a38', hi: '#a07c50', ol: '#1a1008' }), box(74, 85, 56, 18, { c: '#5a4028', sh: '#3a2814', ol: '#1a1008' }), box(96, 92, 12, 3, { c: '#d8c070' }),
      box(74, 103, 4, 26, { c: '#5a4028' }), box(126, 103, 4, 26, { c: '#5a4028' }),
      // backpack
      box(134, 118, 48, 38, { c: '#a03a30', hi: '#d0645a', sh: '#6a221c', ol: '#220a08', tex: 0.03 }, 'ell'),
      box(138, 112, 40, 18, { c: '#8a2e26', hi: '#b84a40', ol: '#220a08' }, 'ell'), box(146, 134, 28, 14, { c: '#7a2820', ol: '#220a08' }),
      box(156, 124, 8, 4, { c: '#d8c070', ol: '#4a3a10' }),
      // jacket on its hook
      box(196, 34, 32, 3, { c: '#2a1c12', ol: '#0a0604' }), box(200, 37, 24, 44, { c: '#3a5a6a', hi: '#5a8a9a', sh: '#24404c', ol: '#0e1c24', tex: 0.04 }, 'ell'),
      // kitchen counter and the trail mix
      box(194, 100, 62, 6, { c: '#9a9aa2', hi: '#d0d0d8', ol: '#2a2a30' }), box(194, 106, 62, 30, { c: '#5a4a3a', sh: '#3a2e22', ol: '#1a120c' }),
      box(212, 84, 16, 16, { c: '#d0a050', hi: '#f0c878', sh: '#a07830', ol: '#3a2808' }), box(215, 88, 10, 6, { c: '#e8e0c0' }),
      // front door
      box(262, 34, 48, 100, { c: '#7a5a3a', hi: '#a07a50', sh: '#4a3420', ol: '#1a1008', tex: 0.03 }),
      box(268, 42, 36, 36, { c: '#6a4c30', sh: '#4a3420', ol: '#1a1008' }), box(268, 84, 36, 42, { c: '#6a4c30', sh: '#4a3420', ol: '#1a1008' }),
      box(270, 86, 5, 5, { c: '#e0cc80', hi: '#fff0a8', ol: '#4a3a10' }, 'ell'),
    ],
    lights: [{ x: 50, y: 28, r: 90, color: '#fff0d0', i: 0.8 }],
    onEnter: [{
      when: { notFlags: ['packIntro'] },
      do: { set: ['packIntro'], text: [
        'Saturday, a little after noon. Marcus will be here at three.',
        'Two nights in the woods fit in one bag. Mostly.',
        'A sleeping bag. A light. Something warm. Something to eat. Something to remember it by.',
      ] },
    }],
    hotspots: [
      {
        id: 'closet', label: 'Closet', rect: [3, 19, 17, 54],
        onTap: [
          { when: { notHas: ['sleeping_bag'], notFlags: ['packed_sleeping_bag', 'gotBag'] }, do: { set: ['gotBag'], give: 'sleeping_bag', text: ['Your old sleeping bag, rolled tight at the back.', 'It smells like woodsmoke and cedar. It smells like every good weekend you have ever had.'] } },
          { do: { text: 'Coats, boots, a tent bag you will not need. Dani is bringing the big tent.' } },
        ],
      },
      {
        id: 'flashlight', label: 'Flashlight', rect: [25, 22, 10, 8],
        onTap: [
          { when: { notHas: ['flashlight', 'flashlight_on'], notFlags: ['gotLight', 'packed_flashlight_on'] }, do: { set: ['gotLight'], give: 'flashlight', text: 'Your dad\u2019s old steel flashlight. Heavy. It has never once let you down, as long as it has batteries.' } },
          { do: { text: 'The empty shelf where the flashlight used to be.' } },
        ],
      },
      {
        id: 'photo', label: 'Photo', rect: [34, 20, 7, 10],
        onTap: [
          { when: { notFlags: ['gotPhoto', 'packed_photo'] }, do: { set: ['gotPhoto'], give: 'photo', text: [
            'The three of you at the lake last summer. Dani, mid-laugh. Marcus, holding a fish he swears was bigger.',
            'And you, in the middle, actually smiling.',
          ] } },
          { do: { text: 'A rectangle of clean wood where the photo used to stand.' } },
        ],
      },
      {
        id: 'drawer', label: 'Desk drawer', rect: [23, 46, 19, 10],
        onTap: [
          { when: { notFlags: ['gotBatteries', 'packed_flashlight_on'] }, do: { set: ['gotBatteries'], give: 'batteries', text: 'Spare batteries. Still sealed. You always keep a pack in here, for exactly this.' } },
          { do: { text: 'Pens, tape, a dead phone charger.' } },
        ],
      },
      {
        id: 'jacket', label: 'Jacket', rect: [62, 20, 8, 25],
        onTap: [
          { when: { notFlags: ['gotJacket', 'packed_jacket'] }, do: { set: ['gotJacket'], give: 'jacket', text: 'Your warm jacket. The nights up on the ridge get cold, even in summer.' } },
          { do: { text: 'The empty hook.' } },
        ],
      },
      {
        id: 'trailmix', label: 'Trail mix', rect: [64, 46, 8, 10],
        onTap: [
          { when: { notFlags: ['gotMix', 'packed_trailmix'] }, do: { set: ['gotMix'], give: 'trailmix', text: 'Dani\u2019s favourite: the one with far too many chocolate bits. You bought two bags and will never tell her which one is yours.' } },
          { do: { text: 'A bare spot on the counter.' } },
        ],
      },
      {
        id: 'backpack', label: 'Backpack', rect: [42, 62, 16, 22],
        onTap: [
          { when: { flags: ['ready'] }, do: { text: 'Packed and zipped. Ready.' } },
          { do: { text: 'Your pack, open and waiting. Use things on it to pack them.' } },
        ],
        onUse: {
          sleeping_bag: pack('sleeping_bag', 'You squash the sleeping bag in until the zip protests.'),
          flashlight_on: pack('flashlight_on', 'You test the beam against the wall one last time. Twice. You always do. Then it goes into the top pocket.'),
          flashlight: [{ do: { text: 'A flashlight is no good dead. It needs batteries first.' } }],
          batteries: [{ do: { text: 'The batteries go in the flashlight, not in the bag.' } }],
          jacket: pack('jacket', 'The jacket goes on top, where you can grab it fast.'),
          trailmix: pack('trailmix', 'Both bags of trail mix. Dani will not notice which is which.'),
          photo: pack('photo', 'You slide the photo into the inside pocket, flat, where nothing can crease it.'),
        },
      },
      {
        id: 'door', label: 'Front door', rect: [82, 19, 15, 56],
        onTap: [
          { when: { flags: ['ready'] }, do: { text: ['You shoulder the pack and lock up behind you.', 'You do not look back. There is no reason to.'], reset: true, card: 'Saturday, 3:12 PM', goto: 'car' } },
          { do: { text: 'Not yet. You will forget something. You always do.' } },
        ],
      },
    ],
  },

  // Night: the first camp, before everything goes wrong
  arrival: {
    id: 'arrival', name: 'Pinewood Ridge', ambience: 'camp',
    sky: ['#070b18', '#1d2c44'], ground: ['#17231c', '#050806'], horizon: 70,
    ambient: 'rgba(2,3,8,0.1)', fog: 0,
    layers: [{ src: 'own/campsite.png' }],
    shapes: [],
    lights: [{ x: 57, y: 83, r: 28, color: '#ff8a30', i: 0.5, kind: 'fire' }],
    onEnter: [{
      do: { text: [
        'You pitch the tents by headlamp, then drag the logs around a fire Marcus swears he started himself.',
        M('See? Excellent fire starter.'),
        D('You used half a bottle of lighter fluid.'),
        M('And look how well it worked.'),
        'The flames settle. The woods hold their breath around you.',
        D('Okay. Admit it. This was a good idea.'),
        you('The best one.'),
        'Dani stops laughing first. She is looking past the firelight, into the trees.',
        D('...Did you hear that?'),
        M('Squirrel.'),
        D('That was not a squirrel.'),
        M('Then it is a very big squirrel, and it can have my marshmallows.'),
        'You laugh. You all laugh. It is the last time.',
        'You crawl into your sleeping bag with the smell of woodsmoke in your hair, and for the first time in months, you fall asleep at once.',
      ], then: { reset: true, card: 'The next morning', goto: 'camp' } },
    }],
    hotspots: [],
  },

  // The drive: you sit in the middle of the back seat.
  car: {
    id: 'car', name: 'The Road', ambience: 'car',
    sky: ['#1a1428', '#e8844a'], ground: ['#0e1410', '#050806'], horizon: 46,
    ambient: 'rgba(4,6,14,0.1)', fog: 0,
    layers: [{ src: 'own/back_seat.png' }],
    shapes: [
      // the thing in the road, only while the scare is on
      ...[
        box(156, 52, 8, 26, { c: '#c8cbc0', hi: '#eef0e6', sh: '#8a8e84', ol: '#2a2c28' }),
        box(152, 54, 3, 22, { c: '#b8bbb0', ol: '#2a2c28' }), box(165, 54, 3, 22, { c: '#b8bbb0', ol: '#2a2c28' }),
        box(156, 41, 9, 12, { c: '#d0d3c8', hi: '#ffffff', sh: '#8a8e84', ol: '#2a2c28' }, 'ell'),
        box(157, 77, 2, 8, { c: '#a8aba0' }), box(161, 77, 2, 8, { c: '#a8aba0' }),
        seg(157, 43, 149, 30, '#c8cbc0'), seg(149, 30, 145, 32, '#c8cbc0'), seg(153, 36, 148, 36, '#c8cbc0'),
        seg(164, 43, 172, 30, '#c8cbc0'), seg(172, 30, 176, 32, '#c8cbc0'), seg(168, 36, 173, 36, '#c8cbc0'),
      ].map((sh): Shape => ({ ...sh, when: { flags: ['roadThing'] } })),
    ],
    lights: [{ x: 50, y: 70, r: 30, color: '#fff0c0', i: 0.35 }],
    onEnter: [{
      when: { notFlags: ['carIntro'] },
      do: { set: ['carIntro'], text: [
        'You climb in the back, in the middle, where you can see everything.',
        'Marcus drives. Dani has already claimed the passenger seat and the snacks.',
        'The road narrows. The trees close in.',
      ] },
    }],
    hotspots: [
      {
        id: 'marcus', label: 'Marcus', rect: [19, 32, 19, 40],
        onTap: [
          { when: { flags: ['talkedM', 'talkedD'] }, do: ROAD_SCARE },
          { when: { flags: ['talkedD'], notFlags: ['talkedM'] }, do: { ...marcusTalk, set: ['talkedM'], then: ROAD_SCARE } },
          { when: { notFlags: ['talkedM'] }, do: { ...marcusTalk, set: ['talkedM'] } },
          { do: { text: M('Eyes on the road? Eyes on the road. I know.') } },
        ],
      },
      {
        id: 'dani', label: 'Dani', rect: [63, 32, 20, 40],
        onTap: [
          { when: { flags: ['talkedM', 'talkedD'] }, do: ROAD_SCARE },
          { when: { flags: ['talkedM'], notFlags: ['talkedD'] }, do: { ...daniTalk, set: ['talkedD'], then: ROAD_SCARE } },
          { when: { notFlags: ['talkedD'] }, do: { ...daniTalk, set: ['talkedD'] } },
          { do: { text: D('Do not look at me like that. I told you, I am not telling the story.') } },
        ],
      },
      {
        id: 'radio', label: 'Radio', rect: [43, 60, 14, 12],
        onTap: [{ do: { text: ['A country station, fading in and out between pines.', D('Leave it. It is perfect.')] } }],
      },
      {
        id: 'windshield', label: 'The road', rect: [34, 16, 32, 30],
        onTap: [{ do: { text: ['Pines, and more pines. The light has gone amber and long.', 'The yellow line unspools beneath you, one dash at a time.'] } }],
      },
    ],
  },
};
