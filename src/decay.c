/* Orbital decay from atmospheric drag (handbook S37): the two-body orbit with an exponential
 * atmosphere integrated by RK4, measured at the ascending node once per orbit. */
#include "decay.h"

#include <math.h>

#define PI 3.14159265358979323846

typedef struct {
    double x, y, vx, vy;
} Body;

double decay_density(Atmosphere atm, double r) { return atm.rho0 * exp(-(r - 1.0) / atm.scale); }

static Body force(Atmosphere atm, Body b)
{
    double r = hypot(b.x, b.y), r3 = r * r * r, v = hypot(b.vx, b.vy);
    double k = 0.5 * decay_density(atm, r) * atm.ballistic * v;
    return (Body){b.vx, b.vy, -b.x / r3 - k * b.vx, -b.y / r3 - k * b.vy};
}

static Body shift(Body a, Body k, double h)
{
    return (Body){a.x + h * k.x, a.y + h * k.y, a.vx + h * k.vx, a.vy + h * k.vy};
}

int decay_run(Atmosphere atm, double r0, DecayOut out)
{
    if (!(atm.rho0 >= 0.0) || !(atm.scale > 0.0) || !(atm.ballistic >= 0.0) || !(r0 > 1.0) ||
        out.count < 1) {
        return -1;
    }
    Body b = {r0, 0.0, 0.0, 1.0 / sqrt(r0)};
    int passes = 0;
    while (passes < out.count) {
        double r = hypot(b.x, b.y);
        if (r <= 1.0) {
            break;
        }
        double h = 2.0 * PI * r * sqrt(r) / 2000.0;
        Body k1 = force(atm, b);
        Body k2 = force(atm, shift(b, k1, 0.5 * h));
        Body k3 = force(atm, shift(b, k2, 0.5 * h));
        Body k4 = force(atm, shift(b, k3, h));
        Body n = {b.x + h / 6.0 * (k1.x + 2.0 * k2.x + 2.0 * k3.x + k4.x),
                  b.y + h / 6.0 * (k1.y + 2.0 * k2.y + 2.0 * k3.y + k4.y),
                  b.vx + h / 6.0 * (k1.vx + 2.0 * k2.vx + 2.0 * k3.vx + k4.vx),
                  b.vy + h / 6.0 * (k1.vy + 2.0 * k2.vy + 2.0 * k3.vy + k4.vy)};
        if (b.y < 0.0 && n.y >= 0.0 && n.x > 0.0) {
            double s = -b.y / (n.y - b.y); /* the node between the two steps, linearly */
            out.radii[passes++] = hypot(b.x + s * (n.x - b.x), 0.0);
        }
        b = n;
    }
    return passes;
}
