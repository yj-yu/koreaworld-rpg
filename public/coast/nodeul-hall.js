// 노들섬 복합문화공간. 기존 두 동과 계단, 옥상 판정은 그대로 둔다.
// https://nodeul.org/about/  https://nodeul.org/floor-guide/
// https://vmspace.com/project/project_view.html?base_seq=OTA4
// 문틀 간격과 외장재 두께, 색은 준공 사진과 게임 속 개구에 맞춘 추정값이다.
import { at, hidden, lettering, model } from './steel.js';
import { addYard } from './nodeul-yard.js';

export function build({ THREE, x, z, height }) {
  const batch = model(THREE, x, z);
  const { block, face, solid, finish } = batch;
  const base = height(x, z);
  // NODEUL_SPEC의 회전과 원점. 현관, 서가 옥상과 보행교는 원본과 같은 좌표계다.
  const frame = { x, z, u: Math.cos(.4593), v: Math.sin(.4593) };
  const black = 0x292f32, steel = 0x4a5358, trim = 0xc5c2b9;
  const concrete = 0xd6d3ca, shade = 0x868785, light = 0xfceacf;
  const box = (l, r, a, b, y, h, color) => block(frame, l, r, a, b, y, h, color);

  // 눈앞의 외벽을 따라 오른쪽으로 s, 바깥으로 d. 건물에 묻힌 뒷면은 생략한다.
  function wall(a, b, u, v) {
    const [px, pz] = at(frame, a, b);
    const f = { x: px, z: pz, u: u * frame.u - v * frame.v, v: u * frame.v + v * frame.u };
    const pt = (s, y, d) => [px + s * f.u - d * f.v, y, pz + s * f.v + d * f.u];
    const pane = (l, r, y, h, d, c) => face(pt(l,y,d), pt(r,y,d), pt(r,h,d), pt(l,h,d), c);
    const bar = (l, r, y, h, d, c, back = 0) =>
      block(f, l, r, back, d, y, h, c, false, back, d, false, hidden.left);
    return { pt, pane, bar };
  }

  // 큰 유리에는 원래 건물의 시간대별 유리 재질이 남는다.
  // 양개문의 손잡이와 수평 안전띠, 반사색이 다른 상부 트랜섬을 분리한다.
  function windows({ pane, bar }, l, r, y, h, count, door = -1, mullions = false) {
    const step = (r - l) / count, head = y + (h-y) * .78;
    for (const b of [y, head, h - .09]) bar(l, r, b, b + .09, .093, black);
    for (let i = 0; i <= count; i++) {
      const a = l + i * step;
      if (!mullions || i % 2) bar(a - .039, a + .039, y, h, .12, black);
      if (i === count) break;
      pane(a+.039, a+step-.039, head+.09, h-.09, .021, i % 3 ? 0x506161 : 0x5a6b69);
      if (door < 0 || (i !== door && i !== door+1)) {
        pane(a+.039, a+step-.039, y+.09, y+.36, .02, 0x455455);
        continue;
      }
      const transom = y + 2.48;
      pane(a+.039, a+step-.039, transom, head, .02, 0x374347);
      bar(a+.039, a+step-.039, transom-.07, transom, .091, black);
      pane(a+.039, a+step-.039, y+.09, transom-.07, .02, i === door ? 0x415253 : 0x465859);
      pane(a+.04, a+step-.04, y+1.18, y+1.24, .034, trim);
      const s = a + (i === door ? step-.17 : .17);
      bar(s-.021, s+.021, y+.76, y+1.58, .155, trim, .105);
      for (const k of [y+.79, y+1.51]) bar(s-.02, s+.02, k, k+.038, .105, trim, .02);
    }
  }

  // 노들갤러리 2관 안의 1층 중정 화장실. 계단참 아래 통로는 비운다.
  // https://cdn.nodeul.org/wp-content/uploads/2026/09/22221049/floor_map_1_260922.png
  // 외벽의 위치는 안내도, 두 출입구의 폭과 마감은 추정이다.
  {
    const side = wall(-10.8, 0, 0, 1);
    const { pane, bar, pt } = side;
    panels(side, 25.55, 44.45, .21, 5.24, 9, .018, 0x8b8d86);
    pane(25.55, 44.45, .16, .32, .054, steel);
    for (const k of [1.82,3.5]) pane(25.55,44.45,k,k+.027,.055,shade);
    bar(37.44,43.98,2.66,2.79,.29,steel);
    pane(37.54,43.88,2.37,2.66,.057,black);
    const wc = { W:[[0,0,2.2,10,5,4,7.8,10,10,0]], C:[[10,0,0,0,0,10,10,10]] };
    lettering('WC', wc, (s,t)=>pt(40.71+s*.02,2.51-t*.019,.071), face, light);
    for (const [a,robe] of [[38.9,true],[42.5,false]]) {
      pane(a-.8,a+.8,.16,2.37,.064,black);
      pane(a-.65,a+.65,.18,2.3,.081,0x3c4848);
      pane(a+.47,a+.51,.87,1.43,.10,trim);
      pane(a-.19,a+.19,1.43,1.9,.103,robe ? 0x943c36 : 0x30526f);
      pane(a-.045,a+.045,1.751,1.84,.12,light);
      const width = robe ? .128 : .075;
      face(pt(a-width,1.56,.12),pt(a+width,1.56,.12),pt(a+.07,1.722,.12),pt(a-.07,1.722,.12),light);
      for (const i of [-.043,.043]) pane(a+i-.019,a+i+.019,1.468,1.561,.12,light);
    }
  }

  // 잔디마당에서 보이는 서가의 두 층 유리와 시멘트 패널.
  function panels({ pane }, l, r, y, h, count, d, c = concrete) {
    pane(l, r, y, h, d, c);
    for (let i = 1; i < count; i++) {
      const a = l + (r - l) * i / count;
      pane(a-.014, a+.014, y, h, d+.017, shade);
    }
  }
  const west = wall(-38, 0, 0, 1), corner = wall(-36.075, 0, 0, 1);
  windows(west, -14.85, 3.25, .56, 5.26, 10);
  windows(corner, -8.98, 3.25, 6.2, 9.81, 7);
  panels(west, 3.3, 6.63, .5, 5.56, 6, .022);
  panels(corner, 3.3, 8.06, 5.94, 10.47, 4, .021);
  for (const [a, b] of [[-14.94, -14.85], [3.26, 3.34]])
    west.bar(a,b,.54,5.56,.124,steel,-.1);

  const front = wall(0, 12.825, 1, 0);
  windows(front, -35.5, -10.8, .55, 4.94, 15, 11);
  front.bar(-35.68, -10.62, 4.94, 5.32, .16, trim, -.35);
  front.bar(-18.41, -13.07, 3.23, 3.41, 1.06, steel);
  front.bar(-17.23, -14.25, 3.16, 3.23, .9, light, .81);
  front.bar(-17.31, -14.17, 4.16, 4.82, .165, 0x344649, .016);
  const upper = wall(0, 11.13, 1, 0);
  windows(upper, -35.8, -20, 5.94, 10.36, 10, -1, true);
  panels(upper, -19.87, -12.94, 5.94, 10.47, 6, -.19);
  const back = wall(0, -17.825, -1, 0);
  windows(back, 10.81, 35.49, .56, 4.94, 14);
  windows(wall(0, -12.175, -1, 0), 15.14, 33.66, 6.2, 9.8, 11);
  windows(wall(-12.725, 0, 0, -1), -7.96, 8.96, 6.2, 9.8, 10);
  back.bar(10.82, 35.48, 4.96, 5.31, .06, trim, -.28);

  // 두 동 사이의 1층 출입구와 그늘진 문설주.
  const live = wall(3.775,0,0,1);
  for (const [side, l, r, door, h] of [[wall(-7.675,0,0,-1), -10.34, 15.34, 8, 5.03],
    [live, -15.94, 9.94, 5, 5.93]]) {
    windows(side, l, r, .55, h, 17, door);
    const mid = l + (r - l) * (door+1) / 17;
    for (const s of [mid-1.72, mid+1.72])
      side.bar(s-.16, s+.16, .48, h, .179, concrete);
    side.bar(mid-1.56, mid+1.56, 3.08, h-.2, .137, steel);
    side.bar(mid-1.51, mid+1.51, 3.05, 3.18, .47, black);
    side.pane(mid-1.32, mid+1.32, 3.077, 3.15, .482, light);
    if (side === live) {
      side.bar(mid-1.46, mid+1.46, 3.3, 3.95, .208, 0x294340, .135);
      lettering('라이브하우스', {
        라:[[0,1,5,1,5,4.7,0,4.7,0,8.7,5.4,8.7],[8,0,8,10],[8,4,10,4]],
        이:[[3,1,5,2,6,5,5,8,3,9,1,8,0,5,1,2,3,1],[9,0,9,10]],
        브:[[1,0,1,6,9,6,9,0],[1,3,9,3],[0,9.5,10,9.5]],
        하:[[2,0,4,0],[0,2,6,2],[3,4,5,4.8,5.6,6.6,5,8.4,3,9.2,1,8.4,.4,6.6,1,4.8,3,4],[8,0,8,10],[8,4,10,4]],
        우:[[3,0,7,0,9,1.2,9,3.4,7,4.6,3,4.6,1,3.4,1,1.2,3,0],[0,6.9,10,6.9],[5,6.9,5,10]],
        스:[[.6,6,5,.3,9.4,6],[0,9.5,10,9.5]],
      }, (s,h) => side.pt(mid+s*.031,3.63-h*.034,.228),face,light);
    }
  }

  // 옥외 계단과 승강기 사이에 보이는 작은 금속 글자. 사진의 조형물은 복제하지 않는다.
  lettering('Nodeul Island', {
    N:[[1,10,1,0,9,10,9,0]], o:[[4,3,6,3,8,5,8,8,6,10,4,10,2,8,2,5,4,3]],
    d:[[9,0,9,10],[9,5,6,3,3,3,1,5,1,8,3,10,6,10,9,8]],
    e:[[9,9,7,10,3,10,1,8,1,5,3,3,7,3,9,5,9,6.3,1,6.3]],
    u:[[1,3,1,8,3,10,6,10,9,8],[9,3,9,10]], l:[[5,0,5,10]],
    ' ':[], I:[[5,0,5,10]], s:[[8,4,6,3,4,3,2,4,2,5.6,8,7.4,8,9,6,10,4,10,2,9]],
    a:[[1,4,3,3,7,3,9,5,9,10],[9,6,3,6,1,7,1,9,3,10,6,10,9,8]],
    n:[[1,3,1,10],[1,5,4,3,7,3,9,5,9,10]],
  }, (s,h) => upper.pt(-16.46+s*.025,8.68-h*.042,-.13),face,black);
  lettering('노들서가', {
    노:[[1,0,1,5,9,5],[5,5,5,9],[0,9,10,9]],
    들:[[9,0,1,0,1,2.45,9,2.45],[0,4.24,10,4.24],[1,6,9,6,9,8,1,8,1,10,9,10]],
    서:[[3,0,3,4,0,9],[3,4,6,9],[5,4,9,4],[9,0,9,10]],
    가:[[0,1,5,1,5,4,4,7,0,9],[8,0,8,10],[8,4,10,4]],
  }, (s, h) => front.pt(-15.74+s*.039, 4.5-h*.041, .189), face, light);

  // 높은 유백색 유리 채널. 위아래에 수평 고정대를 두고 양 끝을 돌려 닫는다.
  const channel = ({ pt: p, bar }, a, b, count) => {
    const step = (b-a)/count;
    const frost = [0xb9c9bf, 0xbccbc1, 0xb6c6bd, 0xbccbc2, 0xbacbc3];
    for (let i=0; i<count; i++) {
      const l = a + i*step, r = l+step;
      const c = frost[i % frost.length];
      face(p(l,7.08,0), p(l+.034,7.08,.026), p(l+.034,12.36,.026), p(l,12.36,0), 0x92a9a2);
      face(p(l+.034,7.08,.026), p(r,7.08,0), p(r,12.36,0), p(l+.034,12.36,.026), c);
    }
    for (const h of [7.02, 9.69, 12.29]) bar(a,b,h,h+.09,.084,0xd3d4ca,-.59);
  };
  channel(wall(0,11.354,1,0), 9.67, 33.46, 63);
  channel(wall(9.67,0,0,1), -16.86, 11.354, 74);
  channel(wall(0,-16.86,-1,0), -33.46, -9.67, 63);
  channel(wall(33.46,0,0,-1), -11.354, 16.86, 74);

  // 원래 기둥 사이의 1층 창, 보와 안쪽 차양.
  for (const side of [1, -1]) {
    const w = wall(0, side > 0 ? 12.725 : -18.725, side, 0);
    const [a,b] = side > 0 ? [7.51, 31.58] : [-31.28, -7.82];
    windows(w, a, b, .56, side > 0 ? 5.73 : 5.33, 13, side > 0 ? 6 : -1);
    for(let i=0; i<5; i++) {
      const p = side*(7+5.4*i);
      w.bar(p-.36,p+.36,.49,.7,.29,shade,-.18);
      w.bar(p-.385,p+.385,5.98,6.51,.32,trim,-.24);
    }
    w.bar(a-.4,b+.4,5.86,6.04,.284,steel,-.32);
    for (let i=0; i<4; i++) {
      const p = side*(9.7+5.4*i);
      w.bar(p-2.27,p+2.27,5.75,5.86,.48,black,.04);
      w.pane(p-1.63,p+1.63,5.78,5.83,.493,light);
    }
  }
  panels(wall(34,0,0,-1), -12.36, 18.37, .51, 6.66, 20, .018);

  // 공개 통로와 현관의 검은 노출 보, 설비대와 줄조명. 중앙 야간등은 가리지 않는다.
  for (const [l, r, a, b, h] of [[-7.5,4.2,-3.17,3.17,5.48], [-8.28,8.28,13.82,18.38,4.56]]) {
    const mid = (a+b)/2;
    for (const side of [-1,1]) {
      const t = mid + side*(b-a)*.36;
      box(l, r, t-.09, t+.09, h-.26, h, black);
      box(l, r, t-.15, t+.15, h-.27, h-.22, steel);
      const k = mid + side*(b-a)*.21;
      box(l, r, k-.24, k+.24, h-.14, h-.08, black);
      for (let s=l+.18; s<r-.1; s+=.69)
        box(s-.028,s+.028,k-.27,k+.27,h-.18,h-.14,steel);
      for (let i=0; i<4; i++) {
        const s = l+(r-l)*(i+.5)/4;
        box(s-.95,s+.95,k-.055,k+.055,h-.246,h-.18,light);
      }
    }
    for (let i=0; i<=6; i++) {
      const s = l+.04+(r-l-.08)*i/6;
      for (const [p,q] of [[a,mid-.24],[mid+.24,b]]) box(s-.036,s+.036,p,q,h-.081,h,black);
    }
  }

  // 원래 디딤판을 덮지 않고 수직면의 단 끝만 구분한다.
  let edge = 3.2;
  for (let i=1; i<32; i++) {
    edge += i === 16 ? 1.25 : .285;
    const h = 6.06 - i*5.7/32;
    wall(0,edge,1,0).pane(-7.44,-5.06,h-.05,h-.018,.012,shade);
  }

  // 서가 옥상은 동쪽 연결다리 착지부가 열려 있다.
  function fence(w, l, r, y) {
    const count = Math.ceil((r-l)/.19);
    for (let i=1; i<count; i++) {
      const k = l+(r-l)*i/count;
      w.pane(k-.016,k+.016,y+.065,y+1.06,0,steel);
    }
    w.bar(l,r,y+.055,y+.1,.031,steel,-.031);
    w.bar(l,r,y+1.11,y+1.14,.059,0x837365,-.059);
  }
  fence(wall(0,11.25,1,0),-36.15,-12.65,10.95);
  fence(wall(0,-12.25,1,0),-36.15,-12.65,10.95);
  fence(wall(-36.15,0,0,1),-12.25,11.25,10.95);
  const landing = wall(-12.65,0,0,1);
  fence(landing,-12.25,3.25,10.95);
  fence(landing,8.3,11.25,10.95);
  fence(wall(0,-3.05,1,0),-8.1,4.1,6.06);
  fence(wall(0,3.05,1,0),-5.08,4.1,6.06);
  const rail = wall(-5.08,0,0,1);
  for (const [a,b,y,h] of [[3.05,7.475,6.06,3.21],[7.475,8.725,3.21,3.21],[8.725,13,3.21,.36]]) {
    const n = Math.ceil((b-a)/.18);
    for (let i=1;i<n;i++) {
      const z = a + i*(b-a)/n, low = y+i*(h-y)/n;
      rail.pane(z-.016,z+.016,low-.17,low+1.07,0,steel);
    }
  }

  // 잔디 쪽의 회색 승강기 코어. 본체 충돌선 안에 두고 옥상 위만 막는다.
  box(-38,-36.32,6.63,10.92,5.57,12.85,0x767274);
  const shaft = wall(-38,0,0,1);
  panels(shaft,6.63,10.92,.5,12.85,8,.043,0x787577);
  for (const k of [7.28,9.76])
    shaft.pane(k,k+.45,11.54,12.04,.073,black);
  panels(wall(0,10.92,1,0),-38,-36.32,5.91,12.85,3,.022,0x767274);
  box(-38.08,-36.27,6.58,10.98,12.85,12.95,steel);
  solid([[-38,6.63],[-36.32,6.63],[-36.32,10.92],[-38,10.92]].map(p => at(frame,...p)),
    base+10.95,base+12.95);
  // 뒤편 데크는 낮은 쪽에서 걸어오면 상판 아래로 들어갈 수 있다.
  // 기존 난간 아래 기단까지 막되 서쪽 Gate 4의 4m 개구는 남긴다.
  function guard(l,r,a,b) {
    solid([at(frame,l,a),at(frame,r,a),at(frame,r,b),at(frame,l,b)],base-2.2,base+1.17);
  }
  guard(-45.2,-14,-28.86,-28.74);
  guard(-14,10,-33.36,-33.24);
  guard(10,36,-28.86,-28.74);
  guard(-45.26,-45.14,-28.8,12.5);
  // 돌출부 양옆은 두 기존 모서리 기둥 사이를 같은 단면으로 잇는다.
  for (const u of [-14,10]) {
    for (const h of [.76,1.14]) box(u-.05,u+.05,-33.3,-28.8,h,h+.06,0x3f4750);
    box(u-.027,u+.027,-31.077,-31.023,.24,1.17,0x3f4750);
    guard(u-.06,u+.06,-33.3,-28.8);
  }
  const paving = {};
  const grove = addYard(batch, frame, base, paving);
  const result = finish();
  result.datum = base;
  result.grove = grove;
  result.paving = paving;
  result.mesh.position.y = base;
  return result;
}
