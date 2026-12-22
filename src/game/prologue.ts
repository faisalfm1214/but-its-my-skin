import type { Combo, Effect, Hotspot, Item, Layer, Scene } from '../engine/types';

/** The pre-camping story: a talk on the couch, packing at home, and the drive up. */

const M = (text: string) => ({ who: 'MARCUS', text });
const D = (text: string) => ({ who: 'DANI', text });
const you = (text: string) => ({ who: 'YOU', text });

// ───────── items ─────────
export const prologueItems: Record<string, Item> = {};
export const prologueCombos: Combo[] = [];

// ───────── packing ─────────
// x, y, w, h in canvas pixels, from the supplied art; sprites sit on the bedroom picture until packed.
const PACK: { id: string; label: string; r: [number, number, number, number]; line: string }[] = [
  { id: 'flashlight', label: 'Flashlight', r: [62, 111, 21, 12], line: 'Your dad\u2019s steel flashlight. You slot in fresh batteries and test the beam against the wall. Twice. Then it goes in the top pocket.' },
  { id: 'map', label: 'Map', r: [92, 116, 27, 18], line: 'A paper map of Pinewood Ridge. No signal up there, so paper it is. Marcus circled the creek in red.' },
  { id: 'first_aid_kit', label: 'First aid kit', r: [126, 103, 21, 18], line: 'The first aid kit. Dani says you pack it like someone expecting a war. You say better that than a bad day.' },
  { id: 'rope', label: 'Rope', r: [40, 128, 28, 17], line: 'A coil of rope. You will probably only use it to hang a food bag. Probably.' },
  { id: 'water_bottle', label: 'Water bottle', r: [222, 82, 11, 24], line: 'Water, filled to the brim.' },
  { id: 'matches', label: 'Matches', r: [238, 93, 16, 13], line: 'Waterproof matches. Marcus claims he does not need them. Marcus is wrong.' },
  { id: 'sleeping_bag', label: 'Sleeping bag', r: [86, 156, 29, 18], line: 'You roll the sleeping bag tight and squash it in until the zip protests. It smells like every good weekend you have ever had.' },
];
const packedAll = PACK.map((i) => `packed_${i.id}`);
const packHotspots = PACK.map((it): Hotspot => ({
  id: it.id, label: it.label,
  rect: [it.r[0] / 3.2 - 1, it.r[1] / 1.8 - 1.5, it.r[2] / 3.2 + 2, it.r[3] / 1.8 + 3],
  when: { notFlags: [`packed_${it.id}`] },
  onTap: [
    {
      when: { flags: packedAll.filter((f) => f !== `packed_${it.id}`) },
      do: { set: [`packed_${it.id}`, 'ready'], text: [it.line, "That's everything.", 'Outside, a car horn: two short beeps.', M('You coming, or are we camping in your driveway?')] },
    },
    { do: { set: [`packed_${it.id}`], text: it.line } },
  ],
}));
const packLayers = PACK.map((it): Layer => ({ src: `own/items/${it.id}.png`, x: it.r[0], y: it.r[1], when: { notFlags: [`packed_${it.id}`] } }));

// ───────── the drive ─────────
const ROAD_SCARE: Effect = {
  text: [
    D('Huh. No bars. Not even one.'),
    M('Told you. Off the grid. Just us and the trees.'),
    'The sun slides behind the ridge. The dashboard glows blue in the dusk.',
  ],
  then: {
    sfx: 'static', set: ['dark'],
    text: ['The radio hisses on by itself, a thin crawl of static.', 'The light drains out of the sky all at once.', M('That is... weird. I turned that off.'), D('Marcus...')],
    then: {
      sfx: 'brake', scare: true, flash: ['cross', 1300], text: [M('HOLD ON-')],
      then: {
        text: [
          'The tyres scream. Everything lurches forward. The seatbelt bites into your chest.',
          'Silence. The engine ticks.',
          'Something crossed in front of the headlights. Too tall. Too many angles. A rack of antlers like dead branches, and a single red eye that turned to look at you.',
          M('What was that?'),
          D('A deer. It was a deer.'),
          M('Deer do not stand on two legs.'),
          D('It was a deer, Marcus. Drive.'),
          'Nobody laughs. Marcus checks the mirror, then the road, then puts the car back in gear.',
          'You keep looking back at the spot until the trees swallow it.',
        ],
        then: {
          clear: ['dark'],
          text: ['By the time you reach the ridge, the last of the light is gone.'],
          then: { reset: true, goto: 'arrival' },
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
    sky: ['#26192a', '#43304a'], ground: ['#3a2818', '#160e07'], horizon: 70,
    ambient: 'rgba(4,3,8,0.03)', fog: 0,
    layers: [{ src: 'own/pack_for_the_trip.png' }, ...packLayers],
    shapes: [],
    lights: [{ x: 83, y: 52, r: 20, color: '#ffc070', i: 0.35 }],
    onEnter: [{
      when: { notFlags: ['packIntro'] },
      do: { set: ['packIntro'], text: [
        'Saturday. Marcus will be here soon.',
        'Two nights in the woods fit in one bag. Mostly.',
        'Gear is scattered across the bedroom. Tap each thing to pack it.',
      ] },
    }],
    hotspots: [
      ...packHotspots,
      {
        id: 'backpack', label: 'Backpack', rect: [58, 68, 12, 25],
        onTap: [
          { when: { flags: ['ready'] }, do: { text: 'Packed and zipped. Ready.' } },
          { do: { text: 'Your pack, open and waiting. Tap the gear around the room to load it.' } },
        ],
      },
      {
        id: 'door', label: 'Front door', rect: [86, 18, 13, 54],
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
    layers: [
      { src: 'own/back_seat.png' },
      { src: 'own/dark_road.png', when: { flags: ['dark'] } },
      { src: 'own/dark_road.png', frames: Array.from({ length: 14 }, (_, i) => `own/crawl/${String(i).padStart(2, '0')}.png`), ms: 80, when: { flags: ['cross'] } },
    ],
    shapes: [],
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
