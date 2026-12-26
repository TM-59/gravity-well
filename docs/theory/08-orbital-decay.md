# 8. Orbital decay: a low orbit spiralling down through thin air

A satellite skimming the top of an atmosphere loses a little energy to drag on every orbit, and because a lower orbit is faster, it spirals down while speeding up. This page is a separate model, `src/decay.c`; the flight, the Ice Run, the rotating three-body laboratory, the rubble moon and the gravity assist are unchanged. Units: the planet's ${}GM = 1$ and its radius 1, so a circular orbit at the surface has speed 1 and period ${}2\pi$. The statement follows D. G. King-Hele, _Satellite Orbits in an Atmosphere: Theory and Applications_ (Blackie, 1987), on the decay of near-circular orbits, and D. A. Vallado, _Fundamentals of Astrodynamics and Applications_, 4th ed. (Microcosm Press, 2013), on perturbations by atmospheric drag.

[Back to the index](README.md)

## S37 — Small drag: each orbit loses Δa = −2π B ρ(a) a²

**Statement.** A satellite of ballistic coefficient ${}B = C_DA/m$ on a near-circular orbit of radius ${}a$ through air of density ${}\rho(a)$ feels the drag deceleration ${}\tfrac12\rho Bv^2$ and loses, per orbit,

$$\Delta a = -2\pi B\,\rho(a)\,a^2 \qquad (GM = 1),$$

while its speed ${}v = \sqrt{GM/a}$ rises: drag makes it go faster. With an exponential atmosphere ${}\rho = \rho_0 e^{-(a - R)/H}$ the loss per orbit grows quickly as it sinks, and the orbit ends in a few turns once ${}\rho$ is large.

**Assumptions and where they break.** The drag is small, so the orbit stays close to circular during one turn and ${}\rho$ can be taken at the mean radius of that turn; the estimate loses accuracy once ${}|\Delta a|$ per orbit is comparable with the scale height ${}H$. The atmosphere is static, spherical and exponential, and does not rotate; the ballistic coefficient is constant. Real decay also depends on solar activity, which changes ${}\rho$ by large factors.

**Derivation.** The orbital energy is ${}E = -GM/(2a)$ and drag removes it at the rate ${}\mathbf F\cdot\mathbf v = -\tfrac12\rho Bv^3$. So ${}\tfrac{GM}{2a^2}\dot a = -\tfrac12\rho Bv^3$, and with ${}v^2 = GM/a$, ${}\dot a = -\rho B\sqrt{GMa}$. Multiplying by the period ${}2\pi\sqrt{a^3/GM}$ gives the loss per orbit.

The code integrates the two-body motion with drag by fourth-order Runge–Kutta with 2000 steps per orbit, starting on a circular orbit, and records the radius each time the satellite crosses its ascending node. The loss per orbit is the difference of successive node radii; it is not computed from the formula.

![Altitude at each ascending node for starts at 0.05, 0.08 and 0.10: slow at first, then faster as the air thickens, until the orbit reaches the ground](figures/decay-altitude.svg)

![Loss per orbit against the orbit's mean altitude, start 0.08, on a logarithmic scale: the integrated orbit (blue) on 2πBρa² (red), parting only in the last few orbits where the drag is no longer small](figures/decay-loss.svg)

**Code.** `decay_density` (the exponential atmosphere) and `decay_run` (the integrated orbit and its node radii) in `src/decay.c`; `./gravity-well --decay` counts the orbits for a chosen start and ballistic coefficient.

**Tests.** `test_loss_per_orbit_follows_the_estimate` in `tests/test_decay.c`: for starting radii 1.05, 1.08 and 1.1 in an atmosphere with ${}\rho_0 = 10^{-3}$, ${}H = 0.02$ and ${}B = 1$, every one of the first 10 orbits loses within 2 % of ${}2\pi B\rho a^2$ at its mean radius (at least 30 orbits compared). `test_no_air_no_decay`: with ${}\rho_0 = 0$ the node radius stays within ${}10^{-9}$ of the start. `test_rejects_bad_atmosphere`: a non-positive scale height, a negative density or a start at or below the surface is refused. All comparisons fail on NaN. Measured: from radius 1.1 the loss between the first two node passes is `decay-first-1.1` = ${}5.14168\times10^{-5}$ against ${}5.14167\times10^{-5}$; from 1.08 the satellite lasts `decay-orbits-1.08` = 151 orbits, and while the loss stays below 0.002 per orbit it follows the estimate within `decay-worst-small` = ${}7.3\times10^{-4}$.
