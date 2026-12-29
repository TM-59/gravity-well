// The Ice Run's scenes: the English original and who speaks. web/story-ja.js has the same shape in Japanese. What a
// scene changes belongs to the C voyage (src/voyage.c), not to these words.

/**
 * @typedef {object} Scene
 * @property {string} id
 * @property {string} title
 * @property {string[][]} [lines]
 * @property {string[][]} [heldLines]
 * @property {string[][][]} [endings]
 * @property {string[]} options
 * @property {boolean} [heavy]
 * @property {string} [note]
 */
/**
 * Who speaks and where they stand (#133). Ilse is beside you only at her dock and Pell only at Lamp Quay;
 * everywhere else they are voices on the channel.
 * @type {Record<string, import('./voices.js').Cast>}
 */
export const CAST = {
  Ilse: { side: 'right', here: ['dock'] },
  Pell: { side: 'left', here: ['quay'] },
  You: { side: 'left', here: null },
};
/** @type {Scene[]} */
export const SCENES = [
  {
    id: 'dock',
    title: 'Inner Dock, last shift',
    lines: [
      ['Ilse', "That's the last of the ice in your hold. Lamp Quay drinks it or nobody does."],
      [
        'Ilse',
        "I've put in what the dock can spare. It isn't much. Two burns, not three. Every extra burn is water you didn't deliver.",
      ],
      [
        'Ilse',
        "The reserve pod stays here with me. Somebody keeps the pumps turning until you're clear.",
      ],
      [
        'Ilse',
        "I'll call your burns while you're in range. Go on, Wren. The ring at one and a half.",
      ],
    ],
    note: 'Hold RAISE until the dashed orbit touches the green ring, coast to it, then hold MATCH until the orbit is round.',
    options: ['Cast off'],
  },
  {
    id: 'route',
    title: 'Two buoys still lit',
    lines: [
      [
        'Pell',
        'Wren, Lamp Quay. Pell on the board. Our tanks dropped below the marks this morning. The kids are on half cups.',
      ],
      [
        'Pell',
        "Two buoys are still lit on your way out. Lark is close, but the evacuation ships drained it. Wick is way up the well, and its keeper says he'll fire his spare fuel down to you if you come his way.",
      ],
      ['Ilse', 'Close is quick. Far is fuel. Pick one and stop looking at the other.'],
    ],
    options: [
      'Make for Lark, the near buoy (short climb)',
      'Climb to Wick, the far buoy (long climb, fuel sent down)',
    ],
  },
  {
    id: 'beacon',
    title: 'A lamp on the Quay',
    lines: [
      ['Pell', "I see you! You're on the board, Wren. A real blip, not a guess!"],
      [
        'Pell',
        "I'm lighting the first lamp on the Quay. One for every tank that comes home. Two more hops and yours is the second.",
      ],
      ['Ilse', "Take what's in the buoy's cache. Don't thank it."],
    ],
    note: 'The cache goes into your tank. With it, the flare is less likely to boil you dry and leave you drifting for a drone.',
    options: ['Take the cache aboard'],
  },
  {
    id: 'flare',
    title: 'Three weeks early',
    heavy: true,
    lines: [
      ['Ilse', 'Wren. Look sunward.'],
      ['Pell', "That isn't a sunrise. They said three weeks. They told us three weeks!"],
      [
        'Ilse',
        "Shouting won't cool it. Drop down to the ring at one point eight while the front is still coming. When it reaches us your tank will boil off and the readout will jump. Don't trust a number that won't sit still.",
      ],
    ],
    options: ['Drop below the front'],
  },
  {
    id: 'ilse',
    title: "The dock's last call",
    heavy: true,
    lines: [
      ['Ilse', 'Wren. The dock is inside the flare. The hull is past the red line and climbing.'],
      [
        'Ilse',
        "No. I'm not coming. The pumps need a hand on them or the reserve boils away, and I'm the hand.",
      ],
      [
        'Ilse',
        "I've sent the reserve pod down to the ring at one point six. Fetch it or don't. You'll be later to the Quay if you do, and I'll be on this channel a little longer. That's all it buys you.",
      ],
      ['Pell', "Ilse, there's room here! There's room, we can make room, we can—"],
      ['Ilse', 'Pell. Count the cups.'],
    ],
    options: [
      'Turn back for her pod (a detour, then a wait while it pumps)',
      'Hold the heading for Lamp Quay',
    ],
  },
  {
    id: 'silence',
    title: 'Static',
    heavy: true,
    lines: [
      [
        'Ilse',
        "Pod's in your hands. Two burns now. Not three. It's warm in here, Wren. Tell Pell to light it anyway.",
      ],
      ['', 'The channel hisses. Nobody calls the next burn.'],
      ['You', 'Two burns. Not three.'],
    ],
    heldLines: [
      ['Ilse', "Wren, the pod's gone past you, never mind it. Two burns. Not th—"],
      ['', 'The channel hisses. Nobody calls the next burn.'],
      ['You', 'Two burns. Not three.'],
    ],
    note: 'From here, nobody steadies your readout. If the tank runs dry, only Lamp Quay can reach you, and its tug drags you back to the start of the leg.',
    options: ['Fly on'],
  },
  {
    id: 'quay',
    title: 'Lamp Quay',
    endings: [
      [
        [
          '',
          'Lamp Quay takes your hold of ice. Pell meets you at the lock with a lamp in each hand.',
        ],
        ['Pell', 'One for the tank, and one for the dock.'],
        ['', 'The second lamp goes in the window that faces the star.'],
        [
          '',
          "Ilse's empty pod is still clamped to your hull. You can repeat every word she said on the way down to it.",
        ],
      ],
      [
        [
          '',
          'Lamp Quay takes your hold of ice. You came in early, and the kids get full cups tonight.',
        ],
        ['', "Pell lights the second lamp and doesn't say anything for a long time."],
        [
          '',
          'Your log has her last call cut off in the middle of a word, somewhere behind you in the static. You count your own burns now.',
        ],
      ],
    ],
    options: ['Start again'],
  },
];
