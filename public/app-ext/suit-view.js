// 슈트 1인칭의 AI 보조 화면 (번들 밖, flight-feel.js 가 처음 1인칭이 될 때 받는다).
// 화면의 값은 모두 지금 게임에서 읽는다: 속도와 자세는 st.flight, 건물은 충돌 자료, 날씨는 weather.liveData, 사람과 차는 거리에 그려진 것.
// 건물 높이는 자료에 추정이 섞여 있어 늘 '약'을 붙인다. 충돌 예측은 지금 속도로 곧장 갔을 때의 모형 추정이다.
// 그림자 돔 안에 둔다: 페이지의 :has() 규칙과 번역기가 매 프레임 바뀌는 숫자를 다시 살피지 않게.
const { min, max, abs, sin, cos, hypot, atan2, round, floor, PI } = Math, clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const WARN = { sec: 2.6, speed: 14, reach: 700 }; // 초, m/s, m
const WINDS = ['북풍', '북동풍', '동풍', '남동풍', '남풍', '남서풍', '서풍', '북서풍'];
export const windName = deg => WINDS[round(((+deg || 0) % 360 + 360) % 360 / 45) % 8];
export const metres = d => (d < 995 ? round(d / 5) * 5 + ' m' : (d / 1000).toFixed(d < 9950 ? 1 : 0) + ' km');

// 한 방향으로 곧장 나아갈 때 처음 닿는 곳. solid(x, z) 는 그 자리 건물 꼭대기(없으면 -Infinity), floor(x, z) 는 땅
export function trace(solid, ground, P, dx, dy, dz, far, out = {}) {
  let was = 0; out.d = Infinity; out.kind = '';
  for (let t = 3; t < far; t += 2.5 + t * .025) {
    const x = P.x + dx * t, y = P.y + dy * t, z = P.z + dz * t, g = ground(x, z), top = solid(x, z);
    if (y < top || y < g) {
      // 걸음 사이에서 닿은 자리를 반씩 좁힌다
      let a = was, b = t;
      for (let i = 0; i < 5; i++) { const m = (a + b) / 2, mx = P.x + dx * m, mz = P.z + dz * m, my = P.y + dy * m; if (my < solid(mx, mz) || my < ground(mx, mz)) b = m; else a = m; }
      out.d = b; out.x = P.x + dx * b; out.z = P.z + dz * b; out.y = P.y + dy * b;
      out.top = solid(P.x + dx * (b + .3), P.z + dz * (b + .3)); out.g = ground(out.x, out.z);
      out.kind = out.top > out.g + 1.5 && out.y < out.top + 1 ? 'wall' : 'ground';
      return out;
    }
    was = t;
  }
  return out;
}

// 앞이 막혔을 때 비켜 갈 쪽: 넘는 것이 빠르면 위, 아니면 더 트인 옆
export function way(solid, ground, P, vx, vy, vz, hit) {
  if (hit.kind === 'ground') return 'up';
  const s = hypot(vx, vz) || 1, climb = hit.top + 4 - P.y;
  if (climb < hit.d * .45) return 'up';
  const free = a => { const c = cos(a), n = sin(a), dx = (vx * c - vz * n) / s, dz = (vx * n + vz * c) / s; return min(trace(solid, ground, P, dx, 0, dz, 260).d, 260); };
  const right = max(free(.45), free(.8)), left = max(free(-.45), free(-.8));
  return max(left, right) < hit.d * 1.25 ? 'up' : right >= left ? 'right' : 'left';
}

// Every possible target lies in a vertical plane through the eye and its
// ground point. The component of the unit view direction normal to that
// plane cannot exceed sin(angle). Use angle as a conservative upper bound.
export function sightTarget(names, eye, fwd, ground) {
  const angle = .055, limit = angle * angle;
  const steep = fwd.x * fwd.x + fwd.z * fwd.z <= limit;
  let best = angle, target = null;
  for (const n of names) {
    const dx = n.x - eye.x, dz = n.z - eye.z;
    // Looking nearly straight up or down can include points behind the eye in plan.
    if (!steep && dx * fwd.x + dz * fwd.z < 0) continue;
    const cross = dx * fwd.z - dz * fwd.x;
    if (cross * cross > limit * (dx * dx + dz * dz)) continue;
    const height = n.h || 20, y = ground(n.x, n.z) + height * .6, dy = y - eye.y;
    const d = hypot(dx, dy, dz);
    if (d < 120 || height / d <= .012) continue;
    const a = Math.acos(clamp((dx * fwd.x + dy * fwd.y + dz * fwd.z) / d, -1, 1));
    if (a < best) {
      best = a;
      target = { x: n.x, y, z: n.z, d, tall: n.h, name: n.name };
    }
  }
  return target;
}

const CSS = `
:host{all:initial;position:fixed;inset:0;z-index:4;pointer-events:none;overflow:hidden;contain:strict;font-family:"Pretendard Variable",system-ui,sans-serif;color:#dff6ff;--c:#8fe6ff;--l:#8fe6ffb8}
:host([hidden]){display:none}
*{box-sizing:border-box}
.glass{position:absolute;inset:0;background:radial-gradient(ellipse 74% 82% at 50% 47%,#0000 62%,#04121c66 84%,#020a10d9 100%)}
.rim{position:absolute;inset:0;width:100%;height:100%;fill:none;stroke:#8fe6ff40;stroke-width:1.5}
.b{position:absolute;text-shadow:0 0 3px #02131d,0 1px 5px #02131dcc}
.sky{left:50%;top:47%;width:0;height:0}
.clip{position:absolute;left:-170px;top:-150px;width:340px;height:300px;overflow:hidden;-webkit-mask:linear-gradient(#0000,#000 22%,#000 78%,#0000);mask:linear-gradient(#0000,#000 22%,#000 78%,#0000)}
.roll,.pitch{position:absolute;left:170px;top:150px;width:0;height:0;will-change:transform}
.pitch{left:0;top:0}
.r{position:absolute;left:-92px;width:184px;height:9px;margin-top:-1px;border:solid var(--l);border-width:1.5px 0 0;opacity:.8;filter:drop-shadow(0 0 2px #02131d)}
.r::before{content:"";position:absolute;left:58px;right:58px;top:-3px;height:5px;background:#0000}
.r i{position:absolute;top:-8px;font:600 11px/14px ui-monospace,Menlo,monospace;font-style:normal;color:var(--c)}
.r i:first-child{right:calc(100% + 5px)}.r i:last-child{left:calc(100% + 5px)}
.r.h{left:-160px;width:320px;opacity:1;border-color:#dff6ff}
.r.n{border-style:dashed}
.aim{left:50%;top:50%;width:26px;height:26px;margin:-13px;border:1.5px solid #dff6ffcc;border-radius:50%;opacity:.85}
.aim::before{content:"";position:absolute;left:50%;top:50%;width:3px;height:3px;margin:-1.5px;border-radius:50%;background:#fff}
.go{left:0;top:0;width:18px;height:18px;margin:-9px;border:2px solid #9dffc4;border-radius:50%;will-change:transform}
.go::before,.go::after{content:"";position:absolute;top:6px;width:10px;height:2px;background:#9dffc4}
.go::before{right:100%}.go::after{left:100%}
.tape{left:50%;top:22px;width:300px;height:36px;margin-left:-150px;overflow:hidden;-webkit-mask:linear-gradient(90deg,#0000,#000 18%,#000 82%,#0000);mask:linear-gradient(90deg,#0000,#000 18%,#000 82%,#0000)}
.strip{position:absolute;left:-210px;top:0;width:2160px;height:36px;will-change:transform;background:repeating-linear-gradient(90deg,var(--l) 0 1.5px,#0000 1.5px 40px) -.75px 0/100% 7px no-repeat}
.strip i{position:absolute;top:11px;width:40px;margin-left:-20px;text-align:center;font:700 13px/16px system-ui;font-style:normal}
.strip i.m{font-size:11px;font-weight:600;color:var(--c)}
.head{left:50%;top:32px;width:44px;margin-left:-22px;border-radius:4px;background:#04161ff2;text-align:center;font:700 13px/20px ui-monospace,Menlo,monospace;color:#fff}
.head::before{content:"";position:absolute;left:50%;top:-7px;margin-left:-5px;border:5px solid #0000;border-top:0;border-bottom-color:#fff}
.val{top:47%;margin-top:-42px;padding:4px 10px 5px;border-radius:8px;background:#04161fb3;font-variant-numeric:tabular-nums}
.val b{display:block;font-size:34px;line-height:36px;font-weight:800;letter-spacing:-.03em;color:#fff}
.val s{display:block;text-decoration:none;font-size:12px;line-height:17px;font-weight:600;white-space:nowrap}
.val s.t{color:var(--c)}
.v{right:calc(50% + 200px);text-align:right}.a{left:calc(50% + 200px)}
.lock{left:0;top:0;width:54px;height:54px;margin:-27px;will-change:transform;opacity:0;transition:opacity .15s}
.lock.on{opacity:1}
.lock::before,.lock::after,.box::before,.box::after{content:"";position:absolute;inset:0;border:2px solid #ffd98a;clip-path:polygon(0 0,28% 0,28% 100%,0 100%,0 72%,100% 72%,100% 100%,72% 100%,72% 0,100% 0,100% 28%,0 28%)}
.lock::after,.box::after{display:none}
.card{left:50%;top:calc(50% + 74px);transform:translateX(-50%);max-width:min(340px,80vw);text-align:center;font-size:12.5px;line-height:18px;font-weight:600;opacity:0;transition:opacity .15s;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.card.on{opacity:1}
.card b{display:block;font-size:15px;line-height:20px;color:#ffe6b3;overflow:hidden;text-overflow:ellipsis}
.box{left:0;top:0;width:20px;height:28px;margin:-14px -10px;will-change:transform;opacity:0}
.box.on{opacity:.95}
.box::before{border-width:1.5px;border-color:#9dffc4}
.box.car::before{border-color:#8fe6ff}
.box span{position:absolute;left:calc(100% + 5px);top:0;font:600 11px/13px system-ui;white-space:nowrap}
.dest{left:0;top:0;width:14px;height:14px;margin:-7px;will-change:transform;opacity:0}
.dest.on{opacity:1}
.dest::before{content:"";position:absolute;inset:0;border:2px solid #ff9d6b;background:#ff9d6b55;transform:rotate(45deg)}
.dest span{position:absolute;left:50%;top:20px;transform:translateX(-50%);font:700 12px/15px system-ui;color:#ffd3bb;white-space:nowrap}
.say{left:50%;bottom:58px;transform:translateX(-50%);display:flex;align-items:center;gap:10px;max-width:min(540px,calc(100vw - 32px));padding:7px 15px 7px 12px;border-radius:10px;background:#04161fc7;border:1px solid #8fe6ff4d;font-size:14px;line-height:20px;font-weight:600;word-break:keep-all;color:#eefaff;opacity:0;transition:opacity .25s}
.say.on{opacity:1}
.say em{flex:none;display:flex;align-items:center;gap:2px;height:16px;font-style:normal}
.say em i{width:2.5px;height:5px;border-radius:2px;background:var(--c)}
.say.on em i{animation:w .5s ease-in-out 5 alternate}
.say em i:nth-child(2){animation-delay:.12s!important;height:9px}.say em i:nth-child(3){animation-delay:.24s!important}
@keyframes w{to{height:15px}}
.warn{left:50%;bottom:58px;transform:translateX(-50%);display:flex;gap:9px;align-items:center;padding:6px 15px;border-radius:8px;background:#b3141ee0;color:#fff;font-size:15px;line-height:22px;font-weight:800;white-space:nowrap;opacity:0}
.warn.on{opacity:1;animation:p .32s ease-in-out infinite alternate}
.warn b{font-size:19px;line-height:22px}
@keyframes p{to{background:#ff3b46}}
.small .glass{background:radial-gradient(ellipse 92% 86% at 50% 48%,#0000 66%,#04121c59 88%,#020a10b3 100%)}
.small :is(.tape,.head,.v){display:none}
.small .clip{transform:scale(.72)}
.small .val b{font-size:24px;line-height:27px}
.small .val s{font-size:11.5px;line-height:15px}
.small .a{left:auto;right:8px;padding:3px 7px 4px;text-align:right;margin-top:-56px}
.small .say{font-size:13px;line-height:18px;padding:6px 12px 6px 10px}
.port .say{bottom:auto;top:calc(50% + 116px);left:12px;transform:none;max-width:calc(100vw - 104px)}
.port .card{top:calc(50% + 46px);max-width:calc(100vw - 150px)}
.land .say{bottom:auto;top:66px;max-width:min(340px,calc(100vw - 430px))}
.land .card{top:calc(50% + 40px)}
.port .warn{bottom:auto;top:calc(50% + 116px);left:12px;transform:none;font-size:14px}
.land .warn{bottom:auto;top:66px;font-size:13.5px}
.warn.on+.say{opacity:0}
.land .a{right:auto;left:calc(50% + 128px);text-align:left}
@media (prefers-reduced-motion:reduce){.warn.on,.say.on em i{animation:none}}
`;

const HTML = `<div class="glass"></div><svg class="rim" preserveAspectRatio="none" viewBox="0 0 100 100"><path vector-effect="non-scaling-stroke" d="M2 30Q0 50 3 72Q6 90 22 97M98 30Q100 50 97 72Q94 90 78 97"/></svg>
<div class="b tape"><div class="strip"></div></div><div class="b head"></div>
<div class="b sky"><div class="clip"><div class="roll"><div class="pitch"></div></div></div></div>
<div class="b aim"></div><div class="b go"></div><div class="b lock"></div><div class="b card"><b></b><span></span></div><div class="b dest"><span></span></div>
<div class="b val v"><s class="t"></s><b></b><s></s></div><div class="b val a"><s class="t"></s><b></b><s></s></div>
<div class="b warn"><b></b><span></span></div><div class="b say"><em><i></i><i></i><i></i></em><span></span></div>`;

export function createSuitView(THREE, { D = globalThis.document, G = () => globalThis.__game } = {}) {
  const host = D.createElement('div'), root = host.attachShadow({ mode: 'open' }), v = new THREE.Vector3(), eul = new THREE.Euler(0, 0, 0, 'YXZ'), fwd = new THREE.Vector3();
  host.id = 'suit-view'; host.setAttribute('aria-hidden', 'true'); host.hidden = true;
  // 큰 화면에서는 가운데 숫자가 속도를 보여 주므로 구석의 속도는 쉰다. 창이나 지도가 열리면 보조 화면이 비킨다
  D.head?.append(Object.assign(D.createElement('style'), { textContent: 'body.suit-eye :is(#speed,#cross){visibility:hidden}body:is(.ui-modal,.map-open) #suit-view{visibility:hidden}' }));
  root.innerHTML = `<style>${CSS}</style><div class="all">${HTML}</div>`; D.body.append(host);
  const $ = s => root.querySelector(s), all = $('.all'), tr = s => globalThis.__i18n?.tr?.(s) ?? s, place = s => globalThis.__i18n?.place?.(s) ?? s;
  const fill = (s, o) => tr(s).replace(/\{(\w+)\}/g, (m, k) => o[k] ?? m);
  const write = (el, t) => { if (el._t !== t) el.textContent = el._t = t; }, cls = (el, c, on) => { if (el['_' + c] !== on) el.classList.toggle(c, el['_' + c] = on); };
  const put = (el, x, y, more = '') => { el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)${more}`; };
  const e = Object.fromEntries(['strip', 'head', 'roll', 'pitch', 'go', 'lock', 'card', 'dest', 'v', 'a', 'warn', 'say'].map(k => [k, $('.' + k)]));
  const [vT, vN, vS] = e.v.children, [aT, aN, aS] = e.a.children, [cN, cS] = e.card.children, [wI, wS] = e.warn.children, sayS = e.say.lastElementChild, destS = e.dest.firstChild;
  // 방위 띠: 6 px 이 1도, 한 바퀴 반을 그려 끊김 없이 돈다
  for (let a = -90; a <= 450; a += 15) { const d = (a + 360) % 360, i = D.createElement('i'), n = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][d / 45]; i.textContent = n || d; if (!n) i.className = 'm'; i.style.left = (a + 90) * 4 + 'px'; if (n || d % 30 === 0) e.strip.append(i); }
  const rungs = []; for (let a = -80; a <= 80; a += 10) { const r = D.createElement('div'); r.className = 'r' + (a ? a < 0 ? ' n' : '' : ' h'); if (a) r.innerHTML = `<i>${a}</i><i>${a}</i>`; e.pitch.append(r); rungs.push([r, a]); }
  const boxes = Array.from({ length: 8 }, () => { const b = D.createElement('div'); b.className = 'b box'; b.append(D.createElement('span')); all.append(b); return { b, s: b.firstChild, o: null, get: null }; });
  let W = 1, H = 1, small = false, shown = 0, scanT = 0, textT = 0, lookT = 0, gap = 0, pxDeg = 0, target = null, risk = null, text = '', until = 0, clock = 0, wasPlace = '', namesAt = null, names = [], said = {}, seenAt = -99, lastDest = null, near = false, wet = false, zones = [];
  const seen = {}, ahead = {};
  function size() {
    W = innerWidth; H = innerHeight; const touch = D.body.classList.contains('mb-touch'); small = touch || W < 900 || H < 500;
    // 장소 이름표가 피해 갈 자리: 가운데와 크기 (app-ext/place-label-layout.js)
    const Y = H * .47, zone = (x, y, w, h) => ({ x, y, w, h });
    zones = !small ? [zone(W / 2 - 255, Y - 4, 120, 86), zone(W / 2 + 255, Y - 4, 120, 86), zone(W / 2, H / 2 + 20, 340, 290), zone(W / 2, H - 76, 540, 44)]
      : W > H ? [zone(W / 2 + 180, Y - 24, 110, 66), zone(W / 2, H / 2 + 5, 250, 190), zone(W / 2, 90, 340, 56), zone(90, 154, 180, 34)]
      : [zone(W - 52, Y - 24, 104, 66), zone(W / 2, H / 2 + 5, W - 150, 200), zone(W / 2 - 40, H / 2 + 140, W - 92, 56)];
    all.className = 'all' + (small ? ' small' + (W > H ? ' land' : ' port') : ''); pxDeg = 0; D.body.classList.toggle('suit-eye', !small); const S = G()?.scene; if (S) S.userData.hud = zones;
  }
  globalThis.addEventListener?.('resize', size);

  function say(t, sec = 5) { text = t; until = clock + sec; write(sayS, t); cls(e.say, 'on', true); }
  const quiet = () => clock > until + 1.2;

  // 이름을 아는 건물과 명소: 600 m 움직일 때마다 6 km 안의 것만 추린다
  function known(P) {
    if (namesAt && hypot(P.x - namesAt.x, P.z - namesAt.z) < 600) return names;
    const g = G(), m = new Map(), add = (x, z, h, name) => { if (name && hypot(x - P.x, z - P.z) < 6600 && !m.has(name)) m.set(name, { x, z, h, name }); };
    namesAt = { x: P.x, z: P.z };
    for (const q of g.landmarks?.entries || []) if (!q.annex) add(q.x, q.z, q.h || 0, q.name);
    for (const [x, z, h, name] of g.manifest?.namedBuildings || []) add(x, z, h, name);
    for (const p of g.map?.places || []) if (!/^(station|gu|place|peak)$/.test(p.kind)) add(p.x, p.z, p.h || 0, p.name);
    return names = [...m.values()];
  }
  const nameAt = (x, z, P) => { let b = null, bd = 34; for (const n of known(P)) { const d = hypot(n.x - x, n.z - z); if (d < bd) { bd = d; b = n; } } return b; };

  // 1초에 여섯 번: 바라보는 것, 앞길, 아래 거리
  function scan(camera, st, coll) {
    const g = G(), P = st.pos, eye = camera.position, f = st.flight, vel = st.flyVel, s = vel.length(), keep = coll?.lastRoof;
    const solid = (x, z) => { const r = coll?.roofAt ? coll.roofAt(x, z, 1e5) : -Infinity; return r > -1e8 ? r : -Infinity; }, ground = g.heightAt || (() => 0);
    camera.getWorldDirection(fwd);
    target = null;
    if (trace(solid, ground, eye, fwd.x, fwd.y, fwd.z, WARN.reach, seen).kind === 'wall') {
      const n = nameAt(seen.x, seen.z, P); target = { x: seen.x, y: seen.y, z: seen.z, d: seen.d, tall: seen.top - seen.g, name: n?.name };
    } else if (!(seen.d < 250)) {
      // 멀리 있는 명소: 화면 가운데에서 3도 안이고 눈에 띄는 크기(약 0.7도)인 것
      target = sightTarget(known(P), eye, fwd, ground);
    }
    risk = null;
    if (s > WARN.speed) {
      const h = trace(solid, ground, { x: P.x, y: P.y + .9, z: P.z }, vel.x / s, vel.y / s, vel.z / s, min(WARN.reach, s * WARN.sec), ahead);
      if (h.kind && !(h.kind === 'ground' && vel.y > -9)) risk = { sec: h.d / s, d: h.d, way: way(solid, ground, P, vel.x, vel.y, vel.z, h), kind: h.kind };
    }
    if (coll) coll.lastRoof = keep;
    // 낮고 느릴 때만 거리의 사람과 차를 짚는다
    const list = []; near = f.h < 90 && s < 45; let men = 0, cars = 0;
    if (near) {
      const npc = typeof g.npc === 'function' ? g.npc() : g.npc, pick = (o, x, y, z, car) => { const d = hypot(x - eye.x, y - eye.y, z - eye.z); if (!(d < 130)) return; car ? cars++ : men++; if ((x - eye.x) * fwd.x + (y - eye.y) * fwd.y + (z - eye.z) * fwd.z > d * .55) list.push({ o, d: car ? d * 1.6 : d, car }); };
      for (const l of [npc?.active, npc?.crowd]) for (const o of l || []) if (Number.isFinite(o?.x + o?.y + o?.z)) pick(o, o.x, o.y, o.z, false);
      for (const a of g.traffic?.agents || []) if (a.active && a.motion) pick(a, a.motion[4], a.motion[5], a.motion[6], true);
      list.sort((a, b) => a.d - b.d);
    }
    boxes.forEach((b, i) => { const q = small && i > 4 ? null : list[i]; b.o = q?.o || null; b.car = !!q?.car; cls(b.b, 'car', b.car); const n = q && !q.car && q.d < 60 && i < 3 && q.o.npc?.displayName; write(b.s, n ? globalThis.__i18n?.person?.(n) ?? n : ''); });
    talk(g, st, men, cars);
  }

  // 보조의 말. 같은 말은 되풀이하지 않고, 한 줄이 끝난 뒤에만 다음 말을 한다
  function once(k, t, sec) { if (said[k]) return false; said[k] = 1; say(t, sec); return true; }
  function talk(g, st, men, cars) {
    const f = st.flight, L = g.weather?.liveData, d = g.map?.dest, here = (g.place?.() || []).filter(Boolean);
    if (d && d !== lastDest) { lastDest = d; const m = hypot(d.x - st.pos.x, d.z - st.pos.z); return say(fill('목적지까지 {d}입니다. 주황색 표시를 따라가세요.', { d: metres(m) }), 5); }
    if (!d) lastDest = null;
    if (!quiet()) return;
    if (!said.hi) { const w = Number.isFinite(L?.tempC) && L.windSpeedMs != null; return void once('hi', w ? fill('보조 화면을 켰습니다. 기온 {t}도, {w} 초속 {v}미터입니다.', { t: round(L.tempC), w: tr(windName(L.windDirDeg)), v: round(L.windSpeedMs) }) : tr('보조 화면을 켰습니다.'), 5); }
    if (f.wet && f.h < 25 && !wet) { wet = true; return say(tr('아래는 물입니다. 천천히 내려가면 물에 들어갑니다.'), 4); }
    if (!f.wet) wet = false;
    const p = here.join('|');
    if (p && p !== wasPlace) { const first = !wasPlace; wasPlace = p; if (!first || said.key) return say(fill('지금 {p} 상공입니다.', { p: here.map(place).join(', ') }), 3.5); }
    if (!said.key) return void once('key', tr(D.body.classList.contains('mb-touch') ? '두 손가락을 모으면 뒤에서 보는 화면으로 돌아갑니다.' : 'V 키를 누르거나 휠을 뒤로 돌리면 뒤에서 보는 화면으로 돌아갑니다.'), 5);
    if (f.h > 1200 && once('mach', tr('고도 1200미터를 넘었습니다. 마하 3까지 낼 수 있습니다.'), 4)) return;
    if (men + cars > 5 && clock - seenAt > 40) { seenAt = clock; say(fill('가까운 거리에 사람 {n}명, 차 {m}대가 보입니다.', { n: men, m: cars }), 4); }
  }

  const spot = (camera, x, y, z) => { v.set(x, y, z).applyMatrix4(camera.matrixWorldInverse); const back = v.z > -.5; v.applyMatrix4(camera.projectionMatrix); v.x = (1 + v.x) * W / 2; v.y = (1 - v.y) * H / 2; return !back; };
  const inside = m => v.x > m && v.x < W - m && v.y > m && v.y < H - m;

  function numbers(st) {
    const f = st.flight, s = st.flyVel.length(), kmh = s * 3.6, G0 = hypot(f.acc.x, f.acc.y + 9.81, f.acc.z) / 9.81, mach = s / 340, d = G().map?.dest;
    write(vT, tr('속도')); write(vN, String(round(kmh))); write(vS, 'km/h' + (mach >= .5 ? ', M ' + mach.toFixed(1) : '') + (G0 > 1.6 ? `, ${G0.toFixed(1)} G` : ''));
    write(aT, tr('고도')); write(aN, f.h < 999.5 ? String(round(max(0, f.h))) : (f.h / 1000).toFixed(1)); write(aS, (f.h < 999.5 ? 'm' : 'km') + (abs(st.flyVel.y) > 1.5 ? (st.flyVel.y > 0 ? ' ▲ ' : ' ▼ ') + round(abs(st.flyVel.y)) + ' m/s' : ''));
    if (target) {
      const sec = s > 8 && target.d / s < 600 ? round(target.d / s) : 0;
      write(cN, target.name ? place(target.name) : tr('이름 모를 건물'));
      write(cS, [metres(target.d), target.tall > 2 && fill('높이 약 {h} m', { h: round(target.tall) }), sec && fill('{n}초 거리', { n: sec })].filter(Boolean).join(', '));
    }
    if (d) { const m = hypot(d.x - st.pos.x, d.z - st.pos.z), sec = s > 8 ? round(m / s) : 0; write(destS, [metres(m), sec && sec < 3600 && (sec < 60 ? fill('{n}초', { n: sec }) : fill('{m}분 {n}초', { m: floor(sec / 60), n: sec % 60 }))].filter(Boolean).join(', ')); }
    if (risk) { write(wI, risk.way === 'up' ? '▲' : risk.way === 'left' ? '◀' : '▶'); write(wS, fill(risk.kind === 'ground' ? '지면까지 {n}초, 기수를 올리세요' : risk.way === 'up' ? '충돌까지 {n}초, 위로' : risk.way === 'left' ? '충돌까지 {n}초, 왼쪽으로' : '충돌까지 {n}초, 오른쪽으로', { n: risk.sec.toFixed(1) })); }
  }

  return {
    host, get text() { return text; }, get target() { return target; }, get risk() { return risk; }, say,
    hide() { if (!shown) return; shown = 0; host.hidden = true; D.body.classList.remove('suit-eye'); const S = G()?.scene; if (S) S.userData.hud = null; risk = target = null; },
    // 카메라가 자리를 잡은 뒤 프레임마다. k: 1인칭으로 들어온 정도 0 ~ 1
    draw(camera, st, dt, k, coll) {
      if (k < .5) return this.hide();
      if (!shown) { size(); host.hidden = false; scanT = textT = 0; said.hi = 0; until = clock - 9; }
      const o = round(clamp(k * 2 - 1) * 20) / 20; if (o !== shown) host.style.opacity = shown = o || .01;
      clock += dt; if ((gap += dt) > 2) { gap = 0; if (W !== innerWidth || H !== innerHeight || small !== (D.body.classList.contains('mb-touch') || W < 900 || H < 500)) size(); }
      camera.updateMatrixWorld();
      if ((scanT -= dt) <= 0) { scanT = .16; scan(camera, st, coll); }
      if ((textT -= dt) <= 0) { textT = .1; numbers(st); if (clock > until) cls(e.say, 'on', false); }
      // 수평선과 자세: 카메라의 실제 방향에서
      eul.setFromQuaternion(camera.quaternion);
      const focal = H / 2 * camera.projectionMatrix.elements[5], px = round(focal * PI / 18) / 10 * (small ? 1 / .72 : 1), pit = eul.x * 180 / PI, yaw = ((-eul.y * 180 / PI) % 360 + 360) % 360;
      if (px !== pxDeg) { pxDeg = px; for (const [r, a] of rungs) r.style.top = -a * px + 'px'; }
      e.roll.style.transform = `rotate(${(eul.z * 180 / PI).toFixed(2)}deg)`; put(e.pitch, 0, pit * px);
      if (!small) { put(e.strip, -yaw * 4, 0); if ((lookT -= dt) <= 0) { lookT = .1; write(e.head, String(round(yaw) % 360).padStart(3, '0')); } }
      const V = st.flyVel, go = V.lengthSq() > 9 && spot(camera, camera.position.x + V.x * 9, camera.position.y + V.y * 9, camera.position.z + V.z * 9) && inside(20);
      if (go) put(e.go, v.x, v.y); if (e.go._o !== go) e.go.style.opacity = (e.go._o = go) ? 1 : 0;
      const t = target && spot(camera, target.x, target.y, target.z) && inside(30); if (t) put(e.lock, v.x, v.y); cls(e.lock, 'on', !!t); cls(e.card, 'on', !!t);
      const d = G().map?.dest; cls(e.dest, 'on', !!d);
      if (d) {
        const ok = spot(camera, d.x, (G().heightAt?.(d.x, d.z) || 0) + 12, d.z), m = small ? 64 : 120; let x = v.x, y = v.y;
        if (!ok) { x = W - x; y = H; } // 뒤에 있으면 돌아볼 쪽 가장자리에
        put(e.dest, clamp(x, m, W - m), clamp(y, m + 40, H - m - 60));
      }
      for (const b of boxes) {
        const q = b.o, c = b.car, on = !!q && (c ? q.active : true) && spot(camera, c ? q.motion[4] : q.x, (c ? q.motion[5] : q.y) + .8, c ? q.motion[6] : q.z) && inside(24);
        cls(b.b, 'on', on); if (!on) continue;
        const dist = hypot((c ? q.motion[4] : q.x) - camera.position.x, (c ? q.motion[6] : q.z) - camera.position.z, (c ? q.motion[5] : q.y) - camera.position.y);
        const z = clamp((c ? 2.6 : 2.1) * focal / max(4, dist) / 28, .5, 3); b.b.firstChild.style.scale = 1 / z; put(b.b, v.x, v.y, ` scale(${z.toFixed(2)})`);
      }
      cls(e.warn, 'on', !!risk);
    },
    dispose() { this.hide(); globalThis.removeEventListener?.('resize', size); host.remove(); D.body.classList.remove('suit-eye'); },
  };
}
