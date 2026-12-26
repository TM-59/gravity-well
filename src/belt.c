#include "belt.h"

#include <math.h>

typedef struct {
    double x[2];
    double v[2];
} Body;

/* The planet's mass share and the time. */
typedef struct {
    double mu;
    double t;
} Epoch;

typedef struct {
    double star[2];
    double planet[2];
} Pair;

/* Star and planet circle their centre of mass with angular speed 1. */
static Pair primaries(Epoch at)
{
    double c = cos(at.t), s = sin(at.t);
    Pair p = {{-at.mu * c, -at.mu * s}, {(1.0 - at.mu) * c, (1.0 - at.mu) * s}};
    return p;
}

static void rate(Epoch at, const Body *b, Body *out)
{
    Pair p = primaries(at);
    double sx = b->x[0] - p.star[0], sy = b->x[1] - p.star[1];
    double px = b->x[0] - p.planet[0], py = b->x[1] - p.planet[1];
    double s3 = pow(sx * sx + sy * sy, -1.5), p3 = pow(px * px + py * py, -1.5);
    out->x[0] = b->v[0];
    out->x[1] = b->v[1];
    out->v[0] = -(1.0 - at.mu) * sx * s3 - at.mu * px * p3;
    out->v[1] = -(1.0 - at.mu) * sy * s3 - at.mu * py * p3;
}

static Body shifted(const Body *b, const Body *k, double h)
{
    Body out = {{b->x[0] + h * k->x[0], b->x[1] + h * k->x[1]},
                {b->v[0] + h * k->v[0], b->v[1] + h * k->v[1]}};
    return out;
}

static void rk4(Epoch at, double h, Body *b)
{
    const Epoch mid = {at.mu, at.t + 0.5 * h}, end = {at.mu, at.t + h};
    Body k1, k2, k3, k4, u;
    rate(at, b, &k1);
    u = shifted(b, &k1, 0.5 * h);
    rate(mid, &u, &k2);
    u = shifted(b, &k2, 0.5 * h);
    rate(mid, &u, &k3);
    u = shifted(b, &k3, h);
    rate(end, &u, &k4);
    for (int c = 0; c < 2; c++) {
        b->x[c] += h * (k1.x[c] + 2.0 * k2.x[c] + 2.0 * k3.x[c] + k4.x[c]) / 6.0;
        b->v[c] += h * (k1.v[c] + 2.0 * k2.v[c] + 2.0 * k3.v[c] + k4.v[c]) / 6.0;
    }
}

/* Semi-major axis and eccentricity of the orbit round the star. */
typedef struct {
    double a;
    double e;
} Orbit;

static Orbit elements(Epoch at, const Body *b)
{
    Pair p = primaries(at);
    /* The star moves at mu * (sin t, -cos t). */
    double x = b->x[0] - p.star[0], y = b->x[1] - p.star[1];
    double vx = b->v[0] - at.mu * sin(at.t), vy = b->v[1] + at.mu * cos(at.t), gm = 1.0 - at.mu;
    double r = hypot(x, y), h = x * vy - y * vx;
    Orbit o = {1.0 / (2.0 / r - (vx * vx + vy * vy) / gm), 0.0};
    double e2 = 1.0 - h * h / (gm * o.a);
    o.e = e2 > 0.0 ? sqrt(e2) : 0.0;
    return o;
}

int belt_run(const BeltSpec *spec, BeltStart start, BeltFate *fate)
{
    if (!(spec->mu >= 0.0) || !(spec->mu <= 0.1) || spec->periods < 1 || spec->steps < 50 ||
        !(start.a >= 0.2) || !(start.a <= 0.95) || !isfinite(start.phase)) {
        return -1;
    }
    const double two_pi = 6.28318530717958647692;
    double mu = spec->mu, h = two_pi / spec->steps, speed = sqrt((1.0 - mu) / start.a);
    double c = cos(start.phase), s = sin(start.phase);
    /* A circle round the star, which sits at (-mu, 0) and moves at (0, -mu) at t = 0. */
    Body b = {{start.a * c - mu, start.a * s}, {-speed * s, speed * c - mu}};
    int every = spec->steps / 10;
    fate->e_max = 0.0;
    fate->a_min = start.a;
    fate->a_max = start.a;
    fate->lost = 0;
    for (int p = 0; p < spec->periods && !fate->lost; p++) {
        for (int n = 0; n < spec->steps; n++) {
            const Epoch now = {mu, two_pi * p + n * h}, next = {mu, two_pi * p + (n + 1) * h};
            rk4(now, h, &b);
            if ((n + 1) % every == 0) {
                Orbit o = elements(next, &b);
                if (!(o.a > 0.0) || o.a > 1.5 || o.e > 0.9) {
                    fate->lost = 1;
                    break;
                }
                fate->e_max = fmax(fate->e_max, o.e);
                fate->a_min = fmin(fate->a_min, o.a);
                fate->a_max = fmax(fate->a_max, o.a);
            }
        }
    }
    return 0;
}

double belt_resonance(int p, int q)
{
    if (q <= 0 || p <= q) {
        return NAN;
    }
    return pow((double)q / p, 2.0 / 3.0);
}
