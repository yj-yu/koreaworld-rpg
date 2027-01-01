// Building name signs on the modelled Gangnam-daero blocks (models/heroes/gangnam-*.glb).
// Their names were painted about 20 pixels high in a shared 1024 px atlas and turned
// into a blur from the pavement. This redraws the same names at 80 pixels on a shallow box
// in front of each old plate, with letters that stand about 4 cm off the board.
// The letter depth is traced in the shader, so all signs together cost one draw call.
// Names and plate cells: LABELS in scripts/blender/station_gangnam_*.py, in atlas order.
// Letter depth, box depth and board colour are estimates.
import { aside, give } from '../lib/aside.js';
import { dropTurn, nextTurn } from '../lib/build-turn.js';
export const LABELS = {
  'gangnam-avenue': ['YBM강남센터', '글라스타워', '오퍼스407', 'DS타워'],
  'gangnam-cambridge': ['영림빌딩', '강남제일빌딩', '캠브리지 강남빌딩', '대건빌딩'],
  'gangnam-central': ['강남역 센트럴 푸르지오 시티'],
  'gangnam-city': ['우신빌딩', '규정빌딩', '창림빌딩', '역삼빌딩', '씨티빌딩', '진우빌딩'],
  'gangnam-crossing': ['통영빌딩', '343', '몬테소리빌딩', '대각빌딩', '385', '미진프라자', '강남센터빌딩', '아라타워', '이즈타워', '시계탑빌딩', '인춘재단빌딩', '두산베어스텔', '강남A타워', '메디타워'],
  'gangnam-greits': ['강남빌딩', '그레이츠 강남'],
  'gangnam-gukgiwon': ['안전제일', '원빌딩', '공사 중', '출입 금지'],
  'gangnam-kb': ['목화밀라트', '서림빌딩', 'KB손해보험'],
  'gangnam-monaco': ['부띠크 모나코'],
  'gangnam-pagoda': ['대동빌딩', '파고다타워', '삼영빌딩', '한승빌딩', '효봉빌딩', '유창빌딩'],
  'gangnam-seocho': ['디에프타워', '대우도씨에빛', '363강남타워', '대우도씨에빛2'],
  'gangnam-south': ['서초현대타워아파트', '홍우빌딩', '강남8258빌딩', '준빌딩', '케이스퀘어 강남2'],
  'gangnam-starplex': ['만이빌딩', '에이비씨마트빌딩', '점프밀라노', '스타플렉스', '흥국화재빌딩'],
  'gangnam-teheran': ['역삼빌딩', '동경빌딩', '상경빌딩'],
  'gangnam-yeoksam': ['대륭강남타워', '동인빌딩', '강남대로 370', '화인타워', '미왕빌딩'],
  'gangnam-yuhwa': ['강남대로 433', '주류성빌딩', '대원빌딩', '유화빌딩', '서산빌딩'],
};
const CELL_W = 512, CELL_H = 96, COLS = 2, ROWS = 21, W = CELL_W * COLS;
export const RANGE = 260, BOX = .07, FRONTS = 'gangnam-blocks';
const FONT = '"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';

// Index of the painted name under an atlas coordinate, or -1. Two columns of 22 px plates from (512, 768).
export function labelAt(u, v, count) {
  const x = u * 1024 - 512, y = v * 1024 - 768;
  if (x < 0 || x >= 256 || y < 0) return -1;
  const i = Math.floor(y / 22) * 2 + Math.floor(x / 128);
  return i < count ? i : -1;
}

// The slow parts are generators, so that the game can spread them over many frames. finish() runs one to its end.
// One that yields WAIT has nothing to do before the next frame.
const WAIT = 'wait';
export function finish(steps) {
  let r;
  do r = steps.next(); while (!r.done);
  return r.value;
}

// Every name plate of one block: centre, right and outward directions, width and height in metres.
const plateSteps = (mesh, labels, THREE) => quads(mesh, (u, v) => labels[labelAt(u, v, labels.length)], THREE);
export const plates = (...a) => finish(plateSteps(...a));

// Painted rooms behind upper windows sit in the lower left half of the atlas.
function* rooms(mesh, THREE) {
  return (yield* quads(mesh, (u, v) => u < .5 && v > .625 && 'room', THREE)).filter(q => q.w > 2.4 && q.w < 18 && q.h > 1.2 && q.h < 5);
}

// Rooms that the model left as one bare sheet of glass, without a bar across it.
export const bareWindows = (...a) => finish(windowSteps(...a));
function* windowSteps(mesh, frames, THREE) {
  const list = yield* rooms(mesh, THREE);
  if (!frames || !list.length) return list;
  const p = frames.geometry.attributes.position, v = new THREE.Vector3(), cells = new Map(), key = (x, z) => Math.floor(x / 4) * 2 ** 22 + Math.floor(z / 4);
  for (const q of list) {
    for (const a of [-.5, 0, .5]) {
      const x = q.c.x + q.right.x * q.w * a, z = q.c.z + q.right.z * q.w * a;
      for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) {
        const k = key(x + i * 4, z + j * 4);
        if (!cells.has(k)) cells.set(k, new Set());
        cells.get(k).add(q);
      }
    }
  }
  // An upright covers most of the height of the glass. Awnings and sills only touch an edge.
  // Most triangles are lower than that for every window: they are left out as soon as their height is known.
  // The search ends once every window has a bar.
  const m = frames.matrixWorld, ix = frames.geometry.index, n = ix ? ix.count : p.count, least = list.reduce((a, q) => Math.min(a, q.h), Infinity) * .6;
  // On a block that stands upright the height alone tells it, before the three corners are placed in the world.
  const e = m.elements, up = e[1] || e[9] ? Infinity : Math.abs(e[5]);
  let left = list.length;
  for (let i = 0; i < n && left; i += 3) {
    if (i % 192 === 0) yield;
    const a = p.getY(ix ? ix.getX(i) : i), b = p.getY(ix ? ix.getX(i + 1) : i + 1), c = p.getY(ix ? ix.getX(i + 2) : i + 2);
    if ((Math.max(a, b, c) - Math.min(a, b, c)) * up < least - .001) continue;
    let x = 0, z = 0, low = Infinity, high = -Infinity;
    for (let k = i; k < i + 3; k++) {
      v.fromBufferAttribute(p, ix ? ix.getX(k) : k).applyMatrix4(m);
      x += v.x / 3; z += v.z / 3; low = Math.min(low, v.y); high = Math.max(high, v.y);
    }
    if (high - low < least) continue;
    for (const q of cells.get(key(x, z)) || []) {
      if (q.barred || Math.min(high, q.c.y + q.h / 2) - Math.max(low, q.c.y - q.h / 2) < q.h * .6) continue;
      const a = x - q.c.x, b = z - q.c.z;
      if (Math.abs(a * q.right.x + b * q.right.z) < q.w / 2 - .2 && Math.abs(a * q.out.x + b * q.out.z) < .4) { q.barred = true; left--; }
    }
  }
  return list.filter(q => !q.barred);
}

// Shop windows and lobbies at the pavement, cut into bays of about 5 m that each light the ground in front of them.
// rate: which row of windowRates decides about the room (3 shops, 2 offices, 0 a lobby that stays lit), lamp: its turn,
// as in the shader of src/surface-highlights.js. Glass of a full bay counts as one shop front, less glass as less (estimate).
export const shopBays = (...a) => finish(baySteps(...a));
function* baySteps(mesh, heightAt, THREE) {
  const out = [], pane = mesh.geometry.attributes.aPane;
  for (const q of yield* quads(mesh, (u, v) => v > .625 && (u < .5 ? 'room' : v < .75 && u < .73 && 'lobby'), THREE)) {
    const n = Math.max(1, Math.round(q.w / 5)), room = pane ? Math.floor(pane.getZ(q.at) * .01) : 0;
    const rate = q.text === 'lobby' ? 0 : q.v < .75 || q.v > .876 && q.u < .124 ? 2 : 3;
    for (let i = 0; i < n; i++) {
      const t = ((i + .5) / n - .5) * q.w, x = q.c.x + q.right.x * t, z = q.c.z + q.right.z * t, y = heightAt(x + q.out.x, z + q.out.z);
      const low = Math.max(0, q.c.y - q.h / 2 - y), tall = Math.min(4, q.c.y + q.h / 2 - y) - low;
      if (low < 2 && tall > .8) out.push({ x, z, y, nx: q.out.x, nz: q.out.z, area: q.w / n * tall, rate, lamp: (room * .618 + .21) % 1 });
    }
    yield;
  }
  return out;
}

// The bays with their light on, as rows for the ground light map (public/app-ext/street-glow.js) and the single lamps of
// the WebGPU renderer. Neighbouring panes share one row. The last entry says that these keep their own hours.
export function litBays(bays, rates) {
  const cells = new Map();
  for (const b of bays) {
    if (b.rate && b.lamp > rates[b.rate] * (b.rate === 2 ? 1.1 : 1)) continue;
    const k = [b.x / 5, b.z / 5, b.nx * 2, b.nz * 2].map(Math.round).join(), c = cells.get(k);
    if (!c) { cells.set(k, { ...b }); continue; }
    const t = b.area / (c.area += b.area);
    for (const a of ['x', 'y', 'z']) c[a] += (b[a] - c[a]) * t;
  }
  return [...cells.values()].map(c => [c.x, c.z, c.y + 2.9, '', 0, c.nx, c.nz, 1, 1.2 * Math.min(1, c.area / 12), 1.3, true]);
}

// Upright and level bars of one bare window: offsets from its centre, half sizes, in metres.
export function bars(q) {
  const out = [], B = .035, n = Math.max(2, Math.round(q.w / 1.7));
  for (let i = 0; i <= n; i++) out.push([(i / n - .5) * (q.w - B * 2), 0, B, q.h / 2]);
  for (const y of [-1, 1]) out.push([0, y * (q.h / 2 - B), q.w / 2, B]);
  if (q.h > 1.9) out.push([0, q.h / 2 - .55, q.w / 2, .025]);
  return out;
}

// Street dirt on the stone: 100 minus the height above the ground for every corner, read by
// panelFinish in src/surface-highlights.js. Zero would mean that nothing was measured.
export const soilWalls = (...a) => finish(soilSteps(...a));
function* soilSteps(mesh, heightAt, THREE) {
  const g = mesh.geometry, p = g.attributes.position, m = mesh.matrixWorld, v = new THREE.Vector3(), seen = new Map();
  const out = g.attributes.aSoil || new THREE.BufferAttribute(new Float32Array(p.count), 1);
  for (let i = 0; i < p.count; i++) {
    if (i % 32 === 0) { yield; while (!(globalThis.__koopRest?.whole(g) ?? true)) yield WAIT; } // its numbers may rest on disk
    v.fromBufferAttribute(p, i).applyMatrix4(m);
    const k = Math.round(v.x * 4) + ',' + Math.round(v.z * 4);
    if (!seen.has(k)) seen.set(k, heightAt(v.x, v.z));
    out.setX(i, 100 - v.y + seen.get(k));
  }
  out.needsUpdate = true;
  g.setAttribute('aSoil', out);
}

// First point of a name in the picture.
const cellAt = i => Math.floor(i / COLS) * CELL_H * W + i % COLS * CELL_W;
const FACES = [
  [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]],
  [[1, -1, 1], [1, -1, 0], [1, 1, 0], [1, 1, 1]],
  [[-1, -1, 0], [-1, -1, 1], [-1, 1, 1], [-1, 1, 0]],
  [[-1, 1, 1], [1, 1, 1], [1, 1, 0], [-1, 1, 0]],
  [[-1, -1, 0], [1, -1, 0], [1, -1, 1], [-1, -1, 1]],
];
// Runs in the helper worker. Names in one channel (the shader reads no more), no taller than needed, and five faces for every box.
// cells: first point in the picture, width and RGBA pixels of a name. boxes: 16 numbers each, see draw().
export function signArrays(H, cells, boxes) {
  const ink = new Uint8Array(W * H);
  for (const [at, w, px] of cells) for (let y = 0, k = 0; y < CELL_H; y++) for (let x = 0; x < w; x++, k += 4) ink[at + y * W + x] = px[k];
  const n = boxes.length / 16 * 20, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), rt = new Float32Array(n * 3), cell = new Float32Array(n * 4), spot = new Float32Array(n * 4), index = new Uint32Array(n * 1.5);
  for (let i = 0, o = 0, k = 0; i < boxes.length; i += 16) {
    const [cx, cy, cz, rx, rz, ox, oz, x, y, hw, hh, B] = boxes.subarray(i, i + 12), face = boxes.subarray(i + 12, i + 16);
    const normals = [[ox, 0, oz], [rx, 0, rz], [-rx, 0, -rz], [0, 1, 0], [0, -1, 0]];
    for (let f = 0; f < 5; f++) {
      index.set([o, o + 1, o + 2, o, o + 2, o + 3], k); k += 6;
      for (const [a, b, d] of FACES[f]) {
        const t = x + a * hw;
        pos.set([cx + rx * t + ox * d * B, cy + y + b * hh, cz + rz * t + oz * d * B], o * 3);
        nor.set(normals[f], o * 3); rt.set([rx, 0, rz], o * 3);
        if (!f) cell.set(face, o * 4);
        spot.set([a * hw, b * hh, hw * 2, hh * 2], o * 4);
        o++;
      }
    }
  }
  return give({ ink, pos, nor, rt, cell, spot, index }, [ink, pos, nor, rt, cell, spot, index].map(a => a.buffer));
}

export function* quads(mesh, pick, THREE) {
  const g = mesh.geometry, p = g.attributes.position, t = g.attributes.uv, ix = g.index, map = mesh.material.map, out = [];
  if (!ix || !t || !map) return out;
  map.updateMatrix?.();
  const e = map.matrix.elements, uvOf = k => [e[0] * t.getX(k) + e[3] * t.getY(k) + e[6], e[1] * t.getX(k) + e[4] * t.getY(k) + e[7]];
  for (let i = 0, step = 0; i + 5 < ix.count; i += 3) {
    if (step++ % 64 === 0) yield;
    const v = [...new Set([0, 1, 2, 3, 4, 5].map(k => ix.getX(i + k)))];
    if (v.length !== 4) continue;
    i += 3;
    const uv = v.map(uvOf), mean = a => uv.reduce((s, q) => s + q[a], 0) / 4;
    const text = pick(mean(0), mean(1), uv);
    if (!text) continue;
    const P = v.map(k => new THREE.Vector3().fromBufferAttribute(p, k).applyMatrix4(mesh.matrixWorld));
    const c = P.reduce((s, q) => s.add(q), new THREE.Vector3()).multiplyScalar(.25);
    // Reading direction from the texture: from the two smaller u to the two larger ones.
    const order = uv.map((q, j) => [q[0], j]).sort((a, b) => a[0] - b[0]).map(q => P[q[1]]);
    const right = order[2].clone().add(order[3]).sub(order[0]).sub(order[1]).multiplyScalar(.5);
    right.y = 0;
    const w = right.length(), ys = P.map(q => q.y), h = Math.max(...ys) - Math.min(...ys);
    if (w < .5 || h < .2) continue;
    right.divideScalar(w);
    // Some rooms are painted mirrored, so the side they face comes from the triangle itself.
    const [A, B, C] = [0, 1, 2].map(k => P[v.indexOf(ix.getX(i - 3 + k))]), n = B.clone().sub(A).cross(C.clone().sub(A));
    if (n.x * -right.z + n.z * right.x < 0) right.negate();
    out.push({ c, right, out: new THREE.Vector3(-right.z, 0, right.x), w, h, text, at: v[0], u: mean(0), v: mean(1) });
  }
  return out;
}

const VERTEX = `#include <begin_vertex>
  vCell = aCell; vSpot = aSpot;
  vec3 ray = (modelMatrix * vec4(transformed, 1.)).xyz - cameraPosition, face = vec3(-aRight.z, 0., aRight.x);
  vLook = vec3(dot(ray, aRight), ray.y, dot(ray, face));`;
const LETTER = `#include <common>
uniform sampler2D uNames;
varying vec4 vCell;
varying vec4 vSpot;
varying vec3 vLook;
float letter(vec2 q, vec2 dx, vec2 dy) {
  vec2 uv = q / vSpot.zw;
  if (abs(uv.x) > .5 || abs(uv.y) > .5) return 0.;
  return textureGrad(uNames, vCell.xy + vec2(uv.x + .5, .5 - uv.y) * vCell.zw, dx, dy).r;
}`;
const BOARD = `#include <map_fragment>
  // vSpot: metres from the centre of the plate, then plate size. The sides of the box carry zero cell width.
  float lit = 0.;
  diffuseColor.rgb = vec3(.028, .036, .047);
  if (vCell.z > 0.) {
    vec2 cell = vCell.zw / vSpot.zw * vec2(1., -1.), dx = dFdx(vSpot.xy) * cell, dy = dFdy(vSpot.xy) * cell;
    vec2 pace = clamp(vLook.xy / max(.12, -vLook.z), -2.2, 2.2) * .0065, q = vSpot.xy;
    float front = smoothstep(.36, .64, letter(q, dx, dy)), side = 0., deep = 0.;
    for (int i = 0; i < 6; i++) {
      q += pace;
      float hit = smoothstep(.36, .64, letter(q, dx, dy)) * (1. - side);
      deep += hit * float(i) / 6.;
      side += hit;
    }
    // The letters keep daylight off the board just below them.
    float shade = letter(q + vec2(.012, .035), dx, dy);
    float rim = min(vSpot.z * .5 - abs(vSpot.x), vSpot.w * .5 - abs(vSpot.y));
    diffuseColor.rgb = mix(vec3(.034, .046, .06) * (1. + .5 * vSpot.y / vSpot.w), vec3(.3, .31, .32), 1. - smoothstep(.018, .024 + fwidth(rim), rim));
    diffuseColor.rgb *= 1. - .55 * shade;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.33, .32, .3) * (1. - .5 * deep), side);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8, .77, .7), front);
    lit = front + .16 * side * (1. - front);
  }`;

export function createHeroSigns(scene, THREE) {
  let mesh = null, ctx = null, shown = null, key = '', dead = false, lamp = null, job = null, raf = 0;
  const soiled = new WeakMap(), found = new WeakMap(), bays = new WeakMap(), names = { value: null };
  // budget: milliseconds of work per frame. longest and total: what the last job took.
  const stats = globalThis.__heroSigns = { signs: 0, windows: 0, budget: 1, longest: 0, total: 0, busy: false };
  const material = new THREE.MeshStandardMaterial({ roughness: .42, metalness: .1, emissive: 0xffffff });
  material.customProgramCacheKey = () => 'hero-signs-1';
  material.onBeforeCompile = shader => {
    shader.uniforms.uNames = names;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aCell;\nattribute vec4 aSpot;\nattribute vec3 aRight;\nvarying vec4 vCell;\nvarying vec4 vSpot;\nvarying vec3 vLook;')
      .replace('#include <begin_vertex>', VERTEX);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', LETTER)
      .replace('#include <map_fragment>', BOARD)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= diffuseColor.rgb * lit;');
  };
  const blocks = () => {
    const out = [];
    for (const near of scene.getObjectByName('seoul-hero-landmarks')?.children || []) {
      const labels = LABELS[near.name.replace('lm-near-', '')];
      if (!labels || !near.visible) continue;
      const parts = {};
      near.traverse(o => { if (o.isMesh && o.material?.name) parts[o.material.name] ||= o; });
      if (parts['Recessed lights']) out.push([parts['Recessed lights'], labels, parts['Sky glazing'], parts['Window frames'], parts.Masonry]);
    }
    return out;
  };
  const clear = () => { mesh?.removeFromParent(); mesh?.geometry.dispose(); names.value?.dispose(); mesh = names.value = shown = null; };

  // Pixels of the names, one name per step, and only of the part of the cell that has letters on it.
  // A name that the signs on show already carry is not drawn again.
  function* write(texts) {
    if (!ctx) {
      const canvas = document.createElement('canvas'); canvas.width = CELL_W; canvas.height = CELL_H;
      ctx = canvas.getContext('2d', { willReadFrequently: true });
    }
    const widths = [], cells = [], kept = [];
    for (const [i, text] of texts.entries()) {
      const to = cellAt(i), had = shown?.cells.get(text);
      if (had) { widths.push(had.wide); kept.push([had.at, to]); continue; }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, CELL_W, CELL_H);
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `700 74px ${FONT}`;
      const wide = ctx.measureText(text).width;
      yield; // the first measure loads the font
      ctx.translate(CELL_W / 2, CELL_H / 2 + 3);
      ctx.scale(Math.min(1, (CELL_W - 36) / wide), 1);
      ctx.fillText(text, 0, 0);
      const half = Math.min(CELL_W / 2, Math.ceil(wide / 2) + 18), x = CELL_W / 2 - half;
      cells.push([to + x, half * 2, ctx.getImageData(x, 0, half * 2, CELL_H).data]);
      widths.push(Math.min(CELL_W, wide + 36));
      yield;
    }
    return { widths, cells, kept };
  }

  // Flat sided boxes on the walls. The helper worker makes the picture and the mesh from plain numbers.
  function* draw(list, open, again = false) {
    const texts = [...new Set(list.map(s => s.text))].slice(0, COLS * ROWS), { widths, cells, kept } = yield* write(texts);
    const H = Math.max(1, Math.ceil(texts.length / COLS)) * CELL_H, origin = (list[0] || open[0]).c, rows = [];
    // Centre, right and outward directions, place on the wall, half width and height, depth. Only signs carry a face with letters.
    const box = ({ c, right: r, out }, x, y, hw, hh, B, face = [0, 0, 0, 0]) => rows.push(c.x - origin.x, c.y - origin.y, c.z - origin.z, r.x, r.z, out.x, out.z, x, y, hw, hh, B, ...face);
    for (const q of open) for (const [x, y, hw, hh] of bars(q)) box(q, x, y, hw, hh, .08);
    yield;
    for (const s of list) {
      const i = texts.indexOf(s.text);
      if (i < 0) continue;
      // Show a part of the cell with the shape of the plate, so letters keep their proportions.
      const full = CELL_H * s.w / s.h, across = Math.min(CELL_W, Math.max(widths[i], full)), high = CELL_H * Math.min(1, across / full);
      const u = ((i % COLS + .5) * CELL_W - across / 2) / W, v = ((Math.floor(i / COLS) + .5) * CELL_H - high / 2) / H;
      box(s, 0, 0, s.w / 2, s.h / 2, BOX, [u, v, across / W, high / H]);
    }
    const boxes = new Float64Array(rows);
    let made = null, lost = null;
    aside(import.meta.url, 'signArrays', [H, cells, boxes], [boxes.buffer, ...cells.map(c => c[2].buffer)]).then(m => { made = m; }, e => { lost = e; });
    while (!made && !lost) yield WAIT;
    if (lost) { // a worker that died took the pixels along: the second time the job runs on the page
      if (again) throw lost;
      return yield* draw(list, open, true);
    }
    const { ink, pos, nor, rt, cell, spot, index } = made;
    for (const [from, to] of kept) for (let y = 0; y < CELL_H; y++) ink.set(shown.ink.subarray(from + y * W, from + y * W + CELL_W), to + y * W);
    const texture = new THREE.DataTexture(ink, W, H, THREE.RedFormat);
    texture.magFilter = THREE.LinearFilter; texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true; texture.anisotropy = 8; texture.needsUpdate = true;
    const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.BufferAttribute(a, n);
    g.setAttribute('position', F(pos, 3)); g.setAttribute('normal', F(nor, 3));
    g.setAttribute('aCell', F(cell, 4)); g.setAttribute('aSpot', F(spot, 4)); g.setAttribute('aRight', F(rt, 3)); g.setIndex(F(index, 1));
    g.computeBoundingSphere();
    // The old signs stay until the new ones are complete.
    clear();
    names.value = texture;
    shown = { ink, cells: new Map(texts.map((t, i) => [t, { at: cellAt(i), wide: widths[i] }])) };
    mesh = new THREE.Mesh(g, material);
    mesh.name = 'hero-signs'; mesh.position.copy(origin); mesh.receiveShadow = true;
    // Same night schedule as the plates underneath.
    mesh.onBeforeRender = () => { if (lamp) material.emissiveIntensity = lamp.emissiveIntensity; };
    scene.add(mesh);
  }

  // A block is measured once and again only after it has moved.
  function* measured(mesh, steps, frames) {
    const at = mesh.matrixWorld.elements.join(), rest = globalThis.__koopRest, whole = () => !rest || rest.whole(mesh.geometry) && (!frames || rest.whole(frames.geometry));
    if (found.get(mesh)?.at !== at) {
      let list;
      do { while (!whole()) yield WAIT; list = yield* steps(); } while (!whole()); // the numbers are away for a moment after a lost graphics context
      found.set(mesh, { at, list });
    }
    return found.get(mesh).list;
  }

  function* build(near) {
    const list = [], open = [];
    for (const [o, labels, glass, frames] of near) {
      list.push(...yield* measured(o, () => plateSteps(o, labels, THREE)));
      if (glass) open.push(...yield* measured(glass, () => windowSteps(glass, frames, THREE), frames));
    }
    if (list.length || open.length) yield* draw(list, open); else clear();
    stats.signs = list.length; stats.windows = open.length;
  }

  // Everything that needs the ground below a block, once that lies still.
  function* settle([, , glass, , wall], ground) {
    yield* soilSteps(wall, ground, THREE);
    if (!glass) return;
    const rest = globalThis.__koopRest, whole = () => !rest || rest.whole(glass.geometry);
    let list;
    do { while (!whole()) yield WAIT; list = yield* baySteps(glass, ground, THREE); } while (!whole());
    list.stamp = ++stamp;
    bays.set(glass, list);
  }

  // Hands the lit bays to the lamps, again only when a block, its ground or the hour changed something.
  let shining = null, last = '', stamp = 0;
  function shine(near) {
    const lights = globalThis.__game?.streetlights, rates = globalThis.__game?.streamer?.windowRates;
    if (!lights || !rates) return;
    const lists = near.map(q => bays.get(q[2])).filter(Boolean), now = rates.join() + lists.map(l => l.stamp).join();
    if (lights === shining && now === last) return;
    shining = lights; last = now;
    (lights.areaFronts ||= new Map()).set(FRONTS, litBays(lists.flat(), rates));
  }

  // Runs a job for a short time in every frame.
  function start(steps, done) {
    job = steps; stats.busy = true; stats.longest = stats.total = 0;
    const run = () => {
      if (dead) return;
      const t0 = performance.now();
      let r;
      try { do { r = steps.next(); if (r.value === WAIT) break; } while (!r.done && performance.now() - t0 < stats.budget); }
      catch (e) { console.warn('hero signs', e); clearInterval(timer); r = { done: true }; }
      const ms = performance.now() - t0;
      stats.total += ms; stats.longest = Math.max(stats.longest, ms);
      if (!r.done) { raf = nextTurn(run); return; }
      job = null; stats.busy = false;
      done();
    };
    raf = nextTurn(run);
  }

  const tick = () => {
    if (dead || job) return;
    const cam = globalThis.__game?.camera?.position;
    const near = blocks().filter(([o]) => {
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      const c = o.geometry.boundingSphere.center.clone().applyMatrix4(o.matrixWorld);
      return !cam || Math.hypot(c.x - cam.x, c.z - cam.z) < RANGE;
    });
    // One block at a time, and again when its ground tile settles at another height.
    const ground = globalThis.__game?.heightAt, block = ground && near.find(q => q[4] && soiled.get(q[4]) !== q[4].matrixWorld.elements[13]);
    lamp = near[0]?.[0].material || null;
    const next = near.map(([o]) => o.uuid).sort().join();
    if (next !== key) start(build(near), () => { key = next; });
    else if (block) { const y = block[4].matrixWorld.elements[13]; start(settle(block, ground), () => { soiled.set(block[4], y); }); }
    else shine(near);
  };
  const timer = setInterval(tick, 1000);
  return { tick, dispose() { dead = true; clearInterval(timer); dropTurn(raf); shining?.areaFronts?.delete(FRONTS); clear(); material.dispose(); } };
}
