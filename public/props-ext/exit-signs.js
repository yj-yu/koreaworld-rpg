// 도시고속도로 나들목 출구 표지 (public/data/exit-signs.json, scripts/build-exit-signs.mjs). 번들 밖 모듈, sign-extras.js createTowerNames가 불러온다.
// 나들목 이름과 출구 번호는 OSM(motorway_junction) 자료, 표지 크기,색,자리(분기점 60 m 앞 오른쪽 길가)는 한국 고속도로 표지를 본뜬 추정이다.
// 초록 판과 기둥은 메시 1개, 글자는 공용 글리프 아틀라스 메시 1개. 플레이어 1.2 km 안만, 200 m 움직이거나 고가 도로 청크가 들어오면 다시 만든다.
const R2 = 1.44e6, PW = 2.6, PH = 2.5, PY = 3.2;

export function createExitSigns({ atlas, line, legendMesh, THREE }, scene, heightAt) {
  let D = null, key = '', meshes = [], dead = 0, lp = null;
  const uv = [0, 0, 0, 0];
  fetch(new URL('data/exit-signs.json', document.baseURI)).then(r => r.json()).then(j => { D = j.s; key = ''; if (lp) api.update(lp[0], lp[1]); }, () => {});
  // 바깥 호출은 플레이어가 멀리 움직일 때만 오므로 1초마다 스스로 다시 본다(키가 같으면 바로 끝남)
  const tick = setInterval(() => { const P = globalThis.__game?.st?.pos; if (P) api.update(P.x, P.z); }, 1000);
  const clear = () => { for (const m of meshes) { m.removeFromParent(); m.geometry.dispose(); } meshes = []; };
  const api = {
    update(px, pz) {
      lp = [px, pz];
      if (!D || dead) return;
      const G = globalThis.__game, k = Math.round(px / 200) + ',' + Math.round(pz / 200) + ',' + Math.round((G?.streamer?.committedCount || 0) / 8);
      if (k === key) return;
      key = k;
      const SP = [], SC = [], SI = [], P = [], U = [], I = [];
      // 길이 축 (ax, az) 반길이 hl, 두께 축 (-az, ax) 반두께 hw, 높이 y0..y0+h, 색 c
      const box = (cx, cz, ax, az, hl, hw, y0, h, c) => {
        const bx = -az, bz = ax, o = SP.length / 3;
        for (const y of [y0, y0 + h]) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { SP.push(cx + ax * a * hl + bx * b * hw, y, cz + az * a * hl + bz * b * hw); SC.push(...c); }
        SI.push(o + 4, o + 6, o + 5, o + 4, o + 7, o + 6, o, o + 1, o + 2, o, o + 2, o + 3);
        for (let q = 0; q < 4; q++) { const a = o + q, b = o + (q + 1) % 4; SI.push(a, b, b + 4, a, b + 4, a + 4); }
      };
      const GREEN = [.02, .32, .16], GREY = [.55, .56, .57], WHITE = [.93, .94, .92];
      for (const [x, z, ux, uz, w, name, ref] of D) {
        if ((x - px) ** 2 + (z - pz) ** 2 > R2) continue;
        const rx = -uz, rz = ux, off = Math.min(14, w / 2) + 2.2, cx = x + rx * off, cz = z + rz * off;
        const gy = G?.surfaceAt?.(x, z) ?? heightAt(x, z);
        // 기둥 둘, 판(진행 방향과 직각), 판 테두리 흰 띠
        for (const s of [-1, 1]) box(cx + rx * s * (PW - .5), cz + rz * s * (PW - .5), rx, rz, .1, .1, gy - .5, PY + PH + .5, GREY);
        box(cx + ux * .12, cz + uz * .12, rx, rz, PW + .06, .05, gy + PY - .06, PH + .12, WHITE);
        box(cx, cz, rx, rz, PW, .08, gy + PY, PH, GREEN);
        // 글자는 다가오는 운전자 쪽 면(법선 -u): 위 나들목 이름, 아래 출구 번호
        const nx = -ux, nz = -uz, fx = cx + nx * .1, fz = cz + nz * .1;
        line(atlas, uv, P, U, I, name, fx, fz, nx, nz, PW * .8, gy + PY + PH * .5, PH * .34);
        line(atlas, uv, P, U, I, ref ? ref + '번 출구' : '출구', fx, fz, nx, nz, PW * .7, gy + PY + PH * .12, PH * .24);
      }
      clear();
      if (!SP.length) return;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(SP, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(SC, 3));
      g.setIndex(SI); g.computeVertexNormals();
      meshes = [Object.assign(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .2, side: THREE.DoubleSide })), { name: 'exit-sign-panels' })];
      if (P.length) meshes.push(legendMesh(atlas, P, U, I, 'exit-sign-text', [.97, .97, .95], .35));
      for (const m of meshes) scene.add(m);
    },
    dispose() { dead = 1; clearInterval(tick); clear(); D = null; },
  };
  return api;
}
