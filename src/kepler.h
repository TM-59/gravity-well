#ifndef KEPLER_H
#define KEPLER_H

/* Motion on an ellipse around a mass with GM = 1 (handbook S40). The ship passes its nearest point,
 * on the positive x axis, at t = 0 and flies counterclockwise. */
typedef struct {
    double a, e; /* semi-major axis > 0, eccentricity 0 <= e < 1 */
} KeplerOrbit;

typedef struct {
    double x, y, vx, vy;
} KeplerState;

double kepler_period(const KeplerOrbit *orbit);

/* The eccentric anomaly E with E - e sin E = mean, for any number of turns; NaN for an eccentricity
 * outside [0, 1) or a mean anomaly that is not finite. */
double kepler_anomaly(const KeplerOrbit *orbit, double mean);

/* The state at the time t; all NaN when the orbit is not an ellipse. */
KeplerState kepler_predict(const KeplerOrbit *orbit, double t);

/* One RK4 step of the equation of motion. */
void kepler_step(KeplerState *ship, double dt);

#endif
