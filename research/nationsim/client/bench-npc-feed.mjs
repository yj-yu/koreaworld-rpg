// [NSIM] CPU time of public/npc/npc-sim.js crowd preparation: local 60,000 agent population vs the nationsim feed
// (real feed module, baked hour packs from public/nationsim/tiles). Run: node research/nationsim/client/bench-npc-feed.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const rd = p => fs.readFileSync(path.join(root, p)), ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const cap = ab(rd('public/data/citizens/capacity.bin')), dongs = JSON.parse(rd('public/data/seoul-dongs.json'));
const pool = JSON.parse(rd('public/data/npc/seoul-citizens.json')).citizens.slice(0, 30);
const kx = 111320 * Math.cos(37.5665 * Math.PI / 180), toLL = (x, z) => [37.5665 - z / 110950, 126.978 + x / kx];
const base = 'https://game.example/nationsim/tiles';
globalThis.fetch = async (u) => {
  const f = path.join(root, 'public/nationsim/tiles', String(u).slice(base.length + 1));
  if (fs.existsSync(f)) return { ok: true, arrayBuffer: async () => ab(fs.readFileSync(f)) };
  return { ok: false };
};
const { create } = await import('../../../public/npc/npc-sim.js');
const feedMod = await import('../../../public/nationsim/nationsim-feed.js');
let utc = (20000 * 86400 + 12.04 * 3600) * 1000 * 25 / 1000;
const F = feedMod.start({ staticBase: base, pack: true, getPlayerXZ: () => [-750, 750], nowMs: () => utc });
while (F.busy()) await new Promise(r => setTimeout(r, 5));

// a 5 x 5 chunk neighbourhood around City Hall, like refreshActive's activeNets
const tiles = []; for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) tiles.push([-2 + dx, 1 + dz]);
const cpu = f => { const t = process.cpuUsage(); f(); const d = process.cpuUsage(t); return (d.user + d.system) / 1000; };
const med = a => [...a].sort((x, y) => x - y)[a.length >> 1];
const crowd = S => { for (const [tx, tz] of tiles) for (let s = 0; s < 4; s++) S.who(tx, tz, s, 12.5, false, pool); };
const R = { local: { create: [], prep: [], who: [] }, feed: { create: [], prep: [], who: [] } };
for (let it = 0; it < 7; it++) {
  for (const mode of ['local', 'feed']) {
    let S;
    const r = R[mode];
    r.create.push(cpu(() => { S = create(cap, { dongs, toLL, nationsim: mode === 'feed', feed: () => (mode === 'feed' ? F : null) }); }));
    // prep is re-run on every half hour key or 220 m move; vary the hour so the local cache never hits
    r.prep.push(cpu(() => { for (let k = 0; k < 10; k++) S.prep(tiles, 12 + k * 0.5, false); }) / 10);
    r.who.push(cpu(() => crowd(S)));
  }
}
F.stop();
// the feed's own work outside prep: indexing the hour pack (once per game hour, 90 real s) and decoding the 3x3 tiles
// around the player (once per tile change or hour)
const packBuf = ab(fs.readFileSync(path.join(root, 'public/nationsim/tiles/nsim_h12.bin'))), pk = feedMod.unpackHour(packBuf);
const bufs = []; for (let dz = -1; dz <= 1; dz++) for (let dx = -2; dx <= 0; dx++) if (pk.has(`${dx}_${dz}`)) bufs.push(pk.get(`${dx}_${dz}`));
const dec = [], unp = []; for (let it = 0; it < 7; it++) { unp.push(cpu(() => feedMod.unpackHour(packBuf))); dec.push(cpu(() => { for (const b of bufs) feedMod.decodeTile(b); })); }
const out = {};
for (const m of ['local', 'feed']) out[m] = Object.fromEntries(Object.entries(R[m]).map(([k, v]) => [k + '_ms', +med(v).toFixed(2)]));
out.first_refresh_ms = { local: +(out.local.create_ms + out.local.prep_ms).toFixed(2), feed: +(out.feed.create_ms + out.feed.prep_ms).toFixed(2) };
out.feed_unpack_hour_ms = +med(unp).toFixed(2); out.feed_pack_bytes = packBuf.byteLength; out.feed_decode_3x3_ms = +med(dec).toFixed(2); out.feed_bytes_3x3 = bufs.reduce((a, b) => a + b.byteLength, 0);
console.log(JSON.stringify({ node: process.version, median_of: 7, tiles: tiles.length, ...out }, null, 1));
