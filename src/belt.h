#ifndef BELT_H
#define BELT_H

/* Asteroids between a star and one planet (handbook page 10): the planar circular restricted
 * three-body problem in the frame of the centre of mass, integrated with fourth-order
 * Runge-Kutta. Units: the planet's distance from the star 1, total GM = 1, so the planet's
 * period is 2 pi. No softening. */
typedef struct {
    double mu;   /* planet's mass / total mass, 0 .. 0.1 */
    int periods; /* planet periods to follow, at least 1 */
    int steps;   /* steps per planet period, at least 50 */
} BeltSpec;

/* An asteroid on a circular orbit round the star. */
typedef struct {
    double a;     /* its radius, in planet distances, 0.2 .. 0.95 */
    double phase; /* its starting angle from the planet, in radians */
} BeltStart;

/* What became of it. The elements are those of the orbit round the star at that moment
 * (osculating), sampled every tenth of a planet period. */
typedef struct {
    double e_max; /* largest eccentricity */
    double a_min; /* smallest and largest semi-major axis */
    double a_max;
    int lost; /* 1 when it left (unbound, beyond 1.5, or eccentricity above 0.9) */
} BeltFate;

/* Follows one asteroid. Returns 0, or -1 for a spec or start out of range. */
int belt_run(const BeltSpec *spec, BeltStart start, BeltFate *fate);

/* The orbit radius, in planet distances, at which an asteroid makes p turns while the planet
 * makes q (Kepler's third law). NaN unless p > q > 0. */
double belt_resonance(int p, int q);

#endif
