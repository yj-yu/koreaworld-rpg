// The sika deer of Seoul Forest: six animals in ONE mesh and one draw. Every corner knows its animal and its part (leg, shin, neck, head, ear,
// tail); a small addition to the Lambert shader swings the legs, bends the neck and turns the head. Spots are worked out per pixel on the
// resting animal, so that they stay sharp from a hand's breadth away. The brain (herdStep) is plain arithmetic, no three, for the node test.
//   Looks follow pictures of the real animals on Wikimedia Commons ("Sika Deer - Seoul Forest" 1 to 4): brown back, four rows of white spots,
//   pale belly and shins, white rump with a dark edge, long ears. Winter coat: grey brown, spots faint. Antlers: hard from September, cast in
//   April, in velvet from June to August. ESTIMATES: number shown (six), names, sizes per animal (shoulder 0.62 to 0.92 m), all distances and times.
const { hypot, sin, cos, PI, max, min, atan2, exp, floor, abs, sign } = Math;
export const HERD = [
  { name: '도토리', kind: 'stag', k: 1.06 }, { name: '봄이', kind: 'doe', k: .96 }, { name: '단비', kind: 'doe', k: .92 },
  { name: '솔이', kind: 'doe', k: .98 }, { name: '콩이', kind: 'fawn', k: .72 }, { name: '바람이', kind: 'young', k: .9 },
];
export const antlers = month => month >= 9 || month <= 3 ? 'hard' : month >= 6 ? 'velvet' : 'none';
export const winterCoat = month => month >= 10 || month <= 4;

// ---- shape. Rest pose: +z is the way it looks, y up, metres, for a shoulder of 0.86 m
const PART = { body: 0, neck: 1, head: 2, leg: 3, ear: 11, tail: 12 }, NECK = [.80, .40], ATLAS = [1.20, .665];
/** corners of the whole herd: { n, p, v (normals), c, a: [animal, part, weight, spots] } */
export function herdShape(month = 12) {
  const P = [], N = [], C = [], A = [], cold = winterCoat(month), horn = antlers(month);
  const FUR = cold ? [.475, .385, .30] : [.60, .385, .245], BACK = cold ? [.31, .24, .185] : [.40, .235, .145], BELLY = cold ? [.66, .59, .50] : [.78, .66, .53], SHIN = cold ? [.55, .455, .36] : [.69, .51, .37], WHITE = [.90, .87, .81], BLACK = [.06, .05, .05], NOSE = [.09, .08, .08], MUZ = [.62, .55, .47], EAR = [.66, .54, .46], HORN = horn === 'velvet' ? [.42, .30, .22] : [.50, .41, .30];
  let id = 0, k = 1;
  const push = (p, n, c, part, w, s) => { P.push(p[0] * k, p[1] * k, p[2] * k); const l = hypot(...n) || 1; N.push(n[0] / l, n[1] / l, n[2] / l); for (const v of c) C.push(max(0, min(1, v)) ** 2.2); A.push(id, part, w, s); };
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  // tube through sections { y, z, rx, r, dy, dz: way it runs, col(t) with t from -1 below to 1 on top, w, s }
  const tube = (Q, n, part, cap = 3) => {
    const R = Q.map(q => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI, u = sin(a), v = cos(a), l = hypot(q.dy, q.dz) || 1, ny = q.dz / l, nz = -q.dy / l; return { p: [(q.x || 0) + u * q.rx, q.y + v * q.r * ny, q.z + v * q.r * nz], n: [u / q.rx * q.r, v * ny, v * nz], c: q.col(v, u), w: q.w ?? 1, s: q.s ?? 0 }; }));
    const T = (a, b, d) => { for (const o of [a, b, d]) push(o.p, o.n, o.c, o.part ?? part, o.w, o.s); };
    for (let r = 0; r + 1 < R.length; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = R[r][i], b = R[r][j], c = R[r + 1][j], d = R[r + 1][i]; T(a, d, c); T(a, c, b); }
    const end = (r, f) => { const q = Q[r], l = hypot(q.dy, q.dz) || 1, m = { p: [(q.x || 0), q.y + q.dy / l * q.r * .4 * f, q.z + q.dz / l * q.r * .4 * f], n: [0, q.dy / l * f, q.dz / l * f], c: q.end || q.col(.2, 0), w: q.w ?? 1, s: 0 }; for (let i = 0; i < n; i++) { const j = (i + 1) % n; f > 0 ? T(m, R[r][j], R[r][i]) : T(m, R[r][i], R[r][j]); } };
    if (cap & 1) end(0, -1); if (cap & 2) end(Q.length - 1, 1);
  };
  const bar = (a, b, r0, r1, col, part, n = 4) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...d) || 1, e = d.map(v => v / l), u0 = abs(e[1]) > .9 ? [1, 0, 0] : [0, 1, 0], u1 = [e[1] * u0[2] - e[2] * u0[1], e[2] * u0[0] - e[0] * u0[2], e[0] * u0[1] - e[1] * u0[0]], ul = hypot(...u1), u = u1.map(v => v / ul), v = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]]; const K = (p, r, i) => { const t = i / n * 2 * PI, m = [0, 1, 2].map(j => u[j] * cos(t) + v[j] * sin(t)); return [p.map((q, j) => q + m[j] * r), m]; }; for (let i = 0; i < n; i++) { const A0 = K(a, r0, i), B0 = K(a, r0, i + 1), A1 = K(b, r1, i), B1 = K(b, r1, i + 1); for (const q of [A0, B0, B1, A0, B1, A1]) push(q[0], q[1], col, part, 1, 0); } };
  const flat = (L, col, n, part, w = 1) => { for (let i = 1; i + 1 < L.length; i++) { const [a, b, c] = [L[0], L[i], L[i + 1]], u = b.map((v, j) => v - a[j]), v = c.map((q, j) => q - a[j]), f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], ok = f[0] * n[0] + f[1] * n[1] + f[2] * n[2] > 0; for (const p of ok ? [a, b, c] : [a, c, b]) push(p, n, col, part, w, 0); } };
  HERD.forEach((h, i) => {
    id = i; k = h.k; const fat = h.kind === 'fawn' ? .9 : h.kind === 'stag' ? 1.06 : 1, ruff = h.kind === 'stag' && cold ? 1.3 : 1;
    const side = (dark = 0) => v => v > .72 ? mix(FUR, BACK, .75) : v > -.45 ? mix(FUR, BACK, dark + .12 * max(0, v)) : v > -.75 ? mix(FUR, BELLY, .55) : BELLY;
    // trunk, from the rump to the breast; back nearly level, belly drawn up behind
    const B = [[-.605, .775, .05, .075], [-.57, .762, .11, .135], [-.49, .748, .15, .175], [-.36, .738, .166, .176], [-.16, .722, .174, .160], [.06, .692, .182, .182], [.24, .682, .176, .203], [.37, .705, .150, .195], [.47, .755, .105, .150], [.52, .79, .055, .085]];
    tube(B.map(([z, y, rx, r], j) => ({ y, z, rx: rx * fat, r, dy: 0, dz: 1, s: j < 2 || j > 7 ? 0 : 1, col: j < 2 ? v => (v > .8 ? BACK : v > -.7 ? WHITE : BELLY) : j > 7 ? v => mix(FUR, BELLY, v < -.3 ? .45 : .1) : side(), end: j ? FUR : WHITE })), 10, PART.body);
    // neck: bends from its root, the weight grows along it
    const nk = [[.745, .36, .118, .155, 0], [.86, .455, .088, .118, .35], [.98, .535, .068, .088, .7], [1.09, .60, .058, .073, 1], [1.20, .66, .057, .068, 1]];
    tube(nk.map(([y, z, rx, r, w], j) => ({ y, z, rx: rx * fat * (j && j < 4 ? ruff : 1), r: r * (j && j < 4 ? ruff : 1), dy: .8, dz: .6, w, s: j < 2 ? 1 : j < 3 ? .5 : 0, col: v => v > .75 ? mix(FUR, BACK, .6) : v < -.7 ? mix(FUR, BELLY, .7) : FUR })), 8, PART.neck, 0);
    // head: skull, cheek, muzzle
    const hd = [[1.215, .615, .05, .055], [1.232, .665, .066, .078], [1.215, .735, .066, .076], [1.182, .81, .046, .054], [1.150, .875, .035, .040], [1.128, .92, .031, .033], [1.122, .938, .022, .022]];
    tube(hd.map(([y, z, rx, r], j) => ({ y, z, rx, r, dy: -.42, dz: 1, col: v => j >= 5 ? (v > -.3 ? NOSE : MUZ) : v < -.55 ? [.80, .75, .68] : j === 4 ? mix(FUR, MUZ, .6) : v > .7 ? mix(FUR, BACK, .45) : FUR, end: j > 5 ? NOSE : FUR })), 8, PART.head);
    for (const s of [-1, 1]) {
      // eye: dark ball with a pale rim behind
      const e = [s * .0635, 1.245, .742]; for (const [r, x, c] of [[.026, .0, mix(FUR, [.75, .66, .55], .55)], [.0185, .0045, BLACK]]) flat(Array.from({ length: 7 }, (_, q) => [e[0] + s * (x - abs(cos(q / 7 * 2 * PI)) * .003), e[1] + sin(q / 7 * 2 * PI) * r * .85, e[2] + cos(q / 7 * 2 * PI) * r * 1.15]), c, [s * .96, .15, .22], PART.head);
      flat([[e[0] + s * .008, e[1] + .008, e[2] + .004], [e[0] + s * .008, e[1] + .0125, e[2] + .009], [e[0] + s * .008, e[1] + .007, e[2] + .0115]], [.95, .95, .95], [s, .2, .1], PART.head);
      // ear: a long cupped leaf, pale inside, looking forward and out
      const o = [s * .044, 1.272, .625], t = [s * .185, 1.405, .60], m = [s * .150, 1.315, .640], u = [s * .080, 1.375, .610], g = [s * .108, 1.335, .585]; for (const [L, c, n] of [[[o, m, t, g], EAR, [s * .15, -.25, .95]], [[o, g, t, u], EAR, [s * .35, .1, .93]], [[o, m, t, g], BACK, [-s * .15, .25, -.95]], [[o, g, t, u], BACK, [-s * .35, -.1, -.93]]]) flat(L, c, n, PART.ear, s);
      // legs: fore and hind, each with a shin that folds
      for (const [f, L, S2] of [[1, [[.76, .315, .055, .115], [.62, .305, .056, .088], [.51, .298, .037, .050], [.42, .295, .027, .034]], [[.42, .295, .029, .034], [.37, .297, .023, .027], [.22, .297, .0165, .019], [.085, .30, .018, .021], [.03, .315, .021, .026]]], [0, [[.78, -.395, .080, .165], [.64, -.365, .080, .140], [.53, -.395, .052, .082], [.45, -.445, .031, .046], [.395, -.475, .023, .036]], [[.395, -.475, .024, .036], [.34, -.468, .019, .026], [.20, -.445, .0165, .021], [.085, -.425, .018, .021], [.03, -.41, .021, .026]]]]) {
        const leg = (f ? 1 : 0) * 2 + (s > 0 ? 1 : 0), x = s * (f ? .092 : .088) * fat, c = j => v => j < 2 ? FUR : mix(FUR, SHIN, (j - 1) * .3);
        tube(L.map(([y, z, rx, r], j) => ({ x: x * (j > 1 ? 1 : 1.03), y, z, rx, r, dy: -1, dz: 0, w: leg, s: j < 1 ? 1 : 0, col: c(j) })), 6, PART.leg + leg * 2, 1);
        tube(S2.map(([y, z, rx, r], j) => ({ x, y, z, rx, r, dy: -1, dz: 0, w: leg, col: v => mix(SHIN, BELLY, v > 0 ? 0 : .35) })), 5, PART.leg + leg * 2 + 1, 0);
        const y0 = .045, z0 = S2[4][1]; for (const q of [-1, 1]) { const hx = x + q * .012, H = [[-.011, -.022], [.011, -.022], [.009, .038], [-.007, .038]]; for (let a = 0; a < 4; a++) { const b = (a + 1) % 4, m = [H[a][1] + H[b][1], 0]; flat([[hx + H[a][0], 0, z0 + H[a][1]], [hx + H[b][0], 0, z0 + H[b][1]], [hx + H[b][0] * .7, y0, z0 + H[b][1] * .55], [hx + H[a][0] * .7, y0, z0 + H[a][1] * .55]], [.10, .085, .075], [H[a][0] + H[b][0], .2 * .02, (H[a][1] + H[b][1]) || 0].map(v => v + 1e-5), PART.leg + leg * 2 + 1, leg); } }
      }
      if ((h.kind === 'stag' || h.kind === 'young') && horn !== 'none') {
        const z = h.kind === 'young' ? .45 : horn === 'velvet' ? .72 : 1, r = horn === 'velvet' ? .017 : .013, at = (x, y, zz) => [s * (.034 + x * z), 1.295 + y * z, .665 + zz * z], G = [at(0, -.02, 0), at(.055, .09, -.055), at(.115, .22, -.10), at(.125, .35, -.06), at(.10, .45, -.01)];
        for (let q = 0; q < 4; q++) if (h.kind !== 'young' || q < 3) bar(G[q], G[q + 1], r * (1 - q * .17), r * (.83 - q * .2) + .001, HORN, PART.head, 5);
        if (h.kind === 'stag') { bar(G[0].map((v, j) => v + (j === 1 ? .035 : 0)), at(.035, .11, .10), r * .8, .003, HORN, PART.head); bar(G[2], at(.15, .32, .05), r * .7, .003, HORN, PART.head); bar(G[3], at(.17, .44, -.08), r * .6, .003, HORN, PART.head); }
      } else if (h.kind === 'stag') bar([s * .034, 1.27, .665], [s * .04, 1.315, .66], .015, .014, [.33, .24, .18], PART.head, 6);
    }
    // tail: white, a dark line on top
    tube([[.80, -.60, .028, .02], [.735, -.645, .034, .02], [.645, -.655, .014, .012]].map(([y, z, rx, r]) => ({ y, z, rx, r, dy: -1, dz: -.25, col: v => v < -.8 ? BACK : WHITE, end: WHITE })), 6, PART.tail);
  });
  return { n: P.length / 3, p: new Float32Array(P), v: new Float32Array(N), c: new Float32Array(C), a: new Float32Array(A) };
}

const HEAD = `attribute vec4 aDeer;uniform vec4 uDeerAt[6];uniform vec4 uDeerGo[6];uniform vec4 uDeerSee[6];varying vec4 vFur;
vec2 dTurn(vec2 p,float a){float s=sin(a),c=cos(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
void dPose(inout vec3 p,inout vec3 n){int i=int(aDeer.x+.5);vec4 A=uDeerAt[i],G=uDeerGo[i],S=uDeerSee[i];float t=aDeer.y,w=aDeer.z,k=S.w;
if(t>2.5&&t<10.5){float leg=floor((t-2.5)/2.),low=mod(t-3.,2.);vec2 hip=(leg<1.5?vec2(.70,-.40):vec2(.66,.30))*k,kn=(leg<1.5?vec2(.395,-.475):vec2(.42,.295))*k;
float f=G.x+(leg<.5?0.:leg<1.5?3.1416:leg<2.5?4.7124:1.5708),sw=G.y*sin(f),fl=G.y*1.75*max(0.,cos(f));if(leg>1.5)fl=fl;else fl=-fl*.8;
if(low>.5){p.yz=kn+dTurn(p.yz-kn,fl);n.yz=dTurn(n.yz,fl);}p.yz=hip+dTurn(p.yz-hip,-sw+fl*-.35);n.yz=dTurn(n.yz,-sw+fl*-.35);}
else if(t>.5&&t<11.5){vec2 at=vec2(1.20,.665)*k,ro=vec2(.80,.40)*k;float ww=t>1.5?1.:w;
if(t>10.5){vec2 e=vec2(w*.046,1.285)*k;float a=-w*S.z;p.xy=e+dTurn(p.xy-e,a);n.xy=dTurn(n.xy,a);}
if(t>1.5){p.yz=at+dTurn(p.yz-at,G.w);n.yz=dTurn(n.yz,G.w);}
float a=G.z*ww;p.yz=ro+dTurn(p.yz-ro,a);n.yz=dTurn(n.yz,a);float y=S.x*ww*ww;vec2 q=dTurn(vec2(p.x,p.z-ro.y),-y);p.x=q.x;p.z=ro.y+q.y;n.xz=dTurn(n.xz,-y);}
else if(t>11.5){vec2 r=vec2(.80,-.60)*k;float a=S.y;p.yz=r+dTurn(p.yz-r,a);n.yz=dTurn(n.yz,a);}
float cy=cos(A.w),sy=sin(A.w);p=vec3(cy*p.x+sy*p.z,p.y,-sy*p.x+cy*p.z)+A.xyz;n=vec3(cy*n.x+sy*n.z,n.y,-sy*n.x+cy*n.z);}
`;
// dTurn(vec2(y, z), a): a > 0 turns y towards z, that is forward and down
const FUR = `if(vFur.w>.01){vec2 u=vec2(vFur.z,atan(vFur.x,max(vFur.y-.62,.02)*.9)*.19);float sd=sign(vFur.x);u.y=abs(u.y);vec2 g=vec2(.066,.050);float row=floor(u.y/g.y);u.x+=mod(row,2.)*.033+sd*.017+sin(row*2.4+u.x*5.)*.008;vec2 c=floor(u/g),h=fract(sin(vec2(dot(c,vec2(12.98,78.23)),dot(c,vec2(39.34,11.13)))+sd*3.)*43758.55);
vec2 q=(u-(c+.5+(h-.5)*vec2(.62,.34))*g)*vec2(.72,1.);float r=.0062+.0058*h.x,s=(1.-smoothstep(r-.003,r+.003,length(q)))*smoothstep(.61,.67,vFur.y)*step(.18,h.y)*step(vFur.z,.44)*vFur.w;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.74,.62),s*uDeerSpot);}
`;
/** one mesh for the herd, with its shadow material. T: the three of the game */
export function herdMesh(T, month) {
  const d = herdShape(month), g = new T.BufferGeometry(), f = (n, a, s) => g.setAttribute(n, new T.BufferAttribute(a, s)); f('position', d.p, 3); f('normal', d.v, 3); f('color', d.c, 3); f('aDeer', d.a, 4);
  const V = () => ({ value: new Float32Array(HERD.length * 4) }), U = { uDeerAt: V(), uDeerGo: V(), uDeerSee: V(), uDeerSpot: { value: winterCoat(month) ? .30 : .9 } };
  const patch = shade => s => { Object.assign(s.uniforms, U); s.vertexShader = HEAD + s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed=position;${shade ? '' : 'vec3 dN=vec3(0.,1.,0.);dPose(transformed,dN);'}`).replace('#include <beginnormal_vertex>', shade ? 'vec3 objectNormal=normal;vec3 dP=position;dPose(dP,objectNormal);float dk=uDeerSee[int(aDeer.x+.5)].w;vFur=vec4(position/dk,aDeer.y<1.5||(aDeer.y>2.5&&aDeer.y<10.5)?aDeer.w:0.);' : '#include <beginnormal_vertex>'); if (shade) { s.vertexShader = s.vertexShader.replace('vec3 transformed=position;', 'vec3 transformed=dP;'); s.fragmentShader = 'varying vec4 vFur;uniform float uDeerSpot;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + FUR); } };
  const m = new T.MeshLambertMaterial({ vertexColors: true }); m.onBeforeCompile = patch(true); m.customProgramCacheKey = () => 'seoulsup-deer';
  const o = new T.Mesh(g, m); if (T.MeshDepthMaterial) { const q = new T.MeshDepthMaterial({ depthPacking: 3201 }); q.onBeforeCompile = patch(false); q.customProgramCacheKey = () => 'seoulsup-deer-depth'; o.customDepthMaterial = q; }
  g.boundingSphere = new T.Sphere(new T.Vector3(), 75); o.name = 'sight-seoulsup-deer'; o.castShadow = o.receiveShadow = true;
  return { mesh: o, U, tris: d.n / 3, dispose() { g.dispose(); m.dispose(); o.customDepthMaterial?.dispose(); } };
}

// ---- the brain. Yard: outline [[x, z], ...]; positions in world metres
export const inside = (x, z, L) => { let c = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) if ((L[i][1] > z) !== (L[j][1] > z) && x < (L[j][0] - L[i][0]) * (z - L[i][1]) / (L[j][1] - L[i][1]) + L[i][0]) c = !c; return c; };
/** nearest point of the fence to x, z, and the way inwards there: { x, z, d, nx, nz } */
export function fenceAt(x, z, L, o = {}) {
  o.d = 1e9; for (let i = 0, j = L.length - 1; i < L.length; j = i++) { const ax = L[j][0], az = L[j][1], dx = L[i][0] - ax, dz = L[i][1] - az, l = dx * dx + dz * dz, t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / l)), px = ax + dx * t, pz = az + dz * t, d = hypot(px - x, pz - z); if (d < o.d) { const q = Math.sqrt(l); o.d = d; o.x = px; o.z = pz; o.nx = dz / q; o.nz = -dx / q; } }
  if (!inside(o.x + o.nx * .3, o.z + o.nz * .3, L)) { o.nx = -o.nx; o.nz = -o.nz; } return o;
}
export const CALM = 7, SHY = 3.2, HEAR = 16; // seconds of standing still until the first one comes, m/s that scares them, how far away they notice
/** how much they trust the person at the fence, 0 to 1. d: metres to the fence, v: speed, still: holding out a hand */
export function trust(q, dt, d, v, still) { if (d > 6) return max(0, q - dt / 6); if (v > SHY) return 0; if (v > .5) return max(0, q - dt / 14); return min(1, q + dt / CALM * (still ? 1.7 : 1) * (d < 3.2 ? 1 : .4)); }
const wrap = a => a - 2 * PI * Math.round(a / (2 * PI)), F = {}, rnd = d => { d.s = (Math.imul(d.s, 1103515245) + 12345) & 0x7fffffff; return d.s / 0x7fffffff; };
export function newHerd(L, spots, seed = 7) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of L) { x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z); }
  const D = HERD.map((h, i) => ({ i, k: h.k, s: seed * 7919 + i * 104729 + 13, x: 0, z: 0, yaw: i * 1.7, v: 0, phase: i, amp: 0, neck: 0, head: 0, look: 0, ear: 0, tail: 0, mode: 'graze', t: 1 + i * 1.7, tx: 0, tz: 0, visit: false, y: 0, step: 0 }));
  for (const d of D) { const p = spots[d.i % spots.length]; d.x = p[0] + (rnd(d) - .5) * 3; d.z = p[1] + (rnd(d) - .5) * 3; }
  return { L, D, spots, box: [x0, z0, x1, z1], calm: 0, clock: 0, order: [1, 4, 0, 2, 5, 3], came: 0 };
}
function wander(H, d, far) { // a new place to go: a feeding spot of the yard or anywhere on it
  for (let n = 0; n < 12; n++) { const s = !far && rnd(d) < .55 ? H.spots[floor(rnd(d) * H.spots.length)] : null, x = s ? s[0] + (rnd(d) - .5) * 5 : H.box[0] + rnd(d) * (H.box[2] - H.box[0]), z = s ? s[1] + (rnd(d) - .5) * 5 : H.box[1] + rnd(d) * (H.box[3] - H.box[1]); if (!inside(x, z, H.L) || fenceAt(x, z, H.L, F).d < 1.4) continue; if (far && hypot(x - far.x, z - far.z) < 16 && n < 11) continue; if (H.obs?.some(o => hypot(o[0] - x, o[1] - z) < o[2] + .5)) continue; d.tx = x; d.tz = z; return true; }
  return false;
}
/** one step of the herd. P: { x, z } the person, v: their speed, still: hand held out, food: something to eat in it, up: metres the person stands above the ground (on the footbridge) */
export function herdStep(H, dt, P, v, { still = false, food = false, up = 0 } = {}) {
  const f = H.f = fenceAt(P.x, P.z, H.L, H.f || {}), over = up > 1.5 && inside(P.x, P.z, H.L); if (over) below(H, P, f); const run = v > SHY && f.d < HEAR; H.calm = trust(H.calm, dt, f.d, v, still); H.came = 0; let turn = 0;
  for (const i of H.order) {
    const d = H.D[i], dx = P.x - d.x, dz = P.z - d.z, dist = hypot(dx, dz), slot = turn++; d.t -= dt;
    const want = H.calm > .55 + slot * .09 && slot < (food ? 5 : 4), near = d.mode === 'come' || d.mode === 'visit';
    if (run && dist < HEAR && d.mode !== 'flee') { d.mode = 'flee'; d.t = 2.4 + rnd(d) * 1.5; wander(H, d, P); }
    else if (want && !near && d.mode !== 'flee') d.mode = 'come';
    else if (near && H.calm < .3) { d.mode = 'walk'; d.t = 12; wander(H, d); }
    let speed = 0, neck = -.05, head = 0, look = 0, go = false;
    if (d.mode === 'come' || d.mode === 'visit') { const o = (slot % 2 ? 1 : -1) * ((slot + 1) >> 1) * (over ? 1.15 : .82), r = .92 * d.k + .10 + (slot > 2 ? .15 : 0); d.tx = f.x + f.nx * r - f.nz * o; d.tz = f.z + f.nz * r + f.nx * o; if (!inside(d.tx, d.tz, H.L)) { d.tx = f.x + f.nx * (r + .4); d.tz = f.z + f.nz * (r + .4); } }
    const gx = d.tx - d.x, gz = d.tz - d.z, gd = hypot(gx, gz);
    if (d.mode === 'graze') { neck = 1.58; head = -.22; if (d.t < 0) { d.mode = 'look'; d.t = 2 + rnd(d) * 3.5; d.gaze = (rnd(d) - .5) * 1.5; } }
    else if (d.mode === 'look') { const w = dist < 14; look = w ? max(-1.1, min(1.1, wrap(atan2(dx, dz) - d.yaw))) : d.gaze; if (w && up > 1.5) head = -.5; if (d.t < 0) { if (rnd(d) < .6 && wander(H, d)) { d.mode = 'walk'; d.t = 22; } else { d.mode = 'graze'; d.t = 5 + rnd(d) * 9; } } }
    else if (d.mode === 'walk') { if (gd < .35 || d.t < 0) { d.mode = 'graze'; d.t = 5 + rnd(d) * 9; } else { speed = .85; go = true; neck = .28; } }
    else if (d.mode === 'flee') { if (d.t < 0 || gd < .8) { d.mode = 'look'; d.t = 3; } else { speed = 5.6; go = true; neck = .55; } }
    else { // coming to the person, slower on the last metres
      if (gd > (d.mode === 'visit' ? .7 : .14)) { d.mode = 'come'; speed = min(1.25, .3 + gd * .55); go = true; neck = .3; look = max(-.6, min(.6, wrap(atan2(dx, dz) - d.yaw))); }
      else { d.mode = 'visit'; H.came++; const to = atan2(P.x - d.x, P.z - d.z); turnTo(d, to, dt, 2.6); look = max(-.7, min(.7, wrap(to - d.yaw))); const n = .5 + .5 * sin(d.phase + (d.step += dt) * (food ? 7.5 : 1.3)); neck = food ? .72 + .05 * n : slot < 2 ? .52 + .16 * n : .2; head = food ? -.28 + .10 * n : slot < 2 ? -.34 + .12 * n : 0; if (over) { neck = -.1; head = -.62 + .08 * n; } }
    }
    if (go) { let ax = gx / (gd || 1), az = gz / (gd || 1); if (H.obs) for (const o of H.obs) { const ex = d.x - o[0], ez = d.z - o[1], l = hypot(ex, ez), R = o[2] + .75; if (l < R && l > .01) { const w = (R - l) / R * 2.2, c = ax * ez - az * ex > 0 ? -1 : 1; ax += ex / l * w - c * ez / l * w * .5; az += ez / l * w + c * ex / l * w * .5; } } for (const e of H.D) if (e !== d) { const ex = d.x - e.x, ez = d.z - e.z, l = hypot(ex, ez); if (l < 1.3 && l > .01) { const w = (1.3 - l) * 1.1; ax += ex / l * w; az += ez / l * w; } } turnTo(d, atan2(ax, az), dt, speed > 2 ? 6 : 2.4); const off = abs(wrap(atan2(ax, az) - d.yaw)); speed *= off > 1.2 ? .25 : 1; }
    d.v += (speed - d.v) * (1 - exp(-dt * (speed > 2 ? 5 : 3))); const nx = d.x + sin(d.yaw) * d.v * dt, nz = d.z + cos(d.yaw) * d.v * dt;
    if (inside(nx, nz, H.L) && (fenceAt(nx, nz, H.L, F).d > .45 || fenceAt(d.x, d.z, H.L, F).d <= .45)) { d.x = nx; d.z = nz; } else { d.v *= .5; if (d.mode === 'walk' || d.mode === 'flee') wander(H, d); }
    // legs: one full round every stride (0.95 m walking, 2.3 m running) for this size of animal
    d.phase += d.v / ((d.v > 2 ? 2.3 : .95) * d.k) * 2 * PI * dt; const amp = d.v < .06 ? 0 : d.v > 2 ? .72 : .20 + .24 * min(1, d.v), e = 1 - exp(-dt * 6); d.amp += (amp - d.amp) * e;
    const q = 1 - exp(-dt * 2.8); d.neck += (neck - d.neck) * q; d.head += (head - d.head) * q; d.look += (look - d.look) * (1 - exp(-dt * 3.5));
    d.ear = .12 * sin(H.clock * 1.1 + i * 2) + (sin(H.clock * .73 + i * 5) > .93 ? .35 * sin(H.clock * 26) : 0); d.tail = sin(H.clock * .41 + i * 3) > .82 ? .4 * sin(H.clock * 21) : d.mode === 'flee' ? -1.3 : 0;
  }
  H.clock += dt; return H;
}
/** a person right over the yard: the deer gather in front of them, on the side with more room, where they can see up past the railing */
function below(H, P, f) { const mx = (H.box[0] + H.box[2]) / 2 - P.x, mz = (H.box[1] + H.box[3]) / 2 - P.z, l = hypot(mx, mz) || 1; f.nx = mx / l; f.nz = mz / l; f.x = P.x + f.nx * 5; f.z = P.z + f.nz * 5; f.d = 1; }
function turnTo(d, to, dt, rate) { const a = wrap(to - d.yaw); d.yaw += sign(a) * min(abs(a), rate * dt); }
