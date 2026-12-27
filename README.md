# Gravity Well — Orbital Observatory

An orbital mechanics simulator in C11: fly a spacecraft inside a gravity well and rendezvous with a moon.
Pointing the nose does not change your course at once. A short burn changes the orbit, and after that inertia and gravity carry you.
The same C computation with velocity-Verlet integration runs both in the terminal and in the browser.

**Theory handbook**: [docs/theory/](docs/theory/README.md) — 42 statements (gravity, Kepler's laws, vis-viva, the Hohmann transfer, velocity Verlet, The Ice Run, the restricted three-body problem in a rotating frame, the Roche limit of a rubble moon, the gravity assist, orbital decay from drag, the figure-eight orbit of three equal masses, orbital resonance and the gaps of an asteroid belt, Kepler's equation, the virial theorem of a star cluster, the sphere of influence of a moon), each explained with its equation, assumptions, derivation, code, tests and a figure. Regenerate the figures and measured values with `make theory-figs`, and check the coverage table with `make theory-check`.

![The browser observation screen: original artwork, scales, velocity arrows and dimensionless physical quantities](docs/images/observatory.jpg)

## Running

With a C11 compiler and Make you can run the terminal version.

```sh
make
./gravity-well                 # interactive terminal
./gravity-well --snapshot      # one frame to standard output
./gravity-well --gif demo.gif  # deterministic transfer demo
make test
make bench
make story                    # regenerate The Ice Run bench (the 3 files in docs/narrative)
make story-check              # rebuild every row and confirm a byte-for-byte match
make plots                    # regenerate the CSV / SVG / GIF in docs
make theory-figs              # regenerate the figures and the table of measured values in docs/theory
make theory-check             # check the handbook's coverage table (statement → page → figure → function → test)
make lagrange-plots           # CSV/SVG of L1 to L5, the Jacobi constant and the zero-velocity curves
./gravity-well --lagrange .   # the same output into an existing directory
./gravity-well --roche        # lower a rubble moon (s) until it sheds boulders into a ring
./gravity-well --assist       # aim a flyby (w/s, f/g) and read the turn and the speed gained or lost
./gravity-well --decay        # a low orbit through thin air: start altitude (w/s), drag (b/v), orbits until the ground
./gravity-well --eight        # three equal stars on one figure-eight curve: nudge one (n / N), watch it wobble or break
./gravity-well --belt         # asteroids inside a planet's orbit: heavier planet (m / n), longer time (t / r), gaps at the resonances
./gravity-well --predict      # Kepler's equation marks where the ship will be (a/d how far ahead), then it flies there
./gravity-well --cluster      # a cold star cluster falls together and settles at 2K/|W| = 1 (w/s start, space new stars)
./gravity-well --influence    # launch from the moon (w/s speed, a/d direction) and cross from its pull to the planet's
make check-style              # formatting, lint and type checks (C: clang-format/clang-tidy/-Werror, Python: Ruff/mypy, JS: Biome/tsc)
make fmt                      # write the formatting back
```

For the browser version, put Emscripten's `emcc` and Python 3.14 on PATH and run:

```sh
make play
```

Open the shown localhost port 4216 in a browser.
"Fly the ice run" starts the story flight, "Take control" manual flight, and "Watch a Hohmann transfer" shows a transfer with 2 burns.
In manual flight, `a` / `d` turn and holding `w` burns. In The Ice Run, `w` speeds up, `s` slows down and `m` matches a circular orbit.
`p` pauses. The on-screen buttons can be held too.
The terminal version quits with `q`. There is no audio, saving or external API.

## Lagrange laboratory (the restricted three-body problem in a rotating frame)

"Explore Lagrange points" opens a separate observation screen that rotates with the barycentre.
It shows the table of coordinates of L1 to L5, the zero-velocity curves, the unreachable grey region and the error of the Jacobi constant along the orbit.
"L4 libration" is an orbit slightly off the equilateral point, and "L1 passage" an orbit that passes between the 2 bodies.
You can Pause/Reset and compare the open and closed curves at L1. The C of the comparison curve and the C of the real orbit are shown separately.
The mass ratio μ slider (0.001 to 0.5) changes the 5 points, the zero-velocity curves and the linear stability (the L4 libration periods, growth rates, Routh's limit 0.03852),
and "View" switches the same C orbit between the rotating frame and the inertial frame.

![L1 passage and conservation of the Jacobi constant. A real screen drawn from C/WASM](docs/images/lagrange-1440x1000.png)

![A real screen of the same orbit near L4 seen in the inertial frame](docs/images/lagrange-inertial-1440x1000.png)

Primary separation = 1 L, total GM = 1 L³/T², angular velocity = 1 T⁻¹; the default mass ratio is 1:100 (mu=1/101).
It is the standard model where both bodies orbit the barycentre, a separate computation from the existing manual flight with a fixed star.
No softening is used; the velocity-dependent acceleration including the Coriolis term is advanced with RK4 at a step of 0.0025 T.
Observation ends at 60 T. Steps with a close approach or an error above 1e−6 are not accepted, and it stops at the last accepted state.

| Check | Theory or independent reference | Measured |
|---|---|---|
| L1 to L3 (6 mass ratios) | difference from the roots of an independent long-double Newton method ≤1e−6 L | at most 2.22e−16 L |
| L4, L5 | (1/2−mu, ±sqrt(3)/2), distance 1 to both bodies | the triangle and the Jacobi constant formula match within 1e−14 |
| Conservation of C (3 orbits × 60 T) | largest absolute error ≤1e−6 L²/T² | 9.36e−8 |
| End points of the zero-velocity curves | 2Ω−C=0 | largest residual 7.55e−15 |
| RK4 position-difference ratio over 3 resolutions | ratio 17 for fourth order | 17.40 |
| native/WASM (100 rows × 21 values) | same time, same initial conditions | largest relative difference 1.44e−15 |
| Rotating ⇄ inertial frame | a round trip returns to the start, C=−2(E−h) | round trip 8.9e−16, difference 5.3e−15 |
| Independent integration in the inertial frame (no fictitious forces, 20 T) | positions from transforming the rotating-frame orbit | difference 1.29e−8 L |
| Growth rates at L1 to L3 (5 mass ratios × 3 points) | eigenvalues of the linearisation | largest relative difference 1.85e−5 (mu=1/101: 2.9023, 2.1806, 0.1607 /T) |
| L4 libration periods (short, long) | 2π/ω = 6.519729, 23.539634 T | 6.519732, 23.539611 T (relative differences 5.2e−7, 1.0e−6) |
| Routh's critical mass ratio | (1−√(23/27))/2 = 0.0385208965 | within 1e−12 of the bisection for the point where the growth rate stops being 0 |
| L4 displaced by 1e−8 L for 70 T | bounded at mu=0.03, growth rate 0.18199 /T at mu=0.05 | at most 1.92e−7 L / diverges to 0.0177 L, slope 0.18253 (0.3%) |
| Hill radius (mu/3)^(1/3) = 0.148886 L | approximation of the L1 and L2 distances at small mass ratios | L1 0.141475 (−4.98%), L2 0.156221 (+4.93%) |

![The passage that changes above and below C(L1). Grey is the forbidden region](docs/theory/figures/zero-velocity.svg)

![The 2 frequencies and the growth rate at L4. They merge at Routh's limit](docs/theory/figures/l4-modes.svg)

![Below the limit it stays; above it, it spirals away](docs/theory/figures/l4-routh.svg)

The figures, the table of coordinates, the orbit CSV of 1,501 time points and the Jacobi error chart are regenerated with `make lagrange-plots`.
The theory and the limits are on [page 5](docs/theory/05-rotating-three-body.md). The shapes of the curves are approximations on a finite grid;
an open passage does not mean any initial condition can pass through.

## The Ice Run (the story flight)

Carry the last ice left at the inner port to Lamp Quay, the outer lighthouse port, in 5 hops.
The harbour master Ilse shares out the fuel, sees you off and gives the burn signals by radio.
Pell, the controller at Lamp Quay, waits with the water cut by half.
On the way, a solar flare arrives 3 weeks early, and Ilse says she will not leave the port.

Each hop is a transfer from one circular orbit around the star to another.
Press Raise or Lower until the dashed orbit touches the green target ring.
Coast to the ring and make the orbit round with Match.
The fuel is the very ice you are delivering; when it runs out, a rescue comes.
The rescue counts as a failure. The integration is `src/orbit.c` as is, and the moon's pull is switched off. The moon is drawn as a reference for position.

There are 2 choices. Each path has a gain and a cost in time or fuel.

- The near lighthouse has a short climb. The far lighthouse has a long climb, but its keeper sends spare fuel.
- Go back to Ilse's fuel pod, or head straight for Lamp Quay.
  Going back is slower, with the detour and the wait for the pod's refuelling, but you get fuel back. The ending changes too.

![The Ice Run flight screen: the green target ring, the dashed orbit read by the gauge, fuel and time on the red gauge](docs/images/ice-run.jpg)

![The choice between the 2 lighthouses](docs/images/ice-run-choice.jpg)

![Ilse's last transmission is a dark screen without the hop-complete banner](docs/images/ice-run-bottom.jpg)

`make story` measures the story numbers and the effects of the choices with an autopilot.
It writes the trigger order, whether each effect works, the difference per path and the crises per hop to `docs/narrative/`.
`make test` checks the numbers with `[mech]` and the heavy scenes with `[quiet]`.
It also re-runs the bench rows and requires them to match the files character for character.
The rows match down to the rounding of libm. Locally, `make story-check` passes with a compatible compiler,
and the existing CI on Debian 13 compares the same files.

## What the observation screen shows

The top view of the ship is its heading, the blue arrow its velocity, and the solid gold line the orbit it has travelled.
The arrow is `velocity × 0.45 T` long, and the dashed lines are reference circles of radius 1, 2 and 3.
The moon is a ring symbol, distinguished by shape and line style as well as colour.
When the ship leaves the screen, the scale adjusts automatically and the tick spacing updates.
The header is decorative art; the map is the computed result. The ship and star symbols are drawn larger than their real size.

![Manual flight. The heading and the direction of velocity differ](docs/images/manual-flight.jpg)

![After the first burn the engine is off and the ship follows an ellipse](docs/images/transfer.jpg)

![The second burn moves it onto a circular orbit of radius 2](docs/images/circularized.jpg)

### Smartphones

When opened, a "Start the ice run" prompt appears above the observation screen. The story flight can be started with taps alone.
In portrait, the observation screen, the control buttons, the data and the decorative art are stacked from the top, and the observation screen takes more than half of the screen.
In landscape, the observation screen sits on the left at the full screen height, with the controls and data on the right.
All text is 14 CSS px or more, and everything pressable is 44×44 CSS px or more.
The scene choices are fixed to the bottom of the scene, so they can be pressed without scrolling even in long scenes.

![Portrait at 390px width. The control buttons are below the observation screen. Play on a real smartphone is unverified](docs/images/mobile.jpg)

A real frame of the GIF generated by the C renderer before the change. The terminal version and the GIF output still work.

![The text-based orbit display before the change](docs/images/before.png)

## The physics model and the differences between modes

A dimensionless system with the star's `GM = 1`, distance in L and time in T. The star at the origin and a moon moving on a circular orbit of radius 3
pull on the ship, a test mass. The singularity at short distance is softened.
Manual flight succeeds when the distance to the moon is `< 0.15 L` and the speed relative to the moon is `< 0.25 L/T`.
A distance `< 0.1 L` from the star is a collision. The energy shown is only relative to the star; it is not a conserved quantity with the moon's gravity or during a burn.

The browser's Hohmann demo and the CSV/SVG switch off the moon's gravity and check radius 1→2 in the star's field alone.
The Ice Run also uses the star's field alone, and the ship's engine uses a stronger acceleration of 0.1 than in manual flight (the integrator is the same).
The moon is shown during the demo as a reference for position. The existing GIF includes the moon's weak gravity, so it is not a perfect circle.
This difference is stated on screen and in the validation record.
[NASA's explanation of orbits](https://science.nasa.gov/learn/basics-of-space-flight/chapter4-1/) was also consulted.

## Verification

Besides the existing orbit, conservation and GIF round-trip checks, `make test` checks The Ice Run's scene order, story numbers, the quiet of the heavy scenes and the gains and costs of the 2 choices.
It also checks that manual flight matches the existing integration over 100 frames,
and the 2 burns, stop and reset. `make bench` compares with analytic values and fails beyond the thresholds.
Measured: first burn Δv=0.154706, final radius of the web demo 2.000127.

The browser control checks and real screen captures are done locally (Node.js and Playwright are needed).

```sh
npm ci
npx playwright install chromium
make smoke
```

Besides the 36 items of the existing flight, it checks the native/WASM match, real controls, PC/smartphone portrait and landscape, and stop/resume on the Lagrange screen.
It includes flying The Ice Run to both endings with real keys and real clicks.
`make web` derives the distribution size of each observation screen's WASM and artwork from all files and enforces 10,000,000 B or less.
Requirements are in [docs/requirements.md](docs/requirements.md), the structure in [docs/design.md](docs/design.md).
Details are in the [validation record](docs/validation.md), the [machine record](docs/validation.json) and the [artwork prompts and decisions](docs/art-direction.md).
A person's first play, real smartphones and controls in each browser are unverified. It has not been published.

### Local-only standard entry points (M61)

```sh
make check        # unit, requirement trace, bench and smoke together
make test-unit    # the same programs as make test + the docs/theory contract check
make test-trace   # only testcases whose names carry [REQ-...] (joined with docs/requirements.md)
make test-perf    # make bench
make test-e2e     # make smoke
```

Each program is registered as one CTest testcase (`tests/ctest/CMakeLists.txt`),
and the common local runner (`tm test`, found through `TM_TEST_CONTEXT`) runs them in a temporary copy of the tracked files only.
Results go to `test-results/<run_id>/<kind>.xml` and `test-results/summary.json`, outside git.
Requirements: `cc`, `cmake`/`ctest`, Python 3.14; smoke also needs `emcc` and Playwright from the npm cache.
The kinds that are not provided, and why, are in `test-inventory.json`.

![Orbit](docs/track.svg)
![Radius](docs/radius.svg)
![Energy error](docs/energy.svg)

The Lagrange points were added in [M2 #2](https://github.com/TM-59/gravity-well/issues/2).
Next is [gravity assist #3](https://github.com/TM-59/gravity-well/issues/3).
One of the [C physics series](https://github.com/TM-59/algo-vis-panel/issues/6). MIT licensed.
