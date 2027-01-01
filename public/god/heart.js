// 마음 보기 (권능, docs/STORY.md): 둘레 시민의 오늘 마음을 머리 위 빛으로 본다. Shift+M 또는 메뉴의 권능 단추로 켜고 끈다.
// 마음은 psyche.js 모형 추정(통계청 사회조사, 질병관리청 지역사회건강조사에 맞춘 성격과 삶의 만족, 외로움, 스트레스)이고
// 실제 사람의 마음이 아니다. 신의 권능(놀이)이지만 무엇을 보여 주는지는 시뮬레이션 값 그대로다.
//   푸른 빛: 오늘 힘든 사람 (외로움, 일, 돈, 가족, 건강, 공부 스트레스, 시간에 쫓김, 삶의 만족 낮음)
//   금빛: 오늘 마음이 풀린 사람, 당신이 소원을 들어준 사람, 그 마음이 번진 사람 (public/god/ripple.js)
//   나머지(괜찮은 사람)는 빛이 없다. 화면을 어지럽히지 않게.
// 가까이 가서 E로 말을 걸면 외로운 시민은 그날 외로움이 풀린다(npc-ui comfort, 원래 있던 규칙) → 금빛으로 바뀐다.
// 번들 밖 모듈. 켜져 있는 동안만: 점 두 묶음(그리기 2번), 매 프레임 최대 40명 자리 옮기기, 1초마다 사람 다시 고르기.
import { giftOf } from './levels.js';
const D = globalThis.document, U = p => new URL(p, D.baseURI).href;
const G = () => globalThis.__game, god = () => globalThis.__god || { s: {}, sv() {} };
const L = s => globalThis.__i18n?.tr?.(s) ?? s;
import { kday as gday } from '../lib/streak.js';
const kday = () => gday(); // 31차: 게임 날짜 (lib/game-day.js, 시계를 밤에서 아침으로 넘기면 다음 날)
export const NEED = new Set(['lonely', 'st_work', 'st_money', 'st_family', 'st_health', 'st_study', 'busy', 'low']); // feed.js NEED와 같다
export const R = 150, MAX = 40;
export const reach = () => R + giftOf('sight'); // 선물 '멀리 보는 눈'
const WHY = { lonely: '외로움', st_work: '일 스트레스', st_money: '돈 걱정', st_family: '가족 걱정', st_health: '건강 걱정', st_study: '공부 스트레스', busy: '시간에 쫓김', low: '삶이 버거움' };
const DIRS = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'];

/** 한 사람의 빛: 0 없음, 1 힘듦(푸름), 2 금빛 */
export function tone(sit, relief, mine) { return mine || relief ? 2 : NEED.has(sit) ? 1 : 0; }

let S = null;
function tex(T) {
  const c = D.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, '#ffffffcc'); g.addColorStop(0.62, '#ffffff44'); g.addColorStop(1, '#ffffff00'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}

async function init() {
  const g = G(), T = g?.THREE; if (!T || !g.scene) return null;
  const PY = await import(U('npc/psyche.js')).then(m => m.load(D.baseURI)).catch(() => null);
  const tx = tex(T), pr = Math.min(2, g.renderer?.getPixelRatio?.() || 1);
  const mk = (col, size) => {
    const geo = new T.BufferGeometry(), buf = new Float32Array(MAX * 3); geo.setAttribute('position', new T.BufferAttribute(buf, 3)); geo.setDrawRange(0, 0);
    const m = new T.PointsMaterial({ size: size * pr, sizeAttenuation: false, map: tx, color: col, transparent: true, depthWrite: false, fog: false });
    const o = new T.Points(geo, m); o.frustumCulled = false; o.renderOrder = 6; return { o, buf, list: [] };
  };
  const blue = mk(0x7fa8ff, 26), gold = mk(0xffcf4a, 28), grp = new T.Group(); grp.name = 'heart-sight'; grp.add(blue.o, gold.o);
  // 매 프레임: 고른 사람들 머리 위로 점을 옮긴다 (사람이 움직이므로). 빛은 천천히 숨 쉬듯 밝아졌다 어두워진다
  blue.o.onBeforeRender = () => {
    const t = performance.now() / 1000;
    for (const P of [blue, gold]) { let o = 0; for (const a of P.list) { const y = Number.isFinite(a.y) ? a.y : g.heightAt?.(a.x, a.z) ?? 0; P.buf[o++] = a.x; P.buf[o++] = y + 2.25; P.buf[o++] = a.z; } P.o.geometry.attributes.position.needsUpdate = true; P.o.geometry.setDrawRange(0, P.list.length); }
    blue.o.material.opacity = 0.7 + 0.25 * Math.sin(t * 2.2); gold.o.material.opacity = 0.85 + 0.15 * Math.sin(t * 1.6);
  };
  return { g, PY, blue, gold, grp, on: false, tm: 0, cache: new Map(), told: new Set() };
}

// 사람 고르기 (1초마다): 둘레 R m 안 이름 있는 시민(아이 빼고) 가운데 빛이 있는 사람, 가까운 순 MAX명
function pick() {
  const { g, PY } = S, P = g.st?.pos, npc = g.npc; if (!P || !npc) return { need: [], warm: [] };
  const s = god().s, dy = kday(), mine = u => s.lx?.[u]?.[2] >= dy || s.rp?.[u]?.[0] === dy || s.w?.[u] === dy || s.vs?.[u] === dy;
  const now = performance.now(), need = [], warm = [], far = reach();
  const me = npc.life?.n?.uuid;
  for (const a of npc.active || []) {
    const n = a.npc; if (!n?.uuid || n.uuid === me || +n.age < 13 || a.isCrowd) continue;
    const d = Math.hypot(a.x - P.x, a.z - P.z); if (d > far) continue;
    let c = S.cache.get(n.uuid);
    if (!c || now - c.t > 10000) { let st = null; try { st = PY?.state(n); } catch {} c = { t: now, sit: st?.t?.sit || 'ok', relief: !!st?.r?.relief }; S.cache.set(n.uuid, c); }
    const k = tone(c.sit, c.relief, mine(n.uuid));
    if (k === 1) need.push([d, a, c.sit]); else if (k === 2) warm.push([d, a]);
  }
  need.sort((x, y) => x[0] - y[0]); warm.sort((x, y) => x[0] - y[0]);
  S.blue.list = need.slice(0, MAX).map(x => x[1]); S.gold.list = warm.slice(0, MAX).map(x => x[1]);
  if (S.cache.size > 600) S.cache.clear();
  // 힘든 사람 12 m(선물 '멀리 보는 눈'은 단계마다 10 m 더) 안에 처음 다가가면 한 번: 누구인지, 왜 힘든지, 말 걸기 안내 (같은 사람은 이 켜짐 동안 한 번만)
  const nb = need[0];
  if (nb && nb[0] < 12 + giftOf('sight') / 5 && !S.told.has(nb[1].npc.uuid)) { S.told.add(nb[1].npc.uuid); g.toast?.(`💙 ${L(nb[1].npc.displayName)}: ${L(WHY[nb[2]] || '')}. ${L('E로 말을 걸어 보세요')} (${L('모형 추정')})`); }
  return { need, warm };
}

function say(r) {
  const g = G(), P = g.st.pos, n0 = r.need[0];
  let t = `💗 ${L('마음 보기')}: ${L(`둘레 ${reach()}m에 힘든 사람 ${r.need.length}명, 마음이 풀린 사람 ${r.warm.length}명`)}`;
  if (n0) {
    const a = n0[1], dir = L(DIRS[Math.round(((Math.atan2(a.x - P.x, P.z - a.z) * 57.3 + 360) % 360) / 45) & 7]);
    t += `. ${L('가장 가까운 사람')}: ${L(a.npc.displayName)} (${L(WHY[n0[2]] || '')}) ${Math.round(n0[0])}m ${dir}`;
  }
  t += ` (${L('모형 추정')})`;
  g.toast?.(t);
}

/** 켜고 끄기. 돌려주는 값: 켜졌으면 true */
export async function toggle(force) {
  if (!S) { S = await init(); if (!S) return false; }
  const on = force ?? !S.on; if (on === S.on) return on;
  S.on = on; const g = S.g;
  if (on) {
    g.scene.add(S.grp); const r = pick(); say(r);
    if (!S.ml) { S.ml = 1; (globalThis.__mapLayers ||= []).push(drawMap); (globalThis.__mapHits ||= []).push(mapHit); }
    cityList().then(l => { const n = l.filter(p => p.k === 1 && !p.home).length; if (S.on && n) setTimeout(() => S.on && g.toast?.(`🗺️ ${L('서울 전체')}: ${L('힘든 사람')} ${n}. ${L('큰 지도(M)에서 어디 있는지 볼 수 있어요')}`), 4500); });
    import(U('god/visit.js')).then(V => S.on && V.watch(() => (CM?.list || []).filter(p => p.home && p.k === 1).map(p => p.n))).catch(() => {});
    S.told.clear(); S.tm = setInterval(() => { if (D.hidden || !S.on) return; pick(); if (G()?.map?.bigOpen) cityList(); }, 1000);
  } else {
    clearInterval(S.tm); g.scene.remove(S.grp); import(U('god/visit.js')).then(V => V.watch(null)).catch(() => {}); S.blue.list = []; S.gold.list = [];
    g.toast?.(`💗 ${L('마음 보기 끔')}`);
  }
  return on;
}
// 서울 전체 (큰 지도 M): 거리 시민 모두의 마음 상태를 지금 거리에 나온다면 설 자리(npc.whereNow, 거리 명단과 같은 목표)에 찍는다. 집에 있는 사람은 뺀다.
//   찾아가서 도울 사람이 어디 있는지 보이게 한다. 자리는 일과표로 추정한 곳이라 실제 그 사람의 걸음과 다를 수 있다.
// 집에 있는 사람이 다음에 밖으로 나오는 시각 (일과표에서 집이 아닌 다음 행의 시작, 오늘 없으면 내일 첫 행)
export function nextOut(n, h) {
  const rows = (n?.plan || []).filter(r => r[3] !== 'home');
  const r = rows.find(r => r[0] > h) || rows[0];
  return r ? r[0] % 24 : null;
}
export const hhmm = h => h == null ? '' : `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60) % 60).padStart(2, '0')}`;
export function cityNeed(cs, stateOf, spot, mine, me) {
  const out = [];
  for (const n of cs || []) {
    if (!n?.uuid || n.uuid === me || String(n.uuid).includes(':') || +n.age < 13 || !n.plan?.length) continue;
    const st = stateOf(n), k = tone(st?.t?.sit || 'ok', !!st?.r?.relief, mine(n.uuid)); if (!k) continue;
    const p = spot(n); if (!p || !Number.isFinite(+p.lat)) continue;
    out.push({ n, k, sit: st?.t?.sit, lat: +p.lat, lon: +p.lon, home: !!p.home, next: p.next });
  }
  return out;
}
let CM = null; // { t, list }
async function cityList() {
  const g = G(), npc = g?.npc; if (!npc?.citizens || !S?.PY) return [];
  if (CM && performance.now() - CM.t < 20000) return CM.list;
  const LS = await import(U('npc/life-spawn.js')).catch(() => null);
  const s = god().s, dy = kday(), mine = u => s.lx?.[u]?.[2] >= dy || s.rp?.[u]?.[0] === dy || s.w?.[u] === dy || s.vs?.[u] === dy;
  const h = +g.clockH?.() >= 0 ? +g.clockH() : (new Date(Date.now() + 9 * 36e5).getUTCHours() + new Date().getUTCMinutes() / 60);
  const list = cityNeed(npc.citizens, n => { try { return S.PY.state(n); } catch { return null; } }, n => { const hm = n.anchors?.home, atH = hm && { lat: hm.lat, lon: hm.lon, home: 1, next: nextOut(n, h) }; if (npc.whereNow) { const w = npc.whereNow(n); return w && !w.home ? w : atH; } return LS?.spotAt?.(n, h) || atH; }, mine, npc.life?.n?.uuid);
  CM = { t: performance.now(), list }; return list;
}
const xz = (lat, lon) => { const O = G()?.manifest?.origin; return O && Number.isFinite(+lat) ? [(+lon - O.lon) * O.kx, -(+lat - O.lat) * O.kz] : null; };
function drawMap(bg, X, Z) {
  if (!S?.on || !CM?.list?.length) return;
  const cw = bg.canvas.getBoundingClientRect?.().width || 700, k = Math.max(1, bg.canvas.width / cw);
  let nb = 0, nw = 0, nh = 0;
  bg.save();
  // 집에 있는 사람: 작은 빈 점 (지금은 거리에서 못 만난다. 누르면 언제 나오는지)
  for (const p of CM.list) {
    if (!p.home) continue; const q = xz(p.lat, p.lon); if (!q) continue; nh++;
    bg.fillStyle = '#0f172acc'; bg.strokeStyle = p.k === 1 ? '#93c5fd' : '#fde68a'; bg.lineWidth = 2 * k; bg.beginPath(); bg.arc(X(q[0]), Z(q[1]), 3.6 * k, 0, 7); bg.fill(); bg.stroke();
  }
  for (const p of CM.list) {
    if (p.home) continue;
    const q = xz(p.lat, p.lon); if (!q) continue; const x = X(q[0]), y = Z(q[1]), r = 5 * k;
    if (p.k === 1) nb++; else nw++;
    const gr = bg.createRadialGradient(x, y, 0, x, y, r * 2.8); gr.addColorStop(0, p.k === 1 ? '#93c5fdcc' : '#fde68acc'); gr.addColorStop(1, '#93c5fd00');
    bg.fillStyle = gr; bg.beginPath(); bg.arc(x, y, r * 2.8, 0, 7); bg.fill();
    bg.fillStyle = p.k === 1 ? '#3b82f6' : '#fbbf24'; bg.strokeStyle = '#fff'; bg.lineWidth = 1.5 * k; bg.beginPath(); bg.arc(x, y, r, 0, 7); bg.fill(); bg.stroke();
  }
  // 범례: 마음의 빛 범례(왼쪽 위 첫 줄) 아래 둘째 줄
  const t = `💙 ${L('마음 보기')}: ${L('힘든 사람')} ${nb}, ${L('마음이 풀린 사람')} ${nw}${nh ? `, ${L('집에 있음')} ${nh}` : ''} (${L('일과로 추정한 자리')})`;
  bg.font = `700 ${14 * k}px system-ui,-apple-system,sans-serif`; const w = bg.measureText(t).width;
  bg.fillStyle = '#0f1b33d9'; bg.beginPath(); bg.roundRect?.(10 * k, 44 * k, w + 20 * k, 26 * k, 10 * k); bg.fill(); bg.fillStyle = '#bfdbfe'; bg.fillText(t, 20 * k, 62 * k);
  bg.restore();
}
// 큰 지도에서 점을 누르면 그 사람 자리를 목적지로 (지도의 장소 고르기와 같은 흐름, 이름과 이유가 붙는다). m: 화면 1 px당 미터
export function nearDot(list, x, z, m, toXZ) {
  let best = null, bd = 16 * m;
  for (const p of list || []) { const q = toXZ(p.lat, p.lon); if (!q) continue; const d = Math.hypot(q[0] - x, q[1] - z); if (d < bd) { bd = d; best = [p, q]; } }
  return best;
}
function mapHit(x, z, m) {
  if (!S?.on || !CM?.list?.length) return null;
  const b = nearDot(CM.list, x, z, m, xz); if (!b) return null;
  const [p, q] = b; if (p.home) import(U('god/visit.js')).then(V => V.arm(p.n)).catch(() => {});
  const why = p.k === 1 ? L(WHY[p.sit] || '') : L('마음이 풀린 사람');
  return { x: q[0], z: q[1], label: `${p.home ? '🏠' : p.k === 1 ? '💙' : '💛'} ${L(p.n.displayName)} (${why})${p.home && p.next != null ? `: ${L(`집에 있어요, ${hhmm(p.next)}에 나와요`)}. ${L('집 앞에서 초인종을 누를 수 있어요')}` : ''}` };
}
export const state = () => ({ on: !!S?.on, need: S?.blue.list.length || 0, warm: S?.gold.list.length || 0 });
export const lists = () => S ? { need: S.blue.list, warm: S.gold.list } : null;
