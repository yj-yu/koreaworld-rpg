// Two branches touched different roads. The matching digest can come
// from either side, and a stale instance must stop the whole update.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { resolveFile } from '../scripts/resolve-arch-index.mjs';

const root = fs.mkdtempSync(join(tmpdir(), '도로 #arch-'));
const file = join(root, 'data/arch-map/index.json');
const read = path => fs.readFileSync(new URL('../public/' + path, import.meta.url));
const manifest = JSON.parse(read('chunks/manifest.json'));
const index = JSON.parse(read('data/arch-map/index.json'));
const subset = Object.entries(manifest.chunks).filter(([, t]) => t.b > 0).slice(0,2);
const files = subset.map(([,t]) => t.file);
const instance = f => 'data/arch-inst/' + f.slice(2);
try {
  for (const sub of ['data/arch-inst','data/arch-map','chunks']) fs.mkdirSync(join(root, sub), { recursive: true });
  fs.writeFileSync(join(root,'chunks/manifest.json'), JSON.stringify({ chunks: Object.fromEntries(subset) }));
  for (const f of files) for (const p of ['chunks/'+f,instance(f)]) fs.writeFileSync(join(root,p),read(p));
  const correct = { ...index, chunks: Object.fromEntries(files.map(f => [f, index.chunks[f]])) };
  const a = structuredClone(correct), b = structuredClone(correct);
  a.chunks[files[0]].chunkSha256 = '0'.repeat(64);
  b.chunks[files[1]].chunkSha256 = '1'.repeat(64);
  const conflict = (left, right, base) => [
    '<<<<<<< ours', JSON.stringify(left), ...(base ? ['||||||| base', JSON.stringify(base)] : []),
    '=======', JSON.stringify(right), '>>>>>>> theirs', '',
  ].join('\r\n');
  const get = () => fs.readFileSync(file,'utf8');
  const reject = source => {
    fs.writeFileSync(file,source);
    assert.throws(() => resolveFile(root,true));
    assert.equal(get(),source);
  };
  for (const source of [conflict(a,b), conflict(b,a,correct)]) {
    fs.writeFileSync(file,source);
    assert.equal(resolveFile(root,false), 2);
    assert.equal(get(), source);
    assert.equal(resolveFile(root,true), 2);
    assert.equal(get(), JSON.stringify(correct));
  }
  reject(get());
  reject(conflict(a,{ ...b, total: b.total+1 }));
  reject(conflict(a,{ ...b, chunks: {} }));
  const moved = structuredClone(b);
  moved.chunks[files[0]].offset++;
  reject(conflict(a,moved));
  const neither = structuredClone(a);
  neither.chunks[files[1]].chunkSha256 = '2'.repeat(64);
  reject(conflict(neither,b));
  for (const p of [instance(files[1]), 'chunks/'+files[0]]) {
    const data = read(p), changed = Buffer.from(data);
    changed[19] ^= 1;
    fs.writeFileSync(join(root,p), changed);
    reject(conflict(a,b));
    fs.writeFileSync(join(root,p), data);
  }
  assert.deepEqual(fs.readdirSync(join(root,'data/arch-map')), ['index.json']);
  console.log('[PASS] Matched both sides of the compact arch-map conflict to installed chunks and instances');
} finally {
  assert.equal(dirname(fs.realpathSync(root)), fs.realpathSync(tmpdir()));
  fs.rmSync(root,{ recursive:true, force:true });
}
