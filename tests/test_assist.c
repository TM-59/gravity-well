/* Gravity assist (handbook S36): src/assist.c, an integrated flyby, against
 * delta = 2 atan(mu / (b v_inf^2)), |dv| = 2 v_inf sin(delta/2), the periapsis of the hyperbola
 * and the star-frame speed change 2 U . dv. Every comparison is written so that NaN fails, and
 * each check counts the comparisons it made so a loop that silently runs zero times fails too. */
#include <math.h>
#include <stdio.h>

#include "../src/assist.h"

#define TOL 0.01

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

static void test_turn_and_dv_follow_the_hyperbola(void)
{
    const double bs[] = {2.0, 5.0, 20.0}, vs[] = {0.5, 1.0, 2.0};
    int compared = 0;
    for (int i = 0; i < 3; i++) {
        for (int j = 0; j < 3; j++) {
            double b = bs[i], v = vs[j], q = b * v * v;
            double turn = 2.0 * atan(1.0 / q), dv = 2.0 * v * sin(0.5 * turn);
            double rp = (sqrt(1.0 + q * q) - 1.0) / (v * v);
            AssistResult r = assist_flyby((AssistSpec){1.0, b, v, 0.0, 0.0});
            CHECK(r.ok, "b %g v %g: refused", b, v);
            CHECK(near(r.turn, turn, TOL), "b %g v %g: turn %g, theory %g", b, v, r.turn, turn);
            CHECK(near(r.dv, dv, TOL), "b %g v %g: dv %g, theory %g", b, v, r.dv, dv);
            CHECK(near(r.periapsis, rp, TOL), "b %g v %g: periapsis %g, theory %g", b, v,
                  r.periapsis, rp);
            compared += 3;
        }
    }
    CHECK(compared >= 27, "made %d comparisons, need at least 27", compared);
}

static void test_star_frame_speed_change(void)
{
    /* the planet moves along +y at U = 1; the ship comes in along +x */
    int compared = 0;
    for (int side = -1; side <= 1; side += 2) {
        double b = side * 3.0, v = 1.0, q = fabs(b) * v * v;
        double turn = 2.0 * atan(1.0 / q);
        /* the velocity turns towards the planet: for b > 0 (passing above) it turns to -y */
        double dvy = -side * v * sin(turn), dvx = v * (cos(turn) - 1.0);
        double want = 2.0 * (0.0 * dvx + 1.0 * dvy);
        AssistResult r = assist_flyby((AssistSpec){1.0, b, v, 0.0, 1.0});
        double got = r.speed_out * r.speed_out - r.speed_in * r.speed_in;
        CHECK(near(got, want, TOL), "side %d: v_out^2 - v_in^2 = %g, 2 U.dv = %g", side, got, want);
        compared++;
    }
    CHECK(compared >= 2, "made %d comparisons, need at least 2", compared);
}

static void test_rejects_bad_flyby(void)
{
    CHECK(!assist_flyby((AssistSpec){1.0, 0.0, 1.0, 0.0, 0.0}).ok,
          "zero impact parameter accepted");
    CHECK(!assist_flyby((AssistSpec){1.0, 2.0, 0.0, 0.0, 0.0}).ok, "zero speed accepted");
    CHECK(!assist_flyby((AssistSpec){0.0, 2.0, 1.0, 0.0, 0.0}).ok, "zero mu accepted");
}

int main(void)
{
    test_turn_and_dv_follow_the_hyperbola();
    test_star_frame_speed_change();
    test_rejects_bad_flyby();
    if (failures) {
        printf("%d failure(s)\n", failures);
        return 1;
    }
    printf("assist: all tests passed\n");
    return 0;
}
