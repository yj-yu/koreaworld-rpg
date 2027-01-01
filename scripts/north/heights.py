"""Independent building-height prior from the Asia release of 3D-GloBFP."""
import json
import sqlite3
from pathlib import Path
import libarchive
import numpy as np
import shapefile
import shapely as geom
from scipy.spatial import cKDTree
from sources import KX, KZ, LAT, LON
from streets import num


def prepare():
    with libarchive.file_reader('North_Korea.rar') as archive:
        for file in archive:
            path = Path(file.pathname)
            if path.name != file.pathname or path.stem != 'North_Korea' or path.suffix not in ('.shp', '.dbf', '.shx'):
                continue
            with path.open('wb') as stream:
                for block in file.get_blocks():
                    stream.write(block)
    with shapefile.Reader('North_Korea.shp') as shapes:
        a = np.empty((len(shapes), 5))
        for i, record in enumerate(shapes.iterShapeRecords()):
            a[i, :4] = record.shape.bbox
            a[i, 4] = record.record.Height
    a[:, :4] = (a[:, :4] - [LON, LAT, LON, LAT]) * [KX, -KZ, KX, -KZ]
    a[:, [1, 3]] = a[:, [3, 1]]
    np.save('height-boxes.npy', a)


class Heights:
    def __init__(self):
        self.a = np.load('height-boxes.npy', mmap_mode='r')
        self.index = cKDTree((self.a[:, :2] + self.a[:, 2:4]) / 2)

    def match(self, boxes):
        # Conservative match. Require agreement on centre and footprint dimensions, not just proximity.
        lo = boxes[:, :2]
        hi = boxes[:, 2:]
        distance, idx = self.index.query((lo + hi) / 2)
        a = self.a[idx]
        size = np.maximum(hi - lo, .1)
        ratio = (a[:, 2:4] - a[:, :2]) / size
        accepted = ((distance < np.clip(size.min(axis=1) * .23, 1., 5.)) &
                    (ratio.min(axis=1) > .72) & (ratio.max(axis=1) < 1.39) &
                    (a[:, 4] >= 2.5) & (a[:, 4] < 250))
        return np.where(accepted, a[:, 4], 0.)


def compare():
    model = Heights()
    db = sqlite3.connect('north.sqlite')
    rows = [(p, num(tag.get('height')), num(tag.get('building:levels')))
            for tags, p in db.execute("""SELECT tags,shape FROM features WHERE kind='building'
                 AND lon BETWEEN 125.68 AND 125.83 AND lat BETWEEN 38.96 AND 39.1
                 AND (tags LIKE '%height%' OR tags LIKE '%building:levels%')""")
            if (tag := json.loads(tags))]
    shapes = geom.transform(geom.from_wkb([r[0] for r in rows]), lambda a: (a - [LON, LAT]) * [KX, -KZ])
    h = model.match(geom.bounds(shapes))
    for reference, obs in [('height', np.array([r[1] for r in rows])), ('levels x 3.1', np.array([3.1*r[2] for r in rows]))]:
        for lo, hi in [(3, 300), (3, 12), (12, 30), (30, 60), (60, 300)]:
            m = (obs >= lo) & (obs < hi) & (h > 0)
            if not m.any():
                continue
            print(reference, lo, hi, int(m.sum()), 'medians (tags, inferred, abs. error)',
                  [round(float(x), 2) for x in (np.median(obs[m]), np.median(h[m]), np.median(abs(obs[m] - h[m])))])
    db.close()


if __name__ == '__main__':
    prepare()
    compare()
