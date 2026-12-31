// Lamps under elevated rail viaducts (고가 하부 조명): where an elevated line runs over a street (Line 2 at Seongsu, Mullae, Dangsan,
//   Sindap), the road under the deck is lit at night by lamps fixed under the deck and on the piers, because the deck shades the
//   street lights. In the game the street under Seongsu station was pitch dark at 21:00 (2026-12-19 night shot).
//   Where: drawn viaduct track points (railways.js decks) over a carriageway or pavement with at least 5 m clear below, one lamp per
//   12 m of viaduct within 260 m of the player. Spacing, height and colour are estimates (no public lamp inventory); the light is the
//   street lights' LED colour.
//   Drawing: lamp heads (one instanced box, unlit, follows the street lights' glow), +1 draw call only at night near a viaduct.
//   Light: with the lamp light map (app-ext/street-glow.js, every WebGL renderer) each lamp is one more source in that map
//   (mapLamps), so it lights road, cars and people alike and is levelled with the street lamps around it. The additive ground
//   pools (one instanced quad) are drawn only without the map: on top of the map they added the same light a second time, after
//   tone mapping and three or four pools deep, and the road under Seongsu station read white at night (2026-12-23 probe: road
//   244 of 255, Gangnam-daero under its masts 125). Out of the main bundle (public/props-ext, sign-extras.js).
import { uploadTransforms } from '../npc/instance-uploads.js';
const R = 260, STEP = 12, MAX = 240, CLEAR = 5, POOL = 9;
// One lamp under the deck against a street mast lamp (street-glow.js gives a low lamp 1.3 times its dim). Estimate (추정): a
// 40 to 50 W fitting under a deck against a 150 W mast head, no public inventory of either.
export const DIM = .27;
// The lamps as sources of the lamp light map: foot on the street, height of the fitting above it.
export const mapLamps = spots => spots.map(([x, z, y, g]) => ({ hx: x, hz: z, y: g, h: y - g, dim: DIM }));

// lamp spots from viaduct points [x, z, rail y, 1]: one per STEP m (greedy, nearest the player first), y the lamp height under the deck
export function lampSpots(points, px, pz, groundAt, isStreet) {
  const pts = points.filter(p => (p[0] - px) ** 2 + (p[1] - pz) ** 2 < R * R)
    .sort((a, b) => ((a[0] - px) ** 2 + (a[1] - pz) ** 2) - ((b[0] - px) ** 2 + (b[1] - pz) ** 2));
  const out = [], cell = new Map(), C = STEP;
  const near = (x, z) => {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of cell.get((Math.floor(x / C) + i) * 65536 + Math.floor(z / C) + j) || []) if ((q[0] - x) ** 2 + (q[1] - z) ** 2 < C * C) return true;
    return false;
  };
  for (const [x, z, y] of pts) {
    if (out.length >= MAX || near(x, z)) continue;
    const g = groundAt(x, z);
    if (!Number.isFinite(g) || y - g < CLEAR + 2 || !isStreet(x, z)) continue;
    const s = [x, z, y - 1.9, g];
    out.push(s);
    const k = Math.floor(x / C) * 65536 + Math.floor(z / C); (cell.get(k) || cell.set(k, []).get(k)).push(s);
  }
  return out;
}

export function createViaductLights({ THREE }, scene) {
  const G = () => globalThis.__game;
  let previous = null;
  let heads = null, pools = null, glow = null, key = '', dead = 0, n = 0;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3();
  function make(uGlow, rgb) {
    const hm = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    hm.onBeforeCompile = sh => {
      sh.uniforms.uGlow = uGlow;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGlow;')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(vec3(.08, .085, .09), vec3(1., .95, .86) * 2.2, uGlow);');
    };
    hm.customProgramCacheKey = () => 'viaduct-lamp-v1';
    heads = new THREE.InstancedMesh(new THREE.BoxGeometry(.9, .1, .32), hm, MAX);
    heads.name = 'viaduct-lamps'; heads.count = 0; heads.frustumCulled = false;
    const pg = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); pg.deleteAttribute('uv'); pg.deleteAttribute('normal');
    const pm = new THREE.ShaderMaterial({
      uniforms: { uGlow, uColor: { value: new THREE.Color().setRGB(rgb[0], rgb[1], rgb[2]) } },
      vertexShader: 'varying vec2 vP;void main(){vP=position.xz;vec4 p=instanceMatrix*vec4(position,1.);gl_Position=projectionMatrix*viewMatrix*modelMatrix*p;}',
      // a soft pool brightest under the lamp, a little narrower along the road than a street light's pool (lamps every 12 m overlap)
      fragmentShader: 'uniform float uGlow;uniform vec3 uColor;varying vec2 vP;void main(){float r2=dot(vP,vP);if(r2>=1.)discard;float f=pow(1.-r2,2.)*(.3+.7/(1.+6.*r2));gl_FragColor=vec4(uColor*(.6*uGlow*uGlow*f),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    pools = new THREE.InstancedMesh(pg, pm, MAX);
    pools.name = 'viaduct-light-pools'; pools.count = 0; pools.frustumCulled = false; pools.renderOrder = 2;
    scene.add(heads, pools);
  }
  function rebuild(g, px, pz) {
    const rn = scene.userData.railNear, col = g.streamer?.collider;
    if (!rn?.decks || !col?.kindAt) return false;
    let cold = false;
    const isStreet = (x, z) => {
      if (col.warmAt && !col.warmAt(x, z, 2)) { cold = true; return false; }
      return col.kindAt(x, z) === 1 || col.sidewalkAt?.(x, z) > -1e8;
    };
    const S = lampSpots(rn.decks(px - R, pz - R, px + R, pz + R), px, pz, (x, z) => g.heightAt(x, z), isStreet);
    // The light map uses list identity as a placement revision. A new
    // rail tile can leave every lamp and its ground height unchanged.
    if (previous && S.length === n && S.every(([x, z, y, gy], i) => {
      const p = previous[i];
      return x === p[0] && z === p[1] && y === p[2] && gy === p[3];
    })) return !cold;
    previous = S;
    n = S.length;
    S.forEach(([x, z, y, gy], i) => {
      // lamp head under the deck, turned along the viaduct is not known per point: a square-ish head reads the same either way
      heads.setMatrixAt(i, m4.compose(v.set(x, y, z), q.identity(), s.set(1, 1, 1)));
      pools.setMatrixAt(i, m4.compose(v.set(x, gy + .3, z), q.identity(), s.set(POOL, 1, POOL)));
    });
    heads.count = pools.count = n;
    if (n) {
      uploadTransforms(heads, n);
      uploadTransforms(pools, n);
    }
    scene.userData.viaductLights = { lamps: n, low: mapLamps(S) };
    return !cold;
  }
  const tick = setInterval(() => {
    if (dead) return;
    const g = G(), P = g?.st?.pos;
    if (!P || !g.heightAt) return;
    if (!glow) {
      const lamp = scene.getObjectByName?.('streetlight-pools');
      if (!lamp?.material?.uniforms?.uGlow) return;
      glow = lamp.material.uniforms.uGlow;
      make(glow, lamp.material.uniforms.uColor?.value ? lamp.material.uniforms.uColor.value.toArray() : [1, .82, .64]);
    }
    const lit = glow.value > .02;
    const drawPools = () => { heads.visible = lit && n > 0; pools.visible = heads.visible && !g.streetlights?.mapped; };
    drawPools();
    if (!lit) return;
    const k = Math.round(P.x / 40) + ',' + Math.round(P.z / 40) + ',' + (scene.userData.railNear?.version | 0);
    if (k === key) return;
    key = k;
    if (!rebuild(g, P.x, P.z)) key = '';
    drawPools();
  }, 1000);
  return {
    get count() { return n; },
    dispose() {
      dead = 1; clearInterval(tick);
      for (const o of [heads, pools]) if (o) { o.removeFromParent(); o.geometry.dispose(); o.material.dispose(); o.dispose?.(); }
    },
  };
}
