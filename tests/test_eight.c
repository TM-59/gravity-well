/* The figure-eight orbit of three equal masses (handbook S38): src/eight.c, the integrated
 * three-body motion from Simo's initial condition, against the properties of the choreography:
 * it returns after one period, the three bodies follow one curve a third of a period apart, and
 * energy, momentum and angular momentum hold. Every comparison is written so that NaN fails, and
 * each check counts the comparisons it made so a loop that silently runs zero times fails too. */
#include <math.h>
#include <stdio.h>

#include "../src/eight.h"

#define STEPS 4000 /* per period */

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

static void test_returns_after_one_period(void)
{
    EightState start, s;
    eight_start(&start);
    s = start;
    CHECK(eight_advance(&s, 0.5 * eight_period(), STEPS / 2) == 0, "half a period refused");
    CHECK(eight_gap(&s, 0, &start) > 1.0, "half a period away the state is only %g from the start",
          eight_gap(&s, 0, &start));
    CHECK(eight_advance(&s, 0.5 * eight_period(), STEPS / 2) == 0, "second half refused");
    CHECK(eight_gap(&s, 0, &start) <= 1e-6, "after one period the state is %g from the start",
          eight_gap(&s, 0, &start));
    CHECK(eight_advance(&s, 2.0 * eight_period(), 2 * STEPS) == 0, "two more periods refused");
    CHECK(eight_gap(&s, 0, &start) <= 1e-6, "after three periods the state is %g from the start",
          eight_gap(&s, 0, &start));
}

static void test_bodies_share_one_curve(void)
{
    EightState now;
    eight_start(&now);
    int compared = 0;
    for (int k = 0; k < 12; k++) {
        EightState later = now;
        CHECK(eight_advance(&later, eight_period() / 3.0, STEPS / 3) == 0, "a third refused");
        /* Body i now is where body i + 1 will be a third of a period later. */
        CHECK(eight_gap(&now, 1, &later) <= 1e-6,
              "time %d/12: a third of a period later the renumbered state is %g away", k,
              eight_gap(&now, 1, &later));
        CHECK(eight_gap(&now, 0, &later) > 0.5, "time %d/12: the bodies did not move on", k);
        CHECK(eight_advance(&now, eight_period() / 12.0, STEPS / 12) == 0, "a twelfth refused");
        compared++;
    }
    CHECK(compared >= 12, "only %d times compared", compared);
}

static void test_energy_and_momenta_hold(void)
{
    EightState s;
    eight_start(&s);
    double e0 = eight_energy(&s);
    CHECK(fabs(e0 + 1.287142) <= 1e-6, "initial energy %.7f, not -1.287142", e0);
    int compared = 0;
    for (int k = 0; k < 48; k++) {
        CHECK(eight_advance(&s, eight_period() / 48.0, STEPS / 48) == 0, "a step refused");
        double px = 0.0, py = 0.0, cx = 0.0, cy = 0.0;
        for (int i = 0; i < EIGHT_BODIES; i++) {
            px += s.v[i][0];
            py += s.v[i][1];
            cx += s.x[i][0];
            cy += s.x[i][1];
        }
        CHECK(fabs(eight_energy(&s) - e0) <= 1e-9, "time %d/48: energy off by %g", k + 1,
              eight_energy(&s) - e0);
        CHECK(fabs(eight_angular_momentum(&s)) <= 1e-12, "time %d/48: angular momentum %g", k + 1,
              eight_angular_momentum(&s));
        CHECK(hypot(px, py) <= 1e-12, "time %d/48: momentum %g", k + 1, hypot(px, py));
        CHECK(hypot(cx, cy) <= 1e-12, "time %d/48: centre of mass at %g", k + 1, hypot(cx, cy));
        compared++;
    }
    CHECK(compared >= 48, "only %d times compared", compared);
}

/* Distance from the 32000-step state after one period, with `steps` steps. NaN on failure. */
static double error_with(const EightState *reference, int steps)
{
    EightState s;
    eight_start(&s);
    if (eight_advance(&s, eight_period(), steps) != 0) {
        return NAN;
    }
    return eight_gap(&s, 0, reference);
}

static void test_scheme_is_fourth_order(void)
{
    EightState reference;
    eight_start(&reference);
    CHECK(eight_advance(&reference, eight_period(), 32000) == 0, "reference run refused");
    double coarse = error_with(&reference, 250), mid = error_with(&reference, 500);
    double fine = error_with(&reference, 1000);
    CHECK(coarse / mid > 12.0 && coarse / mid < 20.0, "250 to 500 steps: error falls %g times",
          coarse / mid);
    CHECK(mid / fine > 12.0 && mid / fine < 20.0, "500 to 1000 steps: error falls %g times",
          mid / fine);
}

static void test_small_nudge_keeps_the_eight(void)
{
    EightState exact, nudged;
    eight_start(&exact);
    nudged = exact;
    nudged.v[2][0] *= 1.0001;
    nudged.v[2][1] *= 1.0001;
    double first = NAN, last = NAN, farthest = 0.0;
    int compared = 0;
    for (int period = 1; period <= 20; period++) {
        for (int part = 0; part < 24; part++) {
            CHECK(eight_advance(&nudged, eight_period() / 24.0, STEPS / 24) == 0, "step refused");
            for (int i = 0; i < EIGHT_BODIES; i++) {
                farthest = fmax(farthest, hypot(nudged.x[i][0], nudged.x[i][1]));
            }
        }
        CHECK(eight_advance(&exact, eight_period(), STEPS) == 0, "exact orbit refused");
        last = eight_gap(&exact, 0, &nudged);
        if (period == 1) {
            first = last;
        }
        compared++;
    }
    CHECK(compared >= 20, "only %d periods followed", compared);
    CHECK(first > 1e-5, "the nudge left no trace after one period (%g)", first);
    CHECK(farthest <= 1.1, "a star went %g from the centre", farthest);
    CHECK(last < 30.0 * first, "after 20 periods the nudged orbit is %g away, %g times the first",
          last, last / first);
}

static void test_rejects_bad_input(void)
{
    EightState s;
    eight_start(&s);
    CHECK(eight_advance(&s, 1.0, 0) == -1, "zero steps accepted");
    CHECK(eight_advance(&s, NAN, 10) == -1, "a span that is not a number accepted");
    s.x[1][0] = s.x[0][0];
    s.x[1][1] = s.x[0][1];
    CHECK(eight_advance(&s, 0.0, 1) == -1, "two bodies at one point accepted");
}

int main(void)
{
    test_returns_after_one_period();
    test_bodies_share_one_curve();
    test_energy_and_momenta_hold();
    test_scheme_is_fourth_order();
    test_small_nudge_keeps_the_eight();
    test_rejects_bad_input();
    if (failures) {
        printf("%d failure(s)\n", failures);
        return 1;
    }
    printf("eight: all tests passed\n");
    return 0;
}
