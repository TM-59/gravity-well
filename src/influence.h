#ifndef INFLUENCE_H
#define INFLUENCE_H

/* A planet (GM = 1) and a moon on a circular orbit of radius 1 (handbook S42). Places and
 * velocities are relative to the planet and do not rotate; a month is 2 pi / sqrt(1 + moon). */
typedef struct {
    double moon; /* mass of the moon over that of the planet */
    double time;
    double x, y, vx, vy;
} InfluenceShip;

typedef struct {
    double from;      /* distance from the moon's centre */
    double direction; /* angle from the line planet to moon, outwards */
    double speed;     /* relative to the moon, in units of the escape speed */
} InfluenceLaunch;

typedef struct {
    double moon, direction;
} InfluencePlace;

/* moon^(2/5). NaN for a mass ratio outside (0, 1). */
double influence_radius(double moon);

/* The distance from the moon at which both descriptions are equally good, from the exact
 * accelerations. NaN for a mass ratio outside (0, 0.1]. */
double influence_switch(InfluencePlace place);

/* Disturbance over main pull around the moon, divided by the same around the planet: below 1 the
 * ship is better described as orbiting the moon. */
double influence_ratio(const InfluenceShip *ship);

/* The moon starts on the positive x axis. Returns 0, or -1 for a mass ratio outside [0, 0.1] or a
 * start outside (0, 1). */
int influence_launch(InfluenceShip *ship, double moon, InfluenceLaunch launch);
double influence_distance(const InfluenceShip *ship); /* from the moon */
void influence_step(InfluenceShip *ship, double dt);

#endif
