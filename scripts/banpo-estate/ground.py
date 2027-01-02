"""What lies on the ground of 래미안 트리니원, the third part of Banpo Jugong 1: drives, the main gate and its turning ring, the forest in the middle with its water, gardens, play areas.

World metres, x east and z south of the city's origin; laid out by scripts/imun-estates/build.py. Surfaces and things as in scripts/imun-estates/plan.py.
  Sources: towers and shop buildings by eye from satellite pictures of January and December 2026 (no picture stored).
  What the gardens hold: press reports on the finished estate, July and August 2026 (sources of the site list, data/seoul-sites/sites.json): a gate after a cut
  diamond, a turning ring with one big hackberry behind it, a forest of about 13,000 m2 in the middle with pines, maples, moss and black stone, water that runs
  like a valley stream beside a boarded walk, a plaza with a curved pond and a lawn in tiers, a sunken garden with water and pines, twelve waters, five gardens.
  ESTIMATES: where each of these, the drives, walks and play areas lie, their sizes, and all planting (the ground was still bare earth in January 2026).
  The sunken garden lies level here, held by low walls.
"""
import json, math, sys
from pathlib import Path
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import nearest_points, unary_union
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts/imun-estates'))
from plan import SOIL, LAWN, PALE, GREY, DARK, SLAB, BEIGE, BROWN, GREEN, SAND, ORANGE, TEAL, BLUE, RED, PURPLE, WATER, KERB, DECK, PEBBLE, SLATE, CREAM

FILE, TILES, ORDER, NAMES, FOOT, G = 'trinione-ground.bin', (1, 2, 14, 14), (6,), {}, {}, 6
NOTE = 'Ground of the estate Raemian Trinione (Banpo Jugong 1, third part). Towers by eye from satellite pictures of 2026, gardens after press reports of July and August 2026; places of drives, gardens, play areas and planting are estimates. scripts/banpo-estate/ground.py'
OUT = {G: [v for p in json.loads((ROOT / 'data/seoul-sites/sites.json').read_text())['finished'][0]['ring'] for v in p]}
KEEP = {'brilliant': 13, 'hackberry': 5, 'tiers': 11, 'falls': 6, 'footbridge': 4, 'gem': 4, 'steps': 7, 'house': 8}  # metres kept free of trees round the things of trinione-shapes.js
A, W, T = [], [], []


def area(m, *p): A.append((G, m, p))
def disc(m, x, z, r, rz=None): A.append((G, m, (x, z, r, rz or r), 'disc'))
def way(m, w, *p): W.append((G, m, w, p))
def drive(w, *p): W.append((G, PALE, w, p)); W.append((G, GREY, w - 1.2, p))
def thing(kind, x, z, turn=0, *more): T.append((G, kind, x, z, turn, *more))


# ---- drives for deliveries and fire engines; cars go down to the garage behind the gates
way(GREY, 6, 1139, 7210, 1141, 7222, 1148, 7253, 1157, 7286, 1169, 7311, 1180, 7338, 1175, 7360)  # the street along the east side
drive(6, 1022, 7246, 1040, 7237, 1070, 7230, 1100, 7224, 1126, 7217, 1141, 7219)
drive(5.6, 1026, 7297, 1045, 7293, 1075, 7291, 1100, 7283, 1130, 7276, 1156, 7272)
drive(5.6, 1034, 7344, 1052, 7348, 1080, 7349, 1110, 7345, 1140, 7340, 1178, 7334)
drive(6, 1022, 7270, 1023, 7296, 1030, 7318, 1035, 7340, 1034, 7360, 1032, 7374, 1044, 7388, 1052, 7403, 1053, 7416)
drive(6, 1024, 7300, 1008, 7310, 980, 7314, 950, 7318, 934, 7328, 908, 7334, 880, 7334, 862, 7342, 845, 7347, 822, 7346, 806, 7336, 800, 7312, 799, 7288, 792, 7270, 782, 7256, 776, 7244)
drive(5.6, 806, 7338, 811, 7365, 812, 7390, 815, 7412, 822, 7430, 821, 7450, 817, 7468, 812, 7482)
drive(5.6, 806, 7338, 780, 7345, 756, 7350, 738, 7353)
drive(5.6, 815, 7414, 850, 7419, 880, 7421, 905, 7413, 930, 7406, 960, 7401, 980, 7391, 1008, 7382, 1032, 7374)
drive(8, 1014.5, 7186, 1016, 7206, 1018, 7230, 1020, 7252, 1022, 7264)
disc(PALE, 1022, 7270, 11.6); disc(GREY, 1022, 7270, 11)
disc(KERB, 1022, 7270, 5.3); disc(LAWN, 1022, 7270, 5)
# ramps of the garage
way(GREY, 6, 1040, 7237, 1060, 7238, 1078, 7236); way(GREY, 6, 799, 7290, 786, 7292, 770, 7299)
# entrance squares
area(DARK, 1002, 7229, 1031, 7224, 1037, 7243, 1008, 7248); area(DARK, 772, 7250, 790, 7247, 799, 7264, 783, 7268)
# before the shops on Sinbanpo-ro and the lane behind them
area(SLAB, 772, 7248, 1119, 7160, 1130, 7160, 1136, 7186, 1128, 7201, 1030, 7226, 1008, 7231, 938, 7248, 922, 7252, 808, 7272, 800, 7262, 790, 7250)

# ---- the forest in the middle and its water
CREEK = (952, 7332, 944, 7338, 938, 7347, 940, 7356, 934, 7364, 926, 7366)
way(SLATE, 6.4, *CREEK); way(WATER, 4.2, *CREEK)
area(SLAB, 884, 7356, 898, 7348, 914, 7347, 930, 7353, 937, 7366, 935, 7382, 924, 7393, 906, 7397, 890, 7393, 881, 7382, 879, 7368)
area(WATER, 905, 7356, 918, 7357, 928, 7363, 930, 7374, 924, 7384, 912, 7389, 903, 7387, 910, 7381, 917, 7374, 917, 7367, 910, 7363, 902, 7362)
way(DECK, 2.6, 958, 7336, 951, 7343, 947, 7352, 948, 7362, 942, 7372, 936, 7378)
way(DECK, 2.2, 926, 7349, 934, 7345, 942, 7342, 951, 7343)
way(BEIGE, 2.4, 881, 7376, 872, 7372, 868, 7360, 866, 7348, 864, 7342); way(BEIGE, 2.4, 906, 7397, 908, 7405, 906, 7412); way(BEIGE, 2.4, 898, 7348, 896, 7341, 898, 7334)
way(SAND, 2, 936, 7384, 946, 7386, 958, 7380, 962, 7370, 956, 7360, 948, 7357); way(SAND, 2, 958, 7380, 968, 7386, 974, 7392)
way(SAND, 2, 884, 7390, 876, 7398, 874, 7408, 880, 7418); disc(SLATE, 876, 7388, 4); disc(SLATE, 956, 7352, 3.4)

# ---- the sunken garden between the towers and the shops: water, pines, low walls
area(SLAB, 932, 7262, 956, 7257, 963, 7270, 961, 7290, 950, 7299, 936, 7296, 929, 7282)
area(WATER, 938, 7268, 953, 7264, 957, 7272, 955, 7280, 949, 7276, 941, 7277); disc(SLATE, 943, 7287, 5.2, 4); disc(LAWN, 943, 7287, 4.3, 3.2)
way(BEIGE, 2.4, 950, 7298, 952, 7308, 951, 7317); way(BEIGE, 2.4, 932, 7264, 926, 7256, 926, 7247)
# the garden beside the first tower
area(SLAB, 866, 7278, 880, 7275, 886, 7285, 882, 7298, 870, 7300, 862, 7290); disc(LAWN, 873, 7287, 5); way(SAND, 2.2, 874, 7300, 876, 7312, 874, 7324, 872, 7334); way(SAND, 2.2, 866, 7280, 850, 7284, 826, 7284, 812, 7282, 799, 7286); way(SAND, 2.2, 884, 7282, 902, 7278, 918, 7274, 930, 7276)
disc(LAWN, 842, 7276, 8, 3.5); disc(LAWN, 908, 7268, 9, 4)

# ---- west: the long garden towards the bridge, play under the third tower
way(SAND, 2.4, 768, 7262, 756, 7276, 740, 7292, 722, 7308, 704, 7324, 690, 7340, 684, 7354, 686, 7370, 697, 7384, 716, 7410, 736, 7438, 752, 7456, 772, 7472, 790, 7484, 804, 7489, 858, 7490, 890, 7484, 926, 7474, 952, 7464, 974, 7455, 980, 7444, 978, 7430, 972, 7416, 966, 7402)
way(SAND, 2.2, 740, 7292, 748, 7306, 746, 7322, 738, 7336, 738, 7350); way(SAND, 2.2, 748, 7306, 762, 7310, 776, 7322, 788, 7332, 800, 7334)
area(SLAB, 752, 7312, 762, 7310, 772, 7318, 774, 7330, 764, 7337, 752, 7332); disc(WATER, 763, 7323, 5.6, 4.4); disc(LAWN, 724, 7326, 9, 7); disc(LAWN, 780, 7280, 8, 9)
area(GREEN, 756, 7356, 770, 7353, 784, 7357, 786, 7368, 776, 7378, 764, 7372); disc(CREAM, 772, 7364, 5.2); way(SAND, 2.2, 786, 7362, 798, 7360, 810, 7360)
area(GREEN, 782, 7420, 796, 7414, 806, 7418, 806, 7432, 798, 7438, 786, 7436, 780, 7430); disc(ORANGE, 794, 7426, 5.4); way(SAND, 2.2, 804, 7424, 814, 7420); way(SAND, 2.2, 780, 7428, 770, 7424, 752, 7420, 738, 7424, 730, 7430)
way(SAND, 2.2, 732, 7388, 742, 7398, 756, 7410, 770, 7424); way(SAND, 2.2, 732, 7388, 733, 7372, 735, 7356)

# ---- south: exercise, a lawn and the walk above Banpo stream
area(SLAB, 888, 7438, 902, 7434, 910, 7442, 908, 7456, 896, 7462, 886, 7454); disc(LAWN, 890, 7474, 12, 4); way(SAND, 2.2, 896, 7436, 892, 7428, 890, 7421); way(SAND, 2.2, 898, 7460, 904, 7470, 908, 7479)
# ---- east: water play, two gardens
area(TEAL, 1046, 7360, 1058, 7356, 1070, 7360, 1072, 7374, 1060, 7382, 1048, 7376); disc(BLUE, 1059, 7368, 6.2); disc(CREAM, 1066, 7363, 2.4)
area(GREEN, 1116, 7353, 1130, 7350, 1142, 7352, 1140, 7360, 1128, 7366, 1118, 7362); disc(SAND, 1128, 7357.5, 5)
way(SAND, 2.4, 1060, 7421, 1085, 7416, 1112, 7404, 1126, 7392, 1124, 7376, 1126, 7365); way(SAND, 2.4, 1126, 7390, 1150, 7387, 1170, 7376, 1174, 7362)
area(SLAB, 1092, 7306, 1094, 7300, 1108, 7296, 1124, 7290, 1126, 7298, 1106, 7302, 1102, 7308)
area(SLAB, 1086, 7236, 1098, 7232, 1112, 7229, 1116, 7236, 1100, 7241, 1090, 7244); disc(LAWN, 1101, 7236, 4.6, 2.4); disc(LAWN, 1114, 7330, 12, 6); way(SAND, 2.2, 1078, 7346, 1092, 7338, 1106, 7332, 1122, 7324, 1138, 7318, 1158, 7310, 1166, 7308)
way(SAND, 2.2, 990, 7312, 1002, 7300, 1010, 7290, 1014, 7278); disc(SLAB, 1006, 7322, 5.4); way(SAND, 2, 1006, 7318, 1008, 7310)

# ---- from the doors of every tower to the two nearest ways that lie on different sides of it
def doors():
    rows = [r for v in json.loads((ROOT / 'scripts/lib/seoul-new-estates.json').read_text())['add'].values() for r in v if r[2].startswith('trinione-')]
    pair = lambda P: list(zip(P[::2], P[1::2]))
    houses = {r[2]: Polygon(pair(r[3])) for r in rows}; lines = [LineString(pair(p)) for _, m, _, p in W if m in (GREY, SAND, BEIGE)]
    wet = unary_union([Polygon(pair(a[2])) for a in A if a[1] == WATER and a[-1] != 'disc'])
    for r in rows:
        if r[1] != 1: continue
        home, P, found = houses[r[2]], pair(r[3]), []
        for (ax, az), (bx, bz) in zip(P, P[1:] + P[:1]):
            if math.dist((ax, az), (bx, bz)) < 6: continue
            at = Point((ax + bx) / 2, (az + bz) / 2)
            for l in lines:
                to = nearest_points(at, l)[1]; d = at.distance(to)
                if not 2 < d < 26: continue
                walk = LineString([at, to])
                if walk.intersection(home).length > .1 or walk.intersects(wet) or any(h.distance(walk) < 1.5 for k, h in houses.items() if k != r[2]): continue
                found.append((d, at, to, math.atan2(to.y - at.y, to.x - at.x)))
        found.sort(key=lambda f: f[0]); taken = []
        for d, at, to, turn in found:
            if len(taken) < 2 and all(math.cos(turn - o) < .2 for o in taken): taken.append(turn); way(BEIGE, 2.4, at.x, at.y, to.x, to.y)
        if not taken: print('no way to', r[2])


doors()

# ---- what stands there
thing('brilliant', 1018.6, 7237, 9, 27, 10); thing('hackberry', 1022, 7270, 0)
thing('gem', 1006, 7236, 10); thing('gem', 1033, 7231, 200); thing('gem', 796, 7254, 40)
thing('glass', 1081, 7235.6, 4, 14, 6); thing('glass', 764, 7301.5, 152, 14, 6)
thing('falls', 953.6, 7329.6, -40, 7); thing('footbridge', 937.5, 7344.5, 30, 7); thing('tiers', 894, 7379, 115, 11)
for x, z, r in [(931, 7359, 0), (945, 7347, 2.6), (936, 7352, 1.6), (928, 7388, 2), (899, 7360, 1.2), (876, 7388, 3.4), (956, 7352, 3), (943, 7287, 3.6), (957, 7285, 1.5), (730, 7318, 5), (764, 7318, 2.6)]: thing('blackstone', x, z, 0, r)
for x, z in [(912, 7359), (923, 7366), (921, 7379), (945, 7270), (953, 7275), (763, 7323)]: thing('jet', x, z)
thing('wall', 0, 0, 0, 931, 7263, 929, 7281, 935, 7295); thing('wall', 0, 0, 0, 957, 7257, 964, 7270, 962, 7289)
thing('frame', 873, 7287, 100, 9, 13, 5.4, 9.4); thing('house', 890, 7366, 80); thing('cloud', 757, 7332, 20); thing('ring', 1006, 7322, 0, 4.4, 2.5); thing('cloud', 1106, 7299, 16); thing('pergola', 897, 7459.4, 20, 14, 3.4)
thing('gym', 897, 7444, 15); thing('water', 1059, 7368, 0)
for k, x, z, a in [('climb', 772, 7364, 20), ('swing', 762, 7358, 10), ('spring', 778, 7372, 0), ('tower', 794, 7426, 30), ('dome', 786, 7432, 0), ('spring', 801, 7419, 0), ('climb', 1128, 7357.5, 10), ('spring', 1120, 7357, 0), ('star', 1136, 7355, 0)]: thing(k, x, z, a)
for x, z, a in [(856, 7330, 40), (932, 7310, 45), (1008, 7276, 45), (1036, 7284, 45), (1090, 7274, 15), (1046, 7336, 45), (1138, 7329, 10), (874, 7402, 45), (806, 7376, 90), (734, 7362, 0), (826, 7456, 45), (880, 7452, 45), (968, 7440, 45), (1050, 7394, 45), (1150, 7352, 10), (982, 7374, 45), (830, 7414, 0)]: thing('hut', x, z, a)
for x, z, a in [(1034, 7352, 90), (811, 7400, 90), (840, 7346, 0), (968, 7315, 6), (860, 7419.5, -3), (1092, 7347, 4), (1086, 7288, 12), (1000, 7385, 20), (770, 7347, 10)]: thing('pad', x, z, a)
for x, z, a in [(840, 7235.6, 11), (880, 7227, 11), (960, 7206.5, 15), (990, 7198.5, 15), (1056, 7183.6, 14), (1092, 7174.5, 14), (918, 7394, 20), (886, 7388, -30)]: thing('planter', x, z, a, 5, 1.8)
