// Building name signs on the modelled Gangnam-daero blocks (models/heroes/gangnam-*.glb).
// Their names were painted about 20 pixels high in a shared 1024 px atlas and turned
// into a blur from the pavement. This redraws the same names at 80 pixels on a shallow box
// in front of each old plate, with letters that stand about 4 cm off the board.
// The letter depth is traced in the shader, so all signs together cost one draw call.
// Names and plate cells: LABELS in scripts/blender/station_gangnam_*.py, in atlas order.
// Letter depth, box depth and board colour are estimates.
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
const CELL_W = 512, CELL_H = 96, COLS = 2, ROWS = 21, W = CELL_W * COLS, H = 2048;
export const RANGE = 260, BOX = .07;
const FONT = '"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';

// Index of the painted name under an atlas coordinate, or -1. Two columns of 22 px plates from (512, 768).
export function labelAt(u, v, count) {
  const x = u * 1024 - 512, y = v * 1024 - 768;
  if (x < 0 || x >= 256 || y < 0) return -1;
  const i = Math.floor(y / 22) * 2 + Math.floor(x / 128);
  return i < count ? i : -1;
}

// Every name plate of one block: centre, right and outward directions, width and height in metres.
export const plates = (mesh, labels, THREE) => quads(mesh, (u, v) => labels[labelAt(u, v, labels.length)], THREE);

// Painted rooms behind upper windows sit in the lower left half of the atlas.
const rooms = (mesh, THREE) => quads(mesh, (u, v) => u < .5 && v > .625 && 'room', THREE).filter(q => q.w > 2.4 && q.w < 18 && q.h > 1.2 && q.h < 5);

// Rooms that the model left as one bare sheet of glass, without a bar across it.
export function bareWindows(mesh, frames, THREE) {
  const list = rooms(mesh, THREE);
  if (!frames || !list.length) return list;
  const p = frames.geometry.attributes.position, v = new THREE.Vector3(), cells = new Map(), key = (x, z) => Math.floor(x / 4) + ',' + Math.floor(z / 4);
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
  const m = frames.matrixWorld, ix = frames.geometry.index, n = ix ? ix.count : p.count;
  for (let i = 0; i < n; i += 3) {
    let x = 0, z = 0, low = Infinity, high = -Infinity;
    for (let k = i; k < i + 3; k++) {
      v.fromBufferAttribute(p, ix ? ix.getX(k) : k).applyMatrix4(m);
      x += v.x / 3; z += v.z / 3; low = Math.min(low, v.y); high = Math.max(high, v.y);
    }
    for (const q of cells.get(key(x, z)) || []) {
      if (Math.min(high, q.c.y + q.h / 2) - Math.max(low, q.c.y - q.h / 2) < q.h * .6) continue;
      const a = x - q.c.x, b = z - q.c.z;
      if (Math.abs(a * q.right.x + b * q.right.z) < q.w / 2 - .2 && Math.abs(a * q.out.x + b * q.out.z) < .4) q.barred = true;
    }
  }
  return list.filter(q => !q.barred);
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
export function soilWalls(mesh, heightAt, THREE) {
  const g = mesh.geometry, p = g.attributes.position, m = mesh.matrixWorld, v = new THREE.Vector3(), seen = new Map();
  const out = g.attributes.aSoil || new THREE.BufferAttribute(new Float32Array(p.count), 1);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(m);
    const k = Math.round(v.x * 4) + ',' + Math.round(v.z * 4);
    if (!seen.has(k)) seen.set(k, heightAt(v.x, v.z));
    out.setX(i, 100 - v.y + seen.get(k));
  }
  out.needsUpdate = true;
  g.setAttribute('aSoil', out);
}

function quads(mesh, pick, THREE) {
  const g = mesh.geometry, p = g.attributes.position, t = g.attributes.uv, ix = g.index, map = mesh.material.map, out = [];
  if (!ix || !t || !map) return out;
  map.updateMatrix?.();
  const e = map.matrix.elements, uvOf = k => [e[0] * t.getX(k) + e[3] * t.getY(k) + e[6], e[1] * t.getX(k) + e[4] * t.getY(k) + e[7]];
  for (let i = 0; i + 5 < ix.count; i += 3) {
    const v = [...new Set([0, 1, 2, 3, 4, 5].map(k => ix.getX(i + k)))];
    if (v.length !== 4) continue;
    i += 3;
    const uv = v.map(uvOf), mean = a => uv.reduce((s, q) => s + q[a], 0) / 4;
    const text = pick(mean(0), mean(1));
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
    out.push({ c, right, out: new THREE.Vector3(-right.z, 0, right.x), w, h, text });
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
  let mesh = null, canvas = null, texture = null, key = '', dead = false, lamp = null;
  const soiled = new WeakMap();
  const material = new THREE.MeshStandardMaterial({ roughness: .42, metalness: .1, emissive: 0xffffff });
  material.customProgramCacheKey = () => 'hero-signs-1';
  material.onBeforeCompile = shader => {
    shader.uniforms.uNames = { value: texture };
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
  const clear = () => { if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh = null; } };

  function write(texts) {
    if (!canvas) {
      canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
      texture = new THREE.CanvasTexture(canvas);
      texture.anisotropy = 8; texture.flipY = false;
    }
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `700 74px ${FONT}`;
    texture.needsUpdate = true;
    return texts.map((text, i) => {
      const wide = ctx.measureText(text).width;
      ctx.save();
      ctx.translate((i % COLS + .5) * CELL_W, (Math.floor(i / COLS) + .5) * CELL_H + 3);
      ctx.scale(Math.min(1, (CELL_W - 36) / wide), 1);
      ctx.fillText(text, 0, 0);
      ctx.restore();
      return Math.min(CELL_W, wide + 36);
    });
  }

  function draw(list, open) {
    const texts = [...new Set(list.map(s => s.text))].slice(0, COLS * ROWS), widths = write(texts);
    const pos = [], nor = [], cell = [], spot = [], rt = [], index = [], origin = (list[0] || open[0]).c;
    // Flat sided box on the wall: centre, half width and height, depth. Only signs carry a face with letters.
    const up = new THREE.Vector3(0, 1, 0), down = new THREE.Vector3(0, -1, 0);
    const box = (s, x, y, hw, hh, B, face) => {
      const left = s.right.clone().negate();
      for (const [n, corners] of [
        [s.out, [[-1, -1, B], [1, -1, B], [1, 1, B], [-1, 1, B]]],
        [s.right, [[1, -1, B], [1, -1, 0], [1, 1, 0], [1, 1, B]]],
        [left, [[-1, -1, 0], [-1, -1, B], [-1, 1, B], [-1, 1, 0]]],
        [up, [[-1, 1, B], [1, 1, B], [1, 1, 0], [-1, 1, 0]]],
        [down, [[-1, -1, 0], [1, -1, 0], [1, -1, B], [-1, -1, B]]],
      ]) {
        const o = pos.length / 3, [u, v, across, high] = n === s.out && face || [0, 0, 0, 0];
        for (const [a, b, d] of corners) {
          const q = s.c.clone().sub(origin).addScaledVector(s.right, x + a * hw).addScaledVector(up, y + b * hh).addScaledVector(s.out, d);
          pos.push(q.x, q.y, q.z); nor.push(n.x, n.y, n.z); rt.push(s.right.x, 0, s.right.z);
          cell.push(u, v, across, high); spot.push(a * hw, b * hh, hw * 2, hh * 2);
        }
        index.push(o, o + 1, o + 2, o, o + 2, o + 3);
      }
    };
    for (const q of open) for (const [x, y, hw, hh] of bars(q)) box(q, x, y, hw, hh, .08);
    for (const s of list) {
      const i = texts.indexOf(s.text);
      if (i < 0) continue;
      // Show a part of the cell with the shape of the plate, so letters keep their proportions.
      const full = CELL_H * s.w / s.h, across = Math.min(CELL_W, Math.max(widths[i], full)), high = CELL_H * Math.min(1, across / full);
      const u = ((i % COLS + .5) * CELL_W - across / 2) / W, v = ((Math.floor(i / COLS) + .5) * CELL_H - high / 2) / H;
      box(s, 0, 0, s.w / 2, s.h / 2, BOX, [u, v, across / W, high / H]);
    }
    const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', F(pos, 3)); g.setAttribute('normal', F(nor, 3));
    g.setAttribute('aCell', F(cell, 4)); g.setAttribute('aSpot', F(spot, 4)); g.setAttribute('aRight', F(rt, 3)); g.setIndex(index);
    mesh = new THREE.Mesh(g, material);
    mesh.name = 'hero-signs'; mesh.position.copy(origin); mesh.receiveShadow = true;
    // Same night schedule as the plates underneath.
    mesh.onBeforeRender = () => { if (lamp) material.emissiveIntensity = lamp.emissiveIntensity; };
    scene.add(mesh);
  }

  const tick = () => {
    if (dead) return;
    const cam = globalThis.__game?.camera?.position;
    const near = blocks().filter(([o]) => {
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      const c = o.geometry.boundingSphere.center.clone().applyMatrix4(o.matrixWorld);
      return !cam || Math.hypot(c.x - cam.x, c.z - cam.z) < RANGE;
    });
    // One block per tick, and again when its ground tile settles at another height.
    const ground = globalThis.__game?.heightAt, wall = ground && near.map(q => q[4]).find(o => o && soiled.get(o) !== o.matrixWorld.elements[13]);
    if (wall) { soiled.set(wall, wall.matrixWorld.elements[13]); soilWalls(wall, ground, THREE); }
    lamp = near[0]?.[0].material || null;
    const next = near.map(([o]) => o.uuid).sort().join();
    if (next === key) return;
    key = next;
    clear();
    const list = near.flatMap(([o, labels]) => plates(o, labels, THREE));
    const open = near.flatMap(([, , glass, frames]) => glass ? bareWindows(glass, frames, THREE) : []);
    globalThis.__heroSigns = { signs: list.length, windows: open.length };
    if (list.length || open.length) draw(list, open);
  };
  const timer = setInterval(tick, 1000);
  return { tick, dispose() { dead = true; clearInterval(timer); clear(); texture?.dispose(); material.dispose(); } };
}
