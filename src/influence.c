#include "influence.h"

#include <math.h>

/* Not implemented yet: every answer is NaN, so every check against theory fails. */
double influence_radius(double moon) { return NAN * moon; }
double influence_switch(InfluencePlace place) { return NAN * place.moon; }
double influence_ratio(const InfluenceShip *ship) { return NAN * ship->x; }

int influence_launch(InfluenceShip *ship, double moon, InfluenceLaunch launch)
{
    double none = NAN * launch.speed;
    *ship = (InfluenceShip){moon, 0.0, none, none, none, none};
    return -1;
}

double influence_distance(const InfluenceShip *ship) { return NAN * ship->x; }
void influence_step(InfluenceShip *ship, double dt) { ship->time += dt; }
