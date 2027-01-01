"""What lies on the ground of 성동자이 리버뷰 (redevelopment zone of Yongdap-dong, sold as 청계리버뷰자이), laid out by scripts/imun-estates/build.py.

World metres, x east and z south of the city's origin. Surfaces and things as in scripts/imun-estates/plan.py.
  As of 1 January 2027 nobody lives here: 92.18 % built in October 2026, visit of the buyers on 9 January, moving in from February 2027
  (annuit3-cell.github.io/seongdong-xi-riverview.html). The towers and the shop front stood finished in the road view of July 2026.
  Sources: zone outline, Seoul open data OA-22712. Towers, low buildings, garage ramps and the line of the middle way by eye from the aerial picture of
  Kakao Map, taken while the lower floors went up. No picture is stored. No cars above ground, 2 basements, residents' hall below ground beside tower 103: sales texts.
  ESTIMATES: every walk, drive, garden, play area, gate and bed, their sizes and planting, the park in the east corner, and the fences that still close
  the gates. The car park in the north east belongs to the zone but not to the estate; it was in use in July 2026.
Coordinates below are those read off the aerial picture; MOVE brings them to the streets of the map (see "yongdap" in scripts/lib/seoul-new-estates.json).
"""
import json, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts/imun-estates'))
from plan import SOIL, LAWN, PALE, GREY, DARK, SLAB, BEIGE, BROWN, GREEN, SAND, ORANGE, TEAL, BLUE, RED, PURPLE, WATER, KERB, DECK, PEBBLE, SLATE, CREAM

FILE, TILES, ORDER, NAMES, FOOT, G = 'yongdap-ground.bin', (12, 13, -1, 0), (6,), {}, {}, 6
NOTE = 'Ground of the estate Seongdong Xi Riverview (Yongdap-dong). Zone outline: Seoul open data OA-22712. Towers and ramps by eye from aerial and road views; walks, drives, gardens, play areas, gates and planting are estimates. scripts/yongdap-estate/ground.py'
OUT = {6: json.loads((ROOT / 'scripts/lib/seoul-new-estates.json').read_text())['lots']['12,-1'][0]}
KEEP = {'portal': 9, 'shut': 1, 'rock': 7}  # metres kept free of trees round the things of yongdap-shapes.js
MOVE = (-7, 2)
A, W, T = [], [], []
go = lambda p: tuple(round(v + MOVE[i % 2], 1) for i, v in enumerate(p))


def area(m, *p): A.append((G, m, go(p)))
def disc(m, x, z, r, rz=None): A.append((G, m, (x + MOVE[0], z + MOVE[1], r, rz or r), 'disc'))
def way(m, w, *p): W.append((G, m, w, go(p)))
def drive(w, *p): way(PALE, w, *p); way(GREY, w - 1.5, *p)
def thing(kind, x, z, turn=0, *more): T.append((G, kind, round(x + MOVE[0], 1), round(z + MOVE[1], 1), turn, *more))


# ---- drives of blocks for fire engines and deliveries; cars go down at the gates
WEST = (6240, -212, 6238, -196, 6240, -172, 6247, -146, 6258, -122, 6270, -95, 6280, -72, 6290, -46, 6300, -20, 6312, 8, 6326, 34, 6338, 58, 6349, 84, 6362, 112, 6369, 132, 6381, 144, 6398, 145, 6416, 137, 6430, 127, 6444, 124, 6456, 131)
drive(5.6, *WEST)
drive(5.6, 6240, -172, 6252, -190, 6272, -203, 6292, -207, 6300, -212, 6318, -213, 6330, -214)
drive(5.6, 6434, -158, 6418, -150, 6407, -141, 6403, -128, 6392, -112, 6386, -99, 6392, -84, 6400, -66, 6402, -52, 6392, -46, 6387, -36, 6387, -20, 6390, -2, 6394, 12)
drive(5.6, 6456, -24, 6446, -14, 6443, -2, 6446, 14, 6455, 29, 6461, 43, 6455, 55, 6440, 62, 6422, 64, 6405, 64)
# ---- the way through the middle, from the shops in the north to the south gate
MIDDLE = (6336, -224, 6335, -206, 6333.5, -184, 6330, -168, 6334, -148, 6343, -124, 6348, -102, 6343, -84, 6345, -66, 6358, -54, 6366, -38, 6379, -14, 6389, 12, 6397, 36, 6403, 60, 6406, 82, 6406, 100, 6414, 118, 6420, 136)
way(DARK, 7, *MIDDLE); way(BEIGE, 3.4, *MIDDLE)
# ---- pavements before the shops and round the low buildings, entrance squares
area(SLAB, 6330, -222, 6343, -221, 6364, -220, 6382, -213, 6398, -199, 6414, -184, 6424, -172, 6418, -168, 6409, -178, 6398, -189, 6376, -207, 6362, -212, 6346, -213, 6338, -207, 6330, -206)
area(SLAB, 6340, -203, 6353, -200, 6364, -195.5, 6377, -193, 6385, -187, 6381, -172, 6366, -180, 6355, -198)
area(SLAB, 6424, -172, 6444, -152, 6434, -144, 6416, -142, 6400, -146, 6388, -149, 6384, -146, 6412, -172)
area(SLAB, 6440, -12, 6450, -22, 6459, -12, 6492, 17, 6480, 35, 6470, 38, 6448, 8)
area(SLAB, 6328, -58, 6350, -62, 6358, -44, 6344, -26, 6318, -13, 6309, -24, 6334, -38)
# ---- the water garden on the lid of the residents' hall, between the two halves of the middle
area(SLAB, 6352, -56, 6364, -50, 6376, -24, 6384, -6, 6372, -14, 6358, -26, 6350, -36)
area(WATER, 6360, -44, 6366, -38, 6372, -26, 6376, -16, 6370, -18, 6362, -28, 6356, -36)
disc(PEBBLE, 6355.5, -30, 3.6, 2.6); way(SLATE, 1.6, 6356, -33, 6366, -35, 6374, -38)
# ---- gardens and play
area(GREEN, 6302, -152, 6314, -158, 6325, -152, 6327, -140, 6318, -132, 6306, -136); disc(TEAL, 6315, -145, 6.5); disc(CREAM, 6315, -145, 4.4); disc(ORANGE, 6307, -139, 2.6)
way(SAND, 2.4, 6247, -146, 6262, -136, 6278, -134, 6292, -140, 6303, -146); way(SAND, 2.4, 6326, -147, 6334, -148)
way(SAND, 2.2, 6262, -198, 6270, -186, 6284, -180, 6294, -168, 6293, -152, 6300, -142); disc(LAWN, 6274, -189, 6, 4)
disc(SLAB, 6352, -140, 6.5, 5.5); way(SAND, 2.2, 6338, -138, 6352, -140, 6366, -146, 6378, -152, 6388, -149); disc(LAWN, 6350, -158, 10, 7)
way(SAND, 2.2, 6348, -102, 6362, -98.5, 6386, -99); way(SAND, 2.2, 6270, -95, 6277, -84, 6292, -80, 6312, -76, 6328, -78, 6343, -84); disc(LAWN, 6304, -81, 8, 3.4)
disc(LAWN, 6322, -99, 7, 4); way(SAND, 2.2, 6306, -90, 6322, -92, 6338, -98, 6348, -102)
way(SAND, 2.4, 6300, -20, 6312, -14, 6322, -18, 6340, -18, 6356, -20)
area(GREEN, 6362, 20, 6374, 14, 6384, 20, 6384, 32, 6374, 38, 6363, 34); disc(SAND, 6373.5, 26, 6.4); disc(CREAM, 6373.5, 26, 4.2)
way(SAND, 2.2, 6326, 34, 6340, 33, 6352, 29, 6364, 27); way(SAND, 2.2, 6384, 26, 6393, 24); way(SAND, 2.2, 6352, 12, 6362, 16, 6372, 8, 6384, 2)
disc(LAWN, 6343, 42, 6, 4); disc(LAWN, 6396, -12, 4.5, 6)
area(SLAB, 6392, 78, 6400, 76, 6399, 92, 6390, 97, 6384, 90); disc(LAWN, 6391.5, 86, 3.2)
way(SAND, 2.2, 6349, 84, 6362, 92, 6374, 94, 6386, 90); way(SAND, 2.2, 6400, 86, 6406, 84); way(SAND, 2.2, 6344, 68, 6350, 76, 6349, 84)
disc(LAWN, 6421, 82, 6, 5); way(SAND, 2.2, 6404, 70, 6420, 72, 6430, 68, 6440, 62); way(SAND, 2.2, 6406, 100, 6414, 108, 6428, 110, 6442, 116, 6444, 124)
disc(SLAB, 6418, 2, 7, 4); way(SAND, 2.2, 6394, 12, 6404, 6, 6418, 2, 6430, 6, 6446, 14); disc(LAWN, 6430, 20, 6, 4)
# ---- the park in the east corner (ESTIMATE)
way(BEIGE, 3, 6461, 43, 6474, 50, 6488, 58, 6502, 58, 6514, 52); way(BEIGE, 2.6, 6474, 50, 6476, 64, 6470, 78, 6474, 92, 6486, 88, 6496, 76, 6502, 58); way(BEIGE, 2.4, 6474, 92, 6470, 104, 6462, 110)
area(GREEN, 6478, 66, 6490, 64, 6495, 72, 6487, 82, 6477, 82); disc(SAND, 6486, 73, 5.4); disc(LAWN, 6494, 48, 9, 5); disc(LAWN, 6463, 88, 5, 10); disc(SLAB, 6512, 62, 5, 4)
# ---- the car park in the north east
area(GREY, 6452, -142, 6474, -121, 6509, -88, 6492, -70, 6470, -46, 6456, -34, 6440, -44, 6424, -62, 6412, -76, 6410, -100, 6412, -124, 6436, -126)

# ---- what stands there
thing('portal', 6424, -154, -45, 24); thing('portal', 6450, 127.5, 55, 20); thing('portal', 6449.5, -17.5, 45, 18)
for x, z, a, l in [(6429, -149.5, -43, 5), (6420, -158.5, -43, 5), (6453, 123, 57, 4.4), (6449, 132.5, 57, 4.4), (6453.5, -14, 45, 4), (6446, -21.5, 45, 4), (6238, -199, 7, 5.6), (6336, -226.5, 0, 7)]: thing('shut', x, z, a, l)
# the shops are finished but empty: glass from floor to board, no goods, no names (ESTIMATE: nobody has moved in, so nobody trades)
for x, z, a, l in [(6343.1, -211.1, -146, 8.7), (6354.5, -213.1, 176, 14.5), (6369.0, -210.4, 162, 14.2), (6387.6, -198.9, 141, 29.0), (6399.6, -159.4, 44, 37.0)]: thing('unlet', x, z, a, l)
thing('glass', 6304.5, -178, -73, 25, 7.5); thing('glass', 6331.5, -72, 110, 15, 7)
thing('rock', 6353, -41, 60, 9); thing('jet', 6366, -31); thing('jet', 6372, -21); thing('boulders', 6355.5, -30, 0, 3)
thing('ring', 6352, -140, 0, 4.6, 2.6); thing('ring', 6418, 2, 0, 3.6, 2); thing('cloud', 6391, -12, 80); thing('cloud', 6391, 86, 20)
thing('pergola', 6344, -214.5, 0, 12, 3); thing('gym', 6512, 62, 40)
for k, x, z, a in [('climb', 6315, -145, 20), ('mound', 6307, -139, 0), ('swing', 6322, -137, 40), ('spring', 6306, -149, 0), ('tower', 6373.5, 26, 30), ('swing', 6379, 18.5, 20), ('spring', 6366, 33, 0), ('dome', 6486, 73, 0), ('swing', 6481, 79, 0)]: thing(k, x, z, a)
for x, z, a in [(6268, -133, 0), (6306, -128, 0), (6318, -166, 90), (6354, -171, 45), (6372, -135, 45), (6391, -102, 0), (6328, -47, 90), (6412, -12, 30), (6281, -38, 22), (6422, 52, 40), (6378, 90, 0), (6454, 92, 40), (6404, 128, 20), (6478, -2, 45)]: thing('hut', x, z, a)
for x, z, a in [(6250, -140, -68), (6283, -64, -68), (6306, -5, -68), (6344, 73, -65), (6397, -74, -65), (6389, -28, 90), (6447, 59, 20), (6406, 142, 20)]: thing('pad', x, z, a)
thing('wall', 0, 0, 0, *go((6303, -129, 6312, -131, 6320, -129))); thing('wall', 0, 0, 0, *go((6378, -36, 6382, -24)))
T[-2] = (*T[-2][:2], 0, 0, *T[-2][4:]); T[-1] = (*T[-1][:2], 0, 0, *T[-1][4:])
