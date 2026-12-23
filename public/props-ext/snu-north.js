// The two landmarks north of Seoul Nat'l Univ. station that a plain box cannot show: the glass podium, ribs and blue frames of Gwanak
//   Weverpolis (관악위버폴리스, Gwanak-ro 195) and the twin towers and spire of the red brick church behind Bongcheon-ro.
//   Seen in photographs, never stored (Wikimedia Commons, 2026-12-23): Seoul-metro-228 entrance-3 (2018-11-21), 20250627 남부순환로 관악로 교차,
//   Seoul National University Station Intersection and Bongcheon-ro Intersection and Gwanak-ro (fitted to the map for the church).
//   Walls: outlines of the game's buildings -5_18/367, 368 and 307 (OpenStreetMap contributors, ODbL).
//   Estimates: every size here (read off the photographs, about 1 m for the podium and 4 m for the spire). The lettering is left out.
//   Drawing: one mesh (+1 draw call within SHOW metres, no shadow pass). Out of the main bundle (loaded by area-streets.js).
export const SHOW = 700, MID = [-2140, 9300];
// faces of the podium as [ax, az, bx, bz], the street on the left hand of a -> b seen from above with z to the south
export const PODIUM = [[-2210, 9319.2, -2192.8, 9331.1], [-2192.8, 9331.1, -2178.4, 9310], [-2177, 9291, -2169, 9296], [-2169, 9296, -2154, 9274], [-2154, 9274, -2174.6, 9258.4]];
// blue frames on the street side: face, from and to along it (share), bottom and top (m); pale ribs on the station side: share
export const FRAMES = [[1, .5, .8, 38, 52], [3, .38, .84, 33, 46]], RIBS = [.02, .33, .67, .98];
// church: middle of each tower, half width, top of the brick, top of the spire (0 = none); yaw of its front
export const TOWERS = [[-2018.2, 9315, 2.1, 26.5, 45], [-2024.1, 9310.3, 2, 25.5, 0]], CHURCH_YAW = .7;
const GLASS_TOP = 18.5, FLOOR = 4.7, ROOF = [72.8, 57.8];
const lin = h => [h >> 16, h >> 8 & 255, h & 255].map(v => (v / 255) ** 2.2);
const TEAL = lin(0x3a504f), BLUE = lin(0x6b9fc4), DEEP = lin(0x4a7699), PALE = lin(0xdad9d3), DARK = lin(0x3b3835), STONE = lin(0xaaa79f), BRICK = lin(0x7a5040), SLATE = lin(0x4c4a4a), STEEL = lin(0xb9bcbe);

// ground(x, z) -> height. Returns plain arrays: position, normal, colour, and u, v, kind (0 plain, 1 glass) for the panes
export function parts(ground) {
  const P = [], N = [], C = [], U = [];
  const tri = (a, b, c, n, col, uv = [[0, 0], [0, 0], [0, 0]], kind = 0) => [a, b, c].forEach((p, i) => { P.push(...p); N.push(...n); C.push(...col); U.push(...uv[i], kind); });
  const quad = (a, b, c, d, n, col, w = 0, h = 0, kind = 0) => { tri(a, b, c, n, col, [[0, 0], [w, 0], [w, h]], kind); tri(a, c, d, n, col, [[0, 0], [w, h], [0, h]], kind); };
  // a slab standing on a wall: from s0 to s1 along the face, y0 to y1, out metres deep; without its back
  const slab = (f, s0, s1, y0, y1, out, col, kind = 0) => {
    const [ax, az, bx, bz] = f, L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L, nx = -dz, nz = dx;
    const at = (s, o, y) => [ax + dx * s + nx * o, y, az + dz * s + nz * o], n = [nx, 0, nz];
    quad(at(s0, out, y0), at(s1, out, y0), at(s1, out, y1), at(s0, out, y1), n, col, s1 - s0, y1 - y0, kind);
    if (out < .1) return;
    quad(at(s0, -.1, y1), at(s0, out, y1), at(s1, out, y1), at(s1, -.1, y1), [0, 1, 0], col); quad(at(s0, out, y0), at(s0, -.1, y0), at(s1, -.1, y0), at(s1, out, y0), [0, -1, 0], col);
    quad(at(s0, -.1, y0), at(s0, out, y0), at(s0, out, y1), at(s0, -.1, y1), [-dx, 0, -dz], col); quad(at(s1, out, y0), at(s1, -.1, y0), at(s1, -.1, y1), at(s1, out, y1), [dx, 0, dz], col);
  };
  const base = Math.max(...PODIUM.map(f => ground(f[0], f[1])));
  PODIUM.forEach((f, i) => {
    const L = Math.hypot(f[2] - f[0], f[3] - f[1]), n = Math.max(1, Math.round(L / 6.5));
    slab(f, 0, L, base + FLOOR, base + GLASS_TOP, .07, TEAL, 1);
    for (let k = 0; k <= n; k++) { const s = .55 + (L - 1.1) * k / n; slab(f, s - .55, s + .55, base + FLOOR, base + GLASS_TOP, .4, BLUE); }
    // the cornice between shops and flats: dark, stone, dark
    slab(f, -.5, L + .5, base + GLASS_TOP, base + GLASS_TOP + .8, .5, DARK); slab(f, -.3, L + .3, base + GLASS_TOP + .8, base + GLASS_TOP + 2.4, .32, STONE); slab(f, -.5, L + .5, base + GLASS_TOP + 2.4, base + GLASS_TOP + 3, .5, DARK);
    if (!i) for (const r of RIBS) slab(f, r * L - .35, r * L + .35, base + GLASS_TOP + 3, base + ROOF[0] - 1, .22, PALE);
  });
  for (const [i, a, b, y0, y1] of FRAMES) {
    const f = PODIUM[i], L = Math.hypot(f[2] - f[0], f[3] - f[1]), s0 = a * L, s1 = b * L;
    slab(f, s0, s0 + .7, base + y0, base + y1, .5, DEEP); slab(f, s1 - .7, s1, base + y0, base + y1, .5, DEEP); slab(f, s0, s1, base + y1, base + y1 + .9, .55, DEEP);
  }
  // prism or pyramid with a square plan turned by yaw
  const tower = (x, z, r, y0, y1, r1, yaw, col) => {
    const q = (k, rr) => { const a = yaw + Math.PI / 4 + k * Math.PI / 2; return [x + Math.cos(a) * rr * Math.SQRT2, z + Math.sin(a) * rr * Math.SQRT2]; };
    for (let k = 0; k < 4; k++) {
      const [ax, az] = q(k + 1, r), [bx, bz] = q(k, r), [cx, cz] = q(k, r1), [dx, dz] = q(k + 1, r1), m = yaw + Math.PI / 2 * (k + 1), H = y1 - y0, s = Math.hypot(H, r - r1), n = [Math.cos(m) * H / s, (r - r1) / s, Math.sin(m) * H / s];
      if (r1 > .05) quad([ax, y0, az], [bx, y0, bz], [cx, y1, cz], [dx, y1, dz], n, col); else tri([ax, y0, az], [bx, y0, bz], [x, y1, z], n, col);
    }
    if (r1 > .05) { const [a, b, c, d] = [0, 1, 2, 3].map(k => { const [u, v] = q(k, r1); return [u, y1, v]; }); quad(d, c, b, a, [0, 1, 0], col); }
  };
  // masts on the two roofs
  for (const [x, z, h] of [[-2193, 9314, ROOF[0]], [-2172, 9281, ROOF[1]]]) { tower(x, z, .35, base + h, base + h + 4, .3, .4, STEEL); tower(x, z, .12, base + h + 4, base + h + 11, .06, .4, STEEL); }
  const cb = ground(-2010, 9300);
  for (const [x, z, r, top, spire] of TOWERS) {
    tower(x, z, r, cb, cb + top - 1.2, r, CHURCH_YAW, BRICK); tower(x, z, r + .25, cb + top - 1.2, cb + top, r + .25, CHURCH_YAW, SLATE);
    if (!spire) { tower(x, z, r, cb + top, cb + top + 2, 0, CHURCH_YAW, SLATE); continue; }
    tower(x, z, r * .82, cb + top, cb + spire, 0, CHURCH_YAW, SLATE);
    for (const k of [0, 1, 2, 3]) { const a = CHURCH_YAW + Math.PI / 4 + k * Math.PI / 2; tower(x + Math.cos(a) * r * 1.15, z + Math.sin(a) * r * 1.15, .4, cb + top, cb + top + 3.6, 0, CHURCH_YAW, SLATE); }
  }
  return { P, N, C, U, tris: P.length / 9 };
}

export function createSnuNorth({ THREE }, scene) {
  const G = () => globalThis.__game, uGlow = { value: 0 };
  let mesh = null, dead = false, lamp = null, away = 0;
  function build(g) {
    const { P, N, C, U } = parts(g.heightAt), geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(N.map(v => Math.round(v * 127))), 3, true));
    geo.setAttribute('color', new THREE.BufferAttribute(new Uint16Array(C.map(v => Math.round(v * 65535))), 3, true)); geo.setAttribute('aPane', new THREE.BufferAttribute(new Float32Array(U), 3));
    geo.computeBoundingSphere();
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: 0, envMapIntensity: .6 });
    m.onBeforeCompile = s => {
      s.uniforms.uGlow = uGlow;
      s.vertexShader = 'attribute vec3 aPane;varying vec3 vPane;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPane=aPane;');
      s.fragmentShader = 'varying vec3 vPane;uniform float uGlow;\nfloat nH(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}\n' + s.fragmentShader
        // panes 1.3 m wide, two to a storey of 3.45 m; the bars fade out where they are thinner than a pixel
        .replace('#include <color_fragment>', `#include <color_fragment>
vec2 nC=vPane.xy/vec2(1.3,1.725),nF=fract(nC),nW=fwidth(nC);float nPane=step(.5,vPane.z),nT=nH(floor(nC)),nBar=0.;
if(nPane>.5){vec2 e=smoothstep(vec2(0.),nW+.001,min(nF,1.-nF)-vec2(.035,.026));nBar=(1.-e.x*e.y)*(1.-smoothstep(.25,.7,max(nW.x,nW.y)));diffuseColor.rgb*=mix(.62+.7*nT,1.,smoothstep(.3,1.,max(nW.x,nW.y)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.045,.045),nBar*.8);}`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif(nPane>.5)roughnessFactor=mix(.16,.7,nBar);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(nPane>.5)totalEmissiveRadiance+=vec3(1.,.9,.72)*uGlow*(1.-nBar)*step(.55,nH(floor(nC*vec2(.34,.5))+7.))*(.12+.2*nT);');
    };
    m.customProgramCacheKey = () => 'snu-north-1';
    mesh = new THREE.Mesh(geo, m); mesh.name = 'snu-north'; mesh.receiveShadow = true; scene.add(mesh);
  }
  const drop = () => { if (!mesh) return; mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); mesh = null; };
  const tick = setInterval(() => {
    const g = G(), p = g?.st?.pos;
    if (dead || !p || !g.heightAt) return;
    const near = Math.hypot(p.x - MID[0], p.z - MID[1]) < SHOW;
    if (!near) { if (mesh) { mesh.visible = false; if (++away > 45) drop(); } return; }
    away = 0;
    // the walls must be there first: a podium without its towers would hang in the air
    if (!mesh) { if (!g.streamer?.isChunkLoaded?.(-5, 18)) return; build(g); }
    mesh.visible = true;
    lamp ||= scene.getObjectByName?.('streetlight-pools') || null; uGlow.value = lamp?.material?.uniforms?.uGlow?.value || 0;
  }, 1000);
  return { get mesh() { return mesh; }, dispose() { dead = true; clearInterval(tick); drop(); } };
}
