# Requirements

Requirements derived from the code, tests and bench output. The numbers come from `src/`, `tests/`, `docs/narrative/` and measurements of the playability gate.

## Who, when, and what they enjoy

- Someone interested in orbital mechanics checks by hand, in a short time, that "a small burn changes where you end up a lot".
- In The Ice Run (5 hops, about 40 T per run), they experience both the decisions of moving from one circular orbit to another with fuel as a limited resource
  and the story of parting with Ilse, who stays at the inner port.
- Manual flight (rendezvous with the moon) and the Hohmann transfer demo are modes for observing the physics without a story.

## Supported devices and input

| Device | Input | Details |
|---|---|---|
| PC | keyboard | manual flight A/D (turn), W (burn). The Ice Run W (Raise), S (Lower), M or Space (Match). P pauses |
| PC | mouse | hold the on-screen buttons (Pointer Events) |
| Smartphone | touch only | "Start the ice run" on the observation screen, the scene choices, holding the Raise/Lower/Match buttons |

Every mode can be started and flown to the end without a keyboard. There is no saving, sound or server API.

## Acceptance criteria

### Physics and story (`make test` / `make bench` / `make story-check`)

- Orbit, conservation laws, GIF round trip, manual flight matching, the 2 Hohmann burns (first burn Δv=0.154706, final radius of the web demo 2.000127).
- The Ice Run's scene order dock → route → beacon → flare → ilse → silence → quay (12 seeds), reaching both endings.
- Story numbers (`[mech]`), the quiet of heavy scenes (`[quiet]` flare, ilse, silence), the gains and costs of the 2 choices (`[choice]`).
- The rows in `docs/narrative/` match a re-run on Debian 13 byte for byte.

### Playability gate (iPhone-like portrait 375×812 and landscape 812×375, DPR 3, touch only)

| Item | Condition |
|---|---|
| ① Loading | the canvas or the text appears |
| ② Tap to progress | the first goal (closing the first conversation of The Ice Run and leaving port) within 25 s |
| ③ console error | 0 in both portrait and landscape |
| ④ Text | all drawn text is 14 CSS px or more (including the canvas scales, legends and footnotes) |
| ⑤ Tap targets | all 44×44 CSS px or more |
| ⑥ Portrait and landscape | 0 horizontal overflow, the observation screen covers 50% or more of the screen |
| ⑦ Orientation | not applicable. The controls speed up or slow down the orbit; they do not move up, down, left or right on screen |

### Quality ledger

Items of the distribution platform's quality criteria that need a person's check (such as visually checking how readable text and buttons are) are not replaced by a ○ from the gate.

### M2: the rotating-frame observatory

- Implement the restricted three-body problem with the barycentre, primary separation 1 and total GM 1 as a separate mode, keeping the existing fixed-star model and the story outputs.
- L1 to L3 are within 1e−6 in position of independent roots, and L4/L5 are checked against the equilateral triangle.
- The error of the Jacobi constant is 1e−6 or less at every step of 3 orbits of 60 T each. Draw the zero-velocity curves, the forbidden region, the orbit and the C error.
- The terminal CSV/SVG and the browser WASM use the same C computation. The comparison C is distinguished from the C of the real orbit.
- On PC and touch, in portrait and landscape, start, L1/L4 switching, pause, reset, choosing the comparison and going back can be operated, with text at 14px or more and controls at 44px or more.
- Verified with `make test`, `make lagrange-plots`, `make theory-check` and `make smoke`, and every one of the 12 new theory statements has a figure. The mass ratio slider (0.001 to 0.5), switching between the rotating and inertial frames, the linear stability of L4/L5 (Routh's limit) and the instability of L1 to L3 are computed in C and shown.

## Unverified

A person's first play, real smartphones (Safari), each browser and real GPUs are unverified. It has not been published.

## Requirement IDs and tests (M61)

The trace in `make check` collects only the CTest testcases (`tests/ctest/CMakeLists.txt`) whose names carry the IDs below.
The links are declared by name and are not a semantic proof that the requirement holds. The criteria are the "Acceptance criteria" above.

### REQ-orbit-physics
Orbit, conservation laws, manual flight matching, the 2 Hohmann burns (first burn Δv=0.154706, final radius of the web demo 2.000127).
Covered by: `test_orbit`, `test_flight`.

### REQ-ice-run
The Ice Run's scene order, story numbers, the quiet of heavy scenes, the gains and costs of the 2 choices, and the byte-for-byte match of the representative rows in `docs/narrative/`.
Covered by: `test_voyage`, `story_bench --check`.

### REQ-rotating-frame
Restricted three-body problem: L1 to L3 within 1e−6 of independent roots, L4/L5 an equilateral triangle, and the error of the Jacobi constant 1e−6 or less over 3 orbits of 60 T each.
Covered by: `test_cr3bp`.

### REQ-roche
Rubble moon (`src/roche.c`): the break-up distance is within 2 % of the Roche estimate r (3M/m)^(1/3) for M/m = 1e6, 1e7, 1e8, scales as the cube root of M/m, starts at the near side, and a slowly lowered moon sheds its first boulder within 2 % of the limit.
Covered by: `test_roche`.

### REQ-assist
Gravity assist (`src/assist.c`): the integrated flyby's turn angle, |Δv| and periapsis within 1 % of the hyperbola's for three impact parameters and three speeds, and the star-frame speed change within 1 % of 2 U·Δv on both sides.
Covered by: `test_assist`.

### REQ-decay
Orbital decay (`src/decay.c`): each of the first 10 orbits from radii 1.05, 1.08 and 1.1 loses within 2 % of 2πBρa² at its mean radius, and without air the orbit keeps its radius within 1e-9.
Covered by: `test_decay`.

### REQ-eight
The figure-eight orbit (`src/eight.c`): from Simó's initial condition the three equal masses return within 1e-6 of their initial state after one period 6.32591398 and after three, the state a third of a period later is the present state with the bodies renumbered within 1e-6 at twelve times, the energy holds within 1e-9 and the angular momentum, total momentum and centre of mass within 1e-12, the scheme is fourth-order, and a nudge of one part in 10⁴ leaves the stars on the eight for twenty periods.
Covered by: `test_eight`.

### REQ-belt
Orbital resonance (`src/belt.c`): the resonance radii (q/p)^(2/3) within 1e-6 and within 0.01 au of the Kirkwood gaps for Jupiter; in the circular restricted three-body problem the asteroids excited past eccentricity 0.1 in 100 planet periods are centred within 2 % of the 2:1 radius and 3 % of the 3:2 radius, asteroids between resonances stay below 0.03, a heavier planet excites a wider band, and the belt beyond 0.86 is lost.
Covered by: `test_belt`.

### REQ-kepler
Kepler's equation (`src/kepler.c`): solutions within 1e-12 of ten turns up to eccentricity 0.99, predicted positions within 1e-6 of the semi-major axis of the integrated orbit for seven eccentricities up to 0.9, and energy and angular momentum of the predicted states within 1e-11.
Covered by: `test_kepler`.

### REQ-cluster
The virial theorem (`src/cluster.c`): ½ d²I/dt² = 2K + W within 1e-4 over a collapse, the mean ratio 2K/|W| of the stars that hold together from t = 10 to 30 within 5 % of 1 from cold and hot starts, energy within 1e-3 and momentum within 1e-13.
Covered by: `test_cluster`.

### REQ-influence
The sphere of influence (`src/influence.c`): the exact switch between moon and planet within 1 % of a(m/M)^(2/5)(1+3cos²θ)^(-1/10) for mass ratios up to 1e-6, the power 2/5 within 0.002, and launches at 0.9 and 1.1 of the moon's escape speed that stay inside the sphere or leave it.
Covered by: `test_influence`.
