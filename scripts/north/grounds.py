"""Estimate the ground exposed between surveyed ruins, mounds and paths."""
from math import cos, radians, sin

import rasterio
from rasterio.warp import transform
from rasterio.windows import Window

from sources import FILES, KX, KZ

# Documented open ground, including the park opposite Sosan Hotel. Exclude
# urban squares, building platforms, roofed courtyards, shore work and the
# stone pyramid at Tangun.
OPEN_GROUND = set("""
sunchonDongam kangso anhakTombs anhak yurung somunWall roamdol ryongdong
tokhwa anak anak1 anak2 ryongdaechong yaksu jinpa jerung hyonjong taejo
tongmyong ssangyong tokhung honam susan chillung myongrung manwoldae
suyangWall taebaekGate kuwall hangnim kwangjo paeyop oryong
kyongrung hwangryongWall jongjuWall palocham pukchongKwangje tongam sosanHotel
""".split())


def green_pads(sites):
    """Use the native 20 m Sentinel-2 scene classification, without resampling.

    At least one cloud-free observation must classify both the centre
    and 18 cells of the 5 by 5 window as vegetation. A positive result
    only suggests seasonal ground cover. It cannot identify a lawn,
    an individual tree or the outline of a burial mound.
    """
    points = []
    for p in sites:
        if p['key'] not in OPEN_GROUND:
            continue
        a = radians(p['angle'])
        for i, (x, z, *_) in enumerate(p['pads']):
            points.append((p, i, p['lon'] + (x*cos(a) - z*sin(a)) / KX,
                           p['lat'] - (x*sin(a) + z*cos(a)) / KZ))
    if not points:
        return
    for scene in sorted(name for name in FILES if name.endswith('-SCL.tif')):
        with rasterio.open(scene) as ds:
            if ds.res != (20, 20):
                raise ValueError('Unexpected classification grid ' + scene)
            east, north = transform('EPSG:4326', ds.crs,
                                    [q[2] for q in points], [q[3] for q in points])
            for (p, i, _, _), x, y in zip(points, east, north):
                if i in p.get('grassEstimated', ()):
                    continue
                j, k = ds.index(x, y)
                if not (2 <= j < ds.height-2 and 2 <= k < ds.width-2):
                    continue
                mask = ds.read(1, window=Window(k-2, j-2, 5, 5))
                if mask[2, 2] == 4 and (mask == 4).sum() >= 18 and ((mask == 4) | (mask == 5)).all():
                    p.setdefault('grassEstimated', []).append(i)
    for p in sites:
        if 'grassEstimated' in p:
            p['grassEstimated'].sort()
