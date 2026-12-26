// Barley fields of Hagwon farm, Gochang (Gongeum-myeon): the hills that are green in April and May and white with buckwheat in September.
// Writes public/props/barley-fields-data.js and replaces the circles named NOTE in public/data/landmark-tree-clear.json.
// OSM: outline of the farm's main field (way 'Hagwon Farm', landuse=farmland, ODbL, by way of the Overture land use theme, release 2026-12).
// SEEN: the fields round it and the visitors' walks, read by eye off a satellite picture as points of a 1400 px square (z17 tiles from X0, Y0). Good to about 3 m.
// Run: node scripts/bake-barley-fields.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { clearCircles } from './lib/clear-circles.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'public/props/barley-fields-data.js'), CLEAR = path.join(ROOT, 'public/data/landmark-tree-clear.json');
const CHECK = process.argv.includes('--check'), NOTE = '청보리밭(고창 학원농장)', X0 = 111605, Y0 = 51748, PX = 1536 / 1400;
const OSM = [126.54059, 35.37653, 126.54042, 35.37582, 126.54019, 35.37478, 126.54026, 35.37465, 126.54039, 35.37453, 126.54058, 35.37432, 126.54066, 35.37424, 126.5407, 35.37409, 126.54079, 35.37394, 126.54094, 35.37376, 126.54103, 35.37368, 126.54096, 35.37362, 126.54087, 35.37317, 126.54086, 35.37298, 126.54092, 35.37283, 126.54106, 35.37249, 126.54124, 35.37201, 126.54138, 35.37153, 126.54144, 35.37145, 126.54157, 35.37139, 126.54205, 35.37127, 126.54336, 35.37107, 126.54343, 35.37109, 126.5434, 35.37129, 126.54332, 35.37154, 126.54327, 35.37169, 126.54328, 35.37184, 126.54331, 35.37207, 126.54341, 35.37244, 126.54348, 35.37285, 126.54351, 35.3735, 126.54352, 35.37468, 126.5435, 35.37483, 126.54337, 35.37496, 126.54293, 35.37519, 126.54253, 35.37537, 126.54216, 35.37548, 126.54202, 35.37548, 126.5419, 35.37551, 126.54177, 35.37562, 126.54172, 35.37577, 126.5416, 35.37591, 126.54146, 35.37605, 126.5412, 35.37627, 126.54094, 35.37645];
// Outlines
const SEEN = [
  [962, 585, 985, 594, 1000, 625, 1028, 650, 1030, 690, 1058, 730, 1080, 748, 1078, 790, 1085, 868, 1077, 892, 1043, 918, 1030, 948, 961, 937, 947, 870, 962, 740],
  [697, 370, 665, 555, 601, 588, 532, 498, 546, 470, 580, 445, 570, 427, 548, 428, 553, 395, 546, 360, 522, 320, 540, 315, 640, 347],
  [557, 283, 600, 217, 640, 183, 668, 183, 722, 250, 728, 352, 640, 328, 590, 314],
  [447, 355, 514, 324, 543, 362, 548, 400, 543, 430, 520, 450, 514, 412, 476, 397, 472, 380],
  [374, 425, 396, 388, 438, 363, 468, 405, 470, 463, 440, 498, 372, 455],
  [458, 490, 480, 473, 588, 592, 583, 603, 541, 609, 448, 508],
  [347, 477, 395, 498, 525, 623, 583, 696, 578, 718, 546, 729, 475, 655, 430, 673, 366, 610, 337, 545, 334, 500],
  [657, 5, 818, 5, 833, 32, 866, 57, 836, 130, 803, 170, 788, 213, 728, 229, 657, 150],
  [360, 672, 372, 676, 410, 758, 408, 800, 398, 825, 425, 868, 480, 945, 415, 938, 354, 915],
];
// Walks trodden into the main field for the festival, half width WALK m
const WALK = 1.4, WALKS = [
  [700, 410, 735, 435, 745, 470, 790, 480, 812, 478], [820, 490, 870, 500, 865, 545, 885, 600, 900, 640, 915, 665, 900, 718], [870, 500, 915, 515, 950, 548],
  [940, 558, 930, 600, 935, 660, 930, 700, 948, 722, 900, 718], [676, 555, 715, 560, 725, 610, 745, 665, 755, 700, 800, 725, 850, 740, 897, 718], [745, 470, 730, 520, 690, 545],
  [905, 590, 895, 680, 880, 750, 840, 810, 800, 870, 785, 903],
];

const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin, pairs = A => A.flatMap((v, i) => i & 1 ? [] : [[v, A[i + 1]]]);
const toXZ = ([lo, la]) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz], n = 2 ** 17 * 256;
const px = ([u, v]) => { const y = Math.PI * (1 - 2 * (Y0 * 256 + v * PX) / n); return toXZ([(X0 * 256 + u * PX) / n * 360 - 180, Math.atan(Math.sinh(y)) * 180 / Math.PI]); };
const fields = [pairs(OSM).map(toXZ), ...SEEN.map(P => pairs(P).map(px))], walks = WALKS.map(P => pairs(P).map(px));
const all = fields.flat(), mid = k => Math.round((Math.min(...all.map(p => p[k])) + Math.max(...all.map(p => p[k]))) / 2), c = [mid(0), mid(1)], loc = P => P.flatMap(([x, z]) => [Math.round((x - c[0]) * 10) / 10, Math.round((z - c[1]) * 10) / 10]);
const circles = fields.flatMap(P => clearCircles(P).map(([x, z, r]) => [+(O.lat - z / O.kz).toFixed(6), +(O.lon + x / O.kx).toFixed(6), Math.round(r), NOTE]));
const text = `// scripts/bake-barley-fields.mjs output (do not edit by hand). Outline of the first field OSM (ODbL), the others and the walks read off a satellite picture (estimated).
// BARLEY [id, centre [x, z], fields [ring], walks [line], half width of the walks m]; rings and lines are [x, z, ...] from the centre (0.1 m)
export const BARLEY = ${JSON.stringify([['hagwon', c, fields.map(loc), walks.map(loc), WALK]])};
`;
const T = JSON.parse(fs.readFileSync(CLEAR, 'utf8')), before = JSON.stringify(T);
T.circles = [...T.circles.filter(q => q[3] !== NOTE), ...circles];
const area = P => Math.abs(P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + (p[0] * q[1] - q[0] * p[1]) / 2; }, 0));
console.log(`[barley-fields] centre ${c}, ${fields.length} fields, ${(fields.reduce((s, P) => s + area(P), 0) / 1e4).toFixed(1)} ha, ${circles.length} tree-clear circles, data ${text.length} bytes`);
if (CHECK) { if (!fs.existsSync(OUT) || fs.readFileSync(OUT, 'utf8') !== text || JSON.stringify(T) !== before) { console.error('[barley-fields] out of date'); process.exit(1); } } else {
  fs.writeFileSync(OUT, text);
  fs.writeFileSync(CLEAR, JSON.stringify(T, null, 2) + '\n');
}
