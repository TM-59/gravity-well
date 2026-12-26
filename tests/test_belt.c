/* Orbital resonance and the Kirkwood gaps (handbook S39): src/belt.c, asteroids in the planar
 * circular restricted three-body problem, against the resonance radii of Kepler's third law.
 * Every comparison is written so that NaN fails, and each check counts the comparisons it made
 * so a loop that silently runs zero times fails too. */
#include <math.h>
#include <stdio.h>

#include "../src/belt.h"

#define JUPITER_MU 1e-3
#define EXCITED 0.1 /* an asteroid whose eccentricity passes this has left its ring of the belt */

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

static void test_resonance_radii_follow_keplers_third_law(void)
{
    /* Radii as a share of the planet's distance, and in au for Jupiter at 5.2044 au beside the
     * places of the gaps in the asteroid belt. */
    const struct {
        int p, q;
        double share, au;
    } gaps[] = {{3, 1, 0.480750, 2.50},
                {5, 2, 0.542884, 2.82},
                {7, 3, 0.568437, 2.96},
                {2, 1, 0.629961, 3.28},
                {3, 2, 0.763143, 3.97}};
    int compared = 0;
    for (int i = 0; i < 5; i++) {
        double share = belt_resonance(gaps[i].p, gaps[i].q);
        CHECK(fabs(share - gaps[i].share) <= 1e-6, "%d:%d at %.7f, not %.6f", gaps[i].p, gaps[i].q,
              share, gaps[i].share);
        CHECK(fabs(5.2044 * share - gaps[i].au) <= 0.01, "%d:%d at %.3f au, not %.2f", gaps[i].p,
              gaps[i].q, 5.2044 * share, gaps[i].au);
        compared++;
    }
    CHECK(compared >= 5, "only %d resonances compared", compared);
}

/* A row of 21 asteroids 0.004 apart, starting at `first`, followed for 100 planet periods. */
typedef struct {
    int excited;   /* how many passed EXCITED or were lost */
    double centre; /* the middle of those */
    double inner;  /* the innermost and outermost of them */
    double outer;
    double ends; /* the larger eccentricity of the two asteroids at the ends of the row */
} Row;

static Row row(double mu, double first)
{
    const BeltSpec spec = {mu, 100, 400};
    Row out = {0, NAN, NAN, NAN, NAN};
    double sum = 0.0;
    for (int i = 0; i <= 20; i++) {
        BeltFate fate = {NAN, NAN, NAN, 0};
        double a = first + 0.004 * i;
        if (belt_run(&spec, (BeltStart){a, 2.4 * i}, &fate) != 0) {
            out.excited = -1;
            return out;
        }
        if (fate.lost || fate.e_max > EXCITED) {
            if (out.excited == 0) {
                out.inner = a;
            }
            out.outer = a;
            sum += a;
            out.excited++;
        }
        if (i == 0 || i == 20) {
            out.ends = i == 0 ? fate.e_max : fmax(out.ends, fate.e_max);
        }
    }
    out.centre = out.excited > 0 ? sum / out.excited : NAN;
    return out;
}

static void test_gap_opens_at_two_to_one(void)
{
    double radius = belt_resonance(2, 1);
    Row r = row(JUPITER_MU, 0.59);
    CHECK(r.excited >= 2, "%d asteroids excited near 2:1", r.excited);
    CHECK(near(r.centre, radius, 0.02), "gap centred at %g, 2:1 is at %g", r.centre, radius);
    CHECK(r.inner > 0.95 * radius && r.outer < 1.05 * radius, "gap from %g to %g, 2:1 is at %g",
          r.inner, r.outer, radius);
    CHECK(r.ends < 0.05, "asteroids 6 %% away from 2:1 reach eccentricity %g", r.ends);
}

static void test_gap_opens_at_three_to_two(void)
{
    double radius = belt_resonance(3, 2);
    Row r = row(JUPITER_MU, 0.72);
    CHECK(r.excited >= 2, "%d asteroids excited near 3:2", r.excited);
    CHECK(near(r.centre, radius, 0.03), "gap centred at %g, 3:2 is at %g", r.centre, radius);
    CHECK(r.inner > 0.97 * radius && r.outer < 1.05 * radius, "gap from %g to %g, 3:2 is at %g",
          r.inner, r.outer, radius);
}

static void test_quiet_between_resonances(void)
{
    const BeltSpec spec = {JUPITER_MU, 100, 400};
    const double radii[] = {0.40, 0.55, 0.68};
    int compared = 0;
    for (int i = 0; i < 3; i++) {
        BeltFate fate = {NAN, NAN, NAN, 1};
        CHECK(belt_run(&spec, (BeltStart){radii[i], 1.0}, &fate) == 0, "valid run refused");
        CHECK(!fate.lost && fate.e_max < 0.03, "a = %g: eccentricity %g", radii[i], fate.e_max);
        CHECK(near(fate.a_min, radii[i], 0.01) && near(fate.a_max, radii[i], 0.01),
              "a = %g wandered from %g to %g", radii[i], fate.a_min, fate.a_max);
        compared++;
    }
    CHECK(compared >= 3, "only %d asteroids compared", compared);
}

static void test_heavier_planet_wider_gap(void)
{
    Row light = row(JUPITER_MU, 0.59), heavy = row(3.0 * JUPITER_MU, 0.59), none = row(0.0, 0.59);
    CHECK(heavy.excited > light.excited, "three Jupiter masses excite %d, one excites %d",
          heavy.excited, light.excited);
    CHECK(near(heavy.centre, belt_resonance(2, 1), 0.02), "heavy planet's gap centred at %g",
          heavy.centre);
    CHECK(none.excited == 0, "%d asteroids excited without a planet", none.excited);
    CHECK(none.ends < 1e-6, "eccentricity %g without a planet", none.ends);
}

static void test_outer_belt_is_cleared(void)
{
    const BeltSpec spec = {JUPITER_MU, 100, 400};
    const double radii[] = {0.86, 0.90};
    int compared = 0;
    for (int i = 0; i < 2; i++) {
        BeltFate fate = {NAN, NAN, NAN, 0};
        CHECK(belt_run(&spec, (BeltStart){radii[i], 1.0}, &fate) == 0, "valid run refused");
        CHECK(fate.lost == 1, "a = %g stays (eccentricity %g)", radii[i], fate.e_max);
        compared++;
    }
    CHECK(compared >= 2, "only %d asteroids compared", compared);
}

static void test_rejects_bad_input(void)
{
    const BeltSpec good = {JUPITER_MU, 10, 400};
    BeltSpec heavy = good, brief = good, coarse = good;
    BeltFate fate;
    heavy.mu = 0.5;
    brief.periods = 0;
    coarse.steps = 10;
    CHECK(belt_run(&heavy, (BeltStart){0.5, 0.0}, &fate) == -1, "mass ratio 0.5 accepted");
    CHECK(belt_run(&brief, (BeltStart){0.5, 0.0}, &fate) == -1, "zero periods accepted");
    CHECK(belt_run(&coarse, (BeltStart){0.5, 0.0}, &fate) == -1, "ten steps a period accepted");
    CHECK(belt_run(&good, (BeltStart){0.1, 0.0}, &fate) == -1, "radius 0.1 accepted");
    CHECK(belt_run(&good, (BeltStart){1.0, 0.0}, &fate) == -1, "the planet's own orbit accepted");
    CHECK(belt_run(&good, (BeltStart){0.5, 0.0}, &fate) == 0, "valid run refused");
    CHECK(isnan(belt_resonance(1, 2)), "resonance 1:2 inside the planet accepted");
    CHECK(isnan(belt_resonance(2, 0)), "resonance 2:0 accepted");
}

int main(void)
{
    test_resonance_radii_follow_keplers_third_law();
    test_gap_opens_at_two_to_one();
    test_gap_opens_at_three_to_two();
    test_quiet_between_resonances();
    test_heavier_planet_wider_gap();
    test_outer_belt_is_cleared();
    test_rejects_bad_input();
    if (failures) {
        printf("%d failure(s)\n", failures);
        return 1;
    }
    printf("belt: all tests passed\n");
    return 0;
}
