# Gravity Well

An orbital mechanics simulator in C11 + libm. It has the existing terminal display, GIF and CSV/SVG, and
a browser observation screen that runs the same C computation with Emscripten.

- The physics source of truth is `src/orbit.c`. Star GM=1, a moon on a circular orbit of radius 3, and the ship as a test mass.
- Manual flight uses the star + the moon; the Hohmann demo and The Ice Run use the star only (the moon is a reference for position). State the difference between modes on screen and in the README.
- The Ice Run (the story flight) is `src/voyage.c`. Story scenes open at the start and end of each hop and only change the fuel, the target ring, the display wobble and how rescues work.
  The lines are in `web/story-en.js` (Japanese: `web/story-ja.js`). The beat table is `docs/narrative/beats.json`; the bench output (play-order, ablation, tension) is written by `make story` (never by hand).
  `make test` compares the bench rows byte for byte. Locally, without Docker, generate with a compatible compiler and compare every row. The existing CI toolchain is Debian 13.
- One page carries one voice (#133). `web/voices.js` cuts the lines into pages (`say`, `voice` = only heard on the channel, `narrate`, `system`, `result`) and `web/story-view.js` draws them.
  Write a speaker as the first item of the line, never inside the words, and keep speech out of narration: `make voices-check` fails on both. `CAST` in `web/story-en.js` says who stands where.
  `make voices-smoke` (local) reads every page on a desktop and a phone held both ways; add a new scene to its list.
- The M2 rotating frame is an independent barycentric model in `src/cr3bp.c`. Distance = primary separation 1, total GM = 1, angular velocity 1, default mass ratio mu=1/101 (0.001 to 0.5 on the observation screen through `lab_set_mu`), no softening.
  The Coriolis term depends on velocity, so it uses RK4 (dt=0.0025). It does not replace the fixed-star model of the existing `src/orbit.c`.
  The terminal `--lagrange <dir>` in `src/lagrange.c` and `web/lagrange.html` (WASM) use the same C computation, and `make lagrange-plots` regenerates the CSV/SVG.
  The linear stability (`cr3bp_modes`, Routh's limit) and the transformation to the inertial frame (`cr3bp_to_inertial`) are in C too. For the inertial view on screen, JS only rotates the drawing; the ship's position is the C value.
  Steps with a close approach or a conservation error above 1e-6 are not accepted and it stops. The screen distinguishes the C of the comparison zero-velocity curve from the C of the real orbit.
- The Roche limit of a rubble moon is the separate `src/roche.c` (handbook page 6): exact rotating-frame forces on boulders resting on the moon, bisection for the break-up distance, RK4 for shed boulders. Only `./gravity-well --roche` and the handbook use it.
- The gravity assist is the separate `src/assist.c` (handbook page 7): a hyperbolic flyby integrated with RK4 in the planet's frame, measured for the turn, Δv and the star-frame speeds. Only `./gravity-well --assist` and the handbook use it.
- Orbital decay is the separate `src/decay.c` (handbook page 8): a two-body orbit with an exponential atmosphere integrated by RK4 and measured at the ascending node. Only `./gravity-well --decay` and the handbook use it.
- The figure-eight choreography is the separate `src/eight.c` (handbook page 9): three equal masses from Simó's initial condition, integrated with Yoshida's fourth-order composition of velocity Verlet, no softening. Only `./gravity-well --eight` and the handbook use it.
- Orbital resonance is the separate `src/belt.c` (handbook page 10): asteroids in the planar circular restricted three-body problem (RK4, 400 steps per planet period, no softening), their largest eccentricity and the resonance radii. Only `./gravity-well --belt` and the handbook use it; it does not share code with `src/cr3bp.c`, which works in the rotating frame.
- Kepler's equation is the separate `src/kepler.c` (handbook page 11): a bracketed Newton solver and the state at any time. Only `./gravity-well --predict` and the handbook use it.
- The star cluster is the separate `src/cluster.c` (handbook page 12): up to 256 softened stars with a leapfrog. The virial ratio is measured on the stars that hold together (`cluster_bound`); thrown-out stars would hold it above 1. Only `./gravity-well --cluster` and the handbook use it.
- The sphere of influence is the separate `src/influence.c` (handbook page 13): planet-centred, not rotating, with the planet's own acceleration by the moon. Only `./gravity-well --influence` and the handbook use it.
- Units are the dimensionless L/T. Do not confuse the artwork with the measurement charts. Heading and velocity vector are shown separately.
- JavaScript only draws and reads input. Integration, physical quantities and the demo impulses are computed in C.
- There is no saving and no server API. No third-party images, audio or fonts.
- Verify: `make test` / `make bench` / `make story-check` / `make plots` / `make web` / `make smoke`.
  The web build uses Emscripten and the captures use Playwright. Python is 3.14. `make -j` is at most 4.
- The theory handbook is `docs/theory/`. `make theory-figs` regenerates the figures and the table of measured values from `tests/theory_figs.c` and `./gravity-well --lagrange` (page 5), and `make theory-check`
  fails on gaps in the coverage table (statement → page → figure → function → test), broken links, vanished function names and public functions not listed. When adding a law or rule, add its page, figure and table row in the same PR.
  Keep the "42 statements" in the README equal to the number of rows in the table.
- CI runs only light PR unit tests (`make test` and `make plots` inside `docker build .`). Browser captures and the web build are done locally.
- The game itself has no randomness. The seeds of the bench autopilot are made by subSeed (splitmix64) in `tests/voyage_policy.h`.
- Real screenshots are in `docs/images/`. The artwork is in `assets/art/`, and the decisions and prompts in `docs/art-direction.md`.
- Public repository. Commits and PRs carry no generative-AI signature.
- Format, lint and type-check with `make fmt` / `make check-style` (clang-format, clang-tidy, -Werror, Ruff, mypy strict, Biome, tsc --checkJs; versions in uv.lock and package-lock.json). No suppression comments or exclusions. On machines where the C library headers are not in the default place, use `TIDY_EXTRA="-isystem <dir>"`.
  Biome skips only generated files nobody writes by hand: `docs/narrative/{play-order,ablation,tension}.json` (`make story`) and `docs/theory/figures/values.md` (`make theory-figs`). Ruff turns off only one rule of each mutually incompatible pair (pyproject.toml names the other rule and the reason).
- Story playback controls (#27): there are 0 time-driven story scenes (a scene waits until a choice is pressed; the bar, the demo and the clock run on game time). A PR that adds a time-driven scene must add skip, 2x fast-forward, 0.5x slow motion, pause and resume at the same time.

## How to play

- The How to play button sits beside Pause on every screen. `web/help.js` draws the page: it is a copy of the shared file, so do not edit it. The words and pictures are in `web/help_text.js` (Japanese and English). The flight waits while the page is open.
- `make help-check` compares the page's numbers and button names with `src/voyage.c` and `web/i18n.js`. When a control, a limit or a label changes, change the page in the same PR.
- The step-by-step cards (`web/howto.js`) list the onboarding cards and open from the bottom of the page.

## BGM (2026-11-27, issue #34)

- Only the browser observation screen has BGM. `cue()` in `web/bgm.js` picks the track from the screen: entrance, manual flight and the Hohmann demo = orbit (the base ballad); The Ice Run hops = voyage (the battle role, pulse, 0.4x while paused); scenes = story (0.7x, 0.4x in heavy scenes); Lamp Quay = quay. All instrumental. The terminal version, GIF, CSV/SVG and `lagrange.html` are silent.
- The tracks are original generations with ACE-Step 1.5 (MIT), made from `docs/bgm/plan.json`, and only those that passed the gate in `scripts/bgm_bake.py` without loosening it (`docs/bgm.md`). No third-party audio. Nothing is loaded before the first interaction.
- Mute with ♪ (44px) or N (M is Ice Run's match). It is also cut at the output (master). `node scripts/bgm-smoke.cjs` (local only) checks it.

## Exception for the original M4 artwork

Two original spacecraft images generated by Codex built-in image_gen are allowed.
The scene pictures and portraits of The Ice Run (`assets/art/scene-*.jpg`, `assets/art/face-*.jpg`, #133) are original too. They load when their scene opens, never at the start, and the scene reads on without them.
Names or designs from existing works and third-party images are not allowed.
They are drawn as the header's decorative art and the ship sprite on the map; the orbits and scales of the scientific charts are drawn from the computation.
The initial download, artwork included, is 10,000,000 B or less.

## Branches

- Work branch → pull request into `dev` (development and checks) → production only through a pull request from `dev` into `main` (merge commit). `main` is protected: pull request required, no force push, no deletion. Do not push to `main` directly.
