// Short, mono PCM at a fixed rate, shared within one visit. Generate only
// surfaces the visitor actually touches. No scene-wide sample bank.
export const RATE = 12000;
function noise(seed) {
  let state = seed;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return state / 2147483648;
  };
}

export function* waterBuffer(ctx) {
  const length = RATE * 2, overlap = RATE / 8;
  const buffer = ctx.createBuffer(1, length, RATE);
  const a = buffer.getChannelData(0), random = noise(5177);
  let low = 0;
  for (let i = 0; i < length + overlap; i++) {
    if (i && !(i % 512)) yield;
    low += (random() - low) * .13;
    const value = .76 * low + .18 * random();
    if (i < length) a[i] = value;
    else {
      const k = i - length, t = k / overlap;
      a[k] = value * (1 - t) + a[k] * t;
    }
  }
  return buffer;
}

// A shoe strike has a heel impact and a softer scuff. The grate rings,
// a tread has a shorter metallic tail, loose stones scatter several clicks.
// A falling drop rises in pitch as its air bubble collapses.
export function* impulse(ctx, kind, room) {
  const dry = 2048, delay = [112, 300, 732][room];
  const buffer = ctx.createBuffer(1, dry + delay * 3, RATE);
  const a = buffer.getChannelData(0), random = noise(7783 + room);
  const gravel = kind === 'gravel', drop = kind === 'drop';
  const freq = kind === 'stair' ? 685 : 413;
  let low = 0, grain = 0;
  for (let i = 0; i < dry; i++) {
    if (i && !(i % 128)) yield;
    const t = i / RATE, phase = t * 2 * Math.PI;
    low += (random() - low) * .19;
    let v;
    if (drop) {
      v = Math.sin(phase * (820 + 5400 * t)) * Math.exp(-41 * t);
    } else {
      const impact = Math.exp(-58 * t);
      v = (.45 * Math.sin(phase * 106) + low) * impact;
      if (gravel) {
        grain = random() > .93 ? .6 : grain * .83;
        v += random() * grain * Math.exp(-20 * t);
      } else {
        const ring = Math.sin(phase * freq) + .42 * Math.sin(phase * freq * 2.71);
        v += .29 * ring * Math.exp(-(kind === 'stair' ? 38 : 24) * t);
      }
      v += .21 * random() * Math.exp(-68 * Math.abs(t - .045));
    }
    const sample = .55 * v * Math.min(1, i / 24, (dry - i) / 80);
    a[i] += sample;
    a[i + delay] += sample * .32;
    a[i + delay * 2] += sample * .14;
    a[i + delay * 3] += sample * .055;
  }
  return buffer;
}

// Work in small slices during the approach. A cold sample may miss a beat,
// but never play a late footfall in a different room. Drop obsolete work.
export function sampleBank(c) {
  const idle = typeof globalThis.requestIdleCallback === 'function' && typeof globalThis.cancelIdleCallback === 'function';
  let handle = null;
  function schedule() {
    if (handle !== null || !pending.size) return;
    handle = idle ? globalThis.requestIdleCallback(work, { timeout: 60 }) : setTimeout(work, 0);
  }
  function work() {
    handle = null;
    advance();
    schedule();
  }
  function stop() {
    if (handle !== null) {
      if (idle) globalThis.cancelIdleCallback(handle);
      else clearTimeout(handle);
    }
    handle = null;
    pending.clear();
    ready.clear();
  }
  const ready = new Map(), pending = new Map();
  function request(kind, room) {
    const key = kind + room;
    if (!ready.has(key) && !pending.has(key)) {
      pending.set(key, kind === 'water' ? waterBuffer(c) : impulse(c, kind, room));
    }
    return ready.get(key);
  }
  function prepare(surface, room, wet) {
    const step = surface + room, drip = 'drop' + room;
    for (const key of pending.keys()) {
      if (key !== step && key !== drip && !(wet && key === 'water0')) pending.delete(key);
    }
    request(surface, room);
    if (wet) request('water', 0);
    request('drop', room);
    schedule();
  }
  function advance() {
    if (!pending.size) return;
    const end = performance.now() + .4;
    for (const [key, job] of pending) {
      for (;;) {
        const r = job.next();
        if (r.done) {
          pending.delete(key);
          ready.set(key, r.value);
          break;
        }
        if (performance.now() >= end) return;
      }
      if (performance.now() >= end) return;
    }
  }
  return { prepare, stop, get: (kind, room) => ready.get(kind + room) };
}
