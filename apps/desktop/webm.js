// Chromium emits a live WebM with unknown duration and no seek table.
// Reserve two Void elements in its first chunk. Only replace them after
// the last write. An interrupted recording remains an ordinary live WebM.
// Unsupported layouts pass through unchanged. Never reload the movie.
const hex = s => Buffer.from(s, 'hex');
const segment = hex('1853806701ffffffffffffff'), info = hex('1549a966');
const tracks = hex('1654ae6b'), scale = hex('2ad7b1830f4240'); // ms
const cluster = hex('1f43b67501ffffffffffffff');
const padding = n => Buffer.concat([Buffer.from([0xec, 0x80 + n - 2]), Buffer.alloc(n - 2)]);
function uint(n) {
  const bytes = Buffer.alloc(8);
  bytes.writeBigUInt64BE(BigInt(n));
  return bytes;
}
function size(n) { const bytes = uint(n); bytes[0] = 1; return bytes; }

// Opus packet durations vary between encoders. A single Chromium
// audio block can also contain three 20 ms frames (RFC 6716, 3.1).
function opusMs(toc, count) {
  const config = toc >> 3;
  const ms = config >= 16 ? 2.5 * (1 << (config & 3)) :
    config >= 12 ? 10 * (1 << (config & 1)) : [10,20,40,60][config & 3];
  const frames = [1,2,2,count & 63][toc & 3];
  return Math.min(120, ms * frames) || 20;
}

function webmWriter(out, fps = 30) {
  let written = 0, base, durationAt, carry, clusterAt, start, clock = 0, last = 0;
  let skip = 0, indexing = false, prefix;
  const cues = [];
  function reserve(bytes) {
    const offset = bytes.indexOf(segment);
    if (offset < 0 || offset > 128) return bytes;
    const pos = offset + segment.length, end = pos + 5 + (bytes[pos + 4] & 127);
    if (!bytes.subarray(pos, pos + 4).equals(info) || !(bytes[pos + 4] & 128) || end - pos > 120 ||
        !bytes.subarray(pos + 5, pos + 5 + scale.length).equals(scale) || !bytes.subarray(end, end + 4).equals(tracks) ||
        bytes.subarray(pos, end).includes(hex('4489'))) return bytes;
    const first = bytes.indexOf(cluster, end);
    if (first < 0) return bytes;
    const header = Buffer.from(bytes.subarray(pos, end));
    header[4] += 11;
    base = pos;
    durationAt = end + 26;
    skip = first + 37;
    indexing = true;
    return Buffer.concat([bytes.subarray(0, pos), padding(26), header, padding(11), bytes.subarray(end)]);
  }
  // Only inspect element headers. Skip compressed packets by length, even
  // across chunks. Cues use the first video track's keyframes, not audio.
  function scan(chunk) {
    const bytes = carry ? Buffer.concat([carry, chunk]) : chunk;
    const offset = written - (carry?.length || 0);
    carry = null;
    let i = skip;
    while (i < bytes.length) {
      if (bytes[i] === 0x1f) {
        if (i + 12 > bytes.length) break;
        if (!bytes.subarray(i, i + 12).equals(cluster)) { indexing = false; return; }
        clusterAt = offset + i - base;
        i += 12;
        start = offset + i;
        continue;
      }
      if (i + 2 > bytes.length) break;
      const count = Math.clz32(bytes[i+1]) - 23;
      if (count > 5 || (bytes[i] !== 0xe7 && bytes[i] !== 0xa3)) { indexing = false; return; }
      const body = i + 1 + count;
      if (body > bytes.length) break;
      const length = bytes.readUIntBE(i + 1, count) - 2 ** (7 * count);
      if (bytes[i] === 0xe7) {
        if (length < 1 || length > 6) { indexing = false; return; }
        if (body + length > bytes.length) break;
        clock = bytes.readUIntBE(body, length);
      } else {
        if (length < 4) { indexing = false; return; }
        if (body + 4 > bytes.length) break;
        const t = clock + bytes.readInt16BE(body + 1);
        if (bytes[body] === 0x82 && length > 4) {
          if (body + Math.min(length, 6) > bytes.length) break;
          last = Math.max(last, t + opusMs(bytes[body + 4], length > 5 ? bytes[body + 5] : 0));
        } else last = Math.max(last, t + 1000 / fps);
        if (bytes[body] === 0x81 && (bytes[body + 3] & 128) && t >= 0 && cues.length < 100000) {
          cues.push(Buffer.concat([hex('bba3b388'), uint(t), hex('b797f78101f188'), uint(clusterAt),
            hex('f088'), uint(offset + i - start)]));
        }
      }
      i = body + length;
    }
    if (i < bytes.length) carry = Buffer.from(bytes.subarray(i));
    skip = Math.max(0, i - bytes.length);
  }
  async function write(data, final = false) {
    let bytes = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
    if (prefix) { bytes = Buffer.concat([prefix, bytes]); prefix = null; }
    // MediaRecorder can emit its magic number and tracks as several
    // short blobs while a slow first video frame is being encoded.
    if (!written && !final && bytes.length < 4096 && !bytes.includes(cluster)) {
      prefix = Buffer.from(bytes);
      return;
    }
    const chunk = written ? bytes : reserve(bytes);
    if (indexing) scan(chunk);
    await out.writeFile(chunk);
    written += chunk.length;
  }
  async function finish(ms) {
    if (prefix) await write(Buffer.alloc(0), true);
    if (!base) return;
    const duration = hex('4489880000000000000000');
    const length = indexing && last > 0 ? last : ms;
    if (Number.isFinite(length) && length > 0) {
      duration.writeDoubleBE(length, 3);
      await out.write(duration, 0, duration.length, durationAt);
    }
    if (cues.length) {
      const entries = Buffer.concat(cues);
      const block = Buffer.concat([hex('1c53bb6b'), size(entries.length), entries]);
      const pointer = Buffer.concat([hex('114d9b74954dbb9253ab841c53bb6b53ac88'), uint(written - base)]);
      await out.writeFile(block);
      written += block.length;
      await out.write(pointer, 0, pointer.length, base);
    }
    // Chromium leaves each live cluster size unknown. The enclosing
    // segment must also keep its original unknown-length encoding.
  }
  return { write, finish };
}

// WebCodecs gives us compressed packets. Emit the same live layout the
// existing seek writer understands. AVC needs Matroska and an avcC record.
function element(id, ...parts) {
  const len = parts.reduce((n, b) => n + b.length, 0);
  let width = 1;
  while (len >= 2 ** (width * 7) - 1) width++;
  const field = Buffer.alloc(width);
  field.writeUIntBE(len + 2 ** (width * 7), 0, width);
  return Buffer.concat([hex(id), field, ...parts]);
}
function number(n, width) {
  const bytes = Buffer.alloc(width);
  bytes.writeUIntBE(n, 0, width);
  return bytes;
}
function trackHeader({codec, width, height, fps, channels, sampleRate = 48000, description}) {
  const avc = codec === 'h264';
  if ((!avc && codec !== 'vp9' && codec !== 'vp8') ||
      avc && (!(description instanceof Uint8Array) || description[0] !== 1 || description.length > 65536) ||
      ![1, 2].includes(channels) || ![30, 60].includes(fps) ||
      !Number.isInteger(width) || width < 2 || width > 1920 ||
      !Number.isInteger(height) || height < 2 || height > 1080) throw Error('Invalid encoder settings');
  const ebml = element('1a45dfa3', hex('4286810142f7810142f2810442f38108'),
    element('4282', Buffer.from(avc ? 'matroska' : 'webm')), hex('4287810442858102'));
  const app = Buffer.from('KO-OP');
  const movie = element('1549a966', scale, element('4d80', app), element('5741', app));
  const video = element('ae', hex('d7810173c581018381019c8100'),
    element('86', Buffer.from(avc ? 'V_MPEG4/ISO/AVC' : codec === 'vp9' ? 'V_VP9' : 'V_VP8')),
    avc ? element('63a2', description) : Buffer.alloc(0),
    element('23e383', number(Math.round(1e9 / fps), 4)),
    element('e0', element('b0', number(width, 2)), element('ba', number(height, 2))));
  // Chromium Opus uses a 312 sample delay and 80 ms of decoder pre-roll.
  const opus = Buffer.alloc(19);
  opus.write('OpusHead'); opus[8] = 1; opus[9] = channels;
  opus.writeUInt16LE(312, 10); opus.writeUInt32LE(sampleRate, 12);
  const hz = Buffer.alloc(4); hz.writeFloatBE(48000);
  const audio = element('ae', hex('d7810273c581028381029c8100'),
    element('86', Buffer.from('A_OPUS')), element('63a2', opus),
    element('56aa', number(6500000, 4)), element('56bb', number(80000000, 4)),
    element('e1', element('b5', hz), element('9f', number(channels, 1))));
  return Buffer.concat([ebml, segment, movie, element('1654ae6b', video, audio)]);
}

function packetWriter(out, config) {
  const stream = webmWriter(out, config.fps);
  let header = trackHeader(config), base = -1;
  const last = [-1, -1];
  return {
    async write(packets) {
      const parts = [];
      if (header) { parts.push(header); header = null; }
      for (const {ms, kind, bytes} of packets) {
        const audio = kind === 'audio', key = kind === 'key', i = audio ? 1 : 0;
        if (!(bytes instanceof Uint8Array) || !bytes.length || !Number.isSafeInteger(ms) ||
            ms < 0 || ms > 0xffffffff || !(key || audio || kind === 'delta')) throw Error('Invalid encoded packet');
        // Do not propagate repeated capture timestamps after a driver stall.
        const time = last[i] = Math.max(last[i] + 1, ms);
        if (base < 0 || key || time - base >= 2000) {
          base = time;
          parts.push(cluster, element('e7', number(time, 4)));
        }
        const block = Buffer.alloc(4);
        block[0] = audio ? 0x82 : 0x81;
        block.writeInt16BE(time - base, 1);
        block[3] = audio || key ? 128 : 0;
        parts.push(element('a3', block, bytes));
      }
      return stream.write(Buffer.concat(parts));
    },
    finish:stream.finish,
  };
}
module.exports = { webmWriter, packetWriter };
