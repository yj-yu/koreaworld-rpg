// 한강 진입 램프 중 정밀도로지도 A2 링크의 평균, 최대 이격이 모두 줄어든 구간만 허용.
// 원본 10cm 좌표열과 속성의 FNV 서명으로 재수집, 분할, 반대편 차도를 구분한다.
// 국토지리정보원 정밀도로지도 2026-12-13, seoul-links-01..04. 주석은 청크, 도로 순번, 대조 링크.
const dongho = 0x0f26715e; // 8,7:39 A2239B207015 -> A2239B206014
const checked = new Set([
  dongho,
  0xa0eab20d, // 0,11:1 A2238C800550
  0x8590f803, // 0,13:29 A223AC715031
  0xac09cf57, // 9,5:2 A2237C310227
  0x6b7570a7, // 9,7:55 A2239B206939
  0x3460cfbc, // 15,7:78 A2237C310041
  0x39c48ff3, // 22,7:4 A2239B206999
  0xe771bdfa, // -20,-2:7 A223AD185658
  0x9c30a250, // -13,4:40 A2238C800804
  0xb0b65336, // -13,4:41 A2238C800804
  0xe7fe3e39, // -7,6:35 A2238C800329
  0x57a6d6e1, // -22,0:64 A223AD000816
  0xd046b03b, // -22,-1:22 A223AD000816
  0xfdf7825d, // -18,2:15 A223AD000845
  0x8a31418b, // -18,2:17 A223AD000833
  0x414423c3, // -13,7:102 A223AD000491
  0x2f8a5723, // -12,7:8 A223AD000493
  0xc2af522a, // 6,9:21 A222CF700275
  0x76051d63, // 6,10:42 A223AD000934
  0x2c6739ee, // 13,9:76 A2239B206028
  0xe793affd, // 32,-2:13 A222BE901003
  0xdeb8fcbe, // 33,-2:37 A223BF049038
]);

function signature(flags, points) {
  let h = 2166136261 ^ flags;
  for (const [x, z] of points) {
    h = Math.imul(h ^ Math.round(x * 10), 16777619);
    h = Math.imul(h ^ Math.round(z * 10), 16777619);
  }
  return h >>> 0;
}

// 양쪽 진행 방향을 이등분한 접선의 기울기 tan(turn / 2).
function slope(a, b, c) {
  const x = b[0] - a[0], z = b[1] - a[1], u = c[0] - b[0], v = c[1] - b[1];
  const l = Math.hypot(x, z), m = Math.hypot(u, v);
  if (Math.min(l, m) < 4) return 0;
  const cos = (x * u + z * v) / (l * m);
  return cos < .996 && cos > .766 ? (x * v - z * u) / (l * m * (1 + cos)) : 0;
}

// 원본 노드 사이에만 3차 에르미트 곡선을 보간한다. 양 끝 한 칸은 직선으로 남겨
// 타 링크 접속 방향도 고정한다. 손질한 좌표를 한강 마스킹, 노면, 충돌면이 함께 쓴다.
export function curveRamp(r, pts, isNear = true) {
  if (r.c !== 0 || pts.length < 3 || r.w !== 7.5 || (r.flags & 131) !== 131) return;
  const id = signature(r.flags, pts);
  if (!checked.has(id)) return;
  const out = [pts[0]], last = pts.length - 1;
  let a = 0;
  for (let i = 1; i <= last; i++) {
    const p = pts[i - 1], q = pts[i], x = q[0] - p[0], z = q[1] - p[1], d = Math.hypot(x, z);
    const b = i < last ? slope(p, q, pts[i + 1]) : 0;
    const first = out.length - 1;
    if ((a || b) && d >= 4 && d <= 42) {
      const n = Math.ceil(d / (Math.max(Math.abs(a), Math.abs(b)) > .2 ? 2 : 3));
      const start = i === 1 ? 1 : 0, end = i === last ? 1 : 0, steps = n - start - end;
      for (let j = 1; j < n; j++) {
        const t = (j - start) / steps, f = j / n;
        const v = d * steps / n * t * (1 - t) * ((t - 1) * a - t * b);
        const h = v / Math.sqrt(1 + 4 * v * v) / d; // 기존 선분에서 0.5m 미만
        out.push([p[0] + x * f - z * h, p[1] + z * f + x * h]);
      }
    }
    out.push(q);
    if (!isNear && out.length - first > 2) simplify(out, first + (i === 1 ? 1 : 0), out.length - 1 - (i === last ? 1 : 0));
    a = b;
  }
  pts.splice(0, pts.length, ...out);
  return id === dongho;
}

// 중거리에서 한 직선으로 대체 가능한 점만 뺀다. 각 원본 선분 내의 보간점은
// 현과의 횡방향 간격을 6cm 이내로 제한한다. 양 끝 직선 구간은 남긴다.
function simplify(pts, first, last) {
  if (last - first < 2) return;
  const [x, z] = pts[first], dx = pts[last][0] - x, dz = pts[last][1] - z;
  let worst = .06 * Math.hypot(dx, dz), keep = 0;
  for (let j = first + 1; j < last; j++) {
    const error = Math.abs((pts[j][0] - x) * dz - (pts[j][1] - z) * dx);
    if (error > worst) { worst = error; keep = j; }
  }
  if (!keep) pts.splice(first + 1, last - first - 1);
  else {
    simplify(pts, keep, last);
    simplify(pts, first, keep);
  }
}

// 동호대교 남단. s는 교량 축을 따라 북쪽으로 잰 거리, l은 동쪽 변위(m).
// A2는 외측 차로가 게임 상판 밖에 있다. 서측 분기를 38 m 폭에 맞추고
// 중앙 철도 양쪽에 본선이 붙도록 완화한다. 각 진입로의 육상 접점은 고정한다.
const at = (p,x,z) => Math.abs(p[0]-x)<.1 && Math.abs(p[1]-z)<.1;
const east = P => at(P[0],4325,3603.5) && at(P.at(-1),4050.3,3761.8);
const west = P => at(P[0],3966.5,3669.2) && at(P.at(-1),4027.9,3810.1);
export const donghoArm = P => east(P) || west(P);

export function prepareRamp(r,P,near,d) {
  // Mapo north. Fit the through road between A2238C800705 and
  // A2238C800707, and its fork to A2238C800139. Preserve all four ends.
  if (!r.c && r.flags===2 && P[0]?.[0]<-3048 && P[0][0]>-3074) {
    const key=signature(2,P);
    if (key===0xea843c5) P.splice(1,5,[-3076.2,3420.9],[-3081.9,3409.9],[-3089.8,3395.6],
      P[3],[-3176.9,3237.5],[-3200.9,3194.1],[-3226.4,3148.1],[-3246,3113.2]);
    if (key===0x91e62ded) P.splice(1,1,[-3064.7,3421.1],[-3070.6,3404.6]);
  }
  if (curveRamp(r,P,near) && d) {
    // 맨 끝 106 m만 상판 중복이다. 앞의 21 m를 지우면 바깥 차로가 끊긴다.
    P.pop();
    return;
  }
  if (!d || r.c>1 || !(r.flags&1) || P[0]?.[0]<3950 || P[0]?.[0]>4170) return;
  const id = signature(r.flags,P);
  const point = (s,l) => [d.x1+s*d.ux-l*d.uz, d.z1+s*d.uz+l*d.ux];
  if (id===0xa7aa694e) {
    // A2238C850042, A2239B206153. 기존 분기 노드에서 양 차로가 평행하게 출발한다.
    const exit = [[198,-12.8],[193,-13.3],[188,-14.2],[183,-15.5],[168,-20.3],
      [163,-21.6],[158,-22.55],[153,-23.15],[146,-23.55]];
    P.splice(1,1,...exit.map(v=>point(...v)));
  } else if (id===0xe46dce13 || id===0x2bb4b7d8) {
    // 교량 시작점 부근의 중심선은 철도 위에 있거나 난간에 붙어 있다.
    const north = id===0xe46dce13, rows = north ?
      [[-132,1.5],[-110,2.5],[-80,4.6],[-15,10.6],[6,12],[26,12.5],[48,12.5]] :
      [[48,-12.5],[26,-12.5],[10,-13],[-15,-14.6],[-60,-17.4],[-90,-18],[-130,-18.2]];
    P.splice(1,P.length-2,...rows.map(v=>point(...v)));
  }
}

// 상판 투영 구간은 본선과 같은 높이, 바깥쪽은 접속 거리로 추정한 완화 경사.
// 한쪽 끝이 청크 경계인 북서측은 분할 지점을 그대로 공유한다.
export function donghoGrade(P,Y,d) {
  const a=P[0], b=P.at(-1);
  if (a[0]<3500 || a[0]>4326 || a[1]<2590 || a[1]>4005) return false;
  const station = ([x,z]) => (x-d.x1)*d.ux+(z-d.z1)*d.uz;
  const smooth = v => (v=Math.min(1,Math.max(0,v)), v*v*(3-2*v));
  const last=P.length-1;
  if (east(P)) {
    const ground=Y[0];
    for (let i=0; i<=last; i++) {
      const [x,z]=P[i], l=(z-d.z1)*d.ux-(x-d.x1)*d.uz;
      const h=d.yA+(d.D-d.yA)*Math.min(1,(station(P[i])-d.sA)/(d.sa-d.sA))-.03;
      Y[i]=h+(ground-h)*smooth((l-33)/299.1);
    }
    Y[0]=ground;
    return true;
  }
  if (west(P)) {
    const end=Y[last];
    for (let i=0; i<=last; i++) Y[i]=d.D+(end-d.D)*smooth((156-station(P[i]))/(156-station(b)));
    return true;
  }
  if (at(a,3578.1,2927.4) && at(b,3520.1,2824.8) || at(a,3512.3,2864.2) && at(b,3549.1,2929.1)) {
    const land = station(a)>station(b) ? 0 : last;
    const y=Y[land], start=station(P[last-land]), end=station(P[land]);
    for (let i=0;i<=last;i++) Y[i]=d.yB+(y-d.yB)*smooth((station(P[i])-start)/(end-start));
    return true;
  }
  // 강변북로 A2237C315002..5, 009..11, 024. 교차부 두 방향 19.6~20.2 m.
  if (at(a,4003.1,2595.7) && at(b,3497.3,3024.7) || at(a,3538.1,3011.7) && at(b,3994.2,2629.8)) {
    for (let i=0;i<=last;i++) {
      const [x,z]=P[i], l=(z-d.z1)*d.ux-(x-d.x1)*d.uz;
      const t=smooth((Math.abs(l)-34)/(l>0?112:(a[0]>3800?71:29)));
      Y[i]=20.1+(Y[i]-20.1)*t;
    }
    return true;
  }
  const far = at(b,4148.1,4003.9) && at(a,4044.6,3807.8) ? last :
    at(a,4167,3997.3) && at(b,4066.4,3795.5) ? 0 : -1;
  if (far>=0) {
    const y=Y[far], start=station(P[far]), end=station(P[last-far]);
    for (let i=0;i<=last;i++) Y[i]=d.yA+(y-d.yA)*smooth((end-station(P[i]))/(end-start));
    return true;
  }
  return false;
}
