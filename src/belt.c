#include "belt.h"

#include <math.h>

/* Interface only: every call reports failure until the model is written. */

int belt_run(const BeltSpec *spec, BeltStart start, BeltFate *fate)
{
    (void)spec;
    (void)start;
    (void)fate;
    return -2;
}

double belt_resonance(int p, int q)
{
    (void)p;
    (void)q;
    return -1.0;
}
