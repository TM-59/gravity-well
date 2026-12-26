# 6. Tides and the Roche limit: a rubble moon torn into a ring

A moon held together only by its own gravity — a pile of boulders — cannot orbit arbitrarily close to its planet: the planet pulls the near side harder than the centre and the centre harder than the far side, and below a certain distance that stretch beats the moon's own weight at its surface. This page is a separate model, `src/roche.c`; the flight, the Ice Run and the rotating three-body laboratory are unchanged. Units: $G = 1$, the planet of mass $M$ sits at the origin, the moon of mass $m$ and radius $r$ orbits it on a circle of radius $d$ with $\Omega^2 = M/d^3$, rotating synchronously (one face to the planet). The estimate follows C. D. Murray & S. F. Dermott, *Solar System Dynamics* (Cambridge University Press, 1999), chapter 4, and the classical treatment of the tidal limit of a self-gravitating body by É. Roche (1849).

[Back to the index](README.md)

## S35 — The Roche limit of a rubble moon: d = r (3M/m)^{1/3}

**Statement.** A boulder resting on the surface of a synchronously rotating rubble moon is lifted off once the moon's orbit is closer than

$$d_R = r\left(\frac{3M}{m}\right)^{1/3} = R_p\left(\frac{3\rho_p}{\rho_m}\right)^{1/3} \approx 1.44\,R_p\left(\frac{\rho_p}{\rho_m}\right)^{1/3},$$

where $R_p$ and $\rho_p$ are the planet's radius and density and $\rho_m$ the moon's density. Inside $d_R$ the moon sheds boulders from the points facing towards and away from the planet; the shed boulders orbit at slightly different radii, drift apart and spread along the orbit into a ring.

**Assumptions and where they break.** The moon is a rigid sphere of uniform density with loose boulders on it: no cohesion, no friction, no internal strength. The orbit is circular and planar, the moon's mass is small ($m \ll M$, so the planet does not move), and the moon keeps one face to the planet. The estimate is linear in $r/d$; the code evaluates the exact forces, which differ from it by a relative amount of order $r/d$. A fluid moon deforms into an elongated shape and breaks up farther out, at Roche's $d \approx 2.44\,R_p(\rho_p/\rho_m)^{1/3}$; that fluid limit is not modelled here. The rubble limit is the Hill radius of S34 read the other way round: a rubble moon breaks when its radius fills its Hill sphere, $r = d\,(m/3M)^{1/3}$.

**Derivation.** In the frame rotating with the orbit, a boulder at rest at position $\mathbf p$ feels the planet's pull $-M\mathbf p/|\mathbf p|^3$, the centrifugal acceleration $\Omega^2\mathbf p$ and the moon's pull. At the moon's centre $\mathbf c$ the first two cancel. At the sub-planet point, $\mathbf p = \mathbf c - r\hat{\mathbf c}$, their sum along the outward normal of the moon is $M\left[(d - r)^{-2} - (d - r)d^{-3}\right] = 3Mr/d^3 + O(r^2/d^4)$: twice the planet's tidal stretch ${}2Mr/d^3$ plus the centrifugal $Mr/d^3$. The boulder lifts off when this exceeds the moon's surface gravity $m/r^2$: ${}3Mr/d^3 = m/r^2$ gives $d_R$. With $M = \tfrac43\pi\rho_p R_p^3$ and $m = \tfrac43\pi\rho_m r^3$ the radii cancel and only the density ratio is left.

The code does not use the linear estimate. For each boulder on the moon's equator in the orbital plane it evaluates the exact rotating-frame accelerations above, the lift $a_\perp - m/r^2$ along the boulder's outward normal, and finds the largest distance at which any boulder's lift reaches zero by bisection to a relative ${}10^{-12}$. A second part lowers the moon slowly, releases each boulder when its lift turns positive, and follows the released boulders in the planet's and the moon's gravity with fourth-order Runge–Kutta steps, which is what the terminal view shows.

![Break-up distance in moon radii against the mass ratio: the bisection on the exact forces (blue) and the estimate (3M/m)^(1/3) (red); they part only at small ratios, where the moon is not small against its orbit](figures/roche-limit.svg)

![A moon of 48 boulders lowered from 1.2 to 0.85 Roche limits (red): shedding starts as it crosses the limit (blue) and the debris spreads around the planet (green)](figures/roche-ring.svg)

**Code.** `roche_lift` (the exact rotating-frame lift of one boulder) and `roche_breakup_distance` (the bisection) in `src/roche.c`; `roche_sim_init`, `roche_sim_step` and `roche_sim_released` (lowering the moon, releasing and flying the boulders).

**Tests.** `test_breakup_matches_the_roche_estimate` in `tests/test_roche.c`: for mass ratios $M/m$ = ${}10^6$, ${}10^7$ and ${}10^8$ the break-up distance is within 2 % of $r(3M/m)^{1/3}$ (at least 3 ratios compared). `test_breakup_scales_with_the_density_ratio`: multiplying $M/m$ by 8 multiplies the break-up distance by 2 within 2 %. `test_near_side_lifts_first`: the first boulder to lift is the one facing the planet. `test_lowered_moon_sheds_at_the_limit`: a moon lowered slowly from ${}1.2\,d_R$ releases its first boulder within 2 % of $d_R$ and none before. All comparisons fail on NaN. Measured: `roche-1e8` = 1.0005 and `roche-1e3` = 1.024 of the estimate (the exact forces put the limit a fraction of order $r/d$ farther out); the lowered moon sheds its first boulder at `roche-first-sim` = 1.0000 of the computed limit; after 4000 time units at 0.85 limits `roche-shed` = 0.46 of the boulders are off and `roche-spread` = 0.71 of the circle around the planet is covered by debris.
