/* Orbital decay (handbook S37): src/decay.c, the integrated orbit with drag, against the
 * small-drag loss per orbit 2 pi B rho(a) a^2. Every comparison is written so that NaN fails,
 * and each check counts the comparisons it made so a loop that silently runs zero times fails
 * too. */
#include <math.h>
#include <stdio.h>

#include "../src/decay.h"

#define PI 3.14159265358979323846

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

static const Atmosphere AIR = {1e-3, 0.02, 1.0};

static void test_loss_per_orbit_follows_the_estimate(void)
{
    const double starts[] = {1.05, 1.08, 1.1};
    int compared = 0;
    for (int i = 0; i < 3; i++) {
        double radii[11];
        int passes = decay_run(AIR, starts[i], (DecayOut){11, radii});
        CHECK(passes == 11, "r0 %g: %d node passes, need 11", starts[i], passes);
        for (int k = 0; k + 1 < passes; k++) {
            double mean = 0.5 * (radii[k] + radii[k + 1]);
            double want = -2.0 * PI * AIR.ballistic * decay_density(AIR, mean) * mean * mean;
            double got = radii[k + 1] - radii[k];
            CHECK(near(got, want, 0.02), "r0 %g, orbit %d: lost %g, estimate %g", starts[i], k, got,
                  want);
            compared++;
        }
    }
    CHECK(compared >= 30, "compared %d orbits, need at least 30", compared);
}

static void test_no_air_no_decay(void)
{
    double radii[5];
    int passes = decay_run((Atmosphere){0.0, 0.02, 1.0}, 1.05, (DecayOut){5, radii});
    CHECK(passes == 5, "%d node passes without air, need 5", passes);
    for (int k = 0; k < passes; k++) {
        CHECK(fabs(radii[k] - 1.05) <= 1e-9, "pass %d at radius %.12g, start 1.05", k, radii[k]);
    }
}

static void test_rejects_bad_atmosphere(void)
{
    double radii[2];
    CHECK(decay_run((Atmosphere){1e-3, 0.0, 1.0}, 1.05, (DecayOut){2, radii}) == -1,
          "zero scale height accepted");
    CHECK(decay_run((Atmosphere){-1.0, 0.02, 1.0}, 1.05, (DecayOut){2, radii}) == -1,
          "negative density accepted");
    CHECK(decay_run(AIR, 1.0, (DecayOut){2, radii}) == -1, "a start on the surface accepted");
}

int main(void)
{
    test_loss_per_orbit_follows_the_estimate();
    test_no_air_no_decay();
    test_rejects_bad_atmosphere();
    if (failures) {
        printf("%d failure(s)\n", failures);
        return 1;
    }
    printf("decay: all tests passed\n");
    return 0;
}
