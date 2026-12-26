#include "eight.h"

#include <math.h>

double eight_period(void) { return 6.32591398; }

void eight_start(EightState *s)
{
    const double x = 0.97000436, y = -0.24308753, vx = -0.93240737, vy = -0.86473146;
    const EightState start = {{{x, y}, {-x, -y}, {0.0, 0.0}},
                              {{-0.5 * vx, -0.5 * vy}, {-0.5 * vx, -0.5 * vy}, {vx, vy}}};
    *s = start;
}

/* Accelerations of the three bodies; returns -1 when two of them coincide. */
static int pull(const EightState *s, double a[EIGHT_BODIES][2])
{
    for (int i = 0; i < EIGHT_BODIES; i++) {
        a[i][0] = 0.0;
        a[i][1] = 0.0;
    }
    for (int i = 0; i < EIGHT_BODIES; i++) {
        for (int j = i + 1; j < EIGHT_BODIES; j++) {
            double dx = s->x[j][0] - s->x[i][0], dy = s->x[j][1] - s->x[i][1];
            double r2 = dx * dx + dy * dy;
            if (!(r2 > 0.0)) {
                return -1;
            }
            double inv = 1.0 / (r2 * sqrt(r2));
            a[i][0] += dx * inv;
            a[i][1] += dy * inv;
            a[j][0] -= dx * inv;
            a[j][1] -= dy * inv;
        }
    }
    return 0;
}

static void drift(EightState *s, double h)
{
    for (int i = 0; i < EIGHT_BODIES; i++) {
        s->x[i][0] += h * s->v[i][0];
        s->x[i][1] += h * s->v[i][1];
    }
}

static int kick(EightState *s, double h)
{
    double a[EIGHT_BODIES][2];
    if (pull(s, a) != 0) {
        return -1;
    }
    for (int i = 0; i < EIGHT_BODIES; i++) {
        s->v[i][0] += h * a[i][0];
        s->v[i][1] += h * a[i][1];
    }
    return 0;
}

int eight_advance(EightState *s, double span, int steps)
{
    if (steps < 1 || !isfinite(span)) {
        return -1;
    }
    /* Yoshida (1990): three leapfrog steps of lengths w1, w0, w1 make a fourth-order step. */
    const double w1 = 1.0 / (2.0 - cbrt(2.0)), w0 = 1.0 - 2.0 * w1;
    const double parts[3] = {w1, w0, w1};
    double h = span / steps;
    for (int n = 0; n < steps; n++) {
        for (int p = 0; p < 3; p++) {
            double step = parts[p] * h;
            drift(s, 0.5 * step);
            if (kick(s, step) != 0) {
                return -1;
            }
            drift(s, 0.5 * step);
        }
    }
    return 0;
}

double eight_energy(const EightState *s)
{
    double e = 0.0;
    for (int i = 0; i < EIGHT_BODIES; i++) {
        e += 0.5 * (s->v[i][0] * s->v[i][0] + s->v[i][1] * s->v[i][1]);
        for (int j = i + 1; j < EIGHT_BODIES; j++) {
            e -= 1.0 / hypot(s->x[j][0] - s->x[i][0], s->x[j][1] - s->x[i][1]);
        }
    }
    return e;
}

double eight_angular_momentum(const EightState *s)
{
    double l = 0.0;
    for (int i = 0; i < EIGHT_BODIES; i++) {
        l += s->x[i][0] * s->v[i][1] - s->x[i][1] * s->v[i][0];
    }
    return l;
}

double eight_gap(const EightState *a, int shift, const EightState *b)
{
    double gap = 0.0;
    for (int i = 0; i < EIGHT_BODIES; i++) {
        int j = ((i + shift) % EIGHT_BODIES + EIGHT_BODIES) % EIGHT_BODIES;
        for (int c = 0; c < 2; c++) {
            gap = fmax(gap, fabs(a->x[i][c] - b->x[j][c]));
            gap = fmax(gap, fabs(a->v[i][c] - b->v[j][c]));
        }
    }
    return gap;
}
