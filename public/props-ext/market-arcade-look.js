// Look of the covered market streets in the street models (models/heroes/mangwon-street.glb, gwangjang-street.glb, made by
//   scripts/gwanghwamun/gen_streets.py): the arcade roof was one blank white sheet, the stalls plain grey boxes, and the market went
//   dark at night (judge round 18 at Mangwon, 37.5560,126.9050). Same meshes and draw calls; only the surface changes:
//   - roof (underside colour 204,219,224 after scripts/patches/arcade-roof-underside.mjs, top = the street's arcade_col): steel arch ribs
//     every 2 m (lamps hang from every other rib), purlins every metre across, polycarbonate sheet seams, dust towards the eaves, and a
//     row of shop sign boards hung flush under each eave, one colour per 4 m shop (blank boards with pale blocks, no real names)
//   - stall bodies: a coloured cloth skirt tied round the box (folds, dirty hem) and a row of price cards along the top rail
//   - stall tops: plastic baskets and crates in a grid with goods (fish, greens, apples, tangerines, side dishes, garlic) and a price
//     card in each; kinds and colours by hash (estimate, nothing surveyed)
//   - night: the roof underside glows warm round each lamp, and each lamp puts light on the paving (street-glow.js area rows, key
//     'market-arcades'), on during the market's evening hours (hour rule as winter-stalls.js)
//   Which triangle is what comes from its vertex colour and shape, found once per model load in slices of a few ms. Per-vertex data
//   rides in two new attributes; the model's material is cloned once with the extra shader (one more program, no draw call).
//   Both renderers draw it, the WebGPU one through its general port. Out of the main bundle (public/props-ext, loaded by sign-extras.js).
const NAME = /^lm-near-(mangwon|gwangjang)-street$/;
// arcade_col of each street (data/gwanghwamun/streets.json) and the stall body and top colours of gen_streets.py stall()
const ARCADE = { mangwon: 0xd8dcd8, gwangjang: 0xc8cbc4 }, BODY = [0xb8bcc0, 0x9aa0a6, 0xc9cdd1], PLATE = 0x6b6e72, UNDER = [204, 219, 224], LAMP = 0xfff2d8;
const lin = hex => [hex >> 16 & 255, hex >> 8 & 255, hex & 255].map(v => Math.round(((v / 255) ** 2.2) * 255));
// within 4 of 255: the stored colours round differently from this conversion (0xb8bcc0 is 122,128,134 in the file, 124,130,137 here)
const same = (c, t) => Math.abs(c[0] - t[0]) < 4 && Math.abs(c[1] - t[1]) < 4 && Math.abs(c[2] - t[2]) < 4;

export const ARCADE_GLSL = `
float mkH(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float mkN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mkH(i),mkH(i+vec2(1,0)),f.x),mix(mkH(i+vec2(0,1)),mkH(i+1.),f.x),f.y);}
float mkL(float d,float w,float fw){return 1.-smoothstep(w-fw,w+fw,d);}
vec3 mkGoods(vec2 q,float k,out float sh){
  // q: metres inside the basket from its corner; dots of goods with gaps in shadow
  vec2 g=q/.075,i=floor(g),f=fract(g)-.5;vec2 j=vec2(mkH(i+k*7.),mkH(i+k*13.))-.5;float r=length(f-.35*j);
  float h=mkH(i+k*3.1);sh=smoothstep(.5,.25,r);vec3 c;
  if(k<.17)c=mix(vec3(.30,.33,.36),vec3(.62,.64,.66),h)*(.7+.6*smoothstep(.1,.45,abs(fract(q.x*6.+q.y*2.)-.5)));        // fish
  else if(k<.34)c=mix(vec3(.03,.13,.02),vec3(.12,.30,.05),h);                                                                // greens
  else if(k<.5)c=mix(vec3(.32,.02,.02),vec3(.55,.08,.03),h);                                                                 // apples
  else if(k<.67)c=mix(vec3(.65,.20,.01),vec3(.8,.32,.02),h);                                                                 // tangerines
  else if(k<.84)c=mix(vec3(.25,.07,.03),vec3(.45,.16,.05),h);                                                                // side dishes
  else c=mix(vec3(.55,.5,.42),vec3(.75,.72,.62),h);                                                                          // garlic, onions
  return c;
}
`;

export function createMarketArcadeLook({ THREE }, scene) {
  const G = () => globalThis.__game, night = { value: 0 }, done = new WeakSet(), rows = [], rowsBy = new Map();
  let root = null, dead = 0, job = null, frontsOn = false;
  const under = UNDER, body = BODY.map(lin), plate = lin(PLATE), lamp = lin(LAMP);
  // one model: classify triangles, write the two attributes, find the lamps (generator, sliced)
  function* dress(group, area) {
    group.updateWorldMatrix(true, true);
    const meshes = [];
    group.traverse(m => m.isMesh && m.geometry?.attributes?.color && meshes.push(m));

    const top = lin(ARCADE[area]), lamps = [], O = group.getWorldPosition(new THREE.Vector3());
    // lamps: the glowing bars hung under the roof (0.6 x 0.12 m, more than 4 m over the model's ground): clusters of glow vertices
    //   that high and that small (the street lamp heads are larger and not under the roof line, they are left out)
    const cl = [];
    group.traverse(m => {
      if (!m.isMesh || !(/glow/i.test(m.name) || /glow/i.test(m.material?.name || ''))) return;
      const P = m.geometry.attributes.position, w = new THREE.Vector3();
      for (let i = 0; i < P.count; i++) {
        w.set(P.getX(i), P.getY(i), P.getZ(i)).applyMatrix4(m.matrixWorld);
        if (w.y - O.y < 4) continue;
        let c = cl.find(q => (q.x - w.x) ** 2 + (q.z - w.z) ** 2 < .64);
        if (!c) cl.push(c = { x: w.x, z: w.z, x0: w.x, x1: w.x, y0: w.y, y1: w.y, z0: w.z, z1: w.z });
        c.x0 = Math.min(c.x0, w.x); c.x1 = Math.max(c.x1, w.x); c.y0 = Math.min(c.y0, w.y); c.y1 = Math.max(c.y1, w.y); c.z0 = Math.min(c.z0, w.z); c.z1 = Math.max(c.z1, w.z);
      }
    });
    for (const c of cl) {
      const span = Math.hypot(c.x1 - c.x0, c.z1 - c.z0);
      const x = (c.x0 + c.x1) / 2, z = (c.z0 + c.z1) / 2, gy = G()?.heightAt?.(x, z);
      if (span > .4 && span < .8 && c.y1 - c.y0 < .15) lamps.push([0, 0, 0, x, z, Number.isFinite(gy) ? gy : O.y]);
    }
    yield;
    for (const m of meshes) {
      if (/glow/i.test(m.name)) continue;
      const g = m.geometry, P = g.attributes.position, C = g.attributes.color, I = g.index, n = P.count, nt = I ? I.count / 3 : n / 3;
      if (g.attributes.aMkA) continue;
      const A = new Float32Array(n * 4), B = new Float32Array(n * 4), code = new Uint8Array(n), c = [0, 0, 0];
      // metres from the model origin: the positions are quantized (int16 with the scale on the node), so read them through the matrix
      const W = new Float32Array(n * 3), e = m.matrixWorld.elements;
      for (let i = 0; i < n; i++) {
        const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
        W[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12] - O.x; W[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13] - O.y; W[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14] - O.z;
      }
      const PX = i => W[i * 3], PY = i => W[i * 3 + 1], PZ = i => W[i * 3 + 2];
      const vi = k => I ? I.getX(k) : k;
      // 1: per vertex colour class
      for (let i = 0; i < n; i++) {
        c[0] = Math.round(C.getX(i) * 255); c[1] = Math.round(C.getY(i) * 255); c[2] = Math.round(C.getZ(i) * 255);
        code[i] = same(c, under) ? 2 : same(c, top) ? 1 : body.some(b => same(c, b)) ? 3 : same(c, plate) ? 4 : 0;
        if (!(i & 8191)) yield;
      }
      // 2: stalls from the body triangles: clusters 1.6 m round, the long horizontal edge (2.2 m) gives the yaw
      const st = [];
      for (let k = 0; k < nt; k++) {
        const a = vi(3 * k), b = vi(3 * k + 1), d = vi(3 * k + 2);
        if (code[a] !== 3) continue;
        const x = (PX(a) + PX(b) + PX(d)) / 3, z = (PZ(a) + PZ(b) + PZ(d)) / 3;
        let s = st.find(q => (q.x - x) ** 2 + (q.z - z) ** 2 < 2.6);
        if (!s) st.push(s = { x: 0, z: 0, n: 0, y0: Infinity, y1: -Infinity, yaw: 0, best: 0 });
        s.x = (s.x * s.n + x) / (s.n + 1); s.z = (s.z * s.n + z) / (s.n + 1); s.n++;
        for (const [p, q] of [[a, b], [b, d], [d, a]]) {
          const dx = PX(q) - PX(p), dz = PZ(q) - PZ(p), dy = PY(q) - PY(p), L = Math.hypot(dx, dz);
          if (Math.abs(dy) < .05 && L > s.best && L < 2.4) { s.best = L; s.yaw = Math.atan2(dz, dx); }
          s.y0 = Math.min(s.y0, PY(p)); s.y1 = Math.max(s.y1, PY(p));
        }
        if (!(k & 4095)) yield;
      }
      const near = (x, z) => st.find(q => (q.x - x) ** 2 + (q.z - z) ** 2 < 2.2);
      // 3: write the attributes per triangle
      for (let k = 0; k < nt; k++) {
        const t = [vi(3 * k), vi(3 * k + 1), vi(3 * k + 2)], k0 = code[t[0]];
        if (!k0) continue;
        const ax = PX(t[0]), ay = PY(t[0]), az = PZ(t[0]);
        const ux = PX(t[1]) - ax, uy = PY(t[1]) - ay, uz = PZ(t[1]) - az, wx = PX(t[2]) - ax, wy = PY(t[2]) - ay, wz = PZ(t[2]) - az;
        let nx = uy * wz - uz * wy, nz = ux * wy - uy * wx;
        const cx = (ax + PX(t[1]) + PX(t[2])) / 3, cz = (az + PZ(t[1]) + PZ(t[2])) / 3;
        if (k0 <= 2) {
          // roof: the slope falls across the street line, so the line runs across the face normal
          const L = Math.hypot(nx, nz);
          if (L < 1e-6) continue;
          nx /= L; nz /= L;
          // one sign for both slopes: the ridge vertices are shared by the two sides (welded), so both must give them the same values
          if (nz < -1e-4 || (Math.abs(nz) <= 1e-4 && nx < 0)) { nx = -nx; nz = -nz; }
          const dx = nz, dz = -nx;
          let ry = -Infinity, ro = 0, mn = Infinity, mx = -Infinity;
          for (const v of t) { const o = PX(v) * nx + PZ(v) * nz; if (PY(v) > ry) { ry = PY(v); ro = o; } mn = Math.min(mn, o); mx = Math.max(mx, o); }
          const hw = Math.max(Math.abs(mx - ro), Math.abs(mn - ro));
          let la = 0, ld = Infinity;
          for (const l of lamps) { const lx = l[3] - O.x, lz = l[4] - O.z, d = (lx - cx) ** 2 + (lz - cz) ** 2; if (d < ld) { ld = d; la = lx * dx + lz * dz; } }
          for (const v of t) { A.set([k0, dx, dz, ro], v * 4); B.set([la, hw, lamps.length ? 1 : 0, 0], v * 4); }
        } else {
          const s = near(cx, cz);
          if (!s) continue;
          // plate only when it is the stall top (just over the body), not another dark part of the street
          if (k0 === 4 && !(ay > s.y1 - .03 && ay < s.y1 + .12)) continue;
          const seed = ((Math.imul(Math.round(s.x * 10) + 7919 * Math.round(s.z * 10), 2654435761) >>> 8) % 1000) / 1000;
          for (const v of t) { A.set([k0, s.x, s.z, s.yaw], v * 4); B.set([seed, s.y0, s.y1, 0], v * 4); }
        }
        if (!(k & 4095)) yield;
      }
      if (st[0]) scene.userData.marketArcadeStall = [st[0].x + O.x, st[0].y1 + O.y, st[0].z + O.z, st.length];
      g.setAttribute('aMkA', new THREE.BufferAttribute(A, 4));
      g.setAttribute('aMkB', new THREE.BufferAttribute(B, 4));
      m.material = dressMat(m.material, area, O);
      yield;
    }
    // paving light under each lamp (street-glow.js row: x, z, lamp height, -, -, outward normal 0 = straight down, ground floor, share, reach, own)
    const own = [];
    for (const l of lamps) if (Number.isFinite(l[5])) own.push([l[3], l[4], l[5] + 2.9, '', 0, 0, 0, 1, 1.1, .9, 1]);
    rowsBy.set(area, own);
    rows.length = 0;
    for (const r of rowsBy.values()) rows.push(...r);
    frontsOn = false;
    scene.userData.marketArcades = { ...(scene.userData.marketArcades || {}), [area]: { lamps: lamps.length, glowClusters: cl.length } };
  }
  const mats = new Map();
  function dressMat(base, area, O) {
    const key = base.uuid + area;
    if (mats.has(key)) { mats.get(key).userData.mkO.value.copy(O); return mats.get(key); }
    const m = base.clone(), prev = base.onBeforeCompile, pk = base.customProgramCacheKey, uO = { value: O.clone() };
    m.userData.mkO = uO;
    m.onBeforeCompile = (s, r) => {
      prev?.call(m, s, r);
      s.uniforms.uMkN = night; s.uniforms.uMkO = uO;
      s.vertexShader = 'uniform vec3 uMkO;\nattribute vec4 aMkA;\nattribute vec4 aMkB;\nvarying vec4 vMkA;\nvarying vec4 vMkB;\nvarying vec3 vMkP;\n' + s.vertexShader
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMkA = aMkA; vMkB = aMkB; vMkP = (modelMatrix * vec4(transformed, 1.)).xyz - uMkO;');
      s.fragmentShader = 'uniform float uMkN;\nvarying vec4 vMkA;\nvarying vec4 vMkB;\nvarying vec3 vMkP;\n' + ARCADE_GLSL + s.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
float mkCode = floor(vMkA.x + .5); vec3 mkGlow = vec3(0.);
if (mkCode > .5 && mkCode < 2.5) {
  vec2 dir = vMkA.yz;
  float al = dot(vMkP.xz, dir) - vMkB.x, ac = abs(dot(vMkP.xz, vec2(-dir.y, dir.x)) - vMkA.w), hw = max(vMkB.y, .5);
  float fw = max(fwidth(al), .002), fa = max(fwidth(ac), .002);
  float rib = mkL(abs(fract(al / 2. + .5) - .5) * 2., .045, fw), pur = mkL(abs(fract(ac + .5) - .5), .018, fa);
  float seam = mkL(abs(fract(al / 1.02 + .25) - .5) * 1.02, .006, fw) * (1. - rib);
  float dust = mkN(vec2(al * 1.3, ac * 4.)) * .5 + mkN(vec2(al * 6., ac * .7)) * .5;
  vec3 c = diffuseColor.rgb;
  if (mkCode > 1.5) {
    // underside: milky sheets, darker and dustier towards the eaves, dark steel ribs and purlins
    c *= .92 - .22 * smoothstep(.3, 1., ac / hw) * (.6 + .4 * dust) + .06 * dust;
    c = mix(c, c * .78, seam);
    c = mix(c, vec3(.10, .11, .12), max(rib, .85 * pur));
    // sign boards flush under the eave, one per 4 m shop (blank boards, pale lettering blocks)
    float shop = floor(al / 4.), sh = mkH(vec2(shop, 3.7)), inB = step(hw - .42, ac) * step(ac, hw - .08) * step(.18, fract(al / 4.)) * step(fract(al / 4.), .92);
    vec3 bc = sh < .25 ? vec3(.3, .03, .02) : sh < .45 ? vec3(.02, .07, .24) : sh < .62 ? vec3(.02, .15, .05) : sh < .8 ? vec3(.55, .4, .03) : vec3(.7, .7, .68);
    vec2 lq = vec2(fract(al / 4.) * 4. - .72, ac - hw + .25);
    float lt = step(abs(lq.y), .08) * step(.25, fract(lq.x / .34)) * step(lq.x, 1.7 + 1.1 * mkH(vec2(shop, 9.))) * step(0., lq.x) * step(.3, mkH(floor(vec2(lq.x / .085, lq.y / .07)) + shop));
    vec3 lc = sh > .62 && sh < .8 ? vec3(.15, .04, .02) : sh >= .8 ? vec3(.5, .02, .02) : vec3(.9, .88, .8);
    c = mix(c, mix(bc, lc, lt), inB);
    // night: warm light round each lamp (every 8 m, under every other rib) through the sheet, plus the lit boards
    float dl = abs(fract(al / 8. + .5) - .5) * 8.;
    mkGlow = (vec3(1., .78, .5) * (.14 + .9 * exp(-dl * dl / 6.)) * (1. - .9 * max(rib, pur)) * vMkB.z + mix(bc, lc, lt) * inB * .35) * uMkN;
  } else {
    // top: light ribs and gutters, grime along the purlins
    c *= .9 + .1 * dust - .12 * pur;
    c = mix(c, c * 1.12, rib);
  }
  diffuseColor.rgb = c;
} else if (mkCode > 2.5) {
  float ca = cos(vMkA.w), sa = sin(vMkA.w);
  vec2 d = vMkP.xz - vMkA.yz;
  float u = d.x * ca + d.y * sa, v = -d.x * sa + d.y * ca, h = vMkP.y - vMkB.y, seed = vMkB.x;
  vec3 gn = normalize(cross(dFdx(vMkP), dFdy(vMkP)));
  if (mkCode < 3.5) {
    // body: cloth skirt tied round the box below the top rail, price cards on the rail
    float s = abs(v) > .6 ? u : v, top = vMkB.z - vMkB.y;
    vec3 cloth = seed < .25 ? vec3(.02, .14, .06) : seed < .5 ? vec3(.02, .05, .2) : seed < .75 ? vec3(.22, .03, .03) : vec3(.03, .14, .38);
    float fold = .8 + .2 * sin(s * 19. + sin(s * 6.3 + seed * 9.) * 2.2);
    cloth *= fold * mix(.6, 1., smoothstep(0., .25, h - .02)) * (.9 + .2 * mkN(vec2(s * 3., h * 5.)));
    float skirt = step(h, top - .14);
    vec3 c = mix(diffuseColor.rgb, cloth, skirt * step(abs(gn.y), .5));
    float cell = floor(s / .34), cq = fract(s / .34);
    float card = step(abs(gn.y), .5) * step(top - .13, h) * step(h, top - .02) * step(.2, cq) * step(cq, .8) * step(.25, mkH(vec2(cell, seed * 31.)));
    vec3 cc = mkH(vec2(cell, 5. + seed)) < .6 ? vec3(.85, .84, .78) : vec3(.9, .75, .05);
    float digits = step(abs(h - top + .075), .022) * step(.3, cq) * step(cq, .7) * step(.4, mkH(floor(vec2(cq * 14., cell + seed * 50.))));
    c = mix(c, mix(cc, vec3(.05, .04, .04), digits), card);
    diffuseColor.rgb = c;
  } else if (abs(gn.y) > .7) {
    // top: 4 x 2 baskets of goods, each with a price card stuck in one corner
    vec2 q = vec2(u + 1.15, v + .7), cell = floor(q / vec2(.575, .7)), f = q - cell * vec2(.575, .7);
    float k = mkH(cell + seed * 17.), bt = mkH(cell + seed * 29.);
    vec2 e = min(f, vec2(.575, .7) - f);
    float rim = 1. - smoothstep(.028, .04, min(e.x, e.y)), inside = smoothstep(.03, .05, min(e.x, e.y));
    vec3 bcol = bt < .35 ? vec3(.5, .03, .02) : bt < .6 ? vec3(.03, .1, .45) : bt < .8 ? vec3(.04, .25, .05) : vec3(.55, .45, .3);
    float sh; vec3 gcol = mkGoods(f, k, sh);
    vec3 c = mix(vec3(.02), gcol, sh) * (.8 + .2 * smoothstep(.0, .12, min(e.x, e.y)));
    c = mix(c, bcol, rim);
    vec2 pc = f - vec2(.06, .07);
    float card = step(0., pc.x) * step(pc.x, .14) * step(0., pc.y) * step(pc.y, .09) * step(.3, mkH(cell + seed * 41.));
    float dg = step(abs(pc.y - .045), .018) * step(.03, pc.x) * step(pc.x, .11) * step(.45, mkH(floor(vec2(pc.x * 40., 1.)) + cell * 3. + seed));
    c = mix(c, mix(vec3(.88, .86, .8), vec3(.06, .05, .05), dg), card);
    diffuseColor.rgb = mix(diffuseColor.rgb, c, step(abs(u), 1.15) * step(abs(v), .7));
  }
}
`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += mkGlow;');
    };
    m.customProgramCacheKey = () => (pk ? pk.call(base) : '') + '|market-arcade-1';
    mats.set(key, m);
    return m;
  }
  const iv = setInterval(() => {
    if (dead) return;
    const g = G();
    if (!g) return;
    const hN = +g.hour >= 0 ? +g.hour % 24 : +g.clockH?.(), dk = +g.env?.dark;
    // the roof lamps burn from dusk until the shops close (Mangwon market about 21:00, estimate; a few stay till 22:00)
    const open = Number.isFinite(hN) ? (hN >= 6.5 && hN < 22 ? 1 : hN >= 22 && hN < 22.5 ? (22.5 - hN) * 2 : 0) : 1;
    night.value = open * Math.max(+g.streetlights?.glow || 0, Number.isFinite(dk) ? Math.min(1, dk) : 0, Number.isFinite(hN) ? (hN >= 18 || hN < 6.5 ? 1 : hN >= 17.5 ? (hN - 17.5) * 2 : 0) : 0);
    const want = night.value > .3 && rows.length > 0, l = g.streetlights;
    if (l && want !== frontsOn) { frontsOn = want; if (want) (l.areaFronts ||= new Map()).set('market-arcades', rows); else l.areaFronts?.delete('market-arcades'); }
    if (job) {
      const t = performance.now();
      while (performance.now() - t < 4) if (job.it.next().done) { done.add(job.group); job = null; break; }
      return;
    }
    if (root?.parent !== scene) root = scene.getObjectByName('seoul-hero-landmarks') || null;
    if (!root) return;
    for (const group of root.children) {
      const m = NAME.exec(group.name);
      if (!m || done.has(group) || !group.children.some(c => c.isMesh)) continue;
      job = { group, it: dress(group, m[1]) };
      break;
    }
  }, 250);
  return {
    dispose() {
      dead = 1; clearInterval(iv);
      G()?.streetlights?.areaFronts?.delete('market-arcades');
      for (const m of mats.values()) m.dispose();
    },
  };
}
