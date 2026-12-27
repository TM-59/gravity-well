#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <termios.h>
#include <time.h>
#include <unistd.h>

#include "assist.h"
#include "belt.h"
#include "cluster.h"
#include "decay.h"
#include "eight.h"
#include "gif.h"
#include "influence.h"
#include "kepler.h"
#include "lagrange.h"
#include "orbit.h"
#include "render.h"
#include "roche.h"
#include "svg.h"

#define TRAIL 400
#define PI 3.14159265358979

/* Hohmann transfer 1 -> 2 with two impulsive burns, logged as CSV and SVG charts. */
static int headless(const char *dir)
{
    World w = world_default();
    w.moon_gm = 0.0;
    double r1 = 1.0, r2 = 2.0, a = 0.5 * (r1 + r2);
    Ship s = {r1, 0.0, 0.0, circular_speed(&w, r1)};
    double dv1 = sqrt(w.star_gm * (2.0 / r1 - 1.0 / a)) - s.vy;
    s.vy += dv1;
    double half = 0.5 * circular_period(&w, a), total = half + circular_period(&w, r2);
    double dt = 0.002, t = 0.0, e0 = ship_energy(&w, &s);
    enum { STRIDE = 25 };
    int n = (int)(total / dt) / STRIDE + 2, i = 0, burned = 0;
    /* One block for the five logged series: t, x, y, r and the energy error. */
    float *store = malloc((size_t)n * 5 * sizeof *store);
    if (!store) {
        return 1;
    }
    size_t len = (size_t)n;
    float *tt = store, *xs = store + len, *ys = store + 2 * len, *rr = store + 3 * len,
          *er = store + 4 * len;
    char path[512];
    (void)snprintf(path, sizeof path, "%s/run.csv", dir);
    FILE *csv = fopen(path, "w");
    if (!csv) {
        free(store);
        return 1;
    }
    (void)fprintf(csv, "t,x,y,r,energy\n");
    for (int k = 0; t < total && i < n; k++) {
        if (!burned && t >= half) {
            double r = hypot(s.x, s.y), vc = circular_speed(&w, r), sp = hypot(s.vx, s.vy);
            s.vx *= vc / sp;
            s.vy *= vc / sp;
            burned = 1;
            e0 = ship_energy(&w, &s);
        }
        if (k % STRIDE == 0) {
            tt[i] = (float)t;
            xs[i] = (float)s.x;
            ys[i] = (float)s.y;
            rr[i] = (float)hypot(s.x, s.y);
            er[i] = (float)(ship_energy(&w, &s) - e0);
            (void)fprintf(csv, "%.3f,%.5f,%.5f,%.5f,%.6f\n", t, s.x, s.y, rr[i],
                          ship_energy(&w, &s));
            i++;
        }
        orbit_step(&w, &s, t, (Burn){0.0, 0.0}, dt);
        t += dt;
    }
    if (fclose(csv) != 0) {
        free(store);
        return 1;
    }
    (void)snprintf(path, sizeof path, "%s/track.svg", dir);
    Series tr[] = {{"y", ys, "#1f77b4"}};
    if (svg_plot(path, &(Chart){"Hohmann transfer path (y vs x)", "x", "y"}, xs, i, tr, 1)) {
        free(store);
        return 1;
    }
    (void)snprintf(path, sizeof path, "%s/radius.svg", dir);
    Series ra[] = {{"r", rr, "#2ca02c"}};
    if (svg_plot(path, &(Chart){"Orbital radius during the transfer", "t", "r"}, tt, i, ra, 1)) {
        free(store);
        return 1;
    }
    (void)snprintf(path, sizeof path, "%s/energy.svg", dir);
    Series en[] = {{"E - E0 (after 2nd burn)", er, "#d62728"}};
    if (svg_plot(path, &(Chart){"Energy error of velocity Verlet", "t", "dE"}, tt, i, en, 1)) {
        free(store);
        return 1;
    }
    printf("dv1 %.4f, final r %.4f\n", dv1, hypot(s.x, s.y));
    free(store);
    return 0;
}

static int snapshot(void)
{
    World w = world_default();
    Ship s = {1.0, 0.0, 0.0, circular_speed(&w, 1.0)};
    static char buf[RENDER_COLS * RENDER_ROWS * 4];
    if (!render_frame(&w, &s, (RenderPose){0.0, PI / 2.0}, &s, 1, buf, sizeof buf)) {
        return 1;
    }
    (void)fputs(buf, stdout);
    return 0;
}

static int gif_colour(char c)
{
    if (c == '*') {
        return 2;
    }
    if (c == 'o') {
        return 5;
    }
    if (c == '.') {
        return 4;
    }
    if (c == '^' || c == 'v' || c == '<' || c == '>') {
        return 3;
    }
    return 1;
}

/* Scripted Hohmann transfer 1 -> 2 (burn, coast half an ellipse, circularise) as an animated GIF.
 */
static int gif_demo(const char *path)
{
    World w = world_default();
    double r1 = 1.0, r2 = 2.0, a = 0.5 * (r1 + r2);
    Ship s = {r1, 0.0, 0.0, circular_speed(&w, r1)};
    double dt = 0.004, t = 0.0;
    double t_burn1 = 0.25 * circular_period(&w, r1),
           t_burn2 = t_burn1 + 0.5 * circular_period(&w, a);
    double t_end = t_burn2 + 0.6 * circular_period(&w, r2);
    unsigned char pal[GIF_COLOURS][3] = {{8, 10, 24},    {235, 235, 235}, {255, 205, 60},
                                         {90, 210, 255}, {95, 100, 130},  {140, 160, 255}};
    const int scale = 3, cw = RENDER_COLS * 6 * scale, ch = RENDER_ROWS * 9 * scale;
    static unsigned char px[RENDER_COLS * 6 * 3 * RENDER_ROWS * 9 * 3];
    static char buf[RENDER_COLS * RENDER_ROWS * 4];
    static Ship trail[TRAIL];
    int tlen = 0, head = 0, b1 = 0, b2 = 0;
    Gif *g = gif_open(path, cw, ch, pal, 6);
    if (!g) {
        return 1;
    }
    for (int k = 0; t < t_end; k++) {
        if (!b1 && t >= t_burn1) {
            double v = sqrt(w.star_gm * (2.0 / r1 - 1.0 / a)), sp = hypot(s.vx, s.vy);
            s.vx *= v / sp;
            s.vy *= v / sp;
            b1 = 1;
        }
        if (!b2 && t >= t_burn2) {
            double r = hypot(s.x, s.y), vc = circular_speed(&w, r), sp = hypot(s.vx, s.vy);
            s.vx *= vc / sp;
            s.vy *= vc / sp;
            b2 = 1;
        }
        if (k % 8 == 0) {
            trail[head] = s;
            head = (head + 1) % TRAIL;
            if (tlen < TRAIL) {
                tlen++;
            }
        }
        if (k % 40 == 0) {
            render_frame(&w, &s, (RenderPose){t, atan2(s.vy, s.vx)}, trail, tlen, buf, sizeof buf);
            gif_draw_text(px, cw, ch, buf, scale, gif_colour);
            if (gif_frame(g, px, 0)) {
                return 1;
            }
        }
        orbit_step(&w, &s, t, (Burn){0.0, 0.0}, dt);
        t += dt;
    }
    render_frame(&w, &s, (RenderPose){t, atan2(s.vy, s.vx)}, trail, tlen, buf, sizeof buf);
    gif_draw_text(px, cw, ch, buf, scale, gif_colour);
    if (gif_frame(g, px, 200) || gif_close(g)) {
        return 1;
    }
    printf("final radius %.4f (target %.1f)\n", hypot(s.x, s.y), r2);
    return 0;
}

static struct termios saved;
static void restore(void)
{
    tcsetattr(STDIN_FILENO, TCSANOW, &saved);
    (void)fputs("\033[?25h", stdout);
}

static int play(void)
{
    if (!isatty(STDIN_FILENO)) {
        (void)fputs("interactive mode needs a terminal; try --snapshot\n", stderr);
        return 1;
    }
    tcgetattr(STDIN_FILENO, &saved);
    struct termios raw = saved;
    raw.c_lflag &= ~((tcflag_t)ICANON | (tcflag_t)ECHO);
    raw.c_cc[VMIN] = 0;
    raw.c_cc[VTIME] = 0;
    tcsetattr(STDIN_FILENO, TCSANOW, &raw);
    if (atexit(restore) != 0) {
        restore();
        return 1;
    }
    (void)fputs("\033[2J\033[?25l", stdout);

    World w = world_default();
    Ship s = {1.0, 0.0, 0.0, circular_speed(&w, 1.0)};
    static Ship trail[TRAIL];
    int tlen = 0, head = 0, paused = 0, frame = 0;
    double t = 0.0, heading = PI / 2.0, burn = 0.0;
    static char buf[RENDER_COLS * RENDER_ROWS * 4];
    struct timespec tick = {0, 40 * 1000000L};
    for (;;) {
        char c;
        burn = 0.0;
        while (read(STDIN_FILENO, &c, 1) == 1) {
            if (c == 'q') {
                return 0;
            }
            if (c == 'a') {
                heading += 0.2;
            }
            if (c == 'd') {
                heading -= 0.2;
            }
            if (c == 'w') {
                burn = 1.0;
            }
            if (c == 'p') {
                paused = !paused;
            }
        }
        if (!paused) {
            for (int k = 0; k < 10; k++) {
                orbit_step(&w, &s, t, (Burn){heading, burn}, 0.004);
                t += 0.004;
            }
            if (frame++ % 3 == 0) {
                trail[head] = s;
                head = (head + 1) % TRAIL;
                if (tlen < TRAIL) {
                    tlen++;
                }
            }
        }
        double mx, my;
        {
            const Vec2 moon = moon_position(&w, t);
            mx = moon.x;
            my = moon.y;
        }
        double r = hypot(s.x, s.y), dm = hypot(s.x - mx, s.y - my);
        render_frame(&w, &s, (RenderPose){t, heading}, trail, tlen, buf, sizeof buf);
        printf("\033[H%s", buf);
        printf("r %.2f  speed %.2f  energy %+.3f  moon dist %.2f  %s      \n", r, hypot(s.vx, s.vy),
               ship_energy(&w, &s), dm, burn > 0.0 ? "BURN" : "coast");
        puts("a/d turn  w burn (hold)  p pause  q quit    goal: rendezvous with the moon 'o'");
        (void)fflush(stdout);
        if (r < 0.1) {
            puts("\nCrashed into the star.");
            return 2;
        }
        double mvx = -moon_omega(&w) * my, mvy = moon_omega(&w) * mx;
        if (dm < 0.15 && hypot(s.vx - mvx, s.vy - mvy) < 0.25) {
            puts("\nRendezvous achieved!");
            return 0;
        }
        nanosleep(&tick, NULL);
    }
}

#define ROCHE_COLS 64
#define ROCHE_ROWS 25

/* One frame of the Roche view: the planet (O) at the centre, the moon (@) and its boulders (.)
 * seen from above, columns twice as dense as rows, scaled to 1.3 Roche limits. */
static void roche_frame(const RocheSim *sim, double limit, const char *eol)
{
    char grid[ROCHE_ROWS][ROCHE_COLS + 1];
    for (int r = 0; r < ROCHE_ROWS; r++) {
        memset(grid[r], ' ', ROCHE_COLS);
        grid[r][ROCHE_COLS] = '\0';
    }
    double scale = 0.5 * (ROCHE_ROWS - 1) / (1.3 * limit);
    for (int k = 0; k < sim->spec.boulders; k++) {
        int c = ROCHE_COLS / 2 + (int)lround(2.0 * scale * sim->x[k]);
        int r = ROCHE_ROWS / 2 - (int)lround(scale * sim->y[k]);
        if (r >= 0 && r < ROCHE_ROWS && c >= 0 && c < ROCHE_COLS) {
            grid[r][c] = '.';
        }
    }
    int mc = ROCHE_COLS / 2 + (int)lround(2.0 * scale * sim->d * cos(sim->theta));
    int mr = ROCHE_ROWS / 2 - (int)lround(scale * sim->d * sin(sim->theta));
    if (mr >= 0 && mr < ROCHE_ROWS && mc >= 0 && mc < ROCHE_COLS) {
        grid[mr][mc] = '@';
    }
    grid[ROCHE_ROWS / 2][ROCHE_COLS / 2] = 'O';
    for (int r = 0; r < ROCHE_ROWS; r++) {
        printf("%s%s", grid[r], eol);
    }
    printf("orbit %.3f = %.3f Roche limits   boulders shed %2d of %d   t %7.0f%s", sim->d,
           sim->d / limit, roche_sim_released(sim), sim->spec.boulders, sim->t, eol);
}

/* The Roche limit (handbook S35): lower a rubble moon until it is torn into a ring. Without a
 * terminal it lowers the moon to 0.85 Roche limits, lets 200 time units pass and prints once. */
static int roche_view(void)
{
    RocheSpec spec = {1.0, 1e-6, 0.01, 48};
    double limit = roche_breakup_distance(&spec, NULL);
    static RocheSim sim;
    if (roche_sim_init(&sim, spec, (RocheDescent){1.2 * limit, 1.2 * limit, 0.01 * limit}) != 0) {
        return 1;
    }
    if (!isatty(STDIN_FILENO)) {
        sim.d_stop = 0.85 * limit;
        while (sim.t < 235.0) {
            roche_sim_step(&sim, 0.02);
        }
        roche_frame(&sim, limit, "\n");
        return 0;
    }
    tcgetattr(STDIN_FILENO, &saved);
    struct termios raw = saved;
    raw.c_lflag &= ~((tcflag_t)ICANON | (tcflag_t)ECHO);
    raw.c_cc[VMIN] = 0;
    raw.c_cc[VTIME] = 0;
    tcsetattr(STDIN_FILENO, TCSANOW, &raw);
    if (atexit(restore) != 0) {
        restore();
        return 1;
    }
    (void)fputs("\033[2J\033[?25l", stdout);
    struct timespec tick = {0, 40 * 1000000L};
    for (;;) {
        char c;
        while (read(STDIN_FILENO, &c, 1) == 1) {
            if (c == 'q') {
                return 0;
            }
            if (c == 's') {
                sim.d_stop = fmax(0.6 * limit, sim.d_stop - 0.05 * limit);
            }
            if (c == 'r') {
                (void)roche_sim_init(&sim, spec,
                                     (RocheDescent){1.2 * limit, 1.2 * limit, 0.01 * limit});
            }
        }
        for (int k = 0; k < 50; k++) {
            roche_sim_step(&sim, 0.02);
        }
        (void)fputs("\033[H", stdout);
        roche_frame(&sim, limit, "\033[K\n");
        puts("s lower the moon by 0.05 Roche limits   r start again   q quit\033[K");
        (void)fflush(stdout);
        nanosleep(&tick, NULL);
    }
}

#define AS_COLS 61
#define AS_ROWS 17

/* One frame of the assist view: the two asymptotes of the flyby around the planet (O), the way
 * in (-) and the way out (*) turned by the measured angle, and the numbers. The planet moves up
 * the screen at U = 1 in the star's frame. */
static void assist_frame(AssistSpec spec, const char *eol)
{
    AssistResult r = assist_flyby(spec);
    if (!r.ok) {
        return;
    }
    char g[AS_ROWS][AS_COLS + 1];
    for (int i = 0; i < AS_ROWS; i++) {
        memset(g[i], ' ', AS_COLS);
        g[i][AS_COLS] = '\0';
    }
    double side = spec.b > 0.0 ? 1.0 : -1.0; /* the outgoing velocity turns towards the planet */
    double ox = cos(r.turn), oy = -side * sin(r.turn);
    for (int k = 1; k <= 30; k++) {
        int cin = AS_COLS / 2 - k, rin = AS_ROWS / 2 - (int)side;
        if (cin >= 0 && rin >= 0 && rin < AS_ROWS) {
            g[rin][cin] = '-';
        }
        int cout = AS_COLS / 2 + (int)lround(k * ox),
            rout = AS_ROWS / 2 - (int)lround(0.5 * k * oy);
        if (cout >= 0 && cout < AS_COLS && rout >= 0 && rout < AS_ROWS) {
            g[rout][cout] = '*';
        }
    }
    g[AS_ROWS / 2][AS_COLS / 2] = 'O';
    for (int i = 0; i < AS_ROWS; i++) {
        printf(" %s%s", g[i], eol);
    }
    printf("b %+.1f  v_inf %.2f  turn %5.1f deg  |dv| %.3f  periapsis %.3f%s", spec.b, spec.vinf,
           r.turn * 180.0 / PI, r.dv, r.periapsis, eol);
    printf("star frame: speed %.3f in, %.3f out (%+.3f)%s", r.speed_in, r.speed_out,
           r.speed_out - r.speed_in, eol);
}

/* Gravity assist (handbook S36): change the impact parameter and the approach speed and read
 * the turn and the speed gained or lost. Without a terminal it prints b = -3 and b = +3. */
static int assist_view(void)
{
    if (!isatty(STDIN_FILENO)) {
        assist_frame((AssistSpec){1.0, -3.0, 1.0, 0.0, 1.0}, "\n");
        assist_frame((AssistSpec){1.0, 3.0, 1.0, 0.0, 1.0}, "\n");
        return 0;
    }
    tcgetattr(STDIN_FILENO, &saved);
    struct termios raw = saved;
    raw.c_lflag &= ~((tcflag_t)ICANON | (tcflag_t)ECHO);
    raw.c_cc[VMIN] = 0;
    raw.c_cc[VTIME] = 0;
    tcsetattr(STDIN_FILENO, TCSANOW, &raw);
    if (atexit(restore) != 0) {
        restore();
        return 1;
    }
    (void)fputs("\033[2J\033[?25l", stdout);
    int b = -30, v = 10; /* tenths */
    struct timespec tick = {0, 50 * 1000000L};
    for (;;) {
        char c;
        while (read(STDIN_FILENO, &c, 1) == 1) {
            if (c == 'q') {
                return 0;
            }
            if (c == 'w' && b < 100) {
                b += b == -5 ? 10 : 5;
            }
            if (c == 's' && b > -100) {
                b -= b == 5 ? 10 : 5;
            }
            if (c == 'f' && v < 30) {
                v++;
            }
            if (c == 'g' && v > 2) {
                v--;
            }
        }
        (void)fputs("\033[H", stdout);
        assist_frame((AssistSpec){1.0, b / 10.0, v / 10.0, 0.0, 1.0}, "\033[K\n");
        puts("w/s impact parameter  f/g approach speed  q quit   (the planet moves up at U = "
             "1)\033[K");
        (void)fflush(stdout);
        nanosleep(&tick, NULL);
    }
}

#define DECAY_ORBITS 400

/* One reading of the decay view: the radius at each node pass as a falling bar chart (one row
 * per 10 orbits), the orbits until the satellite reaches the ground, and the first orbit's loss
 * against 2 pi B rho a^2. */
static void decay_frame(Atmosphere atm, double start, const char *eol)
{
    static double radii[DECAY_ORBITS];
    int passes = decay_run(atm, start, (DecayOut){DECAY_ORBITS, radii});
    if (passes < 2) {
        printf("the orbit does not complete a turn%s", eol);
        return;
    }
    static const char bar[] = "############################################################";
    for (int k = 0; k < passes; k += passes / 12 + 1) {
        int len = (int)lround(60.0 * (radii[k] - 1.0) / (start - 1.0));
        printf("orbit %4d  altitude %.5f %.*s%s", k + 1, radii[k] - 1.0, len < 0 ? 0 : len, bar,
               eol);
    }
    double mean = 0.5 * (radii[0] + radii[1]);
    printf("start altitude %.3f  B %.2f  %s after %d orbits%s", start - 1.0, atm.ballistic,
           passes < DECAY_ORBITS ? "down" : "still up", passes, eol);
    printf("first orbit lost %.3e, estimate 2 pi B rho a^2 = %.3e%s", radii[0] - radii[1],
           2.0 * PI * atm.ballistic * decay_density(atm, mean) * mean * mean, eol);
}

/* Orbital decay (handbook S37): change the starting altitude and the ballistic coefficient and
 * see how many orbits the satellite lasts. Without a terminal it prints a start at 0.08. */
static int decay_view(void)
{
    if (!isatty(STDIN_FILENO)) {
        decay_frame((Atmosphere){1e-3, 0.02, 1.0}, 1.08, "\n");
        return 0;
    }
    tcgetattr(STDIN_FILENO, &saved);
    struct termios raw = saved;
    raw.c_lflag &= ~((tcflag_t)ICANON | (tcflag_t)ECHO);
    raw.c_cc[VMIN] = 0;
    raw.c_cc[VTIME] = 0;
    tcsetattr(STDIN_FILENO, TCSANOW, &raw);
    if (atexit(restore) != 0) {
        restore();
        return 1;
    }
    (void)fputs("\033[2J\033[?25l", stdout);
    int altitude = 8, ballistic = 10; /* hundredths of a radius, tenths */
    struct timespec tick = {0, 100 * 1000000L};
    for (;;) {
        char c;
        while (read(STDIN_FILENO, &c, 1) == 1) {
            if (c == 'q') {
                return 0;
            }
            if (c == 'w' && altitude < 15) {
                altitude++;
            }
            if (c == 's' && altitude > 3) {
                altitude--;
            }
            if (c == 'b' && ballistic < 50) {
                ballistic++;
            }
            if (c == 'v' && ballistic > 1) {
                ballistic--;
            }
        }
        (void)fputs("\033[H\033[J", stdout);
        decay_frame((Atmosphere){1e-3, 0.02, ballistic / 10.0}, 1.0 + altitude / 100.0, "\033[K\n");
        puts("w/s raise / lower the start  b/v more / less drag (B)  q quit\033[K");
        (void)fflush(stdout);
        nanosleep(&tick, NULL);
    }
}

#define EIGHT_COLS 70
#define EIGHT_ROWS 17
#define EIGHT_TRAIL 240
#define EIGHT_SCALE 15.0 /* rows per unit of length; columns are twice as dense */

/* The three stars of the figure-eight view, the undisturbed eight beside them for comparison,
 * and where the stars have just been. */
typedef struct {
    EightState stars;
    EightState exact;
    double time;
    double trail[EIGHT_TRAIL][EIGHT_BODIES][2];
    int marks;
} EightView;

static void eight_reset(EightView *view)
{
    eight_start(&view->stars);
    view->exact = view->stars;
    view->time = 0.0;
    view->marks = 0;
}

/* Advances the view by `parts` sixtieths of a period, leaving a trail mark after each. */
static void eight_run(EightView *view, int parts)
{
    for (int k = 0; k < parts; k++) {
        double span = eight_period() / 60.0;
        if (eight_advance(&view->stars, span, 100) != 0 ||
            eight_advance(&view->exact, span, 100) != 0) {
            return;
        }
        view->time += span;
        int slot = view->marks % EIGHT_TRAIL;
        memcpy(view->trail[slot], view->stars.x, sizeof view->trail[slot]);
        view->marks++;
    }
}

/* Raises the speed of the third star by the given share. */
static void eight_nudge(EightView *view, double share)
{
    view->stars.v[2][0] *= 1.0 + share;
    view->stars.v[2][1] *= 1.0 + share;
}

static void eight_mark(char grid[EIGHT_ROWS][EIGHT_COLS + 1], const double at[2], char mark)
{
    int c = EIGHT_COLS / 2 + (int)lround(2.0 * EIGHT_SCALE * at[0]);
    int r = EIGHT_ROWS / 2 - (int)lround(EIGHT_SCALE * at[1]);
    if (r >= 0 && r < EIGHT_ROWS && c >= 0 && c < EIGHT_COLS) {
        grid[r][c] = mark;
    }
}

/* One frame of the figure-eight view: the trails (.) and the three stars (1 2 3), then the time
 * in periods, the energy, the angular momentum and the distance from the undisturbed eight. */
static void eight_frame(const EightView *view, const char *eol)
{
    char grid[EIGHT_ROWS][EIGHT_COLS + 1];
    for (int r = 0; r < EIGHT_ROWS; r++) {
        memset(grid[r], ' ', EIGHT_COLS);
        grid[r][EIGHT_COLS] = '\0';
    }
    int kept = view->marks < EIGHT_TRAIL ? view->marks : EIGHT_TRAIL;
    for (int k = 0; k < kept; k++) {
        for (int i = 0; i < EIGHT_BODIES; i++) {
            eight_mark(grid, view->trail[k][i], '.');
        }
    }
    for (int i = 0; i < EIGHT_BODIES; i++) {
        eight_mark(grid, view->stars.x[i], (char)('1' + i));
    }
    for (int r = 0; r < EIGHT_ROWS; r++) {
        printf("%s%s", grid[r], eol);
    }
    printf("t %6.2f periods   energy %.6f   angular momentum %+.5f   off the eight by %.4f%s",
           view->time / eight_period(), eight_energy(&view->stars),
           eight_angular_momentum(&view->stars), eight_gap(&view->stars, 0, &view->exact), eol);
}

/* The figure-eight choreography (handbook S38): three equal stars chase each other round one
 * curve; nudge one and watch the eight wobble or break. Without a terminal it prints the stars
 * after one period, and again five periods after a nudge of one part in a hundred. */
static int eight_view(void)
{
    static EightView view;
    eight_reset(&view);
    if (!isatty(STDIN_FILENO)) {
        eight_run(&view, 60);
        eight_frame(&view, "\n");
        eight_nudge(&view, 0.01);
        eight_run(&view, 300);
        eight_frame(&view, "\n");
        return 0;
    }
    tcgetattr(STDIN_FILENO, &saved);
    struct termios raw = saved;
    raw.c_lflag &= ~((tcflag_t)ICANON | (tcflag_t)ECHO);
    raw.c_cc[VMIN] = 0;
    raw.c_cc[VTIME] = 0;
    tcsetattr(STDIN_FILENO, TCSANOW, &raw);
    if (atexit(restore) != 0) {
        restore();
        return 1;
    }
    (void)fputs("\033[2J\033[?25l", stdout);
    struct timespec tick = {0, 40 * 1000000L};
    for (;;) {
        char c;
        while (read(STDIN_FILENO, &c, 1) == 1) {
            if (c == 'q') {
                return 0;
            }
            if (c == 'n') {
                eight_nudge(&view, 0.01);
            }
            if (c == 'N') {
                eight_nudge(&view, 0.1);
            }
            if (c == 'r') {
                eight_reset(&view);
            }
        }
        eight_run(&view, 1);
        (void)fputs("\033[H", stdout);
        eight_frame(&view, "\033[K\n");
        puts("n nudge star 3 by 1 %   N by 10 %   r start again   q quit\033[K");
        (void)fflush(stdout);
        nanosleep(&tick, NULL);
    }
}

#define BELT_COLS 64
#define BELT_ROWS 10
#define BELT_FIRST 0.36 /* starting radius of the first asteroid; the last is at 0.864 */
#define BELT_STEP 0.008

/* One frame of the belt view: 64 asteroids from 0.36 to 0.864 of the planet's distance, each
 * followed for `periods` planet periods; a column shows the largest eccentricity it reached
 * (one row per 0.04, x when it was lost), the row below which asteroids are still on quiet
 * orbits, and the last row where the resonances are. */
static void belt_frame(double mu, int periods, const char *eol)
{
    const BeltSpec spec = {mu, periods, 400};
    const int marks[5][2] = {{3, 1}, {5, 2}, {2, 1}, {5, 3}, {3, 2}};
    double height[BELT_COLS];
    int lost[BELT_COLS], quiet = 0;
    for (int c = 0; c < BELT_COLS; c++) {
        BeltFate fate = {0.0, 0.0, 0.0, 1};
        (void)belt_run(&spec, (BeltStart){BELT_FIRST + BELT_STEP * c, 2.4 * c}, &fate);
        height[c] = fate.e_max;
        lost[c] = fate.lost;
        quiet += !fate.lost && fate.e_max <= 0.1;
    }
    char line[BELT_COLS + 1];
    line[BELT_COLS] = '\0';
    for (int r = BELT_ROWS; r >= 1; r--) {
        for (int c = 0; c < BELT_COLS; c++) {
            char mark = ' ';
            if (lost[c]) {
                mark = 'x';
            } else if (height[c] >= 0.04 * r - 0.02) {
                mark = '#';
            }
            line[c] = mark;
        }
        printf(" %s  e %.2f%s", line, 0.04 * r, eol);
    }
    for (int c = 0; c < BELT_COLS; c++) {
        line[c] = !lost[c] && height[c] <= 0.1 ? 'o' : ' ';
    }
    printf(" %s  left%s", line, eol);
    memset(line, '-', BELT_COLS);
    for (int k = 0; k < 5; k++) {
        int c = (int)lround((belt_resonance(marks[k][0], marks[k][1]) - BELT_FIRST) / BELT_STEP);
        if (c >= 0 && c < BELT_COLS) {
            line[c] = '^';
        }
    }
    printf(" %s  ^ 3:1 5:2 2:1 5:3 3:2%s", line, eol);
    printf("planet mass %.5f   %d planet periods   %d of %d asteroids left on quiet orbits%s", mu,
           periods, quiet, BELT_COLS, eol);
}

/* Orbital resonance (handbook S39): scatter asteroids inside a planet's orbit and see where
 * their orbits are stirred. Without a terminal it prints a planet of mass 0.001 after 100
 * periods. */
static int belt_view(void)
{
    int mass = 3, time = 2; /* mass 0.000125 * 2^mass, periods 25 * 2^time */
    if (!isatty(STDIN_FILENO)) {
        belt_frame(1e-3, 100, "\n");
        return 0;
    }
    tcgetattr(STDIN_FILENO, &saved);
    struct termios raw = saved;
    raw.c_lflag &= ~((tcflag_t)ICANON | (tcflag_t)ECHO);
    raw.c_cc[VMIN] = 0;
    raw.c_cc[VTIME] = 0;
    tcsetattr(STDIN_FILENO, TCSANOW, &raw);
    if (atexit(restore) != 0) {
        restore();
        return 1;
    }
    (void)fputs("\033[2J\033[?25l", stdout);
    struct timespec tick = {0, 50 * 1000000L};
    int drawn = 0;
    for (;;) {
        char c;
        while (read(STDIN_FILENO, &c, 1) == 1) {
            if (c == 'q') {
                return 0;
            }
            if (c == 'm' && mass < 6) {
                mass++;
                drawn = 0;
            }
            if (c == 'n' && mass > 0) {
                mass--;
                drawn = 0;
            }
            if (c == 't' && time < 4) {
                time++;
                drawn = 0;
            }
            if (c == 'r' && time > 0) {
                time--;
                drawn = 0;
            }
        }
        if (!drawn) {
            (void)fputs("\033[H", stdout);
            belt_frame(0.000125 * pow(2.0, mass), (int)lround(25.0 * pow(2.0, time)), "\033[K\n");
            puts("m/n heavier / lighter planet  t/r longer / shorter time  q quit\033[K");
            (void)fflush(stdout);
            drawn = 1;
        }
        nanosleep(&tick, NULL);
    }
}

/* The canvas of the views below: a character is twice as high as wide, so a unit is as many rows as
 * half its columns. */
#define CANVAS_COLS 76
#define CANVAS_ROWS 21

typedef struct {
    double cx, cy, columns; /* centre of the view; columns per unit of length */
    char at[CANVAS_ROWS][CANVAS_COLS + 1];
} Canvas;

static void canvas_clear(Canvas *canvas)
{
    for (int r = 0; r < CANVAS_ROWS; r++) {
        memset(canvas->at[r], ' ', CANVAS_COLS);
        canvas->at[r][CANVAS_COLS] = '\0';
    }
}

static void canvas_mark(Canvas *canvas, const double place[2], char mark)
{
    double c = 0.5 * CANVAS_COLS + (place[0] - canvas->cx) * canvas->columns;
    double r = 0.5 * CANVAS_ROWS - 0.5 * (place[1] - canvas->cy) * canvas->columns;
    if (c >= 0.0 && c < CANVAS_COLS && r >= 0.0 && r < CANVAS_ROWS) {
        canvas->at[(int)r][(int)c] = mark;
    }
}

static void canvas_print(const Canvas *canvas, const char *eol)
{
    for (int r = 0; r < CANVAS_ROWS; r++) {
        printf(" %s%s", canvas->at[r], eol);
    }
}

/* Keys one by one and an empty screen until the program ends. Returns 0, or -1. */
static int raw_screen(void)
{
    tcgetattr(STDIN_FILENO, &saved);
    struct termios raw = saved;
    raw.c_lflag &= ~((tcflag_t)ICANON | (tcflag_t)ECHO);
    raw.c_cc[VMIN] = 0;
    raw.c_cc[VTIME] = 0;
    tcsetattr(STDIN_FILENO, TCSANOW, &raw);
    if (atexit(restore) != 0) {
        restore();
        return -1;
    }
    (void)fputs("\033[2J\033[?25l", stdout);
    return 0;
}

static void end_frame(void)
{
    struct timespec tick = {0, 50 * 1000000L};
    (void)fflush(stdout);
    nanosleep(&tick, NULL);
}

typedef struct {
    KeplerOrbit orbit;
    KeplerState ship, aim; /* now, and where Kepler's equation puts the ship at the time due */
    double time, ahead, due;
    double miss; /* distance between ship and aim when the time came, or NaN */
} PredictView;

static void predict_aim(PredictView *view)
{
    view->due = view->time + view->ahead;
    view->aim = kepler_predict(&view->orbit, view->due);
}

static void predict_start(PredictView *view)
{
    view->time = 0.0;
    view->miss = NAN;
    view->ship = kepler_predict(&view->orbit, 0.0);
    predict_aim(view);
}

/* Fly for 0.05, stopping at the time due to compare. */
static void predict_fly(PredictView *view)
{
    double rest = 0.05;
    while (rest > 0.0) {
        double leg = fmin(rest, view->due - view->time);
        for (int step = 0; step < 100; step++) {
            kepler_step(&view->ship, leg / 100.0);
        }
        rest -= leg;
        view->time += leg;
        if (view->due - view->time < 1e-9) {
            view->miss = hypot(view->ship.x - view->aim.x, view->ship.y - view->aim.y);
            predict_aim(view);
        }
    }
}

static void predict_frame(const PredictView *view, const char *eol)
{
    static Canvas canvas;
    canvas.cx = -view->orbit.a * view->orbit.e;
    canvas.cy = 0.0;
    canvas.columns = 11.4;
    canvas_clear(&canvas);
    double period = kepler_period(&view->orbit);
    for (int k = 0; k < 720; k++) {
        KeplerState s = kepler_predict(&view->orbit, period * k / 720.0);
        canvas_mark(&canvas, (double[2]){s.x, s.y}, '.');
    }
    canvas_mark(&canvas, (double[2]){0.0, 0.0}, '*');
    canvas_mark(&canvas, (double[2]){view->aim.x, view->aim.y}, 'x');
    canvas_mark(&canvas, (double[2]){view->ship.x, view->ship.y}, 'S');
    canvas_print(&canvas, eol);
    printf("e %.2f  period %.2f  t %6.2f  x: the ship at t = %.2f, by E - e sin E = M%s",
           view->orbit.e, period, view->time, view->due, eol);
    if (isnan(view->miss)) {
        printf("the ship has not come to an x yet%s", eol);
    } else {
        printf("the last x was missed by %.1e%s", view->miss, eol);
    }
}

/* Kepler's equation (handbook S40): mark where the ship will be, then fly there step by step.
 * Without a terminal it prints one prediction and the arrival. */
static int predict_view(void)
{
    PredictView view = {.orbit = {1.8, 0.6}, .ahead = 4.0};
    predict_start(&view);
    if (!isatty(STDIN_FILENO)) {
        predict_frame(&view, "\n");
        for (int k = 0; k < 80; k++) {
            predict_fly(&view);
        }
        predict_frame(&view, "\n");
        return 0;
    }
    if (raw_screen() != 0) {
        return 1;
    }
    for (;;) {
        char c;
        while (read(STDIN_FILENO, &c, 1) == 1) {
            if (c == 'q') {
                return 0;
            }
            if ((c == 'w' && view.orbit.e < 0.85) || (c == 's' && view.orbit.e > 0.05)) {
                view.orbit.e += c == 'w' ? 0.1 : -0.1;
                predict_start(&view);
            }
            if ((c == 'd' && view.ahead < 14.5) || (c == 'a' && view.ahead > 1.0)) {
                view.ahead += c == 'd' ? 0.5 : -0.5;
                predict_aim(&view);
            }
        }
        predict_fly(&view);
        (void)fputs("\033[H", stdout);
        predict_frame(&view, "\033[K\n");
        puts("w/s longer / rounder orbit  a/d predict a shorter / longer time ahead  q quit\033[K");
        end_frame();
    }
}

static void cluster_frame(const Cluster *c, const char *eol)
{
    static Canvas canvas;
    static Cluster kept;
    canvas = (Canvas){.columns = 14.0};
    canvas_clear(&canvas);
    for (int i = 0; i < c->n; i++) {
        canvas_mark(&canvas, c->x[i], '*');
    }
    canvas_print(&canvas, eol);
    int left = cluster_bound(c, &kept);
    ClusterSums sums = cluster_sums(&kept);
    double ratio = 2.0 * sums.kinetic / -sums.virial;
    char bar[41];
    int filled = (int)lround(20.0 * fmin(ratio, 2.0));
    for (int k = 0; k < 40; k++) {
        char empty = k == 19 ? '|' : ' ';
        bar[k] = k < filled ? '=' : empty;
    }
    bar[40] = '\0';
    printf("t %5.2f   2K/|W| %.3f [%s]   %d thrown out%s", c->time, ratio, bar, left, eol);
}

/* The virial theorem (handbook S41): a cold cluster falls together, bounces and settles at the
 * mark 1. Without a terminal it prints t = 0, the collapse and t = 15. */
static int cluster_view(void)
{
    static Cluster c;
    ClusterStart start = {128, 0.1, 1};
    if (cluster_start(&c, start) != 0) {
        return 1;
    }
    if (!isatty(STDIN_FILENO)) {
        for (int step = 0; step <= 3000; step++) {
            if (step == 0 || step == 240 || step == 3000) {
                cluster_frame(&c, "\n");
            }
            cluster_step(&c, 0.005);
        }
        return 0;
    }
    if (raw_screen() != 0) {
        return 1;
    }
    int paused = 0;
    for (;;) {
        char key;
        int again = 0;
        while (read(STDIN_FILENO, &key, 1) == 1) {
            if (key == 'q') {
                return 0;
            }
            if (key == 'p') {
                paused = !paused;
            }
            if (key == ' ') {
                start.seed++;
                again = 1;
            }
            if ((key == 'w' && start.ratio < 1.85) || (key == 's' && start.ratio > 0.05)) {
                start.ratio = fmax(0.0, start.ratio + (key == 'w' ? 0.1 : -0.1));
                again = 1;
            }
        }
        if (again && cluster_start(&c, start) != 0) {
            return 1;
        }
        for (int step = 0; step < 6 && !paused; step++) {
            cluster_step(&c, 0.005);
        }
        (void)fputs("\033[H", stdout);
        cluster_frame(&c, "\033[K\n");
        printf(
            "started at %.1f   w/s warmer / colder start  space new stars  p pause  q quit\033[K\n",
            start.ratio);
        end_frame();
    }
}

#define INFLUENCE_MOON (1.0 / 81.3)
#define INFLUENCE_FROM 0.01
#define INFLUENCE_TRAIL 4000

typedef struct {
    InfluenceShip ship;
    InfluenceLaunch launch;
    double trail[INFLUENCE_TRAIL][2]; /* places relative to the moon, not rotating */
    int used, crashed;
    double switched; /* time at which the planet became the better centre, or NaN */
} InfluenceView;

static int influence_begin(InfluenceView *view)
{
    view->used = view->crashed = 0;
    view->switched = NAN;
    return influence_launch(&view->ship, INFLUENCE_MOON, view->launch);
}

static void influence_fly(InfluenceView *view)
{
    for (int step = 0; step < 400 && !view->crashed; step++) {
        influence_step(&view->ship, 2.5e-5);
        view->crashed = influence_distance(&view->ship) < 0.5 * INFLUENCE_FROM;
        if (isnan(view->switched) && influence_ratio(&view->ship) > 1.0) {
            view->switched = view->ship.time;
        }
    }
    if (view->used < INFLUENCE_TRAIL && !view->crashed) {
        double angle = sqrt(1.0 + INFLUENCE_MOON) * view->ship.time;
        view->trail[view->used][0] = view->ship.x - cos(angle);
        view->trail[view->used][1] = view->ship.y - sin(angle);
        view->used++;
    }
}

static void influence_frame(const InfluenceView *view, const char *eol)
{
    static Canvas canvas;
    canvas = (Canvas){.columns = 110.0};
    canvas_clear(&canvas);
    double angle = sqrt(1.0 + INFLUENCE_MOON) * view->ship.time;
    for (int k = 0; k < 360; k++) {
        double turn = 0.01745329251994330 * k;
        double r = influence_switch((InfluencePlace){INFLUENCE_MOON, turn});
        canvas_mark(&canvas, (double[2]){r * cos(angle + turn), r * sin(angle + turn)}, '.');
    }
    for (int k = 0; k < view->used; k++) {
        canvas_mark(&canvas, view->trail[k], '-');
    }
    canvas_mark(&canvas, (double[2]){0.0, 0.0}, 'M');
    if (view->used > 0) {
        canvas_mark(&canvas, view->trail[view->used - 1], view->crashed ? '#' : 'S');
    }
    canvas_print(&canvas, eol);
    double r = influence_distance(&view->ship);
    const char *centre = influence_ratio(&view->ship) < 1.0 ? "the moon" : "the planet";
    printf("launched at %.2f of the escape speed   t %.2f   %.3f from the moon   best centre: %s%s",
           view->launch.speed, view->ship.time, r, view->crashed ? "back on the moon" : centre,
           eol);
    if (isnan(view->switched)) {
        printf("dots: the switch, about (m/M)^(2/5) = %.3f from the moon M%s",
               influence_radius(INFLUENCE_MOON), eol);
    } else {
        printf("crossed the dots at t = %.2f: from there on it orbits the planet%s", view->switched,
               eol);
    }
}

/* The sphere of influence (handbook S42): launch a ship from the moon and see whose orbit it is on.
 * Without a terminal it prints a launch below and one above the escape speed. */
static int influence_view(void)
{
    static InfluenceView view = {.launch = {INFLUENCE_FROM, 2.0, 0.95}};
    if (influence_begin(&view) != 0) {
        return 1;
    }
    if (!isatty(STDIN_FILENO)) {
        for (int k = 0; k < 2; k++) {
            view.launch.speed = k == 0 ? 0.95 : 1.05;
            if (influence_begin(&view) != 0) {
                return 1;
            }
            for (int frame = 0; frame < 60; frame++) {
                influence_fly(&view);
            }
            influence_frame(&view, "\n");
        }
        return 0;
    }
    if (raw_screen() != 0) {
        return 1;
    }
    for (;;) {
        char c;
        int again = 0;
        while (read(STDIN_FILENO, &c, 1) == 1) {
            if (c == 'q') {
                return 0;
            }
            if ((c == 'w' && view.launch.speed < 1.495) ||
                (c == 's' && view.launch.speed > 0.505)) {
                view.launch.speed += c == 'w' ? 0.01 : -0.01;
                again = 1;
            }
            if (c == 'a' || c == 'd') {
                view.launch.direction += c == 'a' ? 0.2 : -0.2;
                again = 1;
            }
            again = again || c == ' ';
        }
        if (again && influence_begin(&view) != 0) {
            return 1;
        }
        influence_fly(&view);
        (void)fputs("\033[H", stdout);
        influence_frame(&view, "\033[K\n");
        puts("w/s faster / slower launch  a/d turn it  space launch again  q quit\033[K");
        end_frame();
    }
}

int main(int argc, char **argv)
{
    if (argc > 1 && strcmp(argv[1], "--lagrange") == 0) {
        return lagrange_output(argc > 2 ? argv[2] : ".");
    }
    if (argc > 1 && strcmp(argv[1], "--predict") == 0) {
        return predict_view();
    }
    if (argc > 1 && strcmp(argv[1], "--cluster") == 0) {
        return cluster_view();
    }
    if (argc > 1 && strcmp(argv[1], "--influence") == 0) {
        return influence_view();
    }
    if (argc > 1 && strcmp(argv[1], "--belt") == 0) {
        return belt_view();
    }
    if (argc > 1 && strcmp(argv[1], "--eight") == 0) {
        return eight_view();
    }
    if (argc > 1 && strcmp(argv[1], "--decay") == 0) {
        return decay_view();
    }
    if (argc > 1 && strcmp(argv[1], "--assist") == 0) {
        return assist_view();
    }
    if (argc > 1 && strcmp(argv[1], "--roche") == 0) {
        return roche_view();
    }
    if (argc > 1 && strcmp(argv[1], "--headless") == 0) {
        return headless(argc > 2 ? argv[2] : ".");
    }
    if (argc > 1 && strcmp(argv[1], "--snapshot") == 0) {
        return snapshot();
    }
    if (argc > 1 && strcmp(argv[1], "--gif") == 0) {
        return gif_demo(argc > 2 ? argv[2] : "demo.gif");
    }
    return play();
}
