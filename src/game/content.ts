import type { Combo, Item, Scene, Shape } from '../engine/types';
import { D, M, cycle, other, prologueCombos, prologueItems, prologueScenes, sense, think, you } from './prologue';

/**
 * The game's story and scenes. See STORY.md for the premise and the hard rules:
 *  - no reflection of the player until the lake
 *  - never show the transformation or the killing: cut to black
 *  - every clue has an innocent explanation; his thoughts are sincere
 *  - one sound motif: a quiet wet clicking
 */
export const START_SCENE = 'livingroom';

export const items: Record<string, Item> = { ...prologueItems };
export const combos: Combo[] = [...prologueCombos];

// ───────── small pixel props, authored in canvas pixels (320x180) ─────────
const X = (px: number): number => px / 3.2;
const Y = (py: number): number => py / 1.8;
/** A clawed print: a pad and three long claws. */
const print = (px: number, py: number): Shape[] => [
  { k: 'ell', x: X(px), y: Y(py), w: X(14), h: Y(7), c: '#1c1612', hi: '#4a3c30', ol: '#7a6650' },
  ...[-5, 0, 5].map((dx): Shape => ({ k: 'line', x: X(px + 7 + dx), y: Y(py), w: X(dx), h: Y(-9), c: '#8a7660' })),
];

export const scenes: Record<string, Scene> = {
  ...prologueScenes,

  // 5. Campsite: slipping
  camp: {
    id: 'camp', name: 'Campsite', ambience: 'camp',
    sky: ['#070b18', '#1d2c44'], ground: ['#17231c', '#050806'], horizon: 55,
    ambient: 'rgba(2,3,8,0.04)', fog: 0, clicks: 0,
    layers: [{ src: 'own/5_campsite.png' }],
    nav: [{ dir: 'forward', label: 'Walk away from the fire', to: 'camp_away', when: { notFlags: ['wandered'] } }],
    shapes: [],
    lights: [{ x: 57, y: 83, r: 26, color: '#ff8a30', i: 0.5, kind: 'fire' }],
    smell: sense(
      ['Woodsmoke, pine, cold water. Rain, a day away. And somewhere past the ridge, a deer.', think('I just know. Doesn\u2019t everybody?')],
      ['Rain. The deer, past the ridge, three hundred paces, downwind.', other('it has not heard you.'), think('That is a strange thing to know.')],
      ['The deer is dying. Something got it hours ago. The smell is rich and sweet.', other('fresh.'), think('Why would I think that?')],
    ),
    listen: sense(
      ['Crickets. The creek, far off. Marcus\u2019s watch, ticking against his wrist.', think('Funny how loud a watch is out here.')],
      ['The creek. The watch. Marcus\u2019s pulse, slow and sleepy.', other('slow. easy.')],
      ['A branch breaks out in the dark. Then another. Something is circling the camp.', other('not circling. waiting.'), think('Just an animal. Just an animal.')],
    ),
    onEnter: [
      {
        when: { notFlags: ['campIntro'] },
        do: { set: ['campIntro'], text: [
          'You climb out of the car and breathe it all in.',
          you('Rain\u2019s coming. And a deer, past the ridge.'),
          D('How do you even...'),
          M('Forecast says clear all weekend.'),
          D('Nose like a bloodhound, this one.'),
          think('I just know. Doesn\u2019t everybody?'),
          'You pitch the tent together by headlamp, then drag logs around a fire Marcus swears he started himself.',
        ] },
      },
    ],
    hotspots: [
      {
        id: 'marcus', label: 'Marcus', rect: [41, 50, 9, 36],
        onTap: [
          { when: { notFlags: ['talkM'] }, do: { set: ['talkM'], text: [M('See? Excellent fire starter.'), D('You used half a bottle of lighter fluid.'), M('And look how well it worked.')] } },
          ...cycle('repM', [M('Best weekend of the year. Do not tell me I am wrong.'), M('Hand me that stick. No, the other stick.'), M('I am very happy right now and I will not be taking questions.')]),
        ],
      },
      {
        id: 'dani', label: 'Dani', rect: [68, 50, 8, 36],
        onTap: [
          { when: { notFlags: ['talkD'], flags: ['ateSnack'] }, do: { set: ['talkD'], text: [
            D('Marshmallow? I brought the good ones.'),
            'You take one. Burnt sugar, sticky, and under it something flat and wrong.',
            think('Worse than I remember. Why is everything worse than I remember?'),
            D('Look at you, finally hungry.'),
          ] } },
          { when: { notFlags: ['talkD'] }, do: { set: ['talkD'], text: [
            D('Marshmallow? I brought the good ones.'),
            you('No thanks. I am not hungry.'),
            D('You are never hungry. Who does that?'),
            think('I will eat later.'),
          ] } },
          ...cycle('repD', [D('Last chance for the marshmallows. Going once.'), D('Going twice.'), D('Sold. To me.')]),
        ],
      },
      {
        id: 'fire', label: 'Fire', rect: [54, 68, 9, 22],
        onTap: cycle('repFire', [['The fire pops and settles. It feels good on your face.', 'Marcus is telling a story. Dani is correcting it.'], ['A knot of wood shifts. Sparks go up and out into the dark.'], ['The heat settles into your knees. Nobody says anything for a while, and that is fine.']]),
      },
      {
        id: 'tent', label: 'Tent', exit: { flags: ['wandered'], notFlags: ['heardIt'] }, exitLabel: 'Go to sleep', rect: [5, 50, 27, 40],
        onTap: [
          ...cycle('repTent', [['Not tired yet. The fire is too good.', think('Maybe a short walk first. Out past the firelight.')], ['The sleeping bags are laid out. Marcus has already claimed the good pillow.'], ['Later. The fire is still going.']], { notFlags: ['wandered'] }),
          { when: { flags: ['wandered'], notFlags: ['heardIt'] }, do: {
            set: ['heardIt'],
            text: [
              'You crawl into your sleeping bag. Marcus is snoring within minutes.',
              'The fire dies to embers. The woods go very quiet.',
            ],
            clicks: 0.7,
            then: {
              text: ['Somewhere out past the tent, something clicks. Wet. Soft. Patient.', D('Did you hear that?')],
              choose: [
                { label: '"It came from the woods."', do: { text: [you('It came from the woods.')] } },
                { label: '"Probably an owl."', do: { text: [you('Probably an owl. It came from the woods.')] } },
              ],
              then: {
                text: [D('...Okay.'), M('Go to sleep, you two. It is a squirrel.'), think('It is not a squirrel. But I should not say that.'), 'You lie awake, listening, until the clicking drifts away.'],
                clicks: 0,
                then: { card: 'The next morning', goto: 'trail' },
              },
            },
          } },
        ],
      },
    ],
  },

  // 5. Away from the fire: eyes only show when he is alone
  camp_away: {
    id: 'camp_away', name: 'Beyond the Firelight', ambience: 'woods',
    sky: ['#070b18', '#1d2c44'], ground: ['#17231c', '#050806'], horizon: 55,
    ambient: 'rgba(2,3,8,0.04)', fog: 0, clicks: 0.2,
    layers: [{ src: 'own/5_watching_the_camp.png' }],
    nav: [{ dir: 'back', label: 'Back to the fire', to: 'camp' }],
    shapes: [],
    lights: [{ x: 57, y: 83, r: 26, color: '#ff8a30', i: 0.5, kind: 'fire' }],
    smell: sense(
      ['Wet leaves, cold stone. Behind you, the fire smells like people.'],
      ['The woods smell enormous. The camp, behind you, smells like warm bread.', other('go back.')],
      ['Every animal on the ridge. And two warm people by a fire, very small.', other('small.'), think('No.')],
    ),
    listen: sense(
      ['The fire, small and far. Marcus laughing at something.'],
      ['Their voices carry too well. You can hear Dani\u2019s breathing from here.', think('Sound carries over water. There is a creek.')],
      ['Something shifting in the dark, patient and soft. A tiny click, then silence.', other('shh.')],
    ),
    onEnter: [{
      when: { notFlags: ['awayIntro'] },
      do: { set: ['awayIntro', 'wandered'], text: [
        you('Be right back. Need some air.'),
        M('Do not get eaten by a bear.'),
        'The fire looks small from here. The woods look very large.',
        'Quiet. The way a held breath is quiet.',
      ] },
    }],
    hotspots: [
      {
        id: 'shadow', label: 'The shadows', rect: [14, 70, 34, 24],
        onTap: cycle('repShadow', [['The fire throws long shadows across the ground. Marcus\u2019s. Dani\u2019s.', 'And a third one, thin and tall, lying out past the tent. Nobody is standing there.', think('The tent poles. The firelight bends things.')], [think('Poles. Firelight. That is all it is.')], ['Cold air at the back of your neck. The fire looks very small from here.']]),
      },
      {
        id: 'back', label: 'Back to the fire', rect: [53, 68, 10, 22],
        onTap: [{ do: { text: ['You walk back toward the light. When you look at the ground again, there are only two shadows.'], goto: 'camp' } }],
      },
    ],
  },

  // 6. Forest trail: slipping
  trail: {
    id: 'trail', name: 'Forest Trail', ambience: 'woods',
    sky: ['#0a1018', '#18232e'], ground: ['#0c120d', '#030504'], horizon: 55,
    ambient: 'rgba(2,3,6,0.04)', fog: 0, clicks: 0.25,
    layers: [{ src: 'own/6_forest_trail.png' }],
    shapes: [],
    lights: [],
    smell: sense(
      ['Damp earth and moss. To the right, something warm and old, like the memory of a smell.', think('I must have been here as a kid.')],
      ['Moss. Pine. To the right, the smell grows: stone, wet, close. Home.', other('this way.')],
      ['The right path smells like a name you forgot.', other('you know this path.'), think('Lucky guess. It is just a feeling.')],
    ),
    listen: sense(
      ['Birdsong. Marcus\u2019s boots behind you, Dani\u2019s a little further back.'],
      ['Boots. Breath. Somewhere ahead and to the right, a faint wet tick.', think('A cricket. A drip.')],
      ['The woods go silent around you, the way they do around a predator.', other('they know.'), think('That is a normal thing woods do.')],
    ),
    onEnter: [{
      when: { notFlags: ['trailIntro'] },
      do: { set: ['trailIntro'], text: [
        'Morning, grey and damp. You pack the tent and follow the trail up the ridge.',
        'An hour in, the path splits.',
        M('Hang on. Let me check the map.'),
      ] },
    }],
    hotspots: [
      {
        id: 'left', label: 'Left path', rect: [8, 28, 28, 58],
        onTap: cycle('repLeft', [['You take a step. Your body stops on its own.', think('Not that one. It smells like nothing. Wrong.')], ['You try again. Your feet will not go that way.', think('Marcus is going to ask. I have no good answer.')], [think('Right. It has to be right.')]]),
      },
      {
        id: 'right', label: 'Right path', exit: { flags: ['repLeft0'] }, rect: [56, 28, 30, 58],
        onTap: [{ do: { set: ['knewTrail'], text: [
          'You are already walking. You did not look at the map.',
          M('Wait. How did you know that?'),
          think('I must have been here as a kid.'),
          you('Lucky guess. It just felt right.'),
          M('Map says right, too. Huh. Okay.'),
          'Marcus folds the map and does not look at you for a while.',
        ], goto: 'cave_entrance' } }],
      },
    ],
  },

  // 7. Cave entrance
  cave_entrance: {
    id: 'cave_entrance', name: 'The Cave', ambience: 'cave', tension: 0.15, clicks: 0.35,
    sky: ['#0a0a0c', '#101014'], ground: ['#0a0a0c', '#030304'], horizon: 55,
    ambient: 'rgba(1,1,2,0.04)', fog: 0,
    layers: [{ src: 'own/7_cave_entrance.png' }],
    shapes: [],
    lights: [],
    smell: sense(
      ['Wet stone, old bats. It smells like home.', think('Like home would, if home were damp.')],
      ['Wet stone. Home. Warm, underneath, as if something has been sleeping here.', other('come in.')],
      ['Home. Close. Warm. Waiting.', other('you are home.'), think('Do not be silly. Caves are not homes.')],
    ),
    listen: sense(
      ['Dripping. Very faint clicking, deep in the rock.', think('Water on stone.')],
      ['Dripping. The clicking, steady now, deeper in.', other('answer it.')],
      ['The clicking is a voice. It is calling for you.', other('answer.'), think('It is the water. It is the water.')],
    ),
    onEnter: [{
      when: { notFlags: ['entranceIntro'] },
      do: { set: ['entranceIntro'], text: [
        'The trail ends at a split in the rock, black as a mouth.',
        M('Whoa. Check this out. A real cave.'),
        D('No. Absolutely not. I am not going in there.'),
        M('Come on, it will take five minutes.'),
        D('I will wait out here. Take pictures. Do not die.'),
        think('It smells like home.'),
        think('Like home would, if home were damp.'),
        M('You coming?'),
      ] },
    }],
    hotspots: [
      {
        id: 'dani', label: 'Dani', rect: [3, 60, 18, 34],
        onTap: cycle('repDani', [[D('I am staying right here, on this nice normal rock.'), D('Be fast.')], [D('Stop looking at me like that. Marcus is waiting.')], [D('I will be right here. Probably still on this rock.')]]),
      },
      {
        id: 'in', label: 'Into the cave', exit: true, rect: [30, 22, 42, 66],
        onTap: [{ do: { text: [you('Yeah. I am coming.'), 'Marcus clicks on his headlamp. You do not need yours.'], goto: 'cave' } }],
      },
    ],
  },

  // 8. Cave: losing time
  cave: {
    id: 'cave', name: 'The Cave', ambience: 'cave', tension: 0.35, bats: true, clicks: 0.55,
    sky: ['#0a0710', '#1a0c12'], ground: ['#0a0608', '#030203'], horizon: 70,
    ambient: 'rgba(2,2,5,0.04)', fog: 0,
    layers: [{ src: 'own/8_cave.png' }],
    batSprites: [[70, 42, 2, 0], [228, 30, 2, 1], [118, 74, 1, 1], [198, 58, 1, 0], [213, 82, 1, 1], [160, 44, 1, 0], [146, 100, 1, 0], [178, 70, 1, 1]],
    shapes: [],
    lights: [{ x: 55.6, y: 51, r: 34, color: '#ff7828', i: 0.35, kind: 'fire' }],
    smell: sense(
      ['Guano, wet rock, and a fainter note: old blood.', think('Animal. Just an animal.')],
      ['Wet rock. Blood, old and dry. Marcus, warm beside you.', other('warm.')],
      ['Marcus is the only warm thing in the cave.', other('so warm.'), think('Stay close to him. Keep him safe.')],
    ),
    listen: sense(
      ['Chirping, dripping, Marcus\u2019s breath. The clicking is closer now.'],
      ['The clicking, right behind your ear. Marcus\u2019s heart, loud as a drum.', other('there it is.')],
      ['Marcus\u2019s heartbeat fills the cave. The clicking keeps time with it.', other('closer.')],
    ),
    onEnter: [{
      when: { notFlags: ['caveIntro'] },
      do: { set: ['caveIntro'], text: [
        'The air is thick and wet. Something chirps in the ceiling.',
        M('Smells like a wet dog in here.'),
        M('You okay? You have gone quiet.'),
        you('Just listening.'),
      ] },
    }],
    hotspots: [
      {
        id: 'bats', label: 'Bats', rect: [18, 6, 66, 40],
        onTap: cycle('repBats', [['Bats, dozens of them, hanging in the glow.', M('Do not look at them too long. They can tell.')], ['A few of them shift and resettle. It sounds like paper.'], [M('Eyes front. Please.')]]),
      },
      {
        id: 'blood', label: 'Something dark on the floor', rect: [38, 82, 20, 12],
        onTap: cycle('repBlood', [[M('Is that blood?'), you('Animal. A deer, probably.'), think('It smells familiar. Everything in here does.')], [M('Okay. I am choosing not to think about it.')], [M('Deer. We said deer. Moving on.')]]),
      },
      {
        id: 'deeper', label: 'Go deeper', exit: true, rect: [38, 22, 34, 40],
        onTap: [
          { when: { notFlags: ['ventured'] }, do: { set: ['ventured'], clicks: 0.8, text: [
            'The tunnel narrows. Somewhere ahead, a soft wet click. Then another.',
            M('Do you hear that?'),
            you('Water. Dripping.'),
            M('That is not dripping.'),
          ] } },
          { do: { clicks: 1, text: [
            'Deeper. The clicking surrounds you now. It is warm, in a way you cannot explain, and it feels like being called.',
            M('Hey. Hey, are you okay? You are not talking. Your eyes\u2014'),
            M('Hey. Stop. Stop looking at me like\u2014'),
          ], then: { sfx: 'cry', cut: 3500, goto: 'wet_hands' } } },
        ],
      },
    ],
  },

  // 8. Wet hands
  wet_hands: {
    id: 'wet_hands', name: 'Deeper', ambience: 'cave', tension: 0.2, clicks: 0.1,
    sky: ['#05060a', '#0a0b10'], ground: ['#05060a', '#020203'], horizon: 55,
    ambient: 'rgba(1,1,2,0.04)', fog: 0,
    layers: [{ src: 'own/8_wet_hands.png' }],
    shapes: [],
    lights: [],
    onEnter: [{
      when: { notFlags: ['wetIntro'] },
      do: { set: ['wetIntro'], text: [
        'You wake on cold stone. You do not remember lying down.',
        think('My hands are wet.'),
        think('I tried to stop the bleeding. I tried.'),
      ] },
    }],
    hotspots: [
      {
        id: 'hands', label: 'Your hands', rect: [20, 56, 62, 38],
        onTap: cycle('repHands', [[think('Warm. Dark. Sticky to the wrists.'), think('I tried to hold it closed. I tried so hard.')], [think('I wipe them on my jacket. It does not help.')], [think('Stop staring. Do something.')]]),
      },
      {
        id: 'light', label: 'Flashlight', rect: [72, 38, 14, 10],
        onTap: [
          { when: { notFlags: ['gotLight'] }, do: { set: ['gotLight'], text: 'Your flashlight lies a few feet away, dead, where it rolled. You crawl over and shove it into your pocket. Your hands leave dark prints on the steel.' } },
          ...cycle('repLight', [['It is in your pocket. Heavy. Cold.'], ['Still there, against your leg.']]),
        ],
      },
      {
        id: 'marcus', label: 'Marcus', exit: { flags: ['gotLight'] }, exitLabel: 'Crawl to Marcus', rect: [4, 2, 62, 40],
        onTap: [
          ...cycle('repBlind', [['A shape on the floor, in the dark. You do not want to touch it blind.', think('My flashlight. It rolled somewhere. Find it first.')], [think('Not blind. Find the flashlight first.')], [think('It rolled somewhere close. Find it.')]], { notFlags: ['gotLight'] }),
          { when: { flags: ['gotLight'] }, do: { set: ['sawMarcus'], zoom: [40, 22], goto: 'body' } },
        ],
      },
    ],
  },

  // 8. Marcus
  body: {
    id: 'body', name: 'Marcus', ambience: 'cave', tension: 0.5, clicks: 0.15, flies: [30, 75, 10],
    sky: ['#0a0606', '#150b0b'], ground: ['#120a0a', '#050303'], horizon: 70,
    ambient: 'rgba(2,1,1,0.04)', fog: 0,
    layers: [{ src: 'own/8_deeper_cave.png' }],
    shapes: [],
    lights: [],
    onEnter: [{
      when: { notFlags: ['revealed'] },
      do: { text: [
        'It is black in here. Blacker than the rest of the cave.',
        'Something is lying on the floor in front of you. You can hear it. A slow, wet sound, like breathing through cloth.',
        think('I need light. I need to see what it is.'),
      ] },
    }, {
      when: { flags: ['revealed'], notFlags: ['knowsMarcus'] },
      do: { set: ['knowsMarcus'], tension: 0, sfx: 'ring', text: [
        'Your light shakes across it.',
        'Something that used to be a person.',
        'A torn green jacket. A red shirt underneath, dark and wet.',
        'On the wrist: a watch. Cracked glass. Stopped at 3:12.',
        'You bought him that watch. Last Christmas. He said it was too nice to wear camping.',
        you('...Marcus?'),
        'It is Marcus.',
        you('No. No, no, no, no.'),
        'You cry for him, and every sob is real.',
      ] },
    }],
    hotspots: [
      {
        id: 'marcus', label: 'Marcus', exit: { notFlags: ['revealed'] }, exitLabel: 'Reach for it', rect: [20, 58, 62, 40],
        onTap: [
          { when: { notFlags: ['revealed'] }, do: { text: ['Your hand finds something cold and wet.', think('I need to see it.'), 'You pull the flashlight out of your pocket. Your thumb finds the switch.'], then: { set: ['revealed', 'light'], sfx: 'shriek', zoom: [58, 62], goto: 'body' } } },
          ...cycle('repBody', [[you('I am sorry. I am so sorry. I should have gone first.'), 'He cannot hear you.'], [you('Marcus. Marcus, please.'), 'The cave gives your voice back, smaller.'], ['You stay beside him a little longer. There is nothing else to do with your hands.']], { flags: ['revealed'] }),
        ],
      },
      {
        id: 'watch', label: 'Watch', rect: [19, 84, 9, 12],
        when: { flags: ['revealed'] },
        onTap: cycle('repWatch', [['3:12. The second hand is gone. Everything else is, too.'], ['You rub your thumb over the glass. It does not change the time.'], ['3:12. You look away.']]),
      },
      {
        id: 'tunnel', label: 'The dark tunnel', rect: [74, 36, 24, 30],
        when: { flags: ['revealed'] },
        onTap: [{ when: { notFlags: ['sawEyes'] }, do: { set: ['sawEyes'], text: ['Two red points in the dark at the end of the tunnel. They look at you for a long time. Then they are gone.', think('It is still here. Whatever did this.')] } },
          ...cycle('repTunnel', [['Nothing now. Only the dark at the end of the tunnel.'], ['You stare until your eyes invent shapes. Nothing moves.'], [think('Do not look at it. Do not give it a reason.')]], { flags: ['sawEyes'] }),
        ],
      },
      {
        id: 'leave', label: 'Get out', exit: true, rect: [0, 84, 28, 16],
        when: { flags: ['knowsMarcus'] },
        onTap: [{ do: { text: 'You do not remember standing up. Only the light, getting brighter.', goto: 'cave_out' } }],
      },
    ],
  },

  // 9. Something got out
  cave_out: {
    id: 'cave_out', name: 'The Cave Mouth', ambience: 'woods', tension: 0.1, clicks: 0.2,
    sky: ['#070b18', '#1d2c44'], ground: ['#17231c', '#050806'], horizon: 55,
    ambient: 'rgba(2,3,8,0.04)', fog: 0,
    layers: [{ src: 'own/9_something_got_out.png' }],
    shapes: [],
    lights: [],
    smell: sense(
      ['Cold air, moss, and the blood trail, strong and sweet.', think('It went out this way. I have to follow it.')],
      ['The blood is Marcus\u2019s. You would know it anywhere.', other('know it?'), think('From the first aid kit. From scraped knees. Yes.')],
      ['The trail starts under your own feet. It smells like you.', other('it is you.'), think('No. It dragged itself out. Right past me.')],
    ),
    listen: sense(
      ['Wind in the pines. Far off, a woman\u2019s voice, shaking. Dani.'],
      ['Dani, on the trail below, calling a name. Marcus\u2019s. Then yours.', think('She is looking for us.')],
      ['Dani\u2019s heart, fast and small, somewhere down the hill.', other('hungry.'), think('No. I have to protect her.')],
    ),
    onEnter: [{
      when: { notFlags: ['outIntro'] },
      do: { set: ['outIntro'], text: [
        'The cave mouth. Moonlight. You have been in there the whole day.',
        'On the ground, a wide dark trail of blood leads out into the night.',
        'It begins exactly where you are standing.',
        think('It dragged itself out. Right past me. I was lying right here and it just... left.'),
      ] },
    }],
    hotspots: [
      {
        id: 'trail', label: 'Blood trail', exit: { notFlags: ['sawTrail'] }, exitLabel: 'Follow the blood', rect: [38, 66, 22, 34],
        onTap: [{ when: { notFlags: ['sawTrail'] }, do: { set: ['sawTrail'], text: ['It starts at your feet. It leads out, toward the trees, toward the trail, toward Dani.', think('It is going after her. I have to get there first.')] } },
          ...cycle('repTrail', [['The dark line runs on between the roots, out of the light.'], [think('Every second I stand here, it gets further ahead.')], [think('Dani. Go.')]], { flags: ['sawTrail'] }),
        ],
      },
      {
        id: 'out', label: 'Out into the night', exit: true, rect: [42, 16, 24, 40],
        when: { flags: ['sawTrail'] },
        onTap: [{ do: { text: [
          D('Hey! Hey, there you are. I heard something\u2014'),
          D('Where is Marcus?'),
          you('Something killed him. In the cave. It got out.'),
          D('What? What do you mean, killed?'),
          you('We have to go. Now. It is out here.'),
          'You believe every word. You have never believed anything so completely.',
        ], goto: 'flee' } }],
      },
    ],
  },

  // 9. Running: prints appear wherever he has just stood
  flee: {
    id: 'flee', name: 'Running', ambience: 'woods', tension: 0.5, clicks: 0.4,
    sky: ['#0a1018', '#18232e'], ground: ['#0c120d', '#030504'], horizon: 55,
    ambient: 'rgba(2,3,6,0.04)', fog: 0,
    layers: [{ src: 'own/6_forest_trail.png' }],
    shapes: [...print(150, 150), ...print(96, 128), ...print(206, 118)],
    lights: [],
    onEnter: [{
      when: { notFlags: ['fleeIntro'] },
      do: { set: ['fleeIntro'], text: [
        'You run. Branches whip your face. Dani stumbles behind you, sobbing.',
        D('Wait. Wait, stop. Look at the ground.'),
        'Prints in the mud. Long, clawed, pressed deep. Right at your feet.',
        D('They are right where you were standing.'),
        think('It was right behind me. It is following us.'),
        you('Keep moving. The lake. The road is past the lake.'),
      ] },
    }],
    timer: { ms: 7000, fail: {
      set: ['fleeFail'], scare: true, sfx: 'shriek', clicks: 1,
      text: ['You slow down. Just for a breath.', 'Something clicks, wet and soft, right behind your ear.', D('Why did you stop?! RUN!')],
      cut: 1400, then: { clicks: 0.4, goto: 'flee', text: ['You run.'] },
    } },
    hotspots: [
      {
        id: 'run1', label: 'Run left, round the pines', exit: true, rect: [6, 30, 28, 60],
        when: { notFlags: ['run1'] },
        onTap: [{ do: { set: ['run1'], text: ['You break left. Branches whip your face. Dani\u2019s breath, ragged, a step behind.'] } }],
      },
      {
        id: 'run2', label: 'Over the fallen log', exit: true, rect: [62, 40, 30, 50],
        when: { flags: ['run1'], notFlags: ['run2'] },
        onTap: [{ do: { set: ['run2'], text: ['You vault the log. Behind you, something that is not Dani lands on the other side of it, softly.', think('Do not look back.')] } }],
      },
      {
        id: 'run', label: 'Toward the water', exit: true, rect: [36, 24, 30, 68],
        when: { flags: ['run2'] },
        onTap: [{ do: { text: 'The trees thin out. Water, black and flat, in the moonlight.', goto: 'dani_sees' } }],
      },
    ],
  },

  // 10. Dani sees it
  dani_sees: {
    id: 'dani_sees', name: 'The Lake Shore', ambience: 'woods', tension: 0.4, clicks: 0.3,
    sky: ['#0a1018', '#18232e'], ground: ['#0c120d', '#030504'], horizon: 55,
    ambient: 'rgba(2,3,6,0.04)', fog: 0,
    layers: [{ src: 'own/10_she_sees_it.png' }],
    shapes: [],
    lights: [],
    onEnter: [{
      do: {
        text: [
          'The lake. Dani stops at the shore, shaking, her flashlight pointed at the ground.',
          D('He is dead. Marcus is really dead.'),
          you('I know. I am so sorry. I should have gone first.'),
          D('Can I ask you something?'),
          D('Tell me about the lake house. That night you said you remembered. How did it end?'),
        ],
        choose: [
          { label: '"They threw us out at dawn."', do: { text: [you('They threw us out at dawn.'), D('Dawn. Right.')] } },
          { label: '"We watched the sun come up."', do: { text: [you('We watched the sun come up.'), D('Of course you did.')] } },
          { label: '"It was perfect. I would not change a thing."', do: { text: [you('It was perfect. I would not change a thing.'), D('You say that so easily.')] } },
          { label: '(say nothing. look at her.)', voice: true, when: { flags: ['voice'] }, do: { text: ['You say nothing. You just look at her.', D('Why are you looking at me like that?'), you('Like what?')] } },
        ],
        then: {
          text: [
            D('There is no lake house.'),
            D('I made it up. Three weeks ago. You said "How could I forget."'),
            you('Dani, I just mixed it up\u2014'),
            D('Marcus laughed it off. I laughed it off. You have been wrong for months.'),
            D('Why are you not shaking? Your hands are not even shaking.'),
            'She backs away. Her eyes slide past you, to something over your shoulder, and her face comes apart.',
            { who: 'DANI', text: 'Oh god. Oh god, oh god, oh god\u2014' },
            think('Behind me. The thing from the cave. It followed us. It is behind me.'),
          ],
          then: { scare: true, sfx: 'cry', goto: 'dani_fights' },
        },
      },
    }],
    hotspots: [],
  },

  // 10. Dani fights back
  dani_fights: {
    id: 'dani_fights', name: 'The Lake Shore', ambience: 'woods', tension: 0.9, clicks: 0.8,
    sky: ['#0a1018', '#18232e'], ground: ['#0c120d', '#030504'], horizon: 55,
    ambient: 'rgba(2,3,6,0.04)', fog: 0,
    layers: [{ src: 'own/10_dani_fights_back.png' }],
    shapes: [],
    lights: [],
    onEnter: [{
      do: {
        clear: ['daniDown'],
        text: [
          D('Get away from me! Get away!'),
          'She swings the flashlight. It cracks against your arm. It does not hurt.',
          you('Dani, it is me! It is me, it is okay\u2014'),
          think('Calm her down. Just calm her down. Gently.'),
          'You reach out for her with both hands. Ordinary hands. Warm, the way they have always been.',
        ],
        then: { set: ['daniDown'], wait: 2200, clicks: 1, cut: 4000, goto: 'dani_after' },
      },
    }],
    hotspots: [],
  },

  // 10. After
  dani_after: {
    id: 'dani_after', name: 'The Lake Shore', ambience: 'woods', tension: 0, clicks: 0,
    sky: ['#0a1018', '#18232e'], ground: ['#0c120d', '#030504'], horizon: 55,
    ambient: 'rgba(2,3,6,0.04)', fog: 0,
    layers: [{ src: 'own/10_after.png' }],
    shapes: [],
    lights: [],
    onEnter: [{
      do: {
        text: [
          'Silence. The water laps at the shore.',
          'Dani is in your arms. She is not moving.',
          you('Dani. Dani, please.'),
          'You cry for her. Every sob is real.',
          think('It took them both. It took everyone I had.'),
          think('There is blood on my hands. I need to wash it off.'),
        ],
        then: { goto: 'lake' },
      },
    }],
    hotspots: [],
  },

  // 11. The lake: the first reflection in the whole game
  lake: {
    id: 'lake', name: 'The Lake', ambience: 'woods', tension: 0, clicks: 0,
    sky: ['#0a1018', '#18232e'], ground: ['#0c120d', '#030504'], horizon: 55,
    ambient: 'rgba(2,3,6,0.02)', fog: 0,
    layers: [
      { src: 'own/11_the_lake.png' },
      { src: 'own/11_reflection.png', frames: Array.from({ length: 9 }, (_, i) => `own/reflect/${String(i).padStart(2, '0')}.png`), ms: 450, hold: true, when: { flags: ['reflecting'] } },
    ],
    shapes: [],
    lights: [],
    onEnter: [{
      when: { notFlags: ['lakeIntro'] },
      do: { set: ['lakeIntro'], text: [
        'You walk to the edge of the water. The moon is out. The lake is still.',
        think('I just want to go home.'),
      ] },
    }],
    hotspots: [
      {
        id: 'water', label: 'The water', exit: true, exitLabel: 'Go to the water', rect: [0, 58, 100, 42],
        when: { notFlags: ['reflecting'] },
        onTap: [{ do: {
          set: ['reflecting'],
          then: { wait: 7500, clicks: 1, then: { wait: 3000, cut: 500, end: true } },
        } }],
      },
    ],
  },
};
