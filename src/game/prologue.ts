import type { Combo, Effect, Hotspot, Item, Layer, Line, Rule, Scene } from '../engine/types';

/** Scenes 1-4 (see STORY.md): the couch, packing, the drive, and the thing on the road. */

export const M = (text: string) => ({ who: 'MARCUS', text });
export const D = (text: string) => ({ who: 'DANI', text });
export const you = (text: string) => ({ who: 'YOU', text });
/** An inner thought. Sincere: he is never knowingly lying. */
export const think = (text: string) => ({ who: '*', text });
/** The other voice: cold, clipped, lowercase. He never knows it is not his own. */
export const other = (text: string) => ({ who: '!', text });

/**
 * Lines that cycle on repeat taps, using counter flags `<key>0`, `<key>1`... (no engine support needed).
 * The first line shows the first time these rules are reached; the last one repeats forever.
 * `base` is an extra condition (flags / notFlags) every rule needs.
 */
export const cycle = (key: string, lines: (Line | Line[])[], base: { flags?: string[]; notFlags?: string[] } = {}): Rule[] =>
  lines.map((text, i): Rule => {
    const last = i === lines.length - 1;
    const flags = [...(base.flags ?? []), ...(i > 0 ? [`${key}${i - 1}`] : [])];
    const notFlags = [...(base.notFlags ?? []), ...(last ? [] : [`${key}${i}`])];
    const when = { ...(flags.length ? { flags } : {}), ...(notFlags.length ? { notFlags } : {}) };
    return { ...(Object.keys(when).length ? { when } : {}), do: { text, ...(last ? {} : { set: [`${key}${i}`] }) } };
  });

/** What the nose or ears pick up. Three tiers: the more the player has sensed, the more the other voice leaks in. */
export const sense = (calm: Line[], uneasy: Line[], slipping: Line[]): Rule[] => [
  { when: { flags: ['voice2'] }, do: { text: slipping } },
  { when: { flags: ['voice'] }, do: { text: uneasy } },
  { do: { text: calm } },
];

// ───────── items ─────────
export const prologueItems: Record<string, Item> = {
  flashlight: { id: 'flashlight', name: 'Flashlight', icon: '🔦', desc: 'Your dad\u2019s steel flashlight. Heavy. It has never let you down.' },
  map:        { id: 'map',        name: 'Map',        icon: '🗺️', desc: 'Pinewood Ridge. Marcus circled the creek in red.' },
};
export const prologueCombos: Combo[] = [];

// ───────── 2. packing ─────────
// x, y, w, h in canvas pixels, from the supplied art; sprites sit on the bedroom picture until packed.
// There is no food to pack. That is a clue.
const PACK: { id: string; label: string; r: [number, number, number, number]; line: string; give?: string }[] = [
  { id: 'flashlight', label: 'Flashlight', r: [62, 111, 21, 12], give: 'flashlight', line: 'Your dad\u2019s steel flashlight. Fresh batteries. You test the beam against the wall. Twice. Then it goes in the top pocket.' },
  { id: 'map', label: 'Map', r: [92, 116, 27, 18], give: 'map', line: 'A paper map of Pinewood Ridge. No signal up there, so paper it is. Marcus circled the creek in red.' },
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
      do: {
        set: [`packed_${it.id}`, 'ready'], give: it.give,
        text: [it.line, think('That is everything. I will eat later.'), 'Outside, a car horn: two short beeps.', M('You coming, or are we camping in your driveway?')],
      },
    },
    { do: { set: [`packed_${it.id}`], give: it.give, text: it.line } },
  ],
}));
const packLayers = PACK.map((it): Layer => ({ src: `own/items/${it.id}.png`, x: it.r[0], y: it.r[1], when: { notFlags: [`packed_${it.id}`] } }));

// ───────── 3 and 4. the drive ─────────
const ROAD_SCARE: Effect = {
  text: [
    D('Huh. No bars. Not even one.'),
    M('Told you. Off the grid. Just us and the trees.'),
    'The sun slides behind the ridge. The dashboard glows blue in the dusk.',
  ],
  then: {
    sfx: 'static', set: ['dark'],
    text: ['The radio hisses on by itself, a thin crawl of static.', 'The light drains out of the sky all at once.'],
    then: {
      scare: true, flash: ['cross', 1300],
      text: [you('Stop\u2014!')],
      then: {
        text: [
          'Something crossed the road in front of the headlights. Low. Fast. Too many angles, and a rack of antlers like dead branches.',
          M('What? What is it?'),
          you('On the road. Something just\u2014'),
          M('I did not see anything.'),
          D('Are you okay? You are white as a sheet.'),
          M('Dude, you have been staring out that window for an hour. You are tired.'),
          you('...Yeah. Probably just tired.'),
          'Marcus checks the mirror, then the road. The mirror is dark. He looks away from it, back at the road.',
          'You keep watching the place where it crossed until the trees swallow it.',
        ],
        then: {
          clear: ['dark'],
          text: ['By the time you reach the ridge, the last of the light is gone.'],
          then: { goto: 'camp' },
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
    D('Okay, last chance to back out.'),
    M('If you are about to tell a scary story, I am pulling over.'),
    D('I was going to say I am excited. You two are the worst.'),
    D('Here. Snack?'),
    'She turns around and holds out a bag of trail mix. All the chocolate bits.',
  ],
  choose: [
    { label: 'Eat some', do: { set: ['ateSnack'], text: [
      you('Sure.'),
      'You eat a handful. Too sweet, then too salty, the chocolate going to wax on your tongue.',
      think('It tastes worse than I remember.'),
      D('See? Told you. Chocolate bits.'),
    ] } },
    { label: 'Take the whole bag', voice: true, when: { flags: ['voice'] }, do: { set: ['ateSnack'], text: [
      you('Actually, can I just\u2014'),
      'You eat half the bag before you notice. It is like chewing paper.',
      think('It tastes worse than I remember. Why do I keep eating it?'),
      other('more.'),
      D('Whoa. Hungry much?'),
      M('Leave some for the rest of us.'),
    ] } },
    { label: 'Save it for later', do: { text: [
      you('Later. Car makes me queasy.'),
      'You slip the bag into your jacket pocket.',
      D('Suit yourself. More for me.'),
    ] } },
  ],
};
const radioTalk: Effect = {
  text: [
    think('Ask about the music. People do that.'),
    you('What is this song?'),
    M('Seriously? You do not know this one? It was literally on every road trip we ever took.'),
    you('I know it. I just forgot the name.'),
    D('"Take Me Somewhere." Marcus cried to it once.'),
    M('I did not cry. I had something in my eye.'),
  ],
};

/** A conversation that can be had once; the scare begins when the last of the three is done. */
const chat = (me: string, others: string[], talk: Effect, again: Rule[]): Rule[] => [
  { when: { flags: [me, ...others] }, do: ROAD_SCARE },
  { when: { flags: others, notFlags: [me] }, do: { ...talk, set: [me], then: ROAD_SCARE } },
  { when: { notFlags: [me] }, do: { ...talk, set: [me] } },
  ...again,
];

// ───────── scenes ─────────
export const prologueScenes: Record<string, Scene> = {
  // 1. Thursday night: fitting in
  livingroom: {
    id: 'livingroom', name: 'Marcus\u2019s Place', ambience: 'house',
    sky: ['#26192a', '#43304a'], ground: ['#3a2818', '#160e07'], horizon: 70,
    ambient: 'rgba(4,3,8,0.04)', fog: 0,
    layers: [{ src: 'own/1_the_house.png' }],
    shapes: [],
    lights: [{ x: 52, y: 64, r: 30, color: '#ff8a30', i: 0.5, kind: 'fire' }],
    smell: sense(
      ['Woodsmoke. Cold pizza. Marcus\u2019s cologne, Dani\u2019s coconut shampoo.', think('Everyone knows what their friends smell like. Right?')],
      ['Woodsmoke. Pizza. And under the cologne, something warm and salty.', other('warm.'), think('Funny. I am hungry for the first time in a while.')],
      ['Two people, close. Skin, salt, blood moving under it.', other('so close.'), think('Stop it. They are my friends.')],
    ),
    listen: sense(
      ['The fire popping. Marcus tapping his foot. Dani breathing a little fast.', think('People notice things like that. They do.')],
      ['The fire. Marcus\u2019s foot. Dani\u2019s breath, quick and shallow.', other('fast. like a small animal.')],
      ['Two heartbeats. One quick, one steady.', other('listen to them.'), think('I should not be able to hear that.')],
    ),
    onEnter: [{
      when: { notFlags: ['talked'] },
      do: {
        text: [
          'Thursday night. Marcus\u2019s couch, the fire low, and the same argument you have been having for three weeks.',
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
          you('The woods are the one place I have ever felt... quiet. When things got loud, I used to walk out to the treeline and just breathe.'),
          you('Nothing out there asks anything of me. It is the only place my head goes still.'),
          M('Yeah. You would vanish for hours and come back like a different person.'),
          you('A calmer one, hopefully.'),
          M('The best one.'),
          D('Okay, okay, we get it, you love trees. Hey. Before I forget.'),
          D('Remember that night at the lake house?'),
        ],
        choose: [
          { label: '"How could I forget?"', do: { text: [you('How could I forget?')] } },
          { label: '"That was a good one."', do: { text: [you('That was a good one.')] } },
          { label: '"You tell it better."', do: { text: [you('You tell it better.')] } },
        ],
        then: {
          text: [
            think('Smile now. People smile at this.'),
            'You smile. Marcus laughs. Dani does not, not right away.',
            D('...'),
            D('You have been different lately.'),
            M('Different how? He is exactly the same. Boring as ever.'),
            'Marcus laughs it off. Dani laughs a beat late.',
            M('Saturday. Three o\u2019clock. I am driving.'),
            D('Your car makes that noise.'),
            M('It is a charming noise.'),
          ],
          then: { set: ['talked'], card: 'Saturday, 11:40 AM', goto: 'house' },
        },
      },
    }],
    hotspots: [],
  },

  // 2. Saturday: packing
  house: {
    id: 'house', name: 'Home', ambience: 'house',
    sky: ['#26192a', '#43304a'], ground: ['#3a2818', '#160e07'], horizon: 70,
    ambient: 'rgba(4,3,8,0.03)', fog: 0,
    layers: [{ src: 'own/2_pack_for_the_trip.png' }, ...packLayers],
    shapes: [],
    lights: [{ x: 83, y: 52, r: 20, color: '#ffc070', i: 0.35 }],
    smell: sense(
      ['Dust. Laundry soap. The ghost of yesterday\u2019s coffee.'],
      ['Dust. Soap. And three houses down, a dog on a chain, hungry.', other('hungry.')],
      ['The whole street. Every dog, every cat, every person behind a wall.', other('so much of it.'), think('I need to stop doing that.')],
    ),
    listen: sense(
      ['A lawn mower somewhere. The fridge humming downstairs.'],
      ['The fridge. A lawn mower. Someone\u2019s heartbeat in the next apartment.', think('Thin walls.')],
      ['Everything, all at once. Every pulse in the building.', other('count them.')],
    ),
    onEnter: [{
      when: { notFlags: ['packIntro'] },
      do: { set: ['packIntro'], text: [
        'Saturday. Marcus will be here soon.',
        'Two nights in the woods fit in one bag. Mostly.',
        'Gear is scattered across the bedroom. Tap each thing to pack it.',
        'You can also pay closer attention: the Smell and Listen buttons on the right.',
      ] },
    }],
    hotspots: [
      ...packHotspots,
      {
        id: 'backpack', label: 'Backpack', rect: [58, 68, 12, 25],
        onTap: [
          ...cycle('repPackY', ['Packed and zipped. Ready.', 'You lift it by the strap. It is lighter than it looks.', 'Zipped. You check the zip anyway.'], { flags: ['ready'] }),
          ...cycle('repPackN', ['Your pack, open and waiting. Tap the gear around the room to load it.', 'Still open. Still waiting. It is patient, as bags go.', 'The gear will not pack itself.']),
        ],
      },
      {
        id: 'door', label: 'Front door', exit: true, rect: [86, 18, 13, 54],
        onTap: [
          { when: { flags: ['ready'] }, do: { text: ['You shoulder the pack and lock up behind you.', 'You do not look back. There is no reason to.'], card: 'Saturday, 3:12 PM', goto: 'car' } },
          ...cycle('repDoor', ['Not yet. You will forget something. You always do.', 'You check your pockets. Keys, yes. The rest is on the floor.', 'Marcus can wait one more minute.']),
        ],
      },
    ],
  },

  // 3 and 4. The drive: you sit in the middle of the back seat.
  car: {
    id: 'car', name: 'The Road', ambience: 'car',
    sky: ['#1a1428', '#e8844a'], ground: ['#0e1410', '#050806'], horizon: 46,
    ambient: 'rgba(4,6,14,0.04)', fog: 0,
    layers: [
      { src: 'own/3_back_seat.png' },
      { src: 'own/dark_road.png', when: { flags: ['dark'] } },
      { src: 'own/4_something_crossing.png', frames: Array.from({ length: 14 }, (_, i) => `own/crawl/${String(i).padStart(2, '0')}.png`), ms: 60, when: { flags: ['cross'] } },
    ],
    shapes: [],
    lights: [],
    smell: sense(
      ['Warm leather, pine air freshener, Dani\u2019s strawberry gum.'],
      ['Leather, pine, strawberry. And Marcus\u2019s neck, warm, a pulse in it.', other('warm.'), think('Why am I smelling his neck?')],
      ['The two of them, front seat, so close. The car is small and they are very warm.', other('mm.'), think('Eyes on the road. Eyes on the road.')],
    ),
    listen: sense(
      ['The engine. The tyres. The radio, low and warm.'],
      ['The engine, the radio. Dani\u2019s pulse, a little quick.', think('She must be excited.')],
      ['Tyres, engine, two heartbeats, one right behind each ear.', other('listen.')],
    ),
    onEnter: [{
      when: { notFlags: ['carIntro'] },
      do: { set: ['carIntro'], text: [
        'You climb in the back, in the middle, where you can see everything.',
        'Marcus drives. Dani has already claimed the passenger seat and the snacks.',
        'The road narrows. The trees close in.',
        'You can pay closer attention: the Smell and Listen buttons on the right.',
      ] },
    }],
    hotspots: [
      {
        id: 'marcus', label: 'Marcus', rect: [19, 32, 19, 40],
        onTap: chat('talkedM', ['talkedD', 'talkedR'], marcusTalk, cycle('repM', [M('Eyes on the road? Eyes on the road. I know.'), M('You can talk to me. I am a very good driver. Ask anyone. Do not ask anyone.'), M('Two hands on the wheel. Look at me, being responsible.')])),
      },
      {
        id: 'dani', label: 'Dani', rect: [63, 32, 20, 40],
        onTap: chat('talkedD', ['talkedM', 'talkedR'], daniTalk, cycle('repD', [D('Do not look at me like that. I told you, I am not telling the story.'), D('Marcus, the yellow line is on your side. The yellow line.'), D('Snack count: I am down to the raisins. Nobody panic.')])),
      },
      {
        id: 'radio', label: 'Radio', rect: [43, 60, 14, 12],
        onTap: chat('talkedR', ['talkedM', 'talkedD'], radioTalk, cycle('repR', [['A country station, fading in and out between pines.', D('Leave it. It is perfect.')], ['The song drops into static and comes back a verse later.', M('It always does that on this stretch.')], [M('Do not touch the dial. I mean it.')]])),
      },
      {
        id: 'windshield', label: 'The road', rect: [34, 16, 32, 30],
        onTap: cycle('repRoad', [['Pines, and more pines. The light has gone amber and long.', 'The yellow line unspools beneath you, one dash at a time.'], ['A mile marker slides past, then nothing for a long while.'], ['Shadows of the trees lie across the road like rungs.']]),
      },
    ],
  },
};
