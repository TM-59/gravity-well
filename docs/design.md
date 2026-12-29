# Design

The structure as derived from the current code. JavaScript only draws and reads input; C holds the integration, the physical quantities and the story numbers.

## Files and responsibilities

| File | Responsibility |
|---|---|
| `src/orbit.c` / `orbit.h` | the physics source of truth. Integration of star GM=1, a moon on a circular orbit of radius 3, and the ship as a test mass |
| `src/cr3bp.c` / `cr3bp.h` | the separate barycentric rotating-frame mode. Source of truth for both primaries, the Coriolis and centrifugal terms, RK4, L1 to L5, the Jacobi constant and the zero-velocity curves |
| `src/lagrange.c` / `lagrange.h` | demo control of the same model, the stop on conservation error, the terminal CSV/SVG and the WASM API |
| `web/lagrange.html`, `lagrange.css`, `lagrange.js` | the rotating-frame observation screen. Draws the C coordinates and curves and shows the comparison C and the orbit C separately |
| `src/flight.c` / `flight.h` | the browser's manual flight (mode 0, star + moon) and the Hohmann demo (mode 1, star only) |
| `src/voyage.c` / `voyage.h` | The Ice Run. The transfers of the 5 hops, scene triggers, and how fuel, the target ring, display wobble and rescue work |
| `src/voyage_web.c` | the WASM interface `vw_reset` / `vw_tick` / `vw_answer` / `vw_value` (all story effects enabled with `VE_ALL`) |
| `src/main.c`, `render.c`, `svg.c`, `gif.c` | terminal display, CSV/SVG, GIF output |
| `web/index.html`, `style.css`, `app.js` | the observation screen layout, drawing and input |
| `web/story-en.js`, `story-ja.js`, `voices.js`, `story-view.js` | the lines and who speaks, the cut into pages of one voice each, the reading panel |
| `tests/` | unit tests, the story bench (`story_bench.c`), a human-like autopilot (`voyage_policy.h`) |
| `scripts/smoke.cjs` | checks that drive the real WASM with keys, clicks and touch, and real screen captures |
| `tests/test_cr3bp.c`, `scripts/lagrange-smoke.cjs` | independent roots, conservation, order, curves and API boundaries; the native/WASM match and real PC/touch in portrait and landscape |

## Screen states

- The prompt above the observation screen (`#welcome`) appears only right after loading. It disappears when any flight is chosen or on Resume.
- Modes: `reset(0)` manual flight, `reset(1)` the Hohmann demo, `reset(2)` The Ice Run (`body[data-mode]` is `flight` / `voyage`).
- The Ice Run's scenes are C's `VS_DOCK` to `VS_QUAY` (0 to 6). When a scene opens, the flight stops and `#scene` shows the lines and choices.
  Heavy scenes (flare, ilse, silence) are dark panels without the hop-complete banner. The choices are fixed to the bottom of the scene.
- The banner (`#banner`) is C's `VB_CLEAR`, `VB_TOW` or `VB_MISS`. It is hidden while a scene is showing.

## Data

There is no save format (localStorage is not used either). The screen reads values in the order of C's `enum VoyageValue` / `enum FlightValue`.

## Input

| Action | Keys | Touch and mouse |
|---|---|---|
| Manual flight turn and burn | A, D, W (arrow keys work too) | hold the A, W THRUST and D buttons |
| Ice Run Raise / Lower / Match | W, S, M or Space | hold the RAISE, LOWER and MATCH buttons |
| Pause | P | Pause / Resume |
| Scene choice | ― | the choice buttons |

Lifting the finger, a cancelled touch or the window losing focus releases every held control.

## Layout

- 960 px and wider: decorative art, the observation screen with the data column on the right, controls below.
- Portrait (width 720 px or less): heading, observation screen (60% of the screen height), controls, data, decorative art, in that order.
- Landscape (height 520 px or less): the observation screen on the left at the full screen height, controls and data in 260 px on the right.
  Choosing a flight scrolls automatically to the top of the observation screen.
- Text is 14 CSS px or more, and everything pressable is 44×44 CSS px or more (the canvas scales and labels are 14 px too).

## Test hooks

- `window.orbitView.snapshot`: read-only state for smoke.
- `window.__tmGate` (playability gate): `logical` is the canvas's CSS size, `scene()` (`title`, `scene:<id>`, `play`, `paused`, `done`),
  `goal()` (closed the first conversation of The Ice Run and left port), `objective()`, `hint()` (where to press next: the prompt's button, the first choice of a scene, Resume).
  `texts` and `targets` are empty (the gate measures DOM and canvas text directly), and `player()` is null (there is no up/down/left/right movement control).

## Known limits

- The ship, moon and star labels overlap when their positions are close.
- Real smartphones (Safari), real GPUs and a person's first play are unverified.
