// 서울 밖 전국 버스정류장 자리 (public/data/korea-bus-stops.json 목록, public/korea/bs_*.json 16 km 타일, scripts/build-korea-bus-stops.mjs, OSM via Overture, ODbL).
// 번들 밖 모듈, sign-extras.js createTowerNames가 불러온다. 플레이어 1.5 km 안 정류장을 scene.userData.xs(쉘터 자리 {name, x, z, tx, tz})로 넘기고
// xsV를 올리면 src/props/bus-stops.js가 서울 정류장과 같은 쉘터,BIS를 빌드 때 정한 자리(차도 밖, 정류장 쪽)에 세운다. 600 m 움직일 때마다 다시 고른다.
const R = 1500;
export function createKoreaStops(scene) {
  let K = null, key = '', lp = null, api = null;
  // update는 소품을 다시 놓을 때만 불리므로 데이터가 오면 마지막 자리로 한 번 더 부른다
  const again = () => { key = ''; if (lp) api.update(lp[0], lp[1]); };
  const T = new Map();
  fetch(new URL('data/korea-bus-stops.json', document.baseURI)).then(r => r.json()).then(j => { K = j.k; again(); }, () => {});
  const near = (px, pz, r = R) => {
    const o = [];
    for (let i = 0; i < K.length; i += 2) { const gx = K[i], gz = K[i + 1], cx = Math.max(gx * 16000, Math.min(px, gx * 16000 + 16000)), cz = Math.max(gz * 16000, Math.min(pz, gz * 16000 + 16000)); if ((cx - px) ** 2 + (cz - pz) ** 2 < r * r) o.push(gx + '_' + gz); }
    return o;
  };
  return api = {
    update(px, pz) {
      lp = [px, pz];
      if (!K) return;
      // 400 m 이웃 수를 세려고 R + 400 m 안 타일까지 받음
      const tiles = near(px, pz, R + 400);
      for (const t of tiles) if (!T.has(t)) { T.set(t, null); fetch(new URL(`korea/bs_${t}.json`, document.baseURI)).then(r => r.ok ? r.json() : null).then(j => { if (j && T.has(t)) { T.set(t, j); again(); } }, () => {}); }
      // 멀어진 타일은 버린다(메모리)
      for (const t of T.keys()) if (!tiles.includes(t)) T.delete(t);
      const k = Math.round(px / 600) + ',' + Math.round(pz / 600);
      if (k == key) return;
      key = k;
      const xs = [];
      for (const t of tiles) for (const s of T.get(t) || []) { const x = s[0] / 10, z = s[1] / 10; if ((x - px) ** 2 + (z - pz) ** 2 < R * R) xs.push({ name: s[4], x, z, tx: s[2] / 1000, tz: s[3] / 1000, ref: s[5], routes: s[6] }); }
      // 마을 정류장 v = 1: 받은 타일 정류장 가운데 400 m 안이 자기 포함 2곳 이하(맞은편 짝뿐인 외딴 정류장). 서울식 유리 쉘터,BIS(src/props/bus-stops.js),
      //   쉘터 글자(bus-boards.js)는 건너뛰고 public/props/rural-stops.js가 작은 마을 쉘터,표지 기둥을 세움. 버스 노선,정차(traffic-ext/regional.js)는 그대로 모든 정류장
      const G = new Map(), gk = (x, z) => Math.floor(x / 400) + ',' + Math.floor(z / 400);
      for (const t of tiles) for (const s of T.get(t) || []) { const x = s[0] / 10, z = s[1] / 10, k = gk(x, z); (G.get(k) || G.set(k, []).get(k)).push(x, z); }
      for (const s of xs) {
        let n = 0;
        const i0 = Math.floor(s.x / 400), j0 = Math.floor(s.z / 400);
        for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) { const a = G.get(i + ',' + j) || []; for (let q = 0; q < a.length; q += 2) if ((a[q] - s.x) ** 2 + (a[q + 1] - s.z) ** 2 < 160000) n++; }
        if (n <= 2) s.v = 1;
      }
      const ud = scene.userData;
      if (xs.length || ud.xs?.length) { ud.xs = xs; ud.xsV = (ud.xsV | 0) + 1; }
    },
    dispose() { const ud = scene.userData; if (ud.xs?.length) { ud.xs = []; ud.xsV = (ud.xsV | 0) + 1; } K = null; },
  };
}
