// Real ESM imports with a temporary, local copy of each endpoint. A failed
// module evaluation stays in the module map. Repeating the same URL fails.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, unlinkSync, rmdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import '../scripts/lib/world-static.mjs';
import { bufferedDecoder, modelModule, meshoptModule } from '../src/model-module.js';
import { GLTFLoader } from '../src/gltf-lazy.js';
import { loadFleetPack, loadFleetFull, loadTrafficPack, hasFleetModel } from '../src/fleet/models.js';

// Safari answers a second import() of a module that awaits something at its top while the first still waits, with nothing in it yet
// (WebKitGTK 2.52, 2026-12-25). The builders asked twice, one died without a word and the start stood still at 77 %. A module like
// that has one import() for all who want it. A new one in this list needs the same care, or better no await at its top.
{
  const { parseAst } = await import('vite'), { readdirSync } = await import('node:fs');
  const files = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(join(d, e.name)) : /\.js$/.test(e.name) ? [join(d, e.name).replaceAll('\\', '/')] : []);
  const waits = n => !!n && typeof n === 'object' && (Array.isArray(n) ? n.some(waits) : n.type === 'AwaitExpression' || n.type === 'ForOfStatement' && n.await
    || !/Function|MethodDefinition|PropertyDefinition/.test(n.type || '') && Object.values(n).some(waits));
  const found = [...files('src'), ...files('public')].filter(f => { const s = readFileSync(f, 'utf8').replace(/^if \(!import\.meta\.env\?\.PROD\) await .*$/gm, ''); return /\bawait\b/.test(s) && waits(parseAst(s)); });
  assert.deepEqual(found.sort(), ['src/landmarks/index.js', 'src/main.js', 'public/structs/road-structs.js'].sort());
  const builder = readFileSync('src/chunk-worker.js', 'utf8');
  assert.equal(builder.match(/import\([^)]*m\.sm\)/g).length, 1, 'the builder imports the road rules once');
  assert.match(builder, /rules \|\|= import/);
  assert.match(readFileSync('src/model-module.js', 'utf8'), /landmarkModule = modelTask\(/);
}

const dir = mkdtempSync(join(tmpdir(), 'koop-model-')), lib = join(dir,'lib');
mkdirSync(lib);
const saved = new Map(['fetch','document','performance','__koopGL','__koopLib'].map(k => [k,Object.getOwnPropertyDescriptor(globalThis,k)]));
const endpoints = [];
function fixture(name, failures, body) {
  const file = join(lib, name + '.js');
  writeFileSync(file, `
    const n = +(new URL(import.meta.url).searchParams.get('retry') || 0);
    if (n < ${failures}) throw Error('unavailable ${name} ' + n);
    ${body}
  `);
  endpoints.push(file);
}
// Only during dispatch. The asynchronous import runs with Node restored.
function browser(call) {
  const node = globalThis.process;
  try { globalThis.process = undefined; return call(); }
  finally { globalThis.process = node; }
}
try {
  fixture('long',10,'export const count = n;');
  fixture('short',2,'export const count = n;');
  // Use the normal pack reader. Replace just the codec and the input
  // magic here. Production compression round trips run in the build.
  fixture('fmb2',2,`
    export function unpack(data, decoder) {
      if (decoder.count !== 3) throw Error('wrong decoder');
      new Uint8Array(data)[3] = 49;
      return data;
    }
  `);
  fixture('meshopt_decoder',3,'export const MeshoptDecoder = { count:n };');
  fixture('gltf-loader',4,`
    export class GLTFLoader {
      hooks = [];
      constructor(manager) { this.manager = manager; }
      register(f) { this.hooks.push(f); return this; }
      setMeshoptDecoder(d) { this.decoder = d; return this; }
      loadAsync(file) { return [file, n, this.hooks, this.manager]; }
      parseAsync(buf) { return this.loadAsync(buf); }
    }
  `);
  globalThis.document = { baseURI:pathToFileURL(join(dir,'index.html')).href };
  const downloads = [];
  globalThis.fetch = async url => {
    if (url === 'data/fleet-meta.json') return new Response('{}');
    if (url.endsWith('.fmb')) {
      downloads.push(url);
      const data = readFileSync('public/' + url.replace('fleet-core','fleet-pack'));
      data[3] = 50;
      return new Response(data);
    }
    assert.equal(url, 'data/landmarks-meta.json');
    return new Response(readFileSync('public/data/landmarks-meta.json'));
  };
  const { getGltfLoader } = await import('../src/landmarks/index.js');
  let now = 0;
  globalThis.performance = { now:() => now };
  const short = modelModule('lib/short.js'), long = modelModule('lib/long.js');
  const hook = () => ({}), loader = new GLTFLoader('owner').register(hook);
  const fleet = () => loadFleetPack('models/fleet-pack.fmb');
  const traffic = () => loadTrafficPack('models/traffic-pack.fmb');
  await assert.rejects(loadFleetFull(),/fleet/);
  const a = short(), b = getGltfLoader(), c = browser(() => loader.l);
  const car = fleet(), street = traffic();
  for (let i=0; i<32; i++) {
    assert.equal(fleet(),car);
    assert.equal(traffic(),street);
    assert.equal(short(),a);
    assert.equal(getGltfLoader(),b);
    assert.equal(browser(() => loader.l),c);
  }
  const results = await Promise.allSettled([a,b,c,long(),car,street]);
  assert.equal(results[0].value.count,2);
  assert.equal(short(),a);
  assert.match(results[1].reason.message,/meshopt_decoder 2/);
  assert.match(results[2].reason.message,/gltf-loader 2/);

  for (const i of [4,5]) assert.match(results[i].reason.message,/meshopt_decoder 2/);
  assert.deepEqual(downloads.sort(),['models/fleet-core.fmb','models/fleet-pack.fmb','models/traffic-pack.fmb']);
  assert.ok(!hasFleetModel('sedan_c'));

  // During a longer outage the same rejected import is shared without
  // starting a new download for each model. Each module recovers separately.
  now=999;
  await assert.rejects(getGltfLoader(),/meshopt_decoder 2/);
  await assert.rejects(browser(() => loader.loadAsync('one')),/gltf-loader 2/);
  now=1000;
  const decoder = meshoptModule();
  downloads.length = 0;
  const [loaded, core, moving] = await Promise.all([getGltfLoader(), fleet(), traffic()]);
  assert.ok(hasFleetModel('sedan_c'));
  assert.ok(moving.getGeo(moving.models['shuttle:default']).attributes.position.count > 0);
  assert.equal(await traffic(),moving);
  assert.equal(await fleet(),core);
  const [full, again] = await Promise.all([loadFleetFull(),loadFleetFull()]);
  assert.equal(full,again);
  assert.equal(await fleet(),full);
  assert.notEqual(core,full);
  assert.deepEqual(downloads.sort(),['models/fleet-core.fmb','models/fleet-pack.fmb','models/traffic-pack.fmb']);
  assert.equal((await decoder).MeshoptDecoder.count,3);
  assert.equal(decoder,meshoptModule());
  assert.equal(loaded,await getGltfLoader());
  await assert.rejects(browser(() => loader.loadAsync('two')),/gltf-loader 3/);
  now=2999;
  await assert.rejects(browser(() => loader.parseAsync('three')),/gltf-loader 3/);
  now=3000;
  const [actual,other] = await browser(() => Promise.all([loader.l,loaded.l]));
  assert.equal(other.decoder,(await decoder).MeshoptDecoder);
  assert.equal(other.hooks.length,1);
  assert.equal(actual,await loader.l);
  assert.notEqual(actual,other);
  assert.deepEqual(await loader.loadAsync('four'),['four',4,[hook],'owner']);
  assert.deepEqual(await loader.parseAsync('five'),['five',4,[hook],'owner']);
  // Probe no faster than 1, 2, 4, ... seconds, capping the delay at 30.
  now = 0;
  let last = long();
  for (const [i, delay] of [1,2,4,8,16,30,30,30].entries()) {
    await assert.rejects(last, new RegExp('unavailable long ' + (i+2)));
    now += delay*1000-1;
    assert.equal(long(),last);
    now++;
    last = long();
  }
  assert.equal((await last).count,10);
  // Pausing the retry also lets us look at it during the cooldown.
  const pause = globalThis.setTimeout, timers = [];
  try {
    globalThis.setTimeout = (run, delay) => {
      assert.ok(delay >= 1000);
      timers.push(run);
    };
    // Many binary responses can be waiting for the same decoder. Allow one
    // shared timer. A second failure releases the files to their owners.
    let attempts = 0;
    const held = bufferedDecoder(async () => {
      if (++attempts < 4) throw Error('unavailable');
      return 'decoded';
    });
    const pending = held();
    for (let i=0;i<32;i++) assert.equal(held(),pending);
    await new Promise(done => setImmediate(done));
    assert.equal(timers.length,1);
    const failed = assert.rejects(pending,/unavailable/);
    timers.shift()();
    await failed;
    assert.equal(attempts,2);
    assert.equal(timers.length,0);
    const retry = held();
    await new Promise(done => setImmediate(done));
    assert.equal(timers.length,1);
    timers.shift()();
    assert.equal(await retry,'decoded');
    assert.equal(held(),retry);
    assert.equal(attempts,4);

  } finally { globalThis.setTimeout = pause; }
  console.log('[PASS] Shared imports, cooldown, vehicle recovery and full pack upgrade');
} finally {
  for (const [k, descriptor] of saved) {
    if (descriptor) Object.defineProperty(globalThis,k,descriptor);
    else delete globalThis[k];
  }
  for (const f of endpoints) unlinkSync(f);
  rmdirSync(lib);
  rmdirSync(dir);
}
