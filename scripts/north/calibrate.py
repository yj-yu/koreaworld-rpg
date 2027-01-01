"""Calibrate missing heights locally. No model weights, photographs or raw spectra ship to the client."""
import json
import sqlite3
from pathlib import Path
import math
import numpy as np
import shapely as geom
import rasterio as rio
from rasterio.enums import Resampling
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from sklearn.ensemble import ExtraTreesRegressor
from sklearn.model_selection import GroupKFold

from heights import Heights
from sources import LON, LAT, KX, KZ, MACRO, SCENES, landmarks
from terrain import warp, crop, central
from streets import num

# Sun angles from the two Sentinel L2A STAC items (view:sun_azimuth, view:sun_elevation).
SUN = [(145.649846, 66.108823), (159.557449, 49.610358)]


def samples(inputs, label):
    estimates, records = [], []
    for field in (0, 1):
        use = (inputs[:, 0] > 0) if field == 0 else np.ones(len(inputs), dtype=bool)
        if use.any():
            diff = abs(label[use] - inputs[use, 1])
            prior = abs(label[use] - inputs[use, 0])
            records.append(dict(n=int(use.sum()), median=round(float(np.median(diff)), 2),
                                mean=round(float(np.mean(diff)), 2),
                                priorMedian=round(float(np.median(prior)), 2) if field == 0 else None))
    return records


def features(model, db, gx, gz):
    rows = db.execute("""SELECT id,tags,shape FROM features WHERE gx=? AND gz=?
                         AND kind IN ('building','extra') ORDER BY id""", (gx, gz)).fetchall()
    ids = [r[0] for r in rows]
    tags = [json.loads(r[1]) for r in rows]
    polygons = geom.transform(geom.from_wkb([r[2] for r in rows]), lambda a: (a-[LON, LAT]) * [KX, -KZ])
    boxes = geom.bounds(polygons)
    x, z = ((boxes[:, :2] + boxes[:, 2:]) * .5).T
    ox, oz = gx * MACRO, gz * MACRO
    cols = [model.match(boxes)]
    area, length = geom.area(polygons), geom.length(polygons)
    wide, deep = (boxes[:, 2:] - boxes[:, :2]).T
    cols += [area, length, area/np.maximum(length, 1), area/np.maximum(wide*deep, 1),
             np.minimum(wide, deep), np.maximum(wide, deep)]
    d, idx = cKDTree(np.c_[x, z]).query(np.c_[x, z], k=11)
    cols += [d[:, 1], d[:, -1], np.median(area[idx[:, 1:]], axis=1),
             np.max(cols[0][idx[:, 1:]], axis=1), np.mean(cols[0][idx[:, 1:]], axis=1)]
    # Local relief and the radar return relative to the surrounding street surface.
    dem = [rio.open(p) for p in sorted(Path('.').glob('Copernicus_DSM*DEM.tif'))]
    h = warp(dem, ox, oz, 20, 'float32', Resampling.bilinear)
    for f in dem:
        f.close()
    coords = [(z-oz+800)/20, (x-ox+800)/20]
    for radius in (5, 13):
        low = ndi.minimum_filter(h, radius)
        for proxy in (h-low, ndi.maximum_filter(h, radius)-low):
            cols.append(ndi.map_coordinates(proxy, coords, order=1))
    # Sample opposite the sun at potential shadow lengths for a range of heights.
    # Neighbouring shadows and mixed pixels make these predictors, never measurements.
    for scene, (az, el) in zip(SCENES, SUN):
        def load(channel):
            with rio.open(f's2/{scene}-{channel}.tif') as src:
                return warp([src], ox, oz, 10, 'float32')
        scl, red, nir = load('SCL'), load('B04'), load('B08')
        red[~np.isin(scl, [2, 4, 5, 7])] = 0
        ndvi = (nir-red)/np.maximum(nir+red, 1)
        dx = -math.sin(math.radians(az))
        dz = math.cos(math.radians(az))
        edge = np.minimum(35, np.sqrt(area) * .45)
        for height in (0, 8, 16, 30, 50, 90):
            dist = 0 if not height else edge + height/math.tan(math.radians(el))
            at = [(z-oz+800+dz*dist)/10, (x-ox+800+dx*dist)/10]
            cols.append(ndi.map_coordinates(red, at, order=1))
            if height <= 16:
                cols.append(ndi.map_coordinates(ndvi, at, order=1))
    labels = np.array([num(t.get('height')) or num(t.get('building:levels')) * 3.1 for t in tags])
    return ids, np.column_stack(cols), labels, np.floor(x/1500)*1000 + np.floor(z/1500)


def main():
    model = Heights()
    db = sqlite3.connect('north.sqlite')
    data = [features(model, db, i, j) for i in range(-9, -5) for j in range(-12, -8) if central(i, j)]
    ids = np.concatenate([r[0] for r in data])
    x, h, blocks = [np.concatenate([r[i] for r in data]) for i in (1, 2, 3)]
    skip = {r['id'] for r, shape in landmarks(db)}
    db.close()
    chosen = (h >= 3) & (h < 290) & (x[:, 1] >= 16) & ~np.isin(ids, list(skip))
    # Neighbour blocks are held out together. Report errors against tags, not a claim of survey precision.
    learn = ExtraTreesRegressor(n_estimators=96, min_samples_leaf=4, max_features=.8, max_depth=18,
                                random_state=2026, n_jobs=2)
    xx, yy = x[chosen], h[chosen]
    pred = np.zeros_like(yy)
    for train, test in GroupKFold(5).split(xx, yy, blocks[chosen]):
        learn.fit(xx[train], np.log(yy[train]))
        pred[test] = np.exp(learn.predict(xx[test]))
    report = {}
    for lo, hi in [(3, 300), (3, 12), (12, 30), (30, 60), (60, 300)]:
        keep = (yy >= lo) & (yy < hi)
        report[str(lo)+'-'+str(hi)] = samples(np.c_[xx[:, 0], pred][keep], yy[keep])
    print(json.dumps(report, indent=2))
    Path('validation.json').write_text(json.dumps(report))
    learn.fit(xx, np.log(yy))
    estimated = np.exp(learn.predict(x))
    Path('calibrated.json').write_text(json.dumps({str(k): round(float(v), 1) for k, v in zip(ids, estimated)}))


if __name__ == '__main__':
    main()
