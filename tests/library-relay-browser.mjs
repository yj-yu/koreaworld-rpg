import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { traces } from '../scripts/journey/reading-smoke.mjs';

// Keep browser-only paths explicit. CI follows these references even
// when a change only touches an on-demand panel or its stylesheet.
const stages = [
  ['initial',[
    'public/journey/reading-directory.js',
    'public/journey/library-relay/relay.css'
  ]],
  ['signup',[
    'public/journey/library-relay/view.js',
    'public/journey/library-relay/bindery.js',
    'public/journey/library-relay/storage.js',
    'public/journey/library-relay/achievements.js'
  ]],
  ['practice',[
    'public/journey/library-relay/workbench.js',
    'public/journey/library-relay/rehearsal.js'
  ]],
  ['review',[
    'public/journey/library-relay/debrief.js',
    'public/journey/library-relay/review.js'
  ]],
  ['exhibit',[
    'public/journey/library-relay/display.js',
    'public/journey/library-relay/exhibition.js'
  ]],
  ['end',[
    'public/journey/library-relay/mailroom.js',
    'public/journey/library-relay/parcels.js',
    'public/journey/library-relay/studio.js',
    'public/journey/library-relay/album.js',
    'public/journey/library-relay/postcards.js',
    'public/journey/library-relay/ink.js',
    'public/journey/library-relay/tour.js',
    'public/journey/library-relay/playbill.js',
    'public/journey/library-relay/theater.js',
    'public/journey/library-relay/cutouts.js',
    'public/journey/library-relay/anthology.js',
    'public/journey/library-relay/stories.js'
  ]]
];
assert.deepEqual(traces.map(trace=>trace.locale),['ko','en']);
for (const trace of traces) {
  for (const [i,[stage,paths]] of stages.entries()) {
    for (const path of paths) {
      assert.ok(trace[stage].has(path),trace.locale + ' missing ' + path + ' at ' + stage);
      const before = stage === 'review' ? 'finish' : stages[i-1]?.[0];
      if (before) assert.ok(!trace[before].has(path),path + ' loaded too soon at ' + before);
    }
  }
}
console.log('Delivery browser module boundaries passed');

// Count distinct JS and CSS response bodies at each checkpoint. This is
// a reproducible gzip estimate, excluding the shared directory, headers,
// location data and browser caching. It does not measure frame time.
if (process.argv.includes('--dist')) {
  const sizes = new Map();
  for (const trace of traces) {
    for (const [stage] of stages) {
      const files = [...trace[stage]].filter(path=>path.startsWith('public/journey/library-relay/'));
      let bytes = 0, gzip = 0;
      for (const path of files) {
        if (!sizes.has(path)) {
          const data = readFileSync(new URL('../dist/'+path.slice('public/'.length),import.meta.url));
          sizes.set(path,{bytes:data.length,gzip:gzipSync(data).length});
        }
        const size = sizes.get(path);
        bytes += size.bytes;
        gzip += size.gzip;
      }
      console.log(trace.locale,stage,files.length,'relay resources',bytes,'bytes',gzip,'gzip bytes');
    }
  }
}
