// 기체와 발사체 형상 파일(public/craft/*.bin, scripts/bake-aircraft-models.mjs 가 구움)을 받아 GPU 배열로 푼다.
// 파일은 gzip 한 덩이: [머리말 길이 u32][머리말 JSON][바이트를 자리별로 나눠 놓은 값들]. 좌표는 상자 안 16 비트, 법선은 팔면체 두 칸, 색은 색표 번호, 색인은 앞 값과의 차이다.
/** 푼 파일 내용(Uint8Array)을 { body, glass, parts } 로. 메시마다 { pos, norm, col, idx }.
 * 먼 모습이 있으면 near(가까운 모습의 삼각형 수, 그 뒤가 먼 모습)와 swap(바꾸는 거리 m)이 붙는다 */
export function decode(raw) {
  const n = new DataView(raw.buffer, raw.byteOffset).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + n)));
  let o = 4 + n;
  // 앞 값과의 차이(지그재그)를 바이트 자리별로 적어 둔 정수열
  const ints = (count, bytes) => { const a = new Int32Array(count); let p = 0; for (let i = 0; i < count; i++) { let v = 0; for (let b = 0; b < bytes; b++) v |= raw[o + b * count + i] << 8 * b; a[i] = p += v >>> 1 ^ -(v & 1); } o += count * bytes; return a; };
  const out = { body: null, glass: null, parts: [] };
  for (const m of head) {
    const { v, t, lo, size, pal } = m, pos = new Float32Array(v * 3), norm = new Float32Array(v * 3), col = new Float32Array(v * 3);
    for (let k = 0; k < 3; k++) { const q = ints(v, 3); for (let i = 0; i < v; i++) pos[i * 3 + k] = lo[k] + size[k] * q[i] / 65535; }
    const a = ints(v, 2), b = ints(v, 2), c = ints(v, 2);
    for (let i = 0; i < v; i++) {
      let x = a[i] / 1023, y = b[i] / 1023; const z = 1 - Math.abs(x) - Math.abs(y);
      if (z < 0) { const s = x; x = (1 - Math.abs(y)) * (x < 0 ? -1 : 1); y = (1 - Math.abs(s)) * (y < 0 ? -1 : 1); }
      const l = Math.hypot(x, y, z); norm[i * 3] = x / l; norm[i * 3 + 1] = y / l; norm[i * 3 + 2] = z / l; col.set(pal[c[i]], i * 3);
    }
    const q = ints(t * 3, 3), mesh = { pos, norm, col, idx: v < 65536 ? Uint16Array.from(q) : Uint32Array.from(q), ...(m.near && { near: m.near, swap: m.swap }) };
    if (m.at) out.parts.push({ name: m.name, at: m.at, mesh }); else out[m.name] = mesh;
  }
  return out;
}
/** 이름(plane, heli, heli-police, airliner, para, stage1, stage2)으로 받기 */
export async function loadCraft(name) {
  const r = await fetch(new URL(`../craft/${name}.bin`, import.meta.url));
  if (!r.ok) throw Error(name + ' ' + r.status);
  return decode(new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()));
}
/**
 * 그릴 때마다 카메라 거리로 가까운 모습과 먼 모습의 삼각형 구간을 고른다. 꼭짓점은 같이 쓰므로 그리기 호출과 장면 구조는 그대로다.
 * swap 은 시야각 60도 기준이라 망원으로 당겨 보면 그만큼 멀리까지 가까운 모습을 쓴다. 그림자도 보는 카메라의 거리를 따른다
 */
export function byDistance(mesh, { near, swap, idx }) {
  if (!near) return mesh;
  const pick = (object, camera) => {
    const e = object.matrixWorld.elements, c = camera.matrixWorld.elements, d = Math.hypot(e[12] - c[12], e[13] - c[13], e[14] - c[14]), zoom = camera.projectionMatrix.elements[5] / 1.732;
    const far = camera.isPerspectiveCamera && d > swap * zoom * Math.hypot(e[0], e[1], e[2]);
    object.geometry.setDrawRange(far ? near * 3 : 0, far ? idx.length - near * 3 : near * 3);
  };
  mesh.onBeforeRender = (renderer, scene, camera) => pick(mesh, camera);
  mesh.onBeforeShadow = (renderer, object, camera) => pick(mesh, camera);
  mesh.geometry.setDrawRange(0, near * 3);
  return mesh;
}
