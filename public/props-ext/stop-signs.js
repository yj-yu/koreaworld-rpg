// 정지, 양보 표지 (public/data/stop-signs.json, scripts/fetch-overture-stop-signs.py): OSM highway=stop, give_way 자리.
// 번들 밖 모듈, sign-extras.js createTowerNames가 불러온다. OSM 점은 교차로 앞 그 길 위에 있으므로, 실행 중 가장 가까운 청크 도로를 찾고
// 그 길을 따라 35 m 안에서 다른 길이 비스듬히 만나는 가장 가까운 곳(교차로)을 찾아, 그쪽으로 가는 차의 오른쪽 길가에 세운다(방향은 추정).
// 정지: 흰 테두리 빨간 팔각형 "정지" "STOP", 양보: 빨간 테두리 흰 역삼각형에 검은 "양보"(도로교통법 시행규칙 별표 6: 규제표지의 문자는 흑색, 정지는 적색 바탕에 백색). 모양과 크기는 한국 규제표지를 본뜬 추정. 메시 3개, 플레이어 700 m 안.
const R2 = 4.9e5, Y = 2.15;

export function createStopSigns({ atlas, line, legendMesh, THREE }, scene, heightAt) {
  let D = null, key = '', meshes = [], dead = 0, lp = null;
  const uv = [0, 0, 0, 0];
  fetch(new URL('data/stop-signs.json', document.baseURI)).then(r => r.json()).then(j => { D = j.s; key = ''; if (lp) api.update(lp[0], lp[1]); }, () => {});
  const tick = setInterval(() => { const P = globalThis.__game?.st?.pos; if (P) api.update(P.x, P.z); }, 1000);
  const clear = () => { for (const m of meshes) { m.removeFromParent(); m.geometry.dispose(); } meshes = []; };
  // 표지 자리: [cx, cz, 법선 nx, nz, 바닥 y] 또는 null
  function place(st, G, x, z) {
    const ways = [...st.roadWaysAround(x, z, 45)];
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
    const sg = Math.sign(best), dx = ux * sg, dz = uz * sg, rx = -dz, rz = dx, off = hw + .7;
    const g0 = heightAt(px, pz), gy = G?.surfaceAt?.(px, pz, g0 + 2) ?? g0;
    return [px + rx * off, pz + rz * off, -dx, -dz, gy];
  }
  const api = {
    update(px, pz) {
      lp = [px, pz];
      const G = globalThis.__game, st = G?.streamer;
      if (!D || dead || !st?.roadWaysAround) return;
      const k = Math.round(px / 150) + ',' + Math.round(pz / 150) + ',' + Math.round((st.committedCount || 0) / 4);
      if (k === key) return;
      key = k;
      const SP = [], SC = [], SI = [], PW = [], UW = [], IW = [], PR = [], UR = [], IR = [];
      const WHITE = [.95, .95, .94], RED = [.78, .05, .05], GREY = [.36, .37, .38], BACK = [.44, .45, .46], BLACK = [.02, .02, .02];
      // 정다각형 판: 중심 (cx, y, cz), 가로축 (rx, rz), 앞쪽 (nx, nz)으로 f, 반지름 r, 꼭짓점 n개, 시작각 a0
      const poly = (cx, y, cz, rx, rz, nx, nz, f, r, n, a0, c) => {
        const o = SP.length / 3; SP.push(cx + nx * f, y, cz + nz * f); SC.push(...c);
        for (let i = 0; i < n; i++) { const a = a0 + i / n * Math.PI * 2; SP.push(cx + rx * Math.cos(a) * r + nx * f, y + Math.sin(a) * r, cz + rz * Math.cos(a) * r + nz * f); SC.push(...c); }
        for (let i = 0; i < n; i++) SI.push(o, o + 1 + i, o + 1 + (i + 1) % n);
      };
      // 아연도금 강관 기둥(지름 7.6 cm, 추정): 뚜껑까지 둥글게, 밑동 받침, 땅속 0.3 m
      const N = 8, post = (cx, cz, y0, y1) => {
        for (const [r, a, b, c] of [[.038, y0, y1, GREY], [.075, y0, y0 + .32, BACK]]) {
          const o = SP.length / 3;
          for (const [q, y] of [[r, a], [r, b]]) for (let i = 0; i < N; i++) { const t = i / N * Math.PI * 2; SP.push(cx + Math.sin(t) * q, y, cz + Math.cos(t) * q); SC.push(...c); }
          for (let i = 0; i < N; i++) { const p = o + i, q = o + (i + 1) % N; SI.push(p, q, q + N, p, q + N, p + N); }
          const m = SP.length / 3; for (let i = 0; i < N; i++) { const t = i / N * Math.PI * 2; SP.push(cx + Math.sin(t) * r, b, cz + Math.cos(t) * r); SC.push(...c); }
          for (let i = 1; i < N - 1; i++) SI.push(m, m + i, m + i + 1);
        }
      };
      // 뒷면 보강 채널과 기둥을 감싸는 밴드: 판 뒤 f0에서 f1까지, 반너비 w, 높이 y에서 y + .035
      const rail = (cx, y, cz, rx, rz, nx, nz, w, f0, f1) => {
        const p = (u, v, f) => [cx + rx * u + nx * f, v, cz + rz * u + nz * f], h = y + .035;
        for (const q of [[p(w, y, f1), p(-w, y, f1), p(-w, h, f1), p(w, h, f1)], [p(-w, h, f0), p(w, h, f0), p(w, h, f1), p(-w, h, f1)], [p(-w, y, f1), p(w, y, f1), p(w, y, f0), p(-w, y, f0)], [p(-w, y, f1), p(-w, y, f0), p(-w, h, f0), p(-w, h, f1)], [p(w, y, f0), p(w, y, f1), p(w, h, f1), p(w, h, f0)]]) {
          const o = SP.length / 3; for (const v of q) { SP.push(...v); SC.push(...GREY); } SI.push(o, o + 1, o + 2, o, o + 2, o + 3);
        }
      };
      for (const [x, z, kind] of D) {
        if ((x - px) ** 2 + (z - pz) ** 2 > R2) continue;
        const p = place(st, G, x, z);
        if (!p) continue;
        const [cx, cz, nx, nz, gy] = p, rx = nz, rz = -nx, y = gy + Y; // 글자 오른쪽 방향 = (nz, -nx)
        // 기둥은 판 위로 솟지 않는다. 뒷면은 칠하지 않은 알루미늄판
        post(cx - nx * .066, cz - nz * .066, gy - .3, y + (kind === 0 ? .4 : .24));
        poly(cx, y, cz, rx, rz, nx, nz, -.004, kind === 0 ? .46 : .55, kind === 0 ? 8 : 3, kind === 0 ? Math.PI / 8 : -Math.PI / 2, BACK);
        for (const [dy, w] of kind === 0 ? [[-.22, .3], [.18, .3]] : [[-.12, .15], [.14, .3]]) { rail(cx, y + dy, cz, rx, rz, nx, nz, w, -.004, -.03); rail(cx, y + dy, cz, rx, rz, nx, nz, .046, -.03, -.11); }
        if (kind === 0) {
          poly(cx, y, cz, rx, rz, nx, nz, 0, .46, 8, Math.PI / 8, WHITE);
          poly(cx, y, cz, rx, rz, nx, nz, .01, .41, 8, Math.PI / 8, RED);
          line(atlas, uv, PW, UW, IW, '정지', cx + nx * .02, cz + nz * .02, nx, nz, .3, y - .06, .22);
          line(atlas, uv, PW, UW, IW, 'STOP', cx + nx * .02, cz + nz * .02, nx, nz, .2, y - .22, .1);
        } else {
          poly(cx, y, cz, rx, rz, nx, nz, 0, .55, 3, -Math.PI / 2, RED);
          poly(cx, y, cz, rx, rz, nx, nz, .01, .42, 3, -Math.PI / 2, WHITE);
          line(atlas, uv, PR, UR, IR, '양보', cx + nx * .02, cz + nz * .02, nx, nz, .17, y + .02, .15);
        }
      }
      clear();
      if (!SP.length) return;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(SP, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(SC, 3));
      g.setIndex(SI); g.computeVertexNormals();
      meshes = [Object.assign(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .1, side: THREE.DoubleSide })), { name: 'stop-sign-plates' })];
      if (PW.length) meshes.push(legendMesh(atlas, PW, UW, IW, 'stop-sign-text', [.97, .97, .95], .3));
      if (PR.length) meshes.push(legendMesh(atlas, PR, UR, IR, 'give-way-text', BLACK, 0));
      for (const m of meshes) scene.add(m);
    },
    dispose() { dead = 1; clearInterval(tick); clear(); D = null; },
  };
  return api;
}
