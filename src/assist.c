/* Gravity assist in patched conics (handbook S36): the hyperbolic flyby integrated in the
 * planet's frame with RK4, and the turn, the velocity change and the star-frame speeds measured
 * from it. */
#include "assist.h"

#include <math.h>

typedef struct {
    double x, y, vx, vy;
} Body;

static Body pull(Body b, double mu)
{
    double r = hypot(b.x, b.y), r3 = r * r * r;
    return (Body){b.vx, b.vy, -mu * b.x / r3, -mu * b.y / r3};
}

static Body shift(Body a, Body k, double h)
{
    return (Body){a.x + h * k.x, a.y + h * k.y, a.vx + h * k.vx, a.vy + h * k.vy};
}

/* One RK4 step: the planet's gravitational parameter and the step length. */
typedef struct {
    double mu, h;
} Step;

static Body rk4(Body b, Step step)
{
    double mu = step.mu, h = step.h;
    Body k1 = pull(b, mu);
    Body k2 = pull(shift(b, k1, 0.5 * h), mu);
    Body k3 = pull(shift(b, k2, 0.5 * h), mu);
    Body k4 = pull(shift(b, k3, h), mu);
    return (Body){b.x + h / 6.0 * (k1.x + 2.0 * k2.x + 2.0 * k3.x + k4.x),
                  b.y + h / 6.0 * (k1.y + 2.0 * k2.y + 2.0 * k3.y + k4.y),
                  b.vx + h / 6.0 * (k1.vx + 2.0 * k2.vx + 2.0 * k3.vx + k4.vx),
                  b.vy + h / 6.0 * (k1.vy + 2.0 * k2.vy + 2.0 * k3.vy + k4.vy)};
}

AssistResult assist_flyby(AssistSpec spec)
{
    AssistResult out = {0.0, 0.0, 0.0, 0.0, 0.0, 0};
    if (!(spec.mu > 0.0) || !(spec.vinf > 0.0) || !(fabs(spec.b) > 0.0)) {
        return out;
    }
    double scale = fmax(fabs(spec.b), spec.mu / (spec.vinf * spec.vinf));
    double far = 1e4 * scale, start_x = -sqrt(far * far - spec.b * spec.b);
    /* speed at the starting distance from energy conservation, pointing along +x */
    double v0 = sqrt(spec.vinf * spec.vinf + 2.0 * spec.mu / far);
    Body b = {start_x, spec.b, v0, 0.0};
    double closest = far;
    int left = 0;
    for (long step = 0; step < 100000000L; step++) {
        double r = hypot(b.x, b.y), v = hypot(b.vx, b.vy);
        closest = fmin(closest, r);
        if (r < 0.5 * far) {
            left = 1;
        }
        if (left && r >= far && b.x * b.vx + b.y * b.vy > 0.0) {
            break;
        }
        b = rk4(b, (Step){spec.mu, 0.002 * r / v});
    }
    double dvx = b.vx - v0, dvy = b.vy;
    double turn = atan2(fabs(b.vy * v0), b.vx * v0);
    double inx = spec.ux + v0, iny = spec.uy, outx = spec.ux + b.vx, outy = spec.uy + b.vy;
    return (AssistResult){turn, hypot(dvx, dvy), closest, hypot(inx, iny), hypot(outx, outy), 1};
}
