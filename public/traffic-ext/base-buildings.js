// 경찰서, 지구대, 소방서, 응급실 병원의 건물 (번들 밖 모듈, dispatch.js가 부른다): 플레이어 가까이 있는 거점의 실제 건물에 그 건물다운 외벽, 이름 간판, 차고, 현관을 입힌다.
// 어느 건물이고 어느 벽이 정면인지는 미리 고른 표(data/base-buildings/<지역>.json, scripts/fit-base-buildings.mjs), 모양은 base-shapes.js, 이름과 자리는 실제 거점 표(data/bases)다. 생김새는 추정한 일반형이다(estimated).
// Draw call: 모두 합쳐 1, 텍스처 512 x 896 한 장. 한꺼번에 SHOW곳까지. 소방차가 드나들 때 셔터가 올라간다.
//   const F = createBaseBuildings({ THREE, scene, coll, ground, night, asset, closed }, { bases: () => 거점들 })
//   F.frame(dt, now, px, pz)   F.gate(base) -> null | { x, z, nx, nz, open, want }   x, z: 차고 문 앞 벽 자리, nx nz: 벽에서 길 쪽, open 0 ~ 1, want를 now + 초로 적으면 연다
//   F.entrance(base) -> null | { x, z, nx, nz, yaw }   사람이 드나드는 문 바로 밖(병원은 응급실 입구). 멀리 있어 아직 그리지 않은 건물도 표만 받았으면 답한다
import earcut from '../app-ext/earcut.js';
import { createBases } from './bases.js';
import { MODE, indexRows } from './base-rows.js';
import { baseShape, entranceOf, formOf, frontOf, ATLAS, PAGE, SIGN, SIGN_H, SIGNS, GARAGE } from './base-shapes.js';
const { min, max, abs, hypot } = Math;
const SHOW = SIGNS, NEAR = 620, GONE = 700; // 세우는 수(이름 간판 칸 수), 세우는 거리와 치우는 거리(m)
const FONT = '"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
const keyOf = b => (b.k || b.kind) + ':' + (b.n || b.name) + ':' + b.x + ',' + b.z;

export function createBaseBuildings({ THREE, scene, coll, ground, night, asset, closed }, { bases }) {
  const rows = new Map(), shown = new Map(), later = new Map(), keep = globalThis.__koopGates = { spots: [], version: 0 };
  let wait = 0, clock = 0, page = null, mesh = null, tables = null;
  // 외벽을 입히는 건물인가(충돌 기록 b): 다른 모듈이 같은 벽에 현관과 처마를 또 달지 않게 묻는다 (props-ext/civic-fronts.js, props/civic-sites.js). tables는 표가 올 때마다 는다
  const cells = []; keep.tables = 0; keep.on = b => { const k = Math.floor((b.x0 + b.x1) / 1000) + ',' + Math.floor((b.z0 + b.z1) / 1000); return cells.some(M => M.get(k)?.some(q => abs(q.x0 - b.x0) < 1 && abs(q.z0 - b.z0) < 1 && abs(q.x1 - b.x1) < 1 && abs(q.z1 - b.z1) < 1)); };
  const add = j => { for (const r of j.rows) rows.set(keyOf(r), r); cells.push(indexRows(j.rows)); keep.tables++; }, load = p => fetch(asset ? asset(p) : new URL(p, document.baseURI)).then(r => { if (r.ok) return r.json(); throw Error(p); });
  load('data/base-buildings/seoul.json').then(add).catch(() => {});
  const probe = { x: 0, z: 0 };
  /** 이 줄의 건물이 게임 안에 서 있나: 충돌 기록 | null */
  function standing(r) {
    const F = frontOf(r);
    for (const d of [-1.5, -4]) for (const s of [0, -.3, .3]) { probe.x = r.x + F.x + F.nx * d + F.ux * F.L * s; probe.z = r.z + F.z + F.nz * d + F.uz * F.L * s; if (!coll.hits(probe, .05, null)) continue; const b = coll.push(probe, .05)?.b; if (b?.pts?.length >= 6 && b.top != null) return b; }
    return null;
  }

  // ---- 그림판: 창, 문, 셔터는 한 번, 이름 간판은 그 칸만. 불투명도 .5 = 밤에 제 색으로 빛나는 간판, .25 = 밤에 불 켜진 창 ----
  function paper() {
    const cv = document.createElement('canvas'); cv.width = PAGE[0]; cv.height = PAGE[1]; const g = cv.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff'; g.fillRect(0, 0, ...PAGE);
    const R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, glow = (x, y, w, h, a = 128) => { const d = g.getImageData(x, y, w, h); for (let i = 3; i < d.data.length; i += 4) d.data[i] = a; g.putImageData(d, x, y); };
    const pane = (x, y, w, h, on) => { const G = g.createLinearGradient(x, y, x + w * .4, y + h); G.addColorStop(0, on ? '#64737e' : '#5b6f80'); G.addColorStop(.5, on ? '#424d55' : '#34424e'); G.addColorStop(1, on ? '#343d44' : '#26313a'); g.fillStyle = G; g.fillRect(x, y, w, h); if (on) { R('rgba(214,214,206,.55)', x, y, w, h * .3); glow(x, y, w, h, 64); } else R('rgba(200,215,225,.10)', x, y, w, h * .22); };
    const noise = (x, y, w, h, a) => { for (let i = 0; i < w * h / 26; i++) { const v = (Math.imul(i + x * 7 + y, 2654435761) >>> 0) / 4294967296, u = (Math.imul(i * 3 + 11, 2246822519) >>> 0) / 4294967296; R(`rgba(${v > .5 ? '255,255,255' : '60,58,52'},${a})`, x + ((v * 9973) % 1) * w | 0, y + u * h | 0, 2, 1); } };
    const wallAt = (x, y, brick) => { R(brick ? '#7c5444' : '#e6e5e1', x, y, 128, 128); if (brick) { for (let j = 0; j < 128; j += 4) { R('rgba(214,196,180,.5)', x, y + j, 128, 1); for (let i = (j / 4 & 1) * 6; i < 128; i += 12) R('rgba(214,196,180,.4)', x + i, y + j, 1, 4); } } noise(x, y, 128, 128, .06); R('rgba(70,68,62,.16)', x, y + 126, 128, 2); };
    for (const [name, on] of [['window', 0], ['windowLit', 1], ['brick', 0], ['brickLit', 1]]) { const [x, y] = ATLAS[name]; wallAt(x, y, name.startsWith('brick')); R('rgba(60,58,54,.35)', x + 22, y + 28, 84, 4); R('#e9e9e6', x + 22, y + 31, 84, 66); for (const e of [0, 1]) pane(x + 25 + e * 40, y + 34, 37, 58, on); R('#dcdad4', x + 19, y + 96, 90, 5); R('rgba(60,58,54,.3)', x + 19, y + 101, 90, 2); }
    for (const [name, on] of [['ribbon', 0], ['ribbonLit', 1]]) { const [x, y] = ATLAS[name]; wallAt(x, y, false); R('rgba(60,58,54,.4)', x, y + 26, 128, 3); R('#70767b', x, y + 29, 128, 66); for (const e of [0, 1, 2]) pane(x + 2 + e * 42, y + 32, 40, 58, on); R('#c9c8c3', x, y + 94, 128, 4); }
    for (const [name, on] of [['glass', 0], ['glassLit', 1]]) { const [x, y] = ATLAS[name]; R('#5b646b', x, y, 128, 128); for (const e of [0, 1]) { pane(x + 3 + e * 63, y + 3, 59, 84, on); R('#495862', x + 3 + e * 63, y + 91, 59, 34); } }
    { const [x, y, w, h] = ATLAS.doors; R('#41474c', x, y, w, h); for (let i = 0; i < 4; i++) pane(x + 5 + i * 47, y + 30, 42, h - 34, 1); for (let i = 0; i < 2; i++) pane(x + 5 + i * 94, y + 5, 89, 20, 1); R('#d8dbdd', x + w / 2 - 7, y + 66, 3, 26); R('#d8dbdd', x + w / 2 + 4, y + 66, 3, 26); }
    { const [x, y, w, h] = ATLAS.shutter; for (let j = 0; j < h; j += 16) { R('#7f2019', x, y + j, w, 13); R('#93332a', x, y + j, w, 2); R('#5c140e', x, y + j + 13, w, 3); } }
    { const [x, y, w, h] = ATLAS.stone; R('#eceae5', x, y, w, h); noise(x, y, w, h, .07); R('rgba(80,78,72,.22)', x, y + 63, w, 1); R('rgba(80,78,72,.22)', x + 47, y, 1, h); }
    { const [x, y, w, h] = ATLAS.flag, X = x + w / 2, Y = y + h / 2; R('#fbfbf9', x, y, w, h); g.save(); g.translate(X, Y); g.rotate(.588); const a = 15; g.fillStyle = '#c8202e'; g.beginPath(); g.arc(0, 0, a, Math.PI, 0); g.fill(); g.fillStyle = '#12419a'; g.beginPath(); g.arc(0, 0, a, 0, Math.PI); g.fill(); g.fillStyle = '#c8202e'; g.beginPath(); g.arc(-a / 2, 0, a / 2, 0, 7); g.fill(); g.fillStyle = '#12419a'; g.beginPath(); g.arc(a / 2, 0, a / 2, 0, 7); g.fill(); g.restore();
      for (const [sx, sy, gaps] of [[-1, -1, 0], [1, 1, 7], [1, -1, 2], [-1, 1, 5]]) { g.save(); g.translate(X + sx * 31, Y + sy * 19); g.rotate(sx * sy > 0 ? -.98 : .98); for (let i = 0; i < 3; i++) { R('#1a1a1a', -8, -5 + i * 4, 16, 2.6); if (gaps >> i & 1) R('#fbfbf9', -1, -5 + i * 4, 2, 2.6); } g.restore(); } }
    const plate = ([x, y, w, h], bg, ink, text, size, shine = true) => { R(bg, x, y, w, h); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; do g.font = `800 ${size}px ${FONT}`; while (g.measureText(text).width > w - 14 && --size > 14); g.fillText(text, x + w / 2, y + h / 2 + size * .05); if (shine) glow(x, y, w, h); };
    plate(ATLAS.er, '#c4231b', '#ffffff', '응급의료센터', 46); plate(ATLAS.police, '#1c3f7c', '#ffffff', 'POLICE', 44); plate(ATLAS.fire, '#dddcd6', '#a81c14', '119', 58); plate(ATLAS.beat, '#1c3f7c', '#ffffff', '경찰', 32);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.premultiplyAlpha = false;
    return { t, plate, g };
  }
    function nameSign(i, r) {
    const f = formOf(r), at = [0, SIGN + i * SIGN_H, 512, SIGN_H], { g, plate } = page, name = r.text || r.n;
    if (f === 'hq') plate(at, '#dcdcd8', '#17356b', name, 50); else if (f === 'box') plate(at, '#1c3f7c', '#ffffff', name, 50);
    else if (f === 'er') plate(at, '#e2e1dc', r.band || ['#0f6d49', '#17637f', '#173f7d'][name.length % 3], name, 50);
    else { plate(at, '#dddcd6', '#22252b', '', 62, false); const m = /^(.*?)(119)(.*)$/.exec(name), S = m ? [[m[1], '#22252b'], [m[2], '#a81c14'], [m[3], '#22252b']] : [[name, '#22252b']]; let z = 50; const wide = () => { g.font = `800 ${z}px ${FONT}`; return S.reduce((a, [s]) => a + g.measureText(s).width, 0); }; while (wide() > 492 && z > 16) z--; let x = 256 - wide() / 2; g.textAlign = 'left'; g.textBaseline = 'middle'; for (const [s, c] of S) { g.fillStyle = c; g.fillText(s, x, at[1] + SIGN_H / 2 + 3); x += g.measureText(s).width; } const d = g.getImageData(...at); for (let k = 3; k < d.data.length; k += 4) d.data[k] = 128; g.putImageData(d, 0, at[1]); }
    page.t.needsUpdate = true;
  }
  const uNight = { value: 0 };
  function material() {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: 0, map: page.t }); m.name = 'base-buildings';
    m.onBeforeCompile = s => { s.uniforms.uBaseNight = uNight; s.fragmentShader = 'uniform float uBaseNight;\n' + s.fragmentShader
      .replace('#include <map_fragment>', 'vec4 bt = texture2D( map, vMapUv ); diffuseColor.rgb *= bt.rgb; float lamp = clamp( ( 1. - bt.a ) * 2., 0., 1. ), room = clamp( ( .5 - bt.a ) * 4., 0., 1. );')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += mix( bt.rgb * .8, ( bt.rgb * 1.3 + .3 ) * vec3( 1., .86, .64 ), room ) * lamp * uBaseNight;'); };
    m.customProgramCacheKey = () => 'base-buildings'; return m;
  }

  // ---- 세우기 ----
  function raise(b, r) {
    const live = standing(r), key = `${Math.floor(r.x / 500)},${Math.floor(r.z / 500)}`;
    if (!live && !coll.byChunk?.has(key)) return false; // 이 칸이 아직 안 왔다
    const F = frontOf(r), slot = [...Array(SHOW).keys()].find(i => ![...shown.values()].some(s => s.slot === i)), P = r.p, n = P.length / 2;
    let low = Infinity; for (let i = 0; i < n; i++) low = min(low, ground(r.x + P[i * 2], r.z + P[i * 2 + 1])); if (!Number.isFinite(low)) return false;
    const floor = ground(r.x + F.x + F.nx * 1, r.z + F.z + F.nz * 1) + .03, want = floor + r.h, tall = live && live.top > want - 1.2, bare = !tall, top = r.m === MODE.part && live ? live.top : tall ? live.top + .95 : want; // 건물이 옥상에 1 m쯤 되는 난간벽을 그린다
    const G = baseShape(r, { base: low - 1.2, floor, top, roof: bare && r.m !== MODE.part ? earcut(P) : null, slot, open: r.r || 7 });
    const solids = [], solid = (Q, y) => { const X = Q.filter((_, i) => !(i & 1)), Z = Q.filter((_, i) => i & 1); solids.push({ pts: Q, x0: min(...X), x1: max(...X), z0: min(...Z), z1: max(...Z), top: y }); };
    if (bare && r.m !== MODE.part) solid(P.map((v, i) => v + (i % 2 ? r.z : r.x)), top);
    if (G.solid) { const { at, w, out } = G.solid; solid([[at - w / 2, 0], [at + w / 2, 0], [at + w / 2, out], [at - w / 2, out]].flatMap(([s, d]) => [r.x + F.x + F.ux * s + F.nx * d, r.z + F.z + F.uz * s + F.nz * d]), floor + GARAGE.TOP); }
    if (solids.length) coll.addExtra?.(solids);
    const g0 = G.gates[0], gate = g0 && { x: r.x + g0.x, z: r.z + g0.z, nx: g0.nx, nz: g0.nz, open: 0, want: 0 };
    shown.set(keyOf(r), { b, r, G, F, floor, slot, gate, was: 0, solids }); page ||= paper(); nameSign(slot, r); return true;
  }
  function drop(k) { const s = shown.get(k); if (s.solids.length) coll.removeExtra?.(s.solids); shown.delete(k); }
  /** 보이는 건물들을 메시 하나로 */
  function weld() {
    if (mesh) { mesh.geometry.dispose(); if (!shown.size) { scene.remove(mesh); mesh.material.dispose(); mesh = null; } }
    if (!shown.size) return;
    const L = [...shown.values()], O = L[0].r, nv = L.reduce((a, s) => a + s.G.p.length / 3, 0), ni = L.reduce((a, s) => a + s.G.idx.length, 0), P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), T = new Float32Array(nv * 2), I = new Uint32Array(ni); let v = 0, i = 0;
    for (const s of L) { const { p, n, c, t, idx } = s.G, dx = s.r.x - O.x, dz = s.r.z - O.z; s.at = v; for (let k = 0; k < p.length; k += 3) { P[v * 3 + k] = p[k] + dx; P[v * 3 + k + 1] = p[k + 1]; P[v * 3 + k + 2] = p[k + 2] + dz; } N.set(n, v * 3); C.set(c, v * 3); T.set(t, v * 2); for (const q of idx) I[i++] = q + v; v += p.length / 3; s.was = -1; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(T, 2)); geo.setIndex(new THREE.BufferAttribute(I, 1)); geo.computeBoundingSphere();
    if (mesh) mesh.geometry = geo; else { mesh = new THREE.Mesh(geo, material()); mesh.name = 'base-buildings'; mesh.receiveShadow = true; scene.add(mesh); }
    mesh.position.set(O.x, 0, O.z); mesh.updateMatrixWorld?.();
  }
  // 차가 드나드는 앞마당과 현관 앞에는 울타리, 볼라드, 거치대를 놓지 않는다 (src/props/prop-kit.js facilityAvoid)
  function keepClear() {
    keep.spots = []; keep.version++;
    for (const { r, F, G } of shown.values()) { const E = entranceOf(r), deep = min(r.r || 5, 38); for (let e = 0; e < r.p.length / 2; e++) { const W = frontOf({ ...r, e }); if (W.nx * F.nx + W.nz * F.nz > .6 && (e === r.e || r.m !== MODE.part)) for (let s = -W.L / 2; s <= W.L / 2; s += 1.6) keep.spots.push({ x: r.x + W.x + W.nx * .8 + W.ux * s, z: r.z + W.z + W.nz * .8 + W.uz * s, r: 1.5 }); } if (G.solid) for (let t = GARAGE.OUT; t < deep + 1; t += 1.5) for (let s = G.solid.at - G.solid.w / 2 - 1; s <= G.solid.at + G.solid.w / 2 + 1; s += 1.5) keep.spots.push({ x: r.x + F.x + F.nx * t + F.ux * s, z: r.z + F.z + F.nz * t + F.uz * s, r: 1.2 }); if (E) for (let t = 0; t < min(deep, 6); t += 1.5) for (const s of [-1.5, 0, 1.5]) keep.spots.push({ x: E.x + E.nx * t + F.ux * s, z: E.z + E.nz * t + F.uz * s, r: 1.2 }); }
  }
  function look(px, pz) {
    const O = globalThis.__game?.manifest?.origin; if (O && asset) (tables ||= createBases({ origin: O, get: p => load(p.replace('data/bases/', 'data/base-buildings/')), onLoad: (_, j) => { if (!closed?.()) add(j); } })).near(px, pz);
    let change = false; for (const [k, s] of shown) if (hypot(s.r.x - px, s.r.z - pz) > GONE) { drop(k); change = true; }
    // In fast low flight (globalThis.__koopRush, over 90 m/s) nothing new is built: a building seen for a moment is not worth a held frame.
    if (!globalThis.__koopRush) {
      const list = []; for (const b of bases()) { const d = hypot(b.x - px, b.z - pz); if (d < NEAR) list.push([d, b, keyOf(b)]); }
      list.sort((a, b) => a[0] - b[0]);
      for (const [d, b, k] of list.slice(0, SHOW)) {
        if (shown.has(k) || later.get(k) > clock) continue; const r = rows.get(k); if (!r || !r.p) { if (!r) later.set(k, clock + 3); continue; }
        if (shown.size >= SHOW) { const far = [...shown].map(([q, s]) => [hypot(s.r.x - px, s.r.z - pz), q]).sort((a, b) => b[0] - a[0])[0]; if (far[0] < d + 40) break; drop(far[1]); change = true; }
        if (raise(b, r)) change = true; else later.set(k, clock + 2); // 건물이나 땅(서울 밖은 늦게 온다)이 아직 안 왔다
        break; // 한 번에 하나
      }
    }
    if (change) { weld(); keepClear(); }
  }
  return {
    shown, rows, gate: b => shown.get(keyOf(b))?.gate || null, entrance: b => { const r = rows.get(keyOf(b)); return r ? entranceOf(r) : null; },
    frame(dt, now, px, pz) {
      clock = now; uNight.value = night?.() || 0;
      if ((wait -= dt) < 0) { wait = .4; look(px, pz); }
      for (const s of shown.values()) {
        const g = s.gate; if (!g) continue;
        g.open = min(1, max(0, g.open + (g.want > now ? dt / 1.8 : -dt / 2.6))); if (g.open === s.was || !mesh) continue; s.was = g.open;
        if (g.open > 0 && g.open < 1) globalThis.__koopSfx?.hold?.('shutter_roll', .3, g.x, g.z, { ref: 9, far: 90 });
        const A = mesh.geometry.attributes.position; let lo = Infinity, hi = 0;
        for (const [i, y] of s.G.doors) { const k = (s.at + i) * 3 + 1; A.array[k] = min(s.floor + GARAGE.HIGH, y + g.open * (GARAGE.HIGH + .4)); lo = min(lo, k - 1); hi = max(hi, k + 2); }
        if (hi) { A.clearUpdateRanges?.(); A.needsUpdate = true; }
      }
    },
    dispose() { delete keep.on; for (const k of [...shown.keys()]) drop(k); weld(); page?.t.dispose(); page = null; keepClear(); },
  };
}
