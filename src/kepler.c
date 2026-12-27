#include "kepler.h"

#include <math.h>

static const double turn = 6.283185307179586476925;

double kepler_period(const KeplerOrbit *orbit) { return turn * orbit->a * sqrt(orbit->a); }

double kepler_anomaly(const KeplerOrbit *orbit, double mean)
{
    double e = orbit->e;
    if (!(e >= 0.0) || !(e < 1.0) || !isfinite(mean)) {
        return NAN;
    }
    double turns = turn * floor(mean / turn);
    double m = mean - turns;
    /* The solution is within e of m; Newton's step is taken only when it stays inside the bracket.
     */
    double low = m - e, high = m + e, guess = m + e * sin(m);
    for (int k = 0; k < 100; k++) {
        double miss = guess - e * sin(guess) - m;
        if (miss > 0.0) {
            high = guess;
        } else {
            low = guess;
        }
        double next = guess - miss / (1.0 - e * cos(guess));
        if (!(next >= low && next <= high)) {
            next = 0.5 * (low + high);
        }
        if (fabs(next - guess) <= 1e-15 * (1.0 + fabs(guess))) {
            return turns + next;
        }
        guess = next;
    }
    return turns + guess;
}

KeplerState kepler_predict(const KeplerOrbit *orbit, double t)
{
    double a = orbit->a, e = orbit->e;
    if (!(a > 0.0) || !isfinite(a)) {
        return (KeplerState){NAN, NAN, NAN, NAN};
    }
    double rate = 1.0 / (a * sqrt(a));
    double anomaly = kepler_anomaly(orbit, rate * t);
    double c = cos(anomaly), s = sin(anomaly), flat = sqrt(1.0 - e * e);
    double speed = a * rate / (1.0 - e * c);
    return (KeplerState){a * (c - e), a * flat * s, -speed * s, speed * flat * c};
}

static KeplerState slope(const KeplerState *s)
{
    double r = hypot(s->x, s->y);
    double pull = -1.0 / (r * r * r);
    return (KeplerState){s->vx, s->vy, pull * s->x, pull * s->y};
}

static KeplerState shifted(const KeplerState *s, const KeplerState *k, double dt)
{
    return (KeplerState){s->x + dt * k->x, s->y + dt * k->y, s->vx + dt * k->vx,
                         s->vy + dt * k->vy};
}

void kepler_step(KeplerState *ship, double dt)
{
    KeplerState k1 = slope(ship);
    KeplerState at = shifted(ship, &k1, 0.5 * dt);
    KeplerState k2 = slope(&at);
    at = shifted(ship, &k2, 0.5 * dt);
    KeplerState k3 = slope(&at);
    at = shifted(ship, &k3, dt);
    KeplerState k4 = slope(&at);
    ship->x += dt / 6.0 * (k1.x + 2.0 * (k2.x + k3.x) + k4.x);
    ship->y += dt / 6.0 * (k1.y + 2.0 * (k2.y + k3.y) + k4.y);
    ship->vx += dt / 6.0 * (k1.vx + 2.0 * (k2.vx + k3.vx) + k4.vx);
    ship->vy += dt / 6.0 * (k1.vy + 2.0 * (k2.vy + k3.vy) + k4.vy);
}
