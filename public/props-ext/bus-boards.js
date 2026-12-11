// 버스정류장 쉘터 글자: 지붕 앞 이름판에 정류장 이름과 번호, 지붕 밑 BIS 화면 앞뒤에 이름과 노선 번호.
// 쉘터 셰이더가 그리던 가짜 글자 무늬는 scripts/patches/bus-shelter-real-text.mjs로 지웠다.
// 데이터: public/data/bus-boards.json (OSM via Overture, ODbL: name, ref, route_ref). 번들 밖 모듈, sign-extras.js createTowerNames가 불러온다.
// 쉘터 자리는 src/props/bus-stops.js의 InstancedMesh('bus-stops')에서 읽고, 30 m 안 가장 가까운 OSM 정류장 글자를 붙인다(서울 밖은 scene.userData.xs).
// 데이터에 노선이 없으면 이름,번호만 쓴다(도착 시각 등 실시간 정보는 그리지 않음).
// 글리프 메시 1개(정점 색으로 글자색), 플레이어 220 m 안 쉘터만.
const DARK = [.09, .11, .15], WHITE = [.97, .97, .95];
// 노선 색(서울 버스 체계 근사, LED 톤): 광역 9xxx,M 빨강, 심야 N 하늘, 간선 3자리 파랑, 순환 2자리 노랑, 그 밖(지선,마을) 초록
const rc = r => /^(9\d{3}|M|P)/.test(r) ? [1, .3, .22] : /^N/.test(r) ? [.5, .8, 1] : /^\d{3}$/.test(r) ? [.35, .6, 1] : /^\d{2}$/.test(r) ? [1, .8, .2] : [.4, .95, .45];

export function createBusBoards({ atlas, line, legendMesh }, scene) {
  let J = null, asked = 0, T = {}, TT = new Map(), lp = null, api = null, mesh = null, key = '', host = null, t0 = 0;
  const uv = [0, 0, 0, 0];
  const clear = () => { mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh = null; };
  const near = (x, z) => {
    let best = null, bd = 900;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of T[(Math.floor(x / 1000) + i) + ',' + (Math.floor(z / 1000) + j)] || []) {
      const d = (s[0] - x) ** 2 + (s[1] - z) ** 2; if (d < bd) { bd = d; best = s; }
    }
    // 서울 밖: korea-stops.js가 넘긴 정류장 자리(scene.userData.xs), 마을 정류장(v, 유리 쉘터 없음)은 건너뜀
    for (const s of best ? [] : scene.userData.xs || []) { if (s.v) continue; const d = (s.x - x) ** 2 + (s.z - z) ** 2; if (d < bd) { bd = d; best = [s.x, s.z, s.name, s.ref, s.routes]; } }
    return best;
  };
  // update는 소품을 다시 놓을 때만 불리므로 데이터가 오면 마지막 자리로 한 번 더 부른다
  const again = () => { key = ''; t0 = 0; if (lp) api.update(lp[0], lp[1]); };
  return api = {
    update(px, pz) {
      lp = [px, pz];
      const now = performance.now(); if (now - t0 < 700) return; t0 = now;
      host ||= scene.getObjectByName('bus-stops');
      if (!host?.count) return;
      if (!asked) { asked = 1; fetch(new URL('data/bus-boards.json', document.baseURI)).then(r => r.json()).then(j => { J = j; again(); }, () => {}); }
      if (!J) return;
      // 4 km 타일 중 근처(3x3)만 받고, 멀어진 타일은 버린다
      const gx = Math.floor(px / 4000), gz = Math.floor(pz / 4000), want = new Set();
      for (let i = 0; i < (J.s || []).length; i += 2) if (Math.abs(J.s[i] - gx) <= 1 && Math.abs(J.s[i + 1] - gz) <= 1) want.add(J.s[i] + '_' + J.s[i + 1]);
      for (const k of want) if (!TT.has(k)) { TT.set(k, null); fetch(new URL(`busb/b_${k}.json`, document.baseURI)).then(r => r.json()).then(o => { TT.set(k, o); Object.assign(T, o); again(); }, () => {}); }
      for (const [k, o] of TT) if (!want.has(k) && o) { TT.delete(k); for (const c in o) delete T[c]; }
      const e = host.instanceMatrix.array, ids = [];
      for (let i = 0; i < host.count; i++) if ((e[i * 16 + 12] - px) ** 2 + (e[i * 16 + 14] - pz) ** 2 < 48400) ids.push(i);
      const k = ids.map(i => Math.round(e[i * 16 + 12]) + ':' + Math.round(e[i * 16 + 14])).join(',');
      if (k == key) return;
      key = k; clear();
      const P = [], U = [], I = [], C = [];
      const mark = col => { while (C.length < P.length) C.push(...col); };
      for (const i of ids) {
        const o = i * 16, c = e[o], s = -e[o + 2], x0 = e[o + 12], y0 = e[o + 13], z0 = e[o + 14];
        const st = near(x0, z0); if (!st) continue;
        const [, , name, ref, rs] = st;
        // 로컬 → 월드 (makeRotationY: 로컬 X = (c, -s), 로컬 Z = (s, c))
        const W = (lx, lz) => [x0 + lx * c + lz * s, z0 - lx * s + lz * c], N = (lx, lz) => [lx * c + lz * s, -lx * s + lz * c];
        // 지붕 앞 이름판(kind 4, 로컬 z -1.14, 3.2 x 0.175 m, 앞면 -z): 버스 아이콘 오른쪽 칸에 이름, 맨 오른쪽 칸에 정류장 번호
        { const [nx, nz] = N(0, -1), [x, z] = W(.08, -1.152); line(atlas, uv, P, U, I, name, x, z, nx, nz, .95, y0 + 2.595, .09); mark(WHITE);
          if (ref) { const [x2, z2] = W(-1.264, -1.152); line(atlas, uv, P, U, I, ref, x2, z2, nx, nz, .21, y0 + 2.605, .07); mark(WHITE); } }
        // 지붕 밑 BIS 화면(kind 3, 로컬 x .6, y 2.15, z -.42, 1.72 x .42 m, 앞뒤 면): 머리줄에 이름, 세 줄 x 세 칸에 노선 번호(노선 종류 색)
        const routes = rs ? rs.split(';').slice(0, 9) : [];
        for (const sd of [-1, 1]) {
          const [cx, cz] = W(.6, -.42 + sd * .086), [nx, nz] = N(0, sd), tx = nz, tz = -nx;
          line(atlas, uv, P, U, I, name, cx - tx * .344, cz - tz * .344, nx, nz, .3, y0 + 2.276, .07); mark(WHITE);
          routes.forEach((r, j) => {
            const off = ((j % 3) - 1) * .568, uy = .75 - ((j / 3 | 0) + .45) * .24;
            line(atlas, uv, P, U, I, r, cx + tx * off, cz + tz * off, nx, nz, .25, y0 + 2.15 + (uy - .5) * .42 - .035, .07); mark(rc(r));
          });
        }
      }
      if (!P.length) return;
      mesh = legendMesh(atlas, P, U, I, 'bus-boards', DARK, .04);
      { const em = mesh.geometry.attributes.aSgEm.array; for (let v = 0; v < em.length; v++) em[v] = .45; }
      mesh.geometry.attributes.color.array.set(C.slice(0, P.length));
      scene.add(mesh);
    },
    dispose() { clear(); J = null; },
  };
}
