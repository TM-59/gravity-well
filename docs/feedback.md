# Achievements and progress in The Ice Run (#70, #71, #72; part A of parent #37)

Achievements exist only in The Ice Run. The measurement charts of manual flight, the Hohmann demo and Lagrange observation get no win or loss effects.
The effects live only in the drawing layer (`web/celebrate.js` and `drawVoyageMoments` / `legResult` in `web/app.js`);
the orbit, fuel, target ring, verdicts (C's `CLEAR_A`, `CLEAR_E`), rescues, story effects and the bench do not change. No randomness (golden-angle placement).

## Moments of achievement (A1 #70, A3 #72)

| Moment (C value) | What | How much of the screen | Seconds |
| -- | -- | -- | -- |
| A hop cleared (`leg` grows and a scene opens) | a result card above the scene: a large "Hop n / 5 done", 5 dots, tank, rescues, time in the red | the full width of the scene frame | until the scene is closed |
| The clear banner shows on the chart (`banner` = 1, no scene) | green light over the whole chart, 3 rings spreading from the target ring, 36 ice shards, large "Hop n / 5 done" and "On the target ring" | the whole chart | 2.4 s (stops if a scene opens) |
| Lamp Quay (scene quay, the ending) | a gold card above the ending: "5 / 5 hops flown", dots, tank, rescues, time in the red, the flight clock | the full width of the scene frame | until the scene is closed |

## Not to be confused with achievement

| State | How it is shown |
| -- | -- |
| Rescues (`tows`: tank empty, towed back) | the existing failure banner (amber) as before. On the result card an amber row "rescues (each one a failure)". No light or shards |
| Time in the red (`red`) | an amber row on the result card (normal colour when 0) |
| Heavy scenes (flare, Ilse, silence) | C clears the banner. The result is only one grey line "Reached hop n / 5", without green, gold or light, and any running light stops |
| Missed capture (`banner` = 3) | the existing failure banner as before |

## In progress (A2 #71)

| What | Where | Value read (C) |
| -- | -- | -- |
| Tank (outer ring, red-line mark) | top-right corner of the chart (72 px) | `fuel`, `redLine` (the full scale is 0.8, the same as the instrument bar) |
| Closeness to the target ring (inner ring) | same | the semi-major axis of the wobbling readings (`apoRead`, `periRead`) and `target`. Green inside the 4 % that C counts as cleared. The faint arc is the reading wobble (`wobble`) |
| Pumping from the pod | same (thin inner ring) | `held` / `holdNeed` |
| Match error | same (the number in the centre, L/T) | `matchError` |
| Hop | same (5 dots below) | `leg` |
| Burning / tank in the red | the outer frame of the chart (blue / amber) | `command`, `drift`, `fuel` < `redLine` |

The instrument shows the wobbling reading, not the true orbit (keeping the story's "display wobble"). The ship's heading and velocity vector are drawn as before on the chart.
Nothing is shown while a scene is open or after Lamp Quay. The legend explains the "corner gauge" in Japanese and English.

## Reduced motion

With `prefers-reduced-motion: reduce`, spreading rings, shards and bouncing text are not shown; the green light and the text stay still and fade over 2.4 s. The outer frame does not pulse.

## Verification

"an ordinary leg opens its scene with the result", "the cleared leg bursts over the chart",
"no burst over a heavy scene", "a heavy scene shows the leg as one plain line" and "Lamp Quay stacks up the whole run" in `make smoke`.
Real screenshots: `docs/images/ice-run-cleared.jpg` (the achievement light), `ice-run-choice.jpg` (the hop card), `ice-run-bottom.jpg` (the one line of a heavy scene),
`ice-run-ending.jpg` (the Lamp Quay card), `ice-run.jpg` (the corner gauge).
