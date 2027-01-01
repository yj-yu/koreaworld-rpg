// Until the loading screen is gone nothing of the running world gets out: no sound and no key press (index.html).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const script = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]).find(s => s.includes('window.__koopPlay = new Promise'));
assert.ok(script, 'the page holds the world back while it loads');

const links = [], keys = new Map();
class AudioNode {
  constructor(context) { this.context = context; }
  connect(to) { links.push([this, to]); return to; }
}
class AudioContext {
  currentTime = 3; destination = new AudioNode(this);
  createGain() { return Object.assign(new AudioNode(this), { gain: { value: 1, setTargetAtTime(v) { this.value = v; } } }); }
}
class OfflineAudioContext { destination = {}; }
const plain = AudioNode.prototype.connect, inside = {}, outside = {};
const ld = { style: {}, inert: false, contains: e => e === inside };
let changed;
const page = {
  document: { getElementById: () => ld }, AudioNode, AudioContext, OfflineAudioContext, Map, Promise,
  MutationObserver: class { constructor(f) { changed = f; } observe() {} disconnect() { changed = null; } },
  addEventListener: (t, f) => keys.set(t, f), removeEventListener: t => keys.delete(t),
};
page.window = page;
vm.runInNewContext(script, page);

const press = target => { let through = true; keys.get('keydown')?.({ target, stopImmediatePropagation() { through = false; } }); return through; };
assert.equal(press(outside), false, 'a shortcut opened a window over the loading screen');
assert.equal(press(inside), true, 'the name of a new citizen can be typed');
ld.inert = true;
assert.equal(press(inside), false, 'nothing is typed after the start');

const ctx = new AudioContext(), horn = new AudioNode(ctx), step = new AudioNode(ctx), bus = new AudioNode(ctx);
assert.equal(horn.connect(ctx.destination), ctx.destination);
step.connect(ctx.destination); step.connect(bus);
const gate = links.find(([a]) => a === horn)[1];
assert.equal(gate.gain.value, 0, 'the horn is heard behind the loading screen');
assert.deepEqual(links.filter(([, to]) => to === ctx.destination).map(([a]) => a), [gate], 'one way out for each context');
assert.ok(links.some(([a, to]) => a === step && to === bus), 'other links stay as they are');
const off = new OfflineAudioContext(), mix = new AudioNode(off);
mix.connect(off.destination);
assert.equal(links.at(-1)[1], off.destination, 'offline mixing is left alone');

let playing = false; page.__koopPlay.then(() => { playing = true; });
changed(); await 0;
assert.equal(playing, false, 'a change of the visible screen starts nothing');
ld.style.display = 'none'; changed(); await 0; await 0;
assert.ok(playing);
assert.equal(gate.gain.value, 1, 'the sound comes in with the picture');
assert.equal(AudioNode.prototype.connect, plain, 'nothing stays in the way while playing');
assert.equal(press(outside), true);

// Cards that come by themselves count their time from there.
assert.equal(html.match(/after\((?:rb|db|sb|pb|bt), [5-9]000\)/g)?.length, 5);
assert.ok(!/setTimeout\((?:rb|db|sb|pb|bt), [5-9]000\)/.test(html), 'a card timer runs during the loading screen');
console.log('[PASS] the loading screen lets no sound, key or card through');
