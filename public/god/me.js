// 나의 성향 리포트와 나의 분신 (docs/STORY.md 깃든 하루).
// 깃든 하루 장면(public/god/vignette.js)에서 고른 선택이 window.__god.s.p {w 다정, r 나를 돌봄, a 활기, o 지켜봄}로 쌓인다.
// 놀이용 분류이며 심리 검사가 아니다. 리포트는 그 횟수와 남긴 흔적을 보여 주고, 분신은 그 성향대로 지금 자리에서 지내는 NPC 하나다.
// 번들 밖 모듈. 리포트를 열거나, 분신이 있을 때만 불러온다. 분신은 600m 안에 있을 때만 장면에 넣고, 보일 때만(onBeforeRender) 움직인다.
const D = document;
const god = () => window.__god || { s: {}, sv() {} }, G = () => window.__game;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const tr = s => window.__i18n?.tr?.(s) ?? s;
const day = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);

// [키, 이름, 아이콘, 색]
const AX = [['w', '다정', '💗', '#f472b6'], ['r', '나를 돌봄', '🍵', '#2dd4bf'], ['a', '활기', '⚡', '#fb923c'], ['o', '지켜봄', '👀', '#94a3b8']];
const PF = { w: '다정한 편', r: '나를 돌보는 편', a: '활기찬 편', o: '지켜보는 편' };
const DESC = {
  w: '고를 때마다 옆 사람을 먼저 챙겼습니다. 이웃의 짐을 들고, 먼저 말을 걸고, 작은 선물을 건네는 쪽이었습니다.',
  r: '깃든 사람의 몸과 마음을 먼저 살폈습니다. 쉬어 가고, 맛있는 것을 먹고, 책을 펴는 쪽이었습니다.',
  a: '하루에 힘을 불어넣는 쪽을 골랐습니다. 몸을 움직이고, 노래하고, 사진을 찍으며 하루를 밀고 나갔습니다.',
  o: '되도록 손대지 않고 지켜보았습니다. 이 세상이 스스로 흘러가는 모습을 보는 쪽이었습니다.',
};
// 분신이 혼잣말처럼 하는 한마디 (성향별)
const LINES = {
  w: ['오늘 누구 도와줄 사람 없나?', '이웃한테 인사부터 해야지', '안녕하세요! 좋은 하루 보내세요', '나는 당신의 복사본이에요. 당신처럼 사람들을 챙겨요'],
  r: ['잠깐 쉬었다 가도 괜찮아요', '따뜻한 차 한 잔 하고 싶다', '오늘은 천천히 걸어요', '나는 당신의 복사본이에요. 당신처럼 나를 먼저 돌봐요'],
  a: ['한 바퀴 더 뛰어 볼까!', '오늘 뭐 재밌는 거 없나?', '노래 한 곡 부르고 싶다', '나는 당신의 복사본이에요. 당신처럼 쉬지 않고 움직여요'],
  o: ['이 동네는 오늘도 잘 굴러가네', '저 사람은 어디 가는 걸까', '그냥 바라보는 것도 좋아요', '나는 당신의 복사본이에요. 당신처럼 조용히 지켜봐요'],
};

export function stats() {
  const p = { w: 0, r: 0, a: 0, o: 0, ...(god().s.p || {}) }, c = p.w + p.r + p.a + p.o;
  const ord = AX.map(a => a[0]).sort((x, y) => p[y] - p[x]);
  return { p, c, top: c ? ord[0] : 'o', second: c && p[ord[1]] ? ord[1] : null };
}

const CSS = `#god-me{position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:#05070bb3;font:500 13px/1.55 system-ui,-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;color:#e5e7eb}
#god-me .pn{width:min(430px,92vw);max-height:88vh;overflow:auto;padding:18px 18px 14px;border-radius:18px;background:linear-gradient(165deg,#221a35,#0e131c);border:1px solid #c4b5fd33;box-shadow:0 20px 60px #000a}
#god-me h3{margin:0;font-size:17px;color:#fff}#god-me .sb{font-size:11.5px;color:#94a3b8;margin-top:2px}
#god-me .tp{display:flex;gap:12px;align-items:center;margin:14px 0 4px;padding:12px;border-radius:14px;background:#ffffff0c}#god-me .tp i{font-style:normal;font-size:34px}#god-me .tp b{font-size:18px;color:#fde68a}
#god-me .ds{margin:8px 0 0;color:#e2e8f0}#god-me .bars{display:grid;gap:6px;margin:12px 0}#god-me .br{display:grid;grid-template-columns:92px 1fr 34px;gap:8px;align-items:center;font-size:12px}
#god-me .br div{height:8px;border-radius:5px;background:#ffffff14;overflow:hidden}#god-me .br div i{display:block;height:100%;border-radius:5px}#god-me .br small{text-align:right;color:#94a3b8}
#god-me h4{margin:12px 0 4px;font-size:12px;color:#c4b5fd}#god-me ul{margin:0;padding-left:18px;color:#cbd5e1;font-size:12px}#god-me .nt{font-size:11px;color:#64748b;margin-top:10px}
#god-me .bt{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}#god-me button{all:unset;cursor:pointer;padding:8px 12px;border-radius:10px;background:#ffffff14;color:#f8fafc;font-weight:700;font-size:12.5px}
#god-me button:hover{background:#ffffff26}#god-me button.y{background:#7c3aed}#god-me button.y:hover{background:#8b5cf6}#god-me label{display:flex;gap:6px;align-items:center;margin-top:10px;font-size:12px;color:#94a3b8;cursor:pointer}
#god-me-peek{position:fixed;right:14px;top:calc(46% + 120px);z-index:45;width:min(260px,40vw);padding:9px 11px;border-radius:12px;background:linear-gradient(165deg,#221a35e8,#0e131ceb);border:1px solid #fbbf2444;color:#e5e7eb;font:500 12px/1.45 system-ui,-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;opacity:0;transition:opacity .25s}
#god-me-peek.on{opacity:1}#god-me-peek small{color:#fbbf24;font-weight:800;font-size:10.5px}#god-me-peek b{color:#fff}#god-me-peek p{margin:2px 0 0;color:#94a3b8;font-size:11px}
#god-me-peek button{all:unset;cursor:pointer;margin-top:5px;padding:3px 9px;border-radius:8px;background:#7c3aed;color:#fff;font-weight:700;font-size:11.5px}
body.mb-touch #god-me-peek{right:calc(64px + var(--mb-r,0px));top:calc(92px + var(--mb-t,0px))}body.photo-mode #god-me-peek{display:none}`;
const style = () => { if (D.getElementById('god-me-css')) return; const s = D.createElement('style'); s.id = 'god-me-css'; s.textContent = CSS; D.head.appendChild(s); };

/** 선택이 몇 번 쌓일 때마다 오른쪽에 작게 뜨는 리포트 알림 (8초 뒤 저절로 닫힘) */
export function peek() {
  const { c, top } = stats(); style();
  D.getElementById('god-me-peek')?.remove();
  const el = D.createElement('div'); el.id = 'god-me-peek'; el.setAttribute('role', 'status');
  el.innerHTML = `<small>성향 리포트</small><div><span>지금까지</span> <b>${c}</b><span>번 골랐어요.</span> <b>${AX.find(a => a[0] === top)[2]} <span>${esc(PF[top])}</span></b></div>`
    + `<p>Esc 메뉴의 나의 권능에서 다시 볼 수 있어요</p><button type="button">리포트 보기</button>`;
  D.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on'));
  const t = setTimeout(() => { el.classList.remove('on'); setTimeout(() => el.remove(), 300); }, 8000);
  el.querySelector('button').onclick = () => { clearTimeout(t); el.remove(); report(); };
}

/** 나의 성향 리포트 창 */
export function report() {
  style(); D.getElementById('god-me')?.remove();
  const { p, c, top, second } = stats(), g = god(), tw = g.s.m;
  const tr8 = Object.values(g.s.t || {}).sort((x, y) => (x[0] < y[0] ? 1 : -1)).slice(0, 5);
  const el = D.createElement('div'); el.id = 'god-me'; el.setAttribute('role', 'dialog');
  const ax = AX.find(a => a[0] === top);
  el.innerHTML = `<div class="pn"><h3>🪞 나의 성향 리포트</h3><div class="sb"><span>깃든 하루에서 고른 선택</span> ${c}<span>번으로 본 당신</span></div>`
    + (c < 3 ? `<p class="ds">아직 고른 선택이 적어 성향을 말하기 이릅니다. 시민에게 깃들어 장면에서 세 번 이상 고르면 리포트가 채워집니다.</p>`
      : `<div class="tp"><i>${ax[2]}</i><div><b>${esc(PF[top])}</b>${second ? `<div class="sb"><span>두 번째로 많이 고른 쪽</span>: <span>${esc(PF[second])}</span></div>` : ''}</div></div><p class="ds">${esc(DESC[top])}</p>`)
    + `<div class="bars">${AX.map(([k, n, i, col]) => `<div class="br"><span>${i} ${esc(n)}</span><div><i style="width:${c ? Math.round(p[k] / c * 100) : 0}%;background:${col}"></i></div><small>${c ? Math.round(p[k] / c * 100) : 0}%</small></div>`).join('')}</div>`
    + (tr8.length ? `<h4>당신이 남긴 흔적</h4><ul translate="no">${tr8.map(t => `<li>${esc(t[1])}</li>`).join('')}</ul>` : '')
    + `<div class="bt"><button type="button" class="y" data-b="copy">${tw ? '🧍 분신을 지금 자리로 옮기기' : '🧍 나를 NPC로 복사하기'}</button>${tw ? '<button type="button" data-b="del">분신 지우기</button>' : ''}<button type="button" data-b="x">닫기</button></div>`
    + `<label><input type="checkbox" ${g.s.q !== 0 ? 'checked' : ''}> <span>깃든 하루 장면 질문 계속 받기</span></label>`
    + `<div class="nt">놀이용 분류이며 심리 검사가 아닙니다. 분신은 지금 서 있는 자리에 남아 당신의 성향대로 지내는 NPC입니다. 기록은 이 브라우저에만 남습니다.</div></div>`;
  D.body.appendChild(el);
  let open = true;
  D.exitPointerLock?.();
  G()?.ensureUi?.().then(u => u?.addBusy?.(() => open)).catch(() => {});
  const close = () => { if (!open) return; open = false; el.remove(); removeEventListener('keydown', kd, true); };
  const kd = e => { if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } };
  addEventListener('keydown', kd, true);
  el.onclick = e => {
    if (e.target === el) return close();
    const b = e.target.closest('[data-b]')?.dataset.b; if (!b) return;
    if (b === 'copy') { close(); place(); } else if (b === 'del') { close(); removeTwin(); } else close();
  };
  el.querySelector('input').onchange = e => { g.s.q = e.target.checked ? 1 : 0; g.sv(); };
}

// ---- 나의 분신: 플레이어 모습의 NPC 하나, 남겨 둔 자리 반경 8m 안을 성향대로 거닌다 ----
let tw = null, chk = 0;

/** 지금 서 있는 자리에 분신을 둔다 (이미 있으면 옮긴다) */
export function place() {
  const g = G(), s = god().s; if (!g?.st?.pos) return;
  const { top } = stats();
  s.m = { x: +g.st.pos.x.toFixed(1), z: +g.st.pos.z.toFixed(1), k: top, d: day() }; god().sv();
  dropTwin(); boot();
  flash('🧍 나의 분신이 이 자리에 생겼어요. 당신의 성향대로 이 근처에서 지냅니다');
}
export function removeTwin() { delete god().s.m; god().sv(); dropTwin(); clearInterval(chk); chk = 0; }
function flash(m) { style(); D.getElementById('god-me-peek')?.remove(); const el = D.createElement('div'); el.id = 'god-me-peek'; el.className = 'on'; el.setAttribute('role', 'status'); el.textContent = m; D.body.appendChild(el); setTimeout(() => el.remove(), 5000); }

function sprite(THREE, text, bg, s) {
  const c = D.createElement('canvas'), x = c.getContext('2d'), f = 'bold 28px Pretendard Variable,sans-serif';
  x.font = f; c.width = Math.ceil(x.measureText(text).width) + 24; c.height = 42; x.font = f;
  x.fillStyle = bg; x.beginPath(); x.roundRect ? x.roundRect(0, 0, c.width, 42, 10) : x.rect(0, 0, c.width, 42); x.fill();
  x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(text, 12, 22);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, sizeAttenuation: false, fog: false, alphaTest: .5 }));
  sp.scale.set(c.width * s, 42 * s, 1); sp.renderOrder = 5; return sp;
}
const dropSprite = sp => { if (!sp) return; sp.removeFromParent(); sp.material.map.dispose(); sp.material.dispose(); };
function dropTwin() {
  if (!tw) return;
  tw.root.removeFromParent(); dropSprite(tw.label); dropSprite(tw.bub);
  tw.root.traverse(m => { m.geometry?.dispose?.(); for (const mt of [].concat(m.material || [])) mt.dispose?.(); });
  tw = null;
}

/** 저장된 분신이 있으면 띄운다. 게임 시작 때 한 번, 그리고 place() 뒤에 부른다 */
export function boot() {
  const s = god().s.m, g = G(); if (!s || !g?.makePerson || !g.scene || !g.THREE) return;
  if (!tw) {
    const THREE = g.THREE, k = s.k || 'o', col = AX.find(a => a[0] === k)?.[3] || '#94a3b8';
    const root = new THREE.Group(), person = g.makePerson(); root.name = 'me-twin';
    person.traverse(m => { if (m.isMesh) { m.castShadow = false; m.material = m.material.clone(); } });
    person.children.find(m => m.isMesh && m.material?.color && Math.abs(m.position.y - 1.15) < .2)?.material.color.set(col);
    root.add(person);
    const label = sprite(THREE, `🧍 ${tr('나의 분신')}, ${tr(PF[k])}`, 'rgba(91,33,182,.85)', .0011); label.position.y = 2.25; root.add(label);
    const speed = { w: 1.3, r: .85, a: 1.9, o: 1 }[k], rest = { w: [2, 5], r: [5, 11], a: [1, 3], o: [4, 9] }[k];
    tw = { root, person, label, bub: null, bubT: 0, k, speed, rest, x: s.x, z: s.z, tx: s.x, tz: s.z, yaw: 0, phase: 0, wait: 1, last: 0, said: 0, near: false, s };
    // 보이는 프레임에만 움직인다: 몸통 메시의 onBeforeRender (따로 도는 루프 없음)
    const body = person.children.find(m => m.isMesh); if (body) body.onBeforeRender = () => step();
  }
  if (!chk) chk = setInterval(watch, 1000);
  watch();
}
// 1초마다: 600m 안이면 장면에 넣고, 아니면 뺀다. 가까이 오면 한마디.
function watch() {
  const g = G(); if (!tw || !g?.st?.pos) return;
  const d = Math.hypot(g.st.pos.x - tw.s.x, g.st.pos.z - tw.s.z), on = d < 600;
  if (on && !tw.root.parent) { place3(); g.scene.add(tw.root); } else if (!on && tw.root.parent) tw.root.removeFromParent();
  const pd = Math.hypot(g.st.pos.x - tw.x, g.st.pos.z - tw.z), now = Date.now();
  if (pd < 6 && !tw.near) { tw.near = true; say(LINES[tw.k][3]); } else if (pd > 14) tw.near = false;
  if (on && pd < 30 && now - tw.said > 22000 && !tw.near) say(LINES[tw.k][(now / 1000 | 0) % 3]);
}
function say(t) {
  const g = G(); if (!tw || !g?.THREE) return;
  tw.said = Date.now(); dropSprite(tw.bub);
  tw.bub = sprite(g.THREE, tr(t), 'rgba(37,99,235,.92)', .001); tw.bub.position.y = 2.9; tw.root.add(tw.bub); tw.bubT = 6;
}
function place3() { const g = G(); tw.root.position.set(tw.x, g.heightAt?.(tw.x, tw.z) ?? 0, tw.z); }
function step() {
  const now = performance.now(), dt = Math.min(.1, tw.last ? (now - tw.last) / 1000 : 0); tw.last = now;
  if (!dt || !tw) return;
  if (tw.bub && (tw.bubT -= dt) <= 0) { dropSprite(tw.bub); tw.bub = null; }
  const g = G(), L = tw.person.userData;
  // 플레이어가 가까우면 멈춰서 바라본다
  const px = g.st.pos.x - tw.x, pz = g.st.pos.z - tw.z, near = Math.hypot(px, pz) < 6;
  let sp = 0;
  if (near) tw.yaw = Math.atan2(px, pz);
  else if (tw.wait > 0) tw.wait -= dt;
  else {
    const dx = tw.tx - tw.x, dz = tw.tz - tw.z, dd = Math.hypot(dx, dz);
    if (dd < .3) { tw.wait = tw.rest[0] + Math.random() * (tw.rest[1] - tw.rest[0]); const a = Math.random() * Math.PI * 2, r = 2 + Math.random() * 6; tw.tx = tw.s.x + Math.sin(a) * r; tw.tz = tw.s.z + Math.cos(a) * r; }
    else { sp = tw.speed; const m = Math.min(dd, sp * dt); tw.x += dx / dd * m; tw.z += dz / dd * m; tw.yaw = Math.atan2(dx, dz); }
  }
  place3(); tw.person.rotation.set(0, tw.yaw, 0);
  tw.phase += dt * sp * 4.2;
  const amp = Math.min(1, sp / 2) * .6, s = Math.sin(tw.phase) * amp;
  if (L.ll) L.ll.rotation.x = s; if (L.rl) L.rl.rotation.x = -s; if (L.la) L.la.rotation.x = -s * .8; if (L.ra) L.ra.rotation.x = s * .8;
  tw.person.position.y = Math.abs(Math.sin(tw.phase)) * .05 * amp;
}
