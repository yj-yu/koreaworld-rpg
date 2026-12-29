// 기체와 발사체 형상 파일(public/craft/*.bin, scripts/bake-aircraft-models.mjs 가 구움)을 받아 GPU 배열로 푼다.
// 파일은 gzip 한 덩이: [머리말 길이 u32][머리말 JSON][바이트를 자리별로 나눠 놓은 값들]. 좌표는 상자 안 16 비트, 법선은 팔면체 두 칸, 색은 색표 번호, 색인은 앞 값과의 차이다.
/** 푼 파일 내용(Uint8Array)을 { body, glass, parts } 로. 메시마다 { pos, norm, col, idx }.
 * 멀리 버전이 있으면 near(일반 버전의 삼각형 수, 그 뒤가 멀리 버전), swap(멀리로 바꾸는 거리 m), close(디테일로 바꾸는 거리 m)가 붙는다 */
export function decode(raw, distantOnly = false) {
  const n = new DataView(raw.buffer, raw.byteOffset).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + n)));
  let o = 4 + n;
  // 앞 값과의 차이(지그재그)를 바이트 자리별로 적어 둔 정수열
  const ints = (count, bytes) => { const a = new Int32Array(count); let p = 0; for (let i = 0; i < count; i++) { let v = 0; for (let b = 0; b < bytes; b++) v |= raw[o + b * count + i] << 8 * b; a[i] = p += v >>> 1 ^ -(v & 1); } o += count * bytes; return a; };
  const out = { body: null, glass: null, parts: [] };
  for (const m of head) {
    const { v, t, lo, size, pal } = m;
    // The index stream follows three 3-byte coordinates and three 2-byte
    // normal/palette channels. Read it first so parked jets can skip all
    // vertices that only belong to the near mesh, including shared parts.
    const start = o;
    o += v * (3 * 3 + 3 * 2);
    const indices = ints(t * 3, 3), end = o;
    o = start;
    let selected, idx, count = v;
    if (distantOnly && m.near) {
      const far = indices.subarray(m.near * 3), remap = new Uint32Array(v);
      selected = new Uint32Array(v);
      count = 0;
      for (let i = 0; i < far.length; i++) {
        const source = far[i];
        if (!remap[source]) {
          selected[count] = source;
          remap[source] = ++count;
        }
        far[i] = remap[source] - 1;
      }
      idx = count < 65536 ? Uint16Array.from(far) : Uint32Array.from(far);
    } else idx = v < 65536 ? Uint16Array.from(indices) : Uint32Array.from(indices);
    const pos = new Float32Array(count * 3), norm = new Float32Array(count * 3), col = new Float32Array(count * 3);
    for (let k = 0; k < 3; k++) {
      const q = ints(v, 3);
      for (let i = 0; i < count; i++) pos[i * 3 + k] = lo[k] + size[k] * q[selected ? selected[i] : i] / 65535;
    }
    const a = ints(v, 2), b = ints(v, 2), c = ints(v, 2);
    for (let i = 0; i < count; i++) {
      const source = selected ? selected[i] : i;
      let x = a[source] / 1023, y = b[source] / 1023; const z = 1 - Math.abs(x) - Math.abs(y);
      if (z < 0) { const s = x; x = (1 - Math.abs(y)) * (x < 0 ? -1 : 1); y = (1 - Math.abs(s)) * (y < 0 ? -1 : 1); }
      const l = Math.hypot(x, y, z); norm[i * 3] = x / l; norm[i * 3 + 1] = y / l; norm[i * 3 + 2] = z / l; col.set(pal[c[source]], i * 3);
    }
    o = end;
    const mesh = { pos, norm, col, idx, ...(!distantOnly && m.near && { near: m.near, swap: m.swap, close: m.close }) };
    if (m.at) out.parts.push({ name: m.name, at: m.at, mesh }); else out[m.name] = mesh;
  }
  return out;
}
async function unpack(name, options, distantOnly) {
  const r = await fetch(new URL(`../craft/${name}.bin`, import.meta.url), options);
  if (!r.ok) throw Error(name + ' ' + r.status);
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
  mesh.onBeforeRender = (renderer, scene, camera) => pick(renderer, mesh, camera);
  mesh.onBeforeShadow = (renderer, object, camera) => pick(renderer, mesh, camera);
  mesh.geometry.setDrawRange(0, near * 3);
  return mesh;
}
