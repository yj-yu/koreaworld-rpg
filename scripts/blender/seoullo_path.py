"""Seoullo 7017, plan for the Blender meshes and walkable surfaces in game metres.

Adapted from OpenStreetMap, ODbL. See docs/seoullo.md for individual ways.
The last two columns are an estimated finished level and clear half-width.
All heights use the game's datum. The offsets at the mouths leave room for
the two carriageways and the bus turning circle already in the game.
"""
from itertools import accumulate
from math import atan2, cos, dist, hypot, pi, sin

EAST = 'seoullo-7017'
WEST = 'mallidong-plaza'
ANCHOR = {EAST: (-375.36181725, 1112.27375, 42.441), WEST: (-838, 1156, 31.980)}

# Toegye-ro, plaza, railway, west fork. Chainages follow way 550625236.
# Keep the old landmark anchor, as saved views and visitors refer to it.
EAST_WALK = [
    (-214.4, 1038.8, 51.72, 2.49),
    (-223.0, 1042.8, 51.96, 2.56),
    (-233.6, 1047.6, 52.56, 2.64),
    (-246.4, 1053.6, 53.50, 2.78),
    (-261.2, 1060.7, 54.68, 2.94),
    (-275.1, 1067.3, 55.76, 3.13),
    (-280.1, 1069.9, 55.94, 3.38),
    (-295.2, 1076.7, 55.94, 4.46),
    (-305.7, 1081.9, 55.88, 5.15),
    (-316.7, 1087.2, 55.70, 5.46),
    (-332.2, 1094.5, 55.19, 5.56),
    (-347.6, 1101.5, 54.59, 5.79),
    (-354.2, 1103.7, 54.27, 5.92),
    (-361.0, 1105.1, 54.00, 6.15),
    (-377.0, 1106.4, 53.44, 6.31),
    (-395.0, 1107.9, 52.74, 6.35),
    (-409.2, 1108.7, 52.14, 5.88),
    (-416.1, 1108.1, 51.88, 5.94),
    (-434.5, 1104.8, 51.10, 6.04),
    (-463.5, 1100.4, 49.75, 6.62),
    (-499.5, 1094.9, 48.15, 6.51),
    (-524.8, 1091.0, 47.29, 6.15),
    (-541.1, 1090.4, 46.97, 5.57),
    (-558.9, 1090.0, 46.77, 5.23),
    (-572.6, 1089.5, 46.69, 5.12),
    (-602.7, 1087.8, 46.58, 5.32),
    (-634.4, 1087.8, 46.48, 5.25),
    (-659.7, 1086.9, 46.39, 5.16),
    (-673.5, 1086.9, 46.34, 5.02),
    (-687.6, 1087.0, 46.29, 5.02),
    (-701.8, 1086.3, 46.22, 5.17),
    (-716.3, 1085.7, 46.14, 5.34),
]
# The shared seam faces west. All three viaducts leave a level landing,
# with rails only on the outside until the paths have actually separated.
WEST_WALK = [
    EAST_WALK[-1],
    (-729.8, 1086.2, 46.14, 4.22),
    (-743.0, 1086.7, 45.87, 3.90),
    (-761.8, 1087.6, 45.16, 3.77),
    (-771.0, 1089.5, 44.77, 3.89),
    (-777.2, 1091.9, 44.48, 4.12),
    (-782.9, 1095.0, 44.18, 4.24),
    (-789.0, 1098.4, 43.86, 4.37),
    (-793.2, 1102.6, 43.55, 4.41),
    (-798.4, 1107.1, 43.20, 4.51),
    (-803.5, 1112.3, 42.84, 4.74),
    (-808.0, 1117.9, 42.46, 4.78),
    (-812.9, 1124.5, 42.04, 4.64),
    (-819.5, 1134.3, 41.42, 4.66),
    (-835.1, 1159.4, 39.99, 4.61),
    (-851.2, 1185.3, 38.55, 4.36),
    (-868.3, 1210.9, 37.34, 4.11),
    (-884.6, 1235.4, 36.58, 3.80),
    (-891.3, 1245.4, 36.50, 3.64),
    (-895.92, 1252.07, 36.48, 3.46),
    (-901.9, 1260.7, 36.02, 3.46),
]
# 183272683, 495003432. The leg over the northbound road needs the full
# headroom to the far kerb. East-west steps begin only beyond the kerb.
NORTH = [
    (-718.5,1082.6,46.14,2.16), (-732.1,1080.5,46.14,2.27),
    (-747.3,1076.9,45.21,2.51), (-761.9,1072.8,44.11,2.57),
    (-765.3,1071.4,43.84,2.58), (-768.2,1069.5,43.56,2.60),
    (-771.0,1066.9,43.26,2.63), (-775.7,1060.9,42.66,2.72),
    (-788.6,1046.9,41.17,2.55), (-799.8,1034.8,39.84,2.48),
    (-803.7,1030.4,39.39,2.33), (-807.7,1025.3,39.09,2.15),
]
# 495003434 and 386023650. Centre the staircase in the 4 m median.
SOUTH = [
    (-718.5,1089.0,46.14,2.18), (-731.7,1092.0,46.14,2.43),
    (-741.8,1095.8,45.62,2.60), (-753.6,1100.3,44.80,2.75),
    (-758.4,1102.2,44.45,2.75), (-764.8,1104.6,43.99,2.78),
    (-769.9,1107.1,43.60,2.81), (-774.8,1110.6,43.22,2.81),
    (-778.8,1114.5,42.85,2.72), (-784.2,1120.9,42.36,2.67),
    (-788.3,1127.1,41.90,2.56), (-790.8,1132.4,41.54,2.42),
    (-792.5,1138.1,41.15,2.30), (-793.3,1143.5,40.87,2.18),
    (-793.7,1150.2,40.50,2.10), (-793.9,1161.4,39.99,2.00),
    (-793.5,1167.1,39.76,1.86), (-792.7,1174.4,39.55,1.63),
    (-791.8,1186.8,39.38,1.34),
]
# Way 495003429 is over the roadway. No invented stairs onto traffic.
LOOKOUT = [
    (-775.7,1060.9,42.66,1.45), (-778.5,1055.5,42.24,1.45),
    (-785.5,1045.1,41.25,1.44), (-785.8,1042.5,41.13,1.44),
    (-785.3,1038.8,41.09,1.48), (-783.8,1032.1,41.09,1.48),
]

class Run:
    """Miter both deck edges. Ramp surfaces and collision use these same joints."""
    def __init__(self, name, stations, first=None, last=None):
        self.name = name
        self.stops = stations
        vectors = [(b[0]-a[0], b[1]-a[1]) for a,b in zip(stations,stations[1:])]
        lengths = [hypot(*v) for v in vectors]
        tangents = [(x/d,z/d) for (x,z),d in zip(vectors,lengths)]
        self.s = [0, *accumulate(lengths)]
        self.length = self.s[-1]
        self.normals = []
        for (a,b), (c,d) in zip([first or tangents[0]]+tangents, tangents+[last or tangents[-1]]):
            k = 1.0/(1+a*c+b*d)
            self.normals.append((-(b+d)*k,(a+c)*k))

    def interp(self, s):
        i = next((i for i,t in enumerate(self.s[1:]) if t >= s),len(self.s)-2)
        return i, (s-self.s[i])/(self.s[i+1]-self.s[i])

    def at(self, s, offset=0, lift=0, edge=False):
        i,t = self.interp(s)
        def point(j):
            x,z,h,r = self.stops[j]
            nx,nz = self.normals[j]
            k = offset*r if edge else offset
            if self.name == "Malli" and j == len(self.stops)-1:
                h += k/r*(.38 if k<0 else .11)
            return x+nx*k,h+lift,z+nz*k
        return tuple(a+t*(b-a) for a,b in zip(point(i),point(i+1)))

    def width(self, s):
        i,t = self.interp(s)
        return self.stops[i][3]*(1-t)+self.stops[i+1][3]*t

    def cuts(self, a, b):
        return [a,*[d for d in self.s if a+.0001<d<b-.0001],b]


def lerp(a,b,t):
    return tuple(x+t*(y-x) for x,y in zip(a,b))


def fork_outline(main, leg, side):
    """Split a path where its two rails leave the main walkway.

    The west fork starts immediately outside the main path. The lookout
    instead crosses that path's edge twice. Return exact distances on both
    paths, along with a shared 3D seam that neither cap has to overlap.
    """
    def hit(t):
        def wedge(a,b):
            return a[0]*b[2]-a[2]*b[0]
        def v(p,q):
            return tuple(y-x for x,y in zip(p,q))
        def edges(r,s):
            for a,b in zip(r.s,r.s[1:]):
                p=r.at(a,s,edge=True)
                yield a,b,p,v(p,r.at(b,s,edge=True))
        for a,b,p,d in edges(main,side):
            for i,j,q,e in edges(leg,t):
                det=wedge(d,e)
                if abs(det)<1e-8:
                    continue
                u=wedge(v(p,q),e)/det
                w=wedge(v(p,q),d)/det
                if 0<=u<=1 and 0<=w<=1:
                    return a+(b-a)*u, i+(j-i)*w
        return None
    begin=hit(side)
    a,b=begin or (0,0)
    c,d=hit(-side)
    assert a<c and b<d
    k=next(j for j,r in enumerate(leg.s) if r>d+.01)
    # Follow the outside railing, the sawn end, the inside rail,
    # then back along the sloped edge of the older road deck.
    outer=[main.at(a,side,edge=True)]
    outer.extend(leg.at(r,side,edge=True) for r in leg.s[:k+1] if not begin or r>b)
    inner=[leg.at(leg.s[k],-side,edge=True), main.at(c,side,edge=True)]
    seam=[main.at(r,side,edge=True) for r in reversed(main.s) if a<r<c]
    return (side,a,c), [(side,0,b),(-side,0,d)], k, outer, inner, seam


def stair(start, end, landing, parts, steps, width, foot=0):
    """Horizontal landings between flights. The foot may continue down a gentle grade."""
    x,y,z = start
    X,Y,Z = end
    L = hypot(X-x,Z-z)
    flight = (L - sum(landing) - foot)/parts
    assert flight > 0 and len(landing)==parts+1
    d,v = 0,y
    rows=[(x,z,y,width)]
    heights=[]
    for i,l in enumerate(landing):
        if l>0:
            d+=l
            u,_,w=lerp(start,end,d/L)
            rows.append((u,w,v,width))
            heights.append(0)
        if i<parts:
            d+=flight
            v=y+(Y-y)*(i+1)/parts
            u,_,w=lerp(start,end,d/L)
            rows.append((u,w,v,width))
            heights.append(steps)
    if foot:
        rows.append((X,Z,Y,width))
        heights.append(0)
    return rows,heights
