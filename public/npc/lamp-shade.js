// Shadows cast by street lamps at night. A walker or a car standing under a lamp blocks it, so the ground behind, on the
// side away from the lamp, loses that lamp's light. One transparent batch, only while lamps are lit: the nearest lit
// walkers (with the player) and the nearest lit cars, each with its two strongest lamps.
//
// The lamps and their light are the ones the street glow map draws (app-ext/street-glow.js: glowSources and falloff), so a
// shadow lies where the paving is lit. Shop fronts light the map too but cast no shadow here.
//
// The geometry is exact for a point lamp H above the ground: a point at height z, a distance d from the lamp, lands
// d * z / (H - z) further out, and widths grow by (d + a) / d at a metres behind the feet. A shadow only removes the light
// of its own lamp, so it is as deep as that lamp's share of the light on the paving at the caster's feet. The rest is
// estimated: FLOOR (the light that is not from the lamps), DARK, the body outline, vehicle heights and the soft edge.
// Lamp heads are points here, the real luminaire is about half a metre long.
//
// The realistic people (public/people) are drawn from joints, and so are their shadows: sixteen joints of the body as
// it is posed this frame are thrown onto the paving one by one and joined by LIMBS, so legs stride and arms swing in
// the shadow as they do in the person. Whoever is not posed this frame (out of the picture, far away)
// keeps the standing outline.
import { glowSources, falloff } from '../app-ext/street-glow.js';

export const PER = 2, WALKERS = 24, CARS = 12, QUADS = (WALKERS + CARS) * PER, NEAR = 48;
// Light on the paving that is not from these lamps (sky, shop fronts, traffic), against one street lamp at its foot:
// at night and at dusk (estimate).
export const FLOOR = [.15, .7];
export const DARK = .85, MIN_SHARE = .07, MIN_LIGHT = .1, MAX_LEN = 7, CAR_LEN = 9, RANGE = 26, CAR_RANGE = 40, REACH = 96, MOVE = 6;
// Vehicle roof heights in metres (estimates, the meshes carry no height).
export const tall = a => a.isBus ? 3.1 : a.wid < 1 ? 1.45 : /truck|van|box|delivery|suv|fire|ambul/.test(a.kind || '') ? 1.95 : 1.48;

// The joints a shadow is made of. Point 1 is the crown, CROWN above the Head joint along the head's own axis, and
// points 6 and 9 are the middle of each hand, PALM past the wrist. Lengths are for a body with LEG of thigh and shin.
export const JOINTS = ['Head', 'Head', 'Neck', 'Hips', 'UpperArm.L', 'LowerArm.L', 'Wrist.L', 'UpperArm.R', 'LowerArm.R', 'Wrist.R',
  'UpperLeg.L', 'LowerLeg.L', 'Foot.L', 'UpperLeg.R', 'LowerLeg.R', 'Foot.R'];
export const LEG = .84, CROWN = .1, PALM = .075;
// Each limb: the two points it joins and its half width at either end, in metres (estimates, clothes included).
export const LIMBS = [[0, 1, .095, .095], [2, 0, .058, .058], [3, 2, .135, .105], [4, 10, .085, .095], [7, 13, .085, .095],
  [4, 5, .058, .047], [5, 6, .045, .04], [7, 8, .058, .047], [8, 9, .045, .04],
  [10, 11, .09, .06], [11, 12, .058, .047], [13, 14, .09, .06], [14, 15, .058, .047]];
// A row of the joint table: eight texels of two points each (across, along), then four of how much each point's
// shadow has grown.
export const ROW = 12;

const { min, max, abs, hypot, sqrt } = Math;
const _e = new Float32Array(NEAR), _src = [], _d = new Float32Array(NEAR);
// The lamps around (x, z), nearest first, as records of six: x, height of the light, z, strength, height above the foot
// and reach, the same sources the glow map is drawn from. Returns how many.
export function nearLamps(lights, x, z, out) {
  let n = 0;
  for (const s of glowSources(lights.lamps || [], lights.lowLamps || [], [], 1, _src)) {
    const d = (s.x - x) ** 2 + (s.z - z) ** 2;
    if (!(d < REACH * REACH) || n === NEAR && d >= _d[n - 1]) continue;
    let j = min(n, NEAR - 1);
    for (; j && _d[j - 1] > d; j--) { _d[j] = _d[j - 1]; out.copyWithin(j * 6, j * 6 - 6, j * 6); }
    _d[j] = d; out[j * 6] = s.x; out[j * 6 + 1] = s.y + s.h; out[j * 6 + 2] = s.z; out[j * 6 + 3] = s.k; out[j * 6 + 4] = s.h; out[j * 6 + 5] = s.r;
    if (n < NEAR) n++;
  }
  _src.length = 0;
  return n;
}
// Light from lamp i on the ground at (x, y, z), as the glow map adds it. A lamp on another deck gives none.
export function light(L, i, x, y, z) {
  const o = i * 6, H = L[o + 1] - y;
  if (!(H > 1.5 && H < 16)) return 0;
  const r2 = (x - L[o]) ** 2 + (z - L[o + 2]) ** 2, edge = 1 - r2 / (L[o + 5] * L[o + 5]);
  return edge > 0 ? L[o + 3] * edge * edge * falloff(sqrt(r2), L[o + 4]) : 0;
}
// The lamps that light a caster of height h standing at (x, y, z), strongest first. Writes up to PER records of
// [unit direction away from the lamp x, z, distance to the lamp, shadow length, the lamp's share of the light] and
// returns how many. floor is the light there that no lamp gives.
export function casts(L, n, x, y, z, h, floor, out, limit = MAX_LEN) {
  let total = floor, count = 0;
  for (let i = 0; i < n; i++) total += _e[i] = light(L, i, x, y, z);
  for (let k = 0; k < PER; k++) {
    let best = -1, e = 0;
    for (let i = 0; i < n; i++) if (_e[i] > e) { e = _e[i]; best = i; }
    if (best < 0 || e / total < MIN_SHARE) break;
    _e[best] = 0;
    const o = best * 6, H = L[o + 1] - y, dx = x - L[o], dz = z - L[o + 2], d = hypot(dx, dz);
    // Straight under the lamp the shadow stays beneath the caster. A lamp no higher than the caster throws none that ends.
    if (d < .05 || H < h + .4) continue;
    const q = count++ * 5;
    out[q] = dx / d; out[q + 1] = dz / d; out[q + 2] = d; out[q + 3] = min(limit, h * d / (H - h)); out[q + 4] = e / total;
  }
  return count;
}
// Whether a lamp lights the point well enough for its caster to be worth a place in the batch.
export function lit(L, n, x, y, z) {
  for (let i = 0; i < n; i++) if (light(L, i, x, y, z) >= MIN_LIGHT) return true;
  return false;
}

const vertex = `
  attribute vec2 aQ;
  attribute vec4 aA, aB;
  uniform highp sampler2D uJoints;
  varying vec4 A, B;
  flat varying vec4 vP[8];
  flat varying vec4 vS[4];
  void main(){
    A=aA; B=vec4(aB.xy,aQ);
    for(int i=0;i<8;i++) vP[i]=vec4(0.);
    for(int i=0;i<4;i++) vS[i]=vec4(1.);
    if(aA.w<-.5){
      int row=int(aA.x+.5);
      for(int i=0;i<8;i++) vP[i]=texelFetch(uJoints,ivec2(i,row),0);
      for(int i=0;i<4;i++) vS[i]=texelFetch(uJoints,ivec2(8+i,row),0);
    }
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;
// B = (depth, roof scale, q). q = (across, behind the feet), in metres on the paving.
// A.w is 0 for a standing outline: A = (length, lamp distance, height / 1.7).
// A.w is -1 for a body of joints: A = (row of the joint table, 0, size of the body).
// Otherwise a box in the car's own axes: A = (sweep of the roof outline x, z, half width, half length).
const point = i => `vP[${i >> 1}].${i & 1 ? 'zw' : 'xy'}`, grown = i => `vS[${i >> 2}].${'xyzw'[i & 3]}`;
const fragment = `
  varying vec4 A, B;
  flat varying vec4 vP[8];
  flat varying vec4 vS[4];
  float box(vec2 p, vec2 e){ vec2 d=abs(p)-e+.22; return length(max(d,0.))+min(max(d.x,d.y),0.)-.22; }
  // One limb: a rod between two thrown joints. Higher up the shadow is wider and, the lamp being no point, softer.
  float limb(vec2 p, vec2 a, vec2 b, float ra, float rb, float sa, float sb, float px){
    vec2 pa=p-a, ba=b-a;
    float t=clamp(dot(pa,ba)/max(dot(ba,ba),1e-6),0.,1.), s=mix(sa,sb,t), soft=.02+.25*(s-1.)+px;
    return 1.-smoothstep(-soft,soft,length(pa-ba*t)-mix(ra*sa,rb*sb,t)*A.z);
  }
  void main(){
    vec2 q=B.zw;
    float a=0.;
    if(A.w<-.5){
      float px=.7*length(fwidth(q));
${LIMBS.map(([i, j, ra, rb]) => `      a=max(a,limb(q,${point(i)},${point(j)},${ra},${rb},${grown(i)},${grown(j)},px));`).join('\n')}
    }else if(A.w==0.){
      float L=A.x, d=A.y, along=q.y;
      if(along>0.&&along<L){
        // height fraction of the body that lands here, then its half width at that height
        float t=along*(d+L)/(L*(d+along));
        float body=mix(.12,.215,smoothstep(.42,.56,t))*(1.-.62*smoothstep(.80,.86,t));
        float hd=(t-.935)/.065, head=.105*sqrt(max(0.,1.-hd*hd));
        float grow=(d+along)/d;
        float wide=max(body,head)*A.z*grow, soft=(.03+.10*t)*grow;
        a=(1.-smoothstep(wide-soft,wide+soft,abs(q.x)))*smoothstep(0.,.08,along);
      }
    }else{
      float m=9.;
      for(int i=0;i<6;i++){
        float u=float(i)*.2;
        m=min(m,box(q-A.xy*u,A.zw*(1.+u*(B.y-1.)))/(.07+.24*u));
      }
      a=1.-smoothstep(-1.,1.,m);
    }
    if(a<.004)discard;
    gl_FragColor=vec4(.006,.008,.016,a*B.x);
    #include <colorspace_fragment>
  }`;

export function lampShade(T, scene) {
  const geo = new T.BufferGeometry(), F = s => new T.BufferAttribute(new Float32Array(QUADS * 4 * s), s).setUsage(T.DynamicDrawUsage);
  const xyz = F(3), aQ = F(2), aA = F(4), aB = F(4), indices = [];
  for (let i = 0; i < QUADS; i++) { const j = 4 * i; indices.push(j, j + 2, j + 1, j, j + 3, j + 2); }
  geo.setIndex(indices);
  geo.setAttribute('position', xyz); geo.setAttribute('aQ', aQ); geo.setAttribute('aA', aA); geo.setAttribute('aB', aB);
  // The joint table: a row for each quad that shows a body of joints.
  // (1015 is FloatType: the game's own build of three leaves that name out)
  const table = new T.DataTexture(new Float32Array(QUADS * ROW * 4), ROW, QUADS, T.RGBAFormat, 1015), rows = table.image.data;
  table.needsUpdate = true;
  const mat = new T.ShaderMaterial({ uniforms: { uJoints: { value: table } }, vertexShader: vertex, fragmentShader: fragment, transparent: true,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, toneMapped: false });
  const mesh = new T.Mesh(geo, mat);
  mesh.name = 'lamp-shade';
  mesh.visible = mesh.frustumCulled = false;
  mesh.renderOrder = 3; // after the contact shadows and anything else laid on the paving
  scene.add(mesh);
  const L = new Float32Array(NEAR * 6), hit = new Float32Array(PER * 5), stats = { lamps: 0, walkers: 0, bodies: 0, cars: 0, quads: 0 };
  const nearW = new Float32Array(WALKERS * 6), distW = new Float32Array(WALKERS), nearP = new Array(WALKERS), nearC = new Array(CARS), distC = new Float32Array(CARS);
  const _a = [0, 0, 0, 0], _b = [0, 0, 0, 0], J = new Float32Array(JOINTS.length * 3), root = [0, 0, 0], taken = new Map();
  // What a joint of the realistic people is read into (people/pose.js hands out the rows of a 3x4 matrix): where it
  // is and which way its own axis points up.
  const _m = { x: 0, y: 0, z: 0, ux: 0, uy: 0, uz: 0, set(a, b, c, d, e, f, g, h, i, j, k, l) { this.x = d; this.y = h; this.z = l; this.ux = b; this.uy = f; this.uz = j; return this; } };
  let count = 0, n = 0, floor = FLOOR[0], seen, lx = Infinity, lz = Infinity, low0, low1, bodies = 0, own = null, ownBones = null, ownAt = 0, frame = 0;
  function corner(i, x, y, z, qx, qz) {
    xyz.setXYZ(i, x, y, z); aQ.setXY(i, qx, qz);
    aA.setXYZW(i, _a[0], _a[1], _a[2], _a[3]); aB.setXYZW(i, _b[0], _b[1], _b[2], _b[3]);
  }
  // A standing figure: a strip from the feet, away from the lamp, following the ground where the terrain is known.
  function figure(x, y, z, h, alpha, ground) {
    const c = casts(L, n, x, y, z, h, floor, hit);
    for (let k = 0; k < c && count < QUADS; k++) {
      const o = k * 5, ux = hit[o], uz = hit[o + 1], d = hit[o + 2], len = hit[o + 3];
      const r = h / 1.7, w = (.26 * r + .16) * (d + len) / d, back = -.05, far = len + .05;
      let rise = 0;
      if (ground) {
        const g0 = ground(x, z), g1 = ground(x + ux * len, z + uz * len);
        if (abs(g0 - y) < .6 && Number.isFinite(g1)) rise = max(-.25 * len, min(.25 * len, g1 - g0));
      }
      _a[0] = len; _a[1] = d; _a[2] = r; _a[3] = 0;
      _b[0] = DARK * alpha * hit[o + 4]; _b[1] = 1; _b[2] = _b[3] = 0;
      const i = count++ * 4, px = uz * w, pz = -ux * w, y0 = y + .03 + rise * back / len, y1 = y + .03 + rise * far / len;
      corner(i, x + ux * back - px, y0, z + uz * back - pz, -w, back);
      corner(i + 1, x + ux * back + px, y0, z + uz * back + pz, w, back);
      corner(i + 2, x + ux * far + px, y1, z + uz * far + pz, w, far);
      corner(i + 3, x + ux * far - px, y1, z + uz * far - pz, -w, far);
    }
  }
  // The crown and the hands are not joints of their own. Returns the size of the body against one with LEG of leg.
  function finish(hx, hy, hz) {
    const len = (a, b) => hypot(J[a * 3] - J[b * 3], J[a * 3 + 1] - J[b * 3 + 1], J[a * 3 + 2] - J[b * 3 + 2]);
    const k = (len(10, 11) + len(11, 12) + len(13, 14) + len(14, 15)) / (2 * LEG), up = hypot(hx, hy, hz) || 1;
    J[3] += hx / up * CROWN * k; J[4] += hy / up * CROWN * k; J[5] += hz / up * CROWN * k;
    for (const w of [6, 9]) {
      const e = w - 1, l = len(w, e) || 1, f = PALM * k / l;
      for (let c = 0; c < 3; c++) J[w * 3 + c] += (J[w * 3 + c] - J[e * 3 + c]) * f;
    }
    return k;
  }
  // The joints of one of the crowd as they were posed this frame, about the spot the person stands on. Nobody who is
  // drawn from a baked walk (far away) or not at all (out of the picture) has them.
  function posed(p, origin) {
    if (!p.own || !p.joint('Root', _m)) return 0;
    const rx = _m.x, ry = _m.y, rz = _m.z;
    let hx = 0, hy = 1, hz = 0;
    for (let i = 0; i < JOINTS.length; i++) {
      if (!p.joint(JOINTS[i], _m)) return 0;
      J[i * 3] = _m.x - rx; J[i * 3 + 1] = _m.y - ry; J[i * 3 + 2] = _m.z - rz;
      if (!i) { hx = _m.ux; hy = _m.uy; hz = _m.uz; }
    }
    root[0] = rx + origin.x; root[1] = ry + origin.y; root[2] = rz + origin.z;
    return finish(hx, hy, hz);
  }
  // The player's own body (people/player.js) is a skinned figure under the group 'player'. Its joints are those of
  // the last picture, so they are taken about the figure and set down where the player is now.
  function playerBody(player) {
    if ((own ? !own.parent || !own.visible : true) && frame > ownAt) {
      ownAt = frame + 90; own = ownBones = null;
      const host = scene.children.find(o => o.name === 'player');
      const body = host?.children.find(o => o.userData?.look && o.visible);
      let skin = null; body?.traverse(o => { if (!skin && o.isSkinnedMesh) skin = o; });
      const by = skin && new Map(skin.skeleton.bones.map(b => [b.name, b]));
      const bones = by && JOINTS.map(name => by.get(name) || by.get(name.replace('.', '')));
      if (bones?.every(Boolean)) { own = body; ownBones = bones; }
    }
    if (!own?.visible || !own.parent?.visible) return 0;
    const o = own.parent.matrixWorld.elements;
    for (let i = 0; i < JOINTS.length; i++) { const e = ownBones[i].matrixWorld.elements; J[i * 3] = e[12] - o[12]; J[i * 3 + 1] = e[13] - o[13]; J[i * 3 + 2] = e[14] - o[14]; }
    const h = ownBones[0].matrixWorld.elements;
    root[0] = player.x; root[1] = player.y; root[2] = player.z;
    return finish(h[4], h[5], h[6]);
  }
  // A body of joints (J, about root): every joint thrown onto the paving from each lamp that lights the spot, in a
  // quad that holds them all. size: of the body. A joint at height j lands (lamp height) / (lamp height - j) times as
  // far from the foot of the lamp as it stands, and its limb is as much wider there.
  function joints(size, alpha, ground) {
    const x = root[0], y = root[1], z = root[2];
    let top = .5; for (let i = 1; i < J.length; i += 3) top = max(top, J[i]);
    top += LIMBS[0][3] * size;
    const c = casts(L, n, x, y, z, top, floor, hit);
    for (let k = 0; k < c && count < QUADS; k++) {
      const o = k * 5, ux = hit[o], uz = hit[o + 1], d = hit[o + 2], len = hit[o + 3], H = top * d / len + top, r = count * ROW * 4;
      let a0 = Infinity, a1 = -Infinity, c0 = Infinity, c1 = -Infinity, most = 1;
      for (let i = 0; i < JOINTS.length; i++) {
        const jx = J[i * 3], jz = J[i * 3 + 2], s = H / (H - max(0, min(top, J[i * 3 + 1])));
        const along = (jx * ux + jz * uz + d) * s - d, across = (jx * uz - jz * ux) * s;
        rows[r + i * 2] = across; rows[r + i * 2 + 1] = along; rows[r + 32 + i] = s;
        a0 = min(a0, along); a1 = max(a1, along); c0 = min(c0, across); c1 = max(c1, across); most = max(most, s);
      }
      const pad = (.14 * size + .25) * most; a0 -= pad; a1 += pad; c0 -= pad; c1 += pad;
      let rise = 0;
      if (ground) {
        const g0 = ground(x, z), g1 = ground(x + ux * len, z + uz * len);
        if (abs(g0 - y) < .6 && Number.isFinite(g1)) rise = max(-.25 * len, min(.25 * len, g1 - g0)) / len;
      }
      _a[0] = count; _a[1] = 0; _a[2] = size; _a[3] = -1;
      _b[0] = DARK * alpha * hit[o + 4]; _b[1] = 1; _b[2] = _b[3] = 0;
      const i = count++ * 4;
      for (let v = 0; v < 4; v++) {
        const across = v === 0 || v === 3 ? c0 : c1, along = v < 2 ? a0 : a1;
        corner(i + v, x + ux * along + uz * across, y + .03 + rise * along, z + uz * along - ux * across, across, along);
      }
      bodies++;
    }
  }
  // A vehicle: its outline swept out to the outline of its roof as the lamp sees it, laid in the car's own plane
  // (the visible transform, so banked and pitched roads and bridges are followed).
  function chassis(m, k, wid, len, h, alpha) {
    const x = m[k + 12], y = m[k + 13], z = m[k + 14];
    if (m[k + 5] < .85) return;
    const c = casts(L, n, x, y, z, h, floor, hit, CAR_LEN);
    const Xx = m[k], Xy = m[k + 1], Xz = m[k + 2], Zx = m[k + 8], Zy = m[k + 9], Zz = m[k + 10], ex = wid * .5, ez = len * .5;
    for (let j = 0; j < c && count < QUADS; j++) {
      const o = j * 5, d = hit[o + 2], run = hit[o + 3], s = 1 + run / d;
      // sweep of the outline centre in the car's axes, and the box that holds every stage of it
      const vx = (hit[o] * Xx + hit[o + 1] * Xz) * run, vz = (hit[o] * Zx + hit[o + 1] * Zz) * run, pad = .45;
      const x0 = min(-ex, vx - ex * s) - pad, x1 = max(ex, vx + ex * s) + pad, z0 = min(-ez, vz - ez * s) - pad, z1 = max(ez, vz + ez * s) + pad;
      _a[0] = vx; _a[1] = vz; _a[2] = ex; _a[3] = ez;
      _b[0] = DARK * alpha * hit[o + 4]; _b[1] = s; _b[2] = _b[3] = 0;
      const i = count++ * 4;
      for (let v = 0; v < 4; v++) {
        const a = v === 0 || v === 3 ? x0 : x1, b = v < 2 ? z0 : z1;
        corner(i + v, x + a * Xx + b * Zx, y + .04 + a * Xy + b * Zy, z + a * Xz + b * Zz, a, b);
      }
    }
  }
  const fade = (d, r, f) => min(1, (r * r - d) / (r * r - f * f));
  // Keep the nearest lit walkers: x, y, z, height and fade, sorted by the squared distance d.
  let nw = 0;
  function walker(x, y, z, h, a, d, who = null) {
    if (!(d < RANGE * RANGE) || nw === WALKERS && d >= distW[nw - 1] || !lit(L, n, x, y, z)) return;
    let j = min(nw, WALKERS - 1);
    for (; j && distW[j - 1] > d; j--) { distW[j] = distW[j - 1]; nearP[j] = nearP[j - 1]; nearW.copyWithin(j * 6, j * 6 - 6, j * 6); }
    distW[j] = d; nearP[j] = who; nearW[j * 6] = x; nearW[j * 6 + 1] = y; nearW[j * 6 + 2] = z; nearW[j * 6 + 3] = h; nearW[j * 6 + 4] = a;
    if (nw < WALKERS) nw++;
  }
  // lights: the street lamp layer (lamps, lowLamps, glow, version). crowd: the ambient tier's
  // nearby walkers, with the whole simulation in crowd.sim when the tier publishes it. night: false at dusk.
  // people: everybody who is drawn (people/levels.js). Everybody near and
  // in the picture is in people.people, citizens and the walkers of the crowd alike; a walker of the crowd who is out of
  // the picture is only in crowd.sim.
  function update(lights, player, showPlayer, night, game, crowd, people) {
    count = nw = bodies = stats.walkers = stats.cars = stats.bodies = 0; frame++;
    const glow = lights?.glow || 0, px = player.x, pz = player.z, low = lights?.lowLamps;
    if (!(glow > .01)) return hide();
    // The list is drawn up again after a walk of MOVE metres or when lamps were placed anew.
    if (lights.version !== seen || (px - lx) ** 2 + (pz - lz) ** 2 > MOVE * MOVE || low?.[0] !== low0 || low?.[1] !== low1) {
      seen = lights.version; lx = px; lz = pz; low0 = low?.[0]; low1 = low?.[1];
      n = nearLamps(lights, px, pz, L);
    }
    stats.lamps = n;
    if (!n) return hide();
    // Lamps come up through dusk (glow squared, as the map) while the sky still lights the paving.
    floor = FLOOR[night ? 0 : 1] / max(.05, glow * glow);
    const ground = typeof game?.heightAt === 'function' ? game.heightAt : null;
    // In a room the crowd is drawn there, away from the street and its lamps.
    const origin = people?.group?.parent === scene ? people.group.position : null;
    if (origin) for (const p of people.people.values()) {
      if (!p.visible || !p.mesh) continue;
      const q = p.position, d = (q.x - px) ** 2 + (q.z - pz) ** 2;
      if (d < RANGE * RANGE) { taken.set(q.x, q.z); walker(q.x, q.y, q.z, 1.7 * (p.size || 1), 1, d, p); }
    }
    const S = crowd?.length ? crowd.sim : null;
    // A full list may omit a nearby walker. Only reuse a complete
    // square when the entire lamp range is still inside it.
    const margin = crowd?.reach - RANGE;
    const near = S && margin >= 0 && abs(crowd.x - px) <= margin && abs(crowd.z - pz) <= margin;
    if (people && !origin) { /* nobody is in the street */ } else if (!near && S?.x && S.fade) {
      // a walker who is one of the people above stands exactly where the simulation put them
      for (let i = 0, end = S.slotEnd ?? S.N; i < end; i++) {
        if (!S.ch[i] || !(S.fade[i] > 0)) continue;
        const x = S.x[i], z = S.z[i], d = (x - px) ** 2 + (z - pz) ** 2;
        if (d < RANGE * RANGE && (!taken.size || taken.get(x) !== z)) walker(x, S.y[i], z, 1.7, S.fade[i], d);
      }
    } else if (crowd) for (const a of crowd) if (a.shade > 0 && (!near || !taken.size || taken.get(a.x) !== a.z)) walker(a.x, a.y, a.z, 1.7, a.shade, (a.x - px) ** 2 + (a.z - pz) ** 2);
    taken.clear();
    if (showPlayer) {
      const size = playerBody(player);
      if (size) joints(size, 1, ground); else figure(px, player.y, pz, 1.7, 1, ground);
    }
    for (let i = 0; i < nw && count < WALKERS * PER; i++) {
      const o = i * 6, alpha = nearW[o + 4] * fade(distW[i], RANGE, 18), size = nearP[i] ? posed(nearP[i], origin) : 0;
      if (size) joints(size, alpha, ground); else figure(nearW[o], nearW[o + 1], nearW[o + 2], nearW[o + 3], alpha, ground);
    }
    nearP.fill(null);
    stats.walkers = count; stats.bodies = bodies;
    const traffic = game?.traffic;
    let c = 0;
    for (const list of [traffic?.agents, traffic?.parked]) if (list) for (const car of list) {
      if (!(car.active || car.parked) || car.skid?.height || car.skid?.tip || !car.im || !(car.wid > 0 && car.len > 0)) continue;
      const M = car.im.instanceMatrix.array, k = car.slot * 16, d = (M[k + 12] - px) ** 2 + (M[k + 14] - pz) ** 2;
      if (!(d < CAR_RANGE * CAR_RANGE) || c === CARS && d >= distC[c - 1] || abs(M[k + 13] - player.y) > 9) continue;
      if (M[k] * M[k] + M[k + 2] * M[k + 2] < 1e-6 || !lit(L, n, M[k + 12], M[k + 13], M[k + 14])) continue; // a hidden slot
      let j = min(c, CARS - 1);
      for (; j && distC[j - 1] > d; j--) { nearC[j] = nearC[j - 1]; distC[j] = distC[j - 1]; }
      nearC[j] = car; distC[j] = d;
      if (c < CARS) c++;
    }
    const fleet = game?.fleet, own = game?.st?.car, body = fleet?.root;
    if (body?.visible && !fleet.isAircraft && own && !own.impactAir && !own.vy && fleet.currentSpec) {
      body.updateMatrix();
      chassis(body.matrix.elements, 0, fleet.currentSpec.width, fleet.currentSpec.length, fleet.currentSpec.height || 1.5, 1);
    }
    for (let i = 0; i < c; i++) {
      const car = nearC[i];
      chassis(car.im.instanceMatrix.array, car.slot * 16, car.wid, car.len, tall(car), fade(distC[i], CAR_RANGE, 28));
    }
    nearC.fill(undefined);
    stats.cars = count - stats.walkers; stats.quads = count;
    if (!count) return hide();
    geo.setDrawRange(0, count * 6);
    for (const a of [xyz, aQ, aA, aB]) { a.clearUpdateRanges(); a.addUpdateRange(0, count * 4 * a.itemSize); a.needsUpdate = true; }
    if (bodies) table.needsUpdate = true;
    mesh.visible = true;
  }
  function hide() { mesh.visible = false; stats.quads = 0; }
  function dispose() { scene.remove(mesh); geo.dispose(); mat.dispose(); table.dispose(); own = ownBones = null; }
  return { update, hide, dispose, stats, mesh };
}
