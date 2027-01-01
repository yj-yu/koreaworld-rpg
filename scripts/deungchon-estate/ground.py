"""What lies on the ground of 힐스테이트 등촌역 (redevelopment zone Deungchon 1): drives, walks, gardens, play areas, two gates and the small park in the west.

World metres, x east and z south of the city's origin; laid out by scripts/imun-estates/build.py. Surfaces and things as in scripts/imun-estates/plan.py.
  Sources: blocks and the lane round the east side by eye from the aerial picture of Kakao Map (foundations, 2024) and its road view of 30 July 2026 (no picture stored):
  steel frames of both gates, the garage ramp between blocks 110 and 111, tall pines along the wide street, the shops under 102. What the estate holds (kindergarten under 112,
  fitness and senior rooms under 105 to 109, office under 111, a wall along the school in the south, a public way through): notice of recruitment, November 2024.
  ESTIMATES: where each garden, walk, drive, play area and block door lies, their sizes, all planting, the finish of the gates, and the park in the west corner (bare ground in July 2026).
"""
import json, math, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts/imun-estates'))
from plan import SOIL, LAWN, PALE, GREY, DARK, SLAB, BEIGE, BROWN, GREEN, SAND, ORANGE, TEAL, BLUE, RED, PURPLE, WATER, KERB, DECK, PEBBLE, SLATE, CREAM

FILE, TILES, ORDER, NAMES, FOOT, G = 'deungchon-ground.bin', (-22, -21, 3, 4), (6,), {}, {}, 6
NOTE = 'Ground of the estate Hillstate Deungchon Station (Deungchon 1). Blocks, lane, gates and ramp by eye from aerial and road views up to July 2026; gardens, walks, drives, play areas and planting are estimates. scripts/deungchon-estate/ground.py'
ROWS = json.loads((ROOT / 'scripts/lib/seoul-new-estates.json').read_text())
OUT = {6: ROWS['lots']['-21,3'][0]}
KEEP = {'portal': 4, 'porch': 3.4, 'pine': 2.6, 'glass': 5}  # metres kept free of trees round the things of deungchon-shapes.js
A, W, T = [], [], []
BLOCKS = [r[3] for k in ('-22,3', '-21,3', '-21,4') for r in ROWS['add'][k] if r[2].startswith('deungchon1-')]


def area(m, *p): A.append((G, m, p))
def disc(m, x, z, r, rz=None): A.append((G, m, (x, z, r, rz or r), 'disc'))
def way(m, w, *p): W.append((G, m, w, p))
def drive(w, *p): W.append((G, PALE, w, p)); W.append((G, GREY, w - 1.3, p))
def thing(kind, x, z, turn=0, *more): T.append((G, kind, x, z, turn, *more))
def inside(x, z, P):
    hit = False
    for i in range(0, len(P), 2):
        if (P[i + 1] > z) != (P[i - 1] > z) and x < (P[i - 2] - P[i]) * (z - P[i + 1]) / (P[i - 1] - P[i + 1]) + P[i]: hit = not hit
    return hit
def porch(ax, az, bx, bz, *to):
    """the door of a block in the middle of the wall from a to b, and the way to it"""
    l = math.hypot(bx - ax, bz - az); nx, nz = (bz - az) / l, (ax - bx) / l; x, z = (ax + bx) / 2, (az + bz) / 2
    if any(inside(x + nx * .5, z + nz * .5, P) for P in BLOCKS): nx, nz = -nx, -nz
    thing('porch', round(x, 2), round(z, 2), round(math.degrees(math.atan2(nx, nz)), 1))
    way(SLAB, 3.4, x + nx * .3, z + nz * .3, x + nx * 4, z + nz * 4, *to)


# ---- drives: blocks for deliveries and fire engines, cars go down to the garage at the north gate
drive(4.8, -10491, 1880, -10478, 1884.5, -10462, 1889, -10451.5, 1892.5, -10448.4, 1898, -10448.6, 1906, -10449.5, 1918, -10447.5, 1931, -10441, 1941, -10428, 1946.5, -10412, 1946.5, -10398, 1943.5, -10380, 1943.8,
      -10366, 1947, -10352, 1953.5, -10335, 1957.5, -10318, 1958.5, -10297, 1957)
drive(4.6, -10449, 1927, -10460, 1926, -10478, 1921, -10494, 1917.5, -10508, 1914.5, -10522, 1910.5, -10531, 1907.5)
drive(4.6, -10412, 1946.5, -10414.5, 1957, -10413.5, 1970, -10405, 1979, -10392, 1984, -10376, 1987.5, -10358, 1992, -10342, 1995, -10329, 1996)
# entrance squares, the pavement before the shops
area(DARK, -10513, 1870, -10486, 1876.5, -10483, 1881.5, -10492, 1886, -10493.5, 1893, -10502, 1892, -10502, 1887, -10514, 1883)
area(DARK, -10313, 1949, -10296, 1947, -10298, 1967, -10313, 1966)
area(SLAB, -10350, 1906, -10296, 1919, -10297, 1938, -10304, 1938, -10304, 1929, -10301, 1924, -10348, 1913)
area(SLAB, -10378, 2022, -10371, 2018, -10366, 2030, -10372, 2037, -10384, 2031)

# ---- west: the small park at the corner of the wood, and the way in from there
way(BEIGE, 2.6, -10562, 1860, -10566, 1871, -10574, 1879, -10571, 1889, -10561, 1893.5, -10549, 1896.5, -10542, 1902, -10536, 1906.5, -10530, 1908)
way(BEIGE, 2.2, -10566, 1871, -10556, 1873, -10548, 1871, -10538, 1875, -10526, 1877.5, -10513, 1878)
disc(SLAB, -10575, 1879.5, 6.4, 5.4); disc(LAWN, -10584, 1876, 5, 3); disc(LAWN, -10560, 1883, 5.5, 4.6); disc(LAWN, -10574, 1889.5, 3.6, 2.6)
# the first court, between 110, 109 and 108
area(TEAL, -10531, 1916, -10525, 1914, -10518, 1916, -10517.5, 1923, -10523, 1926, -10530, 1923); disc(SAND, -10524.3, 1919.8, 4); disc(ORANGE, -10529.3, 1917.5, 1.6)
disc(LAWN, -10511, 1907.5, 6, 3); disc(LAWN, -10509, 1921.5, 4.6, 2.6)
way(BEIGE, 2, -10541, 1904, -10543.5, 1911, -10540.5, 1915.5, -10532, 1917)
# between 111 and 108: seats under a white frame, beds on both sides
area(SLAB, -10490, 1909.5, -10478, 1912, -10477, 1919, -10491, 1916); disc(LAWN, -10467, 1917, 5, 2.6); disc(LAWN, -10469, 1932.5, 5.5, 3.4)
way(BEIGE, 2, -10469, 1926, -10474, 1932, -10472, 1941, -10466, 1946, -10456, 1949, -10446, 1953, -10438, 1957.5, -10431, 1960)
# the kindergarten's yard at 112
area(GREEN, -10438, 1937, -10424, 1941, -10424, 1943.4, -10431, 1942.8, -10438, 1940.2)

# ---- middle: water and rock where the drives meet
area(SLAB, -10434, 1951, -10420, 1949.5, -10417.5, 1957, -10418, 1969, -10424, 1972, -10430, 1964, -10436, 1960.5)
area(WATER, -10430, 1954.5, -10425, 1953, -10421, 1957, -10421.5, 1963, -10424, 1966.5, -10427, 1963, -10427.5, 1958.5); disc(PEBBLE, -10429.8, 1958.6, 1.4, 2); disc(PEBBLE, -10421.4, 1967.6, 1.8, 1.3)
# before 101 and 103
disc(LAWN, -10393, 1936, 7, 3.6); disc(LAWN, -10376, 1938, 4.4, 2.6); way(BEIGE, 1.8, -10403, 1944, -10402, 1933, -10392, 1930.6, -10379, 1934, -10372, 1938, -10372, 1945)
disc(LAWN, -10386, 1951, 5, 2)
# between 101 and 112, out to the wide street
way(BEIGE, 2.2, -10406.5, 1946, -10407.5, 1932, -10406.5, 1915, -10405, 1900); way(BEIGE, 2, -10350.8, 1953, -10352.3, 1940, -10351, 1925, -10350, 1908)

# ---- south: the large play area, seats and a court for exercise
area(GREEN, -10375, 1993, -10366, 1991.5, -10357, 1995.5, -10357, 2001, -10364, 2004.5, -10373, 2003.5); disc(CREAM, -10368.5, 1997.8, 4.6); disc(ORANGE, -10361, 1998, 2.8)
way(BEIGE, 2.2, -10378.5, 1989, -10379.5, 1999, -10377.2, 2008, -10377.5, 2018, -10376, 2027)
way(BEIGE, 2, -10357, 1999, -10350, 2001.5, -10342, 2001, -10334, 2000, -10326, 2002, -10321, 2000, -10318, 1996, -10324, 1995.4); disc(LAWN, -10350, 2006, 4, 2.4); disc(LAWN, -10337, 1990.4, 6, 1.7)
area(SLAB, -10324, 2003, -10316, 1999, -10314, 2004, -10320, 2010)
# the walk along the wall before the school, from the end of the path in the wood to the lane
way(SAND, 2.2, -10526, 1945, -10522, 1947.6, -10511, 1951.4, -10498, 1956, -10485, 1961, -10473, 1969, -10463, 1976, -10452, 1983.5, -10441, 1990.5, -10429, 1998.5, -10417, 2006, -10406, 2013, -10394, 2021, -10381, 2029)
disc(SLAB, -10499, 1957, 4, 3); disc(SLAB, -10445, 1988.5, 3.8, 3); disc(LAWN, -10482, 1957, 5, 1.8); disc(LAWN, -10407, 2007, 4.6, 1.8)
way(SAND, 2, -10472, 1969.5, -10474, 1961, -10474, 1951, -10472, 1941); way(SAND, 2, -10430, 1997.6, -10427.5, 1988, -10421.5, 1976, -10416, 1970)

# ---- doors of the blocks and the ways to them
porch(-10512, 1900.5, -10522, 1898, -10517, 1911.6); porch(-10463, 1911.5, -10477, 1908, -10472, 1922); porch(-10429, 1937.5, -10441, 1934, -10437, 1943); porch(-10370, 1931.5, -10386, 1928, -10381, 1943)
porch(-10380, 1957, -10371, 1959.5, -10374, 1945.5); porch(-10316.5, 1946, -10330, 1944, -10325, 1958); porch(-10350, 1968.5, -10340, 1971, -10343, 1956); porch(-10346, 2010, -10335, 2005, -10343, 1996)
porch(-10411, 1984, -10402, 1990, -10402, 1981); porch(-10456, 1953, -10447, 1959, -10445, 1953); porch(-10491, 1933, -10483, 1936, -10483.5, 1920); porch(-10534, 1925, -10527.5, 1929.5, -10525, 1922)

# ---- what stands there
thing('portal', -10499, 1876.2, -14, 25, 1); thing('portal', -10305, 1957.8, 76, 14.5, 0)
thing('glass', -10498, 1894.5, -97, 14, 5.6)
thing('frame', -10484, 1914.2, 12, 6.4, 9, 3.4, 6); thing('ring', -10575, 1879.5, 0, 4.4, 2.8); thing('cloud', -10499, 1957, 22); thing('pergola', -10427.5, 1970.2, 125, 6, 3)
thing('jet', -10426.5, 1955.5); thing('jet', -10423.5, 1961); thing('boulders', -10429.8, 1958.6, 0, 1.8); thing('boulders', -10421.4, 1967.6, 0, 1.6)
for k, x, z, a in [('climb', -10524.3, 1919.8, 15), ('spring', -10529.3, 1917.5, 0), ('tower', -10368.5, 1997.8, 20), ('mound', -10361, 1998, 0), ('swing', -10369, 1993.2, 12), ('spring', -10372, 2002, 30), ('gym', -10319, 2004, 30),
                   ('toy', -10430, 1941.1, 15), ('goal', -10579, 1881, 90)]:
    if k != 'goal': thing(k, x, z, a)
for x, z, a in [(-10535, 1911.5, 60), (-10454.5, 1922, 10), (-10437, 1948.5, -25), (-10389, 1948, 0), (-10332.5, 1952.5, 0), (-10387, 1990.5, -15), (-10322, 1991.5, 0)]: thing('hut', x, z, a)
for x, z, a in [(-10461, 1888.8, -16), (-10486, 1919.2, -14), (-10389, 1943.6, 0), (-10336, 1957.3, -12), (-10366, 1990, -14)]: thing('pad', x, z, a)
for x, z, a in [(-10512, 1879.8, -14), (-10330, 1913.9, -13), (-10312, 1918.2, -13), (-10373, 2027, 60)]: thing('planter', x, z, a, 4.4, 1.5)
# the tall pines along the wide street, and a few in the courts
for x, z, h in [(-10553, 1865.5, 11), (-10547, 1868.5, 9.5), (-10539, 1869, 12), (-10531, 1871.5, 10), (-10522, 1872.5, 11.5), (-10475, 1880.3, 11), (-10468, 1883, 9.5), (-10459, 1883.9, 12), (-10452, 1886.8, 10.5), (-10443, 1890, 12), (-10437, 1897, 10),
                (-10429, 1893, 12.5), (-10423, 1899, 11), (-10416, 1897, 12), (-10410, 1902, 10), (-10398, 1902, 11), (-10390, 1906, 12), (-10381, 1905, 10.5), (-10373, 1910, 11.5), (-10366, 1909.5, 10), (-10357, 1913.5, 11.5),
                (-10510.5, 1906.5, 10), (-10514, 1907.8, 8.5), (-10469.5, 1932, 9.5), (-10393, 1935.5, 10.5), (-10396.5, 1937, 9), (-10560, 1883, 11), (-10563, 1880.5, 9)]: thing('pine', x, z, 0, h)
# the low stone wall along the walk in the south
thing('wall', 0, 0, 0, -10522, 1951.5, -10486, 1965.2, -10470, 1976); thing('wall', 0, 0, 0, -10462, 1981.5, -10436, 1998.5, -10414, 2013)
