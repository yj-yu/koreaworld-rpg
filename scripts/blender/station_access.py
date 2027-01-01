"""Cut paving and stair edges along the rendered triangles on height_7_6.

The station approaches share the same ground sampler. Their origins, yaw
and vertical offsets differ. station_access.json describes contact surfaces
in local metres for these bakes and for scripts/fit-parnas.mjs.
"""
import json
from math import ceil, cos, floor, sin
from pathlib import Path

from station_artium_plaza import clip, edges, node

SITE = json.loads(Path(__file__).with_name('station_access.json').read_text())


def rect(u0, u1, v0, v1):
    return [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]


class Ground:
    def __init__(self, x, y, z, yaw):
        self.x, self.y, self.z = x, y, z
        self.c, self.s = cos(yaw), sin(yaw)

    def world(self, u, v):
        return self.x+self.c*u+self.s*v, self.z+self.c*v-self.s*u

    def local(self, x, z):
        dx, dz = x-self.x, z-self.z
        return self.c*dx-self.s*dz, self.c*dz+self.s*dx

    def height(self, u, v):
        x, z = self.world(u, v)
        a, b = floor(x/10)*10, floor(z/10)*10
        p, q = (x-a)/10, (z-b)/10
        y, h = node(a+10, b), node(a, b+10)
        if p+q <= 1:
            return p*y+q*h+(1-p-q)*node(a, b)-self.y
        return (1-q)*y+(1-p)*h+(p+q-1)*node(a+10, b+10)-self.y

    def point(self, u, v, lift):
        return u, self.height(u, v)+lift, v

    def surface(self, layer, poly, lift, base, uv, light=None, night=None):
        """Convex polygon in local x,z with independent light coordinates."""
        xs, zs = zip(*(self.world(u, v) for u, v in poly))
        planes = list(edges(poly))
        for x in range(10*floor(min(xs)/10), 10*ceil(max(xs)/10), 10):
            for z in range(10*floor(min(zs)/10), 10*ceil(max(zs)/10), 10):
                for step in (10, -10):
                    a, b = (x, z) if step > 0 else (x+10, z+10)
                    triangle = [self.local(a, b), self.local(a+step, b), self.local(a, b+step)]
                    points = clip(triangle, planes)
                    for i in range(2, len(points)):
                        tri = [points[0], points[i-1], points[i]]
                        (l, k), (q, r), (m, n) = tri
                        if abs((q-l)*(n-k)-(r-k)*(m-l)) < .0002:
                            continue
                        layer.panel([self.point(u,v,lift) for u,v in tri], (0,1,0),
                                    base, [uv(u,v) for u,v in tri], light,
                                    [night(u,v) for u,v in tri] if night else None)

    def edge(self, layer, start, end, low, high, base, light=None):
        """Vertical curb with no breaks above terrain cell boundaries."""
        x, z = self.world(*start)
        y, w = self.world(*end)
        cuts = {0., 1.}
        for a, b in [(x,y), (z,w), (x+z,y+w)]:
            for k in range(ceil(min(a,b)/10), ceil(max(a,b)/10)):
                cuts.add((10*k-a)/(b-a))
        u, v = start
        du, dv = end[0]-u, end[1]-v
        prev = None
        for t in sorted(cuts):
            now = [self.point(u+t*du, v+t*dv, d) for d in (low,high)]
            if prev and t-s > .0001:
                layer.panel([prev[0],now[0],now[1],prev[1]], (dv,0,-du),
                            base, [(s,0),(t,0),(t,1),(s,1)], light)
            prev, s = now, t
