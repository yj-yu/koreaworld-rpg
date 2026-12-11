// 국도, 고속국도 노선 번호 방패 표지 (public/data/route-shields.json, scripts/build-route-shields.mjs). 번들 밖 모듈, sign-extras.js createTowerNames가 불러온다.
// 노선 번호는 OSM 도로 노선 자료, 표지 간격(같은 노선 1 km), 자리, 방패 모양과 색은 한국 노선 표지를 본뜬 추정이다.
// 국도: 파란 방패 흰 테두리 흰 숫자, 고속국도: 위쪽 빨간 띠가 있는 파란 방패. 판,기둥 메시 1개 + 글자 메시 1개, 플레이어 1 km 안.
const R2 = 1e6, SC = .95, Y0 = 1.9;
// 방패 윤곽(가로 x, 세로 y, 0..1)
const OUT = [[-.45, 1], [.45, 1], [.45, .42], [.4, .24], [.28, .1], [0, 0], [-.28, .1], [-.4, .24], [-.45, .42]];

export function createRouteShields({ atlas, line, legendMesh, THREE }, scene, heightAt) {
  let D = null, key = '', meshes = [], dead = 0, lp = null;
  const uv = [0, 0, 0, 0];
  fetch(new URL('data/route-shields.json', document.baseURI)).then(r => r.json()).then(j => { D = j.s; key = ''; if (lp) api.update(lp[0], lp[1]); }, () => {});
  const tick = setInterval(() => { const P = globalThis.__game?.st?.pos; if (P) api.update(P.x, P.z); }, 1000);
  const clear = () => { for (const m of meshes) { m.removeFromParent(); m.geometry.dispose(); } meshes = []; };
  const api = {
    update(px, pz) {
      lp = [px, pz];
      if (!D || dead) return;
      const G = globalThis.__game, k = Math.round(px / 200) + ',' + Math.round(pz / 200) + ',' + Math.round((G?.streamer?.committedCount || 0) / 8);
      if (k === key) return;
      key = k;
      const SP = [], SC3 = [], SI = [], P = [], U = [], I = [];
      const WHITE = [.94, .95, .95], BLUE = [.03, .2, .55], RED = [.78, .08, .06], GREY = [.55, .56, .57];
      // 방패 한 장: 중심 (cx, cz), 가로 (rx, rz), 앞쪽 법선 (nx, nz)으로 f만큼 앞, 크기 s, 아래 y0. top: 위쪽 띠 비율과 색
      const shield = (cx, cz, rx, rz, nx, nz, f, s, y0, col, top, tcol) => {
        const o = SP.length / 3, c = [0, .5];
        const put = (x, y, cl) => { SP.push(cx + rx * x * s + nx * f, y0 + y * s, cz + rz * x * s + nz * f); SC3.push(...cl); };
        put(c[0], c[1], col);
        for (const [x, y] of OUT) put(x, y, col);
        for (let i = 0; i < OUT.length; i++) SI.push(o, o + 1 + i, o + 1 + (i + 1) % OUT.length);
        if (top) { // 띠 경계가 깔끔하게 보이도록 위 띠를 따로 한 장
          const q = SP.length / 3, b = 1 - top;
          for (const [x, y] of [[-.45, b], [.45, b], [.45, 1], [-.45, 1]]) put(x, y, tcol);
          for (let i = 0; i < 4; i++) { // 미세하게 앞으로(겹친 면 깜빡임 방지)
            SP[(q + i) * 3] += nx * .003; SP[(q + i) * 3 + 2] += nz * .003; }
          SI.push(q, q + 1, q + 2, q, q + 2, q + 3);
        }
      };
      const post = (cx, cz, y0, h) => {
        const o = SP.length / 3, r = .05;
        for (const y of [y0, y0 + h]) for (const [a, b] of [[-r, -r], [r, -r], [r, r], [-r, r]]) { SP.push(cx + a, y, cz + b); SC3.push(...GREY); }
        for (let q = 0; q < 4; q++) { const a = o + q, b = o + (q + 1) % 4; SI.push(a, b, b + 4, a, b + 4, a + 4); }
      };
      for (const [x, z, dx, dz, hw, id] of D) {
        if ((x - px) ** 2 + (z - pz) ** 2 > R2) continue;
        // 지도 폭은 등급 기본값이라 실제 차도보다 넓을 때가 많다: 중심선에서 바깥으로 0.5 m씩 가며 처음 만나는 보도 안 0.8 m에 세운다
        const rx = -dz, rz = dx, nx = -dx, nz = -dz, cl = G?.streamer?.collider;
        let off = Math.min(14, hw) + 1.3;
        if (cl?.sidewalkAt) for (let o = Math.max(2, hw * .3); o < Math.min(18, hw + 5); o += .5) if (cl.sidewalkAt(x + rx * o, z + rz * o) > -1e8) { off = o + .8; break; }
        const cx = x + rx * off, cz = z + rz * off;
        const gy = G?.surfaceAt?.(x, z) ?? heightAt(x, z), ex = id[0] === 'e', num = id.slice(1);
        post(cx - nx * .06, cz - nz * .06, gy - .3, Y0 + SC * .9 + .3);
        shield(cx, cz, rx, rz, nx, nz, 0, SC * 1.1, gy + Y0 - SC * .05, WHITE, 0);
        shield(cx, cz, rx, rz, nx, nz, .02, SC, gy + Y0, BLUE, ex ? .26 : 0, RED);
        line(atlas, uv, P, U, I, num, cx + nx * .04, cz + nz * .04, nx, nz, SC * .36, gy + Y0 + SC * (ex ? .28 : .3), SC * .42);
      }
      clear();
      if (!SP.length) return;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(SP, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(SC3, 3));
      g.setIndex(SI); g.computeVertexNormals();
      meshes = [Object.assign(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .15, side: THREE.DoubleSide })), { name: 'route-shield-plates' })];
      if (P.length) meshes.push(legendMesh(atlas, P, U, I, 'route-shield-text', [.97, .97, .95], .35));
      for (const m of meshes) scene.add(m);
    },
    dispose() { dead = 1; clearInterval(tick); clear(); D = null; },
  };
  return api;
}
