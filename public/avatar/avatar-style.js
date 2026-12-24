// 아바타 스타일: 소품 메시, 코디 평가(크리틱), 자동 다듬기, 평가를 거친 코디 생성기
// avatar.js가 부른다. 규칙과 문구는 data/avatar-meta.json의 style에 있다.
import { portraitFeatures } from './look.js';
const { THREE } = globalThis.__koopLib;
const { max: Mx, min: Mn, abs: Ma, random: Mrnd, floor: Mf, PI } = Math;

// ---------- 색 도구 ----------
const _c = new THREE.Color(), _h = {};
export const hsl = hex => { _c.set(hex); _c.getHSL(_h); return { h: _h.h * 360, s: _h.s, l: _h.l }; };
const hexOf = (h, s, l) => '#' + _c.setHSL(((h % 360) + 360) % 360 / 360, Mn(1, Mx(0, s)), Mn(1, Mx(0, l))).getHexString();
const hueD = (a, b) => { const d = Ma(a - b) % 360; return d > 180 ? 360 - d : d; };
const vivid = c => c && c.s > .38 && c.l > .18 && c.l < .86;
const ri = n => Mf(Mrnd() * n), pk = a => a[ri(a.length)];

// ---------- 소품 메시 ----------
// 머리 소품은 머리 뼈 공간(눈 사이 중점, 눈 간격 d 단위), 가방은 가슴 뼈 공간(윗옷 몸통 범위)에서 만든다.
const mkG = {
  sph: (w = 18, h = 12, t0 = 0, tl = PI) => new THREE.SphereGeometry(1, w, h, 0, PI * 2, t0, tl),
  half: () => new THREE.SphereGeometry(1, 16, 10, 0, PI, 0, PI),
  // A half arch with straighter sides than a torus. Bake the profile once.
  band: (exponent, segments = 18) => {
    const g = new THREE.TorusGeometry(1, .045, 4, segments, PI), p = g.attributes.position;
    const bend = (v, r) => Math.sign(v) * Math.pow(Ma(v) / r, exponent) * r;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y);
      p.setXY(i, bend(x, r), bend(y, r));
    }
    g.computeVertexNormals();
    return g;
  },
  tor: (t, a = PI * 2, rs = 8, ts = 24) => new THREE.TorusGeometry(1, t, rs, ts, a),
  cyl: (t = 1, b = 1, s = 20, open = false) => new THREE.CylinderGeometry(t, b, 1, s, 1, open),
  case: taper => {
    const g = new THREE.CylinderGeometry(1,1,1,12), p = g.attributes.position;
    const edge = x => Math.sign(x) * Ma(x)**.29;
    for (let i = 0; i < p.count; i++) {
      const r = p.getY(i) < 0 ? .5*taper : .5;
      p.setXYZ(i, r*edge(p.getX(i)), p.getY(i), r*edge(p.getZ(i)));
    }
    g.computeVertexNormals();
    return g;
  },
  // A panelled crown has straighter sides than a beanie. Keep the
  // standard short swept cut under the fabric without raising the peak.
  fieldCap: (pow = 4) => {
    const g = new THREE.SphereGeometry(1, 18, 7, 0, PI*2, 0, PI/2), p = g.attributes.position;
    for (let i=0; i<p.count; i++) {
      const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
      const k=(Ma(x)**pow+y**pow+Ma(z)**pow)**(-1/pow);
      p.setXYZ(i,x*k,y*k,z*k);
    }
    g.computeVertexNormals();
    return g;
  },
  // The crowd and the near rig share a pack pattern. Build its
  // normals once, then fit the bag to the selected shirt like its straps.
  pack: ({p,i,c}, school) => {
    const g = new THREE.BufferGeometry(), pos = new THREE.Float32BufferAttribute(p, 3);
    if (school) c.forEach((slot,j) => { if (slot === 4) pos.setX(j,pos.getX(j)*3.2); });
    g.setAttribute('position', pos);
    g.setIndex(i); g.computeVertexNormals(); g.slots = c;
    return g;
  },
  strap: strapMesh,
  panel: () => new THREE.PlaneGeometry(1, 1),
  box: () => new THREE.BoxGeometry(1, 1, 1),
  circ: (s = 20) => new THREE.CircleGeometry(1, s),
};
const GC = new Map(); const geo = (k, ...a) => GC.get(k + a.join()) || GC.set(k + a.join(), mkG[k](...a)).get(k + a.join());

function collector(indexed) {
  const triangles = indexed ? [] : null;
  const P = [], N = [], C = [], m = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3(), col = new THREE.Color();
  return {
    // basis: 축 rt,u,f와 원점 o(공간 좌표), 단위 k. pos/scale은 그 축 기준 값, rot은 Euler(축 기준)
    add(g, basis, pos, scl, rot, hex, palette) {
      const { rt, u, f, o, k } = basis;
      const B = new THREE.Matrix4().makeBasis(rt, u, f);
      const L = new THREE.Matrix4().compose(new THREE.Vector3(...pos).multiplyScalar(k), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rot || [0, 0, 0]))), new THREE.Vector3(...scl).multiplyScalar(k));
      m.copy(B).multiply(L); m.setPosition(v.set(pos[0], pos[1], pos[2]).multiplyScalar(k).applyMatrix4(B).add(o));
      nm.getNormalMatrix(m); col.set(hex);
      const pa = g.attributes.position, na = g.attributes.normal, ix = g.index, cnt = ix ? ix.count : pa.count;
      if (triangles) for (let i = 0; i < cnt; i++) triangles.push(P.length / 3 + (ix ? ix.getX(i) : i));
      for (let i = 0, n = triangles ? pa.count : cnt; i < n; i++) {
        const j = ix && !triangles ? ix.getX(i) : i;
        if (palette) col.set(palette[g.slots[j]]);
        v.fromBufferAttribute(pa, j).applyMatrix4(m); P.push(v.x, v.y, v.z);
        v.fromBufferAttribute(na, j).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z);
        C.push(col.r, col.g, col.b);
      }
    },
    geo() {
      if (!P.length) return null;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      if (triangles) g.setIndex(triangles);
      g.computeBoundingSphere(); return g;
    },
  };
}

// e: 머리 범위 { x0,x1,y0,y1,z0,z1 (머리카락 포함 윗머리), sx0,sx1,sz0,sz1 (피부), fz (눈 앞면 깊이) } 단위 d
export function buildHeadAcc(sp, e, acc, dark, field) {
  // 눈 기준 축은 왼손 좌표계일 수 있다(삼각형 감김이 뒤집혀 한쪽 면만 그리는 재질에서 안 보임): 오른손 좌표계로 맞춘다
  const rh = new THREE.Vector3().crossVectors(sp.u, sp.f).dot(sp.rt) > 0, rt = rh ? sp.rt : sp.rt.clone().negate();
  const c = collector(), o = sp.l.clone().add(sp.r).multiplyScalar(.5), B = { rt, u: sp.u, f: sp.f, o, k: sp.d };
  if (!rh) e = { ...e, x0: -e.x1, x1: -e.x0, sx0: -e.sx1, sx1: -e.sx0, pts: e.pts.map((v, i) => i % 3 ? v : -v), top: e.top.map((v, i) => i % 3 ? v : -v) };
  const cx = (e.x0 + e.x1) / 2, cz = (e.z0 + e.z1) / 2, rx = (e.x1 - e.x0) / 2, rz = (e.z1 - e.z0) / 2;
  const fz = e.fz, hw = Mx(Ma(e.sx0), Ma(e.sx1)), ez = (e.sz0 + e.sz1) / 2;
  const hat = acc.hat, gl = acc.glasses, mk = acc.mask, ear = acc.ear;
  if (hat?.[0]) {
    // 머리카락이 모자를 뚫지 않게: 모자선 위 머리카락 점이 모두 들어가는 만큼 키운다(너무 삐죽한 머리는 1.3배까지만)
    const y0 = .42, ry0 = Mx(.6, e.y1 - y0); let kk = 1;
    for (let i = 0; i < e.pts.length; i += 3) { const y = e.pts[i + 1] - y0; if (y > 0) kk = Mx(kk, Math.hypot((e.pts[i] - cx) / rx, y / ry0, (e.pts[i + 2] - cz) / rz)); }
    kk = Mn(1.3, kk * 1.03);
    const [id, hc] = hat, ry = ry0 * Mx(1.04, kk), R = [rx * Mx(1.05, kk), ry, rz * Mx(1.05, kk)];
    // 모자선 위 머리만 감싸는 타원 [가운데 x, z, 반너비, 반깊이, 높이]: 단발처럼 아래가 넓은 머리에도 모자가 커지지 않는다
    const brim = () => {
      let a = 1e9, b = -1e9, p = 1e9, q = -1e9; const pts = [];
      for (let i = 0; i < e.top.length; i += 3) { const x = e.top[i], z = e.top[i + 2]; pts.push(x, Mx(0, e.top[i + 1] - y0), z); a = Mn(a, x); b = Mx(b, x); p = Mn(p, z); q = Mx(q, z); }
      if (pts.length < 30) return [cx, cz, R[0], R[2], ry0];
      const mx = (a + b) / 2, mz = (p + q) / 2, qx = (b - a) / 2, qz = (q - p) / 2; let g = 1;
      for (let i = 0; i < pts.length; i += 3) g = Mx(g, (Ma((pts[i] - mx) / qx) ** 2.7 + Ma(pts[i + 1] / ry0) ** 2.7 + Ma((pts[i + 2] - mz) / qz) ** 2.7) ** .37);
      g = Mn(1.3, g); return [mx, mz, qx * g, qz * g, ry0 * g];
    };
    if (id === 'beanie') {
      c.add(geo('sph', 18, 10, 0, PI / 2), B, [cx, y0, cz], R, 0, hc);
      c.add(geo('cyl', 1, 1, 20, true), B, [cx, y0 + .1, cz], [R[0] * 1.03, .26, R[2] * 1.03], 0, dark(hc));
      c.add(geo('sph', 10, 8), B, [cx, y0 + ry + .08, cz], [.22, .2, .22], 0, dark(hc));
    } else if (id === 'cap') {
      if (field) { R[1] = ry0*1.07; c.add(geo('fieldCap'), B, [cx,y0,cz], R, 0, hc); }
      else c.add(geo('sph', 18, 10, 0, PI / 2), B, [cx, y0, cz], R, 0, hc);
      if (field) c.add(geo('cyl',1,1,18), B, [cx,y0+.02,cz+R[2]+.24], [rx,.082,.81], [.13,0,0], dark(hc));
      else c.add(geo('cyl', 1, 1, 18), B, [cx, y0 + .02, Mx(e.z1, fz) + .35], [rx * .78, .07, .78], 0, dark(hc));
      c.add(geo('sph', 8, 6), B, [cx, y0 + R[1], cz], [.09, .06, .09], 0, dark(hc));
    } else if (id === 'bucket') {
      c.add(geo('cyl', .82, 1, 20), B, [cx, y0 + ry * .45, cz], [R[0], ry * .9, R[2]], 0, hc);
      c.add(geo('cyl', 1, 1.45, 22, true), B, [cx, y0 - .02, cz], [R[0] * 1.02, .22, R[2] * 1.02], 0, hc);
      c.add(geo('cyl', 1, 1, 20, true), B, [cx, y0 + .12, cz], [R[0] * 1.005, .12, R[2] * 1.005], 0, dark(hc));
    } else if (id === 'beret') {
      c.add(geo('sph', 18, 10, 0, PI / 2), B, [cx + rx * .12, y0 + ry * .37, cz - .05], [R[0] * 1.1, ry * .7, R[2] * 1.08], [0, 0, -.18], hc);
      c.add(geo('sph', 8, 6), B, [cx + rx * .1, y0 + ry * 1.05, cz - .05], [.07, .1, .07], 0, dark(hc));
    } else if (id === 'duty') {
      // 근무모: 각진 머리 판, 짧은 챙, 앞판의 둥근 금색 표장 (실제 문양은 넣지 않은 추정 모양)
      const [mx, mz, qx, qz, top] = brim(), H = [qx * 1.03, top * 1.04, qz * 1.03], front = mz + H[2], cy = y0 + H[1] * .5;
      c.add(geo('fieldCap', 2.7), B, [mx, y0, mz], H, 0, hc);
      c.add(geo('cyl', 1, 1, 18, true), B, [mx, y0 + .06, mz], [H[0] * 1.015, .13, H[2] * 1.015], 0, dark(hc));
      c.add(geo('cyl', 1, 1, 18), B, [mx, y0 + .02, front - .1], [H[0] * .8, .06, .86], [.16, 0, 0], dark(hc));
      c.add(geo('cyl', .8, 1, 12), B, [mx, cy, front - .06], [.23, .1, .23], [PI / 2 - .22, 0, 0], '#d9b24a');
      c.add(geo('cyl', .6, 1, 8), B, [mx, cy, front], [.12, .06, .12], [PI / 2 - .22, 0, 0], '#f4e3a4');
    } else if (id === 'helmet') {
      // 안전모: 둥근 껍질, 앞이 조금 긴 챙, 가운데 능선
      const [mx, mz, qx, qz, top] = brim(), H = [qx * 1.07, top * 1.09, qz * 1.07];
      c.add(geo('fieldCap', 2.7), B, [mx, y0 - .02, mz], H, 0, hc);
      c.add(geo('cyl', 1, 1.03, 18), B, [mx, y0, mz + .12], [H[0] * 1.08, .07, H[2] * 1.14], 0, hc);
      c.add(geo('fieldCap', 2.7), B, [mx, y0 - .02, mz], [.13, H[1] * 1.05, H[2] * 1.05], 0, hc);
    } else if (id === 'tactical') {
      // 방탄 헬멧: 귀 위까지 내려오는 껍질, 양옆 레일과 귀마개, 이마 위로 올린 고글
      const [mx, mz, qx, qz, top] = brim(), H = [qx * 1.08, top * 1.08, qz * 1.08], sh = dark(hc);
      c.add(geo('fieldCap', 2.7), B, [mx, y0 - .04, mz], H, 0, hc);
      c.add(geo('cyl', 1, 1, 18, true), B, [mx, y0 - .08, mz - .04], [H[0] * 1.01, .2, H[2] * 1.01], 0, sh);
      for (const s of [-1, 1]) {
        c.add(geo('sph', 10, 8), B, [mx + s * H[0] * .97, y0 - .42, mz - .06], [.13, .34, .3], 0, sh);
        c.add(geo('box'), B, [mx + s * H[0] * .98, y0 + .16, mz], [.1, .1, H[2] * 1.1], 0, sh);
      }
      c.add(geo('box'), B, [mx, y0 + .3, mz + H[2] * .97], [H[0] * 1.15, .3, .16], [-.2, 0, 0], sh);
      c.add(geo('box'), B, [mx, y0 + .3, mz + H[2] * .97 + .075], [H[0] * .98, .19, .05], [-.2, 0, 0], '#2b3138');
    } else if (id === 'straw') {
      c.add(geo('sph', 16, 6, 0, PI / 2), B, [cx, y0, cz], [R[0], ry * 1.02, R[2]], 0, hc);
      c.add(geo('cyl', 1, 1.06, 20), B, [cx, y0 + .02, cz], [R[0] * 1.55, .07, R[2] * 1.5], 0, hc);
      c.add(geo('cyl', 1, 1, 18, true), B, [cx, y0 + .15, cz], [R[0] * 1.02, .18, R[2] * 1.02], 0, '#6b4a2f');
    } else if (id === 'bow') {
      const bx = cx + rx * .55, by = y0 + ry * .72, bz = cz + rz * .2;
      for (const s of [-1, 1]) c.add(geo('sph', 12, 8), B, [bx + s * .2, by, bz], [.24, .17, .1], [0, 0, s * .35], hc);
      c.add(geo('sph', 10, 8), B, [bx, by, bz + .02], [.09, .09, .09], 0, dark(hc));
    }
  }
  if (gl?.[0]) {
    const [id, gc] = gl, z = fz + .16, r = id === 'square' ? .36 : .32;
    for (const s of [-1, 1]) {
      const x = s * .5;
      if (id === 'square') c.add(geo('tor', .1, PI * 2, 6, 4), B, [x, 0, z], [r * 1.25, r, .9], [0, 0, PI / 4], gc);
      else c.add(e.lite ? geo('tor', .12, PI * 2, 4, 14) : geo('tor', .12), B, [x, 0, z], [r, r, r], 0, gc);
      if (id === 'sun') c.add(geo('circ'), B, [x, 0, z - .01], [r * .97, r * .97, 1], 0, '#1b1f27');
      c.add(geo('box'), B, [s * (hw + .02) * .5 + s * .38, .1, (z + ez) / 2], [.05, .05, Mx(.2, z - ez)], [0, 0, 0], gc);
    }
    c.add(geo('box'), B, [0, .08, z], [.36, .05, .05], 0, gc);
  }
  if (mk?.[0]) {
    const [, mc] = mk;
    c.add(geo('half'), B, [0, -.66, fz - .32], [Mx(.95, hw * .8), .52, .55], 0, mc);
    c.add(geo('box'), B, [0, -.5, fz + .2], [Mx(.9, hw * .7), .025, .04], 0, dark(mc));
    for (const s of [-1, 1]) c.add(geo('box'), B, [s * hw * .93, -.45, (fz + ez) / 2 - .1], [.03, .03, Mx(.2, fz - ez)], [.35, 0, 0], dark(mc));
  }
  // 목도리 (겨울 거리 시민만, npc-avatars가 정한다; 꾸미기 화면에는 없다): 목을 한 바퀴 감은 고리와 가슴 앞으로 내린 끝 한 가닥
  const sf = acc.scarf;
  if (sf?.[0]) {
    const [, fc] = sf, w = Mx(.98, hw * .95);
    c.add(geo('tor', .36), B, [0, -1.3, ez + .06], [w, .96, .8], [PI / 2, 0, 0], fc);
    c.add(geo('box'), B, [w * .4, -1.95, ez + 1.02], [.34, 1.05, .12], [.1, 0, .05], dark(fc));
  }
  if (ear?.[0]) {
    const [id, ec] = ear;
    if (id === 'phones') {
      const ear = Mx(hw, e.ear || 0), pad = dark(dark(ec)), w = ear + .19, h = e.y1 + .42;
      // Fit one of three cached arches to the crown. A rounder profile hugs a
      // bob, while fuller sides need a broader arch without moving the pads.
      let bulge = 0;
      for (let i = 0; i < e.pts.length; i += 3) {
        if (Ma(e.pts[i + 2] - ez) > .28) continue;
        const x = e.pts[i] / w, y = (e.pts[i + 1] + .35) / h;
        bulge = Mx(bulge, x * x + y * y);
      }
      const shape = bulge > 1.19 || Mx(-e.x0, e.x1) > w ? .54 : bulge < 1.01 ? .89 : .71;
      c.add(geo('band', shape), B, [0, -.35, ez], [w, h, 2.6], 0, ec);
      for (const s of [-1, 1]) {
        const rot = [0, 0, -s * PI / 2];
        c.add(geo('cyl', 1, 1, 12), B, [s * (ear + .045), -.35, ez], [.38, .22, .35], rot, pad);
        c.add(geo('cyl', .8, 1, 12), B, [s * (ear + .237), -.35, ez], [.36, .17, .33], rot, ec);
      }
    } else if (id === 'studs' || id === 'hoops') {
      for (const s of [-1, 1]) {
        if (id === 'studs') c.add(geo('sph', 8, 6), B, [s * (hw + .03), -.72, ez + .05], [.11, .11, .11], 0, ec);
        else c.add(geo('tor', .18, PI * 2, 6, 14), B, [s * (hw + .04), -.85, ez + .05], [.15, .15, .15], [0, PI / 2, 0], ec);
      }
    }
  }
  return c.geo();
}

// Shoulder height, back, upper chest, front crest, waist and side in chest
// space. Measured on the CC0 tops, whose silhouettes differ at equal depth.
const strapCut = {
  'f-medieval-top': [.6, .84, .93, 1.11, .95, 1.07],
  'm-farmer-top': [.51, .82, .81, .86, .87, .91],
  'm-swat-top': [.465, .87, .84, .96, .90, .97],
  'm-punk-top': [.53, .80, .80, .91, .86, .96],
  'm-worker-top': [.54, .86, .81, .85, .86, .98],
  'f-formal-top': [.52, .79, .835, 1.08, .98, 1.07],
  'f-suit-top': [.51, .67, .70, .89, .755, .87],
  'f-punk-top': [.63, .84, 1.07, 1.13, 1, 1.13],
  'f-casual-top': [.52, .89, .835, 1.01, .91, 1.1],
  'f-adventurer-top': [.485, 1.20, 1.14, 1.48, 1.39, 1.08],
  'f-witch-top': [.62, .86, .87, .99, .85, 1],
  'm-adventurer-top': [.53, .87, 1.035, 1.05, 1.04, 1.11],
  'm-casualhoodie-top': [.49, .91, .77, .85, .91, .99],
  'm-king-top': [.51, 1.05, 1, 1.07, .89, 1.02],
  'm-spacesuit-top': [.59, .95, .96, .99, .91, 1.05],
};
const regular = [.50, .88, .77, .84, .85, .93], fitted = [.51, .81, .79, 1.03, .90, .98];

// The last component rolls the ribbon from vertical over the shoulder
// to horizontal at the side. Bake only once per cut and strap.
function strapMesh([h, back, upper, crest, waist, side], pack) {
  const points = pack ? [
    [-.38, .19, -back - .25], [-.55, h + .007, -.49 * back], [-.55, h - .013, .41 * upper],
    [-.52, .24, upper + .075], [-.52, .09, crest + (crest < .89 ? -.05 : .04)], [-.61, -.055, waist - .025, .85],
    [-.93 * side, -.16, .53 * waist, .30], [-.98 * side, -.215, -.28 * back, 0], [-.42, -.265, -back - .21, 0],
  ] : [
    [.82, -.31, waist - .06, 0], [.974 * side, -.23, .38 * waist, 0], [side, -.18, -.23 * back, 0],
    [.88 * side, -.14, -.75 * back, .45], [.55, -.06, -.95 * back, .85], [.19, .06, -back, 1], [-.34, .31, -back, 1],
    [-.54, h - .055, -.87 * back], [-.57, h + .005, -.32 * back], [-.56, h - .023, .30 * upper],
    [-.45, .4, .72 * upper], [-.28, .26, upper], [-.17, .18, crest - .025],
    [-.06, .10, crest], [.04, .025, crest - .045], [.23, -.13, waist - .07], [.44, -.29, waist + .06],
  ];
  const g = new THREE.BufferGeometry(), pos = [], ix = [];
  for (const [u, y, z, turn = 1] of points) {
    const n = pos.length / 3, x = u * (pack || 1), dx = (pack ? .095 : .053) * turn, dy = (pack ? -.022 * pack : .015) * (1 - turn);
    pos.push(x - dx, y - dy, z, x + dx, y + dy, z);
    if (n) ix.push(n - 2, n, n + 1, n - 2, n + 1, n - 1);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(ix); g.computeVertexNormals();
  return g;
}

// One vertex-coloured mesh in local metres. The origin is the grip,
// so the same prop can hang from the palm or rest beside the owner.
// 등판 글자 '경찰' 획: [x0, y0, x1, y1], 한 글자가 가로세로 1인 칸. ㅇ은 여덟 모 고리
const ring = (x, y, r) => Array.from({ length: 8 }, (_, i) => [i, i + 1].flatMap(k => [x + r * Math.cos(k * PI / 4), y + r * Math.sin(k * PI / 4)]));
const POLICE_KO = [
  [[.04, .94, .48, .94], [.46, .94, .3, .54], [.9, 1, .9, .42], [.62, .84, .9, .84], [.62, .64, .9, .64], ...ring(.58, .19, .18)],
  [[.18, 1, .42, 1], [.04, .86, .56, .86], [.3, .86, .06, .5], [.3, .72, .54, .5], [.78, 1, .78, .46], [.78, .74, .98, .74],
    [.18, .36, .84, .36], [.84, .36, .84, .19], [.18, .19, .84, .19], [.18, .19, .18, .02], [.18, .02, .86, .02]],
];
// 특공대 조끼 앞뒤 글자 POLICE 획: 한 글자가 가로 .8, 세로 1인 칸
const POLICE_EN = [[[0, 0, 0, 1], [0, 1, .7, 1], [.7, 1, .7, .5], [.7, .5, 0, .5]], [[0, 0, 0, 1], [0, 1, .7, 1], [.7, 1, .7, 0], [.7, 0, 0, 0]], [[0, 1, 0, 0], [0, 0, .7, 0]], [[.35, 0, .35, 1]], [[.7, 1, 0, 1], [0, 1, 0, 0], [0, 0, .7, 0]], [[.7, 1, 0, 1], [0, 1, 0, 0], [0, 0, .7, 0], [0, .5, .6, .5]]];
/** 윗옷에 다는 것: 'swat' 조끼 앞뒤 POLICE 글자, 'carbine' 가슴 앞에 멘 소총, 'badge' 가슴 표장, 'name' 이름표, 'radio' 어깨 무전기, 'police' 등판 글자, ['belt', 색] 허리띠와 장구, ['strap', 색] 악기 끈, ['apron', 색] 앞치마 */
export function buildChestGear(b, list, surface) {
  const c = collector(), W = b.w, H = b.h, t = W * .045, wide = b.top?.startsWith('f-') ? .92 : 1, fit = strapCut[b.top] || (wide < 1 ? fitted : regular);
  // 옷 겉면 (x, y)에 붙는 틀: 앞뒤로 기운 만큼 함께 기울인다. 가로세로는 몸통 반너비와 높이에 대한 비
  const at = (x, y, side = 1) => {
    x *= W; y *= H;
    const e = W * .12, z = surface(x, y, side) ?? (side > 0 ? b.dz : -b.back);
    const slope = (dx, dy) => { const p = surface(x + dx, y + dy, side), q = surface(x - dx, y - dy, side); return p == null || q == null ? 0 : Mx(-.8, Mn(.8, (p - q) / (2 * e))); };
    const f = b.f.clone().addScaledVector(b.rt, -slope(e, 0)).addScaledVector(b.u, -slope(0, e)).multiplyScalar(side).normalize();
    const rt = b.u.clone().cross(f).normalize(), u = f.clone().cross(rt);
    return { rt, u, f, o: b.o.clone().addScaledVector(b.rt, x).addScaledVector(b.u, y).addScaledVector(b.f, z), k: 1 };
  };
  // 허리 둘레 타원: 반너비, 반깊이, 가운데 깊이
  const waist = y => {
    const f = surface(0, y * H, 1) ?? b.dz, k = surface(0, y * H, -1) ?? -b.back;
    let w = W * .3; while (w < W && surface(w + W * .03, y * H, 1) != null) w += W * .03;
    return { w: w + W * .05, r: (f - k) / 2 + t * .7, z: (f + k) / 2 };
  };
  for (const item of list) {
    const [id, hex] = Array.isArray(item) ? item : [item];
    if (id === 'badge') {
      const B = at(.42 * wide, .2);
      c.add(geo('cyl', .8, 1, 10), B, [0, 0, t * .4], [W * .16, t * .8, W * .19], [PI / 2, 0, 0], '#d9b24a');
      c.add(geo('cyl', .6, 1, 6), B, [0, 0, t * .95], [W * .09, t * .5, W * .09], [PI / 2, 0, 0], '#f4e3a4');
    } else if (id === 'name') c.add(geo('box'), at(-.42 * wide, .2), [0, 0, t * .3], [W * .34, H * .035, t * .7], 0, hex || '#1d2840');
    else if (id === 'radio') {
      const B = at(-.46 * wide, .33);
      c.add(geo('box'), B, [0, 0, t * 1.2], [W * .16, H * .1, t * 2.4], 0, '#17191d');
      c.add(geo('box'), B, [W * .05, H * .09, t * 1.2], [W * .025, H * .09, t * .6], 0, '#17191d');
    } else if (id === 'police') {
      const B = at(0, .16, -1), s = H * .15, gap = s * 1.14;
      c.add(geo('box'), B, [0, 0, 0], [gap * 2 + s * .3, s * 1.45, t * 1.6], 0, '#1d2840');
      POLICE_KO.forEach((strokes, i) => {
        for (const [x0, y0, x1, y1] of strokes) {
          const dx = (x1 - x0) * s, dy = (y1 - y0) * s, l = Math.hypot(dx, dy) + s * .06;
          c.add(geo('panel'), B, [(i - 1) * gap + s * .07 + (x0 + x1) / 2 * s, ((y0 + y1) / 2 - .5) * s, t * .9], [l, s * .1, 1], [0, 0, Math.atan2(dy, dx)], '#f3f6f8');
        }
      });
    } else if (id === 'swat') {
      for (const side of [1, -1]) {
        const B = at(0, .2, side), s = H * .085, gap = s * .98, w = gap * 6 + s * .2;
        // 가슴이 나온 윗옷에서도 글자판이 파묻히지 않게, 판이 덮는 자리에서 가장 나온 곳까지 띄운다
        let out = -1e9; for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) { const px = x * w * .38, py = y * s * .7, z = surface(px, .2 * H + py, side); if (z != null) { const v = b.o.clone().addScaledVector(b.rt, px).addScaledVector(b.u, .2 * H + py).addScaledVector(b.f, z).sub(B.o); out = Mx(out, v.dot(B.f)); } }
        if (out > 0) B.o.addScaledVector(B.f, out);
        c.add(geo('box'), B, [0, 0, 0], [w, s * 1.5, t * 1.8], 0, '#101114');
        POLICE_EN.forEach((strokes, i) => {
          for (const [x0, y0, x1, y1] of strokes) {
            const dx = (x1 - x0) * s, dy = (y1 - y0) * s;
            c.add(geo('panel'), B, [(i - 3) * gap + s * .14 + (x0 + x1) / 2 * s, ((y0 + y1) / 2 - .5) * s, t * 1], [Math.hypot(dx, dy) + s * .12, s * .16, 1], [0, 0, Math.atan2(dy, dx)], '#f3f6f8');
          }
        });
      }
    } else if (id === 'carbine') {
      // 가슴 앞에 비스듬히 멘 소총: 총열이 아래를 향한다. 겉모습만 있고 쏘지 않는다
      const P = at(0, -.12), q = new THREE.Quaternion().setFromAxisAngle(P.f, -.62), B = { ...P, rt: P.rt.clone().applyQuaternion(q), u: P.u.clone().applyQuaternion(q) }, z = t * 2.6;
      for (const [x, y, w, h, d, hue] of [[-.06, 0, .62, .15, .1, 0], [.48, .01, .5, .11, .11, 0], [-.6, -.02, .4, .19, .08, 0], [.9, .015, .4, .045, .045, 1], [.02, -.2, .13, .3, .07, 0], [-.2, -.15, .1, .2, .08, 0], [0, .12, .22, .09, .08, 1]])
        c.add(geo('box'), B, [x * W, y * W, z], [w * W, h * W, d * W], 0, hue ? '#26282c' : '#15161a');
    } else if (id === 'strap') c.add(geo('strap', fit, false), { ...b, k: 1 }, [0, 0, 0], [W, H, W], 0, hex);
    else if (id === 'belt') {
      // 허리띠와 장구: 윗옷 자락 바로 위에 두르고 양옆에 주머니를 단다
      const y = -.455, { w: q, r, z } = waist(y), B = { ...b, k: 1 };
      c.add(geo('cyl', 1, 1, 16, true), B, [0, y * H, z], [q, H * .075, r], 0, hex);
      c.add(geo('box'), B, [0, y * H, z + r], [W * .2, H * .06, t], 0, '#9aa0a8');
      for (const [a, h, d] of [[1.15, .2, .2], [-1.2, .13, .2], [-.7, .1, .14], [.65, .1, .14]]) // 앞에서 잰 각, 높이, 너비
        c.add(geo('box'), B, [Math.sin(a) * q, (y - h * .3) * H, z + Math.cos(a) * r], [W * d, H * h, W * .13], [0, a, 0], '#141518');
    } else if (id === 'apron') {
      // 앞치마: 가슴판은 옷 겉면을 따라가고, 허리 아래는 다리 앞으로 조금 띄워 내린 한 장의 천
      const NX = 8, rows = [.14, .04, -.06, -.16, -.25, -.33, -.4, -.5, -.6, -.86], pts = [], depth = (x, y) => surface(x * W, y * H, 1);
      const at0 = depth(0, -.4) ?? b.dz;
      for (const y of rows) for (let i = 0; i <= NX; i++) {
        const k = i / NX * 2 - 1, half = y > -.2 ? .5 : Mn(1.05, .5 + (-.2 - y) * 3), x = k * half;
        const z = y >= -.4 ? Mx(depth(x, y) ?? -9, at0 - W * .4 * k * k) + t * 2.6 : at0 - W * .3 * k * k + t * 2.6 + W * Mn(.86, (-.4 - y) * 5);
        pts.push([x * W, y * H, z]);
      }
      const g = new THREE.BufferGeometry(), q = [];
      for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, d = a + NX + 1; q.push(a, d, a + 1, a + 1, d, d + 1); }
      g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); g.setIndex(q); g.computeVertexNormals();
      c.add(g, { ...b, k: 1 }, [0, 0, 0], [1, 1, 1], 0, hex); g.dispose();
      const w = waist(-.4);
      c.add(geo('cyl', 1, 1, 16, true), { ...b, k: 1 }, [0, -H * .4, w.z], [w.w, H * .035, w.r], 0, dark2(hex));
      for (const s of [-1, 1]) { const B = at(s * .4, .27); c.add(geo('box'), B, [0, 0, 0], [W * .07, H * .28, t], 0, dark2(hex)); }
    }
  }
  return c.geo();
}
const dark2 = hex => { const { h, s, l } = hsl(hex); return hexOf(h, s, l * .7); };

export function buildCarry({ w, d, h, body, trim, brass, rigid, skewer }, material) {
  const c = collector(), V = THREE.Vector3;
  const B = { rt:new V(1,0,0), u:new V(0,1,0), f:new V(0,0,1), o:new V(), k:1 };
  const add = (g, x, y, scale, color, rot) => c.add(g,B,[x,y,0],scale,rot,color);
  if (skewer) {
    // Pack pleats from tip to grip: after each bite the remaining
    // eomuk is pushed up the same stick. A bare handle is left last.
    const bamboo=geo('cyl',.82,1,6);
    add(bamboo,0,.016,[.0026,.312,.0026],0xc89662);
    const edge=geo('tor',.43,PI,6,4), flat=geo('case',1);
    for (let i=0;i<6;i++) {
      const s=i%2?1:-1, y=.172-i*.021;
      if (i) add(edge,-.023*s,y+.0105,[.0105,.011,.039],0xd89148,[0,0,s*PI/2]);
      add(flat,0,y,[.051,.009,.034],s<0?0xeaa55b:0xedb369,[-.04*s,0,0]);
    }
    const m=new THREE.Mesh(c.geo(),material);
    m.bare=bamboo.index.count; m.fold=flat.index.count+edge.index.count;
    m.name='citizen-skewer';
    m.visible=false; m.weight=0;
    return m;
  }
  const neck = .071;
  if (!d) {
    add(geo('cyl',1,.83,8,true),0,-h*.5,[.014,h,.014],body);
    add(geo('cyl',1,1,8),0,-h+.015,[.016,.03,.016],trim);
    add(geo('sph',8,4),0,0,[.018,.016,.078],body);
  } else {
    add(geo('case',rigid ? 1 : .92),0,-neck-h*.5,[w,h,d],body);
    add(geo('case',1),0,-.083,[w+.004,.026,d+.004],trim);
    add(geo('band',.42,8),0,-.077,[.073,.077,.178],trim,[0,PI/2,0]);
    add(geo('panel'),-w*.5-.001,-.114,[.045,.017,1],brass ? 0xc9a85c : trim,[0,-PI/2,0]);
  }
  const item = new THREE.Mesh(c.geo(),material);
  item.name = 'citizen-carry';
  item.cane = !d;
  item.drop = d ? h+neck : h;
  return item;
}

// b: 가슴 공간 몸통 범위 { rt,u,f,o, w,h,dz (반폭, 높이, 앞뒤 반깊이), back (등 면까지 거리) }
export function buildBackAcc(b, acc, dark, pack, width = 1) {
  const bk = acc.back; if (!bk?.[0]) return null;
  const c = collector(bk[0] === 'backpack'), B = { rt: b.rt, u: b.u, f: b.f, o: b.o, k: 1 }, [id, bc] = bk, W = b.w, H = b.h;
  const { top } = b, fit = strapCut[top] || (top?.startsWith('f-') ? fitted : regular), ink = dark(bc);
  if (id === 'backpack') {
    const school = bc === '#f4c422', strap = school ? 0x2b384c : ink;
    if (pack) {
      // Scale the webbing with the shoulders, but keep the same case
      // dimensions when the wearer changes build or sits against a chair.
      const pocket = school ? (top?.startsWith('f-') ? 0xe67c8e : 0xe2ad12) :
        new THREE.Color(bc).lerp(new THREE.Color(0xa3b4d8), .12);
      const edge = school ? 0xffd946 : new THREE.Color(bc).lerp(new THREE.Color(0xc3ccdf), .175);
      c.add(geo('pack', pack, school), B, [0, -H * .36, -b.back + W * .044],
        [W * .00158 / width, H * .00066, W * .00046 / width], 0, bc, [bc, pocket, strap, 0xdcbb80, school ? 0xf4f7fa : 0x728094, edge,
          school ? strap : 0x8d9bad, school ? bc : pocket]);
    } else c.add(geo('box'), B, [0, -H * .03, -b.back - W * .22], [W * 1.30, H * .70, W * .48], 0, bc);
    for (const s of [-1, 1]) c.add(geo('strap', fit, s), B, [0, 0, 0], [W, H, W], 0, strap);
  } else if (id === 'cross') {
    c.add(geo('strap', fit, false), B, [0, 0, 0], [W, H, W], 0, ink);
    const r = [-.16, .19, .10], q = new THREE.Euler(...r);
    const at = (y, z) => {
      const v = new THREE.Vector3(0, H * y, W * z).applyEuler(q);
      return [W * .56 + v.x, -H * .35 + v.y, W * fit[4] + v.z];
    };
    c.add(geo('box'), B, at(0, 0), [W * .76, H * .24, W * .27], r, bc);
    c.add(geo('panel'), B, at(.055, .14), [W * .75, H * .12, 1], r, ink);
    c.add(geo('panel'), B, at(-.01, .15), [W * .12, H * .04, 1], r, '#d2ae74');
  }
  return c.geo();
}

// ---------- 평가 ----------
// ctx: { S (style 메타), part(id)->{outfit,slot,body}, list(body,slot), hairTargets:Set, orig(id)->hex|null, nFace,nBrow,nMouth,nCheek, swatch }
const themeOf = (S, o) => Object.keys(S.themes).find(t => S.themes[t].includes(o)) || 'street';

export function effColors(p, ctx) {
  const o = id => ctx.orig(id), cl = p.colors || {};
  return {
    top: cl.top || o(p.top), bottom: cl.bottom || o(p.legs), shoes: cl.shoes || o(p.feet),
    hair: cl.hair || ctx.origHair?.(p) || null, skin: cl.skin || ctx.defSkin,
  };
}

const neutralFor = (S, l) => l > .55 ? pk(S.neutral.dark) : pk(S.neutral.light);

export function critique(p, ctx) {
  const S = ctx.S, T = S.txt, notes = [], good = [];
  let score = 100;
  const bad = (pen, k, fix) => { score -= pen; notes.push({ pen, msg: T[k], fix }); };
  const out = s => ctx.part(p[s])?.outfit;
  const th = { head: themeOf(S, out('head')), top: themeOf(S, out('top')), legs: themeOf(S, out('legs')), feet: themeOf(S, out('feet')) };
  const topO = out('top');
  // 1) 옷 장르 섞임
  const costume = ['head', 'top', 'legs', 'feet'].filter(s => th[s] === 'costume'), cosOutfits = new Set(costume.map(out));
  const hairHead = ctx.hairTargets.has(p.head);
  if (costume.length && (costume.length < 4 || cosOutfits.size > 1) && !(costume.length === 3 && th.head !== 'costume' && hairHead && cosOutfits.size === 1)) {
    bad(22, 'mixCostume', q => {
      const o = th.top === 'costume' ? topO : [...cosOutfits][0];
      for (const s of ['top', 'legs', 'feet']) { const m = ctx.list(q.body, s).find(x => x.outfit === o); if (m) q[s] = m.id; }
      if (!ctx.hairTargets.has(q.head) || themeOf(S, ctx.part(q.head)?.outfit) === 'costume') { const m = ctx.list(q.body, 'head').find(x => x.outfit === o); if (m) q.head = m.id; }
    });
  } else if (!costume.length) {
    const set = new Set([th.top, th.legs, th.feet]);
    if (set.has('office') && set.size > 1 && !(th.top === 'street' && th.legs === 'office')) bad(8, 'mixOffice', q => {
      const o = ctx.part(q.top)?.outfit;
      for (const s of ['legs', 'feet']) { const m = ctx.list(q.body, s).find(x => x.outfit === o); if (m) q[s] = m.id; }
    });
    if (set.size === 1 && set.has('office')) good.push(T.goodSet);
  } else good.push(T.goodCostume);
  // 2) 색
  const ec = effColors(p, ctx), C = Object.fromEntries(Object.entries(ec).map(([k, v]) => [k, v ? hsl(v) : null]));
  const { top: t, bottom: b, shoes: sh, hair: hr, skin: sk } = C;
  const isCos = costume.length === 4;
  if (!isCos && t && b) {
    const d = hueD(t.h, b.h);
    if (vivid(t) && vivid(b) && d > 35 && d < 140) bad(15, 'clashTB', q => { q.colors = { ...q.colors, bottom: neutralFor(S, t.l) }; });
    else if (Ma(t.l - b.l) < .1 && (d < 25 || (t.s < .18 && b.s < .18) || (t.l > .72 && b.l > .72))) bad(8, 'blob', q => { q.colors = { ...q.colors, bottom: hexOf(b.h, b.s * .9, t.l > .5 ? Mx(.12, t.l - .38) : Mn(.88, t.l + .38)) }; });
    else if (vivid(t) && vivid(b) && d >= 150) good.push(T.goodComp);
    else if (d < 30 && Ma(t.l - b.l) > .15) good.push(T.goodTone);
    else if (!vivid(t) && !vivid(b)) good.push(T.goodCalm);
  }
  if (!isCos && sh && vivid(sh) && t && b && !(vivid(t) && hueD(sh.h, t.h) < 35) && !(vivid(b) && hueD(sh.h, b.h) < 35)) {
    bad(7, 'shoesOff', q => { q.colors = { ...q.colors, shoes: b && b.l < .4 ? '#f2f2f2' : '#1d1d1d' }; });
  }
  if (hr && sk && Ma(hr.l - sk.l) < .13) bad(9, 'hairSkin', q => { q.colors = { ...q.colors, hair: sk.l > .45 ? hexOf(hr.h, Mn(.6, hr.s), Mx(.1, sk.l - .42)) : hexOf(hr.h, hr.s, Mn(.85, sk.l + .4)) }; });
  // 강한 색 개수
  const acc = p.acc || {}, accC = Object.entries(acc).filter(([, v]) => v?.[0]).map(([k, v]) => [k, hsl(v[1])]);
  const strong = [];
  for (const c of [t, b, sh, ...accC.map(x => x[1])]) if (vivid(c) && !strong.some(h => hueD(h, c.h) < 40)) strong.push(c.h);
  if (!isCos && strong.length >= 3) bad(10, 'tooVivid', q => {
    const n = { ...q.acc };
    for (const [k, v] of Object.entries(n)) if (v?.[0] && vivid(hsl(v[1]))) n[k] = [v[0], t ? (vivid(t) ? neutralFor(S, .3) : ec.top) : '#2b2f36'];
    q.acc = n; if (sh && vivid(sh)) q.colors = { ...q.colors, shoes: '#f2f2f2' };
  });
  if (Ma(p.ht | 0) === 2 && Ma(p.hs | 0) === 2 && Math.sign(p.ht) !== Math.sign(p.hs)) bad(5, 'shape', q => { q.hs = Math.sign(q.hs); });
  // 3) 얼굴
  if (!p.mouth) bad(6, 'noMouth', q => { q.mouth = 1; });
  if (sk && sk.l < .38 && S.thinEyes.includes(p.face)) bad(5, 'darkEyes', q => { q.face = 2; });
  // 4) 소품
  const nAcc = accC.length;
  if (nAcc > 3) bad(10, 'tooMany', q => { const n = { ...q.acc }; for (const k of ['back', 'ear', 'mask']) if (Object.values(n).filter(v => v?.[0]).length > 3 && n[k]?.[0]) n[k] = null; q.acc = n; });
  if (acc.hat?.[0] && S.headwear.includes(p.head)) bad(14, 'hatOnHat', q => { q.acc = { ...q.acc, hat: null }; });
  if (acc.glasses?.[0] === 'sun' && acc.mask?.[0]) bad(9, 'hidden', q => { q.acc = { ...q.acc, mask: null }; });
  if (isCos && nAcc) bad(6, 'accCostume', q => { q.acc = {}; });
  for (const [k, c] of accC) if (vivid(c) && !(t && hueD(c.h, t.h) < 35) && !(b && hueD(c.h, b.h) < 35) && !(hr && hueD(c.h, hr.h) < 30) && strong.length < 3) {
    bad(4, 'accOff', q => { q.acc = { ...q.acc, [k]: [q.acc[k][0], ec.top && vivid(t) ? ec.top : neutralFor(S, .3)] }; }); break;
  }
  if (nAcc >= 1 && nAcc <= 2 && !notes.some(n => n.msg === T.accOff)) good.push(T.goodAcc);
  score = Mx(0, Mn(100, score));
  const grade = S.grades.find(([min]) => score >= min) || S.grades[S.grades.length - 1];
  return { score, grade: grade[1], notes: notes.sort((a, b) => b.pen - a.pen), good: [...new Set(good)].slice(0, 2) };
}

// 평가가 짚은 문제를 순서대로 고친다. 고친 내용 문구 목록을 돌려준다.
export function improve(p, ctx, norm, max = 10) {
  let q = norm(structuredClone(p)); const done = [];
  for (let i = 0; i < max; i++) {
    const r = critique(q, ctx), n = r.notes.find(x => x.fix);
    if (!n) break;
    const nx = structuredClone(q); n.fix(nx); const nn = norm(nx);
    if (critique(nn, ctx).score <= r.score) break;
    q = nn; done.push(n.msg);
  }
  return { p: q, fixed: done };
}

// ---------- 생성 ----------
// 장르와 배색 규칙으로 후보를 여러 개 만들고, 평가해서 가장 좋은 것을 고른 뒤 다듬는다.
function palette(S, vibe) {
  const h = ri(360);
  switch (vibe) {
    case 'mono': { const l = .14 + Mrnd() * .12; return { top: hexOf(h, .08, l + .1), bottom: hexOf(h, .06, l), shoes: pk(['#f2f2f2', '#1d1d1d']), acc: hexOf(h, .05, .2) }; }
    case 'pastel': return { top: hexOf(h, .55, .84), bottom: hexOf(h + pk([0, 180, 30]), .4, .78), shoes: '#fff6e0', acc: hexOf(h + 15, .45, .8) };
    case 'point': { const n = pk(S.neutral.dark.concat(S.neutral.light)), nl = hsl(n).l; return { top: hexOf(h, .65, .5), bottom: n, shoes: nl < .4 ? '#f2f2f2' : '#1d1d1d', acc: hexOf(h, .6, .45) }; }
    case 'tone': return { top: hexOf(h, .35, .62), bottom: hexOf(h, .35, .28), shoes: hexOf(h, .2, .2), acc: hexOf(h, .3, .45) };
    case 'comp': return { top: hexOf(h, .55, .55), bottom: hexOf(h + 180, .45, .32), shoes: '#f2f2f2', acc: hexOf(h, .5, .5) };
    default: return { top: hexOf(h, .3, .4), bottom: hexOf(h + 30, .25, .3), shoes: hexOf(h + 20, .35, .3), acc: hexOf(h + 30, .35, .35) };
  }
}

// 자유 후보: 예전 무작위처럼 아무 부품, 아무 색. 평가가 걸러 내고 다듬는 몫이 된다
function freeCand(ctx, body) {
  const S = ctx.S, p = { body, colors: {}, acc: {} };
  for (const s of ['head', 'top', 'legs', 'feet']) p[s] = pk(ctx.list(body, s))?.id;
  for (const k of ['top', 'bottom', 'shoes', 'skin']) if (Mrnd() < .7) p.colors[k] = pk(ctx.swatch[k]);
  p.colors.hair = pk(ctx.swatch.hair);
  if (ctx.hairTargets.has(p.head) && Mrnd() < .6) p.hair = pk(ctx.hairStyles)?.[0] || null;
  for (const k of Object.keys(S.acc)) if (Mrnd() < .35) p.acc[k] = [pk(S.acc[k].items)[0], pk(S.accSwatch)];
  p.face = ri(ctx.nFace); p.brow = ri(ctx.nBrow); p.mouth = ri(ctx.nMouth); p.cheek = ri(ctx.nCheek); p.ht = ri(5) - 2; p.hs = ri(5) - 2;
  return p;
}

function candidate(ctx, opt) {
  const S = ctx.S, body = opt.body || pk(['m', 'f']), r = Mrnd();
  if (!opt.vibe && !opt.theme && Mrnd() < .5) return freeCand(ctx, body);
  const theme = opt.theme || (r < .55 ? 'street' : r < .75 ? 'office' : r < .88 ? 'work' : 'costume');
  const outs = o => ctx.list(body, 'top').map(x => x.outfit).filter(x => themeOf(S, x) === o && (!ctx.locked || !ctx.locked(x)));
  const pool = outs(theme).length ? outs(theme) : outs('street');
  const main = pk(pool), p = { body, colors: {}, acc: {} };
  for (const s of ['top', 'legs', 'feet', 'head']) {
    const same = ctx.list(body, s).find(x => x.outfit === main);
    const alt = ctx.list(body, s).filter(x => themeOf(S, x.outfit) === theme && (!ctx.locked || !ctx.locked(x.outfit)));
    p[s] = (theme === 'costume' || Mrnd() < .6 || !alt.length ? same : pk(alt))?.id || same?.id;
  }
  if (theme !== 'costume' && Mrnd() < .7) {
    const hs = ctx.list(body, 'head').filter(x => ctx.hairTargets.has(x.id) && themeOf(S, x.outfit) !== 'costume');
    if (hs.length) p.head = pk(hs).id;
    if (ctx.hairTargets.has(p.head) && Mrnd() < .6) p.hair = pk(ctx.hairStyles.filter(h => h[0].startsWith(body + '-') || Mrnd() < .3))?.[0] || null;
  }
  if (theme !== 'costume') {
    const pal = palette(S, opt.vibe || pk(S.vibes));
    p.colors = { top: pal.top, bottom: pal.bottom, shoes: pal.shoes };
    const nA = pk([0, 1, 1, 2, 2, 3]), slots = Object.keys(S.acc).sort(() => Mrnd() - .5).slice(0, nA);
    for (const k of slots) { const it = pk(S.acc[k].items); p.acc[k] = [it[0], Mrnd() < .5 ? pal.acc : it[2]]; }
  }
  p.colors.skin = pk(ctx.swatch.skin);
  p.colors.hair = Mrnd() < .7 ? pk(S.hairNatural) : pk(ctx.swatch.hair);
  Object.assign(p, portraitFeatures(Mrnd));
  p.ht = pk([-1, 0, 0, 1]); p.hs = pk([-1, 0, 0, 0]);
  return p;
}

export function generate(ctx, norm, opt = {}) {
  const n = opt.n || 12; let best = null, bs = -1, sum = 0;
  for (let i = 0; i < n; i++) { const c = norm(candidate(ctx, opt)), s = critique(c, ctx).score; sum += s; if (s > bs) { bs = s; best = c; } }
  const im = improve(best, ctx, norm), fin = critique(im.p, ctx);
  return { p: im.p, n, avg: Math.round(sum / n), best: bs, final: fin.score, fixed: im.fixed };
}

// 옷만 갈아입는다. 얼굴, 머리, 체형, 안경 등은 플레이어가 고른 그대로 둔다.
export function seoulLooks(body) {
  const make = (name, outfit, top, bottom, shoes) => {
    const id = body + '-' + outfit;
    return { name, parts: { top: id + '-top', legs: id + '-legs', feet: id + '-feet' }, colors: { top, bottom, shoes } };
  };
  return [
    make('한강 산책', body === 'm' ? 'casualhoodie' : 'casual', '#81bbae', '#304359', '#f4efe4'),
    make('성수 나들이', body === 'm' ? 'casual2' : 'formal', '#ebc69d', '#845342', '#473633'),
    make('여의도 출근', 'suit', '#475878', '#262f44', '#161b26'),
    make('홍대의 밤', 'punk', '#b0445d', '#2a2436', '#c2b8da'),
  ];
}
