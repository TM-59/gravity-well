# Theory handbook

Why the program is correct, from the repository alone: every law, numerical rule and game rule the code relies on, each stated in Markdown **with a figure**, the place in the code that implements it, and the test or measurement that checks it.

- Units: lengths in L, times in T, chosen so that the star's $GM = 1$. Speeds are L/T; fuel is counted in L/T of delta-v.
- Plotted figures and the numbers quoted in the text are produced by the program's own functions: `make theory-figs` rewrites [figures/](figures/) and [figures/values.md](figures/values.md). Diagrams are Mermaid, written in the pages.
- `make theory-check` fails when a statement has no figure, a link is broken, a referenced function or test no longer exists, or a public function is missing from the tables below.

## Pages

1. [Gravity and orbits](01-gravity-and-orbits.md) — the inverse-square law, circular orbits and Kepler's third law, energy and vis-viva, angular momentum and equal areas, the orbit from the state, escape speed, the moon
2. [Transfers and burns](02-transfers.md) — the Hohmann transfer, thrust and finite burns, Raise / Lower / Match, rendezvous and crash
3. [The integrator, the frame and the screen](03-integrator.md) — the velocity Verlet step, why its energy error stays bounded, second-order accuracy, the path from a key press to the picture
4. [The Ice Run: the rules of the game layer](04-ice-run.md) — legs and clearing, fuel as delta-v, the wobbling readout, the flare, tows, the pod, scenes
5. [The rotating three-body laboratory](05-rotating-three-body.md) — barycentric units, L1–L5, Jacobi conservation, RK4, zero-velocity curves, the inertial frame, linear stability, libration periods, Routh's condition and the Hill radius
6. [Tides and the Roche limit](06-tides.md) — the tidal stretch on a synchronously rotating rubble moon, the break-up distance $r(3M/m)^{1/3}$, a lowered moon shedding boulders into a ring
7. [Gravity assist](07-gravity-assist.md) — the hyperbolic flyby in patched conics, the turn angle and periapsis from the impact parameter, Δv = 2v∞ sin(δ/2), the speed gained or lost in the star's frame
8. [Orbital decay](08-orbital-decay.md) — a low orbit through an exponential atmosphere, the loss per orbit 2πBρa², the satellite that speeds up as it sinks
9. [Three stars on a figure eight](09-figure-eight.md) — the periodic orbit of three equal masses on one curve, Simó's initial condition and period, the return after one period, the shared curve, and what a nudge does
10. [Orbital resonance](10-resonances.md) — the radii at which an asteroid's period is a simple fraction of the planet's, orbits stirred at 2:1 and 3:2, the cleared zone near the planet, and what a planet on a circle cannot explain about the Kirkwood gaps
11. [Kepler's equation](11-kepler-equation.md) — the time of flight on an ellipse and the position at any time without following the orbit
12. [The virial theorem](12-virial.md) — a cold star cluster falls together and settles with twice its kinetic energy equal to its binding
13. [The sphere of influence](13-influence.md) — where a ship stops orbiting the moon and starts orbiting the planet, and what it takes to leave

## How the pieces depend on each other

```mermaid
flowchart TD
    S01["S01 inverse-square gravity"] --> S02["S02 circular orbit, Kepler III"]
    S01 --> S03["S03 energy, vis-viva"]
    S01 --> S04["S04 angular momentum, equal areas"]
    S03 --> S05["S05 orbit from the state"]
    S04 --> S05
    S03 --> S06["S06 escape speed"]
    S01 --> S07["S07 the moon, restricted problem"]
    S02 --> S07
    S02 --> S08["S08 Hohmann transfer"]
    S03 --> S08
    S01 --> S09["S09 thrust, finite burns"]
    S05 --> S10["S10 Raise / Lower / Match"]
    S09 --> S10
    S07 --> S11["S11 rendezvous and crash"]
    S01 --> S12["S12 velocity Verlet step"]
    S09 --> S12
    S12 --> S13["S13 bounded energy error"]
    S04 --> S13
    S12 --> S14["S14 second order"]
    S12 --> S15["S15 frames, model to screen"]
    S05 --> S16["S16 legs and clearing"]
    S10 --> S16
    S08 --> S17["S17 fuel is delta-v"]
    S09 --> S17
    S05 --> S18["S18 wobbling readout, count"]
    S17 --> S19["S19 flare boil-off"]
    S17 --> S20["S20 tows"]
    S16 --> S21["S21 the pod"]
    S19 --> S21
    S16 --> S22["S22 scenes and choices"]
    S18 --> S22
    S20 --> S22
    S21 --> S22
    S34["S34 Hill radius"] --> S35["S35 Roche limit of a rubble moon"]
    S07 --> S36["S36 gravity assist"]
    S02 --> S37["S37 orbital decay"]
    S12 --> S38["S38 figure-eight choreography"]
    S02 --> S39["S39 mean-motion resonance"]
    S04 --> S40["S40 Kepler's equation"]
    S03 --> S41["S41 virial theorem"]
    S06 --> S42["S42 sphere of influence"]
```

## Coverage: statement → page → figure → code → test

| ID | Statement | Page | Figure | Code | Test |
|---|---|---|---|---|---|
| S01 | Inverse-square gravity, softened | [1](01-gravity-and-orbits.md) | `figures/gravity.svg` | `src/orbit.c#gravity` | `tests/test_orbit.c#test_circular_orbit_period`, `tests/theory_figs.c#accel-r1` |
| S02 | Circular speed and period, $T^2 \propto r^3$ | [1](01-gravity-and-orbits.md) | `figures/period.svg` | `src/orbit.c#circular_speed`, `src/orbit.c#circular_period` | `tests/test_orbit.c#test_circular_orbit_period` |
| S03 | Specific energy and vis-viva | [1](01-gravity-and-orbits.md) | `figures/visviva.svg` | `src/orbit.c#ship_energy` | `tests/test_orbit.c#test_energy_and_momentum_drift_are_tiny` |
| S04 | Angular momentum, equal areas | [1](01-gravity-and-orbits.md) | `figures/areal.svg` | `src/orbit.c#ship_ang_momentum` | `tests/test_orbit.c#test_energy_and_momentum_drift_are_tiny` |
| S05 | Semi-major axis, eccentricity, apsides from the state | [1](01-gravity-and-orbits.md) | `figures/elements.svg`, mermaid | `src/voyage.c#elements`, `src/voyage.c#voyage_value` | `tests/theory_figs.c#apo-from-state` |
| S06 | Escape speed $\sqrt{2GM/r}$ | [1](01-gravity-and-orbits.md) | `figures/escape.svg` | `src/orbit.c#ship_energy` | `tests/test_orbit.c#test_escape_speed_gives_zero_energy` |
| S07 | The moon's circle; restricted three-body problem | [1](01-gravity-and-orbits.md) | `figures/energy-moon.svg` | `src/orbit.c#moon_omega`, `src/orbit.c#moon_position` | `tests/test_orbit.c#test_moon_is_on_a_circle` |
| S08 | Hohmann transfer: two impulses and half an ellipse | [2](02-transfers.md) | `figures/hohmann.svg`, `figures/hohmann-cost.svg`, mermaid | `src/flight.c#flight_reset`, `src/flight.c#impulse` | `tests/test_orbit.c#test_hohmann_transfer_reaches_the_target_radius`, `tests/test_flight.c#transfer_bench` |
| S09 | Thrust adds $a_T t$; long burns reach less far | [2](02-transfers.md) | `figures/thrust.svg`, `figures/finite-burn.svg` | `src/orbit.c#orbit_step` | `tests/test_orbit.c#test_thrust_adds_speed` |
| S10 | Raise / Lower / Match and the apsides | [2](02-transfers.md) | `figures/apsides.svg` | `src/voyage.c#match_vector`, `src/voyage.c#voyage_tick` | `tests/theory_figs.c#match-eccentricity` |
| S11 | Rendezvous, crash, relative speed | [2](02-transfers.md) | mermaid | `src/flight.c#flight_steer`, `src/flight.c#flight_throttle`, `src/flight.c#flight_tick`, `src/flight.c#flight_value` | `tests/test_flight.c#manual_matches_existing_integrator`, `tests/theory_figs.c#rel-speed-start` |
| S12 | Velocity Verlet: half kick, drift, half kick | [3](03-integrator.md) | mermaid | `src/orbit.c#orbit_step` | `tests/test_flight.c#manual_matches_existing_integrator`, `tests/theory_figs.c#verlet-one-step` |
| S13 | Symplectic and reversible: bounded energy error | [3](03-integrator.md) | `figures/energy-drift.svg` | `src/orbit.c#orbit_step` | `tests/test_orbit.c#test_energy_and_momentum_drift_are_tiny`, `tests/theory_figs.c#verlet-reversal` |
| S14 | Second-order accuracy | [3](03-integrator.md) | `figures/order.svg` | `src/orbit.c#orbit_step` | `tests/theory_figs.c#verlet-order-energy` |
| S15 | Frames of ten steps; from a key to the picture | [3](03-integrator.md) | mermaid | `src/flight.c#flight_tick`, `src/voyage.c#voyage_tick`, `src/render.c#render_frame` | `tests/test_voyage.c#no flat waits`, `tests/test_orbit.c#test_render_fits_the_screen` |
| S16 | Legs, target rings, the clearing rule | [4](04-ice-run.md) | `figures/clearing.svg` | `src/voyage.c#start_leg`, `src/voyage.c#CLEAR_A` | `tests/test_voyage.c#[mech] route` |
| S17 | Fuel is delta-v | [4](04-ice-run.md) | `figures/fuel.svg` | `src/voyage.c#voyage_tick`, `src/voyage.c#voyage_answer` | `tests/test_voyage.c#[mech] dock` |
| S18 | The wobbling readout and Ilse's count | [4](04-ice-run.md) | `figures/wobble.svg` | `src/voyage.c#voyage_wobble`, `src/voyage.c#voyage_cue` | `tests/test_voyage.c#[mech] dock` |
| S19 | Flare boil-off $\propto 1/r^2$ | [4](04-ice-run.md) | `figures/boil.svg` | `src/voyage.c#voyage_boil` | `tests/test_voyage.c#[mech] flare` |
| S20 | Tows: the drone and the carry | [4](04-ice-run.md) | `figures/tow.svg`, mermaid | `src/voyage.c#tow` | `tests/test_voyage.c#[mech] silence` |
| S21 | The pod's grapple and the 11 T wait | [4](04-ice-run.md) | mermaid | `src/voyage.c#voyage_hold_need` | `tests/test_voyage.c#[mech] ilse` |
| S22 | Scenes, choices, heavy scenes, endings | [4](04-ice-run.md) | mermaid | `src/voyage.c#voyage_init`, `src/voyage.c#voyage_answer`, `src/voyage.c#voyage_options`, `src/voyage.c#voyage_heavy`, `src/voyage.c#voyage_ending` | `tests/test_voyage.c#[quiet] flare`, `tests/test_voyage.c#[choice]` |
| S23 | Barycentric units, potential and Coriolis acceleration | [5](05-rotating-three-body.md) | mermaid | `src/cr3bp.c#cr3bp_mu`, `src/cr3bp.c#cr3bp_potential`, `src/cr3bp.c#cr3bp_acceleration` | `tests/test_cr3bp.c#test_jacobi_and_order` |
| S24 | Three collinear roots and two equilateral points | [5](05-rotating-three-body.md) | `figures/zero-velocity.svg` | `src/cr3bp.c#cr3bp_lagrange`, `src/lagrange.c#lab_point_x`, `src/lagrange.c#lab_point_y`, `src/lagrange.c#lab_point_c` | `tests/test_cr3bp.c#test_equilibria` |
| S25 | Jacobi conservation along trajectories | [5](05-rotating-three-body.md) | `figures/jacobi.svg` | `src/cr3bp.c#cr3bp_jacobi` | `tests/test_cr3bp.c#test_jacobi_and_order` |
| S26 | RK4 and the accepted-state accuracy limit | [5](05-rotating-three-body.md) | mermaid | `src/cr3bp.c#cr3bp_step`, `src/lagrange.c#lab_tick` | `tests/test_cr3bp.c#test_jacobi_and_order`, `tests/test_cr3bp.c#test_lab` |
| S27 | Zero-velocity contours and forbidden regions | [5](05-rotating-three-body.md) | `figures/zero-velocity.svg` | `src/cr3bp.c#cr3bp_contours`, `src/lagrange.c#lab_allowed`, `src/lagrange.c#lab_segment_x1`, `src/lagrange.c#lab_segment_y1`, `src/lagrange.c#lab_segment_x2`, `src/lagrange.c#lab_segment_y2` | `tests/test_cr3bp.c#test_contours` |
| S28 | Shared native/WASM observation controller | [5](05-rotating-three-body.md) | mermaid | `src/lagrange.c#lab_set_level`, `src/lagrange.c#lab_reset`, `src/lagrange.c#lab_value`, `src/lagrange.c#lagrange_output` | `tests/test_cr3bp.c#test_lab`, `scripts/lagrange-smoke.cjs#nativeWasm` |
| S29 | Rotating and inertial frames; C = −2(E − h) | [5](05-rotating-three-body.md) | `figures/frames.svg` | `src/cr3bp.c#cr3bp_to_inertial`, `src/cr3bp.c#cr3bp_to_rotating` | `tests/test_cr3bp.c#test_frames` |
| S30 | Linearised motion and the characteristic equation | [5](05-rotating-three-body.md) | `figures/l4-modes.svg` | `src/cr3bp.c#cr3bp_hessian`, `src/cr3bp.c#cr3bp_modes`, `src/cr3bp.c#cr3bp_mode_start` | `tests/test_cr3bp.c#test_stability` |
| S31 | L1–L3 are saddles at every mass fraction | [5](05-rotating-three-body.md) | `figures/collinear-growth.svg` | `src/cr3bp.c#cr3bp_modes`, `src/lagrange.c#lab_measured_growth` | `tests/test_cr3bp.c#test_stability` |
| S32 | L4/L5 libration: two periods | [5](05-rotating-three-body.md) | `figures/l4-libration.svg` | `src/cr3bp.c#cr3bp_mode_start`, `src/lagrange.c#lab_measured_period` | `tests/test_cr3bp.c#test_stability` |
| S33 | Routh's condition for L4/L5 | [5](05-rotating-three-body.md) | `figures/l4-routh.svg` | `src/cr3bp.c#cr3bp_routh`, `src/lagrange.c#lab_measured_drift`, `src/lagrange.c#lab_set_mu` | `tests/test_cr3bp.c#test_stability`, `tests/test_cr3bp.c#test_lab_mu` |
| S34 | Hill radius as the small-mass limit of L1/L2 | [5](05-rotating-three-body.md) | `figures/hill.svg` | `src/cr3bp.c#cr3bp_lagrange`, `src/lagrange.c#lab_value` | `tests/test_cr3bp.c#test_equilibria`, `tests/test_cr3bp.c#test_stability` |
| S35 | Roche limit of a rubble moon $d = r(3M/m)^{1/3}$ | [6](06-tides.md) | `figures/roche-limit.svg`, `figures/roche-ring.svg` | `src/roche.c#roche_lift`, `src/roche.c#roche_breakup_distance`, `src/roche.c#roche_sim_init`, `src/roche.c#roche_sim_step`, `src/roche.c#roche_sim_released` | `tests/test_roche.c#test_breakup_matches_the_roche_estimate`, `tests/test_roche.c#test_lowered_moon_sheds_at_the_limit`, `tests/theory_figs.c#roche-1e8` |
| S36 | Gravity assist: turn $\delta = 2\arctan(\mu/(bv_\infty^2))$, $\Delta v = 2v_\infty\sin(\delta/2)$ | [7](07-gravity-assist.md) | `figures/assist-turn.svg`, `figures/assist-gain.svg` | `src/assist.c#assist_flyby` | `tests/test_assist.c#test_turn_and_dv_follow_the_hyperbola`, `tests/test_assist.c#test_star_frame_speed_change`, `tests/theory_figs.c#assist-dv-b5` |
| S37 | Orbital decay: $\Delta a = -2\pi B\rho(a)a^2$ per orbit | [8](08-orbital-decay.md) | `figures/decay-altitude.svg`, `figures/decay-loss.svg` | `src/decay.c#decay_density`, `src/decay.c#decay_run` | `tests/test_decay.c#test_loss_per_orbit_follows_the_estimate`, `tests/test_decay.c#test_no_air_no_decay`, `tests/theory_figs.c#decay-first-1.1` |
| S38 | Figure-eight choreography: three equal masses on one curve, $T/3$ apart | [9](09-figure-eight.md) | `figures/eight-orbit.svg`, `figures/eight-closure.svg`, `figures/eight-nudge.svg` | `src/eight.c#eight_start`, `src/eight.c#eight_period`, `src/eight.c#eight_advance`, `src/eight.c#eight_energy`, `src/eight.c#eight_angular_momentum`, `src/eight.c#eight_gap` | `tests/test_eight.c#test_returns_after_one_period`, `tests/test_eight.c#test_bodies_share_one_curve`, `tests/test_eight.c#test_energy_and_momenta_hold`, `tests/test_eight.c#test_scheme_is_fourth_order`, `tests/test_eight.c#test_small_nudge_keeps_the_eight`, `tests/test_eight.c#test_rejects_bad_input`, `tests/theory_figs.c#eight-return` |
| S39 | Mean-motion resonance at $a_{planet}(q/p)^{2/3}$; orbits stirred at 2:1 and 3:2 | [10](10-resonances.md) | `figures/belt-eccentricity.svg`, `figures/belt-mass.svg` | `src/belt.c#belt_resonance`, `src/belt.c#belt_run` | `tests/test_belt.c#test_resonance_radii_follow_keplers_third_law`, `tests/test_belt.c#test_gap_opens_at_two_to_one`, `tests/test_belt.c#test_gap_opens_at_three_to_two`, `tests/test_belt.c#test_quiet_between_resonances`, `tests/test_belt.c#test_heavier_planet_wider_gap`, `tests/test_belt.c#test_outer_belt_is_cleared`, `tests/test_belt.c#test_rejects_bad_input`, `tests/theory_figs.c#belt-band-2-1` |
| S40 | Kepler's equation $E-e\sin E=M$: the position at any time | [11](11-kepler-equation.md) | `figures/kepler-anomaly.svg`, `figures/kepler-gap.svg` | `src/kepler.c#kepler_period`, `src/kepler.c#kepler_anomaly`, `src/kepler.c#kepler_predict`, `src/kepler.c#kepler_step` | `tests/test_kepler.c#test_equation_holds`, `tests/test_kepler.c#test_prediction_meets_the_orbit`, `tests/test_kepler.c#test_equal_areas_and_energy`, `tests/test_kepler.c#test_far_ahead`, `tests/test_kepler.c#test_invalid_orbits` |
| S41 | Virial theorem: $\tfrac12\ddot I=2K+W$, so $2K/\lvert W\rvert\to1$ | [12](12-virial.md) | `figures/cluster-ratio.svg`, `figures/cluster-size.svg` | `src/cluster.c#cluster_start`, `src/cluster.c#cluster_step`, `src/cluster.c#cluster_sums`, `src/cluster.c#cluster_bound` | `tests/test_cluster.c#test_start`, `tests/test_cluster.c#test_identity`, `tests/test_cluster.c#test_settles`, `tests/test_cluster.c#test_conservation`, `tests/test_cluster.c#test_invalid_clusters` |
| S42 | Sphere of influence $a(m/M)^{2/5}(1+3\cos^2\theta)^{-1/10}$ and escape from a moon | [13](13-influence.md) | `figures/influence-switch.svg`, `figures/influence-escape.svg` | `src/influence.c#influence_radius`, `src/influence.c#influence_switch`, `src/influence.c#influence_ratio`, `src/influence.c#influence_launch`, `src/influence.c#influence_distance`, `src/influence.c#influence_step` | `tests/test_influence.c#test_switch_follows_the_formula`, `tests/test_influence.c#test_two_fifths`, `tests/test_influence.c#test_limit`, `tests/test_influence.c#test_leaving_the_moon`, `tests/test_influence.c#test_free_flight`, `tests/test_influence.c#test_invalid_moons` |

Tests named `tests/theory_figs.c#…` are measurements recorded in [figures/values.md](figures/values.md) by `make theory-figs`, not assertions of `make test`. S05, S10 and S14 are covered only that way: the orbital elements, the Match command and the order of the integrator are exercised by the story tests and the bench but have no assertion of their own. Turning them into assertions is a follow-up.

Two things the measurements made visible:

- `ship_energy` uses the unsoftened potential while `gravity` softens the force by 1e-6, so the reported energy has a small part that no step size removes (`softening-floor`, S14). It is far below the 0.001 tolerance of the unit test and is not a defect of the integrator.
- The end conditions of the manual mode (S11) are checked only in the browser smoke test.

## Public functions that state no law

| Function | What it is |
|---|---|
| `src/orbit.c#world_default` | the constants: star $GM = 1$, moon $GM = 0.01$ on the ring 3, thrust 0.02 |
| `src/svg.c#svg_plot` | writes the line charts of this handbook and of `make plots` |
| `src/gif.c#gif_open`, `src/gif.c#gif_frame`, `src/gif.c#gif_close`, `src/gif.c#gif_text_size`, `src/gif.c#gif_draw_text` | GIF89a/LZW encoder for the demo animation |

## Reading the source against this table

Functions reviewed for this handbook: every declaration in `src/orbit.h`, `src/flight.h`, `src/voyage.h`, `src/render.h`, `src/svg.h` and `src/gif.h`; the static helpers `impulse` in `src/flight.c` and `elements`, `match_vector`, `open_scene`, `raise_banner`, `start_leg`, `clear_leg`, `tow` in `src/voyage.c`; `headless`, `roche_frame`, `roche_view`, `assist_frame`, `assist_view`, `decay_frame`, `decay_view`, `eight_reset`, `eight_run`, `eight_nudge`, `eight_mark`, `eight_frame`, `eight_view`, `belt_frame` and `belt_view` in `src/main.c` (these views only call the `roche_*`, `assist_*`, `decay_*`, `eight_*` and `belt_*` functions); the static helpers `pull`, `shift` and `rk4` in `src/assist.c` and `force`, `shift` in `src/decay.c`; `pull`, `drift` and `kick` in `src/eight.c`; `primaries`, `rate`, `shifted`, `rk4` and `elements` in `src/belt.c`; the static helpers `valid`, `normal`, `max_lift`, `riding`, `accel`, `add` in `src/roche.c`; and the wrappers of `src/voyage_web.c`, which only forward to `voyage_init`, `voyage_tick`, `voyage_answer` and `voyage_value`. The bench's pilot (`tests/voyage_policy.h`) is test code, not a rule of the game, and is described in `docs/design.md`.

S01–S22 document the original simulation and game. S23–S34 add the separate barycentric CR3BP experiment, S35 the separate rubble-moon model of `src/roche.c`, S36 the separate flyby of `src/assist.c`, S37 the separate decaying orbit of `src/decay.c`, S38 the separate three-body orbit of `src/eight.c`, S39 the separate asteroid model of `src/belt.c`, and S40 to S42 the separate models of `src/kepler.c`, `src/cluster.c` and `src/influence.c`; the original `orbit.c` and `voyage.c` remain unchanged. `make theory-figs` also runs `make lagrange-plots` for the new figures and CSV tables.
