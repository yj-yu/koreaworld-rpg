/* Optional compiled weighted A* for roadpath.py (same result as its pure Python loop, which stays the reference
 * and the fallback). Built on first use by roadpath._native() with the system C compiler into a private temporary
 * directory; nothing is installed. Licence: same as the repository.
 *
 * Semantics copied from roadpath.RoadPaths.coarse / CellGraph.route: heap of (f, node) popped in lexicographic
 * order, a popped node is closed (popped again: skipped), the target ends the search when popped, an edge relaxes
 * when nd < g[b] even if b is closed (g and parent change, b is pushed again), f = nd + sqrt(dx*dx + dz*dz) * inv.
 * Compile without fast math and without floating point contraction so every operation rounds as in Python. */
#include <math.h>
#include <stdint.h>
#include <stdlib.h>

typedef struct { double f; int64_t v; } item;

static int less(const item *a, const item *b) { return a->f < b->f || (a->f == b->f && a->v < b->v); }

static void up(item *h, int64_t i) {
  item x = h[i];
  while (i > 0) { int64_t p = (i - 1) >> 1; if (!less(&x, &h[p])) break; h[i] = h[p]; i = p; }
  h[i] = x;
}

static void down(item *h, int64_t n, int64_t i) {
  item x = h[i];
  for (;;) {
    int64_t c = 2 * i + 1;
    if (c >= n) break;
    if (c + 1 < n && less(&h[c + 1], &h[c])) c++;
    if (!less(&h[c], &x)) break;
    h[i] = h[c]; i = c;
  }
  h[i] = x;
}

/* Returns the number of edges of the route s .. t written to out (adjacency slots, from s), -1 if t is not
 * reachable, -2 if out is too small, -3 on allocation failure. src: source node of every adjacency slot. gs, cs:
 * per node stamps (g valid, closed), caller owned, compared with stamp (> 0, new per call). expanded: number of
 * closed nodes. */
int64_t nsim_astar(const int64_t *st, const int64_t *nb, const int64_t *src, const double *w, const double *x,
                   const double *z, int64_t s, int64_t t, double inv, double *g, int64_t *par, int32_t *gs,
                   int32_t *cs, int32_t stamp, int64_t *out, int64_t max_out, int64_t *expanded) {
  int64_t cap = 1024, n = 0, nexp = 0, found = 0;
  item *h = (item *)malloc(sizeof(item) * cap);
  if (!h) return -3;
  double tx = x[t], tz = z[t], dx = x[s] - tx, dz = z[s] - tz;
  g[s] = 0.0; gs[s] = stamp; par[s] = -1;
  h[n].f = sqrt(dx * dx + dz * dz) * inv; h[n].v = s; n++;
  while (n > 0) {
    item top = h[0];
    h[0] = h[--n];
    if (n > 0) down(h, n, 0);
    int64_t a = top.v;
    if (cs[a] == stamp) continue;
    if (a == t) { found = 1; break; }
    cs[a] = stamp; nexp++;
    double ga = g[a];
    for (int64_t k = st[a]; k < st[a + 1]; k++) {
      int64_t b = nb[k];
      double nd = ga + w[k], gb = gs[b] == stamp ? g[b] : 1e30;
      if (nd < gb) {
        g[b] = nd; gs[b] = stamp; par[b] = k;
        if (n == cap) {
          item *h2 = (item *)realloc(h, sizeof(item) * cap * 2);
          if (!h2) { free(h); return -3; }
          h = h2; cap *= 2;
        }
        dx = x[b] - tx; dz = z[b] - tz;
        h[n].f = nd + sqrt(dx * dx + dz * dz) * inv; h[n].v = b; n++;
        up(h, n - 1);
      }
    }
  }
  free(h);
  *expanded = nexp;
  if (!found) return -1;
  int64_t m = 0;
  for (int64_t v = t; v != s; v = src[par[v]]) {
    if (m >= max_out) return -2;
    out[m++] = par[v];
  }
  for (int64_t i = 0, j = m - 1; i < j; i++, j--) { int64_t q = out[i]; out[i] = out[j]; out[j] = q; }
  return m;
}
