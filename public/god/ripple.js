// 마음의 파문 (docs/STORY.md): 소원을 들어준 사람의 기분은 그 사람 곁으로 번진다.
// 모형: Fowler & Christakis (2008, BMJ 337:a2338, 프레이밍햄 심장연구 4,739명, 20년 추적). 행복한 사람과 직접 이어진 사람이
//   행복해질 확률이 늘어나는 정도: 옆집 이웃 +34%, 1마일(1.6 km) 안에 사는 친구 +25%, 함께 사는 배우자 +8%,
//   직장 동료와 멀리 사는 친구, 옆집이 아닌 동네 이웃은 뚜렷한 효과 없음. 두 다리 건너는 1차 효과(15.3%)의 약 64%(9.8%).
//   이 연구는 같은 성향끼리 어울리는 효과와 섞였을 수 있다는 반론(Cohen-Cole & Fletcher 2008, BMJ 337:a2533)이 있다.
//   그래서 여기 확률은 '그만큼 번질 수 있다'는 모형 추정이며, 번진 사람의 외로움, 삶의 만족 같은 마음 모형 값은 바꾸지 않는다.
// 한 집 식구 중 배우자 말고(부모, 자녀 등)는 연구에 따로 값이 없어 배우자와 같은 8%로 둔다(추정).
// 관계 자료: routines.json rel(친구 f, 동료 c, 이웃 n), 같은 건물(집 40 m 안) 시민(없으면 추정 옆집 한 명), 가구 유형으로 추정한 식구(body.js familyOf).
// 번들 밖 모듈. 소원을 이룰 때와, 남은 빛이 있을 때 시작 몇 초 뒤 한 번 불러온다.
//   하늘의 빛: 밤에 카메라가 땅에서 70 m 넘게 떠 있을 때만 보인다(점 2개, 선 1개 그리기). 낮에는 지평선에 걸린 해처럼 보여 끄고, 지도에는 늘 남는다. 1초에 한 번 높이만 본다.
//   지도: 큰 지도(M)에 같은 빛을 점과 선으로 (window.__mapLayers).
// 저장: window.__god.s.lx[uuid] = [위도, 경도, 날짜] 도운 사람의 집, s.rp[uuid] = [날짜, 도운 사람 uuid, 관계, 다리 수, 위도, 경도, 이름, 거친 사람 이름, 나이, 성별]
import { giftOf } from './levels.js';
export const P1 = { nd: 0.34, f: 0.25, sp: 0.08, hh: 0.08, n: 0, c: 0, ff: 0 };
export const DEG2 = 0.098 / 0.153;
export const NEAR_F = 1609, NEXT_DOOR = 40, KEEP_DAYS = 30;
const h32 = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; };
const KM = 111320;
export const dist = (a, b) => a && b && Number.isFinite(+a.lat) && Number.isFinite(+b.lat) ? Math.hypot((+a.lon - +b.lon) * KM * Math.cos(+a.lat * Math.PI / 180), (+a.lat - +b.lat) * 110540) : Infinity;
const home = c => c?.anchors?.home;

/** 한 사람의 관계 목록: [{ u, name, k, at, c }] (k: nd 옆집, f 가까운 친구, ff 먼 친구, n 동네 이웃, c 동료, sp 배우자, hh 식구) */
export function ties(n, o = {}) {
  const { cs = [], who = () => null, fam = null } = o;
  const out = [], seen = new Set([n.uuid]), h = home(n);
  const add = (c, k) => { if (!c?.uuid || seen.has(c.uuid)) return; seen.add(c.uuid); out.push({ u: c.uuid, name: c.displayName || '', k, at: home(c) || h, c }); };
  for (const [u, k] of n.rel || []) {
    const c = who(u); if (!c) continue;
    const d = dist(h, home(c));
    add(c, k === 'f' ? (d <= NEAR_F ? 'f' : 'ff') : k === 'n' ? (d <= NEXT_DOOR ? 'nd' : 'n') : 'c');
  }
  if (h) {
    const nb = [];
    for (const c of cs) { if (!c?.uuid || seen.has(c.uuid) || String(c.uuid).includes(':fam:') || +c.age < 15) continue; const d = dist(h, home(c)); if (d <= NEXT_DOOR) nb.push([d, c]); }
    nb.sort((a, b) => a[0] - b[0]); for (const [, c] of nb.slice(0, 3)) add(c, 'nd');
    // 거리 시민은 서울 인구의 아주 작은 표본이라 같은 건물 이웃이 표본에 거의 없다. 실제로는 누구에게나 옆집이 있으므로,
    // 표본에 없으면 인사하고 지내는 옆집 사람 한 명을 추정으로 둔다 (이름은 시민 자료에서 빌림, 나이는 비슷하게). 고시원 같은 주택 이외의 거처는 뺀다
    if (!nb.length && o.implied !== false && !/주택 이외/.test(n.housing_type || '')) add(nextDoor(n, cs), 'nd');
  }
  for (const f of fam || []) add({ uuid: f.uuid, displayName: f.name, age: f.age, sex: f.sex, anchors: { home: h } }, f.k === 'sp' ? 'sp' : 'hh');
  return out;
}

/** 추정 옆집 사람: 같은 사람이면 늘 같은 이름, 나이, 성별 */
export function nextDoor(n, cs = []) {
  const r = h32(n.uuid + 'nd'), pool = cs.filter(c => String(c.displayName || '').length === 3 && !String(c.uuid).includes(':'));
  const a = pool[r % (pool.length || 1)], b = pool[(r >>> 8) % (pool.length || 1)], age = Math.max(25, Math.min(85, (+n.age || 45) + (r % 31) - 15));
  const name = a && b ? a.displayName[0] + b.displayName.slice(1) : '이웃';
  return { uuid: `${n.uuid}:nd:0`, displayName: name, age, sex: b?.sex || (r & 1 ? '여자' : '남자'), est: 1, anchors: { home: home(n) } };
}

/** 번짐: 1다리와 2다리 (같은 사람, 같은 날이면 늘 같은 답). o.boost: 신의 선물 '넓은 파문'이 곱하는 몫(놀이, 연구 값이 아니다) */
export function spread(n, o = {}) {
  const dy = o.day || '', up = o.boost || 1, t1 = ties(n, o), out = [], seen = new Set([n.uuid, ...t1.map(t => t.u)]);
  const hit = (a, b, p) => p > 0 && h32(a + '|' + b + '|' + dy) / 4294967296 < p;
  for (const t of t1) if (hit(n.uuid, t.u, P1[t.k] * up)) out.push({ ...t, deg: 1, via: '' });
  for (const t of t1) {
    if (!t.c?.rel) continue;
    for (const s of ties(t.c, { who: o.who, implied: false })) {
      if (seen.has(s.u)) continue; seen.add(s.u);
      if (hit(n.uuid, s.u, P1[s.k] * DEG2 * up)) out.push({ ...s, deg: 2, via: t.name });
    }
  }
  return { ties: t1, touched: out };
}

// ===== 브라우저 =====
const D = globalThis.document, U = p => new URL(p, D.baseURI).href;
const G = () => globalThis.__game, god = () => globalThis.__god || { s: {}, sv() {} };
const L = s => globalThis.__i18n?.tr?.(s) ?? s;
import { kday as gday } from '../lib/streak.js';
const kday = () => gday(); // 31차: 게임 날짜 (lib/game-day.js, 시계를 밤에서 아침으로 넘기면 다음 날)
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
export const KL = { nd: '같은 건물 이웃', f: '친구', sp: '배우자', hh: '식구' };
const xz = (lat, lon) => { const O = G()?.manifest?.origin; return O && Number.isFinite(+lat) ? [(+lon - O.lon) * O.kx, -(+lat - O.lat) * O.kz] : null; };

/** 소원을 이룬 순간(wish.js finish): 번짐을 계산해 저장하고, 빛의 실을 띄우고, 소원 칸에 넣을 한 줄 HTML을 돌려준다 */
export async function onWish(n) {
  const g = G(), npc = g?.npc, s = god().s, dy = kday();
  if (!n?.uuid || !npc) return '';
  let fam = [];
  try {
    if (npc.life?.n === n) {
      const [B, F] = await Promise.all([import(U('god/body.js')), import(U('god/family.js'))]);
      const fl = B.familyOf(n).slice(0, 3); /* family.js famCitizens와 같은 식구, 같은 uuid, 같은 이름. 13세 미만 아이는 연구 대상(어른)이 아니라 뺀다 */
      fam = fl.map((m, i) => { const q = B.famPerson(n, m.k, i); return !q.kid && { k: m.k, uuid: `${n.uuid}:fam:${m.k}${i}`, name: F.famName(n, m.k, i, npc.citizens || [], fl), age: q.age, sex: q.sex }; }).filter(Boolean);
    }
  } catch {}
  const { ties: t1, touched } = spread(n, { cs: npc.citizens || [], who: npc.who, fam, day: dy, boost: 1 + giftOf('ripple') / 100 });
  const h = home(n);
  if (h) { const lx = s.lx ||= {}; delete lx[n.uuid]; lx[n.uuid] = [+h.lat, +h.lon, dy]; prune(lx, 300); }
  const rp = s.rp ||= {};
  for (const t of touched) { delete rp[t.u]; rp[t.u] = [dy, n.uuid, t.k, t.deg, +t.at?.lat, +t.at?.lon, t.name, t.via, +t.c?.age || 0, t.c?.sex || '']; }
  prune(rp, 400); god().sv();
  if (touched.length) g.ensureQuests?.().then(q => q.addXp?.(10 * touched.length, 0), () => {});
  threads(n, touched); sky(true);
  const nw = litGu(s, npc.citizens || [], dy);
  if (nw.length) {
    god().sv(); g.ensureQuests?.().then(q => q.addXp?.(30 * nw.length, 0), () => {});
    const k = Object.keys(s.gl).length;
    setTimeout(() => g.toast?.(`🌟 ${L(`${nw.join(', ')}에 처음 빛이 닿았어요 (${k}/25)`)} +${30 * nw.length} XP`), 3200);
    // 25구를 다 밝히면 한 번: 서울을 밝힌 신 (메뉴 제목 옆 표시), 큰 경험치
    if (k >= 25 && !s.g25) { s.g25 = dy; god().sv(); g.ensureQuests?.().then(q => q.addXp?.(250, 0), () => {}); setTimeout(() => g.toast?.(`🌟 ${L('서울 25구 모두에 빛이 닿았어요. 이제 당신은 서울을 밝힌 신입니다')} +250 XP`), 7000); }
  }
  const nm = x => `<span translate="no">${esc(L(x.name))}</span>`;
  if (!touched.length) return `<small class=rp>🌊 ${esc(L(t1.some(t => P1[t.k] > 0) ? '이번엔 곁으로 번지지 않았어요. 가까이 사는 친구와 이웃에게 잘 번집니다' : '곁에 가까운 친구나 이웃이 없어 번질 곳이 없었어요'))}</small>`;
  const hp = hopPick(touched, npc.life?.n);
  return `<small class=rp>🌊 ${esc(L('마음이 번졌어요'))}: ${touched.slice(0, 3).map(t => `${esc(L(t.deg === 2 ? '건너 아는 사람' : KL[t.k]))} ${nm(t)}`).join(', ')}${touched.length > 3 ? ` +${touched.length - 3}` : ''} <em>+${10 * touched.length} XP</em>${hp ? `<button type=button class=hop data-hop="${esc(hp.u)}">🕊️ ${esc(L('{0}의 하루로 건너가기').replace('{0}', L(hp.name)))}</button>` : ''}</small>`;
}
// 건너 깃들기: 기분이 번진 사람 가운데 깃들 수 있는 실제 거리 시민(추정 옆집 사람, 식구, 아이 제외) 하나.
//   친구가 먼저(다른 동네로 이어지는 일이 많다), 다음 이웃, 두 다리 건넌 사람. 지금 몸은 뺀다.
export function hopPick(touched, cur) {
  const ok = t => { const c = t.c; return c && c.uuid === t.u && !String(t.u).includes(':') && c !== cur && c.uuid !== cur?.uuid && (+c.age || 0) >= 13 && c.plan?.length && c.anchors?.home; };
  const rank = t => (t.deg === 2 ? 2 : 0) + (t.k === 'f' ? 0 : 1);
  return touched.filter(ok).sort((a, b) => rank(a) - rank(b))[0] || null;
}
// 누르면 그 사람에게 깃든다 (npc.liveAs: 지금 일과 자리 둘레로 옮기고 강림 연출과 깃든 하루가 이어진다).
export async function hop(u) {
  const g = G(), npc = await g?.ensureNpc?.().catch(() => null) || g?.npc, c = npc?.citizens?.find(x => x.uuid === u);
  if (!c?.uuid || !npc?.liveAs) return false;
  const s = god().s; s.hn = (s.hn || 0) + 1; god().sv();
  await npc.liveAs(c);
  return npc.life?.n === c;
}
// 서울 25구 빛 모으기 (평생 기록 s.gl[구] = 처음 날짜): 도운 사람과 마음이 번진 사람이 사는 구. 거리 시민은 구마다 5명이라 모든 구에 닿을 수 있다.
//   예전 기록(s.lx, s.rp)도 시민 명단에서 구를 찾아 채운다. 돌려주는 값: 이번에 새로 밝혀진 구
export function litGu(s, cs, dy) {
  const gl = s.gl ||= {}, by = new Map(cs.map(c => [c.uuid, c.districtShort])), nw = [];
  for (const u of [...Object.keys(s.lx || {}), ...Object.keys(s.rp || {})]) {
    const gu = by.get(u) || by.get(String(u).split(':')[0]); if (!gu || gl[gu]) continue;
    gl[gu] = dy; nw.push(gu);
  }
  return nw;
}
const prune = (o, m) => { const k = Object.keys(o); for (const x of k.slice(0, Math.max(0, k.length - m))) delete o[x]; };

// 이룬 순간: 그 사람에게서 번진 사람들 집 쪽으로 금빛 실이 뻗어 나가고, 땅에 빛의 고리가 퍼진다 (약 3초, 끝나면 dispose)
function threads(n, touched) {
  const g = G(), T = g?.THREE, P = g?.st?.pos; if (!T || !g.scene || !P || D.hidden) return;
  const still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const grp = new T.Group(), y0 = P.y - 0.9, arcs = [];
  for (const t of touched.slice(0, 8)) {
    const q = xz(t.at?.lat, t.at?.lon); if (!q) continue;
    let dx = q[0] - P.x, dz = q[1] - P.z; const d = Math.hypot(dx, dz) || 1, r = Math.min(d, 600); dx *= r / d; dz *= r / d; // 멀면 그쪽으로 600 m까지만
    arcs.push([dx, dz, 12 + r * 0.22]);
  }
  const at = (a, f) => [P.x + a[0] * f, y0 + Math.sin(f * Math.PI) * a[2] + f * 6, P.z + a[1] * f];
  const mats = [], K = 56;
  let line = null, buf = null;
  if (arcs.length) {
    // WebGL 선은 1픽셀이라 잘 안 보인다: 빛 알갱이가 줄지어 뻗어 나가는 꼬리로 그린다 (점 크기는 화면 픽셀)
    buf = new Float32Array(arcs.length * K * 3);
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(buf, 3));
    const m = new T.PointsMaterial({ size: 22 * Math.min(2, g.renderer?.getPixelRatio?.() || 1), sizeAttenuation: false, map: S?.tex || (tex1 ||= glowTex(T)), color: 0xffc23d, transparent: true, opacity: 0.95, depthWrite: false, depthTest: false, fog: false }); /* 건물 뒤로도 비치는 신의 빛(3초 연출). 낮의 밝은 바닥에서도 보이게 더하기 섞기가 아닌 보통 섞기 */ mats.push(m);
    line = new T.Points(geo, m); line.frustumCulled = false; line.renderOrder = 9; grp.add(line);
  }
  // 알갱이마다 끝(f)까지의 자리에 고르게: 실마다 같은 빠르기로 뻗는다
  const grow = f => { let o = 0; for (const a of arcs) for (let i = 0; i < K; i++) { const v = at(a, f * (i + 1) / K); buf[o++] = v[0]; buf[o++] = v[1]; buf[o++] = v[2]; } line.geometry.attributes.position.needsUpdate = true; };
  const rm = new T.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false, depthTest: false, side: T.DoubleSide, fog: false }); mats.push(rm);
  const ring = new T.Mesh(new T.TorusGeometry(1, 0.06, 6, 48), rm); ring.rotation.x = Math.PI / 2; ring.position.set(P.x, y0 + 0.15, P.z); grp.add(ring);
  grp.name = 'ripple-threads'; g.scene.add(grp); chime(touched.length);
  const t0 = performance.now(), dur = still ? 1200 : 3200;
  const step = () => {
    const f = Math.min(1, (performance.now() - t0) / dur);
    if (line) { grow(Math.min(1, f * 1.8)); line.material.opacity = 0.9 * (f < 0.75 ? 1 : (1 - f) * 4); }
    const r = 2 + f * 38; ring.scale.set(r, r, r); rm.opacity = 0.8 * (1 - f);
    if (f < 1) return void requestAnimationFrame(step);
    g.scene.remove(grp); grp.traverse(o => o.geometry?.dispose()); mats.forEach(m => m.dispose());
  };
  requestAnimationFrame(step);
}

// 번진 사람 수만큼 맑은 소리 (Web Audio, 파일 없음). 하나도 없으면 소리 없음
function chime(k) {
  if (k && globalThis.__koopSfx?.cue?.('ripple_chime', .4, undefined, undefined, { own: true, delay: .05 })) { for (let i = 1; i < Math.min(5, k + 1); i++) globalThis.__koopSfx?.cue?.('ripple_chime', .4, undefined, undefined, { own: true, delay: .05 + i * .16, rate: [1, 1.26, 1.5, 1.68, 2][i] }); return; } // 녹음, 번진 수만큼 높아짐
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC || !k) return;
  let a; try { a = globalThis.__koopAC ||= new AC(); if (a.state !== 'running') a.resume?.().catch?.(() => {}); } catch { return; }
  const t0 = a.currentTime + 0.05, out = a.createGain(); out.gain.value = 0.4; out.connect(a.destination);
  [783.99, 987.77, 1174.66, 1318.51, 1567.98].slice(0, Math.min(5, k + 1)).forEach((f, i) => {
    const o = a.createOscillator(), gn = a.createGain(), t = t0 + i * 0.16; o.type = 'sine'; o.frequency.value = f;
    gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(0.06, t + 0.02); gn.gain.exponentialRampToValueAtTime(0.0006, t + 1.4);
    o.connect(gn).connect(out); o.start(t); o.stop(t + 1.5);
  });
  setTimeout(() => { try { out.disconnect(); } catch {} }, 2600);
}

// ===== 하늘과 지도의 빛 =====
let S = null, tex1 = null;
/** 남은 빛 목록: 도운 사람(큰 빛)과 번진 사람(작은 빛), 도운 사람에서 번진 사람으로 잇는 선. 30일 지난 것은 뺀다 */
export function lights(s = god().s, today = kday()) {
  const old = new Date(Date.parse(today) - KEEP_DAYS * 864e5).toISOString().slice(0, 10);
  const big = [], small = [], links = [];
  for (const [u, v] of Object.entries(s.lx || {})) if (v?.[2] >= old) big.push({ u, lat: v[0], lon: v[1] });
  for (const [u, v] of Object.entries(s.rp || {})) {
    if (!(v?.[0] >= old) || !Number.isFinite(v[4])) continue;
    small.push({ u, lat: v[4], lon: v[5] });
    const f = s.lx?.[v[1]]; if (f) links.push([f[0], f[1], v[4], v[5]]);
  }
  return { big, small, links };
}

function glowTex(T) {
  const c = D.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.3, '#fff4c2'); gr.addColorStop(0.6, '#fcd34d88'); gr.addColorStop(1, '#fcd34d00'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
function build() {
  const g = G(), T = g.THREE, Ls = lights(), key = Ls.big.length + ':' + Ls.small.length + ':' + Ls.links.length;
  if (S.key === key) return; S.key = key;
  if (S.grp) { g.scene.remove(S.grp); S.grp.traverse(o => o.geometry?.dispose()); }
  if (!Ls.big.length && !Ls.small.length) { S.grp = null; return; }
  const hy = (x, z) => { const h = g.heightAt?.(x, z); return (Number.isFinite(h) ? h : 0) + 18; };
  const pts = (L, mat) => {
    const a = []; for (const p of L) { const q = xz(p.lat, p.lon); if (q) a.push(q[0], hy(q[0], q[1]), q[1]); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(a, 3));
    const o = new T.Points(geo, mat); o.frustumCulled = false; return o;
  };
  const grp = new T.Group(); grp.renderOrder = 5;
  grp.add(pts(Ls.big, S.mb), pts(Ls.small, S.ms));
  const a = [];
  for (const [la0, lo0, la1, lo1] of Ls.links) {
    const p = xz(la0, lo0), q = xz(la1, lo1); if (!p || !q) continue;
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]), y0 = hy(p[0], p[1]), y1 = hy(q[0], q[1]);
    for (let i = 0; i < 12; i++) for (const j of [i, i + 1]) { const f = j / 12; a.push(p[0] + (q[0] - p[0]) * f, y0 + (y1 - y0) * f + Math.sin(f * Math.PI) * (8 + d * 0.18), p[1] + (q[1] - p[1]) * f); }
  }
  if (a.length) { const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(a, 3)); const l = new T.LineSegments(geo, S.ml); l.frustumCulled = false; grp.add(l); }
  grp.visible = S.on; g.scene.add(grp); S.grp = grp;
}
/** 하늘의 빛을 켤 만큼 어두운가 */
export const skyLit = env => env?.tod === 'night' || env?.dark > .5;
/** 하늘의 빛 켜기 (한 번만). force: 목록이 바뀌었으니 다시 만든다 */
export function sky(force = false) {
  const g = G(), T = g?.THREE; if (!T || !g.scene) return;
  if (!S) {
    const tex = glowTex(T), pr = Math.min(2, g.renderer?.getPixelRatio?.() || 1), pm = sz => new T.PointsMaterial({ size: sz * pr, sizeAttenuation: false, map: tex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, color: sz > 6 ? 0xfff1b8 : 0xfbbf24 });
    S = { tex, key: '', grp: null, on: false, mb: pm(9), ms: pm(6), ml: new T.LineBasicMaterial({ color: 0xfcd34d, transparent: true, opacity: 0.32, blending: T.AdditiveBlending, depthWrite: false, fog: false }) };
    // 1초에 한 번: 카메라가 땅에서 70 m 넘게 떠 있으면(하늘 걸음, 높이 보기) 밤에만 켠다
    setInterval(() => {
      const c = g.camera?.position; if (!c || D.hidden) return;
      const h = g.heightAt?.(c.x, c.z), on = skyLit(g.env) && c.y - (Number.isFinite(h) ? h : 0) > 70;
      if (on && !S.grp) build();
      if (on !== S.on) { S.on = on; if (S.grp) S.grp.visible = on; }
    }, 1000);
    (globalThis.__mapLayers ||= []).push(drawMap);
  }
  if (force) { S.key = ''; if (S.on) build(); }
}

/** 큰 지도(M) 위 빛: X, Z는 지도 좌표 변환, bg는 2D 문맥 */
// 구마다 한 점(그 구 거리 시민 집의 평균, 근사): 빛이 닿은 구는 금빛 별, 아직인 구는 옅은 고리
let GC = null;
export function guCentres(cs) {
  const m = new Map();
  for (const c of cs || []) { const g = c.districtShort, h = c.anchors?.home; if (!g || !h || !Number.isFinite(+h.lat)) continue; const a = m.get(g) || [0, 0, 0]; a[0] += +h.lat; a[1] += +h.lon; a[2]++; m.set(g, a); }
  return [...m].map(([g, a]) => ({ g, lat: a[0] / a[2], lon: a[1] / a[2] }));
}
export function drawMap(bg, X, Z) {
  const Ls = lights(), gl = god().s.gl || {}; if (!Ls.big.length && !Ls.small.length && !Object.keys(gl).length) return;
  const cs = G()?.npc?.citizens; if (!GC && cs?.length) GC = guCentres(cs);
  if (GC) { const cw0 = bg.canvas.getBoundingClientRect?.().width || 700, k0 = Math.max(1, bg.canvas.width / cw0); bg.save();
    for (const c of GC) { const q = xz(c.lat, c.lon); if (!q) continue; const x = X(q[0]), y = Z(q[1]) - 16 * k0;
      if (gl[c.g]) { bg.font = `800 ${24 * k0}px system-ui,sans-serif`; bg.textAlign = 'center'; bg.lineWidth = 4 * k0; bg.strokeStyle = '#1c1530'; bg.strokeText('✦', x, y); bg.fillStyle = '#fde047'; bg.fillText('✦', x, y); }
      else { bg.fillStyle = '#ffffffb0'; bg.strokeStyle = '#334155cc'; bg.lineWidth = 2 * k0; bg.setLineDash([3 * k0, 2.5 * k0]); bg.beginPath(); bg.arc(x, y - 7 * k0, 7 * k0, 0, 7); bg.fill(); bg.stroke(); bg.setLineDash([]); } }
    bg.restore(); }
  const P = (lat, lon) => { const q = xz(lat, lon); return q && [X(q[0]), Z(q[1])]; };
  // 지도의 장소 점(주황)과 섞이지 않게: 넓은 금빛 번짐 위에 흰 테두리 별점, 선은 굵고 밝게
  const cw = bg.canvas.getBoundingClientRect?.().width || 700, k = Math.max(1, bg.canvas.width / cw); // 큰 지도 캔버스는 화면에 줄여 보인다: 보이는 크기 기준으로 키운다
  bg.save(); bg.lineCap = 'round';
  for (const [w, col] of [[5, '#00000055'], [2.5, '#fde047dd']]) { bg.lineWidth = w * k; bg.strokeStyle = col; for (const [a, b, c, d] of Ls.links) { const p = P(a, b), q = P(c, d); if (!p || !q) continue; bg.beginPath(); bg.moveTo(p[0], p[1]); bg.lineTo(q[0], q[1]); bg.stroke(); } }
  for (let [L, r0, core, ring] of [[Ls.small, 4.5, '#fbbf24', '#fff'], [Ls.big, 7.5, '#fff7cc', '#f59e0b']]) for (const p of L) {
    const q = P(p.lat, p.lon), r = r0 * k; if (!q) continue;
    const gr = bg.createRadialGradient(q[0], q[1], 0, q[0], q[1], r * 3.2); gr.addColorStop(0, '#fde68acc'); gr.addColorStop(1, '#fde68a00');
    bg.fillStyle = gr; bg.beginPath(); bg.arc(q[0], q[1], r * 3.2, 0, 7); bg.fill();
    bg.fillStyle = core; bg.strokeStyle = ring; bg.lineWidth = (r0 > 5 ? 2.5 : 1.5) * k; bg.beginPath(); bg.arc(q[0], q[1], r, 0, 7); bg.fill(); bg.stroke();
  }
  // 왼쪽 위 한 줄 범례: 무엇인지와 수
  const ng = Object.keys(god().s.gl || {}).length, t = `✦ ${L('마음의 빛')}: ${L('도운 사람')} ${Ls.big.length}, ${L('번진 사람')} ${Ls.small.length}${ng ? `, ${L('빛이 닿은 구')} ${ng}/25` : ''}`;
  bg.font = `700 ${15 * k}px system-ui,-apple-system,sans-serif`; const w = bg.measureText(t).width;
  bg.fillStyle = '#1c1530d9'; bg.beginPath(); bg.roundRect?.(10 * k, 10 * k, w + 20 * k, 28 * k, 10 * k); bg.fill(); bg.fillStyle = '#fde68a'; bg.fillText(t, 20 * k, 29 * k);
  bg.restore();
}

/** 시작할 때(index.html 권능 스크립트): 남은 빛이 있으면 하늘과 지도에 건다 */
export function boot() { sky(); G()?.ensureNpc?.().then(n => { const s = god().s; if (litGu(s, n.citizens || [], kday()).length) god().sv(); }).catch(() => {}); }
