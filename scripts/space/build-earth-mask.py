# 우주 장면 지구의 육지 마스크 (public/space/earth-land.png, 2048x1024 1비트 정거원통).
# 자료: Natural Earth 1:50m land (퍼블릭 도메인), https://www.naturalearthdata.com/
# 사용: curl -o /tmp/ne_50m_land.geojson https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_land.geojson
#       python3 scripts/space/build-earth-mask.py /tmp/ne_50m_land.geojson public/space/earth-land.png
import json, sys
from PIL import Image, ImageDraw

src, out = sys.argv[1], sys.argv[2]
W, H, S = 2048, 1024, 2
img = Image.new('L', (W * S, H * S), 0)
d = ImageDraw.Draw(img)
P = lambda ring: [((lo + 180) / 360 * W * S, (90 - la) / 180 * H * S) for lo, la in ring]
for f in json.load(open(src))['features']:
    g = f['geometry']
    for poly in (g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]):
        d.polygon(P(poly[0]), fill=255)
        for hole in poly[1:]:
            d.polygon(P(hole), fill=0)
img = img.resize((W, H), Image.LANCZOS).point(lambda v: 255 if v >= 128 else 0).convert('1')
img.save(out, optimize=True)
