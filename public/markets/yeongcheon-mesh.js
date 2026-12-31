// The one mesh of Yeongcheon Market and its lettering sheet. Every face has two colours, ground and ink, and the sheet says how much ink there
// is. So a board takes any colours and letters stay sharp. Four pages of 512 x 512 share one picture, one in each of its four channels with
// 16 steps each: 0.7 MB with the smaller copies.
import { FACE } from './yeongcheon-plan.js';
const SIDE = 1024, PAGE = 512, { min, max, ceil, round, cos, sin, PI, hypot, abs } = Math;
const FONT = '"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
const byte = hex => { const v = typeof hex === 'number' ? hex : parseInt(hex.slice(1), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; };

const G4 = () => !!globalThis.__game?.renderer?.isWebGPURenderer;          // it has no pictures with 4 bits a channel
export function sheet(K) {
  const { THREE } = K, c = document.createElement('canvas'); c.width = c.height = SIDE; const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#000'; g.fillRect(0, 0, SIDE, SIDE); g.fillStyle = g.strokeStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const cells = new Map(), low = [40, 2, 2, 2], rows = [[], [], [], []]; g.fillRect(20, 2, 14, 14);          // left of it stays black: a face without ink
  // rows of one height each, a row takes what fits: [x, y] in the canvas, whose quarters are the pages
  const place = (w, h) => {
    for (let p = 0; p < 4; p++) {
      let r = rows[p].find(q => q.h >= h && q.h <= h + 6 && q.x + w <= PAGE); if (!r) { if (low[p] + h > PAGE) continue; rows[p].push(r = { h, x: 2, y: low[p] }); low[p] += h + 4; }
      const at = [r.x + (p & 1) * PAGE, r.y + (p >> 1) * PAGE]; r.x += w + 4; return at;
    }
    console.warn('[yeongcheon] sheet is full'); return [2, 2];
  };
  const uv = (x, y, w, h) => { const p = (x >= PAGE ? 1 : 0) + (y >= PAGE ? 2 : 0), a = x % PAGE, b = y % PAGE; return [a / PAGE, b / PAGE, (a + w) / PAGE, (b + h) / PAGE, p]; };
  const S = {
    none: uv(6, 6, 2, 2), full: uv(24, 6, 4, 4), get used() { return low.map(v => v / PAGE); },
    /** a line of letters: { uv, k: width / height } */
    word(text, face = 'gothic', px = 60) {
      const key = face + px + text; if (cells.has(key)) return cells.get(key);
      const size = px * .84; g.font = `700 ${size}px sg${FACE[face]},sg9,${FONT}`; const w = min(PAGE - 6, ceil(g.measureText(text).width) + 6), [x, y] = place(w, px);
      g.save(); g.beginPath(); g.rect(x, y, w, px); g.clip(); g.fillText(text, x + w / 2, y + px * .54, w - 4); g.restore();
      const q = { uv: uv(x, y, w, px), k: w / px }; cells.set(key, q); return q;
    },
    /** a picture drawn by hand in w x h dots */
    pic(key, w, h, draw) { if (!cells.has(key)) { const [x, y] = place(w, h); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(g, w, h); g.restore(); cells.set(key, { uv: uv(x + 1, y + 1, w - 2, h - 2), k: w / h }); } return cells.get(key); },
    texture() {
      const d = g.getImageData(0, 0, SIDE, SIDE).data, wide = G4(), r = wide ? new Uint8Array(PAGE * PAGE * 4) : new Uint16Array(PAGE * PAGE), at = (p, i) => d[((p >> 1) * PAGE + (i / PAGE | 0)) * SIDE * 4 + ((p & 1) * PAGE + i % PAGE) * 4];
      for (let i = 0; i < PAGE * PAGE; i++) if (wide) for (let p = 0; p < 4; p++) r[i * 4 + p] = at(p, i); else r[i] = [0, 1, 2, 3].reduce((v, p) => v << 4 | round(at(p, i) / 17), 0);
      const t = new THREE.DataTexture(r, PAGE, PAGE, THREE.RGBAFormat, wide ? THREE.UnsignedByteType : 1017);          // 1017: UnsignedShort4444Type, which the game's own THREE does not carry
      t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; c.width = c.height = 0; return t;
    },
  };
  return S;
}

// kinds of surface
export const KIND = { plain: 0, board: 1, grey: 2, red: 3, tin: 4, steel: 5, food: 6, cloth: 7, wall: 8 };
const FRAG = `
float yH(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float yN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(yH(i),yH(i+vec2(1,0)),f.x),mix(yH(i+vec2(0,1)),yH(i+1.),f.x),f.y);}`;
const PAINT = `
float yA=floor(vInk.a*255.+.5),yQ=floor(yA/16.),yK=yA-yQ*16.;vec4 yS=texture2D(map,vMapUv);float yT=yK>1.&&yK<4.5||yK>7.5?0.:yQ<.5?yS.r:yQ<1.5?yS.g:yQ<2.5?yS.b:yS.a,yRough=.8,yMetal=0.;vec3 yG=pow(vGround.rgb,vec3(2.2)),yI=pow(vInk.rgb,vec3(2.2));
vec3 yC=mix(yG,yI,yT),yP=vAt;
if(yK==1.){float d=yN(vec2(yP.x*1.3+yP.z*1.7,yP.y*1.1)),run=yN(vec2((yP.x+yP.z)*9.,yP.y*1.3));yC*=1.-.13*d-.12*smoothstep(.62,.95,run);yC=mix(yC,yC*vec3(1.,.95,.8),.5*d);yRough=.72;}
else if(yK==2.||yK==3.){float a=yN(yP.xz*.55),b=yN(yP.xz*3.1),c=yN(yP.xz*17.),px=length(fwidth(yP.xz));
  float worn=smoothstep(.35,.8,a*.6+b*.4);yC*=.74+.3*b+.1*(c-.5)*(1.-smoothstep(.02,.08,px));
  yC=mix(yC,yK==3.?vec3(.15,.125,.11):yC*1.22,worn*(yK==3.?.38:.4));
  float stain=smoothstep(.7,.92,yN(yP.xz*2.6+7.)*.75+c*.25);yC*=1.-.22*stain;yRough=mix(.82,.42,stain);
  if(yK==2.){vec2 q=abs(fract(vJoin)-.5);float l=smoothstep(.5-px*1.2-.006,.5-.004,max(q.x,q.y));yC*=1.-.2*l*(1.-smoothstep(.03,.12,px));}}
else if(yK==4.){float w=vJoin.x*6.2832;float px=fwidth(vJoin.x);yC*=1.+.24*sin(w)*(1.-smoothstep(.2,.6,px));float r=smoothstep(.6,.9,yN(yP.xz*1.1+3.));yC=mix(yC,vec3(.2,.1,.05),r*.35);yRough=.55;}
else if(yK==5.){yC*=.84+.3*yN(vec2(yP.x+yP.z,yP.y*40.))+.0;yRough=.36;yMetal=.3;}
else if(yK==6.){yC*=.8+.4*yN(yP.xz*55.+yP.y*40.);yRough=.5;}
else if(yK==7.){yC*=.86+.2*yN(vec2(yP.x+yP.z,yP.y)*2.3);yRough=.95;}
else if(yK==8.){yC*=.9+.14*yN(vec2((yP.x+yP.z)*.6,yP.y*.7));yC*=1.-.13*smoothstep(.55,.95,yN(vec2((yP.x+yP.z)*5.,yP.y*.5)))*smoothstep(0.,3.,vJoin.y);yC*=.7+.3*smoothstep(0.,.5,vJoin.y);yRough=.95;}
diffuseColor.rgb=yC;`;
export function paint(K, map, U) {
  const m = new K.THREE.MeshStandardMaterial({ map, roughness: .8, metalness: 0, envMapIntensity: .6, side: K.THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 });          // the floor lies over the paving, which is drawn with an offset itself
  m.onBeforeCompile = s => {
    s.uniforms.uLit = U.lit;
    s.vertexShader = 'attribute vec4 aGround,aInk;varying vec4 vGround,vInk;varying vec3 vAt;varying vec2 vJoin;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround=aGround;vInk=aInk;vJoin=uv*256.;vAt=position;');
    s.fragmentShader = 'uniform float uLit;varying vec4 vGround,vInk;varying vec3 vAt;varying vec2 vJoin;\n' + FRAG + '\n' + s.fragmentShader.replace('#include <map_fragment>', PAINT)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=yRough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=yMetal;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=yC*vGround.a*uLit;');
  };
  m.customProgramCacheKey = () => 'yeongcheon-1'; return m;
}

/** shapes in metres round a frame, all in one indexed mesh */
export function builder(K, S) {
  const { THREE } = K, dot = S.none.slice(0, 2), P = [], N = [], G = [], I = [], U = [], X = []; let o = [0, 0, 0], c = 1, n = 0, ink = [0, 0, 0], kind = 0, glow = 0, page = 0, lamp = 0;
  const vert = (x, y, z, nx, ny, nz, col, uv, jx, jy) => { P.push(o[0] + c * x + n * z, o[1] + y, o[2] - n * x + c * z); N.push(c * nx + n * nz, ny, -n * nx + c * nz); G.push(...col, round(glow * 255)); I.push(...ink, kind + page * 16); U.push(...(jx === undefined ? uv : [jx / 256, jy / 256])); return P.length / 3 - 1; };
  const T = {
    get size() { return [P.length / 3, X.length / 3]; },
    at(x, y, z, yaw = 0) { o = [x, y, z]; c = cos(yaw); n = sin(yaw); return T; },
    /** what the next shapes are made of. light: how much they glow by themselves, 0 to 1 */
    use(k = 'plain', light = 0) { kind = KIND[k]; glow = Math.min(1, light + lamp); return T; },
    /** light of the lamps inside a shop, added to everything that follows */
    lamp(v) { lamp = v; return T; },
    /** four corners, counted against the clock as seen from the front, from the lower left. pic: { uv } */
    quad(col, a, b, d, e, pic = null, inkHex = 0, join = null) {
      const q = byte(col), u = pic?.uv || S.none, l = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [e[0] - a[0], e[1] - a[1], e[2] - a[2]]; ink = byte(inkHex); page = u[4];
      let x = l[1] * v[2] - l[2] * v[1], y = l[2] * v[0] - l[0] * v[2], z = l[0] * v[1] - l[1] * v[0]; const k = hypot(x, y, z) || 1; x /= k; y /= k; z /= k;
      const i = vert(...a, x, y, z, q, [u[0], u[3]], ...(join?.[0] || [])); vert(...b, x, y, z, q, [u[2], u[3]], ...(join?.[1] || [])); vert(...d, x, y, z, q, [u[2], u[1]], ...(join?.[2] || [])); vert(...e, x, y, z, q, [u[0], u[1]], ...(join?.[3] || [])); page = 0;
      X.push(i, i + 1, i + 2, i, i + 2, i + 3); return T;
    },
    /** upright rectangle, middle at x, y, turned to +z (or -z) */
    face(col, x, y, z, w, h, pic, inkHex, back = false) { const s = back ? -1 : 1; return T.quad(col, [x - s * w / 2, y - h / 2, z], [x + s * w / 2, y - h / 2, z], [x + s * w / 2, y + h / 2, z], [x - s * w / 2, y + h / 2, z], pic, inkHex); },
    /** box standing on y. skip: letters of the sides left out (f front, b back, l, r, t, u under) */
    box(col, x, y, z, w, h, d, skip = '') {
      const a = x - w / 2, b = x + w / 2, e = y + h, f = z + d / 2, g = z - d / 2, q = (s, ...p) => skip.includes(s) || T.quad(col, ...p);
      q('f', [a, y, f], [b, y, f], [b, e, f], [a, e, f]); q('b', [b, y, g], [a, y, g], [a, e, g], [b, e, g]); q('l', [a, y, g], [a, y, f], [a, e, f], [a, e, g]); q('r', [b, y, f], [b, y, g], [b, e, g], [b, e, f]); q('t', [a, e, f], [b, e, f], [b, e, g], [a, e, g]); q('u', [a, y, g], [b, y, g], [b, y, f], [a, y, f]); return T;
    },
    /** round pipe from a to b, r0 at a, r1 at b */
    pipe(col, a, b, r0, r1 = r0, sides = 6, caps = false) {
      const q = byte(col); ink = [0, 0, 0]; let d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = hypot(...d) || 1; d = d.map(v => v / l); let e = abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], f = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]]; const k = hypot(...f); f = f.map(v => v / k); e = [f[1] * d[2] - f[2] * d[1], f[2] * d[0] - f[0] * d[2], f[0] * d[1] - f[1] * d[0]];
      const i = P.length / 3; for (let s = 0; s < sides; s++) { const w = s * 2 * PI / sides, m = [0, 1, 2].map(j => e[j] * cos(w) + f[j] * sin(w)); for (const [p, r] of [[a, r0], [b, r1]]) vert(p[0] + m[0] * r, p[1] + m[1] * r, p[2] + m[2] * r, ...m, q, dot); }
      for (let s = 0; s < sides; s++) { const A = i + s * 2, B = i + (s + 1) % sides * 2; X.push(A, A + 1, B, B, A + 1, B + 1); } if (caps) { T.disc(col, b, d, r1, sides); } return T;
    },
    /** flat round plate, middle m, turned to d */
    disc(col, m, d, r, sides = 12, r2 = r, inkHex = 0) {
      const q = byte(col); ink = byte(inkHex); const e = abs(d[1]) > .9 ? [1, 0, 0] : [d[2], 0, -d[0]], f = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]], i = P.length / 3;
      for (let s = 0; s < sides; s++) { const w = s * 2 * PI / sides, a = cos(w) * r, b = sin(w) * r2; vert(m[0] + e[0] * a + f[0] * b, m[1] + e[1] * a + f[1] * b, m[2] + e[2] * a + f[2] * b, ...d, q, dot); } for (let s = 2; s < sides; s++) X.push(i, i + s - 1, i + s); return T;
    },
    /** half ball or lump: food, bulbs, baskets */
    lump(col, x, y, z, rx, ry, rz = rx, sides = 6, rows = 3, whole = false, pic = null, inkHex = 0, yaw = 0) {
      const q = byte(col), i = P.length / 3, u = pic?.uv || S.none, C = cos(yaw), D = sin(yaw); ink = byte(inkHex); page = u[4];
      for (let r = 0; r <= rows; r++) for (let s = 0; s <= sides; s++) { const a = (whole ? PI : PI / 2) * r / rows, b = s * 2 * PI / sides, h = cos(a), w = sin(a), px = cos(b) * w, pz = sin(b) * w, X0 = px * rx, Z0 = pz * rz; vert(x + C * X0 + D * Z0, y + h * ry, z - D * X0 + C * Z0, C * px + D * pz, h, -D * px + C * pz, q, [u[0] + (u[2] - u[0]) * s / sides, u[1] + (u[3] - u[1]) * r / rows]); } page = 0;
      for (let r = 0; r < rows; r++) for (let s = 0; s < sides; s++) { const A = i + r * (sides + 1) + s, B = A + sides + 1; X.push(A, A + 1, B, A + 1, B + 1, B); } return T;
    },
    /** outline [x, y][] with a thickness, front at z */
    poly(col, pts, z, thick, side = col) {
      const V = pts.map(p => new THREE.Vector2(...p)), q = byte(col), i = P.length / 3; ink = [0, 0, 0]; for (const p of pts) vert(p[0], p[1], z, 0, 0, 1, q, dot); for (const f of THREE.ShapeUtils.triangulateShape(V, [])) X.push(i + f[0], i + f[1], i + f[2]);
      if (thick) pts.forEach((p, k) => { const r = pts[(k + 1) % pts.length]; T.quad(side, [p[0], p[1], z - thick], [r[0], r[1], z - thick], [r[0], r[1], z], [p[0], p[1], z]); }); return T;
    },
    /** letters on a board: h metres high, at most `most` wide */
    text(words, face, inkHex, x, y, z, h, ground, { most = 9, back = false, px, tall = 1 } = {}) { const q = S.word(words, face, px), w = q.k * h, k = min(1, most / w); return T.face(ground, x, y, z, w * k, h * max(k, .72) * tall, q, inkHex, back); },
    /** two strands of dough round each other from a to b */
    twist(col, a, b, r, turns, steps = 12, sides = 5) {
      const q = byte(col), dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = hypot(dx, dz) || 1, px = -dz / l, pz = dx / l; ink = [0, 0, 0];
      for (const f of [0, PI]) { const i = P.length / 3; for (let s = 0; s <= steps; s++) { const t = s / steps, w = f + t * turns * PI, fat = r * (.62 + .6 * sin(PI * t)) * .74, ox = cos(w) * fat * .85, oy = sin(w) * fat * .85, X0 = a[0] + dx * t + px * ox, Y0 = a[1] + dy * t + oy, Z0 = a[2] + dz * t + pz * ox; for (let k = 0; k < sides; k++) { const v = k * 2 * PI / sides, m = cos(v), j = sin(v); vert(X0 + px * m * fat, Y0 + j * fat, Z0 + pz * m * fat, px * m, j, pz * m, q, dot); } }
        for (let s = 0; s < steps; s++) for (let k = 0; k < sides; k++) { const A = i + s * sides + k, B = i + s * sides + (k + 1) % sides; X.push(A, B, A + sides, B, B + sides, A + sides); } }
      return T;
    },
    finish(name, material) {
      const count = P.length / 3, m = [0, 1, 2].map(a => { let lo = 1e9, hi = -1e9; for (let i = a; i < P.length; i += 3) { lo = min(lo, P[i]); hi = max(hi, P[i]); } return round((lo + hi) / 2); }), g = new THREE.BufferGeometry(), A = THREE.BufferAttribute;
      const p = new Float32Array(P.length), nn = new Int8Array(count * 4); for (let i = 0; i < P.length; i++) p[i] = P[i] - m[i % 3]; for (let i = 0; i < count; i++) for (let k = 0; k < 3; k++) nn[i * 4 + k] = round(N[i * 3 + k] * 127);
      g.setAttribute('position', new A(p, 3)); g.setAttribute('normal', new A(nn, 4, true)); g.setAttribute('uv', new A(Uint16Array.from(U, v => round(v * 65535)), 2, true)); g.setAttribute('aGround', new A(Uint8Array.from(G), 4, true)); g.setAttribute('aInk', new A(Uint8Array.from(I), 4, true));
      g.setIndex(new A(new (count > 65535 ? Uint32Array : Uint16Array)(X), 1)); g.computeBoundingSphere(); const mesh = new THREE.Mesh(g, material); mesh.position.set(...m); mesh.name = name; mesh.receiveShadow = true; mesh.castShadow = false; return mesh;
    },
  };
  return T;
}
