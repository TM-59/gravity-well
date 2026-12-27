# 13. Leaving the moon: the sphere of influence

[Back to the index](README.md). A separate model, `src/influence.c`; the flight and the Ice Run are unchanged.
Reference: R. H. Battin, _An Introduction to the Mathematics and Methods of Astrodynamics_ (revised ed.,
AIAA, 1999), section 8.4 (Laplace's sphere of influence).

## S42 — Inside r = a (m/M)^{2/5} the ship orbits the moon, outside it orbits the planet

**Statement.** A moon of mass $m$ circles a planet of mass $M$ at the distance $a$. Near the moon it is better to
reckon the ship's path around the moon and to call the planet a disturbance; farther out it is the other way
round. The two descriptions are equally good, that is, disturbance over main pull is the same in both, at the
distance from the moon

$$r(\theta)=a\left(\frac mM\right)^{2/5}(1+3\cos^2\theta)^{-1/10},$$

with $\theta$ the angle from the line planet–moon. The last factor lies between 0.87 and 1 and is dropped in the
usual radius $r_\text{SOI}=a(m/M)^{2/5}$. To leave the moon for good, a ship at the distance $r_0$ needs the
escape speed $\sqrt{2Gm/r_0}$ of S06, now with the moon's mass.

**Assumptions and limits.** The formula is the first term for $m\ll M$; at the ratio 1/81.3 of our own Moon the
sphere measures 0.17 of the distance and the exact switch differs from the formula by up to 12 %: it lies farther
out on the side away from the planet and closer in on the side towards it. Nothing happens to the ship at the sphere: it is a rule for choosing the centre, not a wall. It is smaller than the
Hill radius $a(m/3M)^{1/3}$ of S34, within which orbits around the moon can last, only when
$m/M<3^{-5}$; escape is sharp only for a launch deep inside.

**Derivation.** Take $a=GM=1$ and a ship at the distance $r\ll1$ from the moon. Around the planet, the main pull is 1
and the moon disturbs by $m/r^2$. Around the moon, the main pull is $m/r^2$ and the planet disturbs only by the
difference of its pull on ship and moon, the tide $r\sqrt{1+3\cos^2\theta}$. Equal ratios
$m/r^2=r^3\sqrt{1+3\cos^2\theta}/m$ give the formula. The code takes the exact accelerations instead, with the
planet's acceleration by the moon in the first description, and finds the distance by bisection.

![The switch against the direction: the formula (grey), a light moon close to it (blue), our Moon farther off (red)](figures/influence-switch.svg)

![Launched at 0.9 of the escape speed the ship falls back (blue), at 1.1 it crosses the sphere (red)](figures/influence-escape.svg)

Measured: `influence-side` and `influence-moon-near` in [figures/values.md](figures/values.md).

**Code.** `influence_radius` (the usual formula), `influence_switch` (the exact switch in a direction),
`influence_ratio` (which description is better at a place), `influence_launch` and `influence_step` (a ship
that starts from the moon, RK4 around the planet with both pulls) in `src/influence.c`.
`./gravity-well --influence` launches a ship from the moon.

**Tests.** `tests/test_influence.c`. `test_switch_follows_the_formula`: for $m/M=10^{-6}$, $10^{-7}$ and $10^{-8}$ and nine
directions the exact switch is within 1 % of the formula with its direction factor. `test_two_fifths`: from
${}10^{-8}$ to ${}10^{-6}$ the switch at right angles grows with the power 0.4 within 0.002. `test_limit`: the distance
from the formula shrinks with every smaller mass ratio from ${}10^{-2}$ to ${}10^{-8}$. `test_leaving_the_moon`: at $m/M=1/81.3$ a ship launched from
$0.01a$ in eight directions at 0.9 of the escape speed stays inside the sphere for a month; at 1.1 it leaves
the sphere and the planet's description is the better one at least once. `test_free_flight`: without a moon the ship keeps its energy around the planet within ${}10^{-10}$ over a month. `test_invalid_moons` checks the refusals.
