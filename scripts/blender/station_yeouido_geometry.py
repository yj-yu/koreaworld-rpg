"""Rounded local metres, based on OSM building parts. See station_facades.md.

Both the Blender model and collision / distant skyline use these sections.
Each tower starts on the atrium side. A step is (outer edge, river edge).
"""
from math import cos, pi, sin

TOWERS = [
    (-35.4, 13.8, [(-75.1, -22.8), (-78, -19.6), (-80.9, -16.7),
                    (-83.5, -12.8), (-86.1, -9.9), (-88.6, -5.9)]),
    (29.6, 34.9, [(69.5, -2), (72.1, .6), (74.9, 4.1),
                   (77.7, 7.2), (80.5, 10.2), (83.2, 12.4)]),
]

# Edges of the glazed arcade and of the terraced roof behind it.
SOUTH = [(-35.4, -19.7, 1.6, 11.8, 16.06), (-19.7, 14.8, 1.6, 11.8, 20.06),
         (14.8, 29.6, 1.6, 11.8, 16.06)]
CENTER = [(-10.5, 5.1, -7.7, 1.6, 20.06), (-10.5, 5.1, -16.9, -7.7, 16.06)]
WIDTH, DEPTH = 3.14, 3.08


def terraces():
    for side, inner in [(-1, -10.5), (1, 5.1)]:
        for col in range(5):
            for row in range(5-col):
                left = round(inner+side*col*WIDTH, 2)
                right = round(inner+side*(col+1)*WIDTH, 2)
                front = round(1.6-row*DEPTH, 2)
                roof = min(16, 4*(5-row-col))
                yield min(left, right), max(left, right), round(front-DEPTH, 2), front, roof


def boxes():
    for inner, front, steps in TOWERS:
        for i, (outer, back) in enumerate(steps):
            # Match the stepped roof and service deck in gen_a66. The
            # highest red obstruction lights remain at 144 m on the first
            # section; the local roof surface below them is 142.62 m.
            top = [144, 135.47, 131.38, 127.29, 123.20, 119.11][i]
            yield min(inner,outer), max(inner,outer), back, front, top
            inner = outer
    yield from SOUTH
    yield from CENTER
    yield from terraces()


def distant_box(rect, angle, rgb, lo=-4):
    left, right, back, front, roof = rect
    x, z = (left+right)/2, (back+front)/2
    c, s = cos(angle), sin(angle)
    return ['b', round(x*c+z*s,2), lo, round(z*c-x*s,2), round(right-left,2),
            roof-lo, round(front-back,2), angle, rgb]


# The conference hall has a recessed glass base. Above the pedestrian
# arcade, the ribs flare out in both axes before curling into the roof.
# t runs the length of the hall, v follows one rib up the side.
FKI_HEIGHT = 245.47
BAYS = 42
SILL = 3.83


def rib(t, v, side):
    # Section at the recessed ground floor, widest girth (OSM outline),
    # and rim of the roof. Carry the metal cladding round both short ends.
    x = 61.54 - 1.15*t
    arc = sin(v*pi)
    lift = .24*v + .38*(1-cos(v*pi))

    def loft(foot, belly, crown):
        return foot + (crown-foot)*lift + (belly-(foot+crown)*.5)*arc

    half = loft(13.82 - 2.85*t*t - 2.16*t**6,
                21.07 - 4.55*t*t - (2.86+1.26*t)*t**6,
                11.12 - .81*t*t - 1.18*t**6)
    reach = loft(39.95 - 3.45*side**4*t**6,
                 37.12 - .41*t + (4.88+.43*t)*(1-side*side)*t**6,
                 33.38 + .89*(1-side*side)*t**6)
    z = 16.43 + t*reach
    y = SILL + lift*(10.56-.81*t**4)
    return x+side*half, y, z


def hall_ring(v):
    pts = []
    for side in (-1, 1):
        for i in range(-8, 9):
            pts.append(rib(-side*i/8, v, side))
        for i in range(-4, 5):
            pts.append(rib(-side, v, -side*i/5))
    return [[round(x,2), round(z,2)] for x,_,z in pts]


def layout():
    mass = list(boxes())
    lg = [distant_box(b, .662, 0xb8bec6 if i<12 else 0x5c809c)
          for i,b in enumerate(mass[:17])]
    fki = [distant_box((-30.5,30.5,-17,17,12), .66435, 0x7c919e, -3.62),
           distant_box((-32.5,32.5,-19,19,FKI_HEIGHT), .66435, 0x8196a8, 12),
           distant_box((43,80,-21,54,14), .66435, 0x668492),
           distant_box((50,72,-18,52,16), .66435, 0xb7c1c7, 14)]
    return {
        # Keep the open office floors from scripts/patches/han-towers.mjs.
        'lg-twin-towers': dict(coll=mass, far=lg, walls=[18]*12+[0]*5),
        'fki-tower': dict(coll=[[-32.5,32.5,-19,19,FKI_HEIGHT],
                                dict(pts=hall_ring(0), h=SILL),
                                dict(pts=hall_ring(.5), low=SILL, h=16),
                                [30.5,44,-5.5,5.5,11.52,None,6.14]],
                          far=fki, walls=[2,-1,0,0], radius=100, height=FKI_HEIGHT),
    }


if __name__ == '__main__':
    import json
    print(json.dumps(layout(), separators=(',', ':')))
