// 지금 할 일 목표를 지도에 (16차 비평: 걸어서 목표로 갈 때 HUD의 8방향 화살표뿐이었다. 미니맵, 큰 지도, 폰 지도 어디에도 목표가 없었고
//   나침반 방향대로 걸으면 건물에 막혔다).
//   npc-ui.js lifeStep이 life.pin(지금 할 일 목표, 자동 생활이 먼저 걸어가는 역이 있으면 via)을 두고, 칸을 마치면 지운다.
//   미니맵(src/map.js drawMini의 window.__miniLayers): 초록 핀(퀘스트 주황, 폰 길안내 파랑, 검색 빨강과 구별), 원 밖이면 가장자리 화살표와 거리, 걷는 중이면 앞쪽 걷는 길.
//   걷는 길은 자동 생활과 같은 1 m 칸 A* (public/nav/nav.js plan, 보도 우선, 건물을 돌아감)로 목표(먼 목표는 그쪽 350 m 지점)까지 찾는다.
//   큰 지도(M, window.__mapLayers)에도 같은 핀. 검색 목적지(src/map.js api.dest 빨간 점)는 그대로 두며 색이 달라 둘 다 보인다.
const PIN = '#10b981', VIA = '#38bdf8', { hypot, min, atan2, PI } = Math;

export function install(G) {
  if (!G || G.__goalPin) return;
  G.__goalPin = 1;
  const life = () => {
    const npc = G.npc;
    return (typeof npc === 'function' ? npc.call(G) : npc)?.life;
  };
  const R = { pts: null, key: '', t: 0, busy: false, sx: 0, sz: 0 };
  let NAV = null;
  const keyOf = t => Math.round(t.x) + ',' + Math.round(t.z);
  function replan(t, st) {
    const p = st.pos, now = performance.now(), k = keyOf(t);
    if (R.busy || st.mode !== 'walk' || st.seat || st.inCar) return;
    // 같은 목표면 20 m 넘게 움직였거나 길에서 15 m 넘게 벗어났을 때, 그래도 10초마다 한 번은 다시 (막힌 곳, 새로 실린 청크)
    const off = R.pts && R.key === k && hypot(p.x - R.sx, p.z - R.sz) > 20 && dist(R.pts, p.x, p.z) > 15;
    if (R.key === k && R.pts && !off && now - R.t < 10000) return;
    if (R.key === k && !R.pts && now - R.t < 4000) return;
    const d = hypot(t.x - p.x, t.z - p.z);
    if (d < 6) { R.pts = null; R.key = k; R.t = now; return; }
    const f = d > 350 ? 350 / d : 1, tx = p.x + (t.x - p.x) * f, tz = p.z + (t.z - p.z) * f, sx = p.x, sz = p.z;
    R.busy = true; R.t = now;
    (NAV ||= import(new URL('../nav/nav.js', import.meta.url).href)).then(m => m.plan(G, sx, sz, tx, tz, { budget: 1, goalR: f < 1 ? 60 : 25 }))
      .then(r => { R.pts = r?.pts?.length > 1 ? r.pts : null; R.key = k; R.sx = sx; R.sz = sz; }, () => { R.pts = null; R.key = k; })
      .finally(() => { R.busy = false; R.t = performance.now(); });
  }
  function dist(P, x, z) { let b = Infinity; for (const q of P) b = min(b, hypot(q[0] - x, q[1] - z)); return b; }
  function marker(g, x, y, col, s) {
    g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(x, y); g.arc(x, y - s * 1.6, s, PI * .75, PI * .25); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y - s * 1.6, s * .4, 0, 7); g.fill();
  }
  // 미니맵: g(2D 문맥, 단위 변환), pt(x, z) -> 캔버스 [x, y], hR(원 반지름), st(플레이어 상태)
  function mini(g, pt, hR, st, { reserve, fit, compact, following, protect, textW, put } = {}) {
    const L = life(), P = L?.pin;
    if (!P || !Number.isFinite(P.x + P.z)) { R.pts = null; return; }
    const via = P.via && Number.isFinite(P.via.x + P.via.z) ? P.via : null;
    const t = via || P, px = st.pos.x, pz = st.pos.z;
    if (!following) replan(t, st);
    g.save();
    g.beginPath(); g.arc(hR, hR, hR - 2, 0, 7); g.clip();
    if (!following && R.pts && R.key === keyOf(t) && st.mode === 'walk') {
      // 지나온 앞부분은 빼고 플레이어 자리에서 그린다
      let i0 = 0, bd = Infinity;
      R.pts.forEach((q, i) => { const d = hypot(q[0] - px, q[1] - pz); if (d < bd) { bd = d; i0 = i; } });
      const pts = [[px, pz], ...R.pts.slice(i0 + 1)];
      protect?.(pts, 1);
      g.lineCap = g.lineJoin = 'round';
      for (const [w, c] of [[11, 'rgba(255,255,255,.9)'], [6, PIN]]) {
        g.strokeStyle = c; g.lineWidth = w; g.beginPath();
        pts.forEach((q, i) => { const [x, y] = pt(q[0], q[1]); i ? g.lineTo(x, y) : g.moveTo(x, y); });
        g.stroke();
      }
    }
    g.restore();
    // Place both symbols before fitting the distance captions. The shared
    // projection accounts for the car pointer below the centre of the map.
    function project(q, col, s) {
      const [x,y] = pt(q.x,q.z);
      let pin = reserve?.(x,y);
      if (!pin) {
        // Older clients that still have the previous map script in cache.
        const dx=x-hR, dy=y-hR, r=hypot(dx,dy), k=min(1,(hR-26)/(r||1));
        pin = { x:dx*k, y:dy*k, angle:atan2(dy,dx), off:k<1 };
      }
      return { q, col, s, x, y, pin };
    }
    const marks = [];
    if (via) marks.push(project(via, VIA, 10));
    marks.push(project(P, PIN, 12));
    g.save();
    for (const {q,col,s,x,y,pin} of marks) {
      const ex=hR+pin.x, ey=hR+pin.y;
      if (!pin.off) {
        if (hypot(ex-x,ey-y)>1) {
          g.strokeStyle = col; g.lineWidth = 4;
          g.beginPath(); g.moveTo(x,y); g.lineTo(ex,ey); g.stroke();
          g.fillStyle = col; g.beginPath(); g.arc(x,y,6,0,7); g.fill();
        }
        marker(g, ex, ey, col, s);
        continue;
      }
      g.save(); g.translate(ex, ey); g.rotate(pin.angle);
      g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(21, 0); g.lineTo(-14, -17); g.lineTo(-7, 0); g.lineTo(-14, 17); g.closePath(); g.stroke(); g.fill();
      g.restore();
      const m = hypot(q.x - px, q.z - pz), tx = m >= 1000 ? (m / 1000).toFixed(1) + 'km' : Math.round(m) + 'm';
      const size = compact ? 39 : 29;
      const font = 'bold '+size+'px system-ui,sans-serif'; // the map draws words off the page: a font set on its own canvas costs a restyle of the page
      if (!textW) { g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; }
      const w = (textW ? textW(tx,font) : g.measureText(tx).width)/2+6, h = size/2+6, a = atan2(pin.y,pin.x);
      for (const [r,offset] of [[142,0],[117,0],[143,.32],[143,-.32],[89,0],[124,.62],[124,-.62]]) {
        const lx=hR+r*Math.cos(a+offset), ly=hR+r*Math.sin(a+offset);
        if (fit && !fit(lx,ly,w,h)) continue;
        const ink = col === VIA ? '#9ce7ff' : '#97ffcd', edge = compact ? 10 : 8;
        if (put) put(g,tx,lx,ly,font,edge,'#102039',ink);
        else { g.lineWidth = edge; g.strokeStyle = '#102039'; g.strokeText(tx,lx,ly); g.fillStyle = ink; g.fillText(tx,lx,ly); }
        break;
      }
    }
    g.restore();
  }
  // 큰 지도(M): 같은 핀
  function big(g, X, Z) {
    const P = life()?.pin; if (!P || !Number.isFinite(P.x)) return;
    const s = 12;
    if (P.via) marker(g, X(P.via.x), Z(P.via.z), VIA, s * .8);
    marker(g, X(P.x), Z(P.z), PIN, s);
  }
  (globalThis.__miniLayers ||= []).push(mini);
  (globalThis.__mapLayers ||= []).push(big);
  return R;
}
