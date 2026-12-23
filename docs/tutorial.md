# 初めての導入(#73 B1・#74 B2・#75 B3・#76 B4・#77 B5、親 #37 の B)

`web/coach.js` の札が 1 枚ずつ操作を光らせ、C の値があなたの入力(または実演の噴射)を返すまで待つ。
札は何も押さず、C の値を変えない。読んだ印は同じタブの中だけ(localStorage・サーバーなし)。言葉は辞書 `web/i18n.js` の `coach-*`(日英)。
札は図の左上(状態の下、隅の計器の左)、縦持ちの電話では図の下、横持ちの電話では右の欄の上に出る。場面が開いている間は隠れる(場面の答えを押せるように)。

## 手順と待つ物

| 導入                 | 段 | 光らせる物             | 待つ物(C の値・入力)                                      |
| -------------------- | -- | ---------------------- | ----------------------------------------------------------- |
| 手動航行(B1)       | 1  | A(左に回す)          | 船首の向き `heading` が始めから 0.5 rad 以上変わる           |
|                      | 2  | W(噴射)              | 加えた Δv `dv` > 0.005                                      |
|                      | 3  | 図                     | 噴射を止めて 2 T 以上慣性で進む(`dv` が変わらない `time`)  |
|                      | 4  | Reset                  | Reset を押す                                                |
| Hohmann の実演(B2) | 1  | 図                     | 1 回目の噴射(`phase` ≥ 1)。星だけで月は引かないと書く      |
|                      | 2  | 図                     | 楕円に沿って遠い点へ(`phase` ≥ 2)                          |
|                      | 3  | 図                     | 2 回目の噴射で半径 2(`status` = 3)。2 回とも C の計算       |
|                      | 4  | Reset                  | Reset を押す(もう一度見る)                                 |
| The Ice Run(B3)    | 1  | W(上げる)            | 上げる・下げるを C に送った(`command` 1 か 2)              |
|                      | 2  | 図                     | 手を離して目標輪の 5 % 以内まで慣性で進む                    |
|                      | 3  | M(合わせる)          | 合わせるを C に送った(`command` 3)。M と N(音楽)を分けて書く |

## 初めて出た時の短い説明(Ice Run)

| 出来事                         | 説明(6 秒)                                             |
| ------------------------------ | -------------------------------------------------------- |
| タンクが赤(`fuel` < `redLine`) | ここからの噴射は届けるはずの氷を使う                     |
| エンジン停止(`drift` > 0)    | 燃料のドローンが向かっている。待つ                       |
| 救援(`tows` > 0)              | 航行は続くが、失敗として数える                           |
| 最初の会話(1 つの答え)       | 場面の中に「答えを押すと会話が閉じる」                   |
| 最初の選択(2 つの答え)       | 場面の中に「選ぶのはあなた。何も代わりに選ばない」       |

## 状態ごとの期待

- 初回: 航行を選ぶと札が出て、入力までは何秒待っても次へ進まない。
- 飛ばす: その導入は終わり、同じタブでは出ない。別の導入は出る。
- 読み込み直す: 既読は消え、初回に戻る(保存しない)。

## Lagrange の実験室(B4 #76)

札は図の上(頁の流れの中で曲線を覆わない)。旅人と比較の曲線はどちらも C の値で、札は自分の操作だけで進む。

| 段 | 光らせる物       | 待つ物                                   | 札が分けて書く物                                         |
| -- | ---------------- | ---------------------------------------- | -------------------------------------------------------- |
| 1  | L4 / L1 の実験   | プリセットを押す                         | L4 のゆれと L1 の門                                      |
| 2  | 止める           | 走った後に止めるを押す                   | 旅人は C のモデルのまま慣性で進み、操作は押さない        |
| 3  | 見方             | 見方を替える                             | 慣性系は同じ C の軌道を回らずに描く(回転系との違い)     |
| 4  | L1 のくびれの比べ | 比べる C を選ぶ                          | 灰色の領域は選んだ C、旅人は自分の C(比較の曲線と実軌道) |

実行が C の決まり(1 歩で |ΔC| > 1e−6 になる歩みを取らない・60 T で終わる)で止まった時に 6 秒の説明。停止の条件・無音・計算は変えない。

## 遊び方の頁(B5 #77)

「YOUR FLIGHT」の欄の「? 遊び方」で開く。手動航行・Hohmann の実演・Ice Run の手順(札と同じ辞書の鍵)、このタブで読んだか、
「もう一度練習」(読んだ印を消すだけ。次にその航行を選んだ時に札がもう一度出る。何も始めず・戻さず・答えない)、実験室へのリンク。

| 状態     | 期待                                                     |
| -------- | -------------------------------------------------------- |
| 初回     | 全部「まだ読んでいない」。航行を選ぶと札が出る             |
| 既読     | 終えた・飛ばした導入は「このタブで読んだ」                 |
| 飛ばす   | 札の「飛ばす」で既読になり、同じタブでは出ない             |
| 再練習   | 既読の印だけが消え、時計・Δv・モード・一時停止は同じ       |
| 新しいタブ | 既読は保存しないので全部未読                             |

## 確かめ

`make smoke` の「the first flight shows the coach card」「the card waits until you turn」「waiting alone does not move the card」
「a real turn moves to the burn card」「a burn and a coast move to the reset card」「reset finishes the flight lesson」
「the demonstration has its own lesson」「Skip ends a lesson and remembers it for the tab」「what was read is not stored」
「the ice run lesson finishes on real raise, coast and match」。
実験室: `make smoke` の lagrange-smoke「the lab shows its walk-through card」「the first card lights the presets」「the card waits for a preset」
「a real preset and pause move to the view card」(4 つの画面の大きさ)。遊び方:「the how-to-play page opens」「the page marks read and unread lessons for this tab」
「the page lists every step of a lesson」「practise again closes the page」「practise again only forgets the read mark」「the practised lesson runs once more」。
