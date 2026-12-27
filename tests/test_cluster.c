/* The virial theorem (handbook S41) in a star cluster. Expectations and tolerances are fixed before
 * the model is written; every comparison is written so that NaN fails. */
#include <math.h>
#include <stdio.h>
#include <stdlib.h>

#include "../src/cluster.h"

static int failures;
#define CHECK(condition)                                                                           \
    do {                                                                                           \
        if (!(condition)) {                                                                        \
            (void)printf("FAIL line %d: %s\n", __LINE__, #condition);                              \
            failures++;                                                                            \
        }                                                                                          \
    } while (0)

static const double dt = 0.005;

static void test_start(void)
{
    static Cluster c;
    CHECK(cluster_start(&c, (ClusterStart){128, 0.3, 1}) == 0);
    ClusterSums sums = cluster_sums(&c);
    CHECK(fabs(2.0 * sums.kinetic / -sums.virial - 0.3) <= 1e-12);
    CHECK(fabs(sums.potential / -0.6 - 1.0) <= 0.1);
    int calm = 0;
    for (int k = 0; k < 3; k++) {
        double place = 0.0, momentum = 0.0;
        for (int i = 0; i < c.n; i++) {
            place += c.x[i][k] / c.n;
            momentum += c.v[i][k] / c.n;
        }
        calm += c.n == 128 && fabs(place) <= 1e-14 && fabs(momentum) <= 1e-14;
    }
    CHECK(calm == 3);
}

static void test_identity(void)
{
    static Cluster c;
    CHECK(cluster_start(&c, (ClusterStart){128, 0.2, 2}) == 0);
    ClusterSums before = cluster_sums(&c);
    double begun = before.inertia_rate, integral = 0.0;
    const double fine = dt / 4.0;
    for (int step = 0; step < 4000; step++) {
        cluster_step(&c, fine);
        ClusterSums now = cluster_sums(&c);
        integral +=
            0.5 * fine * (2.0 * before.kinetic + before.virial + 2.0 * now.kinetic + now.virial);
        before = now;
    }
    double change = 0.5 * (before.inertia_rate - begun);
    (void)printf("change of I'/2 over 5 units %.6f, integral of 2 K + W %.6f\n", change, integral);
    CHECK(fabs(change - integral) <= 1e-4);
}

static void test_settles(void)
{
    static Cluster c, kept;
    const double starts[] = {0.2, 0.5, 1.5};
    for (int i = 0; i < 3; i++) {
        double mean = 0.0, all = 0.0, gone = 0.0;
        for (unsigned seed = 1; seed <= 4; seed++) {
            CHECK(cluster_start(&c, (ClusterStart){128, starts[i], seed}) == 0);
            for (int step = 1; step <= 6000; step++) {
                cluster_step(&c, dt);
                if (step > 2000 && step % 40 == 0) {
                    ClusterSums sums = cluster_sums(&c);
                    all += 2.0 * sums.kinetic / -sums.virial / 400.0;
                    gone += cluster_bound(&c, &kept) / 400.0;
                    sums = cluster_sums(&kept);
                    mean += 2.0 * sums.kinetic / -sums.virial / 400.0;
                }
            }
        }
        (void)printf(
            "start at 2K/|W| = %.1f: mean over t = 10 to 30 %.4f, with the %.1f stars that left "
            "%.4f\n",
            starts[i], mean, gone, all);
        CHECK(fabs(mean - 1.0) <= 0.05);
    }
}

static void test_conservation(void)
{
    static Cluster c;
    CHECK(cluster_start(&c, (ClusterStart){128, 0.2, 3}) == 0);
    ClusterSums sums = cluster_sums(&c);
    double energy = sums.kinetic + sums.potential, worst = 0.0;
    for (int step = 1; step <= 6000; step++) {
        cluster_step(&c, dt);
        if (step % 100 == 0) {
            sums = cluster_sums(&c);
            double drift = fabs((sums.kinetic + sums.potential) / energy - 1.0);
            worst = drift <= worst ? worst : drift;
        }
    }
    double momentum = 0.0;
    for (int i = 0; i < c.n; i++) {
        momentum += c.v[i][0] / c.n;
    }
    (void)printf("energy held within %.2g, momentum %.2g\n", worst, momentum);
    CHECK(worst <= 1e-3);
    CHECK(c.n == 128 && fabs(momentum) <= 1e-13);
}

static void test_invalid_clusters(void)
{
    static Cluster c;
    /* A refusal counts only when a good cluster is accepted. */
    int accepted = cluster_start(&c, (ClusterStart){2, 0.0, 1}) == 0;
    CHECK(accepted && cluster_start(&c, (ClusterStart){1, 0.5, 1}) == -1);
    CHECK(accepted && cluster_start(&c, (ClusterStart){CLUSTER_STARS + 1, 0.5, 1}) == -1);
    CHECK(accepted && cluster_start(&c, (ClusterStart){10, -0.1, 1}) == -1);
    CHECK(accepted && cluster_start(&c, (ClusterStart){10, NAN, 1}) == -1);
}

int main(void)
{
    test_start();
    test_identity();
    test_settles();
    test_conservation();
    test_invalid_clusters();
    (void)printf("cluster: %d failure(s)\n", failures);
    return failures ? EXIT_FAILURE : EXIT_SUCCESS;
}
