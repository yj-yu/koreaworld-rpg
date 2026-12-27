import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { download, localAi } from '../apps/desktop/local-ai.js';

const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'koop-local-ai-'));
const file = path.join(dir, 'model.gguf'), part = file + '.part';
const data = Buffer.from('GGUF:sample');
const spec = { url:'https://example.invalid/model', size:data.length, hash:createHash('sha256').update(data).digest('hex') };
const progress = [];
const ok = new AbortController().signal;
const get = (fetcher, signal = ok) => download(fetcher, file, spec, signal, n => progress.push(n));
const response = (body, range) => new Response(body, range ? { status:206, headers:{'content-range':range} } : {});
const exists = name => fs.stat(name).then(() => true, () => false);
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
