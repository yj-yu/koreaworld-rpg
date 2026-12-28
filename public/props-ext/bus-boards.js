// 버스정류장 쉘터 글자: 지붕 앞 이름판과 BIS 화면, 승차면 표지 기둥과 쉘터 안 노선도에 정류장 이름과 번호, 노선 번호.
// 쉘터 셰이더가 그리던 가짜 글자 무늬는 scripts/patches/bus-shelter-real-text.mjs로 지웠다.
// 데이터: public/data/bus-boards.json (OSM via Overture, ODbL: name, ref, route_ref). 번들 밖 모듈, sign-extras.js createTowerNames가 불러온다.
// 쉘터 자리는 src/props/bus-stops.js의 InstancedMesh('bus-stops')에서 읽고, 30 m 안 가장 가까운 OSM 정류장 글자를 붙인다(서울 밖은 scene.userData.xs).
// 데이터에 노선이 없으면 이름,번호만 쓴다(도착 시각 등 실시간 정보는 그리지 않음).
// 글리프 메시 1개(정점 색으로 글자색), 배치 중심 220 m 안 쉘터만. 저사양은 140 m.
const DARK = [.09, .11, .15], WHITE = [.97, .97, .95], LED = [1, .72, .25];
// 노선 색(서울 버스 체계 근사, LED 톤): 광역 9xxx,M 빨강, 심야 N 하늘, 간선 3자리 파랑, 순환 2자리 노랑, 그 밖(지선,마을) 초록
const rc = r => /^(9\d{3}|M|P)/.test(r) ? [1, .3, .22] : /^N/.test(r) ? [.5, .8, 1] : /^\d{3}$/.test(r) ? [.35, .6, 1] : /^\d{2}$/.test(r) ? [1, .8, .2] : [.4, .95, .45];

// Both the instanced panel and the glyph vertex round to Float32. At
// Jeju's distance from the origin one step can be 31 mm. Include the
// shelter's extent when crossing a power of two on either world axis.
const step = x => 2 ** (8 - Math.clz32(Math.abs(x) + 8));

function poleBreak(name) {
  if (name.length < 9) return 0;
  const mid = name.length >> 1;
  // Prefer a word boundary near the centre. A stop separator can be
  // replaced by the line break, but never split a number like 4.5단지.
  let best = 0, cost = Infinity;
  for (let i = 1; i < name.length; i++) {
    if (/[\d.]/.test(name[i - 1]) && /[\d.]/.test(name[i])) continue;
    if (/[\uDC00-\uDFFF).,\u00B7]/.test(name[i]) || name[i - 1] === '(') continue;
    const score = Math.abs(mid - i) - (/[ .\u00B7,)]/.test(name[i - 1]) || name[i] === '(' ? 3 : 0);
    if (score < cost) { cost = score; best = i; }
  }
  return best;
}

export function createBusBoards({ atlas, line, legendMesh }, scene) {
  let J = null, asked = 0, T = {}, TT = new Map(), lp = null, api = null, mesh = null, key = '', host = null, t0 = 0;
  let pending = 0, disposed = false, lastX = Infinity, lastZ = Infinity;
  const uv = [0, 0, 0, 0];
  const clear = () => { mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh = null; };
  // Shelters slide up to 56 m along the road to find room, so the record of the stop can lie past 30 m: those stood without a name.
  // Then the name the shelter was placed for (xsS) finds its record within 80 m; without one the name alone goes up.
  // A record without routes borrows those of the same named stop within 120 m, mostly the one across the road (estimate).
  const near = (x, z) => {
    let best = null, bd = 900, twin = null, td = 120 ** 2;
    const own = (scene.userData.xsS || []).find(s => (s.x - x) ** 2 + (s.z - z) ** 2 < 1)?.name;
    const each = fn => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of T[(Math.floor(x / 1000) + i) + ',' + (Math.floor(z / 1000) + j)] || []) fn(s, (s[0] - x) ** 2 + (s[1] - z) ** 2); };
    each((s, d) => { if (d < bd) { bd = d; best = s; } });
    // 서울 밖: korea-stops.js가 넘긴 정류장 자리(scene.userData.xs), 마을 정류장(v, 유리 쉘터 없음)은 건너뜀
    for (const s of best ? [] : scene.userData.xs || []) { if (s.v) continue; const d = (s.x - x) ** 2 + (s.z - z) ** 2; if (d < bd) { bd = d; best = [s.x, s.z, s.name, s.ref, s.routes]; } }
    if (!best && own) {
      bd = 6400; each((s, d) => { if (s[2] === own && d < bd) { bd = d; best = s; } });
      best ||= [x, z, own, '', ''];
    }
    if (best && !best[4]) { each((s, d) => { if (s[2] === best[2] && s[4] && d < td) { td = d; twin = s; } }); if (twin) best = [best[0], best[1], best[2], best[3], twin[4]]; }
    return best;
  };
  // update는 소품을 다시 놓을 때만 불리므로 데이터가 오면 마지막 자리로 한 번 더 부른다
  const track = (response, apply) => {
    pending++;
    response.then(r => r.json()).then(data => {
      if (disposed) return;
      apply(data);
      key = null; t0 = -Infinity;
      if (lp) api.update(lp[0], lp[1]);
    }, () => {}).finally(() => pending--);
  };
  const refresh = (x, z) => {
    const view = scene.userData.busLabelView;
    if (view) { x = view.x; z = view.z; }
    if (!Number.isFinite(x) || !Number.isFinite(z)) return;
    t0 = -Infinity;
    api.update(x, z);
  };
  api = {
    get busy() { return pending > 0; },
    update(px, pz) {
      if (disposed) return;
      lp = [px, pz];
      host ||= scene.getObjectByName('bus-stops');
      if (!host?.count) { key = null; lastX = Infinity; clear(); return; }
      // A distant teleport replaces every shelter, even within the normal refresh interval.
      const now = performance.now();
      if (now - t0 < 700 && Math.hypot(px - lastX, pz - lastZ) < 220) return;
      t0 = now; lastX = px; lastZ = pz;
      // 두 번의 배치 사이에 최대 110 m(일반 옥상 갱신은 140 m)를 걷는다.
      // 정류장 30 m 안에서 표지 기둥까지 읽도록 그만큼 미리 준비한다.
      const low = !!scene.userData.busLabelView, radius = low ? 140 : 220;
      const e = host.instanceMatrix.array, ids = [], poles = [];
      for (let i = 0; i < host.count; i++) {
        const d = (e[i * 16 + 12] - px) ** 2 + (e[i * 16 + 14] - pz) ** 2;
        if (d < radius * radius) ids.push(i);
        if (d < (low ? 140 ** 2 : 170 ** 2)) poles.push(i);
      }
      if (!ids.length) { key = null; clear(); return; }
      // A fitted regional shelter already knows its own name and routes.
      // The Seoul board index can arrive late, fail, or cover a nearby
      // but unrelated stop. Only unmatched instances need that lookup.
      const labels = host.userData?.busLabels;
      const regional = labels && ids.some(i => labels[i]?.regionalStop);
      const lookup = !regional || ids.some(i => !labels[i]?.regionalStop);
      if (lookup && !asked) {
        asked = 1;
        track(fetch(new URL('data/bus-boards.json', document.baseURI)), j => { J = j; });
      }
      if (!J && !regional) { key = null; clear(); return; }
      // 4 km 타일 중 글자 반경과 OSM 매칭 거리(30 m)가 닿는 것만 받는다.
      const r = radius + 30, want = new Set();
      for (let i = 0; lookup && J && i < (J.s || []).length; i += 2) {
        const x = J.s[i] * 4000, z = J.s[i + 1] * 4000;
        if (x <= px + r && x + 4000 >= px - r && z <= pz + r && z + 4000 >= pz - r) want.add(J.s[i] + '_' + J.s[i + 1]);
      }
      for (const k of want) if (!TT.has(k)) {
        TT.set(k, null);
        track(fetch(new URL(`busb/b_${k}.json`, document.baseURI)), o => { TT.set(k, o); Object.assign(T, o); });
      }
      for (const [k, o] of TT) if (!want.has(k) && o) { TT.delete(k); for (const c in o) delete T[c]; }
      // A stop name sits millimetres from the fascia. Include the exact
      // translation and yaw used by W and N, even within a single metre.
      const k = ids.map(i => {
        const j = i * 16;
        const f = labels?.[i]?.regionalStop;
        const pose = [e[j + 12], e[j + 13], e[j + 14], e[j], e[j + 2]].join(':');
        return f ? pose + '/' + f.name + '/' + f.ref + '/' + f.routes : pose;
      }).join(',') + '/' + poles.join(',');
      if (k == key) return;
      key = k; clear();
      const P = [], U = [], I = [], C = [];
      // Keep runs until legendMesh allocates the final color buffer.
      const mark = col => C.push(P.length, col);
      for (const i of ids) {
        const o = i * 16, c = e[o], s = -e[o + 2], x0 = e[o + 12], y0 = e[o + 13], z0 = e[o + 14];
        const f = labels?.[i]?.regionalStop;
        const st = !f && J && near(x0, z0);
        if (!f && !st) continue;
        const name = f ? f.name : st[2], ref = f ? f.ref : st[3], rs = f ? f.routes : st[4];
        const gap = f ? Math.abs(s) * step(x0) + Math.abs(c) * step(z0) + .001 : 0;
        // 로컬 → 월드 (makeRotationY: 로컬 X = (c, -s), 로컬 Z = (s, c))
        const W = (lx, lz) => [x0 + lx * c + lz * s, z0 - lx * s + lz * c], N = (lx, lz) => [lx * c + lz * s, -lx * s + lz * c];
        // 지붕 앞 이름판(kind 4, 로컬 z -1.14, 3.2 x 0.175 m, 앞면 -z): 버스 아이콘 오른쪽 칸에 이름, 맨 오른쪽 칸에 정류장 번호
        { const front = -1.149 - Math.max(gap, .003);
          const [nx, nz] = N(0, -1), [x, z] = W(.08, front); line(atlas, uv, P, U, I, name, x, z, nx, nz, .95, y0 + 2.595, .09); mark(WHITE);
          if (ref) { const [x2, z2] = W(-1.264, front); line(atlas, uv, P, U, I, ref, x2, z2, nx, nz, .21, y0 + 2.605, .07); mark(WHITE); } }
        const routes = rs ? rs.split(';').slice(0, 15) : [];
        // 표지 기둥 승차면(폭 .543 m, y 1.458~2.522, z -.512). 가까울 때만 기존 글리프 메시로 그린다.
        if (poles.includes(i)) {
          const [nx, nz] = N(0, -1), [x, z] = W(4.65, -.512 - Math.max(gap, .003));
          const cut = f ? poleBreak(name) : name.length > 11 ? name.indexOf('.') : -1;
          if (cut > 0 && cut < name.length - 1) {
            const end = f && cut > 1 && name[cut - 1] === '.' && !/\d/.test(name[cut - 2]) ? cut - 1 : cut;
            line(atlas, uv, P, U, I, name.slice(0, end), x, z, nx, nz, .243, y0 + 2.435, .062);
            line(atlas, uv, P, U, I, name.slice(f ? cut : cut + 1), x, z, nx, nz, .243, y0 + 2.346, .062);
          } else line(atlas, uv, P, U, I, name, x, z, nx, nz, .243, y0 + (ref ? 2.395 : 2.33), .075);
          if (ref) line(atlas, uv, P, U, I, ref, x, z, nx, nz, .229, y0 + 2.25, .069);
          if (!routes.length) { line(atlas, uv, P, U, I, '버스 정류소', x, z, nx, nz, .22, y0 + 1.86, .078); line(atlas, uv, P, U, I, 'BUS STOP', x, z, nx, nz, .2, y0 + 1.74, .055); }
          mark(WHITE);
          const row = .66 / Math.max(3, Math.ceil(routes.length / 3));
          routes.forEach((r, j) => {
            const off = (j % 3 - 1) * .174;
            line(atlas, uv, P, U, I, r, x + nz * off, z - nx * off, nx, nz, .071, y0 + 2.15 - ((j / 3 | 0) + .5) * row, .075); mark(rc(r));
          });
          // 쉘터 안 노선도(kind 9, 로컬 x -2.375, y 1.5, 앞면 z .595, 1.5 x .95 m): 머리줄에 이름, 줄 여덟 칸 왼쪽에 노선 번호(흰 바탕이라 짙은 색)
          const at = (off, dy, t, hw, h) => { const [mx, mz] = W(-2.375, .595 - Math.max(gap, .005)); line(atlas, uv, P, U, I, t, mx + nz * off, mz - nx * off, nx, nz, hw, y0 + dy, h); };
          at(0, 1.879, name, .7, .066); mark(WHITE);
          routes.slice(0, 8).forEach((r, j) => { at(-.074, 1.758 - j * .095, r, .095, .05); mark(rc(r).map(v => v * v * .5)); });
        }
        // 지붕 밑 BIS 화면(kind 3, 로컬 x .6, y 2.15, z -.42, 1.72 x .42 m, 앞뒤 면): 머리줄에 이름, 세 줄 x 세 칸에 노선 번호(노선 종류 색)
        routes.length = Math.min(9, routes.length);
        for (const sd of [-1, 1]) {
          const [cx, cz] = W(.6, -.42 + sd * (.08 + Math.max(gap, .006))), [nx, nz] = N(0, sd), tx = nz, tz = -nx;
          line(atlas, uv, P, U, I, name, cx, cz, nx, nz, .77, y0 + 2.276, .07); mark(WHITE);
          // No routes in the data: the notice such displays run between arrivals, not a made up bus (wording estimated).
          if (!routes.length) { line(atlas, uv, P, U, I, '버스가 완전히 멈춘 뒤', cx, cz, nx, nz, .8, y0 + 2.12, .085); line(atlas, uv, P, U, I, '타고 내려 주세요', cx, cz, nx, nz, .8, y0 + 2, .085); mark(LED); }
          routes.forEach((r, j) => {
            const off = ((j % 3) - 1) * .568, uy = .75 - ((j / 3 | 0) + .45) * .24;
            line(atlas, uv, P, U, I, r, cx + tx * off, cz + tz * off, nx, nz, .25, y0 + 2.15 + (uy - .5) * .42 - .035, .07); mark(rc(r));
          });
        }
      }
      if (!P.length) return;
      mesh = legendMesh(atlas, P, U, I, 'bus-boards', DARK, .82);
      const colors = mesh.geometry.attributes.color.array;
      for (let i = 0, j = 0; i < C.length; i += 2) {
        const end = C[i], col = C[i + 1];
        while (j < end) {
          colors[j++] = col[0];
          colors[j++] = col[1];
          colors[j++] = col[2];
        }
      }
      scene.add(mesh);
    },
    dispose() {
      disposed = true; clear(); J = null;
      if (scene.userData.refreshBusLabels === refresh) delete scene.userData.refreshBusLabels;
    },
  };
  scene.userData.refreshBusLabels = refresh;
  refresh();
  return api;
}
