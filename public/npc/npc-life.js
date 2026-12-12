// 시민으로 살아보기 보조 (번들 밖 모듈, 살아보기를 시작할 때 src/npc/index.js가 불러옴)
//   자동 생활: 켜면 빙의한 시민이 하루 계획(routines.json)대로 스스로 움직인다.
//     가까운 곳(ap.walkR m 안)은 걸어서(가상 W 키, 카메라 방향을 목적지로), 막히면 그 자리로 이동.
//     먼 곳은 버스(1.5km 미만) 또는 지하철을 탄 것으로 치고 도착지로 옮긴 뒤 이동 시간만큼 시계를 앞당긴다.
//     도착한 뒤에는 근처를 돌아다니다 쉬기를 되풀이한다. 사용자가 직접 방향키를 누르거나 폰 조이스틱을 잡으면 꺼진다.
//   생각 말풍선: 지금 활동, 다음 일정, 날씨, 가족, 친구 관계로 시민의 속마음을 30초마다 3초 동안 보여 준다.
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
  // 자동 생활 버튼은 왼쪽 아래 구석, 기분 표시(#life-pill) 위에 작게 둔다 (가운데 말풍선과 따로). z 7: 큰 지도(#bigmap z 8) 위로 비치지 않게
  btn.id = 'npc-life-btn';
  btn.style.cssText = 'position:fixed;left:12px;bottom:176px;z-index:7;pointer-events:auto;padding:4px 10px;border-radius:99px;border:0;cursor:pointer;color:#fff;background:#6d28d9b3;font:700 11px system-ui,sans-serif;box-shadow:0 3px 10px #0004';
  th.style.cssText = 'max-width:min(420px,86vw);padding:8px 14px;border-radius:18px;color:#1f2937;background:#fffffff0;box-shadow:0 4px 14px #0003;opacity:0;transition:opacity .4s';
  D.body.append(box, btn);
  const bs = D.createElement('style'); bs.textContent = 'body.mb-touch #npc-life-btn{left:8px!important;bottom:calc(env(safe-area-inset-bottom,0px) + 244px)!important}body.mb-touch.mb-land #npc-life-btn{bottom:calc(env(safe-area-inset-bottom,0px) + 194px)!important}body.photo-mode #npc-life-btn{display:none}'; D.head.append(bs);
  let on = false, ours = false, last = null, stuck = 0, lp = null, wp = null, rest = 0, hT = 0, tT = 0, tk = '', moved = '', pick = 0;
  const go = v => {
    on = v; btn.textContent = A.btn[+on];
    if (!on && ours) { keys.delete('KeyW'); ours = false; }
  };
  btn.onclick = () => { go(!on); toast?.(on ? fill(A.on, { 0: last?.n.displayName || '' }) : A.off); };
  // 사용자가 직접 움직이면 자동 생활을 끈다 (가상 W와 구분: isTrusted 키 입력만)
  const kd = e => { if (on && e.isTrusted && MV.includes(e.code)) { go(false); toast?.(A.off); } };
  // 폰: 조이스틱은 키 입력을 만들지 않으므로 왼쪽 조이스틱을 잡는 순간 끈다
  const pd = e => { if (on && e.target?.closest?.('#mb-stickzone,#mb-stick')) { go(false); toast?.(A.off); } };
  addEventListener('keydown', kd, true); addEventListener('pointerdown', pd, true);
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
      // 생각 말풍선: 30초마다, 또는 일과가 바뀌면 바로. 3초 뒤 사라진다
      if ((tT -= dt) <= 0 || tk !== k) {
        if (tk !== k) pick = (n.uuid.charCodeAt(0) + ~~b[0]) % 7;
        tk = k; tT = 30; th.textContent = '💭 ' + think(c); th.style.opacity = 1; hT = 3;
      }
      if (hT > 0 && (hT -= dt) <= 0) th.style.opacity = 0; // 3초만 보이고 사라진다
      if (!on || st.mode !== 'walk') { if (ours) { keys.delete('KeyW'); ours = false; } return; }
      const p = st.pos, walk = (x, z) => { st.camYaw = atan2(x - p.x, z - p.z) - PI; if (!ours) { keys.add('KeyW'); ours = true; } }, halt = () => { if (ours) { keys.delete('KeyW'); ours = false; } };
      // 도착한 뒤에는 그 자리 근처(ap.wanR m)를 천천히 돌아다니며 쉬기를 되풀이한다 (가만히 서 있지 않게). 막히면 다른 곳을 고른다.
      if (done || d <= 30) {
        if (!wp) { halt(); if ((rest -= dt) <= 0) { const r = 6 + Math.random() * (A.wanR || 30), t = Math.random() * PI * 2; wp = [tx + Math.sin(t) * r, tz + Math.cos(t) * r]; lp = [p.x, p.z]; stuck = 0; } return; }
        if (hypot(wp[0] - p.x, wp[1] - p.z) < 2) { wp = null; rest = 3 + Math.random() * 7; halt(); return; }
        walk(wp[0], wp[1]);
        if ((stuck += dt) > 2) { if (hypot(p.x - lp[0], p.z - lp[1]) < .6) { wp = null; rest = .5; halt(); } lp = [p.x, p.z]; stuck = 0; }
        return;
      }
      wp = null;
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
      walk(tx, tz);
      if ((stuck += dt) > 2) {
        if (lp && hypot(p.x - lp[0], p.z - lp[1]) < 1) { keys.delete('KeyW'); ours = false; void g.teleport?.(tx, tz); }
        lp = [p.x, p.z]; stuck = 0;
      }
    },
    end() { go(false); removeEventListener('keydown', kd, true); removeEventListener('pointerdown', pd, true); box.remove(); btn.remove(); bs.remove(); },
  };
}
