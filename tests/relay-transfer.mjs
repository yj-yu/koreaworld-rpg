import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {REGIONS} from '../public/journey/regional-pass/relay/directory.js';

const root = new URL('../public/journey/regional-pass/',import.meta.url);
const read = name=>readFileSync(new URL(name,root),'utf8');
const bytes = name=>gzipSync(read(name)).length;
const packs = REGIONS.map(r=>'relay/packs/'+r.id+'.json');
const sizes = packs.map(bytes);
assert.ok(Math.max(...sizes)<12000);
assert.ok(bytes('relay/directory.js')<6400);
assert.deepEqual(readdirSync(new URL('relay/packs/',root)).sort(),
  REGIONS.map(r=>r.id+'.json').sort());
// Count the shared journey marker manager in full, even on a cold open.
const pins = '../map-pins.js';
const pinsURL = new URL(pins, root);
const files = new Set();
function visit(name) {
  if (files.has(name)) return;
  files.add(name);
  const url=new URL(name,root);
  for(const [,path] of read(name).matchAll(/^(?:import|export).*?from ['"]([^'"]+)['"]/gm)) {
    const next=new URL(path,url);
    if (next.href === pinsURL.href && name === 'progress.js') {
      visit(pins);
      continue;
    }
    assert.ok(next.href.startsWith(root.href), next.href);
    visit(next.href.slice(root.href.length));
  }
}
function graph(entry) {
  files.clear();
  visit(entry);
  return [...files].reduce((sum,f)=>sum+bytes(f),0);
}
const home=graph('index.js');
assert.ok(files.has(pins));
assert.ok([...files].every(f=>!f.startsWith('relay/')));
assert.ok(home<10000);
const restore=graph('relay/packs.js');
assert.ok(!files.has('relay/sheet.js'));
assert.ok(!files.has('relay/dispatch.js'));
assert.ok(restore+Math.max(...sizes)<18000);
// Only the longer saved rounds import the pair table. Include that
// deferred request in the same cold restore budget as the province.
const roundRestore=restore+graph('relay/rounds.js');
assert.ok(roundRestore+Math.max(...sizes)<18000);
const browse=graph('relay/sheet.js');
assert.ok(browse<18000);
console.log({home,restore,roundRestore,browse,maxProvinceGzip:Math.max(...sizes)});
