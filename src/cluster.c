#include "cluster.h"

#include <math.h>
#include <stdint.h>
#include <string.h>

/* splitmix64, as a number in [-1, 1). */
static double draw(uint64_t *state)
{
    *state += 0x9E3779B97F4A7C15U;
    uint64_t z = *state;
    z = (z ^ (z >> 30U)) * 0xBF58476D1CE4E5B9U;
    z = (z ^ (z >> 27U)) * 0x94D049BB133111EBU;
    z ^= z >> 31U;
    return ((double)(z >> 11U) / 4503599627370496.0) - 1.0;
}

/* An even draw from the inside of the unit ball. */
static void draw_ball(uint64_t *state, double at[3])
{
    do {
        for (int k = 0; k < 3; k++) {
            at[k] = draw(state);
        }
    } while (at[0] * at[0] + at[1] * at[1] + at[2] * at[2] > 1.0);
}

typedef enum { PLACE, SPEED } Which;

/* The mean place or the mean velocity of the stars. */
static void mean_of(const Cluster *c, Which which, double mean[3])
{
    for (int k = 0; k < 3; k++) {
        mean[k] = 0.0;
        for (int i = 0; i < c->n; i++) {
            mean[k] += (which == PLACE ? c->x[i][k] : c->v[i][k]) / c->n;
        }
    }
}

static void centre(Cluster *c)
{
    double x0[3], v0[3];
    mean_of(c, PLACE, x0);
    mean_of(c, SPEED, v0);
    for (int i = 0; i < c->n; i++) {
        for (int k = 0; k < 3; k++) {
            c->x[i][k] -= x0[k];
            c->v[i][k] -= v0[k];
        }
    }
}

static void pull(Cluster *c)
{
    memset(c->a, 0, sizeof c->a);
    double mass = c->mass;
    for (int i = 0; i < c->n; i++) {
        for (int j = i + 1; j < c->n; j++) {
            double d[3], s2 = CLUSTER_SOFTENING * CLUSTER_SOFTENING;
            for (int k = 0; k < 3; k++) {
                d[k] = c->x[j][k] - c->x[i][k];
                s2 += d[k] * d[k];
            }
            double strength = mass / (s2 * sqrt(s2));
            for (int k = 0; k < 3; k++) {
                c->a[i][k] += strength * d[k];
                c->a[j][k] -= strength * d[k];
            }
        }
    }
}

int cluster_start(Cluster *c, ClusterStart start)
{
    if (start.n < 2 || start.n > CLUSTER_STARS || !(start.ratio >= 0.0) || !isfinite(start.ratio)) {
        return -1;
    }
    memset(c, 0, sizeof *c);
    c->n = start.n;
    c->mass = 1.0 / start.n;
    uint64_t state = start.seed;
    for (int i = 0; i < c->n; i++) {
        draw_ball(&state, c->x[i]);
        draw_ball(&state, c->v[i]);
    }
    centre(c);
    ClusterSums sums = cluster_sums(c);
    double scale = sqrt(start.ratio * -sums.virial / (2.0 * sums.kinetic));
    for (int i = 0; i < c->n; i++) {
        for (int k = 0; k < 3; k++) {
            c->v[i][k] *= scale;
        }
    }
    pull(c);
    return 0;
}

static void kick(Cluster *c, double dt)
{
    for (int i = 0; i < c->n; i++) {
        for (int k = 0; k < 3; k++) {
            c->v[i][k] += dt * c->a[i][k];
        }
    }
}

void cluster_step(Cluster *c, double dt)
{
    kick(c, 0.5 * dt);
    for (int i = 0; i < c->n; i++) {
        for (int k = 0; k < 3; k++) {
            c->x[i][k] += dt * c->v[i][k];
        }
    }
    pull(c);
    kick(c, 0.5 * dt);
    c->time += dt;
}

ClusterSums cluster_sums(const Cluster *c)
{
    ClusterSums sums = {0.0, 0.0, 0.0, 0.0};
    double mass = c->mass, x0[3], v0[3];
    mean_of(c, PLACE, x0);
    mean_of(c, SPEED, v0);
    for (int i = 0; i < c->n; i++) {
        for (int k = 0; k < 3; k++) {
            double v = c->v[i][k] - v0[k];
            sums.kinetic += 0.5 * mass * v * v;
            sums.inertia_rate += 2.0 * mass * (c->x[i][k] - x0[k]) * v;
        }
        for (int j = i + 1; j < c->n; j++) {
            double d2 = 0.0;
            for (int k = 0; k < 3; k++) {
                double d = c->x[j][k] - c->x[i][k];
                d2 += d * d;
            }
            double s2 = d2 + CLUSTER_SOFTENING * CLUSTER_SOFTENING;
            sums.potential -= mass * mass / sqrt(s2);
            sums.virial -= mass * mass * d2 / (s2 * sqrt(s2));
        }
    }
    return sums;
}

/* Energy per mass of star i among the stars of c, whose mean velocity is v0. */
static double star_energy(const Cluster *c, int i, const double v0[3])
{
    double energy = 0.0;
    for (int k = 0; k < 3; k++) {
        energy += 0.5 * (c->v[i][k] - v0[k]) * (c->v[i][k] - v0[k]);
    }
    for (int j = 0; j < c->n; j++) {
        double s2 = CLUSTER_SOFTENING * CLUSTER_SOFTENING;
        for (int k = 0; k < 3; k++) {
            s2 += (c->x[j][k] - c->x[i][k]) * (c->x[j][k] - c->x[i][k]);
        }
        energy -= j == i ? 0.0 : c->mass / sqrt(s2);
    }
    return energy;
}

int cluster_bound(const Cluster *c, Cluster *kept)
{
    *kept = *c;
    for (int went = 1; went > 0;) {
        double v0[3];
        int stays[CLUSTER_STARS], n = 0;
        mean_of(kept, SPEED, v0);
        for (int i = 0; i < kept->n; i++) {
            stays[i] = star_energy(kept, i, v0) < 0.0;
        }
        for (int i = 0; i < kept->n; i++) {
            if (stays[i]) {
                memmove(kept->x[n], kept->x[i], sizeof kept->x[i]);
                memmove(kept->v[n], kept->v[i], sizeof kept->v[i]);
                memmove(kept->a[n], kept->a[i], sizeof kept->a[i]);
                n++;
            }
        }
        went = kept->n - n;
        kept->n = n;
    }
    return c->n - kept->n;
}
