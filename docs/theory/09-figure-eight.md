# 9. Three stars on a figure eight

Three bodies under gravity usually move chaotically, and for two centuries the only simple periodic motions known were Euler's line and Lagrange's triangle. In 1993 a third kind was found numerically and in 2000 it was proved to exist: three equal masses chasing each other round one figure-eight curve. This page is a separate model, `src/eight.c`; the flight, the Ice Run, the rotating three-body laboratory, the rubble moon, the gravity assist and the decaying orbit are unchanged. Units: ${}G = 1$ and each mass 1. The statement follows C. Moore, "Braids in classical dynamics", _Phys. Rev. Lett._ 70, 3675–3679 (1993); A. Chenciner & R. Montgomery, "A remarkable periodic solution of the three-body problem in the case of equal masses", _Ann. of Math._ 152, 881–901 (2000), which quotes the initial condition computed by C. Simó; and C. Simó, "Dynamical properties of the figure eight solution of the three-body problem", _Contemp. Math._ 292, 209–228 (2002).

[Back to the index](README.md)

## S38 — The figure-eight choreography: three equal masses on one closed curve

**Statement.** Three bodies of equal mass, attracting each other by Newtonian gravity, have a periodic planar motion in which all three travel the same figure-eight curve, one third of a period apart:

$$\mathbf x_1(t) = \mathbf q(t) ,\qquad \mathbf x_2(t) = \mathbf q(t + T/3) ,\qquad \mathbf x_3(t) = \mathbf q(t + 2T/3) ,$$

with zero total momentum and zero total angular momentum. For ${}G = m = 1$ and the size fixed by Simó's initial condition

$$\mathbf x_1 = -\mathbf x_2 = (0.97000436,\ -0.24308753) ,\quad \mathbf x_3 = 0 ,\qquad \mathbf v_3 = -2\mathbf v_1 = -2\mathbf v_2 = (-0.93240737,\ -0.86473146) ,$$

the period is ${}T = 6.32591398$. Like every solution of the problem it can be rescaled: a curve ${}\lambda$ times larger has a period ${}\lambda^{3/2}$ times longer.

**Assumptions and where they break.** Point masses, Newtonian gravity, no other forces, motion in a plane. The three masses are equal: Simó's study finds the orbit stable to small disturbances, but only while the masses differ by about one part in ${}10^5$ or less, which is why no such triple is known in the sky. The model starts from eight-digit numbers, so its orbit closes to about that accuracy and no better. A disturbed eight is not periodic: it wobbles about the eight, and a large enough disturbance ends, as three-body motions usually do, with one star thrown out.

**Derivation.** Chenciner and Montgomery do not solve the equations of motion. They take the action (the time integral of kinetic minus potential energy) over all paths that lead, in a twelfth of the period, from a collinear configuration with one body midway between the other two to an isosceles configuration, and show that the path of least action passes through no collision. The symmetries of the two end configurations then extend that piece by reflection and by renumbering the bodies into a closed orbit of period ${}T$ in which each body follows the one ahead; angular momentum is zero because the piece starts with the bodies in line and moving symmetrically. Moore had found the same orbit by relaxing a braid of three strands numerically.

The code uses neither argument. It starts from Simó's numbers and integrates the three bodies' equations ${}\ddot{\mathbf x}_i = \sum_{j\ne i}(\mathbf x_j - \mathbf x_i)/|\mathbf x_j - \mathbf x_i|^3$ with a fourth-order symplectic scheme: three velocity-Verlet steps (S12) of lengths ${}w_1h$, ${}w_0h$, ${}w_1h$ with ${}w_1 = 1/(2 - 2^{1/3})$ and ${}w_0 = 1 - 2w_1$ (H. Yoshida, _Phys. Lett. A_ 150, 262–268, 1990). The scheme conserves angular momentum exactly up to rounding and keeps the energy error bounded. That the orbit closes, that the three bodies share one curve and that the energy holds are then results of the integration, not inputs.

![The figure-eight curve: the paths of the three bodies over one period lie on top of each other, crossing at the origin, 1.08 wide to each side and 0.36 high](figures/eight-orbit.svg)

![Distance from the initial state after one period against the number of steps, on logarithmic scales: the error of the scheme falls as the fourth power of the step until it reaches the 4e-8 left by the eight digits of the initial condition](figures/eight-closure.svg)

![Distance between a nudged orbit and the exact eight over twenty periods, on a logarithmic scale: for nudges of one part in ten thousand and one in a thousand it grows in proportion to time, not exponentially](figures/eight-nudge.svg)

**Code.** `eight_start` (Simó's initial condition), `eight_period`, `eight_advance` (the fourth-order symplectic steps), `eight_energy`, `eight_angular_momentum` and `eight_gap` (the distance between two states, with the bodies renumbered) in `src/eight.c`; `./gravity-well --eight` runs the three stars and lets one be nudged.

**Tests.** `test_returns_after_one_period` in `tests/test_eight.c`: after one period in 4000 steps every coordinate and velocity component is within ${}10^{-6}$ of its initial value, and after three periods still; after half a period the state differs by more than 1. `test_bodies_share_one_curve`: at twelve times round the period, the state a third of a period later equals the present state with the bodies renumbered by one, within ${}10^{-6}$. `test_energy_and_momenta_hold`: at 48 times round the period the energy stays within ${}10^{-9}$ of its initial value, which is within ${}10^{-6}$ of −1.287142; the angular momentum stays within ${}10^{-12}$ of zero, and so do the total momentum and the centre of mass. `test_scheme_is_fourth_order`: against a run of 32000 steps, halving the step from 250 to 500 and from 500 to 1000 steps per period reduces the error by a factor between 12 and 20. `test_small_nudge_keeps_the_eight`: with the speed of one star raised by one part in ${}10^4$, over twenty periods no star goes farther than 1.1 from the centre and the distance from the exact eight after twenty periods is less than 30 times that after one. `test_rejects_bad_input`: zero steps, a span that is not finite and two bodies at the same point are refused. All comparisons fail on NaN.
