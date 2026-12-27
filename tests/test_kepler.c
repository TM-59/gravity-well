/* Kepler's equation (handbook S40) against an integrated orbit. Expectations and tolerances are
 * fixed before the model is written; every comparison is written so that NaN fails. */
#include <math.h>
#include <stdio.h>
#include <stdlib.h>

#include "../src/kepler.h"

static int failures;
#define CHECK(condition)                                                                           \
    do {                                                                                           \
        if (!(condition)) {                                                                        \
            (void)printf("FAIL line %d: %s\n", __LINE__, #condition);                              \
            failures++;                                                                            \
        }                                                                                          \
    } while (0)

static const double turn = 6.283185307179586476925;

static void test_equation_holds(void)
{
    const double eccentricities[] = {0.0, 0.1, 0.3, 0.5, 0.7, 0.8, 0.9, 0.95, 0.98, 0.99};
    int good = 0;
    for (int i = 0; i < 10; i++) {
        KeplerOrbit orbit = {1.0, eccentricities[i]};
        for (int k = 0; k < 720; k++) {
            double mean = 10.0 * turn * (k - 360) / 720.0 + 1e-3;
            double anomaly = kepler_anomaly(&orbit, mean);
            good += fabs(anomaly - orbit.e * sin(anomaly) - mean) <= 1e-12 * turn * 10.0 &&
                    fabs(anomaly - mean) <= orbit.e + 1e-12;
        }
    }
    CHECK(good == 7200);
}

static void test_prediction_meets_the_orbit(void)
{
    const double eccentricities[] = {0.0, 0.1, 0.3, 0.5, 0.7, 0.8, 0.9};
    for (int i = 0; i < 14; i++) {
        KeplerOrbit orbit = {i % 2 == 0 ? 1.0 : 2.5, eccentricities[i / 2]};
        double near = orbit.a * (1.0 - orbit.e);
        /* The start is written out: at the nearest point, with the speed of vis-viva. */
        KeplerState ship = {near, 0.0, 0.0, sqrt(2.0 / near - 1.0 / orbit.a)};
        double part = turn * pow(orbit.a, 1.5) / 24.0, worst = 0.0;
        int compared = 0;
        for (int k = 1; k <= 24; k++) {
            for (int step = 0; step < 4000; step++) {
                kepler_step(&ship, part / 4000.0);
            }
            KeplerState want = kepler_predict(&orbit, part * k);
            double gap = hypot(ship.x - want.x, ship.y - want.y) / orbit.a;
            worst = gap <= worst ? worst : gap;
            compared += isfinite(gap) != 0;
        }
        (void)printf("a = %.1f, e = %.1f: largest gap %.2g a\n", orbit.a, orbit.e, worst);
        CHECK(worst <= 1e-6);
        CHECK(compared == 24);
    }
}

static void test_equal_areas_and_energy(void)
{
    int good = 0;
    for (int i = 0; i < 10; i++) {
        KeplerOrbit orbit = {0.5 + 0.4 * i, 0.095 * i};
        for (int k = 0; k < 50; k++) {
            KeplerState s = kepler_predict(&orbit, 0.02 * k * kepler_period(&orbit));
            double energy = 0.5 * (s.vx * s.vx + s.vy * s.vy) - 1.0 / hypot(s.x, s.y);
            double area = s.x * s.vy - s.y * s.vx;
            good += fabs(energy * 2.0 * orbit.a + 1.0) <= 1e-11 &&
                    fabs(area - sqrt(orbit.a * (1.0 - orbit.e * orbit.e))) <= 1e-11;
        }
    }
    CHECK(good == 500);
}

static void test_far_ahead(void)
{
    KeplerOrbit orbit = {2.0, 0.6};
    double period = turn * 2.0 * sqrt(2.0);
    CHECK(fabs(kepler_period(&orbit) - period) <= 1e-12 * period);
    KeplerState now = kepler_predict(&orbit, 3.0),
                later = kepler_predict(&orbit, 3.0 + 1000.0 * period);
    CHECK(hypot(now.x - later.x, now.y - later.y) <= 1e-9 * orbit.a);
}

static void test_invalid_orbits(void)
{
    KeplerOrbit good = {1.0, 0.5}, open = {1.0, 1.0}, negative = {1.0, -0.1}, none = {0.0, 0.1};
    /* A refusal counts only when a good orbit is accepted. */
    int accepted = isfinite(kepler_anomaly(&good, 1.0)) != 0;
    CHECK(accepted && isnan(kepler_anomaly(&open, 1.0)));
    CHECK(accepted && isnan(kepler_anomaly(&negative, 1.0)));
    CHECK(accepted && isnan(kepler_anomaly(&good, INFINITY)));
    CHECK(accepted && isnan(kepler_predict(&none, 1.0).x));
    CHECK(accepted && isnan(kepler_predict(&open, 1.0).vy));
}

int main(void)
{
    test_equation_holds();
    test_prediction_meets_the_orbit();
    test_equal_areas_and_energy();
    test_far_ahead();
    test_invalid_orbits();
    (void)printf("kepler: %d failure(s)\n", failures);
    return failures ? EXIT_FAILURE : EXIT_SUCCESS;
}
