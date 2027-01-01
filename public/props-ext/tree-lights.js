// Winter tree lights (가로수 조명): from late autumn to February many Seoul districts wrap the street trees of their shopping streets in
//   strings of small LEDs that come on at dusk, so a December evening street glows along the trees. This lights those trees.
//   When: 15 November to the end of February (KST date on the news clock), from dusk (the street lights' glow) to 01:00.
//   Which trees: street trees (streamer.boulevardTrees) with at least 4 real shops (streamer.shopsAt) within 25 m, on about half of
//   the shopping streets (one choice per 150 m block, warm white or cool white strings per block). Which streets light up, the
//   colours and the dates are estimates: districts announce them each year, there is no data set.
//   Drawing: one Points mesh (+1 draw call, only on lit evenings within 300 m; not on the phone low tier). Strings: a spiral up the
//   trunk, eight main branches with a fork each, and twig tips over the crown (220 lights a tree). Out of the main bundle (public/props-ext, loaded by sign-extras.js).
import { kstMD } from './winter-festa.js';
import { every } from './season-tick.js';

const R = 300, MAXT = 160, PER = 220;
const forceLow = new URLSearchParams(globalThis.location?.search).get('lowspec') === '1';
const forced = new URLSearchParams(globalThis.location?.search).get('treelights');
export const hash = (a, b) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const inSeason = md => md >= '1115' || md <= '0229';
export const lightsOn = (glow, hour) => glow > .3 && !(hour >= 1 && hour < 12);
// the block decides: does this shopping street light its trees, and in which colour (0 warm, 1 cool)
export const blockLit = (x, z) => { const a = Math.floor(x / 150), b = Math.floor(z / 150); return hash(a, b * 31 + 7) < .5 ? (hash(a, b * 31 + 8) < .7 ? 0 : 1) : -1; };
// light positions for one tree of height h at the origin (y up from the trunk base): [x, y, z] * PER
export function treeString(h, rot, seed) {
  const out = [], base = h * .36, top = h * .8;
  for (let i = 0; i < 40; i++) {
    const t = i / 39, a = rot + t * Math.PI * 2 * 3.5, y = 1.1 + (base - 1.1) * t, r = .2 + .05 * t;
    out.push([Math.cos(a) * r, y, Math.sin(a) * r]);
  }
  // eight main branches, each with a fork two thirds out
  for (let b = 0; b < 8; b++) {
    const a = rot + b * Math.PI * 2 / 8 + (hash(seed, b) - .5) * .5, reach = h * (.2 + .12 * hash(seed, b + 9)), rise = top - base;
    for (let i = 0; i < 12; i++) {
      const t = (i + 1) / 12, r = reach * t, y = base + rise * Math.pow(t, .7) - .25 * t * t;
      out.push([Math.cos(a) * r, y, Math.sin(a) * r]);
    }
    const f = a + (hash(seed, b + 20) < .5 ? .5 : -.5);
    for (let i = 0; i < 6; i++) {
      const t = (i + 1) / 6, r = reach * (.65 + .4 * t), y = base + rise * (.75 + .2 * t);
      out.push([Math.cos(a) * reach * .65 + Math.cos(f) * (r - reach * .65), y, Math.sin(a) * reach * .65 + Math.sin(f) * (r - reach * .65)]);
    }
  }
  // twig tips scattered over the crown shell
  while (out.length < PER) {
    const k = out.length, u = hash(seed + k, 31) * Math.PI * 2, v = hash(seed + k, 32), r = h * .3 * Math.sqrt(1 - v * v);
    out.push([Math.cos(u) * r, base + (top - base) * (.4 + .6 * v), Math.sin(u) * r]);
  }
  return out;
}

function dotTexture(THREE) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 32;
  const x = cv.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(cv);
}

export function createTreeLights({ THREE }, scene) {
  const G = () => globalThis.__game, shopsOf = new Map();
  let pts = null, lamp = null, key = '', dead = 0, busy = 0;
  let P = null, C = null;
  const WARM = [1, .78, .45], COOL = [.85, .9, 1];
  const on = g => {
    if (forced != null) return forced !== '0';
    if (forceLow || g.mobile?.lowSpecActive) return false;
    lamp ||= scene.getObjectByName?.('streetlight-pools') || null;
    const glow = lamp?.material?.uniforms?.uGlow?.value || 0, h = ((g.hour ?? 12) % 24 + 24) % 24;
    return inSeason(kstMD(g.news?.now?.() ?? Date.now())) && lightsOn(glow, h);
  };
  function make() {
    const geo = new THREE.BufferGeometry();
    // write straight into the attribute arrays (Float32BufferAttribute copies what it is given)
    geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(MAXT * PER * 3), 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(MAXT * PER * 3), 3));
    P = geo.attributes.position.array; C = geo.attributes.color.array;
    const mat = new THREE.PointsMaterial({ size: .2, sizeAttenuation: true, vertexColors: true, map: dotTexture(THREE), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    pts = new THREE.Points(geo, mat); pts.name = 'tree-lights'; pts.frustumCulled = false; pts.renderOrder = 2;
  }
  async function shops(tx, tz) {
    const k = tx + ',' + tz;
    if (!shopsOf.has(k) && shopsOf.size > 63) shopsOf.delete(shopsOf.keys().next().value);
    if (!shopsOf.has(k)) shopsOf.set(k, Promise.resolve(G().streamer.shopsAt?.(tx, tz)).then(r => r || [], () => []));
    return shopsOf.get(k);
  }
  async function rebuild(px, pz) {
    const g = G();
    if (!on(g)) { if (pts?.parent) pts.removeFromParent(); scene.userData.treeLights = { on: false }; return; }
    if (!pts) make();
    const T = (g.streamer.boulevardTrees || []).filter(t => (t.x - px) ** 2 + (t.z - pz) ** 2 < R * R);
    let n = 0, lit = 0;
    for (const t of T) {
      if (lit >= MAXT) break;
      const col = blockLit(t.x, t.z);
      if (col < 0) continue;
      const S = await shops(Math.floor(t.x / 500), Math.floor(t.z / 500));
      if (dead) return;
      let c = 0;
      for (const s of S) if ((s[0] - t.x) ** 2 + (s[1] - t.z) ** 2 < 625 && ++c >= 4) break;
      if (c < 4) continue;
      const rgb = col ? COOL : WARM, seed = Math.round(t.x * 4) * 7919 + Math.round(t.z * 4);
      for (const [x, y, z] of treeString(t.h || 8, t.rot || 0, seed)) {
        P[n * 3] = t.x + x; P[n * 3 + 1] = t.y + y; P[n * 3 + 2] = t.z + z;
        const f = .85 + .3 * hash(seed + n, 3);
        C[n * 3] = rgb[0] * f; C[n * 3 + 1] = rgb[1] * f; C[n * 3 + 2] = rgb[2] * f; n++;
      }
      lit++;
    }
    const geo = pts.geometry;
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.setDrawRange(0, n);
    if (n && !pts.parent) scene.add(pts); else if (!n && pts.parent) pts.removeFromParent();
    scene.userData.treeLights = { on: true, trees: lit, points: n };
  }
  const tick = every(1000, () => {
    if (dead || busy) return;
    const g = G(), Pp = g?.st?.pos, sr = g?.streamer;
    if (!Pp || !sr?.boulevardTrees) return;
    const k = Math.round(Pp.x / 60) + ',' + Math.round(Pp.z / 60) + ',' + (sr.boulevardTrees.length) + ',' + on(g);
    if (k === key) return;
    key = k; busy = 1;
    rebuild(Pp.x, Pp.z).finally(() => { busy = 0; });
  });
  return {
    get count() { return pts?.geometry.drawRange.count || 0; },
    dispose() { dead = 1; tick(); if (pts) { pts.removeFromParent(); pts.geometry.dispose(); pts.material.map?.dispose(); pts.material.dispose(); } },
  };
}
