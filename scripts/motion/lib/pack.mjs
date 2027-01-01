// motion.bin: 'KMO1', u32 header length, JSON header, then int16 data.
// Each frame is root x, y, z (leg lengths, /8192, y from the standing height of Body) and x, y, z of every bone's quaternion (/32767, w >= 0).
// Values are stored bone by bone as differences between frames, low bytes first, which gzips well.
export function packMotion(header, clips, leg, bodyY) {
  const nb = header.bones.length, W = 3 + nb * 3, vals = [], list = [];
  for (const c of clips) {
    const n = c.frames.length, m = new Int16Array(n * W);
    c.frames.forEach((p, k) => {
      [p.root.x, p.root.y - bodyY, p.root.z].forEach((v, a) => { m[k * W + a] = Math.round(v / leg * 8192); });
      p.q.forEach((q, b) => { const s = (q.w < 0 ? -1 : 1) * 32767; m.set([q.x, q.y, q.z].map(v => Math.round(v * s)), k * W + 3 + b * 3); });
    });
    for (let w = 0; w < W; w++) { let last = 0; for (let k = 0; k < n; k++) { const v = m[k * W + w], d = (v - last) << 16 >> 16; vals.push((d << 1) ^ (d >> 15)); last = v; } }
    list.push({ name: c.name, n, T: +c.T.toFixed(4), stride: +(c.stride / leg).toFixed(4), ...(c.open ? { once: 1 } : {}), ...(c.yaw ? { yaw: +c.yaw.toFixed(3) } : {}), ...c.meta });
  }
  const head = Buffer.from(JSON.stringify({ ...header, clips: list })), pad = (4 - head.length % 4) % 4, H = Buffer.concat([head, Buffer.alloc(pad, 32)]);
  const lo = Buffer.alloc(vals.length), hi = Buffer.alloc(vals.length); vals.forEach((v, i) => { lo[i] = v & 255; hi[i] = v >> 8 & 255; });
  const size = Buffer.alloc(4); size.writeUInt32LE(H.length);
  return Buffer.concat([Buffer.from('KMO1'), size, H, lo, hi]);
}
