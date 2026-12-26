// After build-city-plazas.sh --falls-only: carry the walls, walkable surfaces and outline of the new model over to landmarks-meta.json and
// world-static.json. Touches the entry of Cheonggye Plaza only (apply_city_plazas_meta.py writes both plazas and the Spring).
// node scripts/gwanghwamun/apply-cheonggye-plaza.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
const id = 'cheonggye-plaza', at = f => new URL('../../' + f, import.meta.url), text = f => fs.readFileSync(at(f), 'utf8');
const m = JSON.parse(text(`build/gwanghwamun/${id}.meta.json`)), LM = 'public/data/landmarks-meta.json', WS = 'public/data/world-static.json', lm = JSON.parse(text(LM)), ws = JSON.parse(text(WS));
const pack = d => JSON.stringify(d, (_, v) => Object.is(v, -0) ? '_neg_0_' : v).replaceAll('"_neg_0_"', '-0') + (d === ws ? '\n' : '');
assert.ok(pack(lm) === text(LM) && pack(ws) === text(WS), 'review JSON packing');
const e = lm.meta.find(e => e.id === id), h = ws.heroLandmarks.find(h => h.id === id); assert.ok(e && h);
Object.assign(e, { r: m.r, coll: m.coll, plat: m.plat }); Object.assign(h, { lat: m.anchor.lat, lon: m.anchor.lon, exclusionRadius: m.r, exclusionPoly: m.excl }); ws.landmarkDemY[id] = m.demY;
fs.writeFileSync(at(LM), pack(lm)); fs.writeFileSync(at(WS), pack(ws)); console.log(id, m.coll.length, 'walls', m.plat.length, 'surfaces');
