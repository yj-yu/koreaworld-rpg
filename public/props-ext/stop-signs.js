// 정지, 양보 표지 (public/data/stop-signs.json, scripts/fetch-overture-stop-signs.py): OSM highway=stop, give_way 자리.
// 번들 밖 모듈, sign-extras.js createTowerNames가 불러온다. OSM 점은 교차로 앞 그 길 위에 있으므로, 실행 중 가장 가까운 청크 도로를 찾고
// 그 길을 따라 35 m 안에서 다른 길이 비스듬히 만나는 가장 가까운 곳(교차로)을 찾아, 그쪽으로 가는 차의 오른쪽 길가에 세운다(방향은 추정).
// 정지: 흰 테두리 빨간 팔각형 "정지" "STOP", 양보: 빨간 테두리 흰 역삼각형에 검은 "양보" "YIELD"(도로교통법 시행규칙 별표 6: 규제표지의 문자는 흑색, 정지는 적색 바탕에 백색). 모양과 크기는 한국 규제표지를 본뜬 추정. 메시 1개, 플레이어 700 m 안.
// 양보 표지의 영문 병기: en.wikipedia.org/wiki/Yield_sign(한국은 한글과 영문). 판과 글자는 반사지(sign-plates.js). 바닥은 기둥이 선 자리의 높이.
import { signPlates, polygon, kerbFoot, WHITE, RED, BLACK, BACK } from './sign-plates.js';
const R2 = 4.9e5, Y = 2.15;
// 윤곽: 정지 팔각형(흰 테두리, 붉은 바탕), 양보 역삼각형(붉은 테두리, 흰 바탕. 모서리는 둥글다, 깎는 길이는 추정)
const OCT = [.46, .41].map(r => polygon(8, r, Math.PI / 8)), TRI = [polygon(3, .55, -Math.PI / 2, .07), polygon(3, .42, -Math.PI / 2, .035)];

// 표지가 볼 교차로 쪽: 길 위의 점, 교차로를 향한 단위 벡터, 반폭. 가까운 길이나 교차로가 없으면 null
export function facing(ways, x, z) {
  let me = null, bd = 9;
  for (const s of ways) for (let i = 0; i + 1 < s.pts.length; i++) {
    const [ax, az] = s.pts[i], [bx, bz] = s.pts[i + 1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(px - x, pz - z);
    if (d < bd) { const l = Math.sqrt(l2); bd = d; me = { s, px, pz, ux: dx / l, uz: dz / l }; }
  }
  if (!me) return null;
  const { px, pz, ux, uz } = me, hw = Math.min(8, (me.s.w || 6) / 2);
  // 다른 길의 꼭짓점이 이 길 선 가까이(폭/2 + 3 m) 있고 그 자리 방향이 이 길과 비스듬하면(|cos| < 0.8) 교차로
  let best = null;
  for (const s of ways) {
    if (s === me.s) continue;
    for (let i = 0; i < s.pts.length; i++) {
      const [vx, vz] = s.pts[i], a = (vx - px) * ux + (vz - pz) * uz, lat = Math.abs((vx - px) * uz - (vz - pz) * ux);
      if (Math.abs(a) > 35 || Math.abs(a) < 1 || lat > hw + 3) continue;
      const q = s.pts[i + 1] || s.pts[i - 1], ex = q[0] - vx, ez = q[1] - vz, el = Math.hypot(ex, ez) || 1;
      if (Math.abs((ex * ux + ez * uz) / el) > 0.8) continue;
      if (!best || Math.abs(a) < Math.abs(best)) best = a;
    }
  }
  if (best === null) return null;
  const sg = Math.sign(best);
  return { px, pz, dx: ux * sg, dz: uz * sg, hw };
}
// 표지 자리: [cx, cz, 법선 nx, nz, 바닥 y] 또는 null
function place(G, heightAt, x, z) {
  const f = facing([...G.streamer.roadWaysAround(x, z, 45)], x, z);
  if (!f) return null;
  const { px, pz, dx, dz, hw } = f;
  const [cx, cz, gy] = kerbFoot(G, heightAt, px, pz, -dz, dx, Math.max(1.5, hw * .5), hw + 4, hw + .7);
  return [cx, cz, -dx, -dz, gy];
}
// 플레이어 가까이의 표지 D = [[x, z, 0 정지 | 1 양보], ...]를 B(sign-plates.js)에 담는다. 서울 밖 자리는 road-furniture.js가 같은 모양으로 부른다
export function stopShapes(B, G, heightAt, D, px, pz) {
  for (const [x, z, kind] of D) {
    if ((x - px) ** 2 + (z - pz) ** 2 > R2) continue;
    const p = place(G, heightAt, x, z);
    if (!p) continue;
    const [cx, cz, nx, nz, gy] = p, at = { x: cx, z: cz, nx, nz }, y = gy + Y, stop = kind === 0, [rim, face] = stop ? OCT : TRI;
    // 기둥(지름 7.6 cm, 추정)은 판 위로 솟지 않는다. 뒷면은 칠하지 않은 알루미늄판에 보강 채널과 기둥을 감싸는 밴드
    B.post(cx - nx * .066, cz - nz * .066, gy, y + (stop ? .4 : .24), .038, true);
    B.plate(at, y, -.004, rim, BACK, true);
    for (const [dy, w] of stop ? [[-.22, .3], [.18, .3]] : [[-.12, .15], [.14, .3]]) { B.rail(at, y + dy, w, -.004, -.03); B.rail(at, y + dy, .046, -.03, -.11); }
    B.plate(at, y, 0, rim, stop ? WHITE : RED);
    B.plate(at, y, .012, face, stop ? RED : WHITE);
    if (stop) { B.text(at, y - .06, .022, '정지', .3, .22, WHITE); B.text(at, y - .22, .022, 'STOP', .2, .1, WHITE); }
    else { B.text(at, y + .025, .022, '양보', .19, .15, BLACK); B.text(at, y - .095, .022, 'YIELD', .13, .08, BLACK); }
  }
}

export function createStopSigns(deps, scene, heightAt) {
  let D = null, key = '', mesh = null, dead = 0, lp = null;
  fetch(new URL('data/stop-signs.json', document.baseURI)).then(r => r.json()).then(j => { D = j.s; key = ''; if (lp) api.update(lp[0], lp[1]); }, () => {});
  const tick = setInterval(() => { const P = globalThis.__game?.st?.pos; if (P) api.update(P.x, P.z); }, 1000);
  const clear = () => { mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh = null; };
  const api = {
    update(px, pz) {
      lp = [px, pz];
      const G = globalThis.__game, st = G?.streamer;
      if (!D || dead || !st?.roadWaysAround) return;
      const k = Math.round(px / 150) + ',' + Math.round(pz / 150) + ',' + Math.round((st.committedCount || 0) / 4);
      if (k === key) return;
      key = k;
      const B = signPlates(deps);
      stopShapes(B, G, heightAt, D, px, pz);
      clear();
      if (mesh = B.mesh('stop-signs')) scene.add(mesh);
    },
    dispose() { dead = 1; clearInterval(tick); clear(); D = null; },
  };
  return api;
}
