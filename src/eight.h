#ifndef EIGHT_H
#define EIGHT_H

/* The figure-eight orbit of three equal masses (handbook page 9): three bodies of mass 1 under
 * Newtonian gravity with G = 1 chase each other along one figure-eight curve, a third of a
 * period apart (Moore 1993; Chenciner & Montgomery 2000). No softening. */
enum { EIGHT_BODIES = 3 };

typedef struct {
    double x[EIGHT_BODIES][2]; /* positions */
    double v[EIGHT_BODIES][2]; /* velocities */
} EightState;

/* The period of the orbit that eight_start sets up, to the digits of Simo's initial condition. */
double eight_period(void);

/* Simo's initial condition: bodies 0 and 1 at the ends of a line through body 2, which is at the
 * origin; total momentum and angular momentum are zero. */
void eight_start(EightState *s);

/* Advances the three bodies by `span` in `steps` equal steps of the fourth-order symplectic
 * scheme (three velocity-Verlet steps of Yoshida's lengths). Returns 0, or -1 when steps < 1,
 * the span is not finite, or two bodies meet. */
int eight_advance(EightState *s, double span, int steps);

/* Total energy: kinetic minus the three pair potentials 1 / r. */
double eight_energy(const EightState *s);

/* Total angular momentum about the origin. */
double eight_angular_momentum(const EightState *s);

/* Largest difference between any coordinate or velocity component of a and of b after the
 * bodies of b are renumbered by `shift` (body i of a against body (i + shift) mod 3 of b). */
double eight_gap(const EightState *a, int shift, const EightState *b);

#endif
