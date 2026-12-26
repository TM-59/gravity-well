#ifndef ASSIST_H
#define ASSIST_H

/* A gravity assist in patched conics (handbook page 7): a ship flies past a planet of
 * gravitational parameter mu. In the planet's frame it comes in along +x with speed v_inf far
 * away and impact parameter b (offset along +y); the planet moves with velocity (ux, uy) in the
 * star's frame. */
typedef struct {
    double mu, b, vinf;
    double ux, uy;
} AssistSpec;

/* What the integrated flyby shows: the turn of the velocity [rad], the size of the velocity
 * change, the closest distance, and the ship's speed in the star's frame before and after.
 * ok is 0 for a bad spec. */
typedef struct {
    double turn, dv, periapsis;
    double speed_in, speed_out;
    int ok;
} AssistResult;

/* Integrates the flyby with RK4 from a distance 1e4 max(b, mu / v_inf^2) upstream until the ship
 * is back at that distance. */
AssistResult assist_flyby(AssistSpec spec);

#endif
