# First-time onboarding (#73 B1, #74 B2, #75 B3, #76 B4, #77 B5; part B of parent #37)

The cards in `web/coach.js` highlight one control at a time and wait until the C values report your input (or the demo's burn).
The cards press nothing and do not change the C values. The read marks live only within the same tab (no localStorage or server). The words are `coach-*` in the dictionary `web/i18n.js` (Japanese and English).
The card appears at the top left of the chart (below the status, left of the corner instrument), below the chart on a portrait phone, and at the top of the right column on a landscape phone. It is hidden while a scene is open (so the scene's answers can be pressed).

## Steps and what they wait for

| Onboarding | Step | Highlighted | Waits for (C value, input) |
| -- | -- | -- | -- |
| Manual flight (B1) | 1 | A (turn left) | the heading `heading` changes by 0.5 rad or more from the start |
| | 2 | W (burn) | the added Δv `dv` > 0.005 |
| | 3 | the chart | the burn stops and the ship coasts for 2 T or more (`time` with `dv` unchanged) |
| | 4 | Reset | Reset is pressed |
| Hohmann demo (B2) | 1 | the chart | the first burn (`phase` ≥ 1). It says only the star pulls, not the moon |
| | 2 | the chart | along the ellipse to the far point (`phase` ≥ 2) |
| | 3 | the chart | radius 2 after the second burn (`status` = 3). Both burns are the C computation |
| | 4 | Reset | Reset is pressed (to watch again) |
| The Ice Run (B3) | 1 | W (raise) | raise or lower was sent to C (`command` 1 or 2) |
| | 2 | the chart | let go and coast to within 5 % of the target ring |
| | 3 | M (match) | match was sent to C (`command` 3). It explains M and N (music) separately |

## Short explanations the first time something happens (Ice Run)

| Event | Explanation (6 s) |
| -- | -- |
| Tank in the red (`fuel` < `redLine`) | burns from here use the ice you are supposed to deliver |
| Engine stopped (`drift` > 0) | a fuel drone is on its way. Wait |
| Rescue (`tows` > 0) | the flight goes on, but it counts as a failure |
| The first conversation (1 answer) | inside the scene, "pressing the answer closes the conversation" |
| The first choice (2 answers) | inside the scene, "you choose. Nothing chooses for you" |

## Expected per state

- First time: choosing a flight shows the card, and it does not move on until the input, however long you wait.
- Skip: that onboarding ends and does not appear again in the same tab. Other onboardings still appear.
- Reload: the read marks are gone and it is back to the first time (not saved).

## The Lagrange laboratory (B4 #76)

The card sits above the chart (in the page flow, not covering the curves). The traveller and the comparison curve are both C values, and the card advances only on your own actions.

| Step | Highlighted | Waits for | What the card explains separately |
| -- | -- | -- | -- |
| 1 | the L4 / L1 experiments | a preset is pressed | the L4 wobble and the L1 gate |
| 2 | stop | stop is pressed after running | the traveller coasts under the C model and presses no controls |
| 3 | view | the view is switched | the inertial frame draws the same C orbit without rotating (the difference from the rotating frame) |
| 4 | comparing the L1 neck | a comparison C is chosen | the grey region is the chosen C, and the traveller has its own C (the comparison curve versus the real orbit) |

When a run stops under C's rules (no step with |ΔC| > 1e−6 in one step; ends at 60 T), a 6 s explanation appears. The stopping conditions, the silence and the computation do not change.

## How-to page (B5 #77)

Opened with "? How to play" in the "YOUR FLIGHT" column. It shows the steps of manual flight, the Hohmann demo and the Ice Run (the same dictionary keys as the cards), whether each was read in this tab,
"Practise again" (only clears the read mark; the card appears again the next time that flight is chosen; it starts, resets and answers nothing), and a link to the laboratory.

| State | Expected |
| -- | -- |
| First time | all "not read yet". Choosing a flight shows the card |
| Read | onboardings finished or skipped show "read in this tab" |
| Skip | "Skip" on the card marks it read, and it does not appear again in the same tab |
| Practise again | only the read mark is cleared; the clock, Δv, mode and pause stay the same |
| New tab | read marks are not saved, so all are unread |

## Verification

"the first flight shows the coach card", "the card waits until you turn", "waiting alone does not move the card",
"a real turn moves to the burn card", "a burn and a coast move to the reset card", "reset finishes the flight lesson",
"the demonstration has its own lesson", "Skip ends a lesson and remembers it for the tab", "what was read is not stored"
and "the ice run lesson finishes on real raise, coast and match" in `make smoke`.
Laboratory: lagrange-smoke in `make smoke`, "the lab shows its walk-through card", "the first card lights the presets", "the card waits for a preset"
and "a real preset and pause move to the view card" (4 screen sizes). How to play: "the how-to-play page opens", "the page marks read and unread lessons for this tab",
"the page lists every step of a lesson", "practise again closes the page", "practise again only forgets the read mark" and "the practised lesson runs once more".
