import assert from 'node:assert/strict';
import { webmWriter } from '../apps/desktop/webm.js';
import { captureSettings } from '../apps/desktop/capture.js';

const fast = {gpu_compositing:'enabled', webgl:'enabled', video_encode:'enabled'};
const software = {gpu_compositing:'disabled_software', webgl:'unavailable_software', video_encode:'disabled_software'};
assert.deepEqual(captureSettings(fast, 8, false), {width:1920, height:1080, fps:30, bitrate:6000000});
assert.equal(captureSettings(fast, 8, true).height, 720, 'low preset or sustained frame pressure');
assert.equal(captureSettings({...fast, video_encode:'disabled_software'}, 4, false).height, 720);
assert.deepEqual(captureSettings(software, 8, false), {width:960, height:540, fps:24, bitrate:1600000});

const hex = s => Buffer.from(s.replaceAll(' ', ''), 'hex');
// The live WebM layout used by Chromium. No actual picture or sound is
// needed to check offsets, interleaving and an element split across writes.
const header = hex('1a45dfa3 80 18538067 01ffffffffffffff 1549a966 87 2ad7b1830f4240 1654ae6b 80');
const cluster = hex('1f43b675 01ffffffffffffff');
const video = hex('a385 81 0000 80 42');
const sound = hex('a385 82 0005 80 69');
const next = hex('a385 81 0012 00 40');
const frames = Buffer.concat([cluster, hex('e78100'), video, sound, next, cluster, hex('e78207d0'), sound, video, next]);
const data = Buffer.concat([header, frames]);
const base = data.indexOf(hex('18538067')) + 12;
async function record(movie, step, first = header.length + 12, fps) {
  let bytes = Buffer.alloc(0);
  const writer = webmWriter({
    async writeFile(b) { bytes = Buffer.concat([bytes, b]); },
    async write(b, start, size, pos) {
      assert.ok(pos >= 0 && pos + size <= bytes.length);
      b.copy(bytes, pos, start, start + size);
    },
  }, fps);
  await writer.write(movie.subarray(0, first));
  for (let i = first; i < movie.length; i += step) await writer.write(movie.subarray(i, i + step));
  const live = Buffer.from(bytes);
  await writer.finish(8000);
  return { live, bytes };
}
const { live, bytes } = await record(data, 1);
assert.equal(live[base], 0xec, 'until close, the seek table is padding');
assert.equal(live.indexOf(hex('448988')), -1);
assert.ok(live.subarray(live.indexOf(cluster)).equals(frames));
assert.ok(bytes.subarray(0, base).equals(header.subarray(0, base)));
assert.ok(Math.abs(bytes.readDoubleBE(bytes.indexOf(hex('448988')) + 3) - (2018 + 1000/30)) < 1e-6);
const cues = base + Number(bytes.readBigUInt64BE(base + 18));
assert.equal(bytes.readUInt32BE(cues), 0x1c53bb6b);
assert.ok(bytes.subarray(bytes.indexOf(cluster), cues).equals(frames));
const entries = bytes.subarray(cues + 12);
assert.equal(entries.length, 2 * 37, 'index video keyframes only');
for (const i of [0, 1]) {
  const entry = entries.subarray(i * 37);
  const time = Number(entry.readBigUInt64BE(4));
  assert.equal(time, i * 2000);
  const pos = base + Number(entry.readBigUInt64BE(19));
  assert.ok(bytes.subarray(pos, pos + 12).equals(cluster));
  const block = pos + 12 + Number(entry.readBigUInt64BE(29));
  assert.ok(bytes.subarray(block, block + video.length).equals(video));
}
for (const step of [3, 7, 12, 23, data.length]) assert.ok((await record(data, step)).bytes.equals(bytes));
for (const first of [1, header.length, header.length + 11]) assert.ok((await record(data, 1, first)).bytes.equals(bytes));
// The last audio packet can span three 20 ms frames. Read its TOC even
// when the two control bytes arrive separately.
const finalAudio = Buffer.concat([data, hex('a386 82 00c8 80 fb03')]);
for (const step of [1, 17, finalAudio.length]) {
  const {bytes:b} = await record(finalAudio, step);
  assert.equal(b.readDoubleBE(b.indexOf(hex('448988')) + 3), 2260);
}
const slow = (await record(data, 1, 1, 24)).bytes;
assert.equal(slow.readDoubleBE(slow.indexOf(hex('448988')) + 3), 2018 + 1000 / 24);
const other = Buffer.from('unrecognized movie layout'.repeat(7));
assert.ok((await record(other, 6)).bytes.equals(other));
console.log('[PASS] Game capture preserves frames, indexes only video keyframes and handles split writes');
