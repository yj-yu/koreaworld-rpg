// The old woods of Jongmyo, the Secret Garden and Changgyeonggung, the bare courts of its shrines and the level square before its gate (scripts/paint-palace-grounds.mjs)
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url)), man = JSON.parse(read('public/chunks/manifest.json')), O = man.origin, tiles = {};
const at = (x, z) => {
  const a = Math.floor(x / 1000), c = Math.floor(z / 1000), b = tiles[[a, c]] ??= read('public/' + man.terrain.template.replace('{tx}', a).replace('{tz}', c));
  const step = b.readUInt16LE(10), n = b.readUInt16LE(12), halo = b.readUInt16LE(14), q = Math.round((z - 1000 * c) / step + halo) * n + Math.round((x - 1000 * a) / step + halo);
  return [b.readInt16LE(16 + q * 2) / 10, b[16 + n * n * 2 + q]];
};
const regions = JSON.parse(read('data/palaces/regions.json')), outline = id => regions[id].map(([lat, lon]) => [(lon - O.lon) * O.kx, (O.lat - lat) * O.kz]);
const inside = (wall, x, z) => { let r = false; for (let i = 0, j = wall.length - 1; i < wall.length; j = i++) { const [a, b] = wall[i], [c, d] = wall[j]; if (b > z !== d > z && x < (c - a) * (z - b) / (d - b) + a) r = !r; } return r; };
const share = {};
for (const [id, least] of [['jongmyo', .6], ['huwon', .8], ['changgyeonggung', .45]]) { // Changgyeonggung holds its halls and the great pond too
  const wall = outline(id), X = wall.map(p => p[0]), Z = wall.map(p => p[1]);
  let all = 0, wood = 0;
  for (let x = Math.ceil(Math.min(...X) / 10) * 10; x < Math.max(...X); x += 10) for (let z = Math.ceil(Math.min(...Z) / 10) * 10; z < Math.max(...Z); z += 10) if (inside(wall, x, z)) { all++; wood += at(x, z)[1] === 1; }
  share[id] = Math.round(wood / all * 100) + ' %';
  assert.ok(wood / all > least, `only ${share[id]} of ${id} is wood`);
}
// The royal tombs lie in old woods (satellite map, scripts/paint-worldcover-seoul.py --tombs)
for (const [id, X, Z, R, least] of [['seonjeongneung', 6260, 6440, 200, .75], ['heoninneung', 9200, 11130, 200, .7], ['taereung', 10560, -7440, 400, .75], ['gangneung', 11240, -8100, 260, .55], ['uireung', 6990, -4150, 260, .45]]) {
  let all = 0, wood = 0;
  for (let x = Math.ceil((X - R) / 10) * 10; x <= X + R; x += 10) for (let z = Math.ceil((Z - R) / 10) * 10; z <= Z + R; z += 10) if (Math.hypot(x - X, z - Z) < R) { all++; wood += at(x, z)[1] === 1; }
  share[id] = Math.round(wood / all * 100) + ' %';
  assert.ok(wood / all > least, `only ${share[id]} round ${id} is wood`);
}
// No wood within 7 m of a hall: a tree stands up to that far beside its point
const place = {};
JSON.parse(read('public/data/world-static.json'), (k, v) => { if (v && typeof v.id === 'string' && v.lat && v.lon) place[v.id] = [(v.lon - O.lon) * O.kx, (O.lat - v.lat) * O.kz]; return v; });
let halls = 0;
for (const e of JSON.parse(read('public/data/landmarks-meta.json')).meta) if (/^palace-(huwon|changgyeonggung|jongmyo|seonjeongneung|heoninneung|taereung|gangneung|uireung)$/.test(e.id)) for (const { pts } of e.coll) {
  if (!pts || pts.length !== 4) continue;
  const side = [0, 1].map(i => Math.hypot(pts[i][0] - pts[i + 1][0], pts[i][1] - pts[i + 1][1]));
  if (Math.min(...side) < 4) continue;
  halls++;
  for (const [x, z] of pts) assert.notEqual(at(Math.round((x + place[e.id][0]) / 10) * 10, Math.round((z + place[e.id][1]) / 10) * 10)[1], 1, `wood at a hall of ${e.id}, ${x}, ${z}`);
}
assert.ok(halls > 40, halls + ' halls');
for (const [x, z] of [[1290, -1040], [1300, -1010], [1420, -900], [1380, -920]]) assert.notEqual(at(x, z)[1], 1, `trees in a court at ${x}, ${z}`);
for (let z = -610; z <= -470; z += 10) for (let x = 1450; x <= 1500; x += 10) {
  const [y] = at(x, z);
  // Preserve the plaza profile relative to the new OA-22241 elevation
  // datum. The correction fades over 140 m south of the gate.
  const t = Math.min(1, 1 - (z + 600) / 140);
  const drop = Math.round(53 * t * t * (3 - 2 * t)) / 10;
  assert.ok(y > 26.9 - drop && y < 29.5 - drop, `the square lies at ${y} m at ${x}, ${z}`);
  assert.ok(Math.abs(y - at(x, z - 10)[0]) < 1.5, `a step in the square at ${x}, ${z}`);
}
// Gyeongbokgung follows the satellite classes (data/palaces/gyeongbokgung-green.json): groves in the west and north, bare soil in the courts and on
// the restoration site, and no tree within a hall
{
  const G = JSON.parse(read('data/palaces/gyeongbokgung-green.json')), wall = outline('gyeongbokgung'), n = { trees: 0, lawn: 0, bare: 0 };
  assert.ok(G.rows.every(r => r.length === G.rows[0].length && /^[.gtw]+$/.test(r)));
  G.rows.forEach((row, j) => [...row].forEach((c, i) => {
    const x = G.x0 + i * 10, z = G.z0 + j * 10;
    if (!inside(wall, x, z) || x > 60 && z > -1168) return; // the car park
    const cover = at(x, z)[1];
    if (cover === 3 || cover === 6) return;
    if (c === '.') { n.bare++; assert.equal(cover, 34, `green on a bare yard at ${x}, ${z}`); } else if (cover === 2) n.lawn++; else if (cover === 1 || cover === 15) { n.trees++; assert.ok('tw'.includes(c), `trees on a lawn at ${x}, ${z}`); }
  }));
  assert.ok(n.trees > 500 && n.lawn > 200 && n.bare > 900, JSON.stringify(n));
  for (const [x, z] of [[-90, -1220], [-280, -1620], [-90, -1430]]) assert.ok([34, 6].includes(at(x, z)[1]), `a court is bare at ${x}, ${z}`);
  share.gyeongbokgung = n;
}
console.log(`[PASS] palace grounds: wood ${JSON.stringify(share)}, ${halls} halls free of it, level square before the gate`);
