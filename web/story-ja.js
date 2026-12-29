// The Ice Run's scenes in Japanese (#80). The same shape as SCENES in story-en.js, one entry per scene, line and
// answer in the same order: the English words stay the original, and this file only translates them. The
// costs and the effects (fuel, rings, tows, the wobble) belong to the C voyage and do not change with the words.
// Proper names stay as they are on the board (Lamp Quay, Lark, Wick); the speakers are written in katakana.

/**
 * @typedef {object} SceneWords
 * @property {string} title
 * @property {string[][]} [lines]
 * @property {string[][]} [heldLines]
 * @property {string[][][]} [endings]
 * @property {string[]} options
 * @property {string} [note]
 */

/** @type {Record<string, string>} */
export const SPEAKERS_JA = { Ilse: 'イルゼ', Pell: 'ペル', You: 'あなた' };

/** @type {Record<string, SceneWords>} */
export const SCENES_JA = {
  dock: {
    title: '内側の港、最後の当番',
    lines: [
      ['Ilse', 'あなたの船倉の氷で最後よ。Lamp Quay がそれを飲むか、誰も飲めないか。'],
      [
        'Ilse',
        '港が出せる分だけ燃料を入れた。多くはない。噴射は 2 回、3 回じゃない。余計な 1 回ごとに、届けなかった水になる。',
      ],
      [
        'Ilse',
        '予備のポッドはここに、私と残す。あなたが離れるまで、誰かがポンプを回し続けないと。',
      ],
      ['Ilse', '届く間は噴射の合図を出す。行って、レン。半径 1.5 の輪へ。'],
    ],
    note: '点線の軌道が緑の輪に届くまで「上げる」を押し続け、輪まで慣性で進み、軌道が丸くなるまで「合わせる」を押し続ける。',
    options: ['港を離れる'],
  },
  route: {
    title: 'まだ灯る 2 つのブイ',
    lines: [
      [
        'Pell',
        'レン、こちら Lamp Quay。盤についてるのはペル。今朝、うちのタンクが目盛りの下に落ちた。子どもたちは半分のカップだ。',
      ],
      [
        'Pell',
        '外へ向かう途中に、まだ灯ってるブイが 2 つある。Lark は近いけど、避難の船が吸い尽くした。Wick は井戸のずっと上で、そっちへ来るなら予備の燃料を撃ち下ろすって番人が言ってる。',
      ],
      ['Ilse', '近いのは速い。遠いのは燃料。1 つ選んで、もう片方は見ないこと。'],
    ],
    options: ['近いブイ Lark へ向かう(短い上り)', '遠いブイ Wick へ上る(長い上り、燃料が届く)'],
  },
  beacon: {
    title: '埠頭の灯',
    lines: [
      ['Pell', '見えた! 盤に出てるよ、レン。当て推量じゃない、本物の点だ!'],
      [
        'Pell',
        '埠頭に最初の灯をともす。帰ってきたタンク 1 つにつき 1 つ。あと 2 回跳べば、あなたのが 2 つ目だ。',
      ],
      ['Ilse', 'ブイの蓄えにある分を持っていって。礼は言わなくていい。'],
    ],
    note: '蓄えはタンクに入る。これがあれば、フレアに煮詰められて空になり、ドローンを待って漂う見込みが下がる。',
    options: ['蓄えを積み込む'],
  },
  flare: {
    title: '3 週間早い',
    lines: [
      ['Ilse', 'レン。星の方を見て。'],
      ['Pell', 'あれは日の出じゃない。3 週間って言ってた。3 週間って言われたのに!'],
      [
        'Ilse',
        '叫んでも冷えない。前線が来る前に、半径 1.8 の輪まで下りて。届いたらタンクは煮詰まり、読みが跳ねる。じっとしない数字は信じないこと。',
      ],
    ],
    options: ['前線の下へ下りる'],
  },
  ilse: {
    title: '港の最後の通信',
    lines: [
      ['Ilse', 'レン。港はフレアの中。船殻は赤の線を越えて、まだ上がってる。'],
      ['Ilse', 'いいえ。私は行かない。ポンプに手がないと予備は煮詰まって消える。その手が私。'],
      [
        'Ilse',
        '予備のポッドを半径 1.6 の輪まで下ろした。取りに行くかどうかはあなた次第。行けば埠頭に着くのは遅れて、私はこの通信に少し長くいられる。それで買えるのはそれだけ。',
      ],
      ['Pell', 'イルゼ、ここには場所がある! 場所はある、作れる、作れるから——'],
      ['Ilse', 'ペル。カップを数えて。'],
    ],
    options: [
      '引き返してポッドを取りに行く(回り道、そのあと汲み上げを待つ)',
      'Lamp Quay への向きを保つ',
    ],
  },
  silence: {
    title: '雑音',
    lines: [
      [
        'Ilse',
        'ポッドはあなたの手に。これからは噴射 2 回。3 回じゃない。ここは暖かいわ、レン。それでも灯をともせってペルに伝えて。',
      ],
      ['', '通信が雑音を立てる。次の噴射を誰も告げない。'],
      ['You', '噴射は 2 回。3 回じゃない。'],
    ],
    heldLines: [
      ['Ilse', 'レン、ポッドはもう通り過ぎた、気にしないで。噴射は 2 回。3 回じゃな——'],
      ['', '通信が雑音を立てる。次の噴射を誰も告げない。'],
      ['You', '噴射は 2 回。3 回じゃない。'],
    ],
    note: 'ここからは誰も読みを落ち着かせない。タンクが空になれば届くのは Lamp Quay だけで、その曳き船があなたを区間の始めまで引き戻す。',
    options: ['飛び続ける'],
  },
  quay: {
    title: 'Lamp Quay',
    endings: [
      [
        [
          '',
          'Lamp Quay があなたの船倉の氷を受け取る。気密扉の前で、ペルが両手に灯を 1 つずつ持って待っている。',
        ],
        ['Pell', '1 つはタンクに。もう 1 つは、港に。'],
        ['', '2 つ目の灯は、星に向いた窓に置かれる。'],
        [
          '',
          'イルゼの空のポッドは、まだ船殻に留めてある。そこへ下りる間に彼女が言った言葉を、あなたは全部くり返せる。',
        ],
      ],
      [
        [
          '',
          'Lamp Quay があなたの船倉の氷を受け取る。早く着いたので、今夜、子どもたちのカップは満杯になる。',
        ],
        ['', 'ペルは 2 つ目の灯をともし、長いあいだ何も言わない。'],
        [
          '',
          'あなたの記録では、彼女の最後の通信は言葉の途中で切れて、後ろのどこか、雑音の中にある。いまは自分で噴射を数える。',
        ],
      ],
    ],
    options: ['もう一度始める'],
  },
};
