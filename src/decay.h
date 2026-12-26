#ifndef DECAY_H
#define DECAY_H

/* Orbital decay from atmospheric drag (handbook page 8). G M = 1 and the planet's radius 1;
 * the air density falls off exponentially above the surface, rho(r) = rho0 exp(-(r - 1) / scale),
 * and the drag deceleration is rho B |v| v / 2 with the ballistic coefficient B = C_D A / m. */
typedef struct {
    double rho0, scale, ballistic;
} Atmosphere;

/* What a run measured: the radius at each of the first `count` passes of the ascending node
 * (y = 0 going up) written into radii, and how many passes were reached before the orbit fell
 * below the surface. */
typedef struct {
    int count;
    double *radii;
} DecayOut;

/* Air density at radius r. */
double decay_density(Atmosphere atm, double r);

/* Starts on a circular orbit of radius r0 (along +x, moving +y) and integrates the two-body
 * motion with drag by RK4 with 2000 steps per orbit until out.count node passes or impact.
 * Returns the number of node passes recorded, or -1 for a bad atmosphere or r0 <= 1. */
int decay_run(Atmosphere atm, double r0, DecayOut out);

#endif
