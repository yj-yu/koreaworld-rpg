// 정상 전망 (DOM 없음, node 테스트 가능)
// 전망 지점(view-data.js) 가까이 걸어서 올라 '정말 높은 곳'(지형 높이: 둘레 150 m 8곳보다 높고 평균보다 12 m 이상)에 서면 둘러보기 안내.
// 플레이어가 직접 카메라를 3/4 바퀴(270°) 넘게 돌려 둘러보면 도장. 카메라는 절대 움직이지 않음(안내 화살표와 알림만)
export const NEAR_R = { peak: 600, view: 500, hill: 500 }, RING_M = 150, RISE_M = 12, TOP_SLACK = 3, TURN = Math.PI * 1.5;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// tops(view-top.js, scripts/viewpoint-dem.mjs 가 게임 지형으로 확인): 지점마다 isTop 을 넘는 정상 자리(tx, tz). 주면 원래 좌표나 그 정상 자리
// 어느 쪽이든 NEAR_R 안이면 가까운 것으로 침. null(옮길 수 있는 거리 안에서 못 넘는 지점)은 뺌. 안 주면 view-data 좌표만
export function createViewCore(data, toXZ, saved, tops = null) {
  if (!saved.view || typeof saved.view !== 'object' || Array.isArray(saved.view)) saved.view = {};
  const S = saved.view;
  const views = data.views.filter(([name]) => !tops || tops[name]).map(([name, kind, la, lo, area]) => {
    const t = tops?.[name], [x, z] = toXZ(la, lo), [tx, tz] = t ? toXZ(t[0], t[1]) : [x, z];
    return { id: name, name, kind, x, z, tx, tz, area };
  });
  // The half-second poll needs only a distance ordering. Keep both anchors
  // (listed point and verified summit) and break exact ties in catalogue order.
  function near(x, z) {
    let best = null, limit = Infinity;
    for (const v of views) {
      const r = NEAR_R[v.kind];
      const dx = v.x - x, tx = v.tx - x;
      if (Math.abs(dx) >= r && Math.abs(tx) >= r) continue;
      const dz = v.z - z, tz = v.tz - z;
      const d2 = Math.min(dx * dx + dz * dz, tx * tx + tz * tz);
      if (d2 < r * r && d2 < limit) {
        best = v;
        limit = d2;
      }
    }
    return best;
  }
  // 지금 선 자리가 둘레보다 높은 곳인가. 높이를 못 읽으면(청크가 아직 없음) false
  function isTop(x, z, heightAt) {
    const h0 = heightAt?.(x, z);
    if (!Number.isFinite(h0)) return false;
    let mx = -Infinity, sum = 0;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, h = heightAt(x + Math.cos(a) * RING_M, z + Math.sin(a) * RING_M);
      if (!Number.isFinite(h)) return false;
      mx = Math.max(mx, h); sum += h;
    }
    return h0 >= mx - TOP_SLACK && h0 - sum / 8 >= RISE_M;
  }
  let cur = null, turned = 0, lastYaw = null;
  // p: { x, z, walk(걷는 중이고 땅 위), camYaw }, 돌려줌 { at(안내 중인 지점 또는 null), turned(0..1), stamped(도장 찍힌 지점), complete }
  function step(p, heightAt, now = Date.now()) {
    const v = p.walk ? near(p.x, p.z) : null, top = v && !S[v.id] && isTop(p.x, p.z, heightAt);
    if (!top) { cur = null; turned = 0; lastYaw = null; return { at: null, turned: 0 }; }
    if (cur !== v) { cur = v; turned = 0; lastYaw = p.camYaw; }
    if (Number.isFinite(p.camYaw) && Number.isFinite(lastYaw)) turned += Math.abs(wrap(p.camYaw - lastYaw));
    lastYaw = p.camYaw;
    if (turned < TURN) return { at: v, turned: turned / TURN };
    S[v.id] = now; cur = null; turned = 0; lastYaw = null;
    const pr = progress();
    return { at: null, turned: 1, stamped: v, complete: pr.got === pr.n };
  }
  // 카메라 기준 목표 방향: 0 앞, 양수 왼쪽, 음수 오른쪽(라디안). 카메라 앞 방향은 (-sin yaw, -cos yaw)
  const rel = (x, z, tx, tz, camYaw) => wrap(Math.atan2(-(tx - x), -(tz - z)) - camYaw);
  function progress() {
    let got = 0;
    for (const v of views) if (S[v.id]) got++;
    return { got, n: views.length };
  }
  function next(x, z) {
    let best = null, limit = Infinity;
    for (const v of views) {
      if (S[v.id]) continue;
      const dx = v.x - x, dz = v.z - z;
      const d2 = dx * dx + dz * dz;
      if (d2 < limit) {
        best = v;
        limit = d2;
      }
    }
    return best;
  }
  return { views, near, isTop, step, rel, progress, next, get saved() { return S; } };
}
