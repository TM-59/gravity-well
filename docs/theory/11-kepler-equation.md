# 11. Kepler's equation: where will the ship be?

[Back to the index](README.md). A separate model, `src/kepler.c`; the flight and the Ice Run are unchanged.
Reference: H. Curtis, _Orbital Mechanics for Engineering Students_ (3rd ed., Butterworth-Heinemann, 2014),
chapter 3.

## S40 — E − e sin E = M gives the position at any time

**Statement.** A ship on an ellipse of semi-major axis $a$ and eccentricity $e$ around a mass with $GM=1$
passes its nearest point at $t=0$. With the mean anomaly $M=t/a^{3/2}$, which grows evenly, the eccentric
anomaly $E$ solves

$$E-e\sin E=M,\qquad x=a(\cos E-e),\qquad y=a\sqrt{1-e^2}\,\sin E.$$

There is no formula for $E$ in elementary functions, but there is always exactly one solution. Following the
orbit step by step is not needed: the position in a thousand periods costs as much as the one in a minute.

**Assumptions and limits.** Two bodies, one of them without weight, a point mass or a sphere at the focus, no
other force. With the moon of S07 the prediction drifts away. The equation is for ellipses, $0\le e<1$; it
becomes stiff at the nearest point as $e\to1$, where $dM/dE=1-e\cos E$ is close to 0.

**Derivation.** Stretch the ellipse by $1/\sqrt{1-e^2}$ into its circle; $E$ is the angle at the centre. The area
swept from the focus is the circle's sector $\tfrac12a^2E$ minus the triangle $\tfrac12a^2e\sin E$, shrunk back
by $\sqrt{1-e^2}$. Equal areas in equal times (S04) make it the share $M/2\pi$ of the whole $\pi a^2\sqrt{1-e^2}$,
which is the equation. Its left side grows strictly with $E$, and $|E-M|\le e$, so Newton's iteration kept inside
$[M-e,\,M+e]$ always ends. The velocity follows from $\dot E=a^{-3/2}/(1-e\cos E)$.

![How far E runs ahead of M: ahead on the way out, behind on the way back, and most at large e](figures/kepler-anomaly.svg)

![Flown step by step the ship drifts away from the prediction, and far less with half the step](figures/kepler-gap.svg)

The prediction carries no error from one turn to the next. Measured: `kepler-equation` and `kepler-far-ahead` in
[figures/values.md](figures/values.md).

**Code.** `kepler_period`, `kepler_anomaly` (the solution of the equation) and `kepler_predict` (the state at a
time) in `src/kepler.c`; `kepler_step` integrates the orbit with RK4 to compare. `./gravity-well --predict` marks
the place where the ship will be and lets it fly there.

**Tests.** `tests/test_kepler.c`. `test_equation_holds`: for ten eccentricities from 0 to 0.99 and 720 mean
anomalies over ten turns the solution fits the equation within ${}10^{-12}$ of the ten turns and stays within $e$ of $M$. `test_prediction_meets_the_orbit`: for $e$ = 0, 0.1, 0.3, 0.5, 0.7, 0.8 and 0.9 the
integrated orbit is within $10^{-6}a$ of the prediction at 24 times of one period, for $a$ = 1 and 2.5.
`test_equal_areas_and_energy`: the predicted states have the energy $-1/2a$ and the angular momentum
$\sqrt{a(1-e^2)}$ within ${}10^{-11}$. `test_far_ahead`: a thousand periods later the ship is at the same place within
${}10^{-9}a$. `test_invalid_orbits` checks the refusals.
