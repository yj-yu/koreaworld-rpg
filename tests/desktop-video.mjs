import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { webmWriter, packetWriter } from '../apps/desktop/webm.js';
import { captureSettings, captureLoad, capturePlan, capturePace } from '../apps/desktop/capture.js';

const fast = {gpu_compositing:'enabled', webgl:'enabled', video_encode:'enabled'};
const software = {gpu_compositing:'disabled_software', webgl:'unavailable_software', video_encode:'disabled_software'};
assert.deepEqual(captureSettings(fast, 8, false), {width:1920, height:1080, fps:30, bitrate:6000000});
assert.equal(captureSettings(fast, 8, true).height, 720, 'low preset or sustained frame pressure');
assert.equal(captureSettings({...fast, video_encode:'disabled_software'}, 4, false).height, 720);
assert.deepEqual(captureSettings(software, 8, false), {width:960, height:540, fps:24, bitrate:1600000});

const g = { worldFrames:401, st:{}, env:{quality:'ultra'}, renderer:{viewScale:1}, workMs:6,
  desktopView:{samples:[15, 60, 59, 57, 60], sampleAt:9900}, streamer:{} };
const page = {__game:g, performance:{now:()=>10000}};
const ready = captureLoad(page);
assert.equal(ready, 'fast');
const plan = capturePlan(fast, 8, ready);
assert.deepEqual(plan.choices[0], {width:1920, height:1080, fps:60, bitrate:12000000});
assert.deepEqual(plan.choices.map(o=>o.fps), [60,30]);
assert.equal(plan.fallback.fps, 30, 'software cannot be asked for 60');
for (const key of ['video_encode', 'gpu_compositing']) {
  for (const value of [undefined, 'enabled_readback', 'disabled_software', 'unavailable_software']) {
    assert.deepEqual(capturePlan({...fast, [key]:value}, 20, ready).choices, []);
  }
}
assert.equal(capturePlan(software, 12, ready).fallback.fps, 24);
assert.equal(capturePlan(fast, 4, ready).choices[0].fps, 30);
assert.equal(capturePlan(fast, 4, ready).fallback.height, 720);
for (const fields of [{st:{fpsCap:30}}, {workMs:13}, {workMs:undefined}, {worldFrames:0},
  {renderer:{viewScale:.8}}, {streamer:{pendingUploads:1}}, {env:{quality:'low'}},
  {desktopView:{samples:[60,60,60],sampleAt:10000}}, {desktopView:{...g.desktopView, sampleAt:1500}},
  {desktopView:{...g.desktopView,stallUntil:12000}}]) {
  assert.equal(capturePlan(fast, 12, captureLoad({...page, __game:{...g,...fields}})).choices[0].fps, 30);
}
assert.equal(capturePlan(fast, 8, captureLoad({...page, __koopLite:1})).choices[0].height, 720);
const pace = capturePace(60);
g.desktopView.samples.push(35);
assert.equal(pace(captureLoad(page)), 60, 'ignore a single slow second');
g.desktopView.samples.push(46);
assert.equal(pace(captureLoad(page)), 30);
for (let i=0; i<5; i++) assert.equal(pace('fast'),30);
assert.equal(pace('normal'),30);
for (let i=0; i<5; i++) assert.equal(pace('fast'),30);
assert.equal(pace('fast'),60, 'only recover after twelve healthy seconds');
assert.equal(pace('backlog'),30);
assert.equal(pace('backlog'),24);
assert.equal(pace('backlog'),15);
assert.equal(pace('slow'),15);
const restricted = capturePace(24);
for (let i=0; i<90; i++) assert.ok(restricted(i===0 ? 'backlog' : 'fast') <= 24);
console.log('[PASS] Recording uses recent game samples, a separate hardware gate and bounded rate recovery');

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

// Hardware encoders have separate video and Opus callbacks and can emit
// large keyframes. Check the second cue after a frame-rate change.
for (const codec of ['h264', 'vp9', 'vp8']) {
  let movie = Buffer.alloc(0);
  const out = {
    async writeFile(chunk) { movie = Buffer.concat([movie,chunk]); },
    async write(buf, offset, length, where) { buf.copy(movie, where, offset, offset+length); },
  };
  const config = {codec,width:1920,height:1080,channels:2,fps:60};
  if (codec === 'h264') assert.throws(()=>packetWriter(out, config));
  const packets = packetWriter(out, {...config,description:hex('014d002affe10002')});
  const frame = (ms,kind,bytes) => ({ms,kind,bytes});
  await packets.write([frame(0,'key',Buffer.alloc(160000,0x55)),frame(0,'audio',hex('f800')),
    frame(17,'delta',hex('a442')),frame(20,'audio',hex('f810')),frame(33,'delta',hex('a443'))]);
  await packets.write([frame(2000,'key',hex('1234')),frame(2000,'audio',hex('f820')),
    frame(2033,'delta',hex('a444')),frame(2033,'delta',hex('a445')),frame(2040,'audio',hex('f830'))]);
  await packets.finish(5000);
  assert.ok(movie.includes(Buffer.from(codec === 'h264' ? 'matroska' : 'webm')));
  assert.ok(movie.includes(Buffer.from(codec === 'h264' ? 'V_MPEG4/ISO/AVC' : codec === 'vp9' ? 'V_VP9' : 'V_VP8')));
  assert.ok(movie.includes(Buffer.from('OpusHead')));
  assert.equal(movie.readDoubleBE(movie.indexOf(hex('448988'))+3),2060);
  const origin = movie.indexOf(hex('18538067'))+12;
  const index = origin+Number(movie.readBigUInt64BE(origin+18));
  assert.equal(movie.readUInt32BE(index),0x1c53bb6b);
  const lastCue = movie.subarray(index+12+37);
  assert.equal(lastCue.length,37);
  assert.equal(Number(lastCue.readBigUInt64BE(4)),2000);
  const start = origin+Number(lastCue.readBigUInt64BE(19));
  assert.ok(movie.subarray(start,start+12).equals(cluster));
  const key = start+12+Number(lastCue.readBigUInt64BE(29));
  assert.ok(movie.subarray(key,key+8).equals(hex('a386810000801234')));
  assert.ok(movie.includes(hex('a38681002200a445')), 'repeat timestamp advanced by one millisecond');
}
console.log('[PASS] Hardware packets, AVC and WebM tracks, Opus timing, large keyframes, seek offsets and changing cadence');

// Drive the actual sandbox preload without a display or a physical GPU.
// A reported codec is insufficient. Verify that it produces a keyframe,
// releases every input, and can be rejected without ending the tab tracks.
const preload = readFileSync(new URL('../apps/desktop/recorder.js', import.meta.url),'utf8');
const stubChunk = (timestamp, type = 'key') => ({timestamp, type, byteLength:1, copyTo:b=>b.fill(42)});
async function openTrial(driver, rate = 60) {
  let closed = 0, cancelled = 0;
  const tried = [];
  const video = {getSettings:()=>({frameRate:rate})}, audio = {getSettings:()=>({channelCount:2,sampleRate:44100})};
  class Video {
    static async isConfigSupported(config) {
      tried.push(config);
      return {supported:driver !== 'absent'};
    }
    constructor(options) { this.cb = options; }
    configure(config) { this.config = config; }
    encode() {
      if (driver === 'broken' || driver === 'only30' && this.config.framerate === 60) {
        this.cb.error(); return;
      }
      this.cb.output(stubChunk(0),{decoderConfig:{description:new Uint8Array([1,77,0,42])}});
    }
    async flush() {}
    close() { this.state = 'closed'; }
  }
  class Audio extends Video {
    static async isConfigSupported() { return {supported:true}; }
  }
  class Processor {
    readable = {getReader:()=>({
      async read(){return {value:{displayWidth:3840,displayHeight:2160,close:()=>closed++}};},
      async cancel(){cancelled++;},
    })};
  }
  const context = {VideoEncoder:Video, AudioEncoder:Audio, MediaStreamTrackProcessor:Processor,
    performance, setTimeout, clearTimeout, setInterval, clearInterval,
    require:()=>({contextBridge:{exposeInMainWorld(){}}})};
  const api = runInNewContext(preload + '\n;({ hardware, encode })',context);
  const result = await api.hardware(video,audio,plan.choices,()=>assert.fail('unexpected error'));
  assert.equal(closed,1);
  assert.equal(cancelled,result ? 0 : 1);
  assert.ok(tried.length && tried.every(c=>c.hardwareAcceleration === 'prefer-hardware' && c.latencyMode === 'realtime'));
  if (rate === 30) assert.ok(tried.every(c=>c.framerate === 30));
  return {api, result};
}
for (const driver of ['absent','broken']) assert.equal((await openTrial(driver)).result,undefined);
for (const [driver,rate] of [['only30',60],['full',30]]) {
  const {result} = await openTrial(driver,rate);
  assert.equal(result.selected.config.fps,30);
}
const {api,result} = await openTrial('full');
assert.equal(result.selected.config.fps,60);
assert.equal(result.selected.config.width,1920);
assert.equal(result.selected.config.height,1080);
assert.equal(result.selected.config.sampleRate,44100);
const packets = [];
let stopped = 0, released = 0, blocked = 0;
function inputs(stamps) {
  let unblock;
  return {
    async read() {
      if (!stamps.length) return new Promise(resolve=>{ unblock = resolve; });
      return {value:{timestamp:stamps.shift(),numberOfFrames:882,sampleRate:44100,close:()=>released++}};
    },
    async cancel(){unblock?.({done:true});},
  };
}
result.images = inputs([1e9,1e9+17000,1e9+33000]);
result.samples = inputs([90000,110000,150000]);
result.selected.encoder.encodeQueueSize = 2;
let audioAt = 0;
result.sound.encode = () => {
  result.sound.cb.output({...stubChunk(audioAt),duration:20000});
  audioAt += 20000;
};
const control = api.encode(result, batch=>packets.push(...batch), ()=>stopped++,
  ()=>assert.fail('unexpected encoding failure'), ()=>blocked++);
await new Promise(resolve=>setImmediate(resolve));
await control.stop();
await control.stop();
assert.equal(stopped,1);
assert.equal(released,6);
assert.equal(blocked,1);
const soundTimes = packets.filter(p=>p.kind==='audio').map(p=>p.ms);
assert.equal(soundTimes.length,3);
assert.equal(soundTimes[2]-soundTimes[0],60,'source gap must not pull later audio forward');
console.log('[PASS] Hardware negotiation, failed start, frame release, overload, tab clock gaps and stop');
