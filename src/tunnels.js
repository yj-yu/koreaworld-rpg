// 산악 터널 통과: 입구(어두운 갱 안)로 들어가면 같은 터널의 반대쪽 입구 밖으로 옮긴다.
// 터널 속은 그리지 않는다(지형 구멍 없이 내부를 보여 줄 수 없어서). 데이터: public/data/road-structures.bin type 2 [입구A, A 안쪽, B 안쪽, 입구B]
const { hypot, sin, cos, atan2, abs } = Math;

export function createTunnels({ assetUrl, st, streamer, surfaceAt, traffic, teleport, velVec, toast }) {
  const L = [];
  const mkP = (p, q, w) => { const dx = q[0] - p[0], dz = q[1] - p[1], l = hypot(dx, dz) || 1; return { x: p[0], z: p[1], ux: dx / l, uz: dz / l, hw: w * .5 + .8 }; };
  fetch(assetUrl('data/road-structures.bin')).then(r => r.ok ? r.arrayBuffer() : null).then(b => {
    if (!b) return;
    const dv = new DataView(b), pt = o => [dv.getInt32(o, true) / 10, dv.getInt32(o + 4, true) / 10];
    for (let k = 0, n = dv.getUint32(4, true), o = 8; k < n; k++) {
      const t = dv.getUint8(o), w = dv.getUint8(o + 1) / 10, m = dv.getUint16(o + 2, true);
      o += 4;
      if (t == 2) { const A = mkP(pt(o), pt(o + 10), w), B = mkP(pt(o + 30), pt(o + 20), w); A.o = B; B.o = A; L.push(A, B); }
      o += m * 10;
    }
  }).catch(() => {});
  let cd = 0;
  return {
    portals: L,
    update(dt, P) {
      if ((cd -= dt) > 0 || st.mode === 'fly' || traffic?.riding) return;
      const drv = st.mode === 'drive', C = st.car, Q = drv ? C.pos : P;
      for (const a of L) {
        const dx = Q.x - a.x, dz = Q.z - a.z, s = dx * a.ux + dz * a.uz;
        if (s < .3 || s > 9 || abs(dz * a.ux - dx * a.uz) > a.hw) continue;
        const fx = drv ? -sin(C.yaw) * C.speed : velVec.x, fz = drv ? -cos(C.yaw) * C.speed : velVec.z;
        if (fx * a.ux + fz * a.uz <= .2) continue;
        const b = a.o, x = b.x - b.ux * 6, z = b.z - b.uz * 6;
        cd = 2;
        toast?.('터널 통과');
        if (!drv) return void teleport(x, z);
        if (hypot(x - Q.x, z - Q.z) > 1800) streamer.preempt(x, z);
        C.pos.set(x, surfaceAt(x, z), z); C.yaw = atan2(b.ux, b.uz); P.copy(C.pos);
        traffic?.onTeleport?.(P);
        return;
      }
    },
  };
}
