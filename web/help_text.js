// Words and pictures of the how-to-play page. The numbers come from src/voyage.c (scripts/help-check.cjs compares them).
const SKY = '#7fd6e8';
const RING = '#8fe39a';
const STAR = '#ffd76a';
const ICE = '#d8f1ff';
const star = `<circle cx="32" cy="20" r="4" fill="${STAR}"/>`;
const ring = `<circle cx="32" cy="20" r="16" fill="none" stroke="${RING}" stroke-width="2"/>`;
/** @param {number} x @param {number} y */
const tug = (x, y) =>
  `<path d="M${x} ${y - 4}l4 8h-8z" fill="${ICE}" stroke="#10181c" stroke-width="1"/>`;

export const icons = [
  `<rect x="8" y="7" width="48" height="17" rx="4" fill="none" stroke="${ICE}" stroke-width="2"/><path d="M14 13h36M14 18h24" stroke="${ICE}" stroke-width="2"/><rect x="14" y="28" width="36" height="8" rx="3" fill="${STAR}"/>`,
  `${ring}${star}<ellipse cx="36" cy="20" rx="12" ry="9" fill="none" stroke="${SKY}" stroke-width="2" stroke-dasharray="3 2"/>${tug(24, 20)}`,
  `${ring}${star}<path d="M24 20a12 9 0 0 1 23-3" fill="none" stroke="${SKY}" stroke-width="2"/><path d="M43 14l5 3 1-6" fill="none" stroke="${SKY}" stroke-width="2"/>`,
  `${ring}${star}${tug(48, 20)}<path d="M48 27v9M44 32l4 4 4-4" stroke="${STAR}" stroke-width="2" fill="none"/>`,
  `<circle cx="12" cy="20" r="6" fill="${RING}"/><path d="M22 20h18M35 15l6 5-6 5" stroke="${ICE}" stroke-width="2" fill="none"/><circle cx="52" cy="20" r="6" fill="none" stroke="${RING}" stroke-width="2"/>`,
];

export const text = {
  ja: {
    goal: [
      '氷を積んだ船を操縦して、星のまわりの 5 つの区間を抜け、灯の埠頭まで届ける。',
      '船の軌道を緑の輪に重ねると、1 つの区間が終わる。',
    ],
    first: [
      '「氷の航行を始める」を押し、話を読んで、下の答えのボタンを押す。',
      '「上げる」(W)を押し続け、点線の軌道が緑の輪に触れたら離す。',
      '輪に着くまで待ち、着いたら「合わせる」(M)を押し続ける。',
    ],
    loop: [
      '話を読み、答えを押す',
      '点線が緑の輪に触れるまで、上げるか下げる',
      '手を離し、輪まで流れて進む',
      '輪の上で「合わせる」を押し続け、軌道を丸くする',
      '次の区間の、新しい輪へ',
    ],
    controls: [
      ['軌道を上げる(外へ)', 'W を押し続ける', '「上げる」を押し続ける'],
      ['軌道を下げる(内へ)', 'S を押し続ける', '「下げる」を押し続ける'],
      ['軌道を丸くする', 'M を押し続ける', '「合わせる」を押し続ける'],
      ['一時停止・再開', 'P', '「一時停止」「再開」'],
      ['時間を早送り', '「時間」で ×4 を選ぶ', '「時間」で ×4 を選ぶ'],
    ],
    lose: [
      'ゲームオーバーは無い。助けられた回数が「救援」に残る。',
      'タンクが空になるとエンジンが止まる。待てば燃料が届く。旅の終わり近くでは、区間の始めへ戻される。',
      '星に近づきすぎる、遠くへ離れすぎる、1 つの区間に 45 より長くかかる。どれも区間の始めへ戻される。',
      '何も保存しない。頁を閉じると最初からになる。',
    ],
    unique: [
      ['緑の輪', '今の区間で乗る軌道。外側なら上げ、内側なら下げる。'],
      ['点線の軌道', 'このまま流れた時に通る道。噴射すると形が変わる。'],
      ['タンク', '残りの燃料。0.25 を切ると赤になる。赤の間は、届けるはずの氷を燃やしている。'],
      ['一致の誤差', '丸い軌道の速さとの差。「合わせる」で 0 に近づける。'],
      ['自分で操縦する', '話の無い飛行。A と D で向きを変え、W で噴射して月に近づく。'],
    ],
  },
  en: {
    goal: [
      'Fly a tug loaded with ice through five legs around a star, all the way to Lamp Quay.',
      'A leg ends when your orbit lies on the green ring.',
    ],
    first: [
      'Press Start the ice run, read the talk, then press the answer below it.',
      'Hold RAISE (W). Let go when the dashed orbit touches the green ring.',
      'Wait until you reach the ring, then hold MATCH (M).',
    ],
    loop: [
      'Read the talk and press an answer',
      'Raise or lower until the dashed line touches the green ring',
      'Let go and drift out to the ring',
      'On the ring, hold MATCH until the orbit is round',
      'On to the next leg and a new ring',
    ],
    controls: [
      ['Raise the orbit (outward)', 'Hold W', 'Hold RAISE'],
      ['Lower the orbit (inward)', 'Hold S', 'Hold LOWER'],
      ['Make the orbit round', 'Hold M', 'Hold MATCH'],
      ['Pause or resume', 'P', 'Pause or Resume'],
      ['Speed up time', 'Choose ×4 under Time', 'Choose ×4 under Time'],
    ],
    lose: [
      'There is no game over. Each rescue is counted under Tows.',
      'An empty tank stops the engine. Wait and fuel arrives; near the end of the run you go back to the start of the leg instead.',
      'Flying too close to the star, too far away, or longer than 45 on one leg takes you back to the start of that leg.',
      'Nothing is saved. Closing the page starts the run over.',
    ],
    unique: [
      [
        'Green ring',
        'The orbit to reach in this leg. Raise if it is outside yours, lower if it is inside.',
      ],
      ['Dashed orbit', 'The path you will drift along if you do nothing. Every burn bends it.'],
      [
        'Tank',
        'Fuel left. Below 0.25 it turns red, and you are burning the ice you should deliver.',
      ],
      ['Match error', 'How far your speed is from a round orbit. MATCH brings it toward 0.'],
      [
        'Take control',
        'A flight without the story. Turn with A and D, burn with W, and meet the moon.',
      ],
    ],
  },
};
