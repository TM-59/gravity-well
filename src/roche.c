/* Tidal break-up of a rubble moon (handbook S35): exact rotating-frame forces on boulders resting
 * on a synchronously rotating moon, the distance at which the first one lifts, and a moon lowered
 * through that distance whose released boulders fly in the planet's and the moon's gravity. */
#include "roche.h"

#include <math.h>
#include <string.h>

#define PI 3.14159265358979323846

static int valid(const RocheSpec *s)
{
    return s->boulders >= 1 && s->boulders <= ROCHE_MAX_BOULDERS && s->planet_m > 0.0 &&
           s->moon_m > 0.0 && s->moon_r > 0.0;
}

/* Outward normal of boulder k on a moon at angle 0 (the planet at the origin lies along -x). */
static void normal(const RocheSpec *s, int k, double *nx, double *ny)
{
    double a = 2.0 * PI * k / s->boulders;
    *nx = -cos(a);
    *ny = sin(a);
}

double roche_lift(const RocheSpec *s, RocheProbe at)
{
    double d = at.d, nx, ny;
    normal(s, at.boulder, &nx, &ny);
    double px = d + s->moon_r * nx, py = s->moon_r * ny;
    double rp = hypot(px, py);
    double planet = s->planet_m / (rp * rp * rp);
    double omega2 = s->planet_m / (d * d * d);
    /* planet pull plus centrifugal term; at the moon's centre they cancel exactly */
    double ax = -planet * px + omega2 * px, ay = -planet * py + omega2 * py;
    return ax * nx + ay * ny - s->moon_m / (s->moon_r * s->moon_r);
}

static double max_lift(const RocheSpec *s, double d, int *which)
{
    double best = -INFINITY;
    for (int k = 0; k < s->boulders; k++) {
        double lift = roche_lift(s, (RocheProbe){d, k});
        if (lift > best) {
            best = lift;
            if (which) {
                *which = k;
            }
        }
    }
    return best;
}

double roche_breakup_distance(const RocheSpec *s, int *first)
{
    if (!valid(s)) {
        return NAN;
    }
    /* bracket: lift is positive just outside the moon's surface, negative far away */
    double lo = 2.0 * s->moon_r, hi = lo;
    while (max_lift(s, hi, NULL) >= 0.0) {
        hi *= 2.0;
        if (hi > 1e12 * s->moon_r) {
            return NAN;
        }
    }
    if (max_lift(s, lo, NULL) < 0.0) {
        return NAN;
    }
    while (hi - lo > 1e-12 * hi) {
        double mid = 0.5 * (lo + hi);
        if (max_lift(s, mid, NULL) >= 0.0) {
            lo = mid;
        } else {
            hi = mid;
        }
    }
    if (first) {
        (void)max_lift(s, lo, first);
    }
    return lo;
}

typedef struct {
    double x, y, vx, vy;
} Body;

static Body riding(const RocheSim *sim, int k);

static void ride(RocheSim *sim, int k)
{
    Body b = riding(sim, k);
    sim->x[k] = b.x;
    sim->y[k] = b.y;
    sim->vx[k] = b.vx;
    sim->vy[k] = b.vy;
}

int roche_sim_init(RocheSim *sim, RocheSpec spec, RocheDescent descent)
{
    if (!valid(&spec) || !(descent.d0 > spec.moon_r) || !(descent.rate >= 0.0)) {
        return -1;
    }
    memset(sim, 0, sizeof *sim);
    sim->spec = spec;
    sim->d = descent.d0;
    sim->d_stop = descent.d_stop;
    sim->rate = descent.rate;
    for (int k = 0; k < spec.boulders; k++) {
        ride(sim, k);
    }
    return 0;
}

/* Position and velocity of boulder k while it rides on the moon (rigid synchronous rotation). */
static Body riding(const RocheSim *sim, int k)
{
    double nx, ny;
    normal(&sim->spec, k, &nx, &ny);
    double c = cos(sim->theta), s = sin(sim->theta);
    double rx = sim->d + sim->spec.moon_r * nx, ry = sim->spec.moon_r * ny;
    double omega = sqrt(sim->spec.planet_m / (sim->d * sim->d * sim->d));
    double x = c * rx - s * ry, y = s * rx + c * ry;
    return (Body){x, y, -omega * y, omega * x};
}

static Body accel(const RocheSim *sim, double theta, Body b)
{
    double r3 = pow(hypot(b.x, b.y), 3.0);
    double mx = sim->d * cos(theta) - b.x, my = sim->d * sin(theta) - b.y;
    double m3 = pow(hypot(mx, my), 3.0);
    double m3s = fmax(m3, pow(sim->spec.moon_r, 3.0)); /* inside the moon the pull falls to 0 */
    return (Body){b.vx, b.vy, -sim->spec.planet_m * b.x / r3 + sim->spec.moon_m * mx / m3s,
                  -sim->spec.planet_m * b.y / r3 + sim->spec.moon_m * my / m3s};
}

static Body add(Body a, Body k, double h)
{
    return (Body){a.x + h * k.x, a.y + h * k.y, a.vx + h * k.vx, a.vy + h * k.vy};
}

void roche_sim_step(RocheSim *sim, double dt)
{
    double omega = sqrt(sim->spec.planet_m / (sim->d * sim->d * sim->d));
    for (int k = 0; k < sim->spec.boulders; k++) {
        if (!sim->free[k]) {
            continue;
        }
        Body b = {sim->x[k], sim->y[k], sim->vx[k], sim->vy[k]};
        double th = sim->theta;
        Body k1 = accel(sim, th, b);
        Body k2 = accel(sim, th + 0.5 * dt * omega, add(b, k1, 0.5 * dt));
        Body k3 = accel(sim, th + 0.5 * dt * omega, add(b, k2, 0.5 * dt));
        Body k4 = accel(sim, th + dt * omega, add(b, k3, dt));
        sim->x[k] = b.x + dt / 6.0 * (k1.x + 2.0 * k2.x + 2.0 * k3.x + k4.x);
        sim->y[k] = b.y + dt / 6.0 * (k1.y + 2.0 * k2.y + 2.0 * k3.y + k4.y);
        sim->vx[k] = b.vx + dt / 6.0 * (k1.vx + 2.0 * k2.vx + 2.0 * k3.vx + k4.vx);
        sim->vy[k] = b.vy + dt / 6.0 * (k1.vy + 2.0 * k2.vy + 2.0 * k3.vy + k4.vy);
    }
    sim->theta += omega * dt;
    sim->t += dt;
    if (sim->d > sim->d_stop) {
        sim->d = fmax(sim->d_stop, sim->d - sim->rate * dt);
    }
    for (int k = 0; k < sim->spec.boulders; k++) {
        if (!sim->free[k] && roche_lift(&sim->spec, (RocheProbe){sim->d, k}) > 0.0) {
            sim->free[k] = 1;
            sim->free_d[k] = sim->d;
        }
        if (!sim->free[k]) {
            ride(sim, k);
        }
    }
}

int roche_sim_released(const RocheSim *sim)
{
    int count = 0;
    for (int k = 0; k < sim->spec.boulders; k++) {
        count += sim->free[k];
    }
    return count;
}
