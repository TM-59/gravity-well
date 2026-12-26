#include "eight.h"

#include <math.h>

/* Interface only: every call reports failure until the model is written. */

double eight_period(void) { return NAN; }

void eight_start(EightState *s)
{
    for (int i = 0; i < EIGHT_BODIES; i++) {
        for (int c = 0; c < 2; c++) {
            s->x[i][c] = NAN;
            s->v[i][c] = NAN;
        }
    }
}

int eight_advance(EightState *s, double span, int steps)
{
    (void)s;
    (void)span;
    (void)steps;
    return -2;
}

double eight_energy(const EightState *s)
{
    (void)s;
    return NAN;
}

double eight_angular_momentum(const EightState *s)
{
    (void)s;
    return NAN;
}

double eight_gap(const EightState *a, int shift, const EightState *b)
{
    (void)a;
    (void)b;
    (void)shift;
    return NAN;
}
