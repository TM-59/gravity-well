# 7. Gravity assist: a hyperbolic flyby in patched conics

S07 notes that a close pass of the moon can raise or lower the ship's energy (a gravity assist) without quantifying it. This page does: a ship flies past a planet on a hyperbola, its velocity relative to the planet is turned but keeps its size, and in the frame of the star that turn is a change of speed. The model is a separate file, `src/assist.c`; the flight, the Ice Run, the rotating three-body laboratory and the rubble moon are unchanged. Units: the planet's gravitational parameter ${}\mu = GM_p = 1$, lengths and speeds in the same dimensionless units as the rest of the handbook. The statement follows R. R. Bate, D. D. Mueller and J. E. White, _Fundamentals of Astrodynamics_ (Dover, 1971), chapter 8 (interplanetary trajectories and patched conics), and H. D. Curtis, _Orbital Mechanics for Engineering Students_, 3rd ed. (Butterworth-Heinemann, 2014), chapter 8 (interplanetary trajectories, the planetary flyby).

[Back to the index](README.md)

## S36 — The flyby turns v∞ by δ, and Δv = 2 v∞ sin(δ/2)

**Statement.** A ship that approaches a planet of gravitational parameter ${}\mu$ with speed ${}v_\infty$ far away and impact parameter ${}b$ leaves on a hyperbola with the same speed ${}v_\infty$, its direction turned by

$$\delta = 2\arctan\frac{\mu}{b\,v_\infty^2},\qquad r_p = \frac{\mu}{v_\infty^2}\left(\sqrt{1 + \left(\frac{b\,v_\infty^2}{\mu}\right)^2} - 1\right)$$

at the periapsis distance ${}r_p$. The velocity changes by ${}|\Delta\mathbf v| = 2v_\infty\sin(\delta/2)$. In the frame of the star, where the planet moves with velocity ${}\mathbf U$, the ship's speed changes too: ${}v_{out}^2 - v_{in}^2 = 2\,\mathbf U\cdot\Delta\mathbf v$, a gain for a pass behind the planet and a loss for a pass in front of it.

**Assumptions and where they break.** Patched conics: inside the planet's sphere of influence only the planet pulls, outside only the star, and the flyby takes so short a time that the planet's velocity ${}\mathbf U$ stays constant. The planet is a point mass (the ship must not hit it, ${}r_p$ larger than its radius) and much heavier than the ship. Real flybys also feel the star's tide and the planet's oblateness; the code models neither.

**Derivation.** In the planet's frame energy and angular momentum are conserved: ${}\tfrac12v^2 - \mu/r = \tfrac12v_\infty^2$ and ${}h = b\,v_\infty$. The hyperbola's eccentricity is ${}e = \sqrt{1 + (h v_\infty/\mu)^2}$ and its asymptotes are turned by ${}\delta$ with ${}\sin(\delta/2) = 1/e$, which is the arctangent form above; ${}r_p = a(e - 1)$ with ${}a = \mu/v_\infty^2$. The two asymptotic velocities have the same length ${}v_\infty$ and an angle ${}\delta$ between them, so their difference is the base of an isosceles triangle, ${}2v_\infty\sin(\delta/2)$. Adding ${}\mathbf U$ to both and subtracting the squares gives the speed change in the star's frame.

The code does not use these formulas. It starts the ship at a distance ${}R = 10^4\max(b, \mu/v_\infty^2)$ upstream, offset sideways by ${}b$, with the speed that energy conservation gives at that distance, and integrates ${}\ddot{\mathbf r} = -\mu\mathbf r/r^3$ with fourth-order Runge–Kutta steps of ${}0.002\,r/v$ until the ship is back at ${}R$. It measures the turn from the angle between the first and the last velocity, ${}\Delta\mathbf v$ from their difference and ${}r_p$ from the smallest distance reached.

![Turn angle against the impact parameter at v∞ = 1: the integrated flyby (blue) on 2 arctan(μ/(b v∞²)) (red)](figures/assist-turn.svg)

![Star-frame change of v² against the impact parameter, the planet moving at U = 1 across the approach: passes behind the planet (b < 0) gain, passes in front lose, on 2 U·Δv (red)](figures/assist-gain.svg)

**Code.** `assist_flyby` (the integrated flyby and its measurements) in `src/assist.c`; `./gravity-well --assist` shows it.

**Tests.** `test_turn_and_dv_follow_the_hyperbola` in `tests/test_assist.c`: for impact parameters 2, 5 and 20 and approach speeds 0.5, 1 and 2, the measured turn angle, ${}|\Delta\mathbf v|$ and periapsis are within 1 % of ${}2\arctan(\mu/(bv_\infty^2))$, ${}2v_\infty\sin(\delta/2)$ and the ${}r_p$ formula (at least 27 comparisons). `test_star_frame_speed_change`: with the planet moving at ${}U = 1$ across the approach, a pass on one side gains and a pass on the other side loses speed, each within 1 % of ${}2\,\mathbf U\cdot\Delta\mathbf v$. `test_rejects_bad_flyby`: a non-positive impact parameter, speed or ${}\mu$ is refused. All comparisons fail on NaN. Measured at ${}b = 5$, ${}v_\infty = 1$: `assist-turn-b5` = 0.394783 rad against 0.394791 (the start ${}10^4$ lengths away is not quite at infinity), `assist-dv-b5` = 0.392233 against 0.392232, `assist-rp-b5` = 4.09912 against ${}\sqrt{26} - 1$ = 4.09902 (the closest sampled step); a pass behind a planet moving at ${}U = 1$ leaves at `assist-gain` = 1.789, up from 1.414.
