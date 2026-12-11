// 송전탑과 송전선 (public/data/power-lines.json, OSM via Overture, ODbL). 번들 밖 모듈, sign-extras.js createTowerNames가 불러온다.
// 탑: 절차적 격자 철탑 한 모양(높이 50 m 기준, 탑마다 h/50 배), InstancedMesh 1개. 2성 이중회선 팔 3단과 맨 위 가공지선 꼭대기.
// 선: 팔 끝 애자 아래 6가닥 + 꼭대기 2가닥, 경간마다 처짐 3 % 포물선(추정), LineSegments 1개.
// 플레이어 3 km 안만 그리고, 300 m 움직일 때마다 다시 만든다.
const H0 = 50, R2 = 9e6;
// 팔 높이(비율), 팔 길이(m), 애자 길이(m)
const ARMS = [[.66, 7.5], [.78, 9], [.9, 7.5]], INS = 3;

function towerGeo(THREE) {
  const P = [], I = [];
  const beam = (a, b, w) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d);
    const u = d.map(v => v / L), r = Math.abs(u[1]) < .9 ? [0, 1, 0] : [1, 0, 0];
    let p = [u[1] * r[2] - u[2] * r[1], u[2] * r[0] - u[0] * r[2], u[0] * r[1] - u[1] * r[0]];
    const pl = Math.hypot(...p); p = p.map(v => v / pl * w);
    const q = [u[1] * p[2] - u[2] * p[1], u[2] * p[0] - u[0] * p[2], u[0] * p[1] - u[1] * p[0]];
    const o = P.length / 3;
    for (const e of [a, b]) for (const [s, t] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) P.push(e[0] + p[0] * s + q[0] * t, e[1] + p[1] * s + q[1] * t, e[2] + p[2] * s + q[2] * t);
    for (let k = 0; k < 4; k++) { const k1 = (k + 1) % 4; I.push(o + k, o + k1, o + 4 + k1, o + k, o + 4 + k1, o + 4 + k); }
  };
  // 다리: 바닥 반폭 4.2 m, 몸통 꼭대기(0.9 H) 반폭 1.1 m
  const hw = y => 4.2 + (1.1 - 4.2) * Math.min(1, y / (H0 * .9));
  const lv = [0, 6, 12, 18, 24, 29, 33, 37, 41, 45];
  const C = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  for (const [sx, sz] of C) beam([sx * hw(0), 0, sz * hw(0)], [sx * hw(45), 45, sz * hw(45)], .22);
  for (let i = 0; i < lv.length - 1; i++) {
    const y0 = lv[i], y1 = lv[i + 1], w0 = hw(y0), w1 = hw(y1);
    for (let k = 0; k < 4; k++) {
      const [ax, az] = C[k], [bx, bz] = C[(k + 1) % 4];
      beam([ax * w1, y1, az * w1], [bx * w1, y1, bz * w1], .1);
      beam([ax * w0, y0, az * w0], [bx * w1, y1, bz * w1], .07);
      beam([bx * w0, y0, bz * w0], [ax * w1, y1, az * w1], .07);
    }
  }
  // 팔: 로컬 X 양쪽(선은 로컬 Z 방향)
  for (const [f, L] of ARMS) {
    const y = H0 * f, w = hw(Math.min(y, 45));
    for (const s of [1, -1]) {
      beam([s * w, y, -1], [s * (w + L), y, 0], .1); beam([s * w, y, 1], [s * (w + L), y, 0], .1);
      beam([s * w, y - 2.2, 0], [s * (w + L), y, 0], .08);
      beam([s * (w + L), y, 0], [s * (w + L), y - INS, 0], .12);
    }
  }
  // 꼭대기 가공지선 받침
  for (const s of [1, -1]) beam([s * hw(45), 45, 0], [s * 3.2, H0, 0], .1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  return g;
}
// 선 매다는 점(로컬, 높이 50 m 기준)
const hang = (() => {
  const hw = y => 4.2 + (1.1 - 4.2) * Math.min(1, y / (H0 * .9)), o = [];
  for (const [f, L] of ARMS) for (const s of [1, -1]) o.push([s * (hw(Math.min(H0 * f, 45)) + L), H0 * f - INS]);
  o.push([3.2, H0], [-3.2, H0]);
  return o;
})();

export function createPowerLines({ THREE }, scene, heightAt) {
  let D = null, key = '', tw = null, wl = null, lp = null, api = null;
  const geo = towerGeo(THREE), mat = new THREE.MeshStandardMaterial({ color: 0x9ea3a8, metalness: .35, roughness: .6 });
  const lmat = new THREE.LineBasicMaterial({ color: 0x575b60 });
  fetch(new URL('data/power-lines.json', document.baseURI)).then(r => r.json()).then(j => { D = j; key = ''; if (lp) api.update(lp[0], lp[1]); }, () => {});
  const clear = () => { tw?.removeFromParent(); tw?.dispose(); wl?.removeFromParent(); wl?.geometry.dispose(); tw = wl = null; };
  return api = {
    update(px, pz) {
      lp = [px, pz];
      if (!D) return;
      const k = Math.round(px / 300) + ',' + Math.round(pz / 300);
      if (k == key) return;
      key = k; clear();
      const T = D.t, near = new Map(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sc = new THREE.Vector3();
      T.forEach((t, i) => { if ((t[0] - px) ** 2 + (t[1] - pz) ** 2 < R2) near.set(i, heightAt(t[0], t[1])); });
      if (!near.size) return;
      tw = new THREE.InstancedMesh(geo, mat, near.size); tw.name = 'power-towers'; tw.frustumCulled = false;
      let n = 0;
      for (const [i, g] of near) { const [x, z, h, yaw] = T[i], s = h / H0; q.setFromAxisAngle(up, yaw); tw.setMatrixAt(n++, m.compose(v.set(x, g, z), q, sc.set(s, s, s))); }
      scene.add(tw);
      // 선: 양 끝 탑의 같은 번호 매다는 점끼리, 선 방향에 맞춰 좌우를 맞춘다
      const P = [];
      const pt = (i, g, j, flip) => { const [x, z, h, yaw] = T[i], s = h / H0, [lx, ly] = hang[j], c = Math.cos(yaw), sn = Math.sin(yaw), X = lx * s * flip; return [x + X * c, g + ly * s, z - X * sn]; };
      for (const [a, b] of D.s) {
        const ga = near.get(a), gb = near.get(b); if (ga === undefined && gb === undefined) continue;
        const A = T[a], B = T[b], fa = Math.sin(A[3]) * (B[0] - A[0]) + Math.cos(A[3]) * (B[1] - A[1]) < 0 ? -1 : 1, fb = Math.sin(B[3]) * (B[0] - A[0]) + Math.cos(B[3]) * (B[1] - A[1]) < 0 ? -1 : 1;
        const g0 = ga ?? heightAt(A[0], A[1]), g1 = gb ?? heightAt(B[0], B[1]), L = Math.hypot(B[0] - A[0], B[1] - A[1]), sag = L * .03;
        for (let j = 0; j < hang.length; j++) {
          const p0 = pt(a, g0, j, fa), p1 = pt(b, g1, j, fb);
          let last = p0;
          for (let s = 1; s <= 12; s++) {
            const f = s / 12, cur = [p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f - 4 * sag * f * (1 - f), p0[2] + (p1[2] - p0[2]) * f];
            P.push(...last, ...cur); last = cur;
          }
        }
      }
      if (P.length) {
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
        wl = new THREE.LineSegments(g, lmat); wl.name = 'power-wires'; wl.frustumCulled = false; scene.add(wl);
      }
    },
    dispose() { clear(); geo.dispose(); mat.dispose(); lmat.dispose(); D = null; },
  };
}
