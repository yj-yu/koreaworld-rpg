// Rock skins of mountains outside Seoul -> public/data/nature/<place>-rock.json, drawn by public/nature/rock-domes.js.
//   The ground comes from the place's own module in public/nature (the same surface shapes the terrain), on the elevation tiles the game reads.
//   Blender (scripts/nature/rock-skin.py, pip install bpy) lays a skin on it, breaks it into ledges and joints, shades the hollows and thins it to
//   two levels. Groups, so that only the rock in front of the player is fine. Ledges, joints and green are ESTIMATED.
//   A module gives: MID, decode(file), paint(D, x0, z0, n, cell, heights, cover), skin(D, x, z, h of the elevation model), rock(D, x, z) 0 to 1.
// Run: node scripts/nature/rock-skin.mjs hallasan|ulsanbawi   (elevation tiles are kept in raw/terrarium, which git ignores)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { PNG } from 'pngjs';
// place: module and its data, groups [name, fine, far triangles], how the groups are told apart (bearing round the middle, or along an axis), relief of the stone
const PLACES = {
  hallasan: { ground: 'halla-ground', groups: [['west', 6400, 1900], ['southwest', 6400, 1900], ['south', 6400, 1900]], style: { bed: 9, ledge: 2.6, joint: 3, block: 1.8, wide: 7, green: .78 } },
  ulsanbawi: { ground: 'ulsan-ground', along: true, groups: [['west', 7800, 2200], ['midwest', 7800, 2200], ['mideast', 7800, 2200], ['east', 7800, 2200]], style: { bed: 26, ledge: .9, joint: 4.2, block: 2.6, wide: 5, green: .86 } },
};
const name = process.argv[2], PL = PLACES[name]; if (!PL) throw new Error('place: ' + Object.keys(PLACES).join(', '));
const { MID, decode, rock, skin, paint } = await import(`../../public/nature/${PL.ground}.js`);
const { floor, min, max, round, hypot, atan2, PI } = Math;
const O = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')).origin, D = decode(JSON.parse(fs.readFileSync(`public/data/nature/${PL.ground}.json`, 'utf8')));
const ZOOM = 14, tiles = new Map(), l2x = lo => (lo + 180) / 360 * 2 ** ZOOM, l2y = la => (1 - Math.asinh(Math.tan(la * PI / 180)) / PI) / 2 * 2 ** ZOOM;
function tile(mx, my) {
  const k = mx + '_' + my; if (tiles.has(k)) return tiles.get(k);
  const f = `raw/terrarium/${ZOOM}_${k}.png`; if (!fs.existsSync(f)) { fs.mkdirSync('raw/terrarium', { recursive: true }); execFileSync('curl', ['-sSf', '--retry', '5', '--retry-all-errors', '-o', f, `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${ZOOM}/${mx}/${my}.png`]); }
  const p = PNG.sync.read(fs.readFileSync(f)), h = new Float32Array(65536); for (let i = 0; i < 65536; i++) h[i] = round((p.data[i * 4] * 256 + p.data[i * 4 + 1] + p.data[i * 4 + 2] / 256 - 32768) * 10) / 10;
  tiles.set(k, h); return h;
}
/** Height of the elevation model at world metres, read as app-ext/korea-stream.js reads it */
function dem(x, z) {
  const fx = l2x(O.lon + x / O.kx), fy = l2y(O.lat - z / O.kz), mx = floor(fx), my = floor(fy), h = tile(mx, my), px = min(255, max(0, (fx - mx) * 256 - .5)), py = min(255, max(0, (fy - my) * 256 - .5));
  const x0 = floor(px), y0 = floor(py), x1 = min(255, x0 + 1), y1 = min(255, y0 + 1), u = px - x0, v = py - y0;
  return (h[y0 * 256 + x0] * (1 - u) + h[y0 * 256 + x1] * u) * (1 - v) + (h[y1 * 256 + x0] * (1 - u) + h[y1 * 256 + x1] * u) * v;
}
// the box of the rock on the 10 m grid, a margin round it
let a0 = 1e9, b0 = 1e9, a1 = -1e9, b1 = -1e9; for (let j = 0; j < D.nz; j++) for (let i = 0; i < D.nx; i++) if (rock(D, D.x + i * 10, D.z + j * 10) > 0) { a0 = min(a0, i); a1 = max(a1, i); b0 = min(b0, j); b1 = max(b1, j); }
const X0 = D.x + (a0 - 3) * 10, Z0 = D.z + (b0 - 3) * 10, NX = a1 - a0 + 7, NZ = b1 - b0 + 7, ST = 2.5, K = 10 / ST, MX = (NX - 1) * K + 1, MZ = (NZ - 1) * K + 1;
// the terrain as the game has it: the elevation model on the 10 m points, painted
const T = new Float32Array(NX * NZ), cover = new Uint8Array(NX * NZ).fill(1); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) T[j * NX + i] = dem(X0 + i * 10, Z0 + j * 10);
paint(D, X0, Z0, NX, 10, T, cover);
const ground = new Float32Array(MX * MZ), smooth = new Float32Array(MX * MZ), mask = new Float32Array(MX * MZ);
for (let j = 0; j < MZ; j++) for (let i = 0; i < MX; i++) {
  const x = X0 + i * ST, z = Z0 + j * ST, u = min(NX - 1.001, i / K), v = min(NZ - 1.001, j / K), p = floor(u), q = floor(v), s = u - p, t = v - q, e = q * NX + p;
  ground[j * MX + i] = (T[e] * (1 - s) + T[e + 1] * s) * (1 - t) + (T[e + NX] * (1 - s) + T[e + NX + 1] * s) * t;
  mask[j * MX + i] = rock(D, x, z); smooth[j * MX + i] = mask[j * MX + i] > 0 ? skin(D, x, z, dem(x, z)) : ground[j * MX + i];
}
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rock-skin-')), put = (n, a) => fs.writeFileSync(path.join(dir, n), Buffer.from(a.buffer));
put('ground.f32', ground); put('smooth.f32', smooth); put('mask.f32', mask);
fs.writeFileSync(path.join(dir, 'in.json'), JSON.stringify({ x0: X0, z0: Z0, nx: MX, nz: MZ, step: ST, mid: [MID.x, MID.z], axis: PL.along ? [MID.ux, MID.uz] : null, groups: PL.groups, style: PL.style }));
execFileSync('python3', [new URL('./rock-skin.py', import.meta.url).pathname, dir], { stdio: 'inherit' });
const R = JSON.parse(fs.readFileSync(path.join(dir, 'out.json'), 'utf8')), b64 = f => fs.readFileSync(path.join(dir, f)).toString('base64');
const level = (g, lv) => ({ n: g[lv].n, p: b64(`${g.k}-${lv}-p.bin`), a: b64(`${g.k}-${lv}-a.bin`), w: b64(`${g.k}-${lv}-w.bin`), i: b64(`${g.k}-${lv}-i.bin`) });
const groups = R.groups.map(g => ({ k: g.k, o: g.o, r: g.r, fine: level(g, 'fine'), far: level(g, 'far'), pines: [], solid: [] }));
const text = JSON.stringify({ source: 'Rock outline: OpenStreetMap contributors (ODbL 1.0). Heights: Terrarium elevation tiles. Fins, clefts, ledges and joints of the rock are an estimate', note: 'as rock-domes.json', groups });
fs.writeFileSync(`public/data/nature/${name}-rock.json`, text); fs.rmSync(dir, { recursive: true });
console.log(name + '-rock.json', text.length, 'B;', groups.map(g => `${g.k} ${g.fine.n}/${g.far.n} points, r ${g.r}`).join('; '));
