// 지방 한옥 마을 히어로 GLB(palace-kr-hanok-*: 전주, 교촌, 황남, 하회) 집마다 런타임 지형에 앉힘
// 까닭(gpu-a shots-1213-i 1, 하회 36.5391,128.518): 이 GLB는 집마다 만든 쪽 지형(10 m DEM 타일)의 높이에 올라가 있어 모델 안 집 바닥이 가운데 기준 −10 ~ +8 m로 흩어지고,
//   src/landmarks/index.js는 모델 전체를 한 높이(사전 표본 landmarkDemY, 가까이 가면 가운데 한 점 heightAt 한 번)에 둔다.
//   런타임 지형이 그 DEM과 다르면(DEM 타일 없을 때 2 km 개관 평균 등: 하회 가운데 75 m 대 DEM 84 m) 집들이 여러 높이 층으로 떠 보임
// 방법: 적재 때(prepare) 메시 삼각형 이음(인덱스) 조각마다 가운데 xz에 가장 가까운 coll 다각형(집, landmarks-meta.json)을 정하고, 집 바닥 = 다각형 안 꼭짓점 가장 낮은 y(그룹 좌표)
//   맞춤(conform): 집마다 다각형 꼭짓점,가운데 heightAt 최저 − 0.4 m에 바닥이 오게 조각을 그룹 y로 통째로 옮김(모양 그대로). 충돌 상자 윗면 = 그룹 y + h + 옮긴 양
//   지형 표본 합이 바뀔 때만 다시 씀(타일이 나중에 바뀌어도 따라감). 원래 위치는 Float32 사본으로 보관
// src/landmarks/index.js가 처음 쓸 때 URL로 받음(번들 밖, totalJS 밖). 새 재질 없음, 그리기 수 그대로
export const SINK = 0.4;
export const FIT_ID = /^palace-(?:kr-hanok-|hanok-bukchon-)/;
export function make(THREE) {
  const { min: Mmin, hypot: Mhypot, cos: Mcos, sin: Msin, round: Mround } = Math;
  const inPoly = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
  const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Mmin(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Mhypot(x - ax - t * dx, z - az - t * dz); };
  const polyD = (x, z, P) => { if (inPoly(x, z, P)) return 0; let d = Infinity; for (let i = 0, j = P.length - 1; i < P.length; j = i++) d = Mmin(d, segD(x, z, P[j][0], P[j][1], P[i][0], P[i][1])); return d; };
  // e: 히어로 항목({ x, z, ry, scale, coll: [{ pts: [[lx, lz]], h }] }), meshes: nearGroup 자식 메시(행렬 = 그룹 좌표)
  function prepare(e, meshes) {
    const coll = (e.coll || []).filter(c => c && !Array.isArray(c) && c.pts?.length >= 3);
    if (coll.length < 2) return null;
    const nb = coll.length, base = new Float64Array(nb).fill(Infinity), anyLow = new Float64Array(nb).fill(Infinity), V = new THREE.Vector3();
    const parts = [];
    for (const o of meshes) {
      const g = o.geometry, pa = g?.attributes?.position; if (!pa) continue;
      o.updateMatrix();
      const M = o.matrix, n = pa.count, orig = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { orig[i * 3] = pa.getX(i); orig[i * 3 + 1] = pa.getY(i); orig[i * 3 + 2] = pa.getZ(i); }
      // 그룹 y 1만큼 옮기는 메시 좌표 방향(M 선형부 역)
      const L = new THREE.Matrix3().setFromMatrix4(M).invert(), dv = new THREE.Vector3(0, 1, 0).applyMatrix3(L);
      // 그룹 좌표 꼭짓점
      const gp = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { V.fromArray(orig, i * 3).applyMatrix4(M); gp[i * 3] = V.x; gp[i * 3 + 1] = V.y; gp[i * 3 + 2] = V.z; }
      // 삼각형 이음 조각(union-find)
      const par = new Int32Array(n); for (let i = 0; i < n; i++) par[i] = i;
      const root = i => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
      const idx = g.index;
      if (idx) for (let t = 0; t + 2 < idx.count; t += 3) { const a = root(idx.getX(t)), b = root(idx.getX(t + 1)), c = root(idx.getX(t + 2)); par[b] = a; par[root(c)] = a; }
      else for (let t = 0; t + 2 < n; t += 3) { par[t + 1] = t; par[t + 2] = t; }
      const cid = new Int32Array(n), sums = new Map();
      for (let i = 0; i < n; i++) { const r = root(i); let s = sums.get(r); if (!s) sums.set(r, s = [0, 0, 0, sums.size]); s[0] += gp[i * 3]; s[1] += gp[i * 3 + 2]; s[2]++; cid[i] = s[3]; }
      // 조각 → 집: 가운데가 든 다각형, 아니면 가장 가까운 다각형
      const own = new Int32Array(sums.size);
      for (const [, s] of sums) { const cx = s[0] / s[2], cz = s[1] / s[2]; let best = 0, bd = Infinity; for (let b = 0; b < nb; b++) { const d = polyD(cx, cz, coll[b].pts); if (d < bd) { bd = d; best = b; if (d === 0) break; } } own[s[3]] = best; }
      for (let i = 0; i < n; i++) { const b = own[cid[i]], y = gp[i * 3 + 1]; if (y < anyLow[b]) anyLow[b] = y; if (y < base[b] && inPoly(gp[i * 3], gp[i * 3 + 2], coll[b].pts)) base[b] = y; }
      const arr = new Float32Array(orig);
      g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      parts.push({ g, arr, orig, dv, own, cid, n });
    }
    for (let b = 0; b < nb; b++) if (base[b] === Infinity) base[b] = anyLow[b];
    return { coll, base, parts, delta: new Float64Array(nb), sig: NaN, conform };
  }
  // 집 다각형 세계 좌표 표본(꼭짓점 + 가운데)의 heightAt 최저
  function lowGround(e, c, heightAt) {
    const ry = e.ry || 0, cs = Mcos(ry), sn = Msin(ry), s = e.scale || 1;
    let lo = Infinity, cx = 0, cz = 0;
    for (const [lx, lz] of c.pts) { cx += lx; cz += lz; lo = Mmin(lo, heightAt(e.x + (lx * cs + lz * sn) * s, e.z + (-lx * sn + lz * cs) * s)); }
    cx /= c.pts.length; cz /= c.pts.length;
    return Mmin(lo, heightAt(e.x + (cx * cs + cz * sn) * s, e.z + (-cx * sn + cz * cs) * s));
  }
  // F = prepare 결과, gy = 그룹 y(nearGroup.position.y), fps = 항목 충돌 상자(coll 순서), baseY = 충돌 기준(e.y). 다시 쓰면 true
  function conform(e, heightAt, gy, fps, baseY) {
    const F = this, s = e.scale || 1, nb = F.coll.length, g = new Float64Array(nb);
    let sig = gy * 7.1;
    for (let b = 0; b < nb; b++) { g[b] = lowGround(e, F.coll[b], heightAt); sig += Mround(g[b] * 20) * (b + 1); }
    if (sig === F.sig) return false;
    F.sig = sig;
    for (let b = 0; b < nb; b++) F.delta[b] = (g[b] - SINK - gy) / s - F.base[b];
    for (const p of F.parts) {
      const { arr, orig, dv, own, cid, n } = p;
      for (let i = 0; i < n; i++) { const d = F.delta[own[cid[i]]]; arr[i * 3] = orig[i * 3] + dv.x * d; arr[i * 3 + 1] = orig[i * 3 + 1] + dv.y * d; arr[i * 3 + 2] = orig[i * 3 + 2] + dv.z * d; }
      const pa = p.g.attributes.position; pa.needsUpdate = true;
      p.g.computeBoundingSphere(); p.g.computeBoundingBox();
    }
    if (fps) F.coll.forEach((c, b) => { const fp = fps[e.coll.indexOf(c)]; if (fp) fp.top = baseY + (c.h ?? e.h) + F.delta[b] * s; });
    return true;
  }
  return { prepare, lowGround };
}
