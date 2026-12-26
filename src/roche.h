#ifndef ROCHE_H
#define ROCHE_H

/* Tidal break-up of a rubble moon (the Roche limit, handbook page 6). G = 1, the planet of mass
 * planet_m is fixed at the origin; the moon of mass moon_m and radius moon_r orbits it on a
 * circle with Omega^2 = planet_m / d^3, keeping one face to the planet. Boulders rest on the
 * moon's equator in the orbital plane, boulder k at angle 2 pi k / boulders from the direction
 * facing the planet. */
typedef struct {
    double planet_m;
    double moon_m;
    double moon_r;
    int boulders; /* 1..ROCHE_MAX_BOULDERS */
} RocheSpec;

#define ROCHE_MAX_BOULDERS 64

/* Where to probe: the moon's orbit radius d and the index of the boulder. */
typedef struct {
    double d;
    int boulder;
} RocheProbe;

/* Outward acceleration minus the moon's surface gravity on the boulder of `at` resting on a moon
 * whose centre is at distance at.d, from the exact planet pull and centrifugal term in the
 * rotating frame. Positive: the boulder lifts off. */
double roche_lift(const RocheSpec *s, RocheProbe at);

/* Largest orbit radius at which some boulder's lift reaches zero (bisection to a relative 1e-12);
 * writes that boulder's index into first when first is not NULL. Returns NAN for a bad spec. */
double roche_breakup_distance(const RocheSpec *s, int *first);

/* A moon lowered at a steady rate; boulders ride on it until their lift turns positive, then fly
 * freely in the planet's and the moon's gravity (RK4). */
typedef struct {
    RocheSpec spec;
    double d, d_stop, rate; /* orbit radius, where lowering stops, lowering speed */
    double t, theta;        /* time and the moon's orbital angle */
    double x[ROCHE_MAX_BOULDERS], y[ROCHE_MAX_BOULDERS];
    double vx[ROCHE_MAX_BOULDERS], vy[ROCHE_MAX_BOULDERS];
    int free[ROCHE_MAX_BOULDERS];      /* 1 once released */
    double free_d[ROCHE_MAX_BOULDERS]; /* orbit radius of the moon at release */
} RocheSim;

/* How the moon is lowered: start radius, where lowering stops, and the lowering speed. */
typedef struct {
    double d0, d_stop, rate;
} RocheDescent;

/* Starts the moon at radius descent.d0 with every boulder resting on it. Returns 0, or -1 for a
 * bad spec. */
int roche_sim_init(RocheSim *sim, RocheSpec spec, RocheDescent descent);
/* Advances the moon, releases boulders whose lift turned positive and flies the free ones. */
void roche_sim_step(RocheSim *sim, double dt);
/* Number of boulders released so far. */
int roche_sim_released(const RocheSim *sim);

#endif
