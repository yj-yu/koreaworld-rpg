// 기체와 발사체 형상 파일(public/craft/*.bin, scripts/bake-aircraft-models.mjs 가 구움)을 받아 GPU 배열로 푼다.
// 파일은 gzip 한 덩이: [머리말 길이 u32][머리말 JSON][바이트를 자리별로 나눠 놓은 값들]. 좌표는 상자 안 16 비트, 법선은 팔면체 두 칸, 색은 색표 번호, 색인은 앞 값과의 차이다.
// Byte planes contain zigzag deltas. Keep signed accumulators even
// for unsigned coordinates and indices: consecutive values can decrease.
function delta2(raw, i, n) {
  const bits = raw[i] | raw[i + n] << 8;
  return bits >>> 1 ^ -(bits & 1);
}
function delta3(raw, i, n) {
  const bits = raw[i] | raw[i + n] << 8 | raw[i + 2 * n] << 16;
  return bits >>> 1 ^ -(bits & 1);
}

/** 푼 파일 내용(Uint8Array)을 { body, glass, parts } 로. 메시마다 { pos, norm, col, idx }.
 * 멀리 버전이 있으면 near(일반 버전의 삼각형 수, 그 뒤가 멀리 버전), swap(멀리로 바꾸는 거리 m), close(디테일로 바꾸는 거리 m)가 붙는다 */
export function decode(raw, distantOnly = false) {
  const headerSize = new DataView(raw.buffer, raw.byteOffset).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + headerSize)));
  let o = 4 + headerSize;
  const out = { body: null, glass: null, parts: [] };
  for (const m of head) {
    const { v, t, lo, size, pal } = m;
    // The index stream follows three 3-byte coordinates and three 2-byte
    // normal/palette channels. Read it first so parked jets can skip all
    // vertices that only belong to the near mesh, including shared parts.
    const start = o;
    o += v * (3 * 3 + 3 * 2);
    const Index = v < 65536 ? Uint16Array : Uint32Array;
    const end = o + t * 9;
    const skip = distantOnly && m.near ? m.near * 3 : 0;
    const n = t * 3;
    let idx = new Index(n - skip), remap, count = v;
    if (skip) {
      count = 0;
      if (skip < n) remap = new Index(v);
    }
    // Accumulate the near deltas without storing them. The first far
    // index is relative to the last near index, even for shared vertices.
    if (skip < n) {
      let source = 0;
      for (let i = 0; i < n; i++) {
        source += delta3(raw, o + i, n);
        if (i < skip) continue;
        if (remap) {
          if (!remap[source]) remap[source] = ++count;
          idx[i - skip] = remap[source] - 1;
        } else idx[i] = source;
      }
    }
    if (count < 65536 && Index === Uint32Array) idx = new Uint16Array(idx);
    const pos = new Float32Array(count * 3), norm = new Float32Array(count * 3), col = new Float32Array(count * 3);
    // Decode the six channels together. Every stream must advance across
    // skipped vertices, but only referenced ones need float conversion.
    let px = 0, py = 0, pz = 0, u = 0, w = 0, color = 0;
    const vertices = count ? v : 0;
    for (let i = 0; i < vertices; i++) {
      const j = start + i;
      px += delta3(raw, j, v);
      py += delta3(raw, j + 3 * v, v);
      pz += delta3(raw, j + 6 * v, v);
      u += delta2(raw, j + 9 * v, v);
      w += delta2(raw, j + 11 * v, v);
      color += delta2(raw, j + 13 * v, v);
      if (remap && !remap[i]) continue;
      const at = (remap ? remap[i] - 1 : i) * 3;
      pos[at] = lo[0] + size[0] * px / 65535;
      pos[at + 1] = lo[1] + size[1] * py / 65535;
      pos[at + 2] = lo[2] + size[2] * pz / 65535;
      let x = u / 1023, y = w / 1023; const z = 1 - Math.abs(x) - Math.abs(y);
      if (z < 0) { const s = x; x = (1 - Math.abs(y)) * (x < 0 ? -1 : 1); y = (1 - Math.abs(s)) * (y < 0 ? -1 : 1); }
      const l = Math.sqrt(x * x + y * y + z * z), rgb = pal[color];
      norm[at] = x / l; norm[at + 1] = y / l; norm[at + 2] = z / l;
      col[at] = rgb[0]; col[at + 1] = rgb[1]; col[at + 2] = rgb[2];
    }
    o = end;
    const mesh = { pos, norm, col, idx, ...(!distantOnly && m.near && { near: m.near, swap: m.swap, close: m.close }) };
    if (m.at) out.parts.push({ name: m.name, at: m.at, mesh }); else out[m.name] = mesh;
  }
  return out;
}
async function unpack(name, options, distantOnly) {
  const r = await fetch(new URL(`../craft/${name}.bin`, import.meta.url), options);
  if (!r.ok) {
    r.body?.cancel().catch(() => {});
    throw Error(name + ' ' + r.status);
  }
  return decode(new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), distantOnly);
}
/**
 * 이름(plane, heli, heli-police, heli-medic, heli-119, airliner, para, stage1, stage2)으로 받기. 일반과 멀리 버전이 들어 있다.
 * 디테일한 버전(이름-fine.bin)은 메시마다 붙은 fine() 을 처음 부를 때 한 번만 받는다. 저화질 기기는 부르지 않으므로 받지 않는다
 */
export async function loadCraft(name, options, { distantOnly = false } = {}) {
  // A caller's initial request deadline must not cancel later detail loads.
  const d = await unpack(name, options, distantOnly);
  if (distantOnly) return d;
  let more;
  const fine = pick => () => (more ||= unpack(name + '-fine')).then(pick);
  if (d.body) d.body.fine = fine(f => f.body); if (d.glass) d.glass.fine = fine(f => f.glass);
  for (const p of d.parts) p.mesh.fine = fine(f => f.parts.find(q => q.name === p.name).mesh);
  return d;
}
/** 일반과 멀리 버전 뒤에 디테일한 버전의 꼭짓점과 색인을 잇는다 */
function join(d, f) {
  const n = d.pos.length / 3, both = k => { const a = new Float32Array(d[k].length + f[k].length); a.set(d[k]); a.set(f[k], d[k].length); return a; };
  const idx = new (n + f.pos.length / 3 < 65536 ? Uint16Array : Uint32Array)(d.idx.length + f.idx.length); idx.set(d.idx); for (let i = 0; i < f.idx.length; i++) idx[d.idx.length + i] = f.idx[i] + n;
  return { pos: both('pos'), norm: both('norm'), col: both('col'), idx };
}
/**
 * 그릴 때마다 화질과 카메라 거리로 디테일, 일반, 멀리 버전의 삼각형 구간을 고른다. 한 지오메트리의 구간만 바꾸므로 그리기 호출과 장면 구조는 그대로다.
 * 디테일은 중화질 이상(그림자를 켜는 화질)에서 close(m) 안, 멀리는 모든 화질에서 swap(m) 밖이다. 거리는 시야각 60도 기준이라 망원으로 당겨 보면 그만큼 멀리까지 자세한 쪽을 쓴다.
 * 그림자도 보는 카메라의 거리를 따른다. build 는 { pos, norm, col, idx } 를 지오메트리로 만드는 함수
 */
export function byDistance(mesh, d, build) {
  const { near, swap, close, idx } = d;
  if (!near) return mesh;
  // Clones share the BufferGeometry, so drawRange may describe a different
  // aircraft by the time its passenger switches back to the cabin.
  const cabin = mesh.name === 'body' ? { start: 0, count: near * 3, drawn: null } : null;
  if (cabin) mesh.cabinRange = cabin;
  const pick = (renderer, object, camera) => {
    const g = object.geometry, e = object.matrixWorld.elements, c = camera.matrixWorld.elements, zoom = camera.projectionMatrix.elements[5] / 1.732;
    const far = camera.isPerspectiveCamera ? Math.hypot(e[12] - c[12], e[13] - c[13], e[14] - c[14]) / (zoom * Math.hypot(e[0], e[1], e[2])) : 0, detail = !!build && far < close && renderer?.shadowMap.enabled;
    if (detail && g !== d.full) {
      // 받은 지오메트리는 같은 모형끼리 같이 쓰고, 다음 프레임부터 그린다
      if (d.full) object.geometry = d.full;
      else d.wait ||= d.fine().then(f => { d.full = build(join(d, f)); }).catch(err => console.warn('craft detail', err));
    }
    if (detail && g === d.full) g.setDrawRange(idx.length, Infinity);
    else if (far > swap) g.setDrawRange(near * 3, idx.length - near * 3);
    else g.setDrawRange(0, near * 3);
  };
  mesh.onBeforeRender = (renderer, scene, camera) => {
    // A swap schedules the joined mesh for the next frame. The old range
    // still indexes its identical prefix. Ignore shadow-only selections.
    const g = mesh.geometry;
    pick(renderer, mesh, camera);
    if (cabin) {
      cabin.start = g.drawRange.start;
      cabin.count = g.drawRange.count;
      cabin.drawn = g;
    }
  };
  mesh.onBeforeShadow = (renderer, object, camera) => pick(renderer, mesh, camera);
  mesh.geometry.setDrawRange(0, near * 3);
  return mesh;
}
