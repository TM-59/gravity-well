/* The sphere of influence (handbook S42). Expectations and tolerances are fixed before the model is
 * written; every comparison is written so that NaN fails. */
#include <math.h>
#include <stdio.h>
#include <stdlib.h>

#include "../src/influence.h"

static int failures;
#define CHECK(condition)                                                                           \
    do {                                                                                           \
        if (!(condition)) {                                                                        \
            (void)printf("FAIL line %d: %s\n", __LINE__, #condition);                              \
            failures++;                                                                            \
        }                                                                                          \
    } while (0)

static const double pi = 3.14159265358979323846;

/* The first term for a light moon, with its dependence on the direction. */
static double formula(InfluencePlace place)
{
    double c = cos(place.direction);
    return pow(place.moon, 0.4) * pow(1.0 + 3.0 * c * c, -0.1);
}

static double worst_error(double moon)
{
    double worst = 0.0;
    for (int k = 0; k < 9; k++) {
        InfluencePlace place = {moon, pi * k / 8.0};
        double error = fabs(influence_switch(place) / formula(place) - 1.0);
        if (isnan(error)) {
            return NAN;
        }
        worst = fmax(worst, error);
    }
    return worst;
}

static void test_switch_follows_the_formula(void)
{
    const double moons[] = {1e-6, 1e-7, 1e-8};
    for (int i = 0; i < 3; i++) {
        double worst = worst_error(moons[i]);
        (void)printf("m/M = %.0e: switch within %.2g of the formula\n", moons[i], worst);
        CHECK(worst <= 0.01);
        CHECK(fabs(influence_radius(moons[i]) / pow(moons[i], 0.4) - 1.0) <= 1e-12);
    }
}

static void test_two_fifths(void)
{
    double small = influence_switch((InfluencePlace){1e-8, 0.5 * pi});
    double large = influence_switch((InfluencePlace){1e-6, 0.5 * pi});
    double power = log(large / small) / log(100.0);
    (void)printf("power of the mass ratio %.5f\n", power);
    CHECK(fabs(power - 0.4) <= 0.002);
}

static void test_limit(void)
{
    double last = INFINITY;
    int falling = 0;
    for (int k = 2; k <= 8; k++) {
        double worst = worst_error(pow(10.0, -k));
        falling += worst < last;
        last = worst;
    }
    CHECK(falling == 7);
}

static void test_leaving_the_moon(void)
{
    const double moon = 1.0 / 81.3;
    const double month = 2.0 * pi / sqrt(1.0 + moon);
    const double sphere = pow(moon, 0.4);
    for (int i = 0; i < 2; i++) {
        int right = 0;
        for (int k = 0; k < 8; k++) {
            InfluenceShip ship;
            InfluenceLaunch launch = {0.01, pi * k / 4.0, i == 0 ? 0.9 : 1.1};
            CHECK(influence_launch(&ship, moon, launch) == 0);
            CHECK(influence_ratio(&ship) < 1.0);
            double farthest = 0.0;
            int planet = 0;
            /* A ship that falls back is stopped at its lowest point by the end of its first arc. */
            double before = launch.from;
            for (int step = 0; step < 400000; step++) {
                influence_step(&ship, month / 400000.0);
                double r = influence_distance(&ship);
                if (!(r >= 0.5 * launch.from)) {
                    break;
                }
                farthest = fmax(farthest, r);
                planet += influence_ratio(&ship) > 1.0;
                before = r;
            }
            CHECK(isfinite(before));
            if (i == 0) {
                right += farthest > launch.from && farthest < sphere && planet == 0;
            } else {
                right += farthest > sphere && planet > 0;
            }
        }
        (void)printf("%s the escape speed: %d of 8 as expected\n", i == 0 ? "0.9 of" : "1.1 times",
                     right);
        CHECK(right == 8);
    }
}

static void test_free_flight(void)
{
    InfluenceShip ship;
    CHECK(influence_launch(&ship, 0.0, (InfluenceLaunch){0.1, 1.0, 0.0}) == 0);
    double before = 0.5 * (ship.vx * ship.vx + ship.vy * ship.vy) - 1.0 / hypot(ship.x, ship.y);
    for (int step = 0; step < 20000; step++) {
        influence_step(&ship, 2.0 * pi / 20000.0);
    }
    double after = 0.5 * (ship.vx * ship.vx + ship.vy * ship.vy) - 1.0 / hypot(ship.x, ship.y);
    CHECK(fabs(after - before) <= 1e-10);
}

static void test_invalid_moons(void)
{
    InfluenceShip ship;
    /* A refusal counts only when a good launch is accepted. */
    int accepted = influence_launch(&ship, 0.01, (InfluenceLaunch){0.01, 0.0, 1.0}) == 0 &&
                   isfinite(influence_switch((InfluencePlace){0.01, 0.0}));
    CHECK(accepted && influence_launch(&ship, -0.01, (InfluenceLaunch){0.01, 0.0, 1.0}) == -1);
    CHECK(accepted && influence_launch(&ship, 0.2, (InfluenceLaunch){0.01, 0.0, 1.0}) == -1);
    CHECK(accepted && influence_launch(&ship, 0.01, (InfluenceLaunch){0.0, 0.0, 1.0}) == -1);
    CHECK(accepted && influence_launch(&ship, 0.01, (InfluenceLaunch){0.01, 0.0, NAN}) == -1);
    CHECK(accepted && isnan(influence_switch((InfluencePlace){0.0, 0.0})));
    CHECK(accepted && isnan(influence_switch((InfluencePlace){0.2, 0.0})));
    CHECK(accepted && isnan(influence_radius(-1.0)));
}

int main(void)
{
    test_switch_follows_the_formula();
    test_two_fifths();
    test_limit();
    test_leaving_the_moon();
    test_free_flight();
    test_invalid_moons();
    (void)printf("influence: %d failure(s)\n", failures);
    return failures ? EXIT_FAILURE : EXIT_SUCCESS;
}
