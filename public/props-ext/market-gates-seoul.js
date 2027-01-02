// Seoul traditional market entrance gates (전통시장 입구 간판 문): two posts at the mouth of the market alley, a deep name beam across
//   it with the market's name on both faces, a roof plate and a shallow arch band. Same shape rules as the regional gates
//   (public/props/market-gates.js): posts 0.55 m square at the alley edge + 0.6 m (0.35 m if a building or road is there), beam
//   underside 5 m up, or just under the lower of the two roofs beside it when buildings line both sides (4.2 to 7.5 m), at most 9.5 m.
//   Which markets: public/data/market-gates-seoul.json (Overture place names ending in 시장, scripts/fetch-overture-markets.py).
//   Where the gates stand is estimated, not surveyed: the narrow ways (class 4 to 7, at most 8 m wide, no bridges) that pass within
//   60 m of the market point, at an end that meets a bigger road (class 1 to 4 and lower than the alley, or wider than 8 m), set
//   back along the alley by the big road's half width + 2.5 m, at most 150 m from the point, at least 3 real shops within 40 m (2 within 50 m if the spot is within 50 m of the point),
//   up to 3 gates per market 40 m apart, nearest to the market point first. Colours: one of four common schemes by market name (estimate).
//   Drawing: posts, beam, roof and arch in the shared street box pool (box-pool.js) + name plates from a canvas atlas of the names in
//   range (+1 draw call of its own within R). Posts are solid (collider extra). Name plates glow warm at night with the street lamps.
//   Out of the main bundle (public/props-ext, loaded by sign-extras.js).
import { restCanvas, redraw } from '../lib/canvas-rest.js';
import { isBldg, pip } from './alley-life.js';
import { boxPool } from './box-pool.js';
const R = 420, MAXB = 900, MAXT = 64, CELLS = 24, CW = 512, CH = 96;
export const nameHash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const lin = c => c.map(v => v ** 2.2);
// [beam, frame (posts, roof, arch), letters]
export const SCHEMES = [
  [lin([.1, .2, .45]), lin([.55, .14, .11]), [1, 1, 1]],
  [lin([.9, .9, .88]), lin([.12, .2, .42]), lin([.1, .22, .55])],
  [lin([.1, .36, .22]), lin([.36, .37, .38]), [1, 1, 1]],
  [lin([.55, .14, .11]), lin([.34, .34, .36]), lin([1, .9, .55])],
];
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)); return Math.hypot(ax + dx * t - x, az + dz * t - z); };
// point at distance s along a polyline from its start, with the direction there: [x, z, ux, uz] or null if shorter
export function along(P, s) {
  for (let k = 1; k < P.length; k++) {
    const dx = P[k][0] - P[k - 1][0], dz = P[k][1] - P[k - 1][1], L = Math.hypot(dx, dz);
    if (s <= L && L > 1e-6) return [P[k - 1][0] + dx / L * s, P[k - 1][1] + dz / L * s, dx / L, dz / L];
    s -= L;
  }
  return null;
}
// candidate gate spots for one market: [x, z, yaw (into the alley), alley half width, distance to the market point]
export function gateSpots(mx, mz, ways) {
  const alley = w => !w.bridge && !w.ys && w.c >= 4 && w.c <= 7 && (w.w || 4) <= 8;
  const big = (w, a) => !w.bridge && !w.ys && ((w.c >= 1 && w.c < a.c && (w.w || 6) >= (a.w || 4)) || (w.w || 0) > 8);
  const near = w => w.pts.some((p, k) => k && segD(mx, mz, w.pts[k - 1][0], w.pts[k - 1][1], p[0], p[1]) < 60);
  const out = [];
  for (const a of ways) {
    if (!alley(a) || !near(a)) continue;
    for (const P of [a.pts, a.pts.slice().reverse()]) {
      const [ex, ez] = P[0];
      let bw = -1;
      for (const b of ways) {
        if (b === a || !big(b, a)) continue;
        for (let k = 1; k < b.pts.length; k++) if (segD(ex, ez, b.pts[k - 1][0], b.pts[k - 1][1], b.pts[k][0], b.pts[k][1]) <= (b.w || 6) / 2 + 2) { bw = Math.max(bw, b.w || 6); break; }
      }
      if (bw < 0) continue;
      const q = along(P, bw / 2 + 2.5), q2 = along(P, bw / 2 + 4.5);
      if (!q || !q2) continue;
      const d = Math.hypot(q[0] - mx, q[1] - mz);
      if (d > 150) continue;
      out.push([q[0], q[1], Math.atan2(q[2], q[3]), (a.w || 4) / 2, d]);
    }
  }
  out.sort((p, q) => p[4] - q[4]);
  const pick = [];
  for (const s of out) if (pick.length < 3 && pick.every(p => Math.hypot(p[0] - s[0], p[1] - s[1]) >= 40)) pick.push(s);
  return pick;
}

export function createMarketGatesSeoul({ THREE }, scene) {
  const G = () => globalThis.__game, per = new Map(), shopC = new Map(), stats = scene.userData.marketGates = {};
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), QR = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), FZ = new THREE.Vector3(0, 0, 1), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
  let BM, BC, idle = 0;
  let MK = [], boxes = null, txt = null, cv = null, tex = null, cells = [], key = '', dead = 0, colls = [], lamp = null;
  fetch(new URL('data/market-gates-seoul.json', document.baseURI)).then(r => r.json()).then(j => { if (!dead) { MK = j.m || []; key = ''; } }, () => {});
  const toXZ = (lat, lon) => { const o = G()?.manifest?.origin; return o ? [(lon - o.lon) * o.kx, -(lat - o.lat) * o.kz] : null; };
  // the gates of one market once its chunks, roads and shop list are in: [{ x, z, yaw, e, b, top, g0, arc, sc, coll }] or null (try later)
  function gates(i) {
    if (per.has(i)) return per.get(i);
    const g = G(), st = g.streamer, coll = st.collider, [nm, la, lo] = MK[i], xz = toXZ(la, lo);
    if (!xz) return null;
    const [mx, mz] = xz, ways = new Set(), shops = [];
    for (let tx = Math.floor((mx - 220) / 500); tx <= Math.floor((mx + 220) / 500); tx++) for (let tz = Math.floor((mz - 220) / 500); tz <= Math.floor((mz + 220) / 500); tz++) {
      if (!st.isChunkLoaded?.(tx, tz)) return null;
      for (const w of st.roadsOfChunk(tx, tz) || []) ways.add(w);
      const k = tx + ',' + tz, s = shopC.get(k);
      if (s === undefined) { if (shopC.size > 63) shopC.delete(shopC.keys().next().value); shopC.set(k, null); Promise.resolve(st.shopsAt?.(tx, tz)).catch(() => []).then(a => { if (!dead && shopC.get(k) === null) shopC.set(k, a || []); }); return null; }
      if (s === null) return null;
      shops.push(...s);
    }
    if (coll.warmAt && coll.warmAt(mx, mz, 3) === false) return null;
    const inB = (x, z) => (coll.byChunk?.get(Math.floor(x / 500) + ',' + Math.floor(z / 500)) || []).filter(o => isBldg(o) && x >= o.x0 && x <= o.x1 && z >= o.z0 && z <= o.z1 && pip(x, z, o.pts));
    const H = (x, z) => { const y = coll.sidewalkAt(x, z); return y > -1e8 ? y : g.heightAt(x, z); };
    const sc = SCHEMES[nameHash(nm) % SCHEMES.length], out = [], sp = gateSpots(mx, mz, [...ways]), why = stats[nm] = { spots: sp.length, shops: 0, posts: 0 };
    for (const [gx, gz, yaw, hw, dm] of sp) {
      // a market mouth has shops: 3 within 40 m, or 2 within 50 m when the spot is within 50 m of the market point
      if (shops.filter(p => (p[0] - gx) ** 2 + (p[1] - gz) ** 2 < 1600).length < 3 && !(dm < 50 && shops.filter(p => (p[0] - gx) ** 2 + (p[1] - gz) ** 2 < 2500).length >= 2)) { why.shops++; continue; }
      const ux = Math.sin(yaw), uz = Math.cos(yaw), nx = uz, nz = -ux;
      let e = null;
      // market alleys are lined wall to wall: the posts step in onto the alley edge if the buildings come right up to it (gate at least 3.2 m wide)
      for (const d of [hw + .6, hw + .35, hw, hw - .3, hw - .6]) if (d >= 1.6 && [1, -1].every(sd => { const x = gx + nx * d * sd, z = gz + nz * d * sd; return [[0, 0], [.3, .3], [-.3, .3], [.3, -.3], [-.3, -.3]].every(([p, q]) => !inB(x + nx * p + ux * q, z + nz * p + uz * q).length) && !coll.hits?.({ x, z }, .3); })) { e = d; break; }
      if (e === null) { why.posts++; continue; }
      const W = 2 * e, P = [1, -1].map(sd => [gx + nx * e * sd, gz + nz * e * sd]), g0 = Math.max(H(gx, gz), ...P.map(([x, z]) => H(x, z)));
      if (!Number.isFinite(g0)) continue;
      // buildings on both sides: beam just under the lower roof (arcade rule)
      const side = sd => { for (let d = hw + .5; d <= hw + 6 + 1e-9; d += .5) { const hit = inB(gx + nx * d * sd, gz + nz * d * sd); if (hit.length) return Math.min(...hit.map(o => o.top)); } return null; };
      const a = side(1), c = a !== null ? side(-1) : null;
      let b = g0 + 5, arc = false;
      if (a !== null && c !== null) { const y = Math.min(Math.min(a, c) - .6, g0 + 7.5); if (y >= g0 + 4.2) { b = Math.max(b, y + Math.min(W, 6) * .18 + .4); arc = true; } }
      b = Math.min(b, g0 + 9.5);
      const cl = P.map(([x, z]) => { const pts = new Float32Array(8); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([p, q], k) => { pts[k * 2] = x + ux * p * .3 + nx * q * .3; pts[k * 2 + 1] = z + uz * p * .3 + nz * q * .3; }); return { pts, x0: x - .43, z0: z - .43, x1: x + .43, z1: z + .43, top: b + 1.6, mgate: 1 }; });
      out.push({ nm, x: gx, z: gz, yaw, ux, uz, nx, nz, e, W, b, g0, arc, sc, coll: cl });
    }
    per.set(i, out);
    return out;
  }
  function release() {
    if (!boxes) return;
    boxes.clear('market-gates'); boxes.release();
    txt.removeFromParent(); txt.geometry.dispose(); txt.material.dispose(); txt.dispose();
    tex.dispose(); cv.width = cv.height = 1;
    boxes = txt = cv = tex = lamp = BM = BC = null;
    cells = []; idle = 0;
  }
  function makeMeshes() {
    BM = new Float32Array(MAXB * 16); BC = new Float32Array(MAXB * 3);
    boxes = boxPool(THREE, scene);
    cv = document.createElement('canvas'); cv.width = CW * 2; cv.height = CH * (CELLS / 2);
    tex = restCanvas(new THREE.CanvasTexture(cv)); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    // the atlas cell rides in the plate's z scale (a flat plate has no depth): z scale = 1 + cell index
    const pg = new THREE.PlaneGeometry(1, 1);
    const tm = new THREE.MeshLambertMaterial({ map: tex, alphaTest: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, emissive: new THREE.Color(1, .88, .7), emissiveIntensity: 0 });
    tm.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n#if defined(USE_MAP) && defined(USE_INSTANCING)\nfloat cI = floor(length(instanceMatrix[2].xyz) - .5);\nvec2 aCell = vec2(mod(cI, 2.), floor(cI / 2.));\nvMapUv = vec2((aCell.x + uv.x) * .5, 1. - (aCell.y + 1. - uv.y) / ' + (CELLS / 2).toFixed(1) + ');\n#endif');
      s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= diffuseColor.rgb;');
    };
    txt = new THREE.InstancedMesh(pg, tm, MAXT); txt.name = 'market-gates-seoul-text'; txt.frustumCulled = false;
    txt.setColorAt(0, C.set(1, 1, 1));
  }
  // name atlas: 2 columns x 12 rows of 512 x 96 cells, redrawn only when the set of names in range changes
  function atlas(names) {
    if (names.length === cells.length && names.every((n, k) => n === cells[k])) return;
    cells = names; redraw(tex);
    const x = cv.getContext('2d');
    x.clearRect(0, 0, cv.width, cv.height); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = 'bold 72px "Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    names.forEach((n, k) => x.fillText(n, (k & 1) * CW + CW / 2, (k >> 1) * CH + CH / 2 + 3, CW - 36));
    tex.needsUpdate = true;
  }
  function rebuild(px, pz) {
    const g = G(), ex = g.streamer.collider.extra;
    for (const c of colls) { const i = ex.indexOf(c); if (i >= 0) ex.splice(i, 1); }
    colls = [];
    let cold = false, nb = 0, nt = 0;
    const list = [];
    for (let i = 0; i < MK.length; i++) {
      const xz = toXZ(MK[i][1], MK[i][2]);
      if (!xz || (xz[0] - px) ** 2 + (xz[1] - pz) ** 2 > (R + 160) ** 2) continue;
      const gs = gates(i);
      if (gs === null) { cold = true; continue; }
      for (const q of gs) if ((q.x - px) ** 2 + (q.z - pz) ** 2 < R * R) list.push(q);
    }
    // The blank sheet alone used to go up to the card even in streets with no market.
    // Hide the posts and plates at once, but keep the letters for a short turn back.
    if (!list.length) {
      if (txt?.count) { boxes.clear('market-gates'); txt.count = 0; txt.removeFromParent(); idle = 3; }
      return !cold;
    }
    idle = 0;
    if (!boxes) makeMeshes();
    const names = [...new Set(list.map(q => q.nm))].slice(0, CELLS);
    atlas(names);
    const box = (q, lx, y, lz, s, col, rl) => {
      if (nb >= MAXB) return;
      Q.setFromAxisAngle(UP, q.yaw); if (rl) Q.multiply(QR.setFromAxisAngle(FZ, rl));
      M4.compose(V.set(q.x + q.nx * lx + q.ux * lz, y, q.z + q.nz * lx + q.uz * lz), Q, S.set(...s)).toArray(BM, nb * 16);
      BC.set(col, nb * 3); nb++;
    };
    for (const q of list) {
      const ci = names.indexOf(q.nm);
      if (ci < 0 || nb + 11 > MAXB || nt + 2 > MAXT) continue;
      const [beam, frame, letter] = q.sc, top = q.b + 1.6, W = q.W;
      for (const sd of [1, -1]) box(q, q.e * sd, (q.g0 + top) / 2, 0, [.55, top - q.g0, .55], frame);
      box(q, 0, q.b + .8, 0, [W + .55, 1.6, .45], beam);
      box(q, 0, top + .08, 0, [W + 1.3, .16, .75], frame);
      const AW = W + 1.3, rs = Math.min(1.6, .14 * W);
      for (let j = 0; j < 6; j++) {
        const u0 = -.5 + j / 6, u1 = u0 + 1 / 6, y0 = rs * (1 - 4 * u0 * u0), y1 = rs * (1 - 4 * u1 * u1), dx = AW / 6, dy = y1 - y0;
        box(q, AW * (u0 + u1) / 2, top + .27 + (y0 + y1) / 2, 0, [Math.hypot(dx, dy) + .04, .22, .5], frame, Math.atan2(dy, dx));
      }
      // name plates on both faces, 1.2 cm proud of the beam
      const pw = Math.min(W - .2, 6.6), ph = Math.min(1.25, pw * CH / CW * 1.05);
      for (const sd of [-1, 1]) {
        Q.setFromAxisAngle(UP, sd < 0 ? q.yaw + Math.PI : q.yaw);
        txt.setMatrixAt(nt, M4.compose(V.set(q.x + q.ux * .237 * sd, q.b + .8, q.z + q.uz * .237 * sd), Q, S.set(pw, ph, 1 + ci)));
        txt.setColorAt(nt, C.setRGB(...letter));
        nt++;
      }
      colls.push(...q.coll);
    }
    if (colls.length) ex.push(...colls);
    boxes.set('market-gates', BM, BC, nb);
    for (const [m, n] of [[txt, nt]]) {
      m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
      // drawn only when some of it can be in view: the sphere around this rebuild's instances (same pixels, fewer draw calls when the gates are all behind the camera)
      if (n) { m.computeBoundingSphere(); m.frustumCulled = true; }
      if (n && !m.parent) scene.add(m); else if (!n && m.parent) m.removeFromParent();
    }
    return !cold;
  }
  const tick = setInterval(() => {
    if (dead || !MK.length) return;
    if (idle && --idle === 0) release();
    const g = G(), P = g?.st?.pos, sr = g?.streamer;
    if (!P || !sr?.roadsOfChunk || !sr.collider?.kindAt) return;
    for (const [i, gs] of per) if (gs?.length && !sr.isChunkLoaded?.(Math.floor(gs[0].x / 500), Math.floor(gs[0].z / 500))) per.delete(i);
    const k = Math.round(P.x / 60) + ',' + Math.round(P.z / 60) + ',' + (sr.committedCount >> 3);
    if (k !== key) key = rebuild(P.x, P.z) ? k : '';
    if (txt?.count) { lamp ||= scene.getObjectByName?.('streetlight-pools') || null; txt.material.emissiveIntensity = .85 * (lamp?.material?.uniforms?.uGlow?.value || 0); }
  }, 1000);
  return {
    get count() { return txt ? txt.count / 2 : 0; },
    dispose() {
      if (dead) return;
      dead = 1; clearInterval(tick);
      const ex = G()?.streamer?.collider?.extra;
      if (ex) for (const c of colls) { const i = ex.indexOf(c); if (i >= 0) ex.splice(i, 1); }
      release(); per.clear(); shopC.clear(); colls = []; MK = [];
      if (scene.userData.marketGates === stats) delete scene.userData.marketGates;
    },
  };
}
