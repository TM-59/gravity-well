/* The Roche limit of a rubble moon (handbook S35): src/roche.c against d = r (3M/m)^(1/3).
 * Every comparison is written so that NaN fails, and each check counts the comparisons it made
 * so a loop that silently runs zero times fails too. */
#include <math.h>
#include <stdio.h>

#include "../src/roche.h"

#define TOL 0.02

static int failures;

#define CHECK(cond, ...)                                                                           \
    do {                                                                                           \
        if (!(cond)) {                                                                             \
            failures++;                                                                            \
            printf("FAIL %s:%d: ", __FILE__, __LINE__);                                            \
            printf(__VA_ARGS__);                                                                   \
            printf("\n");                                                                          \
        }                                                                                          \
    } while (0)

/* True when got is within the relative tolerance tol of want; false for NaN. */
static int near(double got, double want, double tol)
{
    return fabs(got - want) <= tol * fabs(want);
}

static double estimate(const RocheSpec *s)
{
    return s->moon_r * cbrt(3.0 * s->planet_m / s->moon_m);
}

static void test_breakup_matches_the_roche_estimate(void)
{
    const double ratios[] = {1e6, 1e7, 1e8};
    int compared = 0;
    for (int k = 0; k < 3; k++) {
        RocheSpec s = {1.0, 1.0 / ratios[k], 0.01, 24};
        double d = roche_breakup_distance(&s, NULL);
        CHECK(near(d, estimate(&s), TOL), "M/m = %g: break-up at %g, estimate %g", ratios[k], d,
              estimate(&s));
        compared++;
    }
    CHECK(compared >= 3, "compared %d ratios, need at least 3", compared);
}

static void test_breakup_scales_with_the_density_ratio(void)
{
    RocheSpec a = {1.0, 1e-6, 0.01, 24}, b = {1.0, 1e-6 / 8.0, 0.01, 24};
    double ratio = roche_breakup_distance(&b, NULL) / roche_breakup_distance(&a, NULL);
    CHECK(near(ratio, 2.0, TOL), "8 x M/m: distance ratio %g, theory 2", ratio);
}

static void test_near_side_lifts_first(void)
{
    RocheSpec s = {1.0, 1e-6, 0.01, 24};
    int first = -1;
    double d = roche_breakup_distance(&s, &first);
    CHECK(first == 0, "first boulder %d, theory 0 (facing the planet)", first);
    CHECK(roche_lift(&s, (RocheProbe){1.01 * d, 0}) < 0.0, "boulder 0 rests outside the limit");
    CHECK(roche_lift(&s, (RocheProbe){0.99 * d, 0}) > 0.0, "boulder 0 lifts inside the limit");
}

static void test_lowered_moon_sheds_at_the_limit(void)
{
    RocheSpec spec = {1.0, 1e-6, 0.01, 24};
    double limit = estimate(&spec);
    static RocheSim sim;
    CHECK(roche_sim_init(&sim, spec, (RocheDescent){1.2 * limit, 0.8 * limit, 0.001 * limit}) == 0,
          "roche_sim_init refused a valid spec");
    double first_d = NAN;
    int steps = 0;
    while (sim.d > 0.9 * limit && steps < 2000000) {
        roche_sim_step(&sim, 0.01);
        steps++;
        if (roche_sim_released(&sim) > 0 && isnan(first_d)) {
            first_d = sim.d;
        }
    }
    CHECK(near(first_d, limit, TOL), "first release at %g, estimate %g", first_d, limit);
    CHECK(roche_sim_released(&sim) >= 1, "released %d boulders below the limit",
          roche_sim_released(&sim));
}

static void test_rejects_bad_spec(void)
{
    RocheSpec none = {1.0, 1e-6, 0.01, 0};
    CHECK(isnan(roche_breakup_distance(&none, NULL)), "zero boulders were accepted");
    static RocheSim sim;
    CHECK(roche_sim_init(&sim, none, (RocheDescent){1.0, 0.5, 0.01}) == -1,
          "the simulation accepted 0 boulders");
}

int main(void)
{
    test_breakup_matches_the_roche_estimate();
    test_breakup_scales_with_the_density_ratio();
    test_near_side_lifts_first();
    test_lowered_moon_sheds_at_the_limit();
    test_rejects_bad_spec();
    if (failures) {
        printf("%d failure(s)\n", failures);
        return 1;
    }
    printf("roche: all tests passed\n");
    return 0;
}
