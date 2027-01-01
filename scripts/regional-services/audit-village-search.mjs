// Run with node scripts/regional-services/audit-village-search.mjs.
// Compare the ordinary nine-cell sign list with the resident-pack fallback.
// A point is a town anchor, not necessarily a unique municipality or a shop.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createKoreaStreamer } from '../../src/korea-stream.js';
import { createNear, categoryMatch, queryCategory } from '../../public/app-ext/search-near.js';

const root = new URL('../../public/', import.meta.url);
const json = path => JSON.parse(readFileSync(new URL(path, root)));
const manifest = json('chunks/manifest.json');
const { towns } = json('data/country/towns.json');
const labels = json('data/seoul-labels.json');
const queries = ['주유소', '민박', '방앗간', '철물점', '카센터', '세탁소', '농자재', '농기계', '동물병원'];
const stats = queries.map(query => ({ query, literal: 0, local: 0, extended: 0 }));
const originalFetch = globalThis.fetch;
let reads = 0;
globalThis.fetch = async path => {
  reads++;
  const file = new URL(String(path).split('?')[0], root);
  assert.ok(file.href.startsWith(root.href));
  return new Response(readFileSync(file));
};

try {
  const korea = createKoreaStreamer({ scene: null, manifest, assetUrl: path => path });
  await korea.readyP;
  let improved = 0, before = 0, after = 0;
  const pos = { x: 0, z: 0 };
  const near = createNear({
    manifest, pos, streamer: { korea },
    fetchJson: path => {
      reads++;
      return path === 'data/seoul-labels.json' ? labels : json(path);
    }
  });
  for (const [, x, z] of towns) {
    pos.x = x;
    pos.z = z;
    const base = await near.ensure();
    const count = reads;
    let gain = false, had = false, has = false;
    for (const stat of stats) {
      const { query } = stat;
      const category = queryCategory(query);
      const result = await near.ensure(query);
      // The nearest list must stay intact even when the radius adds matches.
      assert.equal(reads, count, query + ' fetched a cold tile');
      assert.ok(result.length >= base.length && result.length <= base.length + 14);
      assert.ok(base.every((row, i) => row === result[i]));
      const literal = row => row[2] === 'b' && row[0].replaceAll(' ', '').includes(query);
      const matches = row => row[2] === 'b' && (literal(row) || categoryMatch(category, row));
      const old = base.some(literal), local = base.some(matches), found = result.some(matches);
      let last = 0;
      for (let i = base.length; i < result.length; i++) {
        const row = result[i];
        assert.ok(categoryMatch(category, row));
        const d = Math.hypot(row[3] - x, row[4] - z);
        assert.ok(last <= d && d <= 3000);
        last = d;
      }
      stat.literal += Number(old);
      stat.local += Number(local);
      stat.extended += Number(found);
      had ||= old;
      has ||= found;
      gain ||= !old && found;
    }
    before += Number(had);
    after += Number(has);
    improved += Number(gain);
  }
  console.table(stats);
  console.log({ anchors: towns.length, before, after, improved });
} finally {
  globalThis.fetch = originalFetch;
}
