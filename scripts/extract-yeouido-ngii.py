"""Extract NGII 1:1000 sheets around Yeouido. Original archives stay local."""

import collections
import hashlib
import io
import json
import re
import struct
import sys
import zipfile
from pathlib import Path

import numpy as np
import pyproj
import shapefile
import shapely as s
from shapely.geometry import shape

root = Path(sys.argv[1])
out = Path(sys.argv[2])
tr = pyproj.Transformer.from_crs(5186, 4326, always_xy=True)


def game(a):
    lon, lat = tr.transform(a[:, 0], a[:, 1])
    return np.column_stack(((lon - 126.978) * 88237.380641, (37.5665 - lat) * 110950))


box = s.box(-6300, 3150, -2500, 6000)
data = []
meta = {}
stats = collections.Counter()
files = {}
for f in sorted(root.glob("*.zip")):
    key = re.search(r"37608\d{4}", f.name)
    if key:
        files.setdefault(key[0], f)
for code, q in files.items():
    with zipfile.ZipFile(q) as z:
        names = z.namelist()
        polys = [f for f in names if f.lower().endswith(".shp")]
        if not polys:
            continue
        x, y, u, v = struct.unpack("<4d", z.open(polys[0]).read(68)[36:])
        # A 1:1000 sheet is less than 0.6 km across on each axis.
        if x and (x < 190600 or x > 196300 or y < 545000 or y > 549800):
            continue
        if (
            pyproj.CRS.from_wkt(z.read(polys[0][:-3] + "prj").decode()).to_proj4()
            != pyproj.CRS(5186).to_proj4()
        ):
            raise ValueError(q)
        start = len(data)
        for f in polys:
            name = Path(f).stem
            if not name.startswith("N1"):
                continue
            read = lambda ext: io.BytesIO(z.read(f[:-3] + ext))
            layer = shapefile.Reader(
                shp=read("shp"), dbf=read("dbf"), encoding="cp949", encodingErrors="replace"
            )
            for obj in layer.iterShapeRecords():
                rec = obj.record.as_dict()
                if not obj.shape.points:
                    continue
                g = s.transform(shape(obj.shape.__geo_interface__), game)
                if not box.intersects(g):
                    continue
                rec.pop("UFID", None)
                data.append([code, name, list(rec.values()), s.to_wkb(g, hex=True)])
                stats[name] += 1
        if start < len(data):
            meta[code] = hashlib.sha256(q.read_bytes()).hexdigest()
print(len(data), len(meta), stats.most_common(6))
out.write_text(json.dumps([meta, data], ensure_ascii=False), encoding="utf8")
