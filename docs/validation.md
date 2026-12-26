# Validation record

## M5 The Ice Run (2026-11-02 JST, `m5/ice-run`)

| Command | Measured and verdict |
|---|---|
| `make test` (Debian 13 from the Dockerfile, gcc 14.2) | the existing orbit, GIF and flight are equal to before the change (Δv₁=0.154706, final radius 2.000127). The added `test_voyage` covers the scene order over 12 seeds, 6 `[mech]`, 2 `[quiet]` and sign tests for the 2 choices. `story_bench --check` re-runs the 8 bench rows and matches the files character for character, with 0 duplicate seeds over all 396 runs |
| `make story-check` | rebuilds the 3 files with a byte-for-byte match |
| `make plots` | 0 differences in `docs/run.csv`, the 3 SVGs and `demo.gif` (the physics and existing outputs are unchanged) |
| `docker build .` (same as CI) | `make test` and `make plots` succeed |
| `make web` | WASM 17,055 B, 349,448 B in total over 7 files |
| `make smoke` | 36 items pass, 0 page/console errors, 0 external requests. Flew The Ice Run twice with real keys (far lighthouse, go back / near lighthouse, head on) and confirmed the order of the 7 scenes, both endings and no banner on the 3 heavy scenes (flare, ilse, silence). Scene choices are 44px or more at 390px |

The story score (`narrative-score.py`) went from an estimated 0 → worst seed 93 and median 93 with the beat table and the 3 bench files (target 25).
The emotion values are the author's own scores, not yet reviewed by someone else.
A person's first play, real smartphones and real GPUs are unverified.

# M4 validation record

Date: 2026-10-25 JST. Target: `m4/orbital-observatory`.

## Automatic checks

| Command | Measured and verdict |
|---|---|
| `make test` | the existing 7 orbit groups, 4 GIF groups and the 2 added flight groups all pass. Flight compares 100 frames × 4 components of position/velocity with the existing integration to an error under 1e-12. Optimisation does not disable assert |
| `make bench` | Δv₁=0.154706, radius at the second burn 2.000062, final radius 2.000127, radius spread on the circular orbit 0.000167, 451 frames. The difference from the analytic values and the radius spread are enforced by thresholds. The raw output is `bench.txt` |
| `make plots` | regenerates the existing CSV/SVG and GIF. 0 differences in tracked files. The CSV has Δv₁=0.1547 and final radius 2.0000; the existing GIF with the moon's gravity has 2.0061 |
| `make web` | Emscripten 6.0.12, WASM 11,260 B. 319,530 B in total over 7 files; the 10,000,000 B gate passes |
| `make smoke` | Playwright 1.63.0 + Chromium. 22 items pass, 0 page/console errors, 0 external requests. The machine record is `validation.json` |

There were no host C headers locally, so the checks ran with the C compiler of
Zig 0.17.0 (musl target), an official release verified by SHA-256.
The system settings were not changed. CI runs `make test` with Ubuntu's C compiler.

## Controls and drawing

The browser checks load the real WASM and advance with real keys/Pointer Events and the browser clock.
There is no path that rewrites the physical state for testing. The observation `orbitView.snapshot` is read only.

- Initially paused → manual start → after turning, the heading and the velocity direction differ → a 1.2 s burn gives Δv=0.024 → release the key → P stops time.
- Demo button → first burn → coast along the ellipse → second burn → final radius 2.000127, total Δv=0.284466, stops at 18.008 T → Reset returns time and Δv to 0.
- 390×844 viewport → burn with Pointer Events from touch → the burn stops after touchCancel.
  0 horizontal overflow, control buttons 44px or more. Hiding the page or losing focus pauses and releases held input.
- Even when the 2 images cannot be loaded, the C time advances and observation continues.

The star, moon, ship, the 3 reference circles, the trail, the velocity arrow, units and the stop/burn state were checked visually on real screens.
The ship is the generated transparent sprite and keeps its aspect ratio when turning. No measurements are baked into the header art.
The original `src/orbit.c` has 0 changes. No saving or randomness was added.

## Real screens

`make smoke` captures JPEGs from the same build. Only the before image is a PNG saved from the GIF of the old C renderer.
`images/observatory.jpg`, `manual-flight.jpg`, `transfer.jpg` and `circularized.jpg` are 1440px wide,
`images/mobile.jpg` 390px wide. All are full-page captures; no generated image or mock-up is used as a screenshot.

## Unverified

A person's first play, touch on a real smartphone, Firefox/Safari, long manual flights, real GPU performance, public release.
The art material score is not proof of quality or fun. No characters or enemies were added.
