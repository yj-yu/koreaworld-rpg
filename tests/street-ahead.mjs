// The street behind the start screen (public/app-ext/street-ahead.js): what is prepared before the press, in which order,
// and that the press, another place, a dead line or a hidden tab each end it. No browser. node tests/street-ahead.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { streetAhead, streetOf, MAKE, NEAR, SHEETS } from '../public/app-ext/street-ahead.js';

// A clock of its own: time only moves on when everything waits, to the next rest that is due. Nothing here waits for real time.
function stage({ tilesLeft = 3, uploadsLeft = 2, pressAt = Infinity, elsewhereAt = Infinity, primed = 'ok' } = {}) {
  const S = { now: 0, log: [], tilesLeft, uploadsLeft, buffers: false }, due = [];
  S.rest = ms => new Promise(ok => due.push({ at: S.now + ms, ok }));
  S.run = async work => {
    let over = false;
    const end = work.finally(() => { over = true; });
    while (!over) {
      await new Promise(ok => setImmediate(ok));
      if (over) break;
      due.sort((a, b) => a.at - b.at);
      const next = due.shift();
      if (!next) throw Error('everything waits and no rest is due');
      S.now = Math.max(S.now, next.at);
      next.ok();
    }
    return end;
  };
  S.opts = {
    stop: () => S.now >= pressAt, here: () => S.now < elsewhereAt, rest: S.rest, clock: () => S.now,
    tiles: () => { S.log.push('tiles'); return S.tilesLeft = Math.max(0, S.tilesLeft - 1); },
    prime: () => {
      S.log.push('prime');
      if (primed === 'never') return new Promise(() => {});
      if (primed === 'fails') throw Error('no context');
      S.buffers = true;
    },
    upload: () => { S.log.push('upload'); if (S.buffers) S.uploadsLeft = Math.max(0, S.uploadsLeft - 1); return S.uploadsLeft; },
  };
  return S;
}
const maker = (S, name, ms = 0) => async () => { S.log.push(name); if (ms) await S.rest(ms); S.log.push(name + ' made'); };
const first = (log, name) => log.indexOf(name);

{ // The whole of it: tiles, their buffers, their upload, then the makers one after the other, and the pictures read to the end.
  const S = stage(), asked = [], read = [];
  let own = false;
  const did = await S.run(streetAhead({ ...S.opts,
    after: S.rest(400).then(() => { own = true; }),
    make: [async () => { assert.ok(own, 'a maker ran before the citizen was ready'); await maker(S, 'cars', 300)(); }, maker(S, 'roofs', 200)],
    files: ['textures/a.webp', 'textures/b.webp'],
    get: async (u, o) => { asked.push([u, o.priority]); return { ok: true, arrayBuffer: async () => { read.push(u); } }; },
  }));
  assert.deepEqual(did, { tiles: true, sent: true, made: 2, files: 2 });
  assert.deepEqual(asked, [['textures/a.webp', 'low'], ['textures/b.webp', 'low']]);
  assert.deepEqual(read, ['textures/a.webp', 'textures/b.webp'], 'a picture that is not read to the end is not kept');
  const L = S.log;
  assert.ok(first(L, 'prime') > L.lastIndexOf('tiles', first(L, 'cars')), 'the buffers were made before all tiles stood');
  assert.ok(first(L, 'upload') > first(L, 'prime') && first(L, 'cars') > first(L, 'upload'));
  assert.ok(first(L, 'roofs') > first(L, 'cars made'), 'two makers at once');
  assert.equal(S.tilesLeft + S.uploadsLeft, 0);
  assert.deepEqual(L.slice(-3), ['tiles', 'prime', 'upload'], 'the last round found nothing left and ended');
  assert.equal(L.filter(x => x === 'prime').length, 2, 'what a maker brought gets its buffers too');
}
{ // The press ends it: the tile in hand is the last, no buffers, no maker. The ordinary way goes on from there.
  const S = stage({ tilesLeft: 50, pressAt: 175 });
  const did = await S.run(streetAhead({ ...S.opts, make: [maker(S, 'cars')] }));
  assert.deepEqual(did, { tiles: false, sent: false, made: 0, files: 0 });
  assert.deepEqual(S.log, ['tiles', 'tiles', 'tiles', 'tiles']);
}
{ // A press while the cars are made: the roofs are left to the ordinary way.
  const S = stage({ pressAt: 600 });
  const did = await S.run(streetAhead({ ...S.opts, make: [maker(S, 'cars', 500), maker(S, 'roofs')] }));
  assert.equal(did.made, 1);
  assert.ok(!S.log.includes('roofs'));
  assert.equal(S.log.at(-1), 'cars made', 'nothing moved after the press');
}
{ // The button leads somewhere else now: that place is loaded after the press. No more tiles here, and no cars for this street.
  const S = stage({ tilesLeft: 50, elsewhereAt: 120 });
  const did = await S.run(streetAhead({ ...S.opts, make: [maker(S, 'cars'), maker(S, 'roofs')] }));
  assert.deepEqual(did, { tiles: false, sent: false, made: 0, files: 0 });
  assert.ok(!S.log.includes('prime') && !S.log.includes('upload') && !S.log.includes('cars'));
  assert.equal(S.log.filter(x => x === 'tiles').length, 3);
  // Left while the cars were being made: they are finished, the roofs are not begun.
  const L = stage({ elsewhereAt: 600 });
  assert.equal((await L.run(streetAhead({ ...L.opts, make: [maker(L, 'cars', 500), maker(L, 'roofs')] }))).made, 1);
  assert.ok(!L.log.includes('roofs'));
}
{ // A line that went away: no timer runs for as long as the start screen is up, and the makers still get their turn.
  const S = stage({ tilesLeft: 9 });
  S.opts.tiles = () => { S.log.push('tiles'); return 7; };
  const did = await S.run(streetAhead({ ...S.opts, make: [maker(S, 'cars')], stall: 1000 }));
  assert.deepEqual(did, { tiles: false, sent: false, made: 1, files: 0 });
  const n = S.log.filter(x => x === 'tiles').length;
  assert.ok(n >= 20 && n <= 22, 'gave up after a second without a tile, not before: ' + n);
}
{ // Tiles that come slowly, but come, are waited for.
  const S = stage({ tilesLeft: 0 }); let calls = 0;
  S.opts.tiles = () => { S.log.push('tiles'); return Math.max(0, 3 - Math.floor(++calls / 15)); };
  assert.equal((await S.run(streetAhead({ ...S.opts, stall: 1000 }))).tiles, true);
}
{ // A hidden tab gives no frame, so the buffers never come. Nothing hangs: the upload gives up and the makers go on.
  const S = stage({ primed: 'never' });
  const did = await S.run(streetAhead({ ...S.opts, make: [maker(S, 'cars')], stall: 500 }));
  assert.deepEqual(did, { tiles: true, sent: false, made: 1, files: 0 });
}
{ // No context for the buffers: the same.
  const S = stage({ primed: 'fails' });
  const did = await S.run(streetAhead({ ...S.opts, make: [maker(S, 'cars')], stall: 500 }));
  assert.deepEqual(did, { tiles: true, sent: false, made: 1, files: 0 });
}
{ // A maker that fails or never answers holds nobody, and a picture that is not there is not counted.
  const S = stage(), warn = console.warn; let warned = 0; console.warn = () => { warned++; };
  try {
    const did = await S.run(streetAhead({ ...S.opts, patience: 2000,
      make: [async () => { throw Error('no cars'); }, () => new Promise(() => {}), maker(S, 'roofs')],
      files: ['gone.webp', 'lost.webp', 'there.webp'],
      get: async u => { if (u === 'lost.webp') throw Error('offline'); return { ok: u !== 'gone.webp', arrayBuffer: async () => {} }; },
    }));
    assert.deepEqual(did, { tiles: true, sent: true, made: 2, files: 1 });
    assert.equal(warned, 1);
    assert.ok(S.log.includes('roofs made'));
  } finally { console.warn = warn; }
}
{ // A step that throws (a lost context, a renderer without this way) ends the tiles, is said once and holds no maker.
  const S = stage(), warn = console.warn; let warned = 0; console.warn = () => { warned++; };
  S.opts.tiles = () => { throw Error('context lost'); };
  try {
    assert.deepEqual(await S.run(streetAhead({ ...S.opts, make: [maker(S, 'cars')] })), { tiles: false, sent: false, made: 1, files: 0 });
    assert.equal(warned, 1);
    const U = stage(); U.opts.upload = () => { throw Error('no buffer'); };
    assert.deepEqual(await U.run(streetAhead({ ...U.opts, make: [maker(U, 'cars')] })), { tiles: true, sent: false, made: 1, files: 0 });
  } finally { console.warn = warn; }
}
{ // Nothing to do is not an error, and a street without an upload step (the other renderer) is still laid.
  assert.deepEqual(await streetAhead(), { tiles: false, sent: false, made: 0, files: 0 });
  const S = stage(); delete S.opts.upload;
  assert.deepEqual(await S.run(streetAhead(S.opts)), { tiles: true, sent: false, made: 0, files: 0 });
  assert.ok(!S.log.includes('prime'));
}

// The game's own parts (streetOf), with a stand-in game and real, short timers.
const ORIGIN = { lat: 37.5, lon: 127, kx: 88000, kz: 111000 }, east = m => ({ lat: ORIGIN.lat, lon: ORIGIN.lon + m / ORIGIN.kx }), north = m => ({ lat: ORIGIN.lat + m / ORIGIN.kz, lon: ORIGIN.lon });
function game({ tiles = 2, lean = false, at = { x: 0, z: 0 }, citizen = east(0), pin = null } = {}) {
  const log = [], renderer = {}, camera = {};
  const W = { __spawnPick: pin, __bootSpawn: citizen, __koopLean: lean, __koopWhen: async (step, ms) => { log.push('when ' + step + ' ' + ms); } };
  const streamer = {
    left: tiles, pendingUploads: 0, primed: false,
    update(...a) { assert.deepEqual(a, [at, null, true, camera]); log.push('update'); if (this.left) { this.left--; this.pendingUploads++; } }, // a tile that stands waits for its upload
    flushCommits(ms) { assert.equal(ms, 4); },
    stats() { return { inFlight: Math.min(1, this.left), queued: Math.max(0, this.left - 1), commitQueueLen: 0 }; },
    prime(r, c) { assert.ok(r === renderer && c === camera); log.push('prime'); this.primed = true; },
    advanceUploads(r, c) { assert.ok(r === renderer && c === camera); assert.ok(this.pendingUploads > 0, 'asked to send nothing'); log.push('send'); if (this.primed) this.pendingUploads--; return this.primed; },
  };
  const G = { streamer, renderer, camera, manifest: { origin: ORIGIN } };
  for (const [name] of MAKE) G['ensure' + name] = async () => { log.push(name); };
  return { G, W, log, at, streamer, go: o => streetOf(G, { at, stop: () => false, files: [], ...o }, W) };
}
assert.deepEqual(MAKE.map(m => m[0]), ['Traffic', 'Fleet', 'Rooftops', 'Subway']);
assert.ok(NEAR >= 1200 && NEAR <= 1750, 'a citizen starts up to 1.2 km from the station, and the tiles reach 1.75 km');
{ // The street at the player's place, its buffers, its upload, then each maker after the files it waits for.
  const { log, streamer, go } = game();
  assert.deepEqual(await go(), { tiles: true, sent: true, made: 4, files: 0 });
  assert.equal(streamer.left + streamer.pendingUploads, 0);
  const makers = log.filter(x => !/^(update|prime|send)$/.test(x));
  assert.deepEqual(makers, ['when body 8000', 'Traffic', 'Fleet', 'when cars 12000', 'Rooftops', 'when body 9000', 'Subway']);
  assert.deepEqual(log.slice(0, log.indexOf('when body 8000')), ['update', 'update', 'prime', 'send', 'send'], 'tiles, their buffers, their upload, and only then the makers');
}
{ // Where the button leads, measured from where the game stands, in the game's own metres (east is +x, north is -z).
  // A citizen a kilometre from the station, nobody on the button, a pin at the feet: this street. Busan, or a pin across the river: not.
  for (const [o, is] of [[{ citizen: east(1000) }, true], [{ citizen: north(-1200) }, true], [{ citizen: null }, true], [{ citizen: null, pin: undefined }, true],
    [{ at: { x: 4000, z: -3000 }, citizen: { lat: ORIGIN.lat + 3000 / ORIGIN.kz, lon: ORIGIN.lon + 4000 / ORIGIN.kx } }, true], [{ at: { x: 4000, z: 3000 }, citizen: { lat: ORIGIN.lat + 3000 / ORIGIN.kz, lon: ORIGIN.lon + 4000 / ORIGIN.kx } }, false],
    [{ citizen: east(2000) }, false], [{ pin: { lat: 35.1577, lon: 129.0592 } }, false], [{ citizen: { lat: 35.1577, lon: 129.0592 }, pin: east(100) }, true], [{ citizen: east(0), pin: north(5000) }, false]]) {
    const g = game(o), did = g.go();
    assert.equal(did !== null, is, JSON.stringify(o));
    if (is) assert.equal((await did).made, 4); else assert.deepEqual(g.log, [], 'something was made for a street the player never sees');
  }
}
{ // Another face or a pin chosen while the street is laid: across the city ends it, tiles and makers; round the corner does not.
  for (const move of [W => { W.__bootSpawn.lat += .1; }, W => { W.__spawnPick = { lat: 35.1, lon: 129 }; }, W => { W.__bootSpawn = east(9000); }]) {
    const { W, log, go } = game({ tiles: 500 });
    setTimeout(() => move(W), 120);
    assert.deepEqual(await go(), { tiles: false, sent: false, made: 0, files: 0 });
    const n = log.filter(x => x === 'update').length;
    assert.ok(n >= 2 && n <= 4 && log.every(x => x === 'update'), 'work for a place that was left: ' + log);
  }
  const { W, go } = game({ tiles: 6 });
  setTimeout(() => { W.__bootSpawn = north(400); W.__spawnPick = undefined; }, 120);
  assert.deepEqual(await go(), { tiles: true, sent: true, made: 4, files: 0 });
}
{ // A page made lighter after a lost context keeps the old order, and so does everything after the press.
  const lean = game({ lean: true });
  assert.equal(lean.go(), null);
  assert.deepEqual(lean.log, []);
  const pressed = game();
  assert.deepEqual(await pressed.go({ stop: () => true }), { tiles: false, sent: false, made: 0, files: 0 });
  assert.deepEqual(pressed.log, []);
}
// The module, or one maker's files, can arrive after the button or the pin changed.
{
  const requests = [];
  const get = async u => { requests.push(u); return { ok: false }; };
  for (const opts of [{ stop: () => true }, { here: () => false }])
    await streetAhead({ ...opts, files: SHEETS, get });
  assert.deepEqual(requests, []);
}
for (const change of ['press', 'pin', 'save', 'lean']) {
  const { W, go, log } = game({ tiles: 0 });
  let pressed = false, waited = false;
  W.__koopWhen = async () => {
    waited = true;
    if (change === 'press') pressed = true;
    if (change === 'pin') W.__spawnPick = { lat: 35.1, lon: 129 };
    if (change === 'save') W.navigator = { connection: { saveData: true } };
    if (change === 'lean') W.__koopLean = true;
  };
  const did = await go({ stop: () => pressed });
  assert.ok(waited);
  assert.equal(did.made, 0, change);
  assert.deepEqual(log, ['update', 'prime'], change);
}
{ // The roof files can take 12 seconds. A turn that ended at 9 seconds must stay closed.
  const S = stage();
  let late, finished;
  const result = S.run(streetAhead({ ...S.opts, make: [
    signal => new Promise(ok => { late = signal; finished = ok; }),
    () => { S.log.push('next'); },
  ] }));
  await result;
  assert.ok(S.log.includes('next'));
  assert.ok(late.aborted);
  finished();
}
{ // A renderer without this way of sending, a maker the game does not have, files that were never listed: nothing breaks.
  const { G, W, log, streamer, go } = game();
  delete streamer.prime; delete streamer.advanceUploads; delete G.ensureSubway; delete W.__koopWhen;
  let pending = 0, reads = 0;
  Object.defineProperty(streamer, 'pendingUploads', {
    get() { reads++; return pending; }, set(n) { pending = n; },
  });
  const did = await go({ files: ['a.webp'] });
  assert.equal(reads, 2, 'only the two tile arrivals touch the counter when there is no upload method');
  assert.equal(did.tiles, true); assert.equal(did.made, 4);
  assert.ok(!log.includes('Subway') && log.includes('Rooftops'));
}

// What the game hands over (src/main.js).
const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
const block = main.slice(main.indexOf('// Until the press:'), main.indexOf('stBtn.onclick'));
assert.match(block, /if \(pressed\(\) \|\| navigator\.connection\?\.saveData\) return;/, 'someone who saves data may never press');
assert.ok(block.includes("if (!firstPin?.defer) modelModule('app-ext/street-ahead.js')().then(m => m.streetOf(window.__game, { at: P, stop: pressed, after: citizen, files: scansWanted() ? m.SHEETS.map(f => assetUrl(f)) : [] }))"),
  'the street is no longer prepared, or also where the place is loaded after the press');
assert.match(block, /const citizen = window\.__spawnPick \|\| !bs\?\.u \? null : import\(/, 'the citizen is prepared first, and only the one on the button');
assert.match(main, /mode: 'walk', pos: P,/, 'the first street is where the player stands');
assert.match(main, /const O = manifest\.origin, toXZ = \(la, lo\) => \[\(lo - O\.lon\) \* O\.kx, -\(la - O\.lat\) \* O\.kz\];/, 'the module measures with the game\'s own map');
// The same makers, with the same waits, stand in the list after the press: made once, found made there.
const after = main.slice(main.indexOf('void mayBuild.then'));
for (const [name, step, ms] of MAKE) {
  const f = step ? `later('${step}', ${ms / 1000}e3, ensure${name})` : 'ensure' + name;
  assert.ok(after.includes(f), f + ' is no longer made after the press');
}
// Nothing that listens to keys, speaks or ticks is made behind the start screen.
for (const name of ['Ui', 'Interact', 'Cj', 'News', 'Swim', 'Econ', 'Npc', 'Quests', 'Mobile']) assert.ok(!MAKE.some(m => m[0] === name), name);
// The big sheets are asked for ahead only when the picture will use them, by the address the picture asks for.
assert.match(main, /function drawWorld\(\) \{\s*lendJetLight\(person, hallLight\);\s*if \(scansWanted\(\)\) \{/);
const light = readFileSync(new URL('../public/app-ext/skyline-light.js', import.meta.url), 'utf8');
assert.ok(light.includes("load('cladding_tint',true),load('cladding_relief',true)") && light.includes("loadPbr('textures/'+key+'.webp',false,1,apart)"));
assert.deepEqual(SHEETS, ['textures/cladding_tint.webp', 'textures/cladding_relief.webp']);
assert.match(readFileSync(new URL('../src/streamer.js', import.meta.url), 'utf8'), /fetch\(assetUrl\(rel\), \{ priority: 'low' \}\)/);
// No Korean and no forbidden punctuation in the module: it shows nothing on screen.
const mod = readFileSync(new URL('../public/app-ext/street-ahead.js', import.meta.url), 'utf8');
assert.ok(!/[\u3131-\uD7A3\u2013\u2014\u00B7]/.test(mod));
console.log('street-ahead OK');
