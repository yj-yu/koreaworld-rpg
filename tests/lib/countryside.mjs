// Shared checks of the themes in public/countryside: a plain stand-in for the game, building a site, and what every site has to keep to.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { sculpt } from '../../public/nature/kit.js';
import { countryEnv } from '../../public/countryside/index.js';

const DATA = new URL('../../public/data/', import.meta.url);
const ORIGIN = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
const read = name => fs.readFileSync(new URL('country/' + name, DATA));

/** An env with ground H, land cover and a clock of the test's choice. over: replaces parts, for example { day: 300, free: () => false } */
export async function testEnv(over = {}) {
  const farm = Promise.resolve(JSON.parse(fs.readFileSync(new URL('nature/farmland.json', DATA))));
  const plain = {
    H: (x, z) => 20 + 1.5 * Math.sin(x / 90) + 1.2 * Math.cos(z / 110),
    cover: () => 11,
    free: () => true,
    road: () => null,
    xz: (lat, lon) => [(lon - ORIGIN.lon) * ORIGIN.kx, (ORIGIN.lat - lat) * ORIGIN.kz],
    json: async f => JSON.parse(fs.readFileSync(new URL(f, DATA))),
    bare: false, winter: false, low: false,
  };
  const env = countryEnv(plain, async f => (f.endsWith('.json') ? JSON.parse(read(f)) : new Uint8Array(read(f))), farm);
  await farm;
  const own = Object.create(env, Object.getOwnPropertyDescriptors(over));
  env.villages.near(0, 0, 10); // asks for the index
  await new Promise(r => setTimeout(r, 5));
  return own;
}

/** Villages round a place given in degrees, once their tiles are read */
export async function villagesAt(env, lat, lon, r = 2500) {
  const [x, z] = env.xz(lat, lon);
  env.villages.near(x, z, r);
  await new Promise(done => setTimeout(done, 5));
  return env.villages.near(x, z, r);
}

export function buildSite(m, site, env) {
  const out = { far: sculpt(), near: sculpt(), solids: [], texts: [], ways: [], planted: [], solid(...a) { out.solids.push(a); }, text(...a) { out.texts.push(a); }, path(...a) { out.ways.push(a); }, crown(...a) { out.planted.push(a); } };
  let steps = 0;
  for (const _ of m.build(site, env, out)) steps++;
  return { ...out, steps, tris: [out.far.tris, out.near.tris], shapes: [out.far.done(), out.near.done()] };
}

/** Numbers are finite, the site is small enough, stays on the ground, inside its circle, and is the same when built again */
export function checkSite(m, site, env, { far = 450, near = 900, high = 14, deep = 1.6 } = {}) {
  const a = buildSite(m, site, env);
  const b = buildSite(m, site, env);
  assert(a.tris[0] <= far, `${m.id} ${site.k}: ${a.tris[0]} triangles far`);
  assert(a.tris[1] <= near, `${m.id} ${site.k}: ${a.tris[1]} triangles near`);
  a.shapes.forEach((g, i) => {
    assert.deepEqual(g.p, b.shapes[i].p, `${m.id} ${site.k}: differs when built again`);
    for (let q = 0; q < g.p.length; q += 3) {
      const [x, y, z] = g.p.subarray(q, q + 3);
      assert(Number.isFinite(x + y + z), `${m.id} ${site.k}: not a number`);
      const h = y - env.H(x, z);
      assert(h > -deep && h < high, `${m.id} ${site.k}: ${h.toFixed(2)} m from the ground`);
      assert(Math.hypot(x - site.x, z - site.z) < (site.r || 0) + 1.5, `${m.id} ${site.k}: reaches out of its circle`);
    }
  });
  for (const [x, z, r] of a.solids) assert(Math.hypot(x - site.x, z - site.z) + r < (site.r || 0) + 1.5, `${m.id} ${site.k}: solid outside`);
  return a;
}

/** Share of the triangles whose normal looks the way they are wound */
export function outward(g) {
  let ok = 0;
  const n = g.p.length / 9;
  for (let i = 0; i < n; i++) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = g.p.subarray(i * 9, i * 9 + 9);
    const u = [bx - ax, by - ay, bz - az];
    const v = [cx - ax, cy - ay, cz - az];
    const f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (f[0] * g.v[i * 12] + f[1] * g.v[i * 12 + 1] + f[2] * g.v[i * 12 + 2] >= 0) ok++;
  }
  return n ? ok / n : 1;
}
