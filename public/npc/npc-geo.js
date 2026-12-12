// 시민 지오메트리 손질 (번들 밖, src/npc/index.js가 준비 때 한 번 불러옴. 실패하면 눈 없이 아키타입별 메시로 그린다)
//   eyes(g): 머리 표면에 붙는 동그란 눈, 반짝임, 볼터치, merge(gs): 아키타입 지오메트리를 하나로 합치고 정점마다 아키타입 번호 aKd
const { abs } = Math, AT = ['position', 'normal', 'color', 'uv'];
export function create(THREE) {
  // 모든 시민 아키타입(머리 본 5) 얼굴에 눈을 붙인다 (추가 드로우 콜 0, GLB 해시 불변).
  // 2026-12-11: 예전 눈은 얼굴 가운데 가장 앞쪽 z에 떠 있는 마름모라, 볼이 뒤로 휘는 자리에서 얼굴 밖으로 튀어나와 보였다.
  // 이제 머리 삼각형에 앞쪽에서 광선을 쏴 얼굴 표면 높이를 구하고, 동그란 눈(가장자리 정점마다 표면을 따라감), 작은 흰 반짝임,
  // 피부색에서 살짝 분홍으로 섞은 볼터치를 데칼처럼 표면 바로 위에 붙인다.
  const eyes = g => {
    const at = g?.attributes;
    if (!at?.position || !at.normal || !at.color || !at.uv || !g.index) return g;
    const pos = at.position.array, uv = at.uv.array, col = at.color.array, idx = g.index.array, nv0 = at.position.count;
    const isH = i => (Math.round(uv[i * 2]) >> 8) === 5;
    let y0 = 9, y1 = -9, xS = 0, xN = 0;
    for (let i = 0; i < nv0; i++) if (isH(i)) { const y = pos[i * 3 + 1]; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (!(y1 > y0 + .08)) return g;
    const h = y1 - y0, eyeY = y0 + h * .45, dx = h * .14;
    const tris = [];
    for (let t = 0; t < idx.length; t += 3) { const A = idx[t], B = idx[t + 1], C = idx[t + 2]; if (isH(A) && isH(B) && isH(C)) tris.push(A, B, C); }
    for (let i = 0; i < nv0; i++) if (isH(i) && abs(pos[i * 3 + 1] - eyeY) < h * .2) { xS += pos[i * 3]; xN++; }
    const cx = xN ? xS / xN : 0;
    // 앞(+z)에서 본 (x, y) 자리의 머리 표면 z와 그 자리 피부색 (없으면 NaN)
    const surf = (x, y) => {
      let best = -9, c = null;
      for (let t = 0; t < tris.length; t += 3) {
        const a = tris[t] * 3, b = tris[t + 1] * 3, d = tris[t + 2] * 3;
        const ax = pos[a], ay = pos[a + 1], bx = pos[b], by = pos[b + 1], qx = pos[d], qy = pos[d + 1];
        const den = (by - qy) * (ax - qx) + (qx - bx) * (ay - qy); if (abs(den) < 1e-9) continue;
        const u = ((by - qy) * (x - qx) + (qx - bx) * (y - qy)) / den, v = ((qy - ay) * (x - qx) + (ax - qx) * (y - qy)) / den, w = 1 - u - v;
        if (u < -1e-4 || v < -1e-4 || w < -1e-4) continue;
        const z = u * pos[a + 2] + v * pos[b + 2] + w * pos[d + 2];
        if (z > best) { best = z; c = [0, 1, 2].map(k => u * col[a + k] + v * col[b + k] + w * col[d + k]); }
      }
      return best > -9 ? [best, c] : null;
    };
    const P = [], N = [], Cc = [], U = [], I = [];
    // 표면을 따르는 타원 데칼: 가운데 1 + 가장자리 n 정점, 법선은 앞쪽
    // lid: 눈(검은 눈동자,반짝임) 정점은 uv.y에 10 + 눈 높이를 적어 둔다. 셰이더(blink)가 이 높이로 눈을 위아래로 눌러 깜빡인다(uv.y는 본 가중치라 1을 넘으면 1로 잘린다)
    const disk = (x, y, rx, ry, n, rgb, lift, lid) => {
      const c0 = surf(x, y); if (!c0) return 0;
      const base = nv0 + P.length / 3, col0 = typeof rgb === 'function' ? rgb(c0[1]) : rgb, wy = lid ? 10 + eyeY : 1;
      const put = (px, py, pz) => { P.push(px, py, pz); N.push(0, 0, 1); Cc.push(...col0); U.push(5 * 256 + 5, wy); };
      put(x, y, c0[0] + lift * 1.6);
      for (let k = 0; k < n; k++) {
        const t = k / n * Math.PI * 2, px = x + Math.cos(t) * rx, py = y + Math.sin(t) * ry, s = surf(px, py);
        put(px, py, (s ? s[0] : c0[0]) + lift);
      }
      for (let k = 0; k < n; k++) I.push(base, base + 1 + k, base + 1 + (k + 1) % n);
      return 1;
    };
    const ink = [.02, .018, .03], shine = [.95, .95, .97], blush = c => c ? [c[0] * .7 + .29, c[1] * .7 + .1, c[2] * .7 + .11] : [.9, .55, .55];
    let ok = 0;
    for (const e of [-1, 1]) {
      const ex = cx + e * dx;
      ok += disk(ex, eyeY, h * .046, h * .06, 10, ink, .0025, 1);
      disk(ex + h * .016, eyeY + h * .022, h * .013, h * .013, 6, shine, .0045, 1);
      disk(cx + e * (dx + h * .05), eyeY - h * .105, h * .05, h * .028, 8, blush, .0012);
    }
    if (ok < 2) return g;
    // 입: 얼굴 표면을 따라가는 가로 띠(7칸 x 2줄). uv.y = 20 + 칸 번호(0~6)로 표시하고, 셰이더(blink)가 기분에 따라 입꼬리를 올리거나 내린다
    const mY = y0 + h * .245, mW = h * .08, mT = h * .014, lip = [.24, .06, .07], mb = nv0 + P.length / 3, MC = 7;
    let mOk = 1;
    for (let r = 0; r < 2; r++) for (let k = 0; k < MC; k++) {
      const x = cx + (k / (MC - 1) * 2 - 1) * mW, y = mY + (r ? mT : -mT) * (1 - .4 * Math.abs(k / (MC - 1) * 2 - 1)), sf = surf(x, y);
      if (!sf) { mOk = 0; break; }
      P.push(x, y, sf[0] + .002); N.push(0, 0, 1); Cc.push(...lip); U.push(5 * 256 + 5, 20 + k);
    }
    if (mOk) for (let k = 0; k < MC - 1; k++) I.push(mb + k, mb + k + 1, mb + MC + k + 1, mb + k, mb + MC + k + 1, mb + MC + k);
    else { const keep = mb - nv0; P.length = keep * 3; N.length = keep * 3; Cc.length = keep * 3; U.length = keep * 2; }
    const catF = (a, b) => { const o = new Float32Array(a.length + b.length); o.set(a); o.set(b, a.length); return o; };
    const g2 = new THREE.BufferGeometry();
    g2.setAttribute('position', new THREE.BufferAttribute(catF(pos, P), 3));
    g2.setAttribute('normal', new THREE.BufferAttribute(catF(at.normal.array, N), 3));
    g2.setAttribute('color', new THREE.BufferAttribute(catF(col, Cc), 3));
    g2.setAttribute('uv', new THREE.BufferAttribute(catF(uv, U), 2));
    const nI = new Uint32Array(idx.length + I.length); nI.set(idx); nI.set(I, idx.length); g2.setIndex(new THREE.BufferAttribute(nI, 1));
    g.dispose();
    return g2;
  };
  const merge = gs => {
    const G = new THREE.BufferGeometry(), cat = (arrs, C = Float32Array) => { const o = new C(arrs.reduce((n, x) => n + x.length, 0)); let q = 0; for (const x of arrs) o.set(x, q), q += x.length; return o; };
    const A = AT.map(() => []), kd = [], I = [];
    let nv = 0;
    gs.forEach((g, idx) => {
      if (!g) return;
      const n = g.attributes.position.count;
      AT.forEach((k, j) => A[j].push(g.attributes[k].array));
      kd.push(new Float32Array(n).fill(idx));
      if (g.index) I.push(Uint32Array.from(g.index.array, v => v + nv));
      nv += n;
    });
    AT.forEach((k, j) => G.setAttribute(k, new THREE.BufferAttribute(cat(A[j]), gs.find(g => g).attributes[k].itemSize)));
    G.setAttribute('aKd', new THREE.BufferAttribute(cat(kd), 1));
    if (I.length) G.setIndex(new THREE.BufferAttribute(cat(I, Uint32Array), 1));
    return G;
  };
  // 표정: aAnim.z 소수부 f(0~.38)가 기분. f<.19 웃음(입꼬리 올림), f>=.19 입꼬리 처짐, 0 무표정
  // 눈 깜빡임: 사람은 2~6초마다 0.1~0.15초 동안 깜빡이고, 가끔 두 번 연달아 깜빡인다. 인스턴스마다 주기와 위상을 달리한다.
  // 본 변환 전에 눈 정점의 y를 눈 높이 쪽으로 누르고(감음), 반짝임은 감긴 눈에 묻힌다. uT 초 단위 시간 uniform
  const blink = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('vec4 _p4=vec4(transformed,1.);',
      'if(uv.y>15.){float _mx=(uv.y-23.)/3.,_mf=aAnim.z-floor(aAnim.z+.5),_mm=_mf<.19?_mf/.19:-(_mf-.19)/.19;transformed.y+=_mm*.0075*(_mx*_mx-.35);}\nelse if(uv.y>5.){float _ey=uv.y-10.,_sd=fract(sin(float(gl_InstanceID)*12.9898+aAnim.z*7.13)*43758.5453),_pr=2.6+_sd*3.4,_t=uT/_pr+_sd,_ph=fract(_t)*_pr,'
      + '_dbl=step(.72,fract(floor(_t)*.618+_sd)),_c=max(1.-smoothstep(.0,.075,abs(_ph-.08)),_dbl*(1.-smoothstep(.0,.06,abs(_ph-.32))));'
      + 'transformed.y=_ey+(transformed.y-_ey)*mix(1.,.08,_c);}\nvec4 _p4=vec4(transformed,1.);');
  };
  // 고개 돌리기: 인스턴스 aAnim.x의 정수부(1 + (각도 + 1.2) * 100, 0이면 정면)를 머리(본 5) 정점과 법선에 세로축 회전으로 준다.
  // 회전축은 아키타입마다 머리 중심(uHP[aAnim.z], 바인드 공간 x,z). 목 정점은 머리 본 가중치만큼만 돌아 부드럽게 이어진다
  const look = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uHP[16];')
      .replace('objectNormal=normalize(vec3(dot(_r0.xyz', 'float _hq=floor(aAnim.x),_ha=_hq>.5?(_hq-1.)*.01-1.2:0.;_ha*=(_b0==5?_w0:0.)+(_b1==5&&_b1!=_b0?1.-_w0:0.);'
        + 'float _hc=cos(_ha),_hs=sin(_ha);vec3 _h3=uHP[int(aAnim.z+.5)];vec2 _hp=_h3.xy;objectNormal.xz=vec2(objectNormal.x*_hc+objectNormal.z*_hs,-objectNormal.x*_hs+objectNormal.z*_hc);\n'
        + 'objectNormal=normalize(vec3(dot(_r0.xyz')
      // 눈동자: 고개를 돌리면 눈이 먼저 그쪽 끝으로 가고(눈이 머리를 이끄는 시선), 가만히 있을 때는 1~3초마다 2 mm 안쪽으로 작게 옮겨 다닌다(미세 도약 안구 운동)
      .replace('transformed.y=_ey+(transformed.y-_ey)*mix(1.,.08,_c);}', 'transformed.y=_ey+(transformed.y-_ey)*mix(1.,.08,_c);transformed.x+=_ha!=0.?sign(_ha)*.0045:(fract(sin(floor(uT/(1.3+_sd*1.7))*7.13+_sd*31.)*4375.)-.5)*.004;}')
      .replace('vec4 _p4=vec4(transformed,1.);', 'if(_ha!=0.){vec2 _hd=transformed.xz-_hp;transformed.xz=_hp+vec2(_hd.x*_hc+_hd.y*_hs,-_hd.x*_hs+_hd.y*_hc);}\nvec4 _p4=vec4(transformed,1.);')
      // 자세: aAnim.y 소수부(0~.38)가 자세 q. q<.5 꼿꼿(가슴 펴고 살짝 뒤로), q>=.5 숙임(허리 앞으로, 고개는 더). 스키닝 뒤 허리 높이(uHP.z) 축으로 돌려 팔다리가 찌그러지지 않는다
      .replace(',dot(_r2.xyz,objectNormal)));', ',dot(_r2.xyz,objectNormal)));\nfloat _pq=(aAnim.y-floor(aAnim.y+.5))/.38,_pl=_pq<.5?-_pq*.14:(_pq-.5)*.44;'
        + 'float _q0=_b0==1?.5:_b0==2||_b0==3?1.:_b0==4||_b0==5?1.25:_b0>=6&&_b0<=13?1.:0.,_q1=_b1==1?.5:_b1==2||_b1==3?1.:_b1==4||_b1==5?1.25:_b1>=6&&_b1<=13?1.:0.;'
        + 'float _pa=_pl*(_b1==_b0?_q0:_w0*_q0+(1.-_w0)*_q1),_pc=cos(_pa),_ps=sin(_pa);objectNormal.yz=vec2(objectNormal.y*_pc-objectNormal.z*_ps,objectNormal.y*_ps+objectNormal.z*_pc);')
      .replace('transformed=vec3(dot(_r0,_p4),dot(_r1,_p4),dot(_r2,_p4));', 'transformed=vec3(dot(_r0,_p4),dot(_r1,_p4),dot(_r2,_p4));\nif(_pa!=0.){vec2 _pd=vec2(transformed.y-_h3.z,transformed.z-_hp.y);transformed.yz=vec2(_h3.z,_hp.y)+vec2(_pd.x*_pc-_pd.y*_ps,_pd.x*_ps+_pd.y*_pc);}');
  };
  // 머리(본 5만 쓰는 정점) 중심 x,z와 허리(배 본 1) 높이
  const pivot = g => {
    const uv = g?.attributes?.uv?.array, pos = g?.attributes?.position?.array; let x = 0, z = 0, n = 0, wy = 0, wn = 0;
    if (uv && pos) for (let i = 0; i < pos.length / 3; i++) {
      const u = Math.round(uv[i * 2]); if (uv[i * 2 + 1] > 1) continue;
      if (u === 5 * 256 + 5) { x += pos[i * 3]; z += pos[i * 3 + 2]; n++; } else if (u >> 8 === 1) { wy += pos[i * 3 + 1]; wn++; }
    }
    return [n ? x / n : 0, n ? z / n : 0, wn ? wy / wn : 1];
  };
  return { eyes, merge, blink, look, pivot };
}
