#include "influence.h"

#include <math.h>

typedef struct {
    double x, y;
} Pair;

static Pair moon_at(const InfluenceShip *ship)
{
    double angle = sqrt(1.0 + ship->moon) * ship->time;
    return (Pair){cos(angle), sin(angle)};
}

/* The pull of a unit mass at the origin on a body at p. */
static Pair pull(Pair p)
{
    double r = hypot(p.x, p.y);
    double k = -1.0 / (r * r * r);
    return (Pair){k * p.x, k * p.y};
}

/* Disturbance over main pull around the moon, divided by the same around the planet, for a ship at
 * p and a moon at m. */
static double compare(double moon, Pair p, Pair m)
{
    Pair d = {p.x - m.x, p.y - m.y};
    Pair planet = pull(p), planet_on_moon = pull(m), near = pull(d);
    double tide = hypot(planet.x - planet_on_moon.x, planet.y - planet_on_moon.y);
    /* The moon pulls the ship and, the other way, the planet the ship is measured from. */
    double disturbed = moon * hypot(near.x + planet_on_moon.x, near.y + planet_on_moon.y);
    double around_moon = tide / (moon * hypot(near.x, near.y));
    return around_moon / (disturbed / hypot(planet.x, planet.y));
}

double influence_radius(double moon) { return moon > 0.0 && moon < 1.0 ? pow(moon, 0.4) : NAN; }

double influence_switch(InfluencePlace place)
{
    if (!(place.moon > 0.0) || !(place.moon <= 0.1) || !isfinite(place.direction)) {
        return NAN;
    }
    const Pair m = {1.0, 0.0};
    double low = 1e-3 * influence_radius(place.moon), high = low;
    /* The first distance at which the planet is the better centre, found in small steps, then
     * halved. */
    double c = cos(place.direction), s = sin(place.direction);
    for (int k = 0; k < 1000; k++) {
        high = low * 1.02;
        if (compare(place.moon, (Pair){1.0 + high * c, high * s}, m) > 1.0) {
            break;
        }
        low = high;
    }
    for (int k = 0; k < 60; k++) {
        double half = 0.5 * (low + high);
        if (compare(place.moon, (Pair){1.0 + half * c, half * s}, m) > 1.0) {
            high = half;
        } else {
            low = half;
        }
    }
    return 0.5 * (low + high);
}

double influence_ratio(const InfluenceShip *ship)
{
    return compare(ship->moon, (Pair){ship->x, ship->y}, moon_at(ship));
}

int influence_launch(InfluenceShip *ship, double moon, InfluenceLaunch launch)
{
    if (!(moon >= 0.0) || !(moon <= 0.1) || !(launch.from > 0.0) || !(launch.from < 1.0) ||
        !isfinite(launch.direction) || !isfinite(launch.speed)) {
        return -1;
    }
    double c = cos(launch.direction), s = sin(launch.direction);
    double speed = launch.speed * sqrt(2.0 * moon / launch.from);
    *ship = (InfluenceShip){.moon = moon,
                            .x = 1.0 + launch.from * c,
                            .y = launch.from * s,
                            .vx = speed * c,
                            .vy = sqrt(1.0 + moon) + speed * s};
    return 0;
}

double influence_distance(const InfluenceShip *ship)
{
    Pair m = moon_at(ship);
    return hypot(ship->x - m.x, ship->y - m.y);
}

static InfluenceShip slope(const InfluenceShip *ship)
{
    Pair m = moon_at(ship);
    Pair planet = pull((Pair){ship->x, ship->y}), planet_on_moon = pull(m);
    InfluenceShip rate = {
        .time = 1.0, .x = ship->vx, .y = ship->vy, .vx = planet.x, .vy = planet.y};
    if (ship->moon > 0.0) {
        Pair near = pull((Pair){ship->x - m.x, ship->y - m.y});
        rate.vx += ship->moon * (near.x + planet_on_moon.x);
        rate.vy += ship->moon * (near.y + planet_on_moon.y);
    }
    return rate;
}

static InfluenceShip shifted(const InfluenceShip *ship, const InfluenceShip *rate, double dt)
{
    return (InfluenceShip){ship->moon,
                           ship->time + dt * rate->time,
                           ship->x + dt * rate->x,
                           ship->y + dt * rate->y,
                           ship->vx + dt * rate->vx,
                           ship->vy + dt * rate->vy};
}

void influence_step(InfluenceShip *ship, double dt)
{
    InfluenceShip k1 = slope(ship);
    InfluenceShip at = shifted(ship, &k1, 0.5 * dt);
    InfluenceShip k2 = slope(&at);
    at = shifted(ship, &k2, 0.5 * dt);
    InfluenceShip k3 = slope(&at);
    at = shifted(ship, &k3, dt);
    InfluenceShip k4 = slope(&at);
    *ship = shifted(ship, &k1, dt / 6.0);
    *ship = shifted(ship, &k2, dt / 3.0);
    *ship = shifted(ship, &k3, dt / 3.0);
    *ship = shifted(ship, &k4, dt / 6.0);
}
