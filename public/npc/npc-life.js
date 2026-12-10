// 시민으로 살아보기 보조 (번들 밖 모듈, 살아보기를 시작할 때 src/npc/index.js가 불러옴)
//   자동 생활: 켜면 빙의한 시민이 하루 계획(routines.json)대로 스스로 움직인다.
//     가까운 곳(ap.walkR m 안)은 걸어서(가상 W 키, 카메라 방향을 목적지로), 막히면 그 자리로 이동.
//     먼 곳은 버스(1.5km 미만) 또는 지하철을 탄 것으로 치고 도착지로 옮긴 뒤 이동 시간만큼 시계를 앞당긴다.
//     사용자가 직접 방향키를 누르면 꺼진다.
//   생각 말풍선: 지금 활동, 다음 일정, 날씨, 가족, 친구 관계로 시민의 속마음을 12초마다 보여 준다.
// 문구와 수치: public/data/npc/life.json
const { atan2, hypot, PI, round, max } = Math;
const D = document, MV = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
const clk = h => `${~~h}:${String(round((h % 1) * 60) % 60).padStart(2, '0')}`;

export async function create({ g, ui, toast, find }) {
  const J = await fetch('data/npc/life.json').then(r => r.json()), A = J.ap, st = g.st, keys = g.keys;
  const box = D.createElement('div');
  box.id = 'npc-life';
  box.innerHTML = '<button type="button"></button><div class="th"></div>';
  box.style.cssText = 'position:fixed;left:50%;bottom:164px;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:6px;z-index:30;pointer-events:none;font:700 12px system-ui,sans-serif';
  const btn = box.firstChild, th = box.lastChild;
  btn.style.cssText = 'pointer-events:auto;padding:5px 12px;border-radius:99px;border:0;cursor:pointer;color:#fff;background:#6d28d9cc';
  th.style.cssText = 'max-width:min(420px,86vw);padding:8px 14px;border-radius:18px;color:#1f2937;background:#fffffff0;box-shadow:0 4px 14px #0003;opacity:0;transition:opacity .4s';
  D.body.append(box);
  let on = false, ours = false, last = null, stuck = 0, lp = null, tT = 0, tk = '', moved = '', pick = 0;
  const go = v => {
    on = v; btn.textContent = A.btn[+on];
    if (!on && ours) { keys.delete('KeyW'); ours = false; }
  };
  btn.onclick = () => { go(!on); toast?.(on ? fill(A.on, { 0: last?.n.displayName || '' }) : A.off); };
  // 사용자가 직접 움직이면 자동 생활을 끈다 (가상 W와 구분: isTrusted 키 입력만)
  const kd = e => { if (on && e.isTrusted && MV.includes(e.code)) { go(false); toast?.(A.off); } };
  addEventListener('keydown', kd, true);
  go(false);

  const think = c => {
    const { n, b, an, h, d, done, rain } = c, nx = n.plan.find(r => r[0] >= b[1]) || n.plan[0], rel = n.rel?.find(r => r[1] !== 'n');
    const v = { h: n.anchors.home.label, p: an.label, o: n.occupation, g: n.districtShort, t: clk(h), a: ui.ak[nx[2]] || nx[2], nt: clk(nx[0]), r: max(1, round(b[1] - h)), f: rel && find(rel[0])?.displayName || '이웃' };
    const C = J.c, pool = [];
    if (!done && d > 300 && h - b[0] > (b[1] - b[0]) * .4) pool.push(C.late, C.late);
    if (rain) pool.push(...C.rain);
    if (h >= 22 || h < 5) pool.push(...C.night);
    const fm = C.fam.find(([k]) => (n.family_type || '').includes(k)); if (fm) pool.push(fm[1]);
    pool.push(...(J.th[b[2] === 'home_rest' && (h >= 22 || h < 6) ? 'sleep' : b[2]] || J.th.home_rest));
    return fill(pool[pick++ % pool.length], v);
  };

  return {
    step(dt, c) {
      last = c;
      const { n, b, an, tx, tz, d, done } = c, k = b[0] + b[2];
      // 생각 말풍선: 12초마다, 또는 일과가 바뀌면 바로
      if ((tT -= dt) <= 0 || tk !== k) {
        if (tk !== k) pick = (n.uuid.charCodeAt(0) + ~~b[0]) % 7;
        tk = k; tT = 12; th.textContent = '💭 ' + think(c); th.style.opacity = 1;
      }
      if (!on || st.mode !== 'walk') { if (ours) { keys.delete('KeyW'); ours = false; } return; }
      if (done || d <= 30) { if (ours) { keys.delete('KeyW'); ours = false; } return; }
      if (d > A.walkR) {
        if (moved === k) return;
        moved = k;
        const bus = d < 1500, min = round(A.wait + d / 1000 * (bus ? A.busM : A.subM) * 60 / 25);
        if (ours) { keys.delete('KeyW'); ours = false; }
        c.adv(min); toast?.(fill(bus ? A.bus : A.sub, { 0: an.label, 1: min }));
        void g.teleport?.(tx, tz);
        return;
      }
      // 걸어가기: 카메라 방향을 목적지로 돌리고 W를 누른 것처럼 걷는다. 2초 동안 1m도 못 가면 목적지로 옮긴다.
      const p = st.pos, a = atan2(tx - p.x, tz - p.z);
      st.camYaw = a - PI; if (!ours) { keys.add('KeyW'); ours = true; }
      if ((stuck += dt) > 2) {
        if (lp && hypot(p.x - lp[0], p.z - lp[1]) < 1) { keys.delete('KeyW'); ours = false; void g.teleport?.(tx, tz); }
        lp = [p.x, p.z]; stuck = 0;
      }
    },
    end() { go(false); removeEventListener('keydown', kd, true); box.remove(); },
  };
}
