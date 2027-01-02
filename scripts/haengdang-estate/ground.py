"""What lies on the ground of 라체르보 푸르지오 써밋 (redevelopment zone Haengdang 7): the estate on its platform, the yards at both gates, the park in the west and the one in the east.

World metres, x east and z south of the city's origin; laid out by scripts/imun-estates/build.py. Surfaces and things as in scripts/imun-estates/plan.py, heights from level.mjs.
  Sources: aerial picture of Kakao Map (taken shortly before the move in of July 2025, gardens partly unfinished) and its road view of July 2026, both looked at only, no picture stored.
  The round court, the walk that winds across it, the crescent pond, the slides in orange, the yellow roof of the small play area and the gates follow them.
  Reports on the estate (Metro Seoul 2025-08-07, Smart Today, Etoday): garden "Flowing Forest" with the sunken court, a pond, water play, black curved shelters with round benches.
  ESTIMATES: sizes, heights, planting, the way down into the court, most of the two parks (bare ground in the aerial picture).
"""
import json, math, subprocess, sys
from pathlib import Path
from shapely.geometry import LineString, Polygon
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts/imun-estates'))
from plan import SOIL, LAWN, PALE, GREY, DARK, SLAB, BEIGE, BROWN, GREEN, SAND, ORANGE, TEAL, BLUE, RED, PURPLE, WATER, KERB, DECK, PEBBLE, SLATE, CREAM

FILE, TILES, ORDER, NAMES, FOOT, G = 'haengdang-ground.bin', (10, 10, 1, 2), (6,), {}, {}, 6
NOTE = 'Ground of the estate Lacervo Prugio Summit (Haengdang 7) and the parks beside it. Layout by eye from aerial and road views of 2025 and 2026; heights, sizes, planting and most of the parks are estimates. scripts/haengdang-estate/ground.py'
OUT = {6: json.loads((ROOT / 'scripts/lib/seoul-new-estates.json').read_text())['lots']['10,1'][0]}
KEEP = {'portal': 7, 'petal': 4, 'slides': 9, 'mouth': 4, 'shelter': 5, 'bays': 0, 'tower': 3.4}  # metres kept free of trees round the things of haengdang-shapes.js
A, W, T = [], [], []
LAT = json.loads(subprocess.run(['node', str(ROOT / 'scripts/haengdang-estate/level.mjs'), '--lattice'], capture_output=True, check=True, text=True).stdout)
X0, Z0, X1, Z1 = LAT['box']


def ground(x, z):
    """height at a point, between the metre posts as the game does it"""
    i, j = min(int(x), X1 - 1) - X0, min(int(z), Z1 - 1) - Z0; u, v, k, n = x - X0 - i, z - Z0 - j, j * (X1 - X0 + 1) + i, X1 - X0 + 1; h = LAT['h']
    return (h[k] * (1 - u - v) + h[k + 1] * u + h[k + n] * v if u + v <= 1 else h[k + n + 1] * (u + v - 1) + h[k + 1] * (1 - v) + h[k + n] * (1 - u)) / 100


def split(pair):
    """halves of a square, cut smaller where the ground is not flat across them, down to the metre posts at a wall"""
    out = []
    for t in pair:
        (ax, az), (bx, bz), (cx, cz) = list(t.exterior.coords)[:3]; x0, z0, x1, z1 = t.bounds; c = x1 - x0
        if x0 < X0 or z0 < Z0 or x1 > X1 or z1 > Z1: out.append(t); continue
        a, b, e = ground(ax, az), ground(bx, bz), ground(cx, cz); d = (bx - ax) * (cz - az) - (cx - ax) * (bz - az); off, low, high, n = 0, 99, 0, max(2, round(c))
        for i in range(n + 1):
            for j in range(n + 1 - i):
                v, w = i / n, j / n; h = ground(ax + (bx - ax) * v + (cx - ax) * w, az + (bz - az) * v + (cz - az) * w); off = max(off, abs(a * (1 - v - w) + b * v + e * w - h)); low, high = min(low, h), max(high, h)
        if off < .05 or c < 1.3: out.append(t); continue
        k = 5 if c == 5 and high - low > 1.2 else 2; s = c / k
        for i in range(k):
            for j in range(k):
                x, z = x0 + i * s, z0 + j * s; two = [Polygon([(x, z), (x + s, z), (x, z + s)]), Polygon([(x + s, z), (x + s, z + s), (x, z + s)])]
                out += split([q for q in two if t.buffer(.01).contains(q)])
    return out


def area(m, *p): A.append((G, m, p))
def disc(m, x, z, r, rz=None): A.append((G, m, (x, z, r, rz or r), 'disc'))
def way(m, w, *p): W.append((G, m, w, p))
def drive(w, *p): W.append((G, PALE, w, p)); W.append((G, GREY, w - 1.5, p))
def thing(kind, x, z, turn=0, *more): T.append((G, kind, x, z, turn, *more))
def band(m, w, *p):  # a way that lies over areas
    q = LineString(list(zip(p[::2], p[1::2]))).buffer(w / 2, cap_style='flat', quad_segs=4).simplify(.05); area(m, *[round(v, 2) for c in q.exterior.coords[:-1] for v in c])
def arc(x, z, r, a, b, n=16): return [round(v, 2) for i in range(n + 1) for t in [math.radians(a + (b - a) * i / n)] for v in (x + r * math.cos(t), z + r * math.sin(t))]


CX, CZ, CR = 5217.6, 1060.5, 22.5
MAIN = [*arc(CX, CZ, CR, -5.1, -211, 48), 5203, 1068.8, 5208, 1070.8, 5213, 1070.8, 5218, 1068.8, 5223, 1065, 5228.8, 1060.8, 5233.4, 1058.8]
LENS = [*arc(CX, CZ, CR, 12, 96, 18), 5222, 1078.3, 5229.7, 1070, 5234.7, 1066.7]

# ---- yards at street level before the two gates
area(GREY, 5196, 918, 5230.4, 915, 5230.4, 937, 5250, 937, 5256, 941, 5256, 950, 5184, 950, 5184, 940, 5195.5, 937)
area(SLATE, 5252, 916, 5286, 914, 5286, 940, 5262, 941, 5252, 936)
area(GREY, 5214, 1111, 5263, 1111, 5261, 1120, 5254, 1146, 5246, 1164, 5240, 1172, 5226, 1174, 5222, 1150, 5214, 1146)
# lanes through the gates, beds and islands beside them
area(SLATE, 5197.6, 918, 5228.6, 915.8, 5228.6, 937, 5240, 938.6, 5250, 940.6, 5250, 947.4, 5186, 947.4, 5186, 941.4, 5197.6, 938.6); area(SLATE, 5252.6, 1146.6, 5243, 1161.6, 5236, 1157, 5233.6, 1140, 5233.6, 1126, 5224, 1118.4, 5217, 1118.4, 5217, 1112.6, 5240, 1112.6, 5240, 1118, 5250, 1118, 5250, 1124.4, 5243.6, 1126, 5243.6, 1139); area(SLATE, 5251.4, 1146, 5264, 1153.3, 5253.6, 1168.6, 5242, 1161)
area(LAWN, 5231.6, 917, 5250.4, 917, 5250.4, 935.6, 5231.6, 935.6); area(LAWN, 5216, 1123, 5230, 1123, 5230, 1142, 5226, 1146, 5216, 1142); area(LAWN, 5247.6, 1127.4, 5256.6, 1126, 5253, 1141, 5247.6, 1137)
# ---- ring drive, the way across, ramps down to both yards
drive(6.2, 5190, 943.5, 5181, 943.5, 5172, 947, 5166, 954, 5162.5, 964, 5161.5, 976, 5161.5, 992, 5162.4, 1010, 5162, 1030, 5161.6, 1060, 5162, 1090, 5163, 1110, 5167, 1116.5, 5180, 1117.6, 5192, 1116.8, 5199, 1112.4, 5207, 1105.4, 5213, 1099, 5217, 1091)
drive(6.2, 5250, 944, 5260, 945.5, 5269, 950, 5275.5, 957, 5279.8, 966, 5281.5, 976, 5281.7, 1004, 5282.2, 1030, 5282.2, 1060, 5281, 1072, 5279, 1084, 5274, 1096, 5267.5, 1108, 5260, 1117, 5250, 1121, 5238, 1121)
way(PALE, 7.6, 5163, 1005, 5182, 1006, 5200, 1006.4, 5222, 1007, 5244, 1008, 5262, 1010.5, 5272, 1009, 5281, 1004)
area(PALE, 5164.5, 1059.6, 5173, 1063.4, 5184, 1062.5, 5194.5, 1052, 5194.8, 1069, 5190, 1071, 5178, 1069.5, 5164.5, 1071)
area(PALE, 5203, 1029, 5212, 1029, 5226, 1034, 5240, 1044, 5248, 1056, 5247.5, 1078, 5240, 1085, 5228, 1089, 5214, 1089, 5204, 1084, 5193, 1073, 5191, 1060, 5192, 1048, 5196, 1040)
way(PALE, 2.4, 5216, 1010, 5216.5, 1020, 5216, 1032)
# ---- forecourt between the two northern towers: three walks that part and meet
way(SLAB, 6, 5217, 974, 5214.5, 984, 5213.6, 994, 5213.4, 1004)
way(SLAB, 5.4, 5219, 981, 5230, 983, 5238, 992, 5245, 1001, 5250, 1008)
way(SLAB, 2.6, 5194, 993, 5201, 989, 5208, 983.6, 5213, 980); way(SLAB, 2.6, 5196, 1003, 5201, 997, 5208, 993, 5213, 991); way(SLAB, 2.6, 5214, 1003, 5221, 998, 5228, 996, 5236, 999, 5243, 1004)
# ---- gardens of the north
way(SAND, 2.2, 5179, 977.5, 5184, 970, 5186.6, 965, 5190.6, 965, 5191.4, 959, 5197, 958, 5206, 962, 5214, 969); way(SAND, 2.2, 5190.6, 965, 5192, 970, 5184, 977); disc(SLAB, 5185.5, 959, 3.2)
way(BEIGE, 2.2, 5212, 966.5, 5219, 966.5, 5227, 959, 5235, 956, 5243, 958.6, 5247.6, 966, 5250, 971, 5258, 971, 5265, 973, 5271, 980, 5276, 988); disc(SLAB, 5246, 972, 3.4)
area(GREEN, 5244.5, 955.5, 5252, 955, 5258, 953.4, 5263.8, 953.4, 5269.4, 957, 5273.6, 962, 5275, 968, 5275.4, 976, 5273, 980, 5266, 974, 5258.5, 969, 5257, 964.5, 5253, 961.8, 5248, 961.3)
area(SLATE, 5249, 962.6, 5253, 963, 5256.6, 966, 5257.6, 969.3, 5252, 969.3)
disc(ORANGE, 5262.5, 963.5, 5); disc(CREAM, 5264.3, 964.3, 2.4); disc(BLUE, 5266.5, 957, 1); disc(BLUE, 5255.5, 962, 1); disc(ORANGE, 5253.3, 960.6, 1)
# small children
area(SLATE, 5254, 1014.5, 5262, 1014, 5270, 1014.2, 5275.4, 1017, 5275, 1026, 5262, 1026.6, 5257, 1022, 5254, 1018); disc(BLUE, 5269.4, 1018.6, 1.2); disc(BLUE, 5265.8, 1020.8, 1.2); disc(BLUE, 5270.6, 1024.6, 1.2); area(GREEN, 5255, 1015, 5259, 1015, 5259, 1019, 5256, 1019)
way(BEIGE, 2.2, 5222, 1018, 5232, 1016.5, 5244, 1017, 5250, 1023, 5253, 1031, 5260, 1034, 5268, 1031); disc(SLAB, 5255.6, 1033, 3)
# beside the towers of the west
way(SAND, 2, 5166, 1014, 5173, 1020, 5176, 1028, 5170, 1034, 5165.5, 1040); disc(SLAB, 5176, 1027, 2.8)
area(SAND, 5169.7, 1072.4, 5179, 1071.6, 5188.4, 1072.4, 5193.6, 1077.6, 5193, 1081.7, 5188.8, 1086.7, 5183, 1089, 5176.3, 1088.8, 5171.3, 1086.7, 5169.7, 1082.5)
area(TEAL, 5170.4, 1076, 5174, 1078, 5176, 1083, 5181, 1084.6, 5184, 1088, 5177, 1088.2, 5172, 1086.2, 5170.4, 1082); area(ORANGE, 5176, 1073, 5184, 1073, 5191, 1077, 5185, 1078.4, 5179, 1076.4); area(PURPLE, 5187, 1080, 5193, 1079, 5188.4, 1086, 5184, 1087.6); disc(CREAM, 5179.9, 1081.3, 3.2)
# ball court and the yard of the southern tower
area(GREEN, 5166.4, 1124.6, 5179.6, 1124.6, 5179.6, 1146, 5168.4, 1146, 5166.4, 1140); area(SLATE, 5168.4, 1126.7, 5177.4, 1126.7, 5177.4, 1144, 5168.4, 1144)
way(DARK, 5.4, 5190.6, 1119, 5190.6, 1136, 5191, 1154); disc(SLAB, 5184.4, 1148.4, 3); way(SAND, 2, 5181, 1124, 5182.4, 1135, 5183, 1145, 5180, 1150, 5186, 1154, 5191, 1153)
way(SLAB, 2, 5228, 1092.4, 5240, 1091.8, 5250, 1091.6); disc(SLAB, 5243, 1086.6, 3)

# ---- the round court: planted rim, the winding walk, the floor and the small garden below it
area(LAWN, *arc(CX, CZ, CR + .6, 0, 352.5, 47)); band(CREAM, 4.2, 5192, 1066, 5196.5, 1069.6, 5203, 1074, 5210, 1075.6, 5217, 1074.4, 5223, 1070, 5229, 1064.8, 5236, 1062, 5243, 1061.4)
area(SLATE, *MAIN); band(PEBBLE, 3.4, *arc(CX, CZ, 19.5, -95, -16, 14)); area(PEBBLE, 5198, 1050, 5203, 1043, 5209, 1043.6, 5206, 1049, 5209, 1054, 5214, 1060, 5213, 1066, 5208, 1069, 5201, 1066, 5197.6, 1059)
area(LAWN, 5219.4, 1052, 5222, 1046.6, 5226.6, 1045.6, 5229, 1049.6, 5228, 1053, 5223, 1053.6); area(LAWN, 5203.6, 1055.4, 5207, 1055, 5209.4, 1059, 5208.6, 1064, 5205, 1066, 5203.4, 1063, 5204.6, 1059)
band(WATER, 2.2, 5206.6, 1053.2, 5202.6, 1054.6, 5202.2, 1058.6, 5200.8, 1062, 5201.6, 1065.4, 5204.6, 1067.2)
area(LAWN, *LENS); band(PEBBLE, 2, 5219, 1082.6, 5225, 1079, 5231, 1073, 5236, 1067.4)

# ---- the park in the west
disc(PALE, 5137.4, 978, 12); disc(LAWN, 5132.6, 977, 4.6, 6); disc(WATER, 5138.6, 973, 3.4, 2.6); disc(PEBBLE, 5143, 982, 3.4)
way(PALE, 2.6, 5117, 985, 5126, 981); way(PALE, 2.6, 5140, 967, 5148, 956, 5154, 948); way(PALE, 2.6, 5142, 989, 5141, 1000, 5146, 1012, 5150, 1026, 5151, 1044, 5150, 1064, 5147, 1078, 5140, 1092, 5138, 1108, 5146, 1120, 5154, 1132, 5163, 1150)
way(PALE, 2.4, 5148.6, 982, 5154, 985, 5160, 986); way(PALE, 2.4, 5151, 1044, 5158, 1046); way(PALE, 2.2, 5140, 1004, 5130, 1006)
area(GREEN, 5142.4, 1001, 5149, 995, 5155, 999, 5156, 1008, 5150, 1013, 5146, 1009); disc(SAND, 5150, 1004, 4)
area(SLATE, 5107.6, 1091, 5130, 1091, 5133, 1106, 5130, 1119, 5111, 1119.4, 5107.6, 1114)

# ---- the park in the east
way(BROWN, 2.4, 5292, 912, 5298, 925, 5306, 942, 5305, 964, 5310, 984, 5303, 1002, 5297, 1020, 5296, 1037, 5300, 1055, 5296, 1070, 5288, 1088)
way(BROWN, 2.4, 5306, 942, 5318, 952, 5324, 966, 5333, 980, 5341, 994, 5331, 1010, 5317, 1022, 5302, 1036); way(BROWN, 2.2, 5341, 994, 5352, 996); way(BEIGE, 2.2, 5284, 1012, 5293, 1012); way(BEIGE, 2.2, 5284, 1037, 5290, 1037)
way(BEIGE, 2.2, 5310, 984, 5322, 986, 5333, 980); disc(PALE, 5296.4, 1037, 7.4); disc(LAWN, 5296.4, 1037, 3.4); area(SLAB, 5292, 1006, 5306.6, 1004.6, 5307.4, 1017, 5293, 1018.6)
area(SLAB, 5325, 950, 5330, 947.6, 5356, 961, 5350, 974, 5345, 973, 5325, 963); disc(LAWN, 5318, 1002, 8, 5); disc(LAWN, 5322, 935, 9, 4); disc(LAWN, 5309, 1050, 4, 7)

# ---- what stands there
thing('portal', 5213, 928, 0, 33, 12, 2); thing('portal', 5244.8, 1152.8, 64, 18, 10, 1)
for x, z, a in [(5204, 949.2, 180), (5216, 949.2, 180), (5224, 1111.8, 0), (5234, 1111.8, 0)]: thing('mouth', x, z, a, 6.4)
# retaining walls along the upper edge of the platform, of the ramps and of the court
for L in [(5257.4, 950.5, 5181, 950.5, 5170.5, 958, 5166.6, 968), (5276.4, 968, 5273, 960, 5266.5, 953.5, 5257.4, 950.5), (5213.2, 1158.6, 5213.2, 1110.5, 5265, 1110.5, 5268.5, 1096, 5269.5, 1085)]: thing('wall', 0, 0, 0, *L)
RIM = [(MAIN[i], MAIN[i + 1]) for i in range(0, len(MAIN), 2)]
thing('wall', 0, 0, 0, *[v for p in RIM[3:49:3] + RIM[48:] + RIM[:1] for v in p]); thing('wall', 0, 0, 0, *arc(CX, CZ, 17.8, -95, -2, 7))
thing('slides', 5263, 965); thing('petal', 5179.9, 1081.3); thing('tower', 5150, 1004, 40); thing('climb', 5272.4, 1022.6, 90); thing('spring', 5260, 1023.4); thing('spring', 5249.5, 957.8); thing('swing', 5188.4, 1082.8, 50)
thing('goal', 5172.9, 1127.4); thing('goal', 5172.9, 1143.3, 180); thing('canopy', 5184.3, 1133, 90, 12, 3.6); thing('gym', 5172.5, 1121.4, 0)
thing('shelter', 5185.5, 959, 200); thing('shelter', 5246, 972, 60); thing('shelter', 5176, 1027, 150); thing('shelter', 5243, 1086.6, 180); thing('shelter', 5255.6, 1033, 120); thing('shelter', 5296.4, 1037, 0); thing('shelter', 5205, 1046.6, 30)
thing('frame', 5299.6, 1011.4, 84, 7, 10, 3.6, 6); thing('jet', 5138.6, 973); thing('jet', 5201.8, 1059); thing('puffs', 5232, 1134, 20); thing('tree', 5223.6, 1049.4)
thing('boulders', 5205.6, 1060.6, 0, 4); thing('boulders', 5272, 1078, 0, 3); thing('boulders', 5137, 973, 0, 5); thing('bays', 5119, 1105, 0, 8)
thing('pergola', 5233, 1014.4, 0, 23, 4); thing('pergola', 5148, 1060, 86, 14, 4)
for x, z, a in [(5209.4, 1017, 0), (5206, 957, 90), (5206.4, 1121, 0), (5251, 1087.6, 90), (5230.4, 1017, 0), (5166.8, 1095.6, 90), (5222.5, 955.6, 180)]: thing('hut', x, z, a)
for x, z, a in [(5200, 1006, 0), (5226, 1007, 0), (5162, 1030, 90), (5162.4, 1092, 90), (5184, 1117.6, 0), (5281.8, 1040, 90), (5161.5, 984, 90), (5190.6, 1131, 90)]: thing('pad', x, z, a)
# broken stone in the banks: along the street in the south west, and the steps of the slope to the park in the east
thing('stones', 0, 0, 0, 5196, 1162.6, 5180, 1159, 5166.4, 1152, 5157, 1142); thing('stones', 0, 0, 0, 5289.4, 994, 5289.4, 1008); thing('stones', 0, 0, 0, 5289.6, 1018, 5289.6, 1033); thing('stones', 0, 0, 0, 5289.6, 1042, 5289.6, 1064); thing('stones', 0, 0, 0, 5293.4, 1048, 5293.4, 1062)
thing('planter', 5240, 941.4, 0, 6, 1.8); thing('planter', 5220, 1116.6, 0, 5, 1.8)
