import io
import json
import sys
import zipfile

import pyproj
import shapefile

with zipfile.ZipFile(sys.argv[1]) as z:
    f = next(i for i in z.namelist() if i.endswith("N3P_F002.shp"))[:-3]
    read = lambda ext: io.BytesIO(z.read(f + ext))
    t = pyproj.Transformer.from_crs(5174, 4326, always_xy=True)
    points = []
    for obj in shapefile.Reader(
        shp=read("shp"), dbf=read("dbf"), encoding="cp949", encodingErrors="ignore"
    ).iterShapeRecords():
        lon, lat = t.transform(*obj.shape.points[0])
        x = (lon - 126.978) * 88237.380641
        z0 = (37.5665 - lat) * 110950
        if -6300 < x < -2500 and 3150 < z0 < 6000:
            points.append([x, z0, obj.record[1]])
    print(len(points))
    json.dump(points, open(sys.argv[2], "w"))
