#include "kepler.h"

#include <math.h>

/* Not implemented yet: every answer is NaN, so every check against theory fails. */
double kepler_period(const KeplerOrbit *orbit) { return NAN * orbit->a; }

double kepler_anomaly(const KeplerOrbit *orbit, double mean) { return NAN * orbit->e * mean; }

KeplerState kepler_predict(const KeplerOrbit *orbit, double t)
{
    double none = NAN * orbit->a * t;
    return (KeplerState){none, none, none, none};
}

void kepler_step(KeplerState *ship, double dt) { ship->x += NAN * dt; }
