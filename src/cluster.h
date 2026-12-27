#ifndef CLUSTER_H
#define CLUSTER_H

/* A self-gravitating cluster of equal stars, total mass 1, G = 1 (handbook S41). */
enum { CLUSTER_STARS = 256 };
#define CLUSTER_SOFTENING 0.05

typedef struct {
    int n;
    double mass; /* of one star */
    double time;
    double x[CLUSTER_STARS][3], v[CLUSTER_STARS][3], a[CLUSTER_STARS][3];
} Cluster;

typedef struct {
    int n;         /* 2 to CLUSTER_STARS */
    double ratio;  /* 2 K / |W| at the start, 0 for stars at rest */
    unsigned seed; /* the same seed gives the same cluster */
} ClusterStart;

typedef struct {
    double kinetic, potential;
    double virial;       /* W, the sum of force times position; 2 K + W = 0 on average */
    double inertia_rate; /* time derivative of the moment of inertia */
} ClusterSums;

/* Stars spread evenly over a sphere of radius 1, centred and without momentum. Returns 0, or -1 for
 * a number of stars out of range or a negative ratio. */
int cluster_start(Cluster *c, ClusterStart start);

/* One kick-drift-kick step. */
void cluster_step(Cluster *c, double dt);

/* Energies in the frame of the centre of mass. */
ClusterSums cluster_sums(const Cluster *c);

/* The stars of c that hold together: those with positive energy among the rest are taken out, again
 * and again until none is left. Returns how many went. */
int cluster_bound(const Cluster *c, Cluster *kept);

#endif
