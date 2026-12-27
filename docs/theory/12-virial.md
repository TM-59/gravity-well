# 12. A star cluster settles: the virial theorem

[Back to the index](README.md). A separate model, `src/cluster.c`; the other pages do not use it.
Reference: J. Binney and S. Tremaine, _Galactic Dynamics_ (2nd ed., Princeton University Press, 2008),
sections 4.8.3 (the virial theorem) and 2.9.1 (softening).

## S41 — A cluster that has settled holds half as much kinetic as potential energy

**Statement.** For $N$ stars with kinetic energy $K$, positions $\mathbf x_i$ from the centre of mass and forces
$\mathbf F_i$, the moment of inertia $I=\sum m_i|\mathbf x_i|^2$ obeys

$$\tfrac12\ddot I=2K+W,\qquad W=\sum_i\mathbf F_i\cdot\mathbf x_i .$$

For gravity $W$ is the potential energy. When a cluster has settled, $I$ changes no more on average, so the
virial ratio $2K/|W|$ goes to 1, whatever it was at the start: a cluster that starts too cold falls together first,
overshoots, and rings down to 1 within a few crossing times.

**Assumptions and limits.** The time average is 1 only for stars that stay together: stars thrown out carry
kinetic energy away and hold the ratio of all stars above 1. A collapse from the ratio 0.2 throws out about
ten of 128 stars; with them the average is 1.05. The settled ratio is therefore measured on the
stars that hold together. The forces are softened,
$m_j\mathbf d/(d^2+\varepsilon^2)^{3/2}$ with $\varepsilon=0.05$, so that close pairs need no tiny steps; then $W$ is not the
potential energy but $-\sum_{i<j}m_im_jd^2/(d^2+\varepsilon^2)^{3/2}$, and the theorem holds with that $W$ exactly.
Total mass 1, $G=1$, start radius 1; the free fall takes about 1.1 units.

**Derivation.** Differentiate $I$ twice: $\ddot I=2\sum m_i|\dot{\mathbf x}_i|^2+2\sum\mathbf x_i\cdot\mathbf F_i$. For pairs
$\mathbf F_{ij}=-\mathbf F_{ji}$, so the last sum is $\sum_{i<j}\mathbf F_{ij}\cdot(\mathbf x_i-\mathbf x_j)$. Averaged over a time $\tau$ the left
side is $[\dot I(\tau)-\dot I(0)]/2\tau$, which vanishes for a bound system as $\tau$ grows. The code uses the
kick-drift-kick leapfrog, which keeps momentum to rounding and the energy without a trend.

![Virial ratio: the cold clusters overshoot and ring around 1, the hot one swings slowly](figures/cluster-ratio.svg)

![Radius: the coldest cluster shrinks to a quarter before it bounces](figures/cluster-size.svg)

The clusters keep growing slowly after they have settled, because close encounters hand energy to the outer
stars; the ratio stays at 1 meanwhile. Measured: `cluster-from-0.2`, `cluster-all-0.2`, `cluster-from-0.5`, `cluster-all-0.5`,
`cluster-from-1.5` and `cluster-all-1.5` in [figures/values.md](figures/values.md).

**Code.** `cluster_bound` (the stars that hold together), `cluster_start` (a uniform sphere with random velocities scaled to a chosen ratio), `cluster_step` and
`cluster_sums` ($K$, the potential energy, $W$ and $\dot I$) in `src/cluster.c`. `./gravity-well --cluster` lets a cold cluster collapse.

**Tests.** `tests/test_cluster.c`, 128 stars, steps of 0.005. `test_start`: the ratio is the chosen one within ${}10^{-12}$, momentum
and centre of mass are 0 within ${}10^{-14}$, and the sphere's potential energy is within 10 % of $-3/5$.
`test_identity`: over 5 units the change of $\dot I/2$ equals the integral of $2K+W$ within $10^{-4}$ (trapezoid
over steps of 0.00125; the gap falls to a quarter with half the step and is ${}7\times10^{-4}$ at 0.005).
`test_settles`: from the ratios 0.2, 0.5 and 1.5, four seeds each, the average over the seeds and the times 10 to 30 of the stars
that hold together is within 5 % of 1.
`test_conservation`: over 30 units the energy holds within $10^{-3}$ of itself and the momentum within ${}10^{-13}$.
`test_invalid_clusters` checks the refusals.
