// The cartoon street in Seongnae-dong (강풀만화거리, Cheonho-daero 168ga-gil): painted walls, hearts on the brick, stars on the road, yellow gates, strings of bulbs.
//   Places: cartoon-street-line.js (scripts/cartoon-street/plan.mjs). Pictures: our own, scripts/textures/bake-cartoon-street.py. The real street shows figures of a comic artist, these are left out.
//   Seen in road view of June 2026: which walls are painted and the subject of each, hearts of painted bricks, the large star with the name, yellow gates and the yellow camera pole.
//   The city's magazine tells of strings of bulbs over 250 m and of stars that lead to the pictures. Estimates: sizes, most of the small stars, the strings, the blue specks of light on the road at night.
//   Drawing: one mesh, one picture, standing still.
import { CELLS, GATES, HEARTS, HUMP, LANE, PICTURES, POLE, STARS, STRINGS } from './cartoon-street-line.js';
import { createPictures } from '../people/pictures.js';
import { nightOf } from './market-table.js';

const { sin, cos, PI, hypot, min, max, floor, round } = Math, SIZE = 2048, MID = [13440, 3462];
const PLAIN = -1, SPECK = -2, BULB = -3;          // uv.x of what has no picture: paint, light on the road that is only there at night, a bulb
const YELLOW = 0xe6b31e, GATE = 0xe9c53a, IRON = 0x24262a, BRICK = 0x7c3f33, CAP = 0xd9d6cd, WIRE = 0x17181a;
const rnd = (a, b = 0) => { const s = sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - floor(s); };

/** All shapes in one list of corners. ground(x, z): the height of what people walk on */
export function shapes(ground) {
  const P = [], N = [], U = [], C = [], solids = [];
  const lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, rgb = (h, k = 1) => [16, 8, 0].map(s => min(1, lin((h >> s & 255) / 255) * k));
  const quad = (a, b, c, d, n, hex, uv, k) => { const q = rgb(hex, k), t = Array.isArray(uv) ? [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]] : [[uv, 0], [uv, 0], [uv, 0], [uv, 0]]; for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...[a, b, c, d][i]); N.push(...n); U.push(...t[i]); C.push(...q); } };
  const tri = (a, b, c, n, hex, uv, k) => { const q = rgb(hex, k); for (const p of [a, b, c]) { P.push(...p); N.push(...n); U.push(uv, 0); C.push(...q); } };
  const cell = name => { const [x, y, w, h] = CELLS[name]; return [(x + 1) / SIZE, (y + h - 1) / SIZE, (x + w - 1) / SIZE, (y + 1) / SIZE]; };
  /** a box standing at x, z turned by yaw: u along, d towards the front */
  const box = (x, z, yaw, u0, u1, y0, y1, d0, d1, hex) => {
    const c = cos(yaw), s = sin(yaw), p = (u, y, d) => [x + c * u + s * d, y, z - s * u + c * d];
    quad(p(u0, y0, d1), p(u1, y0, d1), p(u1, y1, d1), p(u0, y1, d1), [s, 0, c], hex, PLAIN); quad(p(u1, y0, d1), p(u1, y0, d0), p(u1, y1, d0), p(u1, y1, d1), [c, 0, -s], hex, PLAIN, .86);
    quad(p(u0, y0, d0), p(u0, y0, d1), p(u0, y1, d1), p(u0, y1, d0), [-c, 0, s], hex, PLAIN, .86); quad(p(u0, y1, d1), p(u1, y1, d1), p(u1, y1, d0), p(u0, y1, d0), [0, 1, 0], hex, PLAIN, 1.05);
  };
  // ---- pictures
  for (const q of PICTURES) {
    const c = cos(q.yaw), s = sin(q.yaw), y = ground(q.x + s * .5, q.z + c * .5) + q.up, F = q.h > 6 ? .15 : .05, p = (u, h, f = F) => [q.x + c * u + s * f, y + h, q.z - s * u + c * f], w = q.w / 2;          // a whole wall stands clear of the sills the game puts under its windows
    quad(p(-w, 0, 0), p(-w, 0), p(-w, q.h), p(-w, q.h, 0), [-c, 0, s], 0x8f8d88, PLAIN); quad(p(w, 0), p(w, 0, 0), p(w, q.h, 0), p(w, q.h), [c, 0, -s], 0x8f8d88, PLAIN); quad(p(-w, q.h), p(w, q.h), p(w, q.h, 0), p(-w, q.h, 0), [0, 1, 0], 0x8f8d88, PLAIN);
    quad(p(-w, 0), p(w, 0), p(w, q.h), p(-w, q.h), [s, 0, c], 0xffffff, cell(q.id));
  }
  { // hearts of painted bricks
    const L = hypot(HEARTS.x1 - HEARTS.x0, HEARTS.z1 - HEARTS.z0), ux = (HEARTS.x1 - HEARTS.x0) / L, uz = (HEARTS.z1 - HEARTS.z0) / L, nx = -uz, nz = ux, y = ground(HEARTS.x1 - ux * 3 + nx * .6, HEARTS.z1 - uz * 3 + nz * .6), W = .155, H = .105;
    // the game opens this ground floor for cars, the street has a closed brick wall there
    for (let u = 3.5; u < L - .01; u += 1.24) for (let h = -.1; h < 2.74; h += 1.26) { const b = min(L, u + 1.24), e = min(2.74, h + 1.26), [u0, v0, u1, v1] = cell('brick'), p = (a, y1) => [HEARTS.x0 + ux * a + nx * .03, y + y1, HEARTS.z0 + uz * a + nz * .03]; quad(p(u, h), p(b, h), p(b, e), p(u, e), [nx, 0, nz], 0xffffff, [u0, v0, u0 + (u1 - u0) * (b - u) / 1.24, v0 + (v1 - v0) * (e - h) / 1.26]); }
    const brick = (i, j, hex, k) => { const a = i * W + (j & 1 ? W / 2 : 0), p = (u, h) => [HEARTS.x0 + ux * u + nx * .045, y + h, HEARTS.z0 + uz * u + nz * .045]; if (a > L - W) return; quad(p(a + .008, j * H + .007), p(a + W - .008, j * H + .007), p(a + W - .008, (j + 1) * H - .007), p(a + .008, (j + 1) * H - .007), [nx, 0, nz], hex, PLAIN, k); };
    for (const [u, h, r, hex] of [[4.4, 2.25, .26, 0x6fc3b0], [5.05, 1.1, .5, 0x62b4d8], [5.78, .95, .27, 0xe6d9a8], [6.9, 1.2, .86, 0xf0a3bd], [8.05, .7, .3, 0xe9dcb4], [8.75, 1.35, .3, 0x69bd9a], [9.3, 2.3, .22, 0xf1ece0], [8.6, 2.75, .2, 0xf1ece0], [9.5, .75, .26, 0xf3b7c6]]) {
      const c = round(u / W), m = round(h / H), n = floor(r / W) + 1, q = floor(r / H) + 1;
      for (let j = -q; j <= q; j++) for (let i = -n; i <= n; i++) { const X = (i * W + ((m + j) & 1 ? W / 2 : 0)) / r, Y = j * H / r * 1.05 + .12, f = (X * X + Y * Y - .62) ** 3 - 1.3 * X * X * Y ** 3; if (f < 0 && rnd(i + c, j) > .03) brick(c + i, m + j, hex, .86 + .2 * rnd(i, j + c)); }
    }
  }
  // ---- paint on the road
  const flat = (x, z, e = 0) => [x, ground(x, z) + .014 + e, z], UP = [0, 1, 0];
  const star = (x, z, r, a, hex, uv, e) => { const t = Array.from({ length: 10 }, (_, i) => { const q = i % 2 ? r * .5 : r; return flat(x + q * sin(a + i * PI / 5), z - q * cos(a + i * PI / 5), e); }), m = flat(x, z, e); t.forEach((p, i) => tri(m, t[(i + 1) % 10], p, UP, hex, uv, .9 + .14 * rnd(x, i))); };
  for (const [x, z, r, a, big] of STARS) {
    star(x, z, r, a, YELLOW, PLAIN, 0); if (!big) continue;
    const c = cos(a), s = sin(a), p = (u, v) => flat(x + c * u - s * v, z + s * u + c * v, .004); quad(p(-.78, .5), p(.78, .5), p(.78, -.43), p(-.78, -.43), UP, 0xffffff, cell('words'));
  }
  { const [x, z, ux, uz] = HUMP; for (let i = -4; i < 4; i++) { const p = (u, v) => flat(x + ux * u - uz * v, z + uz * u + ux * v), v = i * .5; quad(p(-1.5, v), p(-1.5, v + .46), p(1.5, v + .96), p(1.5, v + .5), UP, i & 1 ? 0xeceae2 : YELLOW, PLAIN); } }
  // specks of blue and violet light along the lane, only at night
  for (let k = 1, n = 0; k < LANE.length; k++) { const [a, b] = LANE[k - 1], [c, d] = LANE[k], L = hypot(c - a, d - b); for (let i = 0; i < L * 2.4; i++, n++) { const t = rnd(n, 1), v = (rnd(n, 2) - .5) * 3.6, x = a + (c - a) * t - (d - b) / L * v, z = b + (d - b) * t + (c - a) / L * v, r = .022 + .035 * rnd(n, 3) ** 2, q = [0, 1, 2, 3].map(j => flat(x + r * sin(j * PI / 2), z - r * cos(j * PI / 2), .006)); quad(q[0], q[3], q[2], q[1], UP, [0x5b8cff, 0x9a6cff, 0xcfe0ff, 0x3f6cf0][n % 4], SPECK); } }
  // ---- yellow gates
  for (const [x, z, yaw] of GATES) {
    const c = cos(yaw), s = sin(yaw), y = ground(x + s * .7, z + c * .7), D = .42; for (const u of [-1.3, 1.3]) { box(x, z, yaw, u - .17, u + .17, y - .3, y + 2, .02, D, BRICK); box(x, z, yaw, u - .21, u + .21, y + 2, y + 2.07, 0, D + .05, CAP); }
    for (const h of [.16, 1.62]) box(x, z, yaw, -1.13, 1.13, y + h, y + h + .06, .2, .24, IRON); for (let i = 0; i < 16; i++) { const u = -1.08 + i * .136 + (i > 7 ? .05 : 0); box(x, z, yaw, u, u + .1, y + .06, y + 1.8 + .03 * (i % 2), .245, .265, GATE); } box(x, z, yaw, .1, .16, y + .85, y + 1.1, .265, .31, IRON);
    const q = [[-1.5, 0], [1.5, 0], [1.5, D], [-1.5, D]].map(([u, d]) => [x + c * u + s * d, z - s * u + c * d]); solids.push({ pts: new Float32Array(q.flat()), x0: min(...q.map(p => p[0])), x1: max(...q.map(p => p[0])), z0: min(...q.map(p => p[1])), z1: max(...q.map(p => p[1])), top: y + 2.05 });
  }
  { // the yellow pole of the cameras
    const [x, z] = POLE, y = ground(x, z), R = .09, ring = Array.from({ length: 8 }, (_, i) => [sin(i * PI / 4), cos(i * PI / 4)]);
    ring.forEach((a, i) => { const b = ring[(i + 1) % 8], n = [(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2]; quad([x + a[0] * R, y - .2, z + a[1] * R], [x + b[0] * R, y - .2, z + b[1] * R], [x + b[0] * R, y + 5.6, z + b[1] * R], [x + a[0] * R, y + 5.6, z + a[1] * R], n, YELLOW, PLAIN); });
    box(x, z, 2.9, -2.1, .1, y + 5.3, y + 5.4, -.05, .05, YELLOW); box(x, z, 2.9, -2.1, -1.4, y + 4.95, y + 5.28, -.03, .03, YELLOW); box(x, z, 2.9, -.24, .24, y + 2.6, y + 3.4, .08, .36, YELLOW); box(x, z, 2.9, -.12, .12, y + 5.1, y + 5.25, .06, .4, CAP);
  }
  // ---- strings of bulbs
  for (const [ax, az, bx, bz] of STRINGS) {
    const L = hypot(bx - ax, bz - az), y0 = ground((ax + bx) / 2, (az + bz) / 2) + 4.75, n = 10, at = t => [ax + (bx - ax) * t, y0 - .5 * 4 * t * (1 - t), az + (bz - az) * t], nx = -(bz - az) / L, nz = (bx - ax) / L;
    for (let i = 0; i < n; i++) { const a = at(i / n), b = at((i + 1) / n), r = .011, up = p => [p[0], p[1] + r * 2, p[2]], out = (p, k) => [p[0] + nx * r * k, p[1] + r, p[2] + nz * r * k]; quad(a, b, up(b), up(a), [nx, 0, nz], WIRE, PLAIN); quad(b, a, up(a), up(b), [-nx, 0, -nz], WIRE, PLAIN); quad(out(b, 1), out(a, 1), out(a, -1), out(b, -1), [0, -1, 0], WIRE, PLAIN); }
    for (let i = 1, m = max(4, round(L / .62)); i < m; i++) { const [x, y, z] = at(i / m), r = .045, q = [0, 1, 2, 3].map(j => [x + r * sin(j * PI / 2), y - .07, z + r * cos(j * PI / 2)]); for (let j = 0; j < 4; j++) { const a = q[j], b = q[(j + 1) % 4], v = [sin((j + .5) * PI / 2), 0, cos((j + .5) * PI / 2)]; tri([x, y - .125, z], b, a, v, 0xfff0cf, BULB); tri(a, b, [x, y - .01, z], v, 0xfff0cf, BULB); } }
  }
  return { P, N, U, C, solids };
}

function material(THREE, map, glow) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, metalness: 0, envMapIntensity: .6, map, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  m.onBeforeCompile = q => { q.uniforms.uGlow = glow; q.fragmentShader = 'uniform float uGlow;\n' + q.fragmentShader
    .replace('#include <map_fragment>', 'bool pic=vMapUv.x>-.5,speck=vMapUv.x<-1.5&&vMapUv.x>-2.5,bulb=vMapUv.x<-2.5;if(speck&&uGlow<.05)discard;if(pic)diffuseColor*=texture2D(map,vMapUv);')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(bulb)totalEmissiveRadiance+=vec3(1.,.72,.36)*(.08+6.*uGlow);else if(speck)totalEmissiveRadiance+=vColor.rgb*1.5*uGlow;else totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.86,.66)*(pic?.34:.12)*uGlow;'); };
  m.customProgramCacheKey = () => 'visit-cartoon-street-1'; return m;
}

export function create(K) {
  const { THREE } = K, glow = { value: 0 }; let dead = false, busy = false, mesh = null, tex = null, wait = 0, listed = null;
  const ready = () => { const s = K.G().streamer, c = s?.collider; return c?.roadAt && ['26,6', '27,6'].every(k => { const [x, z] = k.split(',').map(Number); return s.isChunkLoaded?.(x, z) && c.hasRoad?.(x, z); }); };
  async function start() {
    busy = true; const g = K.G(), coll = g.streamer.collider, renderer = K.renderer || g.renderer, phone = !!g.mobile?.enabled, shelf = createPictures({ THREE, renderer, base: new URL('../textures/', import.meta.url).href, phone });
    const steps = await shelf.levels('cartoon-street', { half: phone }).finally(() => shelf.dispose()); if (dead) return;          // packed for the graphics chip, half size on a phone
    tex = Object.assign(new THREE.Texture(), { flipY: false, generateMipmaps: false, minFilter: 1008, anisotropy: 8, unpackAlignment: 1, colorSpace: THREE.SRGBColorSpace, name: 'cartoon-street', mipmaps: steps, image: { data: steps[0].data, width: steps[0].width, height: steps[0].height }, isCompressedTexture: !!shelf.kind, isDataTexture: !shelf.kind, format: shelf.kind ? shelf.format : THREE.RGBAFormat });
    tex.onUpdate = () => { if (renderer.writeLayer) return; for (const l of steps) l.data = null; tex.image.data = null; }; tex.needsUpdate = true;
    const ground = (x, z) => { const h = g.heightAt(x, z), t = coll.roadAt(x, z, h + .6); return max(h, t > h - .2 ? t : h); }, y = ground(...MID), s = shapes(ground), geo = new THREE.BufferGeometry();
    for (let i = 0; i < s.P.length; i += 3) { s.P[i] -= MID[0]; s.P[i + 1] -= y; s.P[i + 2] -= MID[1]; }
    for (const [k, a] of [['position', s.P], ['normal', s.N], ['uv', s.U]]) geo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), k === 'uv' ? 2 : 3)); geo.setAttribute('color', new THREE.BufferAttribute(Uint8Array.from(s.C, v => round(v * 255)), 3, true));
    mesh = new THREE.Mesh(geo, material(THREE, tex, glow)); mesh.name = 'cartoon-street'; mesh.position.set(MID[0], y, MID[1]); mesh.receiveShadow = true; geo.computeBoundingSphere(); K.show(mesh); coll.addExtra?.(listed = s.solids);
  }
  return {
    get state() { return { mesh, glow }; },
    near() {},
    step(dt) {
      if (dead) return;
      if (mesh) { glow.value += (nightOf() - glow.value) * min(1, dt * 2); return; }
      if (!busy && (wait -= dt) < 0) { wait = .5; if (ready()) start().catch(e => { console.warn('[cartoon-street]', e); busy = false; wait = 15; }); }
    },
    dispose() { dead = true; if (listed) K.G()?.streamer?.collider?.removeExtra?.(listed); if (mesh) K.drop(mesh); mesh = null; tex?.dispose(); },
  };
}
