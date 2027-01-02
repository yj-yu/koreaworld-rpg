// 국도, 고속국도 노선 번호 방패 표지 (public/data/route-shields.json, scripts/build-route-shields.mjs). 번들 밖 모듈, sign-extras.js createTowerNames가 불러온다.
// 노선 번호는 OSM 도로 노선 자료, 표지 간격(같은 노선 1 km), 자리, 방패 모양과 색은 한국 노선 표지를 본뜬 추정이다.
// 모양과 색(도로표지규칙 별표 4, vegannews.co.kr/news/article.html?no=393067): 일반국도 = 청색 타원에 흰 글자, 고속국도 = 위쪽이 붉은 청색 방패에 흰 글자.
//   국도도 방패로 그리던 것을 2026-12-23에 타원으로 고쳤다. 타원의 가로세로 비율(4:3), 테두리 폭, 기둥 굵기(지름 9 cm)는 추정.
// 판과 숫자는 반사지, 뒷면은 칠하지 않은 알루미늄판, 기둥은 둥근 강관(sign-plates.js). 바닥은 기둥이 선 보도면. 메시 1개, 플레이어 1 km 안.
import { signPlates, kerbFoot, WHITE, RED, BLUE, BACK } from './sign-plates.js';
const R2 = 1e6, SC = .95, Y0 = 1.9;
// 윤곽(가로, 세로 m, 가운데 0). 고속국도 방패
const OUT = [[-.45, .5], [.45, .5], [.45, -.08], [.4, -.26], [.28, -.4], [0, -.5], [-.28, -.4], [-.4, -.26], [-.45, -.08]];
// 방패의 붉은 위 띠
const BAND = [[-.45, .5], [.45, .5], [.45, .24], [-.45, .24]];
// 일반국도 타원(가로 .92, 세로 .69): 멀리서도 각지지 않게 28각
const OVAL = Array.from({ length: 28 }, (_, i) => { const a = Math.PI / 2 - i / 28 * Math.PI * 2; return [Math.cos(a) * .46, Math.sin(a) * .345]; });
const grown = (out, k) => out.map(([a, b]) => [a * k * SC, b * k * SC]);
// 지방도 사각형(가로 .9, 세로 .64, 황색 바탕에 청색 숫자). 서울 밖 자료(road-signs/)에만 있다. 비율과 색은 추정
const BOX = [[-.45, .32], [.45, .32], [.45, -.32], [-.45, -.32]], YELLOW = [.85, .62, .03];
const SHAPE = { e: [grown(OUT, 1.08), grown(OUT, 1)], n: [grown(OVAL, 1.08), grown(OVAL, 1)], p: [grown(BOX, 1.08), grown(BOX, 1)] }, TOP = BAND.map(([a, b]) => [a * SC, (b - .37) * SC]);
export const shapeOf = id => SHAPE[id[0]] || SHAPE.n;
// 표지 하나: 길 선 위 (x, z), 진행 방향 (dx, dz), 길 반폭 hw, 노선 id
export function shield(B, G, heightAt, [x, z, dx, dz, hw, id]) {
  const [cx, cz, gy] = kerbFoot(G, heightAt, x, z, -dz, dx, Math.max(2, hw * .3), Math.min(18, hw + 5), Math.min(14, hw) + 1.3);
  const at = { x: cx, z: cz, nx: -dx, nz: -dz }, ex = id[0] === 'e', pv = id[0] === 'p', [rim, face] = shapeOf(id), y = gy + Y0 + SC / 2;
  B.post(cx + dx * .06, cz + dz * .06, gy, y + SC * (ex ? .4 : .28), .045);
  B.plate(at, y, -.004, rim, BACK, true);
  B.plate(at, y, 0, rim, pv ? BLUE : WHITE);
  B.plate(at, y, .012, face, pv ? YELLOW : BLUE);
  if (ex) B.plate({ ...at }, y + .37 * SC, .02, TOP, RED);
  B.text(at, y - SC * .21, .03, id.slice(1), SC * (ex ? .36 : .33), SC * .42, pv ? BLUE : WHITE);
}
// 서울 지도 밖에 처음 섰을 때만 전국 표지 모듈을 받는다(road-signs/index.js, 16 km 타일). 같은 메시에 함께 담는다.
const outside = (G, x, z) => !!G?.manifest?.chunks && !G.manifest.chunks[Math.floor(x / 500) + ',' + Math.floor(z / 500)];

export function createRouteShields(deps, scene, heightAt) {
  let D = null, key = '', mesh = null, dead = 0, lp = null, reg = null;
  fetch(new URL('data/route-shields.json', document.baseURI)).then(r => r.json()).then(j => { D = j.s; key = ''; if (lp) api.update(lp[0], lp[1]); }, () => {});
  const tick = setInterval(() => { const P = globalThis.__game?.st?.pos; if (P) api.update(P.x, P.z); }, 1000);
  const clear = () => { mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh = null; };
  const api = {
    update(px, pz) {
      lp = [px, pz];
      if (!D || dead) return;
      const G = globalThis.__game;
      if (!reg && outside(G, px, pz)) { reg = {}; import('./road-signs/index.js').then(m => { if (dead) return; reg = m.createRegionalSigns(); key = ''; }, () => { reg = null; }); }
      const k = Math.round(px / 200) + ',' + Math.round(pz / 200) + ',' + Math.round((G?.streamer?.committedCount || 0) / 8) + ',' + (reg?.version ?? '');
      if (k === key) return;
      key = k;
      const B = signPlates(deps);
      for (const row of D) if ((row[0] - px) ** 2 + (row[1] - pz) ** 2 <= R2) shield(B, G, heightAt, row);
      // 서울 지도 안으로 돌아와 가까운 전국 표지가 없으면 타일을 놓는다
      if (reg?.fill && !reg.fill(B, G, heightAt, px, pz, shield, deps.mastSign) && !outside(G, px, pz)) { reg.dispose(); reg = null; }
      clear();
      if (mesh = B.mesh('route-shields')) scene.add(mesh);
    },
    dispose() { dead = 1; clearInterval(tick); clear(); D = null; reg?.dispose?.(); },
  };
  return api;
}
