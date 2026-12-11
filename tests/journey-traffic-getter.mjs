// window.__game.traffic is a getter returning the traffic manager object, not a function. city-discovery.js once called
// G.traffic?.() which threw "G?.traffic is not a function" on every 0.5 s view check (view hint never shown) and silently
// made the transit pass never see a ride. Public journey/props modules must not call G.traffic / G.npc / G.weather / G.subway.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const bad = [];
for (const d of ['public/journey', 'public/props', 'public/traffic-ext', 'public/npc', 'public/quests']) {
  if (!fs.existsSync(d)) continue;
  for (const f of fs.readdirSync(d).filter(f => f.endsWith('.js'))) {
    const s = fs.readFileSync(path.join(d, f), 'utf8');
    for (const m of s.matchAll(/\bG\??\.(traffic|npc|weather|subway)\??\.?\(\)/g)) bad.push(`${d}/${f}: ${m[0]}`);
  }
}
assert.deepEqual(bad, [], 'window.__game getters called as functions');
const src = fs.readFileSync('public/journey/city-discovery.js', 'utf8');
assert.match(src, /typeof t === "function" \? t\(\) : t/, 'city-discovery reads traffic through a getter-or-function helper');
console.log('journey-traffic-getter: ok');
