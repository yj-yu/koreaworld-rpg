// 공용 간판 글리프 아틀라스 (모든 청크,모든 간판이 텍스처 1장 + 재질 1개를 공유)
// - 청크마다 간판 캔버스(3072x1152 RGBA, 14MB)를 굽던 방식을 대체합니다.
// - 글자 1개 = 64x64 R8 칸 1개. 처음 보는 글자만 그려서 넣고, 같은 글자는 서울 전역에서 재사용합니다.
// - 4096x1024 R8(4MB)로 시작해 글자 256개가 늘 때마다 1MB씩 키웁니다. 글꼴이 14종이므로 signs.js의 FACE_ROOM이 글자 수를 묶습니다.
// - 칸 0 중심의 흰색으로 판넬과 레일도 같은 재질로 그립니다(청크당 Draw Call 1).
import * as THREE from './three-ns.js';
import { DataTexture, RedFormat, UnsignedByteType, LinearMipmapLinearFilter } from 'three';

export const GLYPH_CELL = 64;
const INK = 50;
const COLS = 64, W = COLS * GLYPH_CELL, MAX_ROWS = 64, SLICE = 8, STRIP = 16, SPARE = 160;
const FONT_FAM = '"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';

// Extra faces of the shop signs, `look.faces.files` in public/data/sign-brands.json. A letter of face n has the key '\x01'..'\x0f' + letter.
export const loadSignFaces = (files, assetUrl) => Promise.all((globalThis.FontFace ? files || [] : []).map((f, i) =>
  new FontFace('sg' + (i + 1), `url(${assetUrl(`data/sign-fonts/${f}.woff2`)})`, { weight: '700' }).load().then(x => document.fonts.add(x)).catch(() => {})));

let atlas = null;
// Plain letters that face 9 (bold gothic) holds share its cells: one drawing for both, and the same letters on every computer.
let base = '';
export const setBaseFace = set => { base = set || ''; };

function makeAtlas() {
  // Keep letter advances, word widths and all UVs on the same 64-unit grid.
  // Only the backing pixels change on phones. At 4096 cells this saves
  // 7 MiB in the page and another 9.3 MiB on the GPU including mipmaps.
  // An active phone controller knows when the player has chosen high quality.
  // Before it starts, use the touch setting and respect that saved choice too.
  const q = new URLSearchParams(globalThis.location?.search), mobile = globalThis.__game?.mobile;
  let small = !!(globalThis.__koopLite || mobile?.lowSpecActive || q.get('lowspec') === '1');
  if (!small && !mobile?.enabled && (q.get('touch') === '1' || q.get('touch') !== '0' && globalThis.matchMedia?.('(pointer: coarse)').matches)) {
    small = true;
    try { small = JSON.parse(localStorage.getItem('seoulworld.ui.v1'))?.q !== 'high'; } catch {}
  }
  const px = small ? 48 : GLYPH_CELL, width = COLS * px, stride = width * px;
  let rows = 16, data = new Uint8Array(rows * stride);
  const map = new Map(), adv = [1];
  let next = 1, dirty = true, cv = null, g = null, sent = 0, queued = 0;
  // A tile of shop signs takes its letters by lease() and gives them back when its mesh is gone. Everyone else's stay for good (Infinity).
  // Only a full sheet hands out cells again, so coming back to a street costs no drawing. Words lie over four cells and are kept apart.
  const uses = [], keys = [], free = new Set(), free4 = new Set(); // oldest first
  let redrawn = [], now = false; // used again and painted, not yet on the graphics card. now: a mesh shows them next
  const shelf = s => keys[s]?.[0].startsWith('w:') ? free4 : free;
  const want = (s, n) => { if (!uses[s]) shelf(s).delete(s); uses[s] += n; return s; };
  const giveBack = s => { if (!--uses[s]) shelf(s).add(s); };
  const take = list => {
    const [s] = list;
    if (!s) return 0;
    list.delete(s);
    for (const k of keys[s] || []) map.delete(k);
    keys[s] = null;
    if (pend.length) pend = pend.filter(p => p[1] !== s && !(list === free4 && p[1] > s && p[1] < s + 4));
    return s;
  };
  const again = () => {
    const s = take(free);
    if (s) return s;
    const w = take(free4);
    if (w) for (let k = 1; k < 4; k++) { uses[w + k] = 0; free.add(w + k); }
    return w;
  };
  const tex = new DataTexture(data, width, rows * px, RedFormat, UnsignedByteType);
  // CPU view of the same bytes. Never bind it as a material texture.
  const source = new DataTexture(data, width, rows * px, RedFormat, UnsignedByteType);
  tex.generateMipmaps = true;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.flipY = false;
  tex.anisotropy = 4;
  // Leave a gutter. The first letter abuts this slot and the white patch
  // otherwise bleeds into it as a vertical line under multisampling.
  const pad = px / 4;
  for (let y = pad; y < px - pad; y++) data.fill(255, y * width + pad, y * width + px - pad);

  // One strip holds sixteen letters, so a batch of new letters costs one
  // readback instead of one per letter. Canvas state is set once at creation.
  const ensureCanvas = () => {
    if (g !== null) return g;
    try {
      cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(STRIP * px, px) : document.createElement('canvas');
      cv.width = STRIP * px; cv.height = px;
      g = cv.getContext('2d', { willReadFrequently: true }) || false;
      if (g && small) g.scale(px / GLYPH_CELL, px / GLYPH_CELL);
      if (g) { g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; }
    } catch { g = false; }
    return g;
  };

  let set = -1;
  // The letter to draw or measure, with its face set on the canvas.
  const use = t => {
    const f = t.length === 2 && t.charCodeAt(0) < 32 ? t.charCodeAt(0) : 0;
    if (f !== set) { set = f; g.font = `700 ${INK}px ${f ? `sg${f},` : ''}${FONT_FAM}`; }
    return f ? t[1] : t;
  };

  const grow = () => {
    paint();
    // Avoid twelve full copies and texture replacements in a busy district.
    const nr = rows + (small ? (rows < 32 ? 8 : 16) : 4), nd = new Uint8Array(nr * stride);
    nd.set(data);
    rows = nr; data = nd;
    tex.image = source.image = { data, width, height: rows * px };
    sent = 0; queued = next; redrawn = [];
    tex.dispose(); // 크기가 바뀌면 GPU 저장소를 새로 잡아야 합니다
    tex.needsUpdate = true;
    if (sharedMat) sharedMat.userData.uSgVScale.value = MAX_ROWS / rows;
  };

  // Letters wait here until flush() or grow(). Each one is clipped to its own
  // cell, just as when drawing on a separate canvas for each letter.
  let pend = [];
  // Rasterising a full strip takes several ms, so work with a deadline goes SLICE letters at a time.
  const paint = (until = Infinity) => {
    const c = ensureCanvas(), size = until < Infinity ? SLICE : STRIP;
    if (!c || !c.getImageData) pend = [];
    while (pend.length) {
      const todo = pend.splice(0, size), n = todo.length, sw = n * px;
      c.clearRect(0, 0, n * GLYPH_CELL, GLYPH_CELL);
      for (let k = 0; k < n;) {
        // 글꼴은 save 밖에서 정해야 restore 뒤에도 남는다
        const part = todo[k][2], ink = part === undefined ? use(todo[k][0]) : todo[k][0]; // part: cell of a line drawn over four of them
        if (part !== undefined) { set = -1; g.font = `700 ${todo[k][3]}px sg9,${FONT_FAM}`; }
        // A word occupies four consecutive cells. Draw the part of it
        // inside this slice once, keeping its origin across slice boundaries.
        const span = part === undefined ? 1 : Math.min(4 - part, n - k);
        c.save(); c.beginPath(); c.rect(k * GLYPH_CELL, 0, GLYPH_CELL * span, GLYPH_CELL); c.clip();
        c.fillText(ink, (part === undefined ? k + .5 : k + 2 - part) * GLYPH_CELL, GLYPH_CELL / 2 + 2);
        c.restore();
        k += span;
      }
      const img = c.getImageData(0, 0, sw, px).data;
      for (let k = 0; k < n; k++) {
        const slot = todo[k][1], ox = (slot % COLS) * px, oy = ((slot / COLS) | 0) * px;
        for (let y = 0; y < px; y++) {
          const row = (oy + y) * width + ox, src = (y * sw + k * px) * 4 + 3;
          for (let x = 0; x < px; x++) data[row + x] = img[src + x * 4];
        }
        if (slot < queued) redrawn.push(slot);
      }
      if (size < STRIP && performance.now() >= until) break;
    }
    return !pend.length;
  };

  function draw(ch, slot) {
    const c = ensureCanvas();
    if (!c) return 0.9;
    pend.push([ch, slot]);
    const m = c.measureText?.(use(ch));
    const isWide = ch.charCodeAt(ch.length - 1) > 0x2e80;
    // Pen units are the 50px type size. The quad includes both gutters.
    // Respect the larger bearing, including overhanging Latin glyphs.
    const w = Math.max(m?.width || 0, 2*(m?.actualBoundingBoxLeft || 0), 2*(m?.actualBoundingBoxRight || 0));
    return w > 0 ? Math.min(1.28, Math.max(.22, (w+2)/INK)) : (isWide ? .98 : .56);
  }

  const find = ch => {
    if (typeof ch !== 'string' || !ch || /^[\u0000-\u001f\u007f]$/.test(ch)) return 0;
    let s = map.get(ch);
    if (s !== undefined) return s;
    if (ch.length === 1 && ch !== ' ' && base.includes(ch)) { if (s = find('\t' + ch)) { map.set(ch, s); keys[s].push(ch); } return s; }
    if (next < rows * COLS || rows < MAX_ROWS) { if (next >= rows * COLS) grow(); s = next++; } else if (!(s = again())) return 0;
    uses[s] = 0; keys[s] = [ch];
    adv[s] = ch === ' ' ? .3 : draw(ch, s);
    if (ch === ' ' && s < queued) pend.push(['', s]);
    map.set(ch, s);
    dirty = true;
    return s;
  };
  const findWord = text => {
    const key = 'w:' + text;
    let e = map.get(key);
    if (e) return e;
    const c = ensureCanvas();
    let slot = next;
    while (slot % COLS > COLS - 4) slot++;
    if (slot + 4 > rows * COLS) {
      if (rows < MAX_ROWS) { grow(); while (slot % COLS > COLS - 4) slot++; next = slot + 4; } else if (!(slot = take(free4))) return null;
    } else next = slot + 4;
    set = -1; if (c) c.font = `700 ${INK - 4}px sg9,${FONT_FAM}`; // sg9: the bold gothic
    const w = c && c.measureText?.(text)?.width || text.length * 24, size = Math.min(INK - 4, (INK - 4) * 244 / w);
    for (let k = 0; k < 4; k++) if (c) pend.push([text, slot + k, k, size]);
    uses[slot] = 0; keys[slot] = [key];
    map.set(key, e = [slot, w * size / (INK - 4), size]);
    dirty = true;
    return e;
  };

  return {
    texture: tex,
    get rows() { return rows; },
    get count() { return next; },
    get room() { return MAX_ROWS * COLS - SPARE - next + free.size; }, // for recorded signs, with the cells of streets left behind
    // 글자 칸 번호(slot)와 진행폭(글자 크기 단위)을 돌려줍니다
    glyph(ch) { const s = find(ch); return s && want(s, Infinity); },
    // The same sheet for one tile: what it asks for stays until release(). lacks: how many letters of recorded signs had no room.
    lease() {
      const held = new Set(), lost = new Set(), all = this, hold = s => { if (s && !held.has(s)) { held.add(s); want(s, 1); } return s; };
      return {
        __proto__: all,
        glyph: ch => hold(find(ch)),
        word: text => { const e = findWord(text); if (e) hold(e[0]); return e; },
        run(chars) { const out = all.run(chars); if (out !== chars) out.forEach((c, i) => c !== chars[i] && !map.has(chars[i]) && lost.add(chars[i])); return out; },
        get lacks() { return lost.size; },
        release() { for (const s of held) giveBack(s); held.clear(); },
      };
    },
    // A line of a recorded sign. When the sheet is nearly full and has not all its letters, the whole line comes in the bold gothic, which most signs
    // share already: never two faces in one name. Chinese, Japanese and the pictures of trades stay, the gothic has none.
    run(chars) {
      let more = 0;
      for (const c of chars) if (c !== ' ' && !map.has(c)) more++;
      return !more || more <= this.room ? chars : chars.map(c => c.length === 2 && c[0] !== '\x07' && /[!-~가-힣]/.test(c[1]) ? '\t' + c[1] : c);
    },
    // A short line of plain letters over four cells of one row: one quad instead of one a letter. Returns [slot, width / height] or null.
    word(text) { const e = findWord(text); if (e) want(e[0], Infinity); return e; },
    wordUv(e, out) {
      this.uv(e[0], out);
      const mid = out[0] + 2 * GLYPH_CELL / W, half = Math.min(127, e[1] / 2 + 3) / W;
      out[0] = mid - half; out[2] = mid + half;
      return out;
    },
    has: ch => map.has(ch),
    adv: s => adv[s] ?? .9,
    // 칸의 UV 사각형 [u0, v0, u1, v1] (v는 아래->위)
    // v 는 최대 높이(64줄) 기준이라 아틀라스가 커져도 이미 구운 간판 UV가 그대로 맞습니다(셰이더가 uSgVScale로 보정)
    uv(s, out) {
      const H = MAX_ROWS * GLYPH_CELL, x = (s % COLS) * GLYPH_CELL, y = ((s / COLS) | 0) * GLYPH_CELL;
      out[0] = x / W; out[1] = y / H; out[2] = (x + GLYPH_CELL) / W; out[3] = (y + GLYPH_CELL) / H;
      return out;
    },
    // 칸 0(흰색) 중앙 UV
    solidUv(out) { out[0] = 32 / W; out[1] = 32 / (MAX_ROWS * GLYPH_CELL); return out; },
    // Paint waiting letters until the deadline. True once none wait.
    paint,
    // Measure (and paint) the letters a sign needs before it is baked. False when time ran out: call again next frame.
    // Every call gets at least one letter or slice further.
    ahead(chars, until) {
      for (const c of chars) {
        if (map.has(c)) { this.glyph(c); continue; }
        if (pend.length >= SLICE) { paint(0); if (performance.now() >= until) return false; }
        if (this.glyph(c) && performance.now() >= until) return false;
      }
      return true;
    },
    get vScale() { return MAX_ROWS / rows; },
    flush() {
      if (!dirty) return false;
      paint();
      dirty = false;
      queued = next; now = true;
      if (!sent) tex.needsUpdate = true;
      return true;
    },
    upload(renderer) {
      if (queued <= sent && !(now ? redrawn.length : redrawn.length >= COLS)) return;
      // Three updateRanges assumes RGBA. Copy just the rectangular strip
      // added since the last visible frame, using the R8 row stride.
      if (!sent) tex.source.dataReady = false;
      // An empty storage allocation and intermediate strips must not rebuild
      // the entire mip pyramid. The last copy does it once per visible batch.
      try {
        tex.mipmapsAutoUpdate = false;
        if (!sent) renderer.initTexture(tex);
        let start = sent;
        while (start < queued) {
          const col = start % COLS;
          const end = col ? Math.min(queued, start + COLS - col) : queued;
          const min = new THREE.Vector2(col * px, Math.floor(start / COLS) * px);
          const max = new THREE.Vector2(min.x + Math.min(end - start, COLS) * px, Math.ceil(end / COLS) * px);
          tex.mipmapsAutoUpdate = end === queued;
          renderer.copyTextureToTexture(source, tex, { min, max }, min);
          start = end;
        }
        sent = queued;
        // Cells used again lie anywhere: neighbours go together
        const todo = redrawn.sort((a, b) => a - b); redrawn = []; now = false;
        for (let i = 0, k; i < todo.length; i = k) {
          for (k = i + 1; k < todo.length && todo[k] <= todo[k - 1] + 1 && todo[k] % COLS; k++);
          const min = new THREE.Vector2(todo[i] % COLS * px, Math.floor(todo[i] / COLS) * px);
          tex.mipmapsAutoUpdate = k >= todo.length;
          renderer.copyTextureToTexture(source, tex, { min, max: new THREE.Vector2(min.x + (todo[k - 1] - todo[i] + 1) * px, min.y + px) }, min);
        }
      } finally {
        tex.mipmapsAutoUpdate = tex.source.dataReady = true;
      }
    },
    dispose() {
      tex.dispose();
      map.clear();
      pend = [];
      if (cv) { cv.width = cv.height = 0; cv = null; }
      g = null;
    },
  };
}

export function getSignAtlas() {
  return atlas ||= makeAtlas();
}

export function disposeSignAtlas() {
  if (atlas) { atlas.dispose(); atlas = null; }
  if (sharedMat) { partsMat?.dispose(); sharedMat.dispose(); sharedMat = partsMat = null; }
}

let finish;
export const setSignFinish = data => { finish = data; };
const SG_VERT = ['#include <common>\nattribute float aSgEm,aSgAge;\nvarying float vSgEm,vSgPh,vSgAge;varying vec2 vSgAt;\nuniform float uSgVScale;', '#include <begin_vertex>\nvSgAt=vec2(dot(position.xz,vec2(normal.z,-normal.x)),position.y);vSgEm=aSgEm;vSgAge=max(aSgAge,0.);vSgPh=fract(sin(dot(floor(position.xz*.25),vec2(12.9898,78.233)))*43758.5453);', '#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv.y*=uSgVScale;\n#endif'];
const SG_FRAG = '#include <common>\nvarying float vSgEm,vSgPh,vSgAge;varying vec2 vSgAt;\nuniform float uSgT;';

let sharedMat = null, partsMat = null;
// 서울 전체 간판 공용 재질 (setSignGlow 로 emissiveIntensity만 바꿉니다)
let glow; // the last value set, also when no sign was there yet
export const setSignGlow = v => { glow = v; for (const m of [sharedMat, partsMat]) if (m) m.emissiveIntensity = v; };
// parts: the same material for meshes drawn in parts (sign-view.js). Their shader reads the place of each part, and one material that
// went back and forth between both kinds would have its shader looked up again at every turn.
export function getSignMaterial(em = .08, parts = false) {
  if (parts) {
    if (partsMat) return partsMat;
    const plain = getSignMaterial(em), m = partsMat = plain.clone();
    m.userData = Object.defineProperty({ shared: true }, 'plain', { value: plain }); // not listed: clone() would write it out as text
    m.alphaToCoverage = plain.alphaToCoverage;
    for (const k of ['onBeforeCompile', 'customProgramCacheKey', 'onBeforeRender']) m[k] = plain[k];
    return m;
  }
  if (sharedMat) return sharedMat;
  const mat = new THREE.MeshStandardMaterial({
    map: getSignAtlas().texture,
    vertexColors: true,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: glow ?? em,
    roughness: .5,
    metalness: .15,
    alphaTest: .42,
  });
  const uSgVScale = { value: getSignAtlas().vScale };
  mat.userData.uSgVScale = uSgVScale;
  const uSgT = { value: 0 };
  mat.userData.uSgT = uSgT;
  mat.onBeforeCompile = s => {
    s.uniforms.uSgVScale = uSgVScale; s.uniforms.uSgT = uSgT;
    s.vertexShader = s.vertexShader.replace('#include <common>', SG_VERT[0]).replace('#include <begin_vertex>', SG_VERT[1]).replace('#include <uv_vertex>', SG_VERT[2]);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', SG_FRAG + (finish?.[0] || ''))
      .replace('#include <map_fragment>', finish?.[1] || 'diffuseColor.a*=texture2D(map,vMapUv).r;')
      .replace('#include <color_fragment>', finish ? '' : '#include <color_fragment>')
      .replace('#include <alphatest_fragment>', '#ifdef ALPHA_TO_COVERAGE\ndiffuseColor.a=smoothstep(.085,.865,diffuseColor.a);if(diffuseColor.a==0.)discard;\n#else\n#include <alphatest_fragment>\n#endif')
      .replace('#include <emissivemap_fragment>', finish?.[2] || 'totalEmissiveRadiance=vColor.rgb*vSgEm*emissive.r;');
  };
  mat.customProgramCacheKey = () => 'sgGlyph6';
  // A road legend can be the only sign in view. Flush on this material
  // so these signs never depend on a shop mesh being on screen.
  mat.onBeforeRender = tickSignTime;
  mat.userData.shared = true;
  return sharedMat = mat;
}
// 간판 재질 onBeforeRender: 공용 시간 uniform 갱신
export const tickSignTime = r => {
  if (!sharedMat) return;
  const u = sharedMat.userData;
  if (!u.started) {
    for (const m of [sharedMat, partsMat]) if (m) m.alphaToCoverage = !!r.getContextAttributes()?.antialias;
    u.started = true;
  }
  atlas.upload(r);
  u.uSgT.value = performance.now() * .001;
};
