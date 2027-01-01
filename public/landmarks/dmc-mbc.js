// 상암 문화방송 본사. 지상층 라디오 스튜디오와 연결통로 아래의 창.
// 두 동의 층 배분, 외장과 조명, 출입구의 세부 치수는 추정.

export const make = ({ DMC_MBC_SPEC, localFrame }) => {
  function buildDmcMbc(A) {
    const o = DMC_MBC_SPEC, { V, box } = localFrame(A, o.ry);
    const silver = 0xc8d1d7, steel = 0x667889, ink = 0x273745, warm = 0xffdfab, ice = 0xbfeaff;
    const trim = (x, y, z, w, h, d, c = silver) => A.box('metal', ...V(x, y, z), w, h, d, o.ry, c, 0, 0, true);
    const light = (x, y, z, w, h, d, c = warm) => A.box('glow', ...V(x, y, z), w, h, d, o.ry, c, 0, 0, true);
    const rod = (a, b, t, c = silver) => A.beam('metal', ...V(...a), ...V(...b), t, c);
    const base = (x, z, w, d, top = 5) => box('stone', x, o.skirt, z, w, top-o.skirt, d, 0xbdbbb5);
    const sides = [-1, 1];

    // Shift whole atlas repeats on the six front vertices from prismFaces.
    // Negative U identifies the lobby (-16) or doors (-20). The integer
    // part of V identifies the hall and door pair for a continuous view.
    const uv = A.b.glass.uv;
    const lobby = (u, v, ...args) => {
      const start = uv.length;
      box('glass', ...args);
      for (let i = start; i < start + 12; i += 2) {
        uv[i] += u;
        uv[i+1] += v;
      }
    };

    // 높이 차가 큰 광장. 기단은 각 충돌 윤곽 안에 두고 두 현관의 문턱을 따로 맞춘다.
    base(-1.25, 2, 34.5, 24);
    base(34, 3, 36, 52);
    base(-38, -6.7, 36, 34.6);
    for (const x of [-51.5, -24.5]) base(x, 12.3, 9, 3.4);
    base(-38, 12.3, 18, 3.4, -.23);
    for (const [x, z, w, y] of [[-1.25, 14, 34.5, -.55], [34, 29, 36, -2.15]]) {
      lobby(-16, z === 29 ? 1 : 0, x, y, z, w-.6, 4.92-y, .16, 0x7097aa, (w-.6)/12, 4.92-y);
      for (let j = -6; j <= 6; j++) trim(x+j*(w-.6)/12, y, z+.11, .16, 4.96-y, .26);
      trim(x, 4.86, z, w+.18, .23, .84);
    }
    for (const [x, z, y] of [[-3, 14, -.43], [27, 29, -2.04]]) {
      trim(x, y-.36, z+.3, 9.48, .36, .72, steel);
      trim(x, y+2.72, z+.31, 9.4, .32, .67, ink);
      for (const dx of [-3, 0, 3]) {
        const a = x+dx;
        lobby(-20, (z === 29 ? 4 : 1) + dx/3, a, y, z+.24, 2.87, 2.74, .28, 0xabc7d4, 1.435, 2.74);
        for (const s of sides) {
          trim(a+s*1.4, y, z+.4, .13, 2.75, .21);
          trim(a+s*.19, y+.8, z+.48, .052, .76, .23, steel);
          trim(a+s*.72, y+1.33, z+.395, 1.27, .052, .037);
        }
        trim(a, y, z+.39, .065, 2.73, .12, ink);
        light(a, y+2.69, z+.48, 2.37, .034, .09);
      }
      const h = y+3.87;
      trim(x, h, z+2, 13.5, .28, 4.17, steel);
      trim(x, h-.08, z+4.08, 13.64, .41, .16);
      for (const s of sides) {
        trim(x+s*5.37, h+2.05, z, .28, .32, .51, steel);
        rod([x+s*5.37, h+2.21, z-.1], [x+s*5.37, h+.14, z+3.75], .075);
        light(x, h-.045, z+2+s*1.14, 11.8, .058, .11);
      }
    }

    // 광장 쪽 라디오 스튜디오. 깊은 창틀 안의 데스크, 마이크 암, 흡음판.
    for (const x of [-51.5, -24.5]) {
      box('glass', x, .02, 14, 6.4, 3.92, .19, 0x88a9b7, 1.6, 3.92);
      trim(x, 3.9, 14.31, 6.89, .22, .92);
      for (const s of sides) trim(x+s*3.22, -.37, 14.1, .29, 4.46, .46);
    }
    trim(-38, 4.62, 12.71, 18.2, .43, 3.57);
    trim(-38, -.28, 12.36, 18.13, .11, 3.59, steel);
    for (let i = -3; i <= 3; i++) trim(-38+2.98*i, -.23, 14, .12, 4.89, .19);
    trim(-38, -.19, 10.55, 18.04, 4.83, .16, ink);
    trim(-38, 3.88, 14, 18.12, .38, .24, steel);
    for (let i = -12; i <= 12; i++) {
      const h = .64+1.68*Math.abs(Math.sin(i*1.18+.5));
      trim(-38+i*.66, 1.92-h/2, 10.71, .41, h, .26, i%3 ? 0xb17852 : 0x447d94);
      light(-38+i*.66, 1.97-h/2, 10.84, .29, .048, .022, i%3 ? warm : ice);
    }
    for (const x of [-42, -34]) {
      trim(x, -.2, 12.53, 5.1, .61, 1.04, ink);
      trim(x, .41, 12.53, 5.35, .11, 1.18);
      light(x, .26, 13.06, 4.87, .044, .061, ice);
      // Control desk, cue monitor and two articulated microphones per bay.
      trim(x, .52, 12.64, .13, .6, .15, ink);
      trim(x, .72, 12.64, .92, .49, .13, ink);
      light(x, .79, 12.71, .06, .05, .03, ice);
      for (const s of sides) {
        const seat = x+s*1.12;
        trim(seat, -.17, 11.55, .14, .54, .14, steel);
        trim(seat, .32, 11.55, .67, .13, .69, ink);
        trim(seat, .35, 11.27, .66, .73, .16, 0x466881);
        rod([x+s*1.94, .49, 12.6], [x+s*1.45, 1.24, 12.1], .044, ink);
        A.frustum('metal', ...V(x+s*1.46, 1.12, 12.1), .097, .097, .097, .097, .33, 8, o.ry, ink, 0, 0, true, true);
        light(x+s*1.46, 1.16, 12.1, .18, .023, .19, 0xf04738);
      }
      light(x, 4.55, 12.61, 4.85, .084, .41);
    }
    light(-38, 3.96, 14.12, 1.28, .21, .16, 0xf04738);

    const firstOffice = uv.length;
    // 두 동의 유닛 커튼월. 큰 스튜디오 층과 촘촘한 사무실 층의 수평선을 구분한다.
    for (const [x, z, w, d, h, top, u, v, ph] of o.towers) {
      const west = x < 0;
      for (const [y, a, b, r, n] of [[5, w, d, h, west ? 7 : 10], [h, u, v, top, west ? 2 : 3]]) {
        const pitch = (r-y)/n;
        A.box('glass', ...V(x, y, z), a, r-y, b, o.ry, west ? 0x8faab8 : 0x9bbdce, a/12, pitch, true);
        for (let i = 1; i < n; i++) {
          trim(x, y+i*pitch-.24, z, a+.38, west ? .37 : .24, b+.38);
        }
        for (let i = -6; i <= 6; i += west ? 2 : 1) {
          trim(x+i*(a-.32)/12, y-.057, z, .19, r-y-.05, b+.61, west ? steel : silver);
        }
        trim(x, r-.42, z, a+.82, .52, b+.82);
      }
      for (const s of sides) {
        for (let j = -2; j <= 2; j++) {
          trim(x+s*w/2, 4.88, z+j*d/5, .56, h-5.16, .36);
        }
        light(x, h-.36, z+s*(d/2+.43), w-.8, .095, .089, ice);
      }
      trim(x, top, z, u-4, ph, v-4, steel);
      for (const s of sides) {
        const gz = z+s*10, y = top+ph;
        trim(x, y-.03, gz, 15.1, .23, 4.5, ink);
        for (let k = -4; k <= 4; k++) trim(x+k*1.69, y+.17, gz, .24, .19, 4.56);
      }
      for (let j = 0; j < 4; j++) trim(x, top+.38+j*.62, z, u-3.8, .18, v-3.8, ink);
    }

    // 경사 아트리움과 지붕. 앞면은 아래에서 위로 물러나고 보행 가능한 상면은 수평이다.
    const a = -18.5, b = 16;
    const face = (p, q, r, s, u, v) => A.b.glass.pushQuad(...p, ...q, ...r, ...s, ...A.rgb(0xa3cdda), u, v);
    face(V(a, 5, 14), V(b, 5, 14), V(b, 25, 10), V(a, 25, 10), 3, 1.25);
    face(V(b, 5, -10), V(a, 5, -10), V(a, 25, -10), V(b, 25, -10), 3, 1.25);
    face(V(a, 5, -10), V(a, 5, 14), V(a, 25, 10), V(a, 25, -10), 2, 1.25);
    for (let i = 0; i <= 12; i++) {
      const x = a+(b-a)*i/12;
      rod([x, 4.95, 14.15], [x, 24.88, 10.16], .15);
    }
    for (let i = 1; i < 5; i++) trim(-1.25, 5+i*4, 14.17-i*.8, 34.53, .16, .48);
    trim(-1.25, 24.55, 2, 34.68, .45, 24.14);
    light(-1.25, 24.49, 13.67, 33, .091, .12, ice);

    // 복층 연결통로. 중앙의 열린 창을 남기고 광장에서 보이는 천장에 매입등을 단다.
    box('glass', -2, 38.8, 0, 36.2, 8.8, 12.6, 0x93c1ce, 3, 4.4);
    // Shift complete repeats only. officeGlazing reads the negative U
    // tag. clearGlassCaps resets horizontal faces before rendering.
    for (let i = firstOffice; i < uv.length; i += 2) uv[i] -= 8;
    trim(-2, 38, 0, 36.54, .9, 13.4);
    trim(-2, 47.48, 0, 36.54, .97, 13.4);
    trim(-2, 43, 0, 36.3, .24, 13, steel);
    for (let i = -6; i <= 6; i++) trim(-2+i*3, 38.84, 0, .14, 8.69, 12.93);
    for (const s of sides) {
      const z = s*6.55;
      for (let i = 0; i < 6; i++) {
        const x = -20+i*6;
        for (const t of sides) rod([x+3+t*3, 38.66, z], [x+3, 47.68, z], .17);
      }
      light(-2, 38.24, s*6.71, 35.95, .11, .12, ice);
      for (let i = -2; i <= 2; i++) light(-2+i*6, 37.93, s*4.8, 4.28, .093, .15);
    }

    // 기존 옥상 높이에 송신 설비와 속이 파인 접시를 얹는다.
    const [mx, , mz] = V(34, 0, 2), [dx, , dz] = V(-38, 0, -4);
    A.frustum('metal', mx, 71, mz, 1.6, 1.6, .25, .25, 8.5, 6, 0, silver);
    for (const y of [74, 77]) trim(34, y, 2, 4.6, .26, .45);
    light(34, 79.4, 2, .65, .65, .65, 0xff3b30);
    A.frustum('metal', dx, 65, dz, .55, .55, .4, .4, 2.2, 6, 0, steel);
    A.frustum('metal', dx, 67, dz, .6, .6, 3.2, 2.6, 1.6, 12, o.ry, silver, 0, 0, false, true);
    const rim = i => {
      const t = (i+.5)*Math.PI/6;
      return V(-38+3.2*Math.cos(t), 68.6, -4+2.6*Math.sin(t));
    };
    for (let i = 0; i < 12; i++) {
      A.b.metal.pushTri(dx, 67.24, dz, ...rim(i+1), ...rim(i), ...A.rgb(0xf1f2ef), .5, 0, 1, .5, 0, .5);
      if (i%4 === 0) A.beam('metal', ...rim(i), dx, 69.54, dz, .056, steel);
    }
    trim(-38, 69.38, -4, .42, .39, .42, ink);
    A.frustum('metal', ...V(-33, 65, -4), .35, .35, .12, .12, 6.5, 4, 0, silver);
  }

  return buildDmcMbc;
};
