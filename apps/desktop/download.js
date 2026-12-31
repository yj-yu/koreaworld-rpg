// Shared by PC updates and the optional local model. A partial is never
// executable or loadable. Verify the whole file, including any old prefix.
const { createHash } = require('node:crypto');
const { createReadStream } = require('node:fs');
const fs = require('node:fs/promises');

async function sha256(file, signal) {
  const hash = createHash('sha256');
  for await (const b of createReadStream(file, { signal, highWaterMark:1024 * 1024 })) hash.update(b);
  return hash.digest('hex');
}

async function savedBytes(part) {
  const stat = await fs.lstat(part).catch(error => {
    if (error.code !== 'ENOENT') throw error;
  });
  if (stat && (!stat.isFile() || stat.nlink !== 1)) throw Error('integrity');
  return stat?.size || 0;
}

async function download(fetcher, file, spec, signal, progress, plan = {}) {
  const part = plan.part || file + '.part';
  let offset = await savedBytes(part);
  if (offset > spec.size) { await fs.unlink(part); offset = 0; }
  signal.throwIfAborted();
  const stream = await fs.open(part, 'a', 0o600);
  let source;
  const append = async chunk => {
    signal.throwIfAborted();
    await stream.writeFile(chunk);
    offset += chunk.length;
    progress(offset);
  };
  try {
    const spans = plan.spans?.length ? plan.spans : [{ start:0, end:spec.size }];
    const buffer = plan.source && Buffer.allocUnsafe(256 * 1024);
    for (const span of spans) {
      while (offset < span.end) {
        signal.throwIfAborted();
        if (span.local !== undefined) {
          source ||= await fs.open(plan.source, 'r');
          const n = Math.min(buffer.length, span.end - offset);
          const read = await source.read(buffer, 0, n, span.local + offset - span.start);
          if (read.bytesRead !== n) throw Error('source');
          await append(buffer.subarray(0, n));
          continue;
        }
        const end = Math.min(offset + 16 * 1024 * 1024, span.end) - 1;
        const r = await fetcher(spec.url, {
          headers:{ Range:'bytes=' + offset + '-' + end, 'Accept-Encoding':'identity' },
          signal:AbortSignal.any([signal, AbortSignal.timeout(240000)]), credentials:'omit', cache:'no-store',
        });
        if (r.status === 200) {
          // A player consenting to a small patch may be on a metered line.
          if (plan.requireRange) { await r.body?.cancel(); throw Error('range'); }
          await stream.truncate(0);
          offset = 0;
        } else if (r.status !== 206 || r.headers.get('content-range') !== 'bytes ' + offset + '-' + end + '/' + spec.size) {
          await r.body?.cancel();
          throw Error('network');
        }
        const stop = r.status === 200 ? spec.size : end + 1;
        for await (const chunk of r.body) {
          if (offset + chunk.length > stop) throw Error('integrity');
          await append(chunk);
        }
        if (offset !== stop) throw Error('network');
      }
    }
  } finally {
    try { await source?.close(); } finally { await stream.close(); }
  }
  progress(offset);
  if (offset !== spec.size || await sha256(part, signal) !== spec.hash) {
    await fs.unlink(part);
    throw Error('integrity');
  }
  signal.throwIfAborted();
  await fs.rename(part, file);
}

module.exports = { sha256, download, savedBytes };
