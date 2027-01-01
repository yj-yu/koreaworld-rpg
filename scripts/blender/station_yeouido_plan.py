"""Yeouido, local ground plans and skyline proxies. All dimensions are metres.

For provenance, positional precision and deliberate simplifications see
station_yeouido.md. Survey offsets and base levels are relative to each of the
two existing hero origins, NOT to one shared origin. Positive x is along the
boulevard towards the Han river. Positive z points towards the hotel frontages.
"""
from math import cos, sin
import json
from pathlib import Path
import sys

ANGLE = .66
C, S = cos(ANGLE), sin(ANGLE)


def xz(x, z):
    return [round(x*C + z*S, 2), round(z*C - x*S, 2)]


def rect(x0, x1, z0, z1):
    return [(x0, z0), (x0, z1), (x1, z1), (x1, z0)]


# Exterior walls are clockwise in map coordinates. These rings also generate
# the pedestrian collision polygons. Windows and metalwork project outwards.
IFC = {
    "ONE": [(61.8, -46.9), (61.8, -2.7), (75.8, 12), (95, 12.3), (93.3, -43.6), (89.6, -47)],
    "TWO": [(-53.7, -47.5), (-83.1, -21.5), (-83, 12.6), (-62.9, 12.6), (-43.3, -4.6), (-43.1, -47.4)],
    "THREE": [(-32.5, 31.7), (-32.6, 66.2), (-29, 69.6), (31.8, 68.8), (31.5, 53.4), (8.9, 31.8)],
    "CONRAD": rect(52.1, 104.9, 28.8, 99.6),
    "SOUTH": [(-78.4, 37.6), (-79, 87.4), (-65.5, 91.7), (-60.3, 98.8),
              (-39.8, 48.2), (-55.3, 37.1), (-61.7, 45.6), (-61.5, 38.1)],
    "NORTH": [(-19, -15.7), (-7.7, 9.3), (47.6, -15.6), (36.3, -40.6)]
}
# Parc1 uses the building footprints inside the old placeholder parcels.
# The corner columns project beyond these panels by less than one metre.
PARC = {
    "PARC1": [(-55, -187.1), (-54.5, -143.5), (-48.4, -143.6), (-48.3, -129.1),
              (-13.8, -129.4), (-13.9, -141.7), (-3.8, -141.8), (-4.3, -187.5)],
    "NH": [(15.2, -187.2), (15.8, -143.8), (21.9, -143.8), (22.1, -129.2),
           (56.5, -129.5), (56.3, -141.8), (66.5, -141.9), (65.9, -187.6)],
    "HYUNDAI": [(-43.6, -116.2), (-44.5, 49.4), (54.2, 50.3), (55.2, -115.1),
                (26.4, -115.4), (26.4, -111.3), (-15.5, -111.7), (-15.6, -115.9)],
    "FAIRMONT": [(-23.3, 50), (-23.5, 64.3), (-34.4, 67.9), (-34.4, 81.4),
                 (-4.4, 81.3), (3, 84.4), (7.4, 83.9), (11.5, 82), (14.6, 78.8),
                 (16.4, 74.8), (24.7, 74.8), (24.8, 71), (30.1, 71), (30.2, 62.5),
                 (12.9, 62.5), (9.3, 59.9), (3.1, 58.8), (3.4, 50.3)]
}
# Representative walk level, architectural height above it.
HEIGHTS = {
    "ONE": (1.8, 185), "TWO": (2.5, 176), "THREE": (3, 284), "CONRAD": (3, 199),
    "SOUTH": (4.7, 16), "NORTH": (1.5, 15),
    "PARC1": (-4.55, 333), "NH": (-3.5, 256), "HYUNDAI": (-1.5, 48), "FAIRMONT": (-1.8, 111)
}
ROOF = {key: round(base+h, 2) for key, (base, h) in HEIGHTS.items()}


def placement():
    out = []
    for ident, r, ring in [('ifc-parc1', 182, IFC), ('parc1', 251, PARC)]:
        shapes = []

        def box(x, z, w, d, y0, y1, color):
            a, b = xz(x, z)
            shapes.append(['b', a, y0, b, w, round(y1-y0, 2), d, ANGLE, int(color, 16)])

        if ring is IFC:
            box(78, -17.5, 32, 58, -2, 182, "97b6cb")
            box(-63, -17.5, 36, 54, -2, 174, "87aac4")
            box(.5, 51, 62, 37, -2, 280, "87aec7")
            x, z = xz(0, 51)
            shapes.append(['f', x, 285, z, 21, 14, 21, 14, 2, 16, ANGLE, 0xaebfc9])
            box(78.5, 64, 52, 70, -2, 37, "b1b9bd")
            box(92.5, 67, 24, 63, 37, 202, "586d82")
        else:
            for name, x, z, width in [("PARC1", -29.4, -164.9, 51), ("NH", 40.9, -164.9, 51)]:
                h = ROOF[name]
                box(x, z, width, 44, -7, h-10, "849eb7")
                box(x, z+29, width*.67, 14, -7, h-33, "9cb4cc")
                for dx in (-1, 1):
                    for dz in (-1, 1):
                        box(x+dx*(width/2-1), z+dz*21, 4, 5, -7, h-8, "b52538")
                x1, z1 = xz(x, z)
                shapes.append(['f', x1, round(h-2, 2), z1, 19, 19, 19, 19, 2, 16, 0, 0xbcc5cf])
            box(5.3, -33, 99, 165, -5, ROOF["HYUNDAI"], "d4dbde")
            box(-2, 71.5, 61, 20, -5, ROOF["FAIRMONT"], "8398a7")
        out.append(dict(
            id=ident, glb=f'models/heroes/{ident}.glb', far=True, r=r,
            approxDims=True, approxFacade=True,
            coll=[dict(pts=[xz(*p) for p in pts], h=ROOF[k]) for k, pts in ring.items()],
            farShapes=shapes,
        ))
    return out


if __name__ == "__main__":
    if sys.argv[1] == "-":
        print(json.dumps(placement()))
    else:
        Path(sys.argv[1]).write_text(json.dumps(placement(), indent=2)+"\n")
