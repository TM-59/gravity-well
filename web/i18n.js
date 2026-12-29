// The observatory's words in English and Japanese (#69). A key with no Japanese entry falls back to
// English, and the element is marked lang="en" so a Japanese page never announces English text as
// Japanese. Each screen moves its words here in its own child of #37 (docs/i18n.md). Nothing is stored.

/** @typedef {'en' | 'ja'} Lang */

/** @type {Record<Lang, Record<string, string>>} */
export const OBS = {
  en: {
    lang: '日本語',
    'lang-label': 'Switch the observatory to Japanese',
    home: 'Gravity Well home',
    mastnote: 'AN ORBITAL MECHANICS OBSERVATORY',
    local: 'LOCAL SIMULATION',
    mute: 'Mute music',
    play: 'Play music',
    'mute-on': 'Music on · N mutes',
    'mute-off': 'Music off · N plays',
    'burst-cleared': 'LEG {n} / 5 CLEARED',
    'burst-matched': 'ON THE RING · ORBIT MATCHED',
    'res-leg': 'LEG {n} / 5 CLEARED',
    'res-reached': 'Leg {n} / 5 reached',
    'res-quay': 'THE ICE RUN · 5 / 5 LEGS FLOWN',
    'res-tank': 'Tank left',
    'res-tows': 'Tows (each one a failure)',
    'res-red': 'In the red',
    'res-clock': 'Mission clock',
    'coach-skip': 'Skip',
    'coach-f-turn':
      'Hold A or D (↶ ↷) to turn the nose. The tug turns, but it keeps drifting the same way.',
    'coach-f-burn': 'Hold W (THRUST) to burn. Only a burn changes the velocity arrow (cyan ↗).',
    'coach-f-drift':
      'Let go and coast. The nose and the velocity arrow point different ways; the orbit is computed in C.',
    'coach-f-reset': 'Reset puts the tug back on its first orbit. Try it once.',
    'coach-d-first':
      'Star only here: the moon does not pull. Watch the first impulse stretch the circle into an ellipse.',
    'coach-d-coast': 'Engine off. The tug falls along the ellipse to its farthest point, radius 2.',
    'coach-d-second':
      'The second impulse matches circular speed: a new orbit at radius 2. Both impulses come from the C.',
    'coach-d-reset': 'Reset to watch the two burns again.',
    'coach-v-raise':
      'Hold W (RAISE) until the dashed orbit touches the green ring. S (LOWER) brings it down.',
    'coach-v-coast': 'Let go and coast out to the green ring.',
    'coach-v-match':
      'On the ring, hold M (MATCH) until the orbit is round. M is match; N is the music.',
    'first-red': 'The tank is in the red: every burn now spends ice you were meant to deliver.',
    'first-tow': 'A tow: Lamp Quay sent fuel. It saves the run, and it counts as a failure.',
    'first-drift': 'The engine is dead. A drone with fuel is on its way; wait for it.',
    'coach-close': 'Press the answer to close the conversation and fly on.',
    'coach-choose': 'Two answers: the choice is yours. Nothing picks for you.',
    'lab-pick': 'Pick an experiment: the L4 libration, or a passage through the L1 gateway.',
    'lab-pause': 'The traveller coasts on the C model. Pause it once; the controls never push it.',
    'lab-view':
      'Switch the view to the inertial frame: the same C trajectory, drawn without turning with the pair.',
    'lab-level':
      'Compare the L1 neck: the grey regions use the C you choose; the amber traveller keeps its own C.',
    'lab-stop':
      'The run stopped on its own rule: no step may change C by more than 1e−6, and it ends at 60 T.',
    howto: 'How to play',
    'howto-title': 'Step-by-step cards',
    'howto-close': 'Close',
    'howto-lead':
      'Each walk-through again, step by step. Practise again shows its cards once more the next time you fly that mode; it never starts, resets or answers anything, and nothing is saved.',
    'howto-read': 'read in this tab',
    'howto-unread': 'not read yet',
    'howto-practise': 'Practise again',
    'howto-lab': 'Open the Lagrange lab: its cards start there',
    'lesson-flight': 'Manual flight · star and moon',
    'lesson-demo': 'Hohmann transfer · star only',
    'lesson-voyage': 'The Ice Run · star only',
    'lesson-lab': 'Lagrange lab · rotating frame',
    'hero-alt':
      'An original research tug above a sunlit world. Decorative illustration, not the simulated view.',
    'hero-eyebrow': 'FLIGHT LAB / 01',
    'hero-title': 'Fall into an orbit.',
    'hero-line1': 'A little thrust. An entirely different journey.',
    'hero-line2': 'Explore the quiet mechanics of getting somewhere.',
    'art-caption': "RESEARCH TUG / ARTIST'S IMPRESSION",
    'chart-eyebrow': 'LIVE / TOP-DOWN',
    'chart-title': 'Orbital plane',
    rate: 'Time',
    'map-label':
      'Live orbital plot. Ship position and velocity are also reported in the flight data panel.',
    'legend-tug': 'Research tug',
    'legend-moon': 'Moon',
    'legend-moon-ref': 'Moon (reference, no pull)',
    'legend-path': 'Flown path',
    'legend-velocity': 'Velocity × 0.45 T',
    'legend-reference': 'Reference circles',
    'btn-voyage': 'Fly the ice run',
    'btn-pilot': 'Take control',
    'btn-demo': 'Watch a Hohmann transfer',
    'lab-link': 'Explore Lagrange points →',
    'flight-data': 'FLIGHT DATA',
    't-radius': 'Radius',
    't-speed': 'Speed',
    't-energy': 'Energy, star only',
    't-distance': 'Moon distance',
    't-relative': 'Relative speed',
    't-elapsed': 'Elapsed time',
    't-dv': 'Applied Δv',
    'flight-controls': 'Flight controls',
    'ctl-left': 'Turn left',
    'ctl-burn': 'Hold to burn',
    'ctl-right': 'Turn right',
    'ctl-thrust': 'THRUST',
    reset: 'Reset',
    'foot-units':
      'Dimensionless units: length L, time T. Ship and star symbols enlarged for visibility.',
    'foot-keys':
      'Heading ≠ velocity · Flight: hold A / W / D · Ice run: hold W / S / M · P to pause · N mutes the music · Nothing is saved',
    'p-resume': 'Resume',
    'p-pause': 'Pause',
    'p-complete': 'Complete',
    'mode-manual': 'MANUAL',
    'mode-demo': 'DEMONSTRATION',
    'm-flight-title': 'Meet the moon.',
    'm-flight-copy':
      'Close to within 0.15 L and match its velocity to within 0.25 L/T. Turning changes where the engine points, not where you drift.',
    'm-demo-title': 'Two burns. A new orbit.',
    'm-demo-copy':
      'Watch a star-only transfer from radius 1 to 2. The moon is a position reference; its gravity is off in this demonstration.',
    'step-manual': 'MANUAL FLIGHT',
    'step-demo-0': '01 / PARKING ORBIT',
    'step-demo-1': '02 / TRANSFER ELLIPSE',
    'step-demo-2': '03 / CIRCULARIZE',
    'g-manual': 'Point the nose, then burn. Your momentum does the rest.',
    'g-demo-0': 'Coast to the departure point. The first impulse will stretch the orbit.',
    'g-demo-1': 'Engine off. Follow the ellipse to its farthest point, at radius 2.',
    'g-demo-2': 'The second impulse matches circular speed. Your new orbit holds at radius 2.',
    's-impact': 'STAR IMPACT / RESET TO RETRY',
    's-rendezvous': 'RENDEZVOUS ACHIEVED',
    's-transfer': 'TRANSFER COMPLETE / r ≈ 2',
    's-paused': 'PAUSED / READY TO FLY',
    's-impulse': 'IMPULSE APPLIED',
    's-burn': 'ENGINE BURN / THRUST ON',
    's-demo-coast': 'DEMO / COASTING',
    's-manual-coast': 'MANUAL / COASTING',
    's-loading': 'Loading orbital engine…',
    's-failed': 'Could not load the orbital engine. Reload to retry.',
    'note-auto': 'Auto fit',
    'note-fixed': 'Fixed scale',
    'note-grid': '1 grid interval = {n} L',
    'c-star': 'STAR',
    'c-tug': 'TUG',
    'c-moon-ref': 'MOON / REFERENCE',
    'c-moon-rdv': 'MOON / RENDEZVOUS',
    'v-tank': 'Tank',
    'v-red': 'In the red',
    'v-tows': 'Tows',
    'v-target': 'Target ring',
    'v-apo': 'Apoapsis, read',
    'v-peri': 'Periapsis, read',
    'v-match': 'Match error',
    'v-clock': 'Mission clock',
    'legend-target': 'Target ring',
    'legend-read': 'Orbit the gauges read',
    'voyage-controls': 'Ice run controls',
    'ctl-raise-aria': 'Hold to raise',
    'ctl-lower-aria': 'Hold to lower',
    'ctl-match-aria': 'Hold to match',
    'ctl-raise': 'RAISE',
    'ctl-lower': 'LOWER',
    'ctl-match': 'MATCH',
    restart: 'Restart',
    'mode-voyage': 'THE ICE RUN',
    'leg-0': 'LEG 1 / 5 · LEAVING THE DOCK',
    'leg-1': 'LEG 2 / 5 · THE CLIMB TO THE BUOY',
    'leg-2': 'LEG 3 / 5 · BELOW THE FLARE FRONT',
    'leg-3': 'LEG 4 / 5 · THE FLARE',
    'leg-4': 'LEG 5 / 5 · THE LAST LEG',
    'leg-done': 'ARRIVED',
    'vg-over': 'The run is over.',
    'vg-drift': 'Engine dead. A drone from the dock is on its way with fuel.',
    'vg-grappled': 'Grappled. The pod is pumping across: {held} of {need} T.',
    'vg-pod': "Round off on the pod's ring, then cut the engine. It only reaches for a quiet tug.",
    'vg-ring':
      'Raise or Lower until the dashed orbit touches the green ring, coast to the ring, then Match.',
    'vs-complete': 'RUN COMPLETE',
    'vs-channel': 'ON THE CHANNEL',
    'vs-dry': 'TANK DRY / DRIFTING',
    'vs-raise': 'RAISE / PROGRADE BURN',
    'vs-lower': 'LOWER / RETROGRADE BURN',
    'vs-match': 'MATCH / ROUNDING THE ORBIT',
    'vs-red': 'COASTING / TANK IN THE RED',
    'vs-coast': 'COASTING',
    'vb-clear': 'LEG CLEARED',
    'vb-miss': 'GRAPPLE MISSED / THE POD COMES ROUND AGAIN',
    'vb-drone': 'TANK DRY / DRONE ON ITS WAY',
    'vb-tow': 'TANK DRY / TOWED BACK BY LAMP QUAY',
    'ring-pod': "ILSE'S POD",
    'ring-quay': 'LAMP QUAY',
    'ring-buoy': 'BUOY',
    'ring-target': 'TARGET',
    'w-eyebrow': 'THE ICE RUN',
    'w-title': 'Carry the last ice out.',
    'w-copy':
      'Five legs around the star, from the inner dock to Lamp Quay. Hold RAISE or LOWER until the dashed orbit touches the green ring, coast to it, then hold MATCH.',
    'w-start': 'Start the ice run',
    'w-more': 'Free flight and the Hohmann demonstration are under “Your flight”.',
    'your-flight': 'YOUR FLIGHT',
    'm-voyage-title': 'Carry the ice out.',
    'm-quay-title': 'Lamp Quay.',
    'm-voyage-copy':
      'Five legs from the inner dock to Lamp Quay, around the star only: the moon is drawn as a reference and does not pull. Fuel is the ice you were meant to deliver. Two burns per leg is the rule.',
    'lb-back': '← Orbital observatory',
    'lb-mark': 'GRAVITY WELL / LAB 02',
    'lb-lang-label': 'Switch the laboratory to Japanese',
    'lb-eyebrow': 'THE ROTATING FRAME',
    'lb-title': 'Five places to keep pace.',
    'lb-intro':
      'Two orbiting masses, one weightless traveller. Rotate with the pair and their five equilibrium points stand still.',
    'lb-lab': 'Lagrange laboratory',
    'lb-map': 'Zero-velocity map',
    'lb-map-aria':
      'Rotating frame: L1 to L5, the two masses, the traveller and the zero-velocity boundary',
    'lb-forbidden': 'Forbidden: 2Ω < displayed C',
    'lb-zero': 'Zero velocity',
    'lb-path': "Traveller's path",
    'lb-primary': 'primary',
    'lb-secondary': 'secondary',
    'lb-const': 'Does C stay constant?',
    'lb-jacobi-aria': 'Jacobi constant error against elapsed time',
    'lb-try': 'TRY AN ORBIT',
    'lb-l4': 'L4 libration',
    'lb-l1': 'L1 passage',
    'lb-mass': 'Secondary mass fraction',
    'lb-neck': 'Compare the L1 neck',
    'lb-opt0': "Traveller's C",
    'lb-opt1': 'Closed · C(L1) + 0.01',
    'lb-opt2': 'Open · C(L1) − 0.01',
    'lb-time': 'Time',
    'lb-c': "Traveller's C",
    'lb-bc': 'Boundary C',
    'lb-maxdc': 'Maximum |ΔC|',
    'lb-mu': 'Secondary mass fraction μ',
    'lb-periods': 'L4 libration periods',
    'lb-g4': 'L4 growth rate',
    'lb-g1': 'L1 growth rate',
    'lb-hill': 'Hill radius',
    'lb-note1':
      "Both masses move around their common centre. This lab uses total GM = separation = angular frequency = 1. It is a separate model from the fixed-star flight and Ice Run. L4 and L5 are linearly stable only while μ is below Routh's limit 0.03852; L1–L3 are saddles at every μ. The inertial view shows the same C trajectory without rotating with the pair.",
    'lb-note2':
      'The point masses are singular. The run stops at 60 T or before a step exceeds |ΔC| = 1e−6. An open neck permits passage; it does not promise one.',
    'lb-balance': 'Where the forces balance',
    'lb-balance-note':
      'Coordinates in the rotating frame; velocity is zero at equilibrium. L4 and L5 form equilateral triangles with the masses.',
    'lb-point': 'Point',
    'lb-foot': 'Numerical model and contours: C → WebAssembly. No server, saved data or audio.',
    'lb-back2': 'Back to free flight and The Ice Run →',
    'lb-stopped': 'Stopped',
    'lb-start': 'Start',
    'lb-exp-l1': 'Through the L1 gateway.',
    'lb-exp-l4': 'A little nudge at L4.',
    'lb-g-l1':
      'The traveller starts to the left of L1, moving right. Watch it pass the gateway; the primaries stay fixed in this rotating view.',
    'lb-g-l4':
      'The displaced traveller loops near L4. Let it run, then compare the open and closed boundaries around L1.',
    'lb-rs-close':
      'Stopped before a close encounter exceeds the accuracy budget. Reset to try again.',
    'lb-rs-done': '60 T observation complete. Reset to start again.',
    'lb-rs-ready': 'Ready / time paused',
    'lb-rs-coast': 'Coasting / no thrust',
    'lb-rs-failed': 'Could not load the C engine. Reload to retry.',
    'lb-rs-loading': 'Loading orbital engine…',
    'lb-stable': "μ is below Routh's limit {routh}: L4 and L5 are linearly stable.",
    'lb-unstable':
      "μ is above Routh's limit {routh}: a nudge at L4 spirals away, e-folding every {fold} T.",
    'lb-none': 'none (unstable)',
    'lb-view-in': 'View: inertial frame',
    'lb-view-rot': 'View: rotating frame',
    'lb-frame-in': 'Inertial · the pair turns once per 2π T',
    'lb-frame-rot': 'Rotating with the pair · separation 1 L',
    'lb-cmp-other':
      'Comparison only: grey regions use the selected boundary C. The amber traveller keeps its own C, shown in the data panel.',
    'lb-cmp-own':
      'The boundary uses the traveller’s initial C; it cannot enter the grey regions while C is conserved.',
    'legend-gauge':
      'Corner gauge: tank (outer, red line) · ring fit (inner) · match error L/T (centre) · legs',
    'rec-btn': 'Records {pct}%',
    'rec-title': 'Records',
    'rec-close': 'Close',
    'rec-new': 'NEW',
    'rec-locked-aria': 'Locked: {hint}',
    'rec-unlocked-aria': '{title}: {desc}',
    'rec-shelf-scenes': 'Scenes Read',
    'rec-shelf-endings': 'Endings Reached',
    'rec-shelf-routes': 'Buoy Paths',
    'rec-shelf-feats': 'Flight Feats',
    'rec-scene.dock-title': 'The inner dock',
    'rec-scene.dock-desc': 'Ilse loads the last fuel and sets the two-burn rule.',
    'rec-scene.dock-hint': 'Begin the Ice Run.',
    'rec-scene.route-title': 'Two buoys',
    'rec-scene.route-desc': 'Pell calls down about the rations and two lit buoys ahead.',
    'rec-scene.route-hint': 'Complete the first leg of the Ice Run.',
    'rec-scene.beacon-title': 'The first lamp',
    'rec-scene.beacon-desc': 'The buoy cache refills the tank and Pell lights the first lamp.',
    'rec-scene.beacon-hint': 'Complete the leg after the first fork.',
    'rec-scene.flare-title': 'The early flare',
    'rec-scene.flare-desc': 'The solar flare arrives three weeks ahead of schedule.',
    'rec-scene.flare-hint': 'Advance the story to learn more.',
    'rec-scene.ilse-title': 'The reserve pod',
    'rec-scene.ilse-desc': 'Ilse stays at the pumps and sends a pod down to a lower ring.',
    'rec-scene.ilse-hint': 'Advance the story to learn more.',
    'rec-scene.silence-title': 'Static on the channel',
    'rec-scene.silence-desc': 'The voice channel breaks off and you count the final burn alone.',
    'rec-scene.silence-hint': 'Advance the story to learn more.',
    'rec-scene.quay-title': 'Lamp Quay',
    'rec-scene.quay-desc': 'The hold of ice reaches Lamp Quay and the second lamp is lit.',
    'rec-scene.quay-hint': 'Reach the end of the Ice Run.',
    'rec-ending.turned-title': 'The pod on the hull',
    'rec-ending.turned-desc':
      'You turned back for the reserve pod and reached Lamp Quay carrying it.',
    'rec-ending.turned-hint': 'Finish the Ice Run along one branch of the late choice.',
    'rec-ending.held-title': 'Full cups tonight',
    'rec-ending.held-desc': 'You held heading for Lamp Quay and brought the ice home early.',
    'rec-ending.held-hint': 'Finish the Ice Run along the other branch of the late choice.',
    'rec-route.lark-title': 'Near buoy Lark',
    'rec-route.lark-desc': 'Took the shorter climb to the drained near buoy.',
    'rec-route.lark-hint': 'Choose the near buoy at the first fork.',
    'rec-route.wick-title': 'Far buoy Wick',
    'rec-route.wick-desc': 'Climbed to the far buoy to receive spare fuel down the well.',
    'rec-route.wick-hint': 'Choose the far buoy at the first fork.',
    'rec-feat.first_leg-title': 'First ring matched',
    'rec-feat.first_leg-desc': 'Circularized cleanly on the first target ring.',
    'rec-feat.first_leg-hint': 'Complete the first leg of the Ice Run.',
    'rec-feat.clean_run-title': 'No tow needed',
    'rec-feat.clean_run-desc': 'Finished all five legs to Lamp Quay with zero tows.',
    'rec-feat.clean_run-hint': 'Finish all five legs with zero tows.',
    'rec-feat.hohmann-title': 'Two-burn transfer',
    'rec-feat.hohmann-desc': 'Watched a full Hohmann transfer circularize on the outer orbit.',
    'rec-feat.hohmann-hint': 'Watch the Hohmann demonstration to completion.',
    'rec-feat.manual_burn-title': 'Manual thrust',
    'rec-feat.manual_burn-desc': 'Fired the tug engine under manual control in free flight.',
    'rec-feat.manual_burn-hint': 'Take manual control and fire the thruster.',
  },
  ja: {
    lang: 'English',
    'lang-label': '観測所を英語に切り替える',
    home: 'Gravity Well のはじめへ',
    mastnote: '軌道力学の観測所',
    local: 'この端末で計算',
    mute: '音楽を消す',
    play: '音楽を流す',
    'mute-on': '音楽あり · N で消す',
    'mute-off': '音楽なし · N で流す',
    'burst-cleared': '区間 {n} / 5 達成',
    'burst-matched': '目標輪に乗った · 軌道が一致',
    'res-leg': '区間 {n} / 5 達成',
    'res-reached': '区間 {n} / 5 に到達',
    'res-quay': '氷の航行 · 5 / 5 区間を飛んだ',
    'res-tank': 'タンクの残り',
    'res-tows': '救援(1 回ごとに失敗)',
    'res-red': '赤の時間',
    'res-clock': '航行の時計',
    'coach-skip': '飛ばす',
    'coach-f-turn': 'A か D(↶ ↷)を押し続けて船首を回す。船は回るが、進む向きは変わらない。',
    'coach-f-burn': 'W(噴射)を押し続ける。速度の矢印(青 ↗)を変えるのは噴射だけ。',
    'coach-f-drift': '手を離して慣性で進む。船首と速度の矢印は別の向き。軌道は C が計算する。',
    'coach-f-reset': 'リセットで船は最初の軌道に戻る。1 回試す。',
    'coach-d-first': 'ここは星だけ(月は引かない)。1 回目の噴射で円が楕円に伸びるのを見る。',
    'coach-d-coast': 'エンジンは止まる。船は楕円に沿っていちばん遠い点、半径 2 まで落ちていく。',
    'coach-d-second':
      '2 回目の噴射で円の速さに合わせ、半径 2 の新しい軌道に乗る。2 回とも C の計算。',
    'coach-d-reset': 'リセットすると 2 回の噴射をもう一度見られる。',
    'coach-v-raise': 'W(上げる)を押し続け、点線の軌道を緑の輪に届かせる。S(下げる)で下がる。',
    'coach-v-coast': '手を離して、緑の輪まで慣性で進む。',
    'coach-v-match': '輪の上で M(合わせる)を押し続け、軌道を丸くする。M は合わせる、N は音楽。',
    'first-red': 'タンクが赤に入った。ここからの噴射は、届けるはずの氷を使う。',
    'first-tow': '救援: Lamp Quay が燃料を送った。航行は続くが、失敗として数える。',
    'first-drift': 'エンジンが止まった。燃料を積んだドローンが向かっている。待つ。',
    'coach-close': '答えを押すと会話が閉じ、航行に戻る。',
    'coach-choose': '答えは 2 つ。選ぶのはあなた。何も代わりに選ばない。',
    'lab-pick': '実験を選ぶ: L4 のゆれ(秤動)か、L1 の門を通る道。',
    'lab-pause': '旅人は C のモデルのまま慣性で進む。1 回止めてみる。操作は旅人を押さない。',
    'lab-view': '見方を慣性系に替える: 同じ C の軌道を、2 つの天体と一緒に回らずに描く。',
    'lab-level': 'L1 のくびれを比べる: 灰色の領域は選んだ C、琥珀の旅人は自分の C のまま。',
    'lab-stop': '実行は決まりで止まった: C が 1 歩で 1e−6 より変わる歩みは取らず、60 T で終わる。',
    howto: '遊び方',
    'howto-title': '手順の札',
    'howto-close': '閉じる',
    'howto-lead':
      'それぞれの導入をもう一度、手順ごとに。「もう一度練習」は、次にその航行を選んだ時に札をもう一度出すだけで、何も始めず・戻さず・答えず、何も保存しない。',
    'howto-read': 'このタブで読んだ',
    'howto-unread': 'まだ読んでいない',
    'howto-practise': 'もう一度練習',
    'howto-lab': 'Lagrange の実験室を開く(札はそこで始まる)',
    'lesson-flight': '手動航行 · 星と月',
    'lesson-demo': 'Hohmann の移り方 · 星だけ',
    'lesson-voyage': '氷の航行 · 星だけ',
    'lesson-lab': 'Lagrange の実験室 · 回転座標系',
    'hero-alt': '日の当たる星の上を飛ぶ独自の調査船の絵。飾りの絵で、計算した図ではない。',
    'hero-eyebrow': '飛行の実験室 / 01',
    'hero-title': '軌道に落ちていく。',
    'hero-line1': '少しの噴射で、まるで違う旅になる。',
    'hero-line2': 'どこかへ着くための静かな仕組みを試す。',
    'art-caption': '調査船 / 想像図',
    'chart-eyebrow': '計算中 / 真上から',
    'chart-title': '軌道の平面',
    rate: '時間',
    'map-label': '計算中の軌道の図。船の位置と速度は飛行データの欄にも出る。',
    'legend-tug': '調査船',
    'legend-moon': '月',
    'legend-moon-ref': '月(位置の目安、引かない)',
    'legend-path': '飛んだ道',
    'legend-velocity': '速度 × 0.45 T',
    'legend-reference': '目安の円',
    'btn-voyage': '氷の航行を飛ぶ',
    'btn-pilot': '自分で操縦する',
    'btn-demo': 'Hohmann の移り方を見る',
    'lab-link': 'Lagrange 点を調べる →',
    'flight-data': '飛行データ',
    't-radius': '半径',
    't-speed': '速さ',
    't-energy': 'エネルギー(星だけ)',
    't-distance': '月までの距離',
    't-relative': '月との相対速度',
    't-elapsed': '経過時間',
    't-dv': '加えた Δv',
    'flight-controls': '操縦',
    'ctl-left': '左に回す',
    'ctl-burn': '押し続けて噴射',
    'ctl-right': '右に回す',
    'ctl-thrust': '噴射',
    reset: 'リセット',
    'foot-units': '単位は次元なし: 長さ L、時間 T。船と星の印は見やすく大きく描いている。',
    'foot-keys':
      '船首の向き ≠ 速度 · 手動航行: A / W / D を押し続ける · 氷の航行: W / S / M を押し続ける · P で一時停止 · N で音楽を消す · 何も保存しない',
    'p-resume': '再開',
    'p-pause': '一時停止',
    'p-complete': '完了',
    'mode-manual': '手動',
    'mode-demo': '実演',
    'm-flight-title': '月に会いに行く。',
    'm-flight-copy':
      '月から 0.15 L 以内に近づき、速度の差を 0.25 L/T 以内にする。回すと変わるのはエンジンの向きで、流れる向きではない。',
    'm-demo-title': '2 回の噴射で、新しい軌道へ。',
    'm-demo-copy':
      '星だけのモデルで、半径 1 から 2 へ移るのを見る。月は位置の目安で、この実演では月の重力を切っている。',
    'step-manual': '手動航行',
    'step-demo-0': '01 / 待機の軌道',
    'step-demo-1': '02 / 移る楕円',
    'step-demo-2': '03 / 円に戻す',
    'g-manual': '船首を向けてから噴射。あとは勢いが運ぶ。',
    'g-demo-0': '出発点まで慣性で進む。1 回目の噴射で軌道が伸びる。',
    'g-demo-1': 'エンジンは止まる。楕円に沿っていちばん遠い点、半径 2 まで進む。',
    'g-demo-2': '2 回目の噴射で円の速さに合わせる。新しい軌道は半径 2 で保たれる。',
    's-impact': '星に衝突 / リセットでやり直す',
    's-rendezvous': '月と合流した',
    's-transfer': '移り終えた / r ≈ 2',
    's-paused': '一時停止 / いつでも飛べる',
    's-impulse': '噴射した',
    's-burn': 'エンジン噴射中',
    's-demo-coast': '実演 / 慣性で進む',
    's-manual-coast': '手動 / 慣性で進む',
    's-loading': '軌道の計算を読み込み中…',
    's-failed': '軌道の計算を読み込めなかった。読み込み直す。',
    'note-auto': '自動で合わせた縮尺',
    'note-fixed': '固定の縮尺',
    'note-grid': '目盛り 1 つ = {n} L',
    'c-star': '星',
    'c-tug': '船',
    'c-moon-ref': '月 / 目安',
    'c-moon-rdv': '月 / 合流先',
    'v-tank': 'タンク',
    'v-red': '赤の時間',
    'v-tows': '救援',
    'v-target': '目標輪',
    'v-apo': '遠点(読み)',
    'v-peri': '近点(読み)',
    'v-match': '一致の誤差',
    'v-clock': '航行の時計',
    'legend-target': '目標輪',
    'legend-read': '計器が読む軌道',
    'voyage-controls': '氷の航行の操縦',
    'ctl-raise-aria': '押し続けて上げる',
    'ctl-lower-aria': '押し続けて下げる',
    'ctl-match-aria': '押し続けて合わせる',
    'ctl-raise': '上げる',
    'ctl-lower': '下げる',
    'ctl-match': '合わせる',
    restart: 'やり直す',
    'mode-voyage': '氷の航行',
    'leg-0': '区間 1 / 5 · 港を出る',
    'leg-1': '区間 2 / 5 · ブイへ上る',
    'leg-2': '区間 3 / 5 · フレアの前線の下',
    'leg-3': '区間 4 / 5 · フレア',
    'leg-4': '区間 5 / 5 · 最後の区間',
    'leg-done': '着いた',
    'vg-over': '航行は終わった。',
    'vg-drift': 'エンジンが止まった。港から燃料を積んだドローンが向かっている。',
    'vg-grappled': 'つかんだ。ポッドが燃料を移している: {held} / {need} T。',
    'vg-pod': 'ポッドの輪の上で軌道を丸くしてからエンジンを切る。静かな船にしか手を伸ばさない。',
    'vg-ring': '上げるか下げるで点線の軌道を緑の輪に届かせ、輪まで慣性で進んでから合わせる。',
    'vs-complete': '航行完了',
    'vs-channel': '通信中',
    'vs-dry': 'タンクが空 / 漂流中',
    'vs-raise': '上げる / 進む向きに噴射',
    'vs-lower': '下げる / 逆向きに噴射',
    'vs-match': '合わせる / 軌道を丸くしている',
    'vs-red': '慣性で進む / タンクが赤',
    'vs-coast': '慣性で進む',
    'vb-clear': '区間達成',
    'vb-miss': 'つかみ損ねた / ポッドがもう一周して来る',
    'vb-drone': 'タンクが空 / ドローンが向かっている',
    'vb-tow': 'タンクが空 / Lamp Quay が連れ戻した',
    'ring-pod': 'イルゼのポッド',
    'ring-quay': 'LAMP QUAY',
    'ring-buoy': 'ブイ',
    'ring-target': '目標',
    'w-eyebrow': '氷の航行',
    'w-title': '最後の氷を運び出す。',
    'w-copy':
      '星のまわりを 5 区間、内側の港から Lamp Quay へ。点線の軌道が緑の輪に届くまで「上げる」か「下げる」を押し続け、輪まで慣性で進み、「合わせる」を押し続ける。',
    'w-start': '氷の航行を始める',
    'w-more': '自由な航行と Hohmann の実演は「あなたの航行」の欄にある。',
    'your-flight': 'あなたの航行',
    'm-voyage-title': '氷を運び出す。',
    'm-quay-title': 'Lamp Quay。',
    'm-voyage-copy':
      '内側の港から Lamp Quay まで 5 区間、星だけのモデル: 月は目安として描くだけで引かない。燃料は届けるはずだった氷。1 区間に噴射 2 回が決まり。',
    'lb-back': '← 軌道の観測所',
    'lb-mark': 'GRAVITY WELL / 実験室 02',
    'lb-lang-label': '実験室を英語に切り替える',
    'lb-eyebrow': '回転する座標系',
    'lb-title': '並んで回れる 5 つの場所。',
    'lb-intro':
      '回り合う 2 つの天体と、重さのない旅人 1 人。2 つと一緒に回ると、5 つのつり合いの点が止まって見える。',
    'lb-lab': 'Lagrange の実験室',
    'lb-map': '速度ゼロの地図',
    'lb-map-aria': '回転系: L1〜L5、2 つの天体、旅人と速度ゼロの境界',
    'lb-forbidden': '入れない領域: 2Ω < 表示中の C',
    'lb-zero': '速度ゼロの線',
    'lb-path': '旅人の道',
    'lb-primary': '主星',
    'lb-secondary': '伴星',
    'lb-const': 'C は一定のままか?',
    'lb-jacobi-aria': '経過時間に対するヤコビ定数の誤差',
    'lb-try': '軌道を試す',
    'lb-l4': 'L4 のゆれ',
    'lb-l1': 'L1 を通る',
    'lb-mass': '伴星の質量比',
    'lb-neck': 'L1 のくびれを比べる',
    'lb-opt0': '旅人の C',
    'lb-opt1': '閉じる · C(L1) + 0.01',
    'lb-opt2': '開く · C(L1) − 0.01',
    'lb-time': '時間',
    'lb-c': '旅人の C',
    'lb-bc': '境界の C',
    'lb-maxdc': '|ΔC| の最大',
    'lb-mu': '伴星の質量比 μ',
    'lb-periods': 'L4 のゆれの周期',
    'lb-g4': 'L4 の成長率',
    'lb-g1': 'L1 の成長率',
    'lb-hill': 'ヒル半径',
    'lb-note1':
      '2 つの天体は共通の重心のまわりを回る。この実験室は GM の合計 = 間隔 = 角速度 = 1。星を固定した航行・氷の航行とは別のモデル。L4 と L5 が線形に安定なのは μ が Routh の限界 0.03852 より小さい間だけで、L1〜L3 はどの μ でも鞍点。慣性系の見方は同じ C の軌道を、2 つと一緒に回らずに描く。',
    'lb-note2':
      '点の天体は特異点。実行は 60 T か、1 歩で |ΔC| が 1e−6 を超える前に止まる。開いたくびれは通り抜けを許すが、通ると約束はしない。',
    'lb-balance': '力がつり合う場所',
    'lb-balance-note':
      '回転系での座標。つり合いの点で速度はゼロ。L4 と L5 は 2 つの天体と正三角形をつくる。',
    'lb-point': '点',
    'lb-foot': '数値のモデルと等高線: C → WebAssembly。サーバー・保存・音はない。',
    'lb-back2': '自由な航行と氷の航行へ戻る →',
    'lb-stopped': '止まった',
    'lb-start': '始める',
    'lb-exp-l1': 'L1 の門を通る。',
    'lb-exp-l4': 'L4 で少し押す。',
    'lb-g-l1':
      '旅人は L1 の左から右へ動き出す。門を通るのを見る。この回転系では 2 つの天体は止まって見える。',
    'lb-g-l4':
      'ずらした旅人が L4 の近くを回る。走らせてから、L1 まわりの開いた境界と閉じた境界を比べる。',
    'lb-rs-close': '近づきすぎて精度の予算を超える前に止めた。リセットでやり直す。',
    'lb-rs-done': '60 T の観測が終わった。リセットで始めからやり直す。',
    'lb-rs-ready': '準備できた / 時間は止まっている',
    'lb-rs-coast': '慣性で進む / 噴射なし',
    'lb-rs-failed': 'C の計算を読み込めなかった。読み込み直す。',
    'lb-rs-loading': '軌道の計算を読み込み中…',
    'lb-stable': 'μ は Routh の限界 {routh} より小さい: L4 と L5 は線形に安定。',
    'lb-unstable':
      'μ は Routh の限界 {routh} より大きい: L4 で押すと渦を巻いて離れ、{fold} T ごとに e 倍になる。',
    'lb-none': 'なし(不安定)',
    'lb-view-in': '見方: 慣性系',
    'lb-view-rot': '見方: 回転系',
    'lb-frame-in': '慣性系 · 2 つの天体は 2π T で 1 周',
    'lb-frame-rot': '2 つと一緒に回る · 間隔 1 L',
    'lb-cmp-other':
      '比べるだけ: 灰色の領域は選んだ境界の C。琥珀の旅人は自分の C のまま(データの欄)。',
    'lb-cmp-own': '境界は旅人のはじめの C。C が保たれる間、旅人は灰色の領域に入れない。',
    'legend-gauge':
      '隅の計器: タンク(外の輪・赤の線)・目標輪との近さ(内の輪)・一致の誤差 L/T(中央)・区間',
    'rec-btn': '記録 {pct}%',
    'rec-title': '記録',
    'rec-close': '閉じる',
    'rec-new': '新',
    'rec-locked-aria': 'まだ: {hint}',
    'rec-unlocked-aria': '{title}: {desc}',
    'rec-shelf-scenes': '読んだ場面',
    'rec-shelf-endings': '着いた結末',
    'rec-shelf-routes': 'ブイの分かれ道',
    'rec-shelf-feats': '航行と観測',
    'rec-scene.dock-title': '内側のドック',
    'rec-scene.dock-desc': 'イルゼが最後の燃料を積み、二回の噴射の決まりを渡す。',
    'rec-scene.dock-hint': '氷の便を始める。',
    'rec-scene.route-title': '二つのブイ',
    'rec-scene.route-desc': 'ペルが配給の状況を伝え、二つの灯るブイから選ぶ。',
    'rec-scene.route-hint': '氷の便の最初の区間を終える。',
    'rec-scene.beacon-title': '一つ目の灯り',
    'rec-scene.beacon-desc': 'ブイの備蓄を受け取り、ペルが一つ目の灯りをともす。',
    'rec-scene.beacon-hint': '最初の分岐の先の区間を終える。',
    'rec-scene.flare-title': '早い太陽フレア',
    'rec-scene.flare-desc': '太陽フレアが予定より三週間早く届く。',
    'rec-scene.flare-hint': '物語を進めると分かる。',
    'rec-scene.ilse-title': '予備ポッド',
    'rec-scene.ilse-desc': 'イルゼはポンプに残り、下の輪へポッドを降ろす。',
    'rec-scene.ilse-hint': '物語を進めると分かる。',
    'rec-scene.silence-title': '途切れた通信',
    'rec-scene.silence-desc': '通話が雑音に変わり、最後の噴射を一人で数える。',
    'rec-scene.silence-hint': '物語を進めると分かる。',
    'rec-scene.quay-title': 'ランプ岸壁',
    'rec-scene.quay-desc': '氷の積荷がランプ岸壁へ届き、二つ目の灯りがともる。',
    'rec-scene.quay-hint': '氷の便を最後まで飛び切る。',
    'rec-ending.turned-title': '船体の予備ポッド',
    'rec-ending.turned-desc': '予備ポッドを回収してからランプ岸壁へたどり着いた。',
    'rec-ending.turned-hint': '終盤の分岐で片方の道を選び終える。',
    'rec-ending.held-title': '今夜は満杯の杯',
    'rec-ending.held-desc': '針路を保ち、早く氷をランプ岸壁へ届けた。',
    'rec-ending.held-hint': '終盤の分岐でもう片方の道を選び終える。',
    'rec-route.lark-title': '近いブイ・ラーク',
    'rec-route.lark-desc': '短い上昇で近いブイを選んだ。',
    'rec-route.lark-hint': '最初の分岐で近いブイを選ぶ。',
    'rec-route.wick-title': '遠いブイ・ウィック',
    'rec-route.wick-desc': '遠いブイへ上がり、予備燃料を受け取った。',
    'rec-route.wick-hint': '最初の分岐で遠いブイを選ぶ。',
    'rec-feat.first_leg-title': '最初の輪に一致',
    'rec-feat.first_leg-desc': '最初の目標の輪に円軌道を合わせた。',
    'rec-feat.first_leg-hint': '氷の便で最初の目標の輪に合わせる。',
    'rec-feat.clean_run-title': '曳航ゼロの航行',
    'rec-feat.clean_run-desc': '一度も曳航されずに全五区間を飛び切った。',
    'rec-feat.clean_run-hint': '曳航 0 回のまま全五区間を終える。',
    'rec-feat.hohmann-title': '二回噴射の遷移',
    'rec-feat.hohmann-desc': 'ホーマン遷移のデモを円軌道化まで見届けた。',
    'rec-feat.hohmann-hint': 'ホーマン遷移のデモを最後まで見る。',
    'rec-feat.manual_burn-title': '手動の噴射',
    'rec-feat.manual_burn-desc': '手動操縦でエンジンを吹かして軌道を変えた。',
    'rec-feat.manual_burn-hint': '手動操縦に切り替えて推進する。',
  },
};

/** @type {Lang} */
let current = 'en';
/** @type {((lang: Lang) => void)[]} */
const listeners = [];

export const getLang = () => current;

/**
 * The word for `key` in the current language, or the English word when it has no translation yet.
 * @param {string} key
 */
export function obs(key) {
  return OBS[current][key] ?? OBS.en[key] ?? key;
}

/**
 * Whether `key` has its own word in the current language (false: the English fallback is shown).
 * @param {string} key
 */
export const translated = (key) => key in OBS[current];

/**
 * Runs `listener` after every language switch (screens that write their own words redraw them).
 * @param {(lang: Lang) => void} listener
 */
export function onLang(listener) {
  listeners.push(listener);
}

/**
 * Marks `el` lang="en" while the page is Japanese and `english` says its words are still English.
 * @param {HTMLElement} el
 * @param {boolean} english
 */
export function fallback(el, english) {
  // A translated element inside a section still marked English names its own language (#78).
  if (current === 'en') el.removeAttribute('lang');
  else el.lang = english ? 'en' : current;
}

/**
 * Words every [data-i18n] element; [data-i18n-aria] sets aria-label. Sections that wait for their own
 * child Issue carry [data-i18n-fallback] and are marked lang="en" while the page is Japanese.
 * @param {ParentNode} root
 */
function paint(root) {
  for (const el of root.querySelectorAll('[data-i18n]')) {
    if (!(el instanceof HTMLElement)) continue;
    const key = el.dataset.i18n ?? '';
    el.textContent = obs(key);
    fallback(el, !translated(key));
  }
  for (const el of root.querySelectorAll('[data-i18n-aria]')) {
    if (el instanceof HTMLElement) el.setAttribute('aria-label', obs(el.dataset.i18nAria ?? ''));
  }
  for (const el of root.querySelectorAll('[data-i18n-alt]')) {
    if (el instanceof HTMLImageElement) el.alt = obs(el.dataset.i18nAlt ?? '');
  }
  for (const el of root.querySelectorAll('[data-i18n-fallback]'))
    if (el instanceof HTMLElement) fallback(el, true);
}

/**
 * Writes the word for `key` into `el` and marks its language (dynamic words of the screens).
 * @param {HTMLElement} el
 * @param {string} key
 * @param {Record<string, string>} [values] each {name} replaced by its value
 */
export function say(el, key, values = {}) {
  const words = obs(key).replace(/\{(\w+)\}/g, (whole, name) => values[name] ?? whole);
  if (el.textContent !== words) el.textContent = words;
  fallback(el, !translated(key));
}

/**
 * Switches the observatory to `lang`: html lang, the dictionary words, the fallback marks, then the
 * listeners. Nothing is stored: a reload starts from the ?lang= of the address.
 * @param {Lang} lang
 */
export function setLang(lang) {
  current = lang;
  document.documentElement.lang = lang;
  paint(document);
  for (const listener of listeners) listener(lang);
}

/** The language a page starts in: ?lang=ja, otherwise English. */
export const startLang = () =>
  /** @type {Lang} */ (new URLSearchParams(location.search).get('lang') === 'ja' ? 'ja' : 'en');
