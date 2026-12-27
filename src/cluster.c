#include "cluster.h"

#include <math.h>
#include <string.h>

/* Not implemented yet: every cluster is refused, so every check against theory fails. */
int cluster_start(Cluster *c, ClusterStart start)
{
    memset(c, 0, sizeof *c);
    c->time = NAN * start.ratio;
    return -1;
}

void cluster_step(Cluster *c, double dt) { c->time += dt; }

ClusterSums cluster_sums(const Cluster *c)
{
    double none = NAN * c->time;
    return (ClusterSums){none, none, none, none};
}
