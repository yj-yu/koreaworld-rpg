// Content-defined boundaries let the same bytes move inside a new installer.
// Build one index per release, independent of the version a player starts on.
const { createHash } = require('node:crypto');
const { createReadStream } = require('node:fs');
const fs = require('node:fs/promises');
const path = require('node:path');

const min = 16 * 1024, max = 128 * 1024;
const limit = 512 * 1024 * 1024;
const hex = /^[a-f0-9]{64}$/;
const gear = Uint32Array.from({ length:256 }, (_, n) =>
  createHash('sha256').update(Buffer.from([n])).digest().readUInt32LE());

// Gear selects cuts only. Identity always uses SHA-256. Bound each turn of
// work so reading a local setup file doesn't block the game window.
async function indexFile(file, signal) {
  const blocks = [], all = createHash('sha256');
  let size = 0, length = 0, roll = 0, hash = createHash('sha256');
  for await (const bytes of createReadStream(file, { signal, highWaterMark:max })) {
    size += bytes.length;
    if (size > limit) throw Error('size');
    all.update(bytes);
    let start = 0;
    for (let i = Math.max(0, min - 1 - length); i < bytes.length; i++) {
      roll = ((roll << 1) + gear[bytes[i]]) | 0;
      if ((roll & 0x7fff) && length + i - start + 1 < max) continue;
      length += i - start + 1;
      blocks.push([length, hash.update(bytes.subarray(start, i + 1)).digest('hex')]);
      hash = createHash('sha256');
      start = i + 1;
      length = roll = 0;
      i += min - 1;
    }
    length += bytes.length - start;
    hash.update(bytes.subarray(start));
  }
  if (length) blocks.push([length, hash.digest('hex')]);
  return { format:1, size, sha256:all.digest('hex'), blocks };
}

function validIndex(index, target) {
  if (index?.format !== 1 || index.size !== target.size || index.sha256 !== target.hash ||
      !Array.isArray(index.blocks) || index.blocks.length > Math.ceil(target.size / min)) return false;
  let size = 0;
  for (const pair of index.blocks) {
    if (!Array.isArray(pair) || pair.length !== 2) return false;
    const [n, hash] = pair;
    size += n;
    if (!Number.isInteger(n) || n <= 0 || n > max || (n < min && size !== target.size) ||
        typeof hash !== 'string' || !hex.test(hash)) return false;
  }
  return size === target.size;
}

// Adjacent reads share one range. A scattered match is not worth hundreds
// of round trips. In that case offer a normal resumable download instead.
function ranges(previous, next) {
  const offsets = new Map(), spans = [];
  let from = 0;
  for (const [size, hash] of previous.blocks) {
    if (!offsets.has(hash)) offsets.set(hash, { size, from });
    from += size;
  }
  let start = 0, requests = 0;
  for (const [size, hash] of next.blocks) {
    const found = offsets.get(hash);
    const local = found?.size === size ? found.from : undefined;
    const last = spans.at(-1);
    if (last && (local === undefined ? last.local === undefined : last.local + (start - last.start) === local)) {
      last.end += size;
    } else {
      if (local === undefined && ++requests > 40) return [];
      spans.push({ start, end:start + size, local });
    }
    start += size;
  }
  return spans;
}

function installerName(version, platform, arch, format) {
  if (platform === 'win32' && arch === 'x64') return 'KO-OP-' + version + '-win-x64.exe';
  if (platform === 'darwin' && ['arm64', 'x64'].includes(arch)) {
    return 'KO-OP-' + version + '-mac-universal.' + (format === 'zip' ? 'zip' : 'dmg');
  }
}

async function writeIndex(file) {
  const index = await indexFile(file);
  if (!index.size || !validIndex(index, { size:index.size, hash:index.sha256 })) throw Error('Invalid installer');
  await fs.writeFile(file + '.blocks.json', JSON.stringify(index) + '\n');
  console.log(path.basename(file), index.size, index.sha256, index.blocks.length, 'blocks');
}

async function writeBuilt() {
  if (process.argv[2]) return writeIndex(process.argv[2]);
  const version = require('./package.json').version;
  for (const format of process.platform === 'darwin' ? ['dmg', 'zip'] : ['exe']) {
    await writeIndex(path.join('release', installerName(version, process.platform, process.arch, format)));
  }
}

if (require.main === module) writeBuilt().catch(error => { console.error(error); process.exitCode = 1; });

module.exports = { indexFile, validIndex, ranges, installerName, limit };
