/* Regenerates every plotted figure of docs/theory and the table of measured values
 * (docs/theory/figures/values.md). Run with `make theory-figs`. Each figure is produced by the
 * same integrator (src/orbit.c), flight controller (src/flight.c) and story layer (src/voyage.c)
 * the program uses; nothing here changes them. */
#include "../src/assist.h"
#include "../src/belt.h"
#include "../src/cluster.h"
#include "../src/decay.h"
#include "../src/eight.h"
#include "../src/flight.h"
#include "../src/influence.h"
#include "../src/kepler.h"
#include "../src/orbit.h"
#include "../src/roche.h"
#include "../src/svg.h"
#include "../src/voyage.h"
#include "voyage_policy.h"

#include <math.h>
#include <stdio.h>
#include <stdlib.h>

#define PI 3.14159265358979323846
#define MAXN 8192

static char dir[512];
static FILE *values;
static float xs[MAXN], ya[MAXN], yb[MAXN], yc[MAXN];

static const char *path(const char *name)
{
    static char buf[640];
    (void)snprintf(buf, sizeof buf, "%s/%s", dir, name);
    return buf;
}

static void plot(const char *name, const char *title, const char *xl, const char *yl, int count,
                 const Series *s, int ns)
{
    if (svg_plot(path(name), &(Chart){title, xl, yl}, xs, count, s, ns) != 0) {
        (void)fprintf(stderr, "cannot write %s\n", name);
        exit(1);
    }
}

/* One row of the measured-values table: id | what | measured | theory | error (relative; absolute
 * when theory is 0). */
static void value(const char *id, const char *what, double measured, double theory)
{
    double err = theory != 0.0 ? fabs(measured / theory - 1.0) : fabs(measured - theory);
    (void)fprintf(values, "| `%s` | %s | %.6g | %.6g | %.2e |\n", id, what, measured, theory, err);
}

static uint64_t play_key_like(void) { return sub_seed(20261111ULL, 0, 9); }

static double largest(const float *a, int n)
{
    double m = 0.0;
    for (int i = 0; i < n; i++) {
        m = fmax(m, a[i]);
    }
    return m;
}

static World star_only(void)
{
    World w = world_default();
    w.moon_gm = 0.0;
    return w;
}

/* A ship at (r, 0) moving tangentially with the given speed. */
static Ship tangential(double r, double speed) { return (Ship){r, 0.0, 0.0, speed}; }

/* S01: the size of the acceleration from the star against 1 / r^2. */
static void fig_gravity(void)
{
    World w = star_only();
    int n = 186;
    for (int i = 0; i < n; i++) {
        double r = 0.3 + 0.02 * i, ax, ay;
        {
            const Vec2 pull = gravity(&w, 0.0, (Vec2){r, 0.0});
            ax = pull.x;
            ay = pull.y;
        }
        xs[i] = (float)r;
        ya[i] = (float)hypot(ax, ay);
        yb[i] = (float)(1.0 / (r * r));
    }
    double ax, ay;
    {
        const Vec2 pull = gravity(&w, 0.0, (Vec2){0.6, 0.8});
        ax = pull.x;
        ay = pull.y;
    }
    value("accel-r1", "size of the star's pull at (0.6, 0.8), r = 1 (theory GM / r^2)",
          hypot(ax, ay), 1.0);
    value("accel-direction",
          "its direction: ax / ay at (0.6, 0.8) (theory x / y, towards the star)", ax / ay, 0.75);
    {
        const Vec2 pull = gravity(&w, 0.0, (Vec2){0.1, 0.0});
        ax = pull.x;
        ay = pull.y;
    }
    value("accel-softening-r0.1",
          "pull at r = 0.1, where the softening 1e-6 matters most before the crash radius (theory "
          "GM / r^2)",
          hypot(ax, ay), 100.0);
    Series s[] = {{"|a| from gravity()", ya, "#1f77b4"}, {"GM / r^2", yb, "#d62728"}};
    plot("gravity.svg", "Pull of the star against distance", "r [L]", "acceleration [L/T^2]", n, s,
         2);
}

/* Time for one full turn of a circular orbit at radius r, measured by integration (dt 0.004). */
static double measured_period(const World *w, double r)
{
    const double dt = 0.004;
    Ship s = tangential(r, circular_speed(w, r));
    double t = 0.0, prev_y = s.y;
    for (int k = 0; k < 4000000; k++) {
        orbit_step(w, &s, t, (Burn){0.0, 0.0}, dt);
        t += dt;
        if (prev_y < 0.0 && s.y >= 0.0 && s.x > 0.0) {
            return t - dt * s.y / (s.y - prev_y);
        }
        prev_y = s.y;
    }
    return -1.0;
}

/* S02: circular period against radius (Kepler's third law). */
static void fig_period(void)
{
    World w = star_only();
    int n = 25;
    double sx = 0.0, sy = 0.0, sxx = 0.0, sxy = 0.0;
    for (int i = 0; i < n; i++) {
        double r = 0.6 + 0.1 * i, T = measured_period(&w, r);
        xs[i] = (float)r;
        ya[i] = (float)T;
        yb[i] = (float)circular_period(&w, r);
        sx += log(r);
        sy += log(T);
        sxx += log(r) * log(r);
        sxy += log(r) * log(T);
    }
    value("period-r1", "time of one turn at r = 1, integrated with dt = 0.004 (theory 2 pi)",
          measured_period(&w, 1.0), 2.0 * PI);
    value("period-r3", "time of one turn at r = 3, the moon's ring (theory 2 pi 3^1.5)",
          measured_period(&w, 3.0), 2.0 * PI * pow(3.0, 1.5));
    value("kepler3-exponent", "slope of log T against log r over 25 radii (theory 3/2)",
          (n * sxy - sx * sy) / (n * sxx - sx * sx), 1.5);
    value("circular-speed-r2", "circular_speed at r = 2 (theory sqrt(GM / r))",
          circular_speed(&w, 2.0), sqrt(0.5));
    Series s[] = {{"integrated", ya, "#1f77b4"}, {"2 pi r^1.5", yb, "#d62728"}};
    plot("period.svg", "Period of a circular orbit", "r [L]", "period [T]", n, s, 2);
}

/* S03, S04, S05: one ellipse (r = 1, tangential speed 1.2) followed for three turns. */
static void fig_ellipse(void)
{
    World w = star_only();
    Ship s = tangential(1.0, 1.2);
    double a = 1.0 / (2.0 - 1.44), T = 2.0 * PI * pow(a, 1.5), dt = 0.004;
    double e0 = ship_energy(&w, &s), h0 = ship_ang_momentum(&s);
    Voyage v;
    voyage_init(&v, 0u);
    v.ship = s;
    double apo = voyage_value(&v, VV_APO), peri = voyage_value(&v, VV_PERI),
           ecc = voyage_value(&v, VV_ECC);
    double sma = voyage_value(&v, VV_SEMI_MAJOR), peri_angle = voyage_value(&v, VV_PERI_ANGLE);
    int steps = (int)(3.0 * T / dt), stride = steps / 1500 + 1, n = 0;
    double t = 0.0, rmax = 0.0, rmin = 1e9, vis_err = 0.0, areal_err = 0.0, h_err = 0.0,
           e_err = 0.0, area = 0.0;
    for (int k = 0; k < steps; k++) {
        double r = hypot(s.x, s.y), sp = hypot(s.vx, s.vy),
               vv = sqrt(w.star_gm * (2.0 / r - 1.0 / a));
        Ship before = s;
        if (k % stride == 0 && n < MAXN) {
            xs[n] = (float)t;
            ya[n] = (float)sp;
            yb[n] = (float)vv;
            yc[n] = (float)r;
            n++;
        }
        rmax = fmax(rmax, r);
        rmin = fmin(rmin, r);
        vis_err = fmax(vis_err, fabs(sp / vv - 1.0));
        h_err = fmax(h_err, fabs(ship_ang_momentum(&s) / h0 - 1.0));
        e_err = fmax(e_err, fabs(ship_energy(&w, &s) / e0 - 1.0));
        orbit_step(&w, &s, t, (Burn){0.0, 0.0}, dt);
        t += dt;
        /* Area of the thin triangle swept in this step, over dt. */
        double rate = 0.5 * fabs(before.x * s.y - before.y * s.x) / dt;
        areal_err = fmax(areal_err, fabs(rate / (0.5 * h0) - 1.0));
        area += rate * dt;
    }
    value("visviva-max-error",
          "largest relative gap between the integrated speed and sqrt(GM (2/r - 1/a)) over three "
          "turns",
          vis_err, 0.0);
    value("ellipse-a",
          "semi-major axis from the largest and smallest radius reached (theory 1 / (2/r - v^2/GM) "
          "= 1/0.56)",
          0.5 * (rmax + rmin), a);
    value("energy-drift-ellipse", "largest relative change of the specific energy over three turns",
          e_err, 0.0);
    value("ang-momentum-drift", "largest relative change of x vy - y vx over three turns", h_err,
          0.0);
    value("areal-rate-spread",
          "largest relative gap between the area swept per T in one step and h / 2", areal_err,
          0.0);
    value("ellipse-area", "area swept in three turns over 3 pi a b (Kepler's second law, summed)",
          area / (3.0 * PI * a * a * sqrt(1.0 - ecc * ecc)), 1.0);
    value(
        "apo-from-state",
        "apoapsis from the state at t = 0 (voyage_value VV_APO) against the largest radius reached",
        apo, rmax);
    value("peri-from-state",
          "periapsis from the state at t = 0 (VV_PERI) against the smallest radius reached", peri,
          rmin);
    value("ecc-from-state",
          "eccentricity from the state (VV_ECC) against (rmax - rmin) / (rmax + rmin)", ecc,
          (rmax - rmin) / (rmax + rmin));
    value("sma-from-state", "semi-major axis from the state (VV_SEMI_MAJOR) (theory 1/0.56)", sma,
          a);
    value("peri-angle",
          "direction of the eccentricity vector (VV_PERI_ANGLE); the ship starts at periapsis on "
          "the +x axis",
          peri_angle, 0.0);
    Series sp[] = {{"integrated speed", ya, "#1f77b4"}, {"vis-viva", yb, "#d62728"}};
    plot("visviva.svg", "Speed along an ellipse: integration against vis-viva", "t [T]",
         "speed [L/T]", n, sp, 2);
    for (int i = 0; i < n; i++) {
        ya[i] = (float)apo;
        yb[i] = (float)peri;
    }
    Series el[] = {{"r(t)", yc, "#1f77b4"},
                   {"apoapsis (state)", ya, "#d62728"},
                   {"periapsis (state)", yb, "#2ca02c"}};
    plot("elements.svg", "Radius over three turns, and the apsides predicted at t = 0", "t [T]",
         "r [L]", n, el, 3);

    /* S04: the area swept from the star, turn by turn, grows in a straight line. */
    s = tangential(1.0, 1.2);
    t = 0.0;
    n = 0;
    area = 0.0;
    for (int k = 0; k < steps; k++) {
        Ship before = s;
        if (k % stride == 0 && n < MAXN) {
            xs[n] = (float)t;
            ya[n] = (float)area;
            yb[n] = (float)(0.5 * h0 * t);
            yc[n] = (float)hypot(s.x, s.y);
            n++;
        }
        orbit_step(&w, &s, t, (Burn){0.0, 0.0}, dt);
        t += dt;
        area += 0.5 * fabs(before.x * s.y - before.y * s.x);
    }
    Series ar[] = {
        {"area swept", ya, "#1f77b4"}, {"h t / 2", yb, "#d62728"}, {"r(t)", yc, "#888888"}};
    plot("areal.svg", "Equal areas in equal times, while the radius swings", "t [T]",
         "area [L^2], r [L]", n, ar, 3);
}

/* S06: just below, at and just above the escape speed. */
static void fig_escape(void)
{
    World w = star_only();
    double ve = sqrt(2.0) * circular_speed(&w, 1.0), dt = 0.004;
    Ship s[3] = {tangential(1.0, 0.9 * ve), tangential(1.0, ve), tangential(1.0, 1.1 * ve)};
    float *out[3] = {ya, yb, yc};
    int n = 0;
    for (int k = 0; k < 10000; k++) {
        if (k % 10 == 0) {
            xs[n] = (float)(k * dt);
            for (int j = 0; j < 3; j++) {
                out[j][n] = (float)hypot(s[j].x, s[j].y);
            }
            n++;
        }
        for (int j = 0; j < 3; j++) {
            orbit_step(&w, &s[j], k * dt, (Burn){0.0, 0.0}, dt);
        }
    }
    Ship e = tangential(1.0, ve);
    value("escape-speed-r1", "sqrt(2) x circular_speed at r = 1 (theory sqrt(2 GM / r))", ve,
          sqrt(2.0));
    value("escape-energy", "specific energy at exactly that speed (theory 0)", ship_energy(&w, &e),
          0.0);
    value("bound-apoapsis",
          "largest radius reached at 0.9 of the escape speed (theory a (1 + e) = 1 / (2 - 1.62) x "
          "2 - 1)",
          largest(ya, n), 2.0 / (2.0 - 1.62) - 1.0);
    Series p[] = {{"0.9 v_esc (bound)", ya, "#1f77b4"},
                  {"v_esc", yb, "#2ca02c"},
                  {"1.1 v_esc", yc, "#d62728"}};
    plot("escape.svg", "Radius against time around the escape speed", "t [T]", "r [L]", n, p, 3);
}

/* S07: the moon's circle, and what its pull does to the star-only energy of a ship. */
static void fig_moon(void)
{
    World w = world_default(), off = star_only();
    double lo = 1e9, hi = 0.0, dt = 0.004;
    for (int i = 0; i <= 2000; i++) {
        const Vec2 moon = moon_position(&w, 0.02 * i);
        lo = fmin(lo, hypot(moon.x, moon.y));
        hi = fmax(hi, hypot(moon.x, moon.y));
    }
    const Vec2 back = moon_position(&w, circular_period(&w, 3.0));
    value("moon-radius-span",
          "largest minus smallest distance of the moon from the star over 40 T (theory 0)", hi - lo,
          0.0);
    value("moon-return", "moon's y after one circular_period(3), back on the +x axis (theory 0)",
          back.y, 0.0);
    value("moon-omega", "moon_omega (theory sqrt(GM / 27))", moon_omega(&w), sqrt(1.0 / 27.0));
    Ship a = tangential(2.6, circular_speed(&w, 2.6)), b = a;
    double e0 = ship_energy(&w, &a), worst = 0.0, worst_off = 0.0;
    int n = 0;
    for (int k = 0; k < 30000; k++) {
        if (k % 20 == 0) {
            xs[n] = (float)(k * dt);
            ya[n] = (float)(ship_energy(&w, &a) - e0);
            yb[n] = (float)(ship_energy(&off, &b) - e0);
            n++;
        }
        orbit_step(&w, &a, k * dt, (Burn){0.0, 0.0}, dt);
        orbit_step(&off, &b, k * dt, (Burn){0.0, 0.0}, dt);
        worst = fmax(worst, fabs(ship_energy(&w, &a) - e0));
        worst_off = fmax(worst_off, fabs(ship_energy(&off, &b) - e0));
    }
    value("energy-change-with-moon",
          "largest change of the star-only energy of a ship on the ring r = 2.6 over 120 T, moon "
          "on (no conservation law; not 0)",
          worst, 0.0);
    value("energy-change-without-moon", "the same ship with the moon's mass set to 0 (theory 0)",
          worst_off, 0.0);
    Series s[] = {{"moon on", ya, "#d62728"}, {"moon off", yb, "#1f77b4"}};
    plot("energy-moon.svg", "Star-only energy of a ship near the moon's ring", "t [T]",
         "E - E0 [L^2/T^2]", n, s, 2);
}

/* S08: the Hohmann demonstration of flight.c (mode 1), frame by frame. */
static void fig_hohmann(void)
{
    World w = star_only();
    flight_reset(1);
    double dv1 = 0.0, dv_total, r_burn2 = 0.0, t1 = 0.0, t2 = 0.0;
    int n = 0, prev = 0;
    while (flight_value(FLIGHT_STATUS) == 0.0 && n < MAXN) {
        xs[n] = (float)flight_value(FLIGHT_TIME);
        ya[n] = (float)flight_value(FLIGHT_RADIUS);
        yb[n] = (float)flight_value(FLIGHT_SPEED);
        n++;
        flight_steer(0);
        flight_throttle(0);
        flight_tick(1);
        int phase = (int)flight_value(FLIGHT_PHASE);
        if (prev == 0 && phase == 1) {
            dv1 = flight_value(FLIGHT_DV);
            t1 = flight_value(FLIGHT_TIME);
        }
        if (prev == 1 && phase == 2) {
            r_burn2 = flight_value(FLIGHT_RADIUS);
            t2 = flight_value(FLIGHT_TIME);
        }
        prev = phase;
    }
    dv_total = flight_value(FLIGHT_DV);
    double th1 = sqrt(4.0 / 3.0) - 1.0, th2 = sqrt(0.5) - sqrt(1.0 / 3.0);
    value(
        "hohmann-dv1",
        "first impulse of the demonstration, ring 1 to the transfer ellipse (theory sqrt(4/3) - 1)",
        dv1, th1);
    value("hohmann-dv2", "second impulse, at apoapsis (theory sqrt(1/2) - sqrt(1/3))",
          dv_total - dv1, th2);
    value("hohmann-dv-total", "both impulses (theory 0.154701 + 0.129757)", dv_total, th1 + th2);
    value("hohmann-arrival-radius", "radius when the second impulse fires (theory 2)", r_burn2,
          2.0);
    value("hohmann-coast",
          "time between the impulses, to within one 0.04 T frame (theory pi 1.5^1.5, half the "
          "period of the ellipse)",
          t2 - t1, PI * pow(1.5, 1.5));
    value("hohmann-final-radius", "radius at the end of the demonstration (theory 2)",
          flight_value(FLIGHT_RADIUS), 2.0);
    value("hohmann-burn2-time",
          "FLIGHT_BURN2_TIME minus FLIGHT_BURN1_TIME (theory half of circular_period(1.5))",
          flight_value(FLIGHT_BURN2_TIME) - flight_value(FLIGHT_BURN1_TIME),
          0.5 * circular_period(&w, 1.5));
    Series s[] = {{"radius", ya, "#1f77b4"}, {"speed", yb, "#d62728"}};
    plot("hohmann.svg", "Hohmann transfer 1 -> 2: radius and speed", "t [T]", "r [L], speed [L/T]",
         n, s, 2);

    /* The cost of a two-impulse transfer from ring 1 to ring R, from the same formulas. */
    /* R runs from 1 to 4 in steps of 0.02 (151 values), summed as before. */
    double R = 1.0;
    for (n = 0; n < 151; n++) {
        double at = 0.5 * (1.0 + R);
        double d1 = fabs(sqrt(2.0 - 1.0 / at) - 1.0),
               d2 = fabs(sqrt(1.0 / R) - sqrt(2.0 / R - 1.0 / at));
        xs[n] = (float)R;
        ya[n] = (float)d1;
        yb[n] = (float)d2;
        yc[n] = (float)(d1 + d2);
        R += 0.02;
    }
    Series c[] = {{"first impulse", ya, "#1f77b4"},
                  {"second impulse", yb, "#2ca02c"},
                  {"total", yc, "#d62728"}};
    plot("hohmann-cost.svg", "Delta-v of a Hohmann transfer from ring 1 to ring R", "R [L]",
         "delta-v [L/T]", n, c, 3);
}

/* S09: thrust along the heading adds speed at the rate `thrust`; a short burn approaches an
 * impulse. */
static void fig_thrust(void)
{
    World w = star_only();
    w.star_gm = 0.0; /* no star: only the engine acts */
    Ship s = {5.0, 0.0, 0.0, 0.0};
    int n = 0;
    double dt = 0.004;
    for (int k = 0; k <= 2500; k++) {
        if (k % 10 == 0) {
            xs[n] = (float)(k * dt);
            ya[n] = (float)hypot(s.vx, s.vy);
            yb[n] = (float)(w.thrust * k * dt);
            n++;
        }
        if (k < 2500) {
            orbit_step(&w, &s, k * dt, (Burn){0.3, 1.0}, dt);
        }
    }
    value("thrust-dv",
          "speed after burning for 10 T in empty space (theory thrust x time = 0.02 x 10)",
          hypot(s.vx, s.vy), 0.2);
    value("thrust-direction", "direction of that velocity (theory the heading, 0.3 rad)",
          atan2(s.vy, s.vx), 0.3);
    flight_reset(0);
    flight_steer(0);
    flight_throttle(1);
    flight_tick(30);
    value("manual-dv-meter",
          "FLIGHT_DV after holding the engine for 30 frames (theory 0.02 x 30 x 0.04)",
          flight_value(FLIGHT_DV), 0.024);
    Series v[] = {{"speed", ya, "#1f77b4"}, {"thrust x t", yb, "#d62728"}};
    plot("thrust.svg", "Engine alone: speed grows at the rate of the thrust", "t [T]",
         "speed [L/T]", n, v, 2);

    /* The same delta-v 0.1547 delivered as an impulse and as finite burns of growing length: where
     * does the orbit end up? */
    World g = star_only();
    n = 0;
    double dv = sqrt(4.0 / 3.0) - 1.0;
    for (int i = 0; i <= 40; i++) {
        double burn_time = 0.04 + 0.15 * i, thrust = dv / burn_time;
        g.thrust = thrust;
        Ship q = tangential(1.0, 1.0);
        double t = 0.0, left = dv;
        while (left > 1e-12) {
            double b = fmin(1.0, left / (thrust * dt));
            orbit_step(&g, &q, t, (Burn){atan2(q.vy, q.vx), b}, dt);
            left -= b * thrust * dt;
            t += dt;
        }
        Voyage v2;
        voyage_init(&v2, 0u);
        v2.ship = q;
        xs[n] = (float)burn_time;
        ya[n] = (float)voyage_value(&v2, VV_APO);
        yb[n] = 2.0f;
        n++;
        if (i == 0) {
            value(
                "finite-burn-apoapsis-fast",
                "apoapsis after spending 0.1547 in a 0.04 T burn (thrust 3.9; an impulse gives 2)",
                voyage_value(&v2, VV_APO), 2.0);
        }
        if (i == 10) {
            value("finite-burn-apoapsis-tug", "the same in 1.54 T, the Ice Run tug's thrust 0.10",
                  voyage_value(&v2, VV_APO), 2.0);
        }
        if (i == 40) {
            value("finite-burn-apoapsis-slow",
                  "the same in 6.04 T, almost a full turn of ring 1 (thrust 0.026)",
                  voyage_value(&v2, VV_APO), 2.0);
        }
    }
    Series f[] = {{"apoapsis reached", ya, "#1f77b4"}, {"impulse: 2", yb, "#d62728"}};
    plot("finite-burn.svg", "The same delta-v spread over a longer burn reaches less far",
         "length of the burn [T]", "apoapsis [L]", n, f, 2);
}

/* Open a voyage past the dock scene, with the chosen effects. */
static void voyage_start(Voyage *v, unsigned effects)
{
    voyage_init(v, effects);
    voyage_answer(v, 0);
}

/* S10: Raise, coast to apoapsis, Match. */
static void fig_apsides(void)
{
    Voyage v;
    voyage_start(&v, 0u);
    v.fuel = 5.0;     /* plenty: this figure is about the orbit, not the tank */
    v.target_r = 9.0; /* out of reach, so the leg does not end while we watch */
    int n = 0, phase = 0;
    double peri_after_raise = 0.0, apo_after_raise = 0.0, fuel0 = v.fuel, raise_cost = 0.0;
    for (int f = 0; f < 420 && n < MAXN; f++) {
        xs[n] = (float)v.time;
        ya[n] = (float)voyage_value(&v, VV_APO);
        yb[n] = (float)voyage_value(&v, VV_PERI);
        yc[n] = (float)voyage_value(&v, VV_RADIUS);
        n++;
        int cmd = VC_COAST;
        if (phase == 0) {
            cmd = VC_RAISE;
            if (voyage_value(&v, VV_APO) >= 1.8) {
                phase = 1;
                cmd = VC_COAST;
                peri_after_raise = voyage_value(&v, VV_PERI);
                apo_after_raise = voyage_value(&v, VV_APO);
                raise_cost = fuel0 - v.fuel;
            }
        } else if (phase == 1) {
            if (voyage_value(&v, VV_RADIUS) >= 0.999 * apo_after_raise ||
                voyage_value(&v, VV_RADIAL) < 0.0) {
                phase = 2;
            }
        }
        if (phase == 2) {
            cmd = voyage_value(&v, VV_MATCH_ERROR) > 1e-9 ? VC_MATCH : VC_COAST;
        }
        voyage_tick(&v, (VoyageInput){1, cmd});
    }
    value("raise-periapsis",
          "periapsis after a prograde burn from ring 1 lifted the apoapsis to 1.8 (an impulse "
          "leaves it at 1; a finite burn lifts it a little)",
          peri_after_raise, 1.0);
    value("raise-cost", "fuel spent on that burn (theory for an impulse sqrt(2 - 1/1.4) - 1)",
          raise_cost, sqrt(2.0 - 1.0 / 1.4) - 1.0);
    value("match-eccentricity", "eccentricity after holding Match at apoapsis (theory 0)",
          voyage_value(&v, VV_ECC), 0.0);
    value("match-radius",
          "semi-major axis after Match (the radius where Match was held, about the apoapsis)",
          voyage_value(&v, VV_SEMI_MAJOR), apo_after_raise);
    value("match-error-left", "VV_MATCH_ERROR after Match (theory 0)",
          voyage_value(&v, VV_MATCH_ERROR), 0.0);
    Series s[] = {
        {"apoapsis", ya, "#d62728"}, {"periapsis", yb, "#2ca02c"}, {"radius", yc, "#1f77b4"}};
    plot("apsides.svg", "Raise, coast to the top, Match", "t [T]", "r [L]", n, s, 3);
}

/* S11: the rendezvous numbers of the manual mode at t = 0. */
static void val_rendezvous(void)
{
    flight_reset(0);
    value("rel-speed-start",
          "FLIGHT_REL_SPEED at t = 0: ship (0, 1) against the moon's (0, 3 omega) (theory 1 - "
          "sqrt(1/3))",
          flight_value(FLIGHT_REL_SPEED), 1.0 - sqrt(1.0 / 3.0));
    value("moon-distance-start", "FLIGHT_MOON_DISTANCE at t = 0 (theory 3 - 1)",
          flight_value(FLIGHT_MOON_DISTANCE), 2.0);
}

/* S12: one step of orbit_step against the kick-drift-kick formulas written out. */
static void val_verlet(void)
{
    World w = world_default();
    Ship s = {1.1, 0.2, -0.1, 0.9}, q = s;
    double t = 3.0, dt = 0.004, heading = 0.7, burn = 0.5, ax, ay;
    double bx = burn * w.thrust * cos(heading), by = burn * w.thrust * sin(heading);
    {
        const Vec2 pull = gravity(&w, t, (Vec2){q.x, q.y});
        ax = pull.x;
        ay = pull.y;
    }
    double hx = q.vx + 0.5 * dt * (ax + bx), hy = q.vy + 0.5 * dt * (ay + by);
    q.x += dt * hx;
    q.y += dt * hy;
    {
        const Vec2 pull = gravity(&w, t + dt, (Vec2){q.x, q.y});
        ax = pull.x;
        ay = pull.y;
    }
    q.vx = hx + 0.5 * dt * (ax + bx);
    q.vy = hy + 0.5 * dt * (ay + by);
    orbit_step(&w, &s, t, (Burn){heading, burn}, dt);
    value("verlet-one-step",
          "largest gap between orbit_step and the half kick, drift, half kick formulas written "
          "out, one step with moon and thrust (theory 0)",
          fmax(fmax(fabs(s.x - q.x), fabs(s.y - q.y)), fmax(fabs(s.vx - q.vx), fabs(s.vy - q.vy))),
          0.0);
    /* Time reversal: step forward, flip the velocity, step again, flip back. */
    World g = star_only();
    Ship a = tangential(1.0, 1.2), b = a;
    for (int k = 0; k < 2500; k++) {
        orbit_step(&g, &b, 0.0, (Burn){0.0, 0.0}, dt);
    }
    b.vx = -b.vx;
    b.vy = -b.vy;
    for (int k = 0; k < 2500; k++) {
        orbit_step(&g, &b, 0.0, (Burn){0.0, 0.0}, dt);
    }
    value("verlet-reversal",
          "distance from the start after 2500 steps forward, a velocity flip and 2500 steps more "
          "(theory 0)",
          hypot(b.x - a.x, b.y - a.y), 0.0);
    flight_reset(0);
    flight_steer(0);
    flight_throttle(0);
    flight_tick(1);
    value("frame-time", "FLIGHT_TIME after one frame (theory 10 steps x 0.004)",
          flight_value(FLIGHT_TIME), 0.04);
}

/* The energy that the softened force of gravity() conserves exactly: the potential is -GM /
 * sqrt(r^2 + 1e-6). */
static double soft_energy(const World *w, const Ship *s)
{
    return 0.5 * (s->vx * s->vx + s->vy * s->vy) -
           w->star_gm / sqrt(s->x * s->x + s->y * s->y + 1e-6);
}

static void euler_step(const World *w, Ship *s, double t, double dt)
{
    double ax, ay;
    {
        const Vec2 pull = gravity(w, t, (Vec2){s->x, s->y});
        ax = pull.x;
        ay = pull.y;
    }
    s->x += dt * s->vx;
    s->y += dt * s->vy;
    s->vx += dt * ax;
    s->vy += dt * ay;
}

/* S13: energy error of velocity Verlet stays bounded; explicit Euler (written here only for
 * contrast) drifts. */
static void fig_energy_drift(void)
{
    World w = star_only();
    Ship v = tangential(1.0, 1.2), e = v;
    double e0 = soft_energy(&w, &v), dt = 0.004, worst = 0.0, worst_late = 0.0, euler_last = 0.0;
    int steps = 400000, n = 0;
    for (int k = 0; k < steps; k++) {
        double dv = fabs(soft_energy(&w, &v) / e0 - 1.0), de = fabs(soft_energy(&w, &e) / e0 - 1.0);
        if (k % 400 == 0) {
            xs[n] = (float)(k * dt);
            ya[n] = (float)log10(dv + 1e-16);
            yb[n] = (float)log10(de + 1e-16);
            n++;
        }
        if (k < steps / 10) {
            worst = fmax(worst, dv);
        } else {
            worst_late = fmax(worst_late, dv);
        }
        euler_last = de;
        orbit_step(&w, &v, k * dt, (Burn){0.0, 0.0}, dt);
        euler_step(&w, &e, k * dt, dt);
    }
    value("verlet-energy-early",
          "largest relative error of the softened energy with velocity Verlet in the first 160 T "
          "(dt = 0.004, ellipse e = 0.44)",
          worst, 0.0);
    value("verlet-energy-late",
          "the same over the following 1440 T: no growth (ratio to the early value is the test)",
          worst_late, worst);
    value("euler-energy-end",
          "relative energy error of explicit Euler after the same 1600 T, same dt (it has left the "
          "orbit)",
          euler_last, 0.0);
    Series s[] = {{"velocity Verlet", ya, "#1f77b4"}, {"explicit Euler", yb, "#d62728"}};
    plot("energy-drift.svg", "Relative energy error over 1600 T (log scale)", "t [T]",
         "log10 |E / E0 - 1|", n, s, 2);
}

/* S14: the error falls with the square of the step. Energy is the one the softened force conserves;
 * the position is compared with a run at a step sixteen times finer than the finest plotted. */
static void fig_order(void)
{
    World w = star_only();
    double dts[7] = {0.064, 0.032, 0.016, 0.008, 0.004, 0.002, 0.001}, errs[7], pos[7], plain = 0.0;
    double span = 8.0;
    Ship ref = tangential(1.0, 1.2);
    for (int k = 0; k < 128000; k++) {
        orbit_step(&w, &ref, 0.0, (Burn){0.0, 0.0}, span / 128000.0);
    }
    for (int i = 0; i < 7; i++) {
        Ship s = tangential(1.0, 1.2);
        int steps = (int)floor(span / dts[i] + 0.5);
        double e0 = soft_energy(&w, &s), p0 = ship_energy(&w, &s), worst = 0.0, worst_plain = 0.0,
               dt = span / steps;
        for (int k = 0; k < steps; k++) {
            orbit_step(&w, &s, 0.0, (Burn){0.0, 0.0}, dt);
            worst = fmax(worst, fabs(soft_energy(&w, &s) / e0 - 1.0));
            worst_plain = fmax(worst_plain, fabs(ship_energy(&w, &s) / p0 - 1.0));
        }
        errs[i] = worst;
        pos[i] = hypot(s.x - ref.x, s.y - ref.y);
        if (i == 4) {
            plain = worst_plain;
        }
        xs[i] = (float)log10(dt);
        ya[i] = (float)log10(worst);
        yb[i] = (float)log10(pos[i]);
        yc[i] = (float)(log10(errs[0]) + 2.0 * (log10(dt) - xs[0]));
    }
    value("verlet-order-energy",
          "slope of log(energy error) against log(dt) between dt = 0.008 and 0.002, energy with "
          "the softened potential (theory 2)",
          log(errs[3] / errs[5]) / log(dts[3] / dts[5]), 2.0);
    value("verlet-order-position",
          "slope of log(position error after 8 T) against log(dt), same steps, against a run with "
          "dt = 0.0000625 (theory 2)",
          log(pos[3] / pos[5]) / log(dts[3] / dts[5]), 2.0);
    value("verlet-energy-dt0.004",
          "largest relative error of the softened energy over 8 T at the program's step 0.004",
          errs[4], 0.0);
    value("softening-floor",
          "the same run measured with ship_energy, whose potential is not softened: the 1e-6 "
          "softening, not the step, sets this",
          plain, 0.0);
    value("verlet-position-dt0.004", "distance from the fine run after 8 T at dt = 0.004 [L]",
          pos[4], 0.0);
    Series s[] = {{"energy error", ya, "#1f77b4"},
                  {"position error", yb, "#2ca02c"},
                  {"slope 2", yc, "#d62728"}};
    plot("order.svg", "Second order: error against step size (log-log)", "log10 dt", "log10 error",
         7, s, 3);
}

/* One piloted run of The Ice Run, recorded frame by frame. */
typedef struct {
    double t_clear[V_LEGS], fuel_start[V_LEGS], fuel_end[V_LEGS], a_err[V_LEGS], ecc[V_LEGS];
    int scenes, tows;
    double pod_gain, pod_wait, total;
} Flown;

/* The pilot's key, the story effects and the two answers of one flight. */
typedef struct {
    uint64_t key;
    unsigned effects;
    int route, turned;
} Flight;

static void fly(const Flight *plan, Flown *out, int record)
{
    uint64_t key = plan->key;
    unsigned effects = plan->effects;
    int route = plan->route, turned = plan->turned;
    Voyage v;
    Pilot p;
    voyage_init(&v, effects);
    pilot_init(&p, key);
    int n = 0, frames = 0;
    double held_since = -1.0;
    out->scenes = 0;
    out->pod_gain = out->pod_wait = 0.0;
    while (v.leg < V_LEGS && frames < 12000) {
        if (v.scene != VS_NONE) {
            int scene = v.scene;
            out->scenes++;
            voyage_answer(&v, scene == VS_ROUTE ? route : scene == VS_ILSE ? turned : 0);
            if (v.scene == VS_NONE && v.leg < V_LEGS) {
                out->fuel_start[v.leg] = v.fuel;
            }
            continue;
        }
        int leg = v.leg;
        double fuel_before = v.fuel, a = voyage_value(&v, VV_SEMI_MAJOR),
               e = voyage_value(&v, VV_ECC);
        if (record && n < MAXN && frames % 2 == 0) {
            xs[n] = (float)v.time;
            ya[n] = (float)v.fuel;
            yb[n] = (float)voyage_value(&v, VV_RED_LINE);
            yc[n] = (float)(voyage_value(&v, VV_RADIUS) / 10.0);
            n++;
        }
        (void)a;
        (void)e;
        voyage_tick(&v, (VoyageInput){1, pilot_command(&p, &v)});
        frames++;
        if (v.held > 0.0 && held_since < 0.0) {
            held_since = v.time;
            out->pod_gain = v.fuel - fuel_before;
        }
        if (v.leg != leg && leg >= 0 && leg < V_LEGS) {
            out->t_clear[leg] = v.time;
            out->fuel_end[leg] = v.fuel;
            if (held_since >= 0.0 && out->pod_wait == 0.0) {
                out->pod_wait = v.time - held_since;
            }
        }
    }
    if (v.scene != VS_NONE) {
        out->scenes++; /* the quay */
    }
    out->tows = v.tows;
    out->total = v.time;
    if (record) {
        Series s[] = {{"fuel", ya, "#1f77b4"},
                      {"red line 0.25", yb, "#d62728"},
                      {"radius / 10", yc, "#888888"}};
        plot("fuel.svg", "The tank over one piloted run (far buoy, hold the heading)", "t [T]",
             "fuel [delta-v], r/10 [L]", n, s, 3);
    }
}

/* S16: the first leg, flown by the bench's pilot: semi-major axis and eccentricity against the
 * clearing band. */
static void fig_clearing(void)
{
    Voyage v;
    Pilot p;
    voyage_start(&v, VE_ALL);
    pilot_init(&p, 7u);
    int n = 0;
    double a = 0.0, e = 0.0, fuel0 = v.fuel;
    while (v.leg == 0 && n < MAXN) {
        a = voyage_value(&v, VV_SEMI_MAJOR);
        e = voyage_value(&v, VV_ECC);
        xs[n] = (float)v.time;
        ya[n] = (float)fabs(a / v.target_r - 1.0);
        yb[n] = (float)e;
        yc[n] = 0.04f;
        n++;
        voyage_tick(&v, (VoyageInput){1, pilot_command(&p, &v)});
    }
    a = voyage_value(&v, VV_SEMI_MAJOR);
    e = voyage_value(&v, VV_ECC);
    double ideal =
        (sqrt(2.0 - 1.0 / 1.25) - 1.0) + (sqrt(1.0 / 1.5) - sqrt(2.0 / 1.5 - 1.0 / 1.25));
    value("clear-a-error",
          "relative gap between the semi-major axis and the target ring in the frame leg 1 was "
          "cleared (rule: below 0.04)",
          fabs(a / 1.5 - 1.0), 0.0);
    value("clear-ecc", "eccentricity in that frame (rule: below 0.04)", e, 0.0);
    value("leg1-fuel-used",
          "fuel the pilot spent on leg 1, ring 1 to 1.5 (theory: the two impulses of a Hohmann "
          "transfer)",
          fuel0 - v.fuel, ideal);
    value("leg1-time",
          "time the pilot took for leg 1 [T] (theory: half the period of the transfer ellipse, pi "
          "1.25^1.5; burns and reaction add to it)",
          v.time, PI * pow(1.25, 1.5));
    Series s[] = {{"|a / target - 1|", ya, "#1f77b4"},
                  {"eccentricity", yb, "#2ca02c"},
                  {"band 0.04", yc, "#d62728"}};
    plot("clearing.svg", "Leg 1 with the bench pilot against the clearing band", "t [T]",
         "relative error, eccentricity", n, s, 3);
}

/* S17: fuel is delta-v. */
static void fig_fuel(void)
{
    Voyage v;
    voyage_start(&v, 0u);
    double fuel0 = v.fuel, speed0 = voyage_value(&v, VV_SPEED);
    voyage_tick(&v, (VoyageInput){2, VC_RAISE});
    value("fuel-per-burn", "fuel spent in two frames of Raise (theory thrust 0.10 x 0.08 T)",
          fuel0 - v.fuel, 0.008);
    value("speed-per-burn",
          "speed gained in those frames (the same number, less what gravity took while climbing)",
          voyage_value(&v, VV_SPEED) - speed0, 0.008);
    value("tank-start", "tank with no story effect (TANK)", fuel0, 0.30);
    voyage_start(&v, VE_ALL);
    value("tank-dock", "tank after the dock scene with every effect on (DOCK_TANK)", v.fuel, 0.40);
    Flown f;
    fly(&(Flight){play_key_like(), VE_ALL, 1, 1}, &f, 1);
}

/* S18: the wobble of the apsis readout. */
static void fig_wobble(void)
{
    Voyage a, b, c;
    voyage_start(&a, 0u);     /* nobody calls the burns */
    voyage_start(&b, VE_ALL); /* Ilse's count */
    voyage_start(&c, VE_ALL); /* the flare, leg 4, count still on */
    c.leg = 3;
    int n = 0;
    double ma = 0.0, mb = 0.0, mc = 0.0;
    for (int i = 0; i <= 1500; i++) {
        double t = 0.02 * i;
        a.time = b.time = c.time = t;
        xs[n] = (float)t;
        ya[n] = (float)voyage_wobble(&a);
        yb[n] = (float)voyage_wobble(&b);
        yc[n] = (float)voyage_wobble(&c);
        ma = fmax(ma, fabsf(ya[n]));
        mb = fmax(mb, fabsf(yb[n]));
        mc = fmax(mc, fabsf(yc[n]));
        n++;
    }
    value("wobble-alone",
          "largest wobble over 30 T with nobody calling the burns (bound BASE_WOBBLE 0.35)", ma,
          0.35);
    value("wobble-count", "the same with Ilse's count (bound 0.35 x 0.10)", mb, 0.035);
    value("wobble-flare", "the same in leg 4 under the flare, count on (bound 0.035 + 0.08)", mc,
          0.115);
    value("wobble-count-ratio",
          "ratio of the two amplitudes at every instant (theory COUNT_WOBBLE)", mb / ma, 0.10);
    a.time = 12.34;
    a.ship = tangential(1.0, 1.2);
    value("apo-readout", "VV_APO_READ over VV_APO at t = 12.34 (theory 1 + wobble)",
          voyage_value(&a, VV_APO_READ) / voyage_value(&a, VV_APO), 1.0 + voyage_wobble(&a));
    value("peri-readout", "VV_PERI_READ over VV_PERI at t = 12.34 (theory 1 - wobble)",
          voyage_value(&a, VV_PERI_READ) / voyage_value(&a, VV_PERI), 1.0 - voyage_wobble(&a));
    Series s[] = {{"alone", ya, "#d62728"},
                  {"Ilse counting", yb, "#1f77b4"},
                  {"flare, leg 4", yc, "#2ca02c"}};
    plot("wobble.svg", "Relative wobble of the apsis readout", "mission clock [T]",
         "wobble (fraction of the reading)", n, s, 3);
}

/* S19: the flare's boil-off against distance from the star. */
static void fig_boil(void)
{
    Voyage v;
    voyage_start(&v, VE_ALL);
    v.leg = 3;
    /* r runs from 1 to 3 in steps of 0.02 (101 values), summed as before. */
    int n = 0;
    double r = 1.0;
    for (n = 0; n < 101; n++) {
        v.ship = tangential(r, 0.5);
        xs[n] = (float)r;
        ya[n] = (float)voyage_boil(&v);
        yb[n] = (float)(0.016 * 4.0 / (r * r));
        r += 0.02;
    }
    v.ship = tangential(2.0, 0.5);
    value("boil-r2", "voyage_boil at r = 2 in leg 4 (theory FLARE_BOIL)", voyage_boil(&v), 0.016);
    v.ship = tangential(1.6, 0.5);
    value("boil-r1.6", "at r = 1.6, the pod's ring (theory 0.016 x 4 / 1.6^2)", voyage_boil(&v),
          0.025);
    v.held = 1.0;
    value("boil-grappled", "grappled to the pod, in its shadow (theory 0)", voyage_boil(&v), 0.0);
    v.held = 0.0;
    v.leg = 2;
    value("boil-other-leg", "in any other leg (theory 0)", voyage_boil(&v), 0.0);
    v.leg = 3;
    v.ship = tangential(2.0, circular_speed(&v.world, 2.0));
    v.target_r = 9.0;
    double fuel0 = v.fuel;
    voyage_tick(&v, (VoyageInput){25, VC_COAST});
    value("boil-per-T", "fuel lost coasting for 1 T on the ring r = 2 (theory 0.016)",
          fuel0 - v.fuel, 0.016);
    Series s[] = {{"voyage_boil", ya, "#1f77b4"}, {"0.016 x 4 / r^2", yb, "#d62728"}};
    plot("boil.svg", "Flare boil-off in leg 4 against distance from the star", "r [L]",
         "fuel lost per T", n, s, 2);
}

/* S20: a dry tank while Ilse is on the channel, and after the silence. */
static void fig_tow(void)
{
    Voyage v;
    voyage_start(&v, VE_ALL);
    v.fuel = 0.02;
    v.target_r = 9.0;
    int n = 0;
    double dry_at = -1.0, back_at = -1.0, fuel_back = 0.0;
    int tows_back = 0;
    for (int f = 0; f < 150; f++) {
        xs[n] = (float)v.time;
        ya[n] = (float)v.fuel;
        yb[n] = (float)(v.drift / 20.0);
        n++;
        voyage_tick(&v, (VoyageInput){1, VC_RAISE});
        if (dry_at < 0.0 && v.tows == 1) {
            dry_at = v.time;
        }
        if (dry_at >= 0.0 && back_at < 0.0 && v.fuel > 0.0) {
            back_at = v.time;
            fuel_back = v.fuel;
            tows_back = v.tows;
        }
    }
    value("drone-wait",
          "time from the dry tank to the drone's fuel, to within one frame (theory DRONE_WAIT 3)",
          back_at - dry_at, 3.0);
    value("drone-fuel",
          "fuel at the end of the frame in which the drone docked (theory TOW_FUEL 0.15, less the "
          "one 0.004 T step burnt after it)",
          fuel_back, 0.15 - 0.10 * 0.004);
    value("tows-counted", "tows counted by then for that one dry tank (theory 1)", tows_back, 1.0);
    Series s[] = {{"fuel", ya, "#1f77b4"}, {"drift left / 20", yb, "#888888"}};
    plot("tow.svg", "A dry tank while Ilse is on the channel: three T adrift, then 0.15", "t [T]",
         "fuel [delta-v], drift [T] / 20", n, s, 2);

    voyage_start(&v, VE_ALL);
    v.count = 0; /* after the silence */
    v.leg = 4;
    v.from_r = 2.2;
    v.target_r = 2.6;
    v.ship = tangential(2.3, circular_speed(&v.world, 2.3) * 1.05);
    v.fuel = 0.004; /* exactly one frame of burning */
    voyage_tick(&v, (VoyageInput){1, VC_RAISE});
    value("carry-tows",
          "tows right after that frame: the tank ran dry with nobody on the channel (theory 1)",
          v.tows, 1.0);
    value("carry-radius",
          "radius right after Lamp Quay's tug has dragged a dry tug back (theory the leg's start "
          "ring, 2.2)",
          voyage_value(&v, VV_RADIUS), 2.2);
    value("carry-fuel", "fuel it leaves (theory CARRY_FUEL 0.20)", v.fuel, 0.20);
    value("carry-ecc",
          "eccentricity right after the carry (theory 0: it leaves the tug on a circular orbit)",
          voyage_value(&v, VV_ECC), 0.0);
    voyage_start(&v, VE_ALL);
    v.ship = tangential(0.34, 1.0);
    voyage_tick(&v, (VoyageInput){1, VC_COAST});
    value("scorch-tow", "tows after one frame inside r = 0.35 (theory 1)", v.tows, 1.0);
    voyage_start(&v, VE_ALL);
    v.ship = tangential(4.6, 0.1);
    voyage_tick(&v, (VoyageInput){1, VC_COAST});
    value("lost-tow", "tows after one frame beyond r = 4.5 (theory 1)", v.tows, 1.0);
    voyage_start(&v, VE_ALL);
    int frames = 0;
    while (v.tows == 0 && frames < 2000) {
        voyage_tick(&v, (VoyageInput){1, VC_COAST});
        frames++;
    }
    value("limit-tow",
          "time coasting on the start ring before Lamp Quay sends a tug (theory LEG_LIMIT 45, to "
          "the next frame)",
          frames * 0.04, 45.0);
}

/* S21, S22: the pod and the order of the scenes, from whole piloted runs. */
static void val_runs(void)
{
    Flown back, hold;
    fly(&(Flight){play_key_like(), VE_ALL, 1, 0}, &back, 0);
    fly(&(Flight){play_key_like(), VE_ALL, 1, 1}, &hold, 0);
    value("pod-fuel",
          "fuel that went in when the grapple held (theory POD_FUEL 0.32, less the flare's "
          "boil-off in that frame)",
          back.pod_gain, 0.32);
    value("pod-wait",
          "time from the grapple to the end of the leg (theory POD_HOLD 11, counted from the first "
          "held frame)",
          back.pod_wait, 11.0 - 0.04);
    value("scenes-shown",
          "scenes opened in one whole run (theory 7: dock, route, beacon, flare, ilse, silence, "
          "quay)",
          back.scenes, 7.0);
    value("run-time-turn-back",
          "mission clock at Lamp Quay, turning back for the pod [T] (one run of the bench pilot; "
          "no theory)",
          back.total, 0.0);
    value("run-time-hold", "the same pilot holding the heading [T]", hold.total, 0.0);
    Voyage v;
    voyage_init(&v, VE_ALL);
    value("scene-first", "scene open right after voyage_init (theory VS_DOCK = 0)", v.scene, 0.0);
    value("heavy-scenes", "scenes that voyage_heavy marks (theory 3: flare, ilse, silence)",
          voyage_heavy(VS_FLARE) + voyage_heavy(VS_ILSE) + voyage_heavy(VS_SILENCE) +
              voyage_heavy(VS_DOCK) + voyage_heavy(VS_ROUTE) + voyage_heavy(VS_BEACON) +
              voyage_heavy(VS_QUAY),
          3.0);
    value("choice-scenes", "scenes with two options (theory 2: route, ilse)",
          (voyage_options(VS_ROUTE) == 2) + (voyage_options(VS_ILSE) == 2) +
              (voyage_options(VS_DOCK) == 2) + (voyage_options(VS_QUAY) == 2),
          2.0);
    voyage_answer(&v, 0);
    voyage_tick(&v, (VoyageInput){1, VC_RAISE});
    value("cue-cut",
          "voyage_cue while raising with the apoapsis still under the ring (theory 0, nothing yet)",
          voyage_cue(&v), 0.0);
    v.ship = tangential(1.0, sqrt(2.0 - 1.0 / 1.26));
    v.command = VC_RAISE;
    value("cue-cut-now", "voyage_cue once the apoapsis has passed the ring 1.5 (theory 1, cut)",
          voyage_cue(&v), 1.0);
    value("hold-need-ordinary", "voyage_hold_need on an ordinary leg (theory 0)",
          voyage_hold_need(&v), 0.0);
    value("ending-before", "voyage_ending before Lamp Quay (theory -1)", voyage_ending(&v), -1.0);
}

/* S35: the Roche limit of a rubble moon, break-up distance against r (3M/m)^(1/3), and a moon
 * lowered to 0.85 limits whose shed boulders spread along the orbit. */
static void fig_roche(void)
{
    int n = 0;
    for (int e = 0; e <= 24; e++, n++) {
        double ratio = pow(10.0, 3.0 + 0.25 * e);
        RocheSpec s = {1.0, 1.0 / ratio, 0.01, 24};
        xs[n] = (float)(3.0 + 0.25 * e);
        ya[n] = (float)(roche_breakup_distance(&s, NULL) / s.moon_r);
        yb[n] = (float)cbrt(3.0 * ratio);
    }
    RocheSpec small = {1.0, 1e-3, 0.01, 24}, large = {1.0, 1e-8, 0.01, 24};
    value("roche-1e3", "break-up distance / r (3M/m)^(1/3) at M/m = 1e3, 24 boulders (theory 1)",
          roche_breakup_distance(&small, NULL) / (small.moon_r * cbrt(3.0e3)), 1.0);
    value("roche-1e8", "break-up distance / r (3M/m)^(1/3) at M/m = 1e8, 24 boulders (theory 1)",
          roche_breakup_distance(&large, NULL) / (large.moon_r * cbrt(3.0e8)), 1.0);
    Series sl[] = {{"roche_breakup_distance / r", ya, "#1f77b4"}, {"(3M/m)^(1/3)", yb, "#d62728"}};
    plot("roche-limit.svg", "Roche limit of a rubble moon", "log10 of M / m",
         "break-up distance / moon radius", n, sl, 2);

    RocheSpec spec = {1.0, 1e-6, 0.01, 48};
    double limit = roche_breakup_distance(&spec, NULL);
    static RocheSim sim;
    if (roche_sim_init(&sim, spec, (RocheDescent){1.2 * limit, 0.85 * limit, 0.01 * limit}) != 0) {
        exit(1);
    }
    double first = NAN, spread = 0.0;
    n = 0;
    for (int step = 0; step <= 200000; step++) {
        if (step > 0) {
            roche_sim_step(&sim, 0.02);
        }
        if (isnan(first) && roche_sim_released(&sim) > 0) {
            first = sim.d;
        }
        if (step % 2000 == 0) {
            /* angular extent of the shed boulders around the planet: 2 pi minus the largest gap */
            double ang[ROCHE_MAX_BOULDERS];
            int m = 0;
            for (int k = 0; k < spec.boulders; k++) {
                if (sim.free[k]) {
                    ang[m++] = fmod(atan2(sim.y[k], sim.x[k]) + 2.0 * PI, 2.0 * PI);
                }
            }
            for (int i = 1; i < m; i++) {
                for (int j = i; j > 0 && ang[j - 1] > ang[j]; j--) {
                    double t = ang[j];
                    ang[j] = ang[j - 1];
                    ang[j - 1] = t;
                }
            }
            double gap = m > 0 ? ang[0] + 2.0 * PI - ang[m - 1] : 2.0 * PI;
            for (int i = 1; i < m; i++) {
                gap = fmax(gap, ang[i] - ang[i - 1]);
            }
            spread = 2.0 * PI - gap;
            xs[n] = (float)sim.t;
            ya[n] = (float)roche_sim_released(&sim) / (float)spec.boulders;
            yb[n] = (float)(spread / (2.0 * PI));
            yc[n] = (float)(sim.d / limit);
            n++;
        }
    }
    value("roche-first-sim",
          "orbit radius / roche_breakup_distance when the lowered moon sheds its first boulder "
          "(theory 1)",
          first / limit, 1.0);
    value("roche-shed", "share of the 48 boulders shed after 4000 time units at 0.85 limits",
          (double)roche_sim_released(&sim) / spec.boulders, 0.0);
    value("roche-spread",
          "angular extent of the shed boulders around the planet / 2 pi after 4000 time units",
          spread / (2.0 * PI), 0.0);
    Series sr[] = {{"boulders shed (share)", ya, "#1f77b4"},
                   {"angular extent of the debris / 2 pi", yb, "#2ca02c"},
                   {"orbit radius / Roche limit", yc, "#d62728"}};
    plot("roche-ring.svg", "Lowering a rubble moon to 0.85 Roche limits", "time", "share", n, sr,
         3);
}

/* S36: gravity assist, the integrated flyby against the hyperbola's turn and the star-frame
 * speed change. */
static void fig_assist(void)
{
    int n = 0;
    for (int i = 0; i <= 40; i++, n++) {
        double b = pow(10.0, -0.5 + 0.05 * i); /* b v_inf^2 / mu from 0.32 to 32, v_inf = 1 */
        AssistResult r = assist_flyby((AssistSpec){1.0, b, 1.0, 0.0, 0.0});
        xs[n] = (float)log10(b);
        ya[n] = (float)(r.turn * 180.0 / PI);
        yb[n] = (float)(2.0 * atan(1.0 / b) * 180.0 / PI);
    }
    Series st[] = {{"assist_flyby", ya, "#1f77b4"}, {"2 atan(mu / (b v^2))", yb, "#d62728"}};
    plot("assist-turn.svg", "Flyby turn angle against impact parameter (v_inf = 1)",
         "log10 of b v_inf^2 / mu", "turn [deg]", n, st, 2);
    n = 0;
    for (int i = -20; i <= 20; i++) {
        if (i == 0) {
            continue;
        }
        double b = 0.5 * i;
        AssistResult r = assist_flyby((AssistSpec){1.0, b, 1.0, 0.0, 1.0});
        double turn = 2.0 * atan(1.0 / fabs(b)), side = b > 0.0 ? 1.0 : -1.0;
        double dvy = -side * sin(turn);
        xs[n] = (float)b;
        ya[n] = (float)(r.speed_out * r.speed_out - r.speed_in * r.speed_in);
        yb[n] = (float)(2.0 * dvy);
        n++;
    }
    Series sg[] = {{"v_out^2 - v_in^2, integrated", ya, "#1f77b4"}, {"2 U . dv", yb, "#d62728"}};
    plot("assist-gain.svg", "Star-frame speed change, planet at U = 1 across the approach",
         "impact parameter b (negative: behind the planet)", "change of v^2", n, sg, 2);
    AssistResult r5 = assist_flyby((AssistSpec){1.0, 5.0, 1.0, 0.0, 0.0});
    double t5 = 2.0 * atan(0.2);
    value("assist-turn-b5", "turn angle, b = 5, v_inf = 1 [rad] (theory 2 atan(1/5))", r5.turn, t5);
    value("assist-dv-b5", "size of dv, b = 5, v_inf = 1 (theory 2 sin(delta/2))", r5.dv,
          2.0 * sin(0.5 * t5));
    value("assist-rp-b5", "periapsis, b = 5, v_inf = 1 (theory sqrt(26) - 1)", r5.periapsis,
          sqrt(26.0) - 1.0);
    AssistResult g = assist_flyby((AssistSpec){1.0, -3.0, 1.0, 0.0, 1.0});
    value("assist-gain", "star-frame speed after a pass behind the planet, b = -3, U = 1",
          g.speed_out, 0.0);
}

/* S37: orbital decay, node radius against orbit number for three starts, and the loss per orbit
 * against the small-drag estimate. */
static void fig_decay(void)
{
    const Atmosphere air = {1e-3, 0.02, 1.0};
    static double radii[600];
    const double starts[] = {1.05, 1.08, 1.1};
    float *ys[] = {ya, yb, yc};
    int n = 0;
    for (int i = 0; i < 3; i++) {
        int passes = decay_run(air, starts[i], (DecayOut){600, radii});
        for (int k = 0; k < 600; k++) {
            xs[k] = (float)k;
            ys[i][k] = (float)(k < passes ? radii[k] - 1.0 : 0.0);
        }
        n = 600;
    }
    Series sa[] = {{"start 0.05", ya, "#1f77b4"},
                   {"start 0.08", yb, "#2ca02c"},
                   {"start 0.10", yc, "#d62728"}};
    plot("decay-altitude.svg", "Orbital decay: altitude at each ascending node", "orbit",
         "altitude (planet radii)", n, sa, 3);
    int passes = decay_run(air, 1.08, (DecayOut){600, radii});
    double worst = 0.0;
    n = 0;
    for (int k = 0; k + 1 < passes; k++) {
        double mean = 0.5 * (radii[k] + radii[k + 1]);
        double est = 2.0 * PI * air.ballistic * decay_density(air, mean) * mean * mean;
        double got = radii[k] - radii[k + 1];
        if (est < 0.002) { /* the small-drag range: well below the scale height per orbit */
            worst = fmax(worst, fabs(got / est - 1.0));
        }
        xs[n] = (float)(mean - 1.0);
        ya[n] = (float)log10(got);
        yb[n] = (float)log10(est);
        n++;
    }
    Series sl[] = {{"loss per orbit, integrated", ya, "#1f77b4"},
                   {"2 pi B rho a^2", yb, "#d62728"}};
    plot("decay-loss.svg", "Loss per orbit against altitude, start 0.08",
         "mean altitude of the orbit", "log10 of the loss per orbit", n, sl, 2);
    double first[2];
    (void)decay_run(air, 1.1, (DecayOut){2, first});
    double mean = 0.5 * (first[0] + first[1]);
    value("decay-first-1.1",
          "loss between the first two node passes from radius 1.1 (theory 2 pi B rho a^2)",
          first[0] - first[1], 2.0 * PI * decay_density(air, mean) * mean * mean);
    value("decay-orbits-1.08", "orbits from radius 1.08 until the ground", passes, 0.0);
    value("decay-worst-small",
          "largest relative error of the loss while it is below 0.002 per orbit", worst, 0.0);
}

/* Distance from the initial state after `span`, in `steps` steps of the figure-eight model. */
static double eight_return(double span, int steps)
{
    EightState start, s;
    eight_start(&start);
    s = start;
    if (eight_advance(&s, span, steps) != 0) {
        (void)fprintf(stderr, "figure-eight run failed\n");
        exit(1);
    }
    return eight_gap(&s, 0, &start);
}

static void fig_eight(void)
{
    EightState start, s;
    eight_start(&start);
    s = start;
    double width = 0.0, height = 0.0, closest = 10.0, drift = 0.0, third = 0.0;
    double e0 = eight_energy(&start);
    int n = 0;
    for (int k = 0; k <= 240; k++, n++) {
        xs[n] = (float)s.x[0][0];
        ya[n] = (float)s.x[0][1];
        width = fmax(width, fabs(s.x[0][0]));
        height = fmax(height, fabs(s.x[0][1]));
        for (int i = 0; i < EIGHT_BODIES; i++) {
            int j = (i + 1) % EIGHT_BODIES;
            closest = fmin(closest, hypot(s.x[j][0] - s.x[i][0], s.x[j][1] - s.x[i][1]));
        }
        drift = fmax(drift, fabs(eight_energy(&s) - e0));
        if (k % 20 == 0) {
            EightState later = s;
            (void)eight_advance(&later, eight_period() / 3.0, 1333);
            third = fmax(third, eight_gap(&s, 1, &later));
        }
        (void)eight_advance(&s, eight_period() / 240.0, 17);
    }
    Series so[] = {{"one body", ya, "#1f77b4"}};
    plot("eight-orbit.svg", "The figure eight: the path of one of the three bodies", "x", "y", n,
         so, 1);
    value("eight-return",
          "largest difference from the initial state after one period, 4000 steps (limit 1e-6)",
          eight_return(eight_period(), 4000), 0.0);
    value("eight-return-3", "the same after three periods",
          eight_return(3.0 * eight_period(), 12000), 0.0);
    /* The time of closest return, by golden section around the quoted period. */
    const double golden = 0.5 * (sqrt(5.0) - 1.0);
    double lo = eight_period() - 1e-6, hi = eight_period() + 1e-6;
    double a = hi - golden * (hi - lo), b = lo + golden * (hi - lo);
    double fa = eight_return(a, 8000), fb = eight_return(b, 8000);
    while (hi - lo > 1e-11) {
        if (fa < fb) {
            hi = b;
            b = a;
            fb = fa;
            a = hi - golden * (hi - lo);
            fa = eight_return(a, 8000);
        } else {
            lo = a;
            a = b;
            fa = fb;
            b = lo + golden * (hi - lo);
            fb = eight_return(b, 8000);
        }
    }
    (void)fprintf(values,
                  "| `eight-period` | time of closest return (theory: 6.32591398) | %.9f | "
                  "%.9f | %.2e |\n",
                  0.5 * (lo + hi), eight_period(), fabs(0.5 * (lo + hi) / eight_period() - 1.0));
    value("eight-return-best", "largest difference from the initial state at that time",
          fmin(fa, fb), 0.0);
    value("eight-third",
          "largest difference between the state a third of a period later and the present state "
          "renumbered, at 13 times (limit 1e-6)",
          third, 0.0);
    value("eight-energy", "energy (theory: its initial value -1.287142)", eight_energy(&s), e0);
    value("eight-energy-drift", "largest energy error in one period, 4080 steps (limit 1e-9)",
          drift, 0.0);
    value("eight-angular-momentum", "angular momentum after one period (theory 0)",
          eight_angular_momentum(&s), 0.0);
    value("eight-width", "half-width of the eight (no theory: measured)", width, width);
    value("eight-height", "half-height of the eight (no theory: measured)", height, height);
    value("eight-closest", "smallest distance between two bodies (no theory: measured)", closest,
          closest);

    EightState reference = start;
    (void)eight_advance(&reference, eight_period(), 64000);
    n = 0;
    double errors[9];
    int steps = 125;
    for (int k = 0; k < 9; k++, n++, steps *= 2) {
        s = start;
        (void)eight_advance(&s, eight_period(), steps);
        errors[k] = eight_gap(&s, 0, &reference);
        xs[n] = (float)log10((double)steps);
        ya[n] = (float)log10(eight_gap(&s, 0, &start));
        yb[n] = (float)log10(fmax(errors[k], 1e-16));
    }
    Series sc[] = {{"from the start", ya, "#1f77b4"}, {"from 64000 steps", yb, "#ff7f0e"}};
    plot("eight-closure.svg", "State after one period against the number of steps",
         "log10 steps per period", "log10 largest difference", n, sc, 2);
    value("eight-order", "error at 500 steps / error at 1000 steps (theory 2^4)",
          errors[2] / errors[3], 16.0);

    const double nudges[2] = {1e-4, 1e-3};
    float *ys[2] = {ya, yb};
    double first = 0.0, last = 0.0;
    for (int m = 0; m < 2; m++) {
        EightState exact = start, nudged = start;
        nudged.v[2][0] *= 1.0 + nudges[m];
        nudged.v[2][1] *= 1.0 + nudges[m];
        n = 0;
        for (int period = 1; period <= 20; period++, n++) {
            (void)eight_advance(&exact, eight_period(), 4000);
            (void)eight_advance(&nudged, eight_period(), 4000);
            double gap = eight_gap(&exact, 0, &nudged);
            xs[n] = (float)period;
            ys[m][n] = (float)(gap / nudges[m]);
            if (m == 0 && period == 1) {
                first = gap;
            }
            if (m == 0) {
                last = gap;
            }
        }
    }
    Series sn[] = {{"nudge 1e-4", ya, "#1f77b4"}, {"nudge 1e-3", yb, "#ff7f0e"}};
    plot("eight-nudge.svg", "A nudged eight drifts from the exact one in proportion to time",
         "periods", "distance from the eight / nudge", n, sn, 2);
    value("eight-nudge-growth",
          "distance from the eight after 20 periods / after 1, nudge 1e-4 (theory: 20 if it grows "
          "in proportion to time; limit 30)",
          last / first, 20.0);
}

/* The largest eccentricity an asteroid reaches, 0.5 for one that is lost (for the plots). */
static double belt_stir(const BeltSpec *spec, double a, int index)
{
    BeltFate fate = {0.0, 0.0, 0.0, 1};
    if (belt_run(spec, (BeltStart){a, 2.4 * index}, &fate) != 0) {
        (void)fprintf(stderr, "belt run failed\n");
        exit(1);
    }
    return fate.lost ? 0.5 : fmin(fate.e_max, 0.5);
}

/* The asteroids between two radii that were excited past 0.1: their middle and the place of the
 * strongest. */
typedef struct {
    double centre;
    double peak;
    double height;
    int count;
} BeltBand;

/* A row of asteroids: where each started and how far it was stirred. */
typedef struct {
    const float *radius;
    const float *stir;
    int count;
} BeltRow;

static BeltBand belt_band(BeltRow row, const double range[2])
{
    BeltBand band = {0.0, 0.0, 0.0, 0};
    for (int i = 0; i < row.count; i++) {
        if (row.radius[i] < range[0] || row.radius[i] > range[1]) {
            continue;
        }
        if (row.stir[i] > 0.1) {
            band.centre += row.radius[i];
            band.count++;
        }
        if (row.stir[i] > band.height) {
            band.height = row.stir[i];
            band.peak = row.radius[i];
        }
    }
    band.centre = band.count ? band.centre / band.count : 0.0;
    return band;
}

static void fig_belt(void)
{
    const BeltSpec jupiter = {1e-3, 500, 400};
    const double near21[2] = {0.59, 0.67}, near32[2] = {0.72, 0.80};
    int n = 0;
    double edge = 0.0;
    for (int i = 0; i <= 250; i++, n++) {
        double a = 0.35 + 0.002 * i;
        xs[n] = (float)a;
        ya[n] = (float)belt_stir(&jupiter, a, i);
        if (edge == 0.0 && ya[n] >= 0.5f) {
            edge = a;
        }
    }
    Series se[] = {{"mass 0.001", ya, "#1f77b4"}};
    plot("belt-eccentricity.svg",
         "Largest eccentricity in 500 planet periods (0.5: the asteroid was lost)",
         "starting radius / planet's distance", "largest eccentricity", n, se, 1);
    const BeltRow row = {xs, ya, n};
    BeltBand two = belt_band(row, near21), three = belt_band(row, near32);
    value("belt-band-2-1", "middle of the asteroids excited past 0.1 near 2:1 (theory (1/2)^(2/3))",
          two.centre, belt_resonance(2, 1));
    value("belt-peak-2-1", "starting radius of the most excited asteroid near 2:1", two.peak,
          belt_resonance(2, 1));
    value("belt-height-2-1", "its largest eccentricity (no theory: measured)", two.height,
          two.height);
    value("belt-band-3-2", "middle of the asteroids excited past 0.1 near 3:2 (theory (2/3)^(2/3))",
          three.centre, belt_resonance(3, 2));
    value("belt-peak-3-2", "starting radius of the most excited asteroid near 3:2", three.peak,
          belt_resonance(3, 2));
    value("belt-quiet",
          "largest eccentricity of the asteroid starting at 0.55 (no theory: measured)", ya[100],
          ya[100]);
    value("belt-3-1", "largest eccentricity at 0.480, on 3:1 (theory: its neighbour at 0.470)",
          ya[65], ya[60]);
    value("belt-edge",
          "starting radius of the innermost lost asteroid (theory: Wisdom, 1 - 1.3 mu^(2/7))", edge,
          1.0 - 1.3 * pow(1e-3, 2.0 / 7.0));

    const double masses[3] = {3e-4, 1e-3, 3e-3};
    float *ys[3] = {ya, yb, yc};
    int counts[3] = {0, 0, 0};
    for (int m = 0; m < 3; m++) {
        const BeltSpec spec = {masses[m], 200, 400};
        n = 0;
        for (int i = 0; i <= 50; i++, n++) {
            xs[n] = (float)(0.58 + 0.002 * i);
            ys[m][n] = (float)belt_stir(&spec, 0.58 + 0.002 * i, i);
        }
        counts[m] = belt_band((BeltRow){xs, ys[m], n}, near21).count;
    }
    Series sm[] = {{"mass 0.0003", ya, "#2ca02c"},
                   {"mass 0.001", yb, "#1f77b4"},
                   {"mass 0.003", yc, "#d62728"}};
    plot("belt-mass.svg", "Near the 2:1 resonance (0.630): a heavier planet stirs a wider band",
         "starting radius / planet's distance", "largest eccentricity", n, sm, 3);
    value("belt-width-mass",
          "asteroids excited near 2:1 by mass 0.003 / by mass 0.001, of 51 (no theory: measured)",
          (double)counts[2] / counts[1], (double)counts[2] / counts[1]);
}

static void fig_kepler(void)
{
    static float e2[201], e6[201], e9[201];
    float *const curves[] = {e2, e6, e9};
    const double eccentricities[] = {0.2, 0.6, 0.9};
    for (int k = 0; k <= 200; k++) {
        double mean = 2.0 * PI * k / 200.0;
        xs[k] = (float)(k / 200.0);
        for (int i = 0; i < 3; i++) {
            KeplerOrbit orbit = {1.0, eccentricities[i]};
            curves[i][k] = (float)((kepler_anomaly(&orbit, mean) - mean) * 180.0 / PI);
        }
    }
    Series lead[] = {
        {"e = 0.9", e9, "#d62728"}, {"e = 0.6", e6, "#1f77b4"}, {"e = 0.2", e2, "#7f7f7f"}};
    plot("kepler-anomaly.svg", "How far the eccentric anomaly runs ahead of the mean one",
         "mean anomaly M [turns]", "E - M [degrees]", 201, lead, 3);

    /* The same orbit flown step by step, against the prediction. */
    static float coarse[21], fine[21];
    KeplerOrbit orbit = {1.0, 0.6};
    double period = kepler_period(&orbit);
    for (int i = 0; i < 2; i++) {
        int steps = i == 0 ? 500 : 1000;
        KeplerState ship = kepler_predict(&orbit, 0.0);
        for (int turn = 0; turn <= 20; turn++) {
            KeplerState want = kepler_predict(&orbit, period * turn);
            xs[turn] = (float)turn;
            (i == 0 ? coarse : fine)[turn] = (float)(1e3 * hypot(ship.x - want.x, ship.y - want.y));
            for (int step = 0; step < steps; step++) {
                kepler_step(&ship, period / steps);
            }
        }
    }
    Series gaps[] = {{"500 steps a turn", coarse, "#d62728"},
                     {"1000 steps a turn", fine, "#1f77b4"}};
    plot("kepler-gap.svg", "Flying step by step drifts away from the prediction (e = 0.6)",
         "turns since the start", "distance [a / 1000]", 21, gaps, 2);
    KeplerOrbit steep = {1.0, 0.9};
    double anomaly = kepler_anomaly(&steep, 1.0);
    value("kepler-equation", "E - e sin E for the solution at e = 0.9, M = 1",
          anomaly - 0.9 * sin(anomaly), 1.0);
    KeplerState now = kepler_predict(&steep, 3.0),
                later = kepler_predict(&steep, 3.0 + 2000.0 * PI);
    value("kepler-far-ahead", "change of place after 1000 periods at e = 0.9",
          hypot(now.x - later.x, now.y - later.y), 0.0);
}

static void fig_cluster(void)
{
    static Cluster c, kept;
    static float ratio[3][301], size[3][301];
    const double starts[] = {0.2, 0.5, 1.5};
    for (int i = 0; i < 3; i++) {
        if (cluster_start(&c, (ClusterStart){128, starts[i], 1}) != 0) {
            exit(1);
        }
        double mean = 0.0, all = 0.0;
        for (int k = 0; k <= 300; k++) {
            (void)cluster_bound(&c, &kept);
            ClusterSums sums = cluster_sums(&kept);
            double middle[3] = {0.0, 0.0, 0.0}, square = 0.0;
            for (int j = 0; j < kept.n; j++) {
                for (int d = 0; d < 3; d++) {
                    middle[d] += kept.x[j][d] / kept.n;
                }
            }
            for (int j = 0; j < kept.n; j++) {
                for (int d = 0; d < 3; d++) {
                    square += pow(kept.x[j][d] - middle[d], 2.0) / kept.n;
                }
            }
            xs[k] = (float)(0.1 * k);
            ratio[i][k] = (float)(2.0 * sums.kinetic / -sums.virial);
            size[i][k] = (float)sqrt(square);
            if (k > 100) {
                mean += ratio[i][k] / 200.0;
                sums = cluster_sums(&c);
                all += 2.0 * sums.kinetic / -sums.virial / 200.0;
            }
            for (int step = 0; step < 20; step++) {
                cluster_step(&c, 0.005);
            }
        }
        char id[40], what[96];
        (void)snprintf(id, sizeof id, "cluster-from-%.1f", starts[i]);
        (void)snprintf(what, sizeof what,
                       "mean 2K/abs(W) of the bound stars, t = 10 to 30, start at %.1f", starts[i]);
        value(id, what, mean, 1.0);
        (void)snprintf(id, sizeof id, "cluster-all-%.1f", starts[i]);
        value(id, "the same with the stars that were thrown out", all, 1.0);
    }
    Series ratios[] = {{"start at 0.2", ratio[0], "#1f77b4"},
                       {"start at 0.5", ratio[1], "#2ca02c"},
                       {"start at 1.5", ratio[2], "#d62728"}};
    plot("cluster-ratio.svg", "Virial ratio of 128 stars that hold together", "time t", "2K / |W|",
         301, ratios, 3);
    Series sizes[] = {{"start at 0.2", size[0], "#1f77b4"},
                      {"start at 0.5", size[1], "#2ca02c"},
                      {"start at 1.5", size[2], "#d62728"}};
    plot("cluster-size.svg", "Root mean square radius of the same stars", "time t", "radius", 301,
         sizes, 3);
}

static void fig_influence(void)
{
    static float ours[181], small[181], rule[181];
    const double moon = 1.0 / 81.3;
    for (int k = 0; k <= 180; k++) {
        double angle = PI * k / 180.0, c = cos(angle);
        xs[k] = (float)k;
        ours[k] = (float)(influence_switch((InfluencePlace){moon, angle}) / influence_radius(moon));
        small[k] =
            (float)(influence_switch((InfluencePlace){1e-4, angle}) / influence_radius(1e-4));
        rule[k] = (float)pow(1.0 + 3.0 * c * c, -0.1);
    }
    Series shapes[] = {{"m/M = 1/81.3, exact", ours, "#d62728"},
                       {"m/M = 1/10000, exact", small, "#1f77b4"},
                       {"(1 + 3 cos^2)^(-1/10)", rule, "#7f7f7f"}};
    plot("influence-switch.svg", "Distance of the switch from the moon in units of a (m/M)^(2/5)",
         "direction [degrees], 180 = towards the planet", "distance", 181, shapes, 3);

    static float slow[301], fast[301], sphere[301];
    for (int i = 0; i < 2; i++) {
        InfluenceShip ship;
        if (influence_launch(&ship, moon, (InfluenceLaunch){0.01, 2.0, i == 0 ? 0.9 : 1.1}) != 0) {
            exit(1);
        }
        int back = 0;
        for (int k = 0; k <= 300; k++) {
            xs[k] = (float)ship.time;
            (i == 0 ? slow : fast)[k] = (float)(back ? 0.0 : influence_distance(&ship));
            sphere[k] = (float)influence_radius(moon);
            for (int step = 0; step < 100; step++) {
                influence_step(&ship, 2e-5);
                back = back || influence_distance(&ship) < 0.005;
            }
        }
    }
    Series ways[] = {{"0.9 of the escape speed", slow, "#1f77b4"},
                     {"1.1 of the escape speed", fast, "#d62728"},
                     {"sphere of influence", sphere, "#7f7f7f"}};
    plot("influence-escape.svg", "Two launches from 0.01 a above the moon's centre, m/M = 1/81.3",
         "time (a month is 6.24)", "distance from the moon [a]", 301, ways, 3);
    value("influence-side", "switch at right angles for m/M = 1e-6, in a",
          influence_switch((InfluencePlace){1e-6, 0.5 * PI}), influence_radius(1e-6));
    value("influence-moon-near",
          "switch towards the planet for m/M = 1/81.3 (first term in the theory column)",
          influence_switch((InfluencePlace){moon, PI}), influence_radius(moon) * pow(4.0, -0.1));
}

int main(int argc, char **argv)
{
    (void)snprintf(dir, sizeof dir, "%s", argc > 1 ? argv[1] : "docs/theory/figures");
    values = fopen(path("values.md"), "w");
    if (!values) {
        (void)fprintf(stderr, "cannot write %s/values.md\n", dir);
        return 1;
    }
    (void)fprintf(
        values, "# Measured values\n\nWritten by `make theory-figs` (tests/theory_figs.c) from the "
                "program's own functions. Do not edit by hand.\n"
                "Units: lengths in L, times in T, with the star's GM = 1. The last column is the "
                "relative error; where the theory column is 0 it is the absolute value.\n\n"
                "| id | what is measured | measured | theory | error |\n|---|---|---|---|---|\n");
    fig_gravity();
    fig_period();
    fig_ellipse();
    fig_escape();
    fig_moon();
    fig_hohmann();
    fig_thrust();
    fig_apsides();
    val_rendezvous();
    val_verlet();
    fig_energy_drift();
    fig_order();
    fig_clearing();
    fig_fuel();
    fig_wobble();
    fig_boil();
    fig_tow();
    val_runs();
    fig_roche();
    fig_assist();
    fig_decay();
    fig_eight();
    fig_belt();
    fig_kepler();
    fig_cluster();
    fig_influence();
    int bad = ferror(values) != 0;
    if (fclose(values) != 0 || bad) {
        return 1;
    }
    return 0;
}
