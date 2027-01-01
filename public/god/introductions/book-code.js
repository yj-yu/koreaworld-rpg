// ASCII decisions only. CompressionStream writes a portable gzip member
// with its own error check. No citizen IDs, personal text or player wallet.
const classic = 'BOOK1-';
const expanded = 'BOOK2-';
const festival = 'BOOK3-';
function version(entries) {
  if (entries.some(e => ['alerts', 'relay', 'team', 'design'].includes(e?.[0]))) return festival;
  return entries.some(e => ['guest', 'inbox', 'draft'].includes(e?.[0])) ? expanded : classic;
}
const maxBytes = 512 * 1024;
export const maxLetters = 256 * 1024;
const invalid = () => new RangeError('Invalid notebook format');

async function transform(data, stream, limit, signal) {
  const reader = new Blob([data]).stream().pipeThrough(stream, { signal }).getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel();
        throw invalid();
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  signal?.throwIfAborted();
  const out = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

function letters(bytes) {
  let str = '';
  for (let i = 0; i < bytes.length; i += 8192) {
    str += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return btoa(str).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

export async function encodeBook(entries, signal) {
  signal?.throwIfAborted();
  if (!Array.isArray(entries) || entries.length === 0) throw invalid();
  const raw = new TextEncoder().encode(JSON.stringify(entries));
  if (raw.length > maxBytes) throw invalid();
  const bytes = await transform(raw, new CompressionStream('gzip'), maxLetters, signal);
  const code = version(entries) + letters(bytes);
  if (code.length > maxLetters) throw invalid();
  return code;
}

export async function decodeBook(input, signal) {
  signal?.throwIfAborted();
  if (typeof input !== 'string' || input.length > maxLetters) throw invalid();
  const code = input.trim();
  const header = code.slice(0, classic.length);
  if (header !== classic && header !== expanded && header !== festival) throw invalid();
  const text = code.slice(header.length);
  if (!/^[A-Za-z0-9_-]+$/.test(text)) throw invalid();
  const bytes = Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));
  if (letters(bytes) !== text) throw invalid();
  const raw = await transform(bytes, new DecompressionStream('gzip'), maxBytes, signal);
  const json = new TextDecoder('utf-8', { fatal: true }).decode(raw);
  // The format consists of nested tuples of numbers, strings, nulls
  // and booleans. Nothing in it needs a user-defined property name.
  if (!json.startsWith('[') || /[{}]/.test(json)) throw invalid();
  const data = JSON.parse(json);
  if (!Array.isArray(data) || !data.length || version(data) !== header) throw invalid();
  return data;
}
