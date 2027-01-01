"""Bake the upper faces of the Hapjeong rooftop boxes in local east/south metres."""


def landing(frame, x0, x1, z0, z1, floor, top, offset):
    # Footprints are measured from the DEM. The model origin can be
    # higher or lower, and the street under an overhang must stay clear.
    pts = []
    for u, v in ((x0, z0), (x1, z0), (x1, z1), (x0, z1)):
        x, _, z = frame(u, top, v)
        pts.append([round(x, 3), round(z, 3)])
    return dict(pts=pts, low=round(floor + offset, 3), h=round(top + offset, 3))
