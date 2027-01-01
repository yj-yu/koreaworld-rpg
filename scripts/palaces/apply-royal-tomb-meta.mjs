// Scoped metadata updater for the 6 Seoul UNESCO Joseon Royal Tomb complexes.
// Updates ONLY palace-{seonjeongneung,heoninneung,uireung,taereung,gangneung,jeongneung}
// in public/data/world-static.json (h) and public/data/landmarks-meta.json (coll, farShapes, emissiveNight: 1.5),
// preserving exact 1-line landmarks-meta.json with all -0 tokens intact.
// Usage: node scripts/palaces/apply-royal-tomb-meta.mjs [pid ...]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const BUILD = path.join(ROOT, 'build/palaces');
const WS_PATH = path.join(ROOT, 'public/data/world-static.json');
const LM_PATH = path.join(ROOT, 'public/data/landmarks-meta.json');

const ALLOWED = new Set([
  'seonjeongneung',
  'heoninneung',
  'uireung',
  'taereung',
  'gangneung',
  'jeongneung',
]);

const BODY = 0x9a3a2a;
const ROOF = 0x4b5159;

function roundN(v, digits) {
  const f = 10 ** digits;
  const r = Math.round(v * f) / f;
  return Object.is(r, -0) ? 0 : r;
}

function stringifyPreserveNegZero(obj, space) {
  return JSON.stringify(obj, (_k, v) => (Object.is(v, -0) ? '__NEG_ZERO__' : v), space).replaceAll('"__NEG_ZERO__"', '-0');
}

const args = process.argv.slice(2).filter(a => !a.startsWith('-'));
const pids = args.length ? args : [...ALLOWED];
for (const pid of pids) {
  if (!ALLOWED.has(pid)) {
    throw new Error(`Refusing to update non-royal-tomb ID: ${pid}`);
  }
}

const ws = JSON.parse(fs.readFileSync(WS_PATH, 'utf8'));
const lm = JSON.parse(fs.readFileSync(LM_PATH, 'utf8'));

for (const pid of pids) {
  const mp = path.join(BUILD, `${pid}.meta.json`);
  if (!fs.existsSync(mp)) {
    throw new Error(`Missing build meta file: ${mp}`);
  }
  const m = JSON.parse(fs.readFileSync(mp, 'utf8'));
  const hid = `palace-${pid}`;

  const hero = (ws.heroLandmarks || []).find(h => h.id === hid);
  if (!hero) throw new Error(`world-static.json missing heroLandmarks entry ${hid}`);
  hero.h = roundN(Math.max(8, m.top || 8), 1);

  const meta = (lm.meta || []).find(x => x.id === hid);
  if (!meta) throw new Error(`landmarks-meta.json missing meta entry ${hid}`);
  meta.coll = m.coll;
  meta.emissiveNight = 1.5;

  const shapes = [];
  for (const f of m.far || []) {
    if (f[0] === 'b') {
      const [, x, y0, z, w, h, dd, ry] = f;
      shapes.push(['b', roundN(x, 1), roundN(y0, 2), roundN(z, 1), roundN(w, 1), roundN(h, 2), roundN(dd, 1), roundN(ry, 4), BODY]);
    } else {
      const [, x, y0, z, rx0, rz0, rx1, rz1, h, ry] = f;
      shapes.push(['f', roundN(x, 1), roundN(y0, 2), roundN(z, 1), roundN(rx0, 1), roundN(rz0, 1), roundN(rx1, 1), roundN(rz1, 1), roundN(h, 2), 4, roundN(ry, 4), ROOF]);
    }
  }
  if (!shapes.length && Array.isArray(m.coll) && m.coll.length) {
    const top3 = [...m.coll]
      .sort((a, b) => {
        const area = c => {
          const xs = c.pts.map(p => p[0]);
          const zs = c.pts.map(p => p[1]);
          return Math.abs((Math.max(...xs) - Math.min(...xs)) * (Math.max(...zs) - Math.min(...zs)));
        };
        return area(b) - area(a);
      })
      .slice(0, 3);
    for (const c of top3) {
      const xs = c.pts.map(p => p[0]);
      const zs = c.pts.map(p => p[1]);
      shapes.push([
        'b',
        roundN((Math.min(...xs) + Math.max(...xs)) / 2, 1),
        0,
        roundN((Math.min(...zs) + Math.max(...zs)) / 2, 1),
        roundN(Math.max(1.0, Math.max(...xs) - Math.min(...xs)), 1),
        roundN(Math.max(2.0, c.h), 2),
        roundN(Math.max(1.0, Math.max(...zs) - Math.min(...zs)), 1),
        0,
        BODY,
      ]);
    }
  }
  lm.farShapes[hid] = shapes;
  console.log(`[apply-royal-tomb-meta] ${hid}: h=${hero.h}, coll=${meta.coll.length}, farShapes=${shapes.length}, emissiveNight=${meta.emissiveNight}`);
}

fs.writeFileSync(WS_PATH, JSON.stringify(ws, null, 2) + '\n', 'utf8');
const lmOut = stringifyPreserveNegZero(lm);
if (lmOut.includes('\n')) {
  throw new Error('landmarks-meta.json serialization unexpectedly contained a newline');
}
const negZeroCount = (lmOut.match(/(?<=[:,\[])-0(?=[,\]\}])/g) || []).length;
if (negZeroCount !== 8) {
  throw new Error(`landmarks-meta.json expected 8 -0 tokens, got ${negZeroCount}`);
}
fs.writeFileSync(LM_PATH, lmOut, 'utf8');
console.log(`[apply-royal-tomb-meta] OK (${pids.length} tombs updated, landmarks-meta 1-line with ${negZeroCount} -0 tokens preserved)`);
