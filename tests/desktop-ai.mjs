import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { download, localAi } from '../apps/desktop/local-ai.js';
import { sense } from '../tools/pc/world/mind-scene.mjs';

const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'koop-local-ai-'));
const file = path.join(dir, 'model.gguf'), part = file + '.part';
const data = Buffer.from('GGUF:sample');
const spec = { url:'https://example.invalid/model', size:data.length, hash:createHash('sha256').update(data).digest('hex') };
const progress = [];
const ok = new AbortController().signal;
const get = (fetcher, signal = ok) => download(fetcher, file, spec, signal, n => progress.push(n));
const response = (body, range) => new Response(body, range ? { status:206, headers:{'content-range':range} } : {});
const exists = name => fs.stat(name).then(() => true, () => false);
// The F8 prompt reads only the citizen in front of the player. Their actual
// plan and needs stay in the game, as they do in the paired PC observer.
const actor = { x:0, y:0, z:1, npc:{ uuid:'local', displayName:'private', plan:[[0,24,'work_focus']] } };
const local = { st:{pos:{x:0,y:0,z:0}}, npc:{ active:[actor] }, hour:11.9 };
const calendar = { planAt:(_, h) => [0, 24, h < 12 ? 'work_focus' : 'lunch_local'], isMealActivity:a => a === 'lunch_local' };
const sample = sense(1, calendar, local, null);
assert.equal(sample.people[0].cue, 'meal');
assert.deepEqual(sample.encounters, []);
assert.ok(!JSON.stringify(sample).includes('private'));
actor.z = 200;
assert.deepEqual(sense(1, calendar, local, null).people, []);
try {
  const ai = localAi(dir, () => assert.fail('unexpected network access'));
  await ai.run('install', '../file');
  assert.equal((await ai.state()).task, '');
  assert.deepEqual(await fs.readdir(dir), []);
  await ai.run('chat', 'small', [], () => assert.fail('uninstalled model'));
  if ((await ai.state()).supported) assert.equal((await ai.state()).problem, 'missing');
  ai.close();
  await fs.writeFile(part, data.subarray(0, 4));
  await get((url, options) => {
    assert.equal(url, spec.url);
    assert.equal(options.credentials, 'omit');
    assert.equal(options.headers.Range, 'bytes=4-10');
    return response(data.subarray(4), 'bytes 4-10/11');
  });
  assert.deepEqual(await fs.readFile(file), data);
  assert.equal(progress.at(-1), 11);
  assert.ok(!await exists(part));
  await fs.unlink(file);
  await fs.writeFile(part, Buffer.from('bad'));
  await assert.rejects(get(() => response(data, 'bytes 0-10/11')), /network/);
  assert.ok(!await exists(file));
  await get(() => response(data)); // A server can ignore the range.
  assert.deepEqual(await fs.readFile(file), data);
  await fs.unlink(file);
  await assert.rejects(get(() => response(Buffer.alloc(data.length))), /integrity/);
  assert.ok(!await exists(file) && !await exists(part));
  await assert.rejects(get(() => response(data.subarray(0, 6))), /network/);
  assert.equal((await fs.stat(part)).size, 6);
  await assert.rejects(get(() => assert.fail('cancelled request'), AbortSignal.abort()), {name:'AbortError'});
  assert.ok(!await exists(file));
  await fs.writeFile(part, Buffer.alloc(data.length));
  await assert.rejects(get(() => assert.fail('must recheck existing partial')), /integrity/);
  assert.ok(!await exists(file) && !await exists(part));
} finally { await fs.rm(dir, {recursive:true, force:true}); }
console.log('[PASS] Desktop model selection, resume, restart, truncation, cancellation and integrity');
