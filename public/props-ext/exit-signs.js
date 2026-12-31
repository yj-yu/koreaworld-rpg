// 도시고속도로 나들목 출구 표지 (public/data/exit-signs.json, scripts/build-exit-signs.mjs). 번들 밖 모듈, sign-extras.js createTowerNames가 불러온다.
// 나들목 이름과 출구 번호는 OSM(motorway_junction) 자료, 표지 크기,색,자리(분기점 60 m 앞 오른쪽 길가)는 한국 고속도로 표지를 본뜬 추정이다.
// 초록 판과 기둥은 메시 1개, 글자는 공용 글리프 아틀라스 메시 1개. 플레이어 1.2 km 안만, 200 m 움직이거나 고가 도로 청크가 들어오면 다시 만든다.
const R2 = 1.44e6, PW = 2.6, PH = 2.5, PY = 3.2;

// The southbound exit at Dongjak shares a slab with a bus stop and
// parking. A normal roadside sign here would put both legs in traffic.
// Use the fitted road anchor to identify that approach. Estimate a
// cantilever above the outside lane before the deck widens, with its
// single support on the parapet. The sign and text still share a frame.
export function bridgeExit(geo, x, z, dx, dz) {
  const b = geo?.profiles?.[12], d = b?.decks[0], side = d?.bays?.[0];
  const anchor = side?.fit?.[z];
  // Only the southbound link at the abutment, regardless of the
  // language or spacing of the exit name. Other links share this fit.
  if (!anchor || anchor[0] !== x || !(dx*b.ux + dz*b.uz < -.9)) return;
  const at = (anchor[1]-b.x1)*b.ux + (anchor[2]-b.z1)*b.uz;
  if (Math.abs(at) > 15) return;
  const s = 98, l = geo.offsetAt(side.out, s) + 2;
  const c = geo.offsetAt(b.curve, s) + l;
  return {
    ux: -b.ux, uz: -b.uz, cx: b.x1 + b.ux * s - b.uz * c, cz: b.z1 + b.uz * s + b.ux * c,
    y: geo.deckYAt(d, s), arm: geo.offsetAt(side.edge, s) - .25 + l, bottom: 5.6,
  };
}

export function createExitSigns({ atlas, line, legendMesh, THREE, hanDecks }, scene, heightAt) {
  let D = null, key = '', meshes = [], dead = 0, lp = null, panelMat;
  const uv = [0, 0, 0, 0];
  fetch(new URL('data/exit-signs.json', document.baseURI)).then(r => r.json()).then(j => { if (dead) return; D = j.s; key = ''; if (lp) api.update(lp[0], lp[1]); }, () => {});
  // 바깥 호출은 플레이어가 멀리 움직일 때만 오므로 1초마다 스스로 다시 본다(키가 같으면 바로 끝남)
  const tick = setInterval(() => { const P = globalThis.__game?.st?.pos; if (P) api.update(P.x, P.z); }, 1000);
  const clear = () => { for (const m of meshes) { m.removeFromParent(); m.geometry.dispose(); } meshes = []; };
  const api = {
    update(px, pz) {
      lp = [px, pz];
      if (!D || dead) return;
      const G = globalThis.__game, geo = hanDecks?.();
      const k = Math.round(px / 200) + ',' + Math.round(pz / 200) + ',' + Math.round((G?.streamer?.committedCount || 0) / 8) + ',' + (geo?.profiles.length || 0);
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
      for (const [x, z, dx, dz, w, name, ref] of D) {
        if ((x - px) ** 2 + (z - pz) ** 2 > R2) continue;
        const fit = bridgeExit(geo, x, z, dx, dz);
        const ux = fit?.ux ?? dx, uz = fit?.uz ?? dz, rx = -uz, rz = ux;
        const off = Math.min(14, w / 2) + 2.2, cx = fit?.cx ?? x + rx * off, cz = fit?.cz ?? z + rz * off;
        const gy = fit?.y ?? G?.surfaceAt?.(x, z) ?? heightAt(x, z), bottom = gy + (fit?.bottom ?? PY);
        if (fit) {
          const a = fit.arm, mid = (a - 2.1) / 2, h = bottom + PH * .58;
          box(cx + rx * a, cz + rz * a, rx, rz, .16, .16, gy, h - gy + .15, GREY);
          box(cx + rx * mid + ux * .24, cz + rz * mid + uz * .24, rx, rz, a - mid, .12, h - .15, .3, GREY);
        } else {
          for (const s of [-1, 1]) box(cx + rx * s * (PW - .5), cz + rz * s * (PW - .5), rx, rz, .1, .1, gy - .5, PY + PH + .5, GREY);
        }
        box(cx + ux * .12, cz + uz * .12, rx, rz, PW + .06, .05, bottom - .06, PH + .12, WHITE);
        box(cx, cz, rx, rz, PW, .08, bottom, PH, GREEN);
        // 글자는 다가오는 운전자 쪽 면(법선 -u): 위 나들목 이름, 아래 출구 번호
        const nx = -ux, nz = -uz, fx = cx + nx * .1, fz = cz + nz * .1;
        line(atlas, uv, P, U, I, name, fx, fz, nx, nz, PW * .8, bottom + PH * .5, PH * .34);
        line(atlas, uv, P, U, I, ref ? ref + '번 출구' : '출구', fx, fz, nx, nz, PW * .7, bottom + PH * .12, PH * .24);
      }
      clear();
      if (!SP.length) return;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(SP, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(SC, 3));
      g.setIndex(SI); g.computeVertexNormals();
      panelMat ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .2, side: THREE.DoubleSide });
      meshes = [Object.assign(new THREE.Mesh(g, panelMat), { name: 'exit-sign-panels' })];
      if (P.length) meshes.push(legendMesh(atlas, P, U, I, 'exit-sign-text', [.97, .97, .95], .35));
      for (const m of meshes) scene.add(m);
    },
    dispose() { dead = 1; clearInterval(tick); clear(); panelMat?.dispose(); panelMat = D = lp = null; },
  };
  return api;
}
