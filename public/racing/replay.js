// Local, visual-only time trials. The course signature excludes names and translations.
const stride = 24, limit = 6002;
const angle = v => Math.atan2(Math.sin(v), Math.cos(v));
function checksum(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
const signature = c => checksum(JSON.stringify([c.id, c.vehicle, c.grid, c.checkpoints]));

export function recorder() {
  const frames = [], splits = [];
  let next = 0, valid = true;
  function sample(elapsed, car, checkpoint = false) {
    if (!valid) return;
    const t = Math.round(elapsed * 1000);
    if (checkpoint) splits.push(t);
    if (t < next && !checkpoint) return;
    const { x, y, z } = car.pos;
    const { yaw, pitch, roll, speed } = car;
    if (![x,y,z,yaw,pitch,roll,speed,t].every(Number.isFinite) ||
        Math.max(Math.abs(x),Math.abs(y),Math.abs(z)) > 2e6 || Math.abs(speed) > 320 ||
        frames.length >= limit || t > 600000 || t <= (frames.at(-1)?.t ?? -1)) {
      valid = false;
      return;
    }
    frames.push({ t,x,y,z,yaw,pitch,roll,speed });
    next = t + 100;
  }
  return { sample, finish: () => valid && frames.length > 1 && splits.at(-1) === frames.at(-1).t
    ? { frames, splits, duration: frames.at(-1).t } : null };
}

// Milliseconds, centimetres, angles in 1/10000 radian and signed cm/s.
// Absolute positions also cover regional circuits hundreds of kilometres from Seoul.
function encode(circuit, run) {
  const data = new DataView(new ArrayBuffer(stride * run.frames.length));
  run.frames.forEach((f, i) => {
    const p = i * stride;
    data.setUint32(p, f.t);
    data.setInt32(p+4, Math.round(f.x*100));
    data.setInt32(p+8, Math.round(f.y*100));
    data.setInt32(p+12, Math.round(f.z*100));
    data.setInt16(p+16, Math.round(angle(f.yaw)*10000));
    data.setInt16(p+18, Math.round(angle(f.pitch)*10000));
    data.setInt16(p+20, Math.round(angle(f.roll)*10000));
    data.setInt16(p+22, Math.round(f.speed*100));
  });
  const bytes = new Uint8Array(data.buffer);
  let raw = '';
  for (let i = 0; i < bytes.length; i += 8192) raw += String.fromCharCode(...bytes.subarray(i,i+8192));
  const body = JSON.stringify([signature(circuit), run.splits, btoa(raw)]);
  return checksum(body) + ':' + body;
}

function decode(text, c, pb) {
  if (!text || text.length > 200000 || !Number.isFinite(pb)) return null;
  const sep = text.indexOf(':'), body = text.slice(sep+1);
  if (sep < 1 || text.slice(0,sep) !== String(checksum(body))) return null;
  const [id,splits,raw] = JSON.parse(body), duration = Math.round(pb*1000);
  if (id !== signature(c) || !Array.isArray(splits) || splits.length !== c.checkpoints.length-1 ||
      splits.at(-1) !== duration || duration > 600000 ||
      !splits.every((t,i) => Number.isInteger(t) && t > (splits[i-1] ?? 0))) return null;
  const d = new DataView(Uint8Array.from(atob(raw), ch => ch.charCodeAt(0)).buffer);
  const n = d.byteLength / stride;
  if (n < 2 || !Number.isInteger(n) || n > limit) return null;
  const frames = [];
  for (let i=0; i<n; i++) {
    const p = i*stride, t = d.getUint32(p);
    if (i ? t <= frames[i-1].t : t !== 0) return null;
    frames.push({ t, x:d.getInt32(p+4)/100, y:d.getInt32(p+8)/100, z:d.getInt32(p+12)/100,
      yaw:d.getInt16(p+16)/10000, pitch:d.getInt16(p+18)/10000, roll:d.getInt16(p+20)/10000, speed:d.getInt16(p+22)/100 });
  }
  return frames.at(-1).t === duration ? { frames, splits, duration } : null;
}

// The time table stays authoritative, even if storage is blocked or over quota.
const key = c => 'koop.race.ghost.v1:' + c.id;
export function saveReplay(c, run, storage) {
  if (!run) return false;
  try {
    storage ??= globalThis.localStorage;
    const raw = encode(c,run);
    storage.setItem(key(c),raw);
    try { storage.setItem(key(c)+':copy',raw); } catch { /* optional recovery copy */ }
    return true;
  } catch { return false; }
}

export function loadReplay(c, pb, storage) {
  for (const suffix of ['', ':copy']) {
    try {
      storage ??= globalThis.localStorage;
      const raw = storage.getItem(key(c)+suffix);
      const run = decode(raw,c,pb);
      if (!run) continue;
      if (suffix) {
        try { storage.setItem(key(c),raw); } catch { /* read-only storage */ }
      }
      return run;
    } catch { /* invalid data or unavailable storage */ }
  }
  return null;
}

// Works for both the race clock and arbitrary seeks on the finish screen.
export function poseAt(run, ms, out = {}) {
  const a = run.frames;
  let lo = 0, hi = a.length - 1;
  while (lo+1 < hi) {
    const mid = (lo+hi) >>> 1;
    if (a[mid].t <= ms) lo = mid; else hi = mid;
  }
  const f = a[lo], g = a[hi], k = Math.max(0,Math.min(1,(ms-f.t)/(g.t-f.t)));
  out.x = f.x+(g.x-f.x)*k;
  out.y = f.y+(g.y-f.y)*k;
  out.z = f.z+(g.z-f.z)*k;
  out.yaw = f.yaw+angle(g.yaw-f.yaw)*k;
  out.pitch = f.pitch+angle(g.pitch-f.pitch)*k;
  out.roll = f.roll+angle(g.roll-f.roll)*k;
  out.speed = f.speed+(g.speed-f.speed)*k;
  return out;
}
