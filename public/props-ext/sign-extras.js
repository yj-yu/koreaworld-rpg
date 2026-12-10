// 번들 밖 글자 소품(public/props-ext, vite 번들 예산 밖): 옥상 광고판 글자, 아파트 동 번호
// rooftop-props.js가 처음 쓸 때 한 번 받아 옵니다. THREE, 공용 글리프 아틀라스, line, legendMesh는 번들에서 넘겨받습니다.

// 옥상 광고판(seoul-rooftop-sign, rooftop-props 슬롯 19, 위치 자체가 절차적 추정) 판면 글자: 그 건물 주변 25m 안 실제 상가 간판 상호 하나(입주 상호라는 근거 없음, 추정)
//   판면(glb): 로컬 z = 0.5, x ±4.42, y 1.92~5.36. bs: [{ x, y, z, yaw, s }], names: [[x, z, , name], ...] (간판 메시 userData.signInfo)
export function createRoofBillboards({ atlas, line, legendMesh }, host) {
  let mesh = null, key = '';
  const uv = [0, 0, 0, 0];
  return {
    update(bs, names) {
      const k = bs.map(b => `${b.x | 0},${b.z | 0}`).join() + names.length, H = host();
      if (k == key) return;
      key = k;
      mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh = null;
      if (!bs.length || !names.length || !H) return;
      const P = [], U = [], I = [], used = new Set();
      for (const b of bs) {
        let best = null, bd = 625;
        for (const n of names) { const d = (n[0] - b.x) ** 2 + (n[1] - b.z) ** 2, L = n[3].length; if (d < bd && L >= 2 && L <= 9 && !used.has(n[3])) { bd = d; best = n[3]; } }
        if (!best) continue;
        used.add(best);
        const s = Math.sin(b.yaw), c = Math.cos(b.yaw);
        line(atlas, uv, P, U, I, best, b.x + s * .53 * b.s, b.z + c * .53 * b.s, s, c, 3.9 * b.s, b.y + 2.75 * b.s, 1.7 * b.s);
      }
      if (P.length) H.add(mesh = legendMesh(atlas, P, U, I, 'roof-billboard-legends'));
    },
    dispose() { mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh = null; },
  };
}

// 아파트 동 번호(public/data/apt-dong-numbers.json, scripts/build-apt-dong-numbers.mjs, OSM 건물 이름 'N동'): 짧은 쪽 두 벽 위쪽에 크게(글자 크기,색은 추정)
//   rebuild 때 플레이어 450 m 안 건물만, 메시 1개(공용 글리프 아틀라스)
export function createAptNumbers({ atlas, line, legendMesh }, scene, heightAt) {
  let D = [], mesh = null, key = '';
  const uv = [0, 0, 0, 0];
  fetch(new URL('data/apt-dong-numbers.json', document.baseURI)).then(r => r.json()).then(a => { D = a; }, () => {});
  return {
    update(px, pz) {
      const near = D.filter(d => (d[0] - px) ** 2 + (d[1] - pz) ** 2 < 2e5), k = near.length + ',' + (near[0]?.[0] | 0);
      if (k == key) return;
      key = k; mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh = null;
      const P = [], U = [], I = [];
      for (const [cx, cz, ux, uz, a, b, h, t] of near) {
        const th = Math.min(6, Math.max(3, b * .5)), y = heightAt(cx, cz) + h - th - 2.2;
        for (const e of [1, -1]) line(atlas, uv, P, U, I, t, cx + ux * e * (a + .12), cz + uz * e * (a + .12), ux * e, uz * e, b * .8, y, th);
      }
      if (P.length) scene.add(mesh = legendMesh(atlas, P, U, I, 'apt-dong-numbers', [.16, .2, .32], 0));
    },
    dispose() { mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh = null; D = []; },
  };
}
