// RPG 핵심 루프: 25개 구 탐험 도감, 택시/배달/버스 직업 퀘스트, 사진 미션, S-Map 타임머신
// 원래 src/quests/index.js
// Vite 번들 밖 모듈(public/phone, public/interact와 같은 방식): 처음 쓸 때 한 번 받는다. 번들 함수와 three.js는 lazy-entry가 globalThis.__koopLib로 넘겨 준다.
import { watchBody, walletHolder } from '../god/body-selection.js';
import { withPassLock } from '../lib/visitor.js';
import { levelOf, giftOf } from '../god/levels.js';
import { lineIcons } from '../ui/line-icons.js';
import { photoThumbnail } from './photo-thumbnail.js';
import { JOB, KINDS, DUTY, settle, alive, comboPct, rankInfo, rankOf, tripScale, quickTip, limitOf, longer, taxiMeter, windowMs } from './shift.js';
import * as career from '../jobs/career.js';
const { THREE, mergeGeometries, Dist, fmt, colGeo, mkEl, ldJ, svJ, getSh } = globalThis.__koopLib;
document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('quests.css', import.meta.url).href }));

let Q, qP, SKEY, PPKEY, GID, PHOTO = [], QSTAT = { gates: [], gateBoxes: [], jobs: [] };
export const loadQuestMeta = () => (qP ||= fetch('data/quests-catalog.json').then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(d => ((Q = d, [SKEY, PPKEY, GID] = d.keys), d)));
export const setPhotoSpots = (list, qs) => (PHOTO = Array.isArray(list) ? list : [], qs && (QSTAT = qs), PHOTO);

const { hypot: Mh, floor: Mf, round: Mr, random: Mrnd, abs: Ma, atan2: Mat, sin: Ms, sqrt: Msq, max: Mx, min: Mn, PI } = Math, D = document, _c = new THREE.Color(), nK = o => Object.keys(o).length;
const escapeLabel = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const paint = (raw, r, g, b) => colGeo(raw, r, g, b, 1);
const mergeM = (parts, mat) => { const g = mergeGeometries(parts); parts.forEach(p => p.dispose()); return { m: Object.assign(new THREE.Mesh(g, mat), { visible: false }), g, mat }; };

// 수령과 배달 모두 지도의 보행 출입구를 쓴다. 이웃 청크를 불러오기 전에도 판정할 수 있게
// 퀘스트 목록의 외곽을 쓴다. 배달 건물은 이름과 위치가 모두 맞아야 한다.
function deliveryPoint(row, areas, buildingName) {
  const [x,z] = row;
  for (const [name, pts] of areas || []) {
    if (buildingName !== undefined && name !== buildingName) continue;
    let inside = false, x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
      const a = pts[i + 1], b = pts[j + 1];
      if ((a > z) !== (b > z) && x < pts[i] + (pts[j] - pts[i]) * (z - a) / (b - a)) inside = !inside;
      x0 = Mn(x0, pts[i]); x1 = Mx(x1, pts[i]); z0 = Mn(z0, a); z1 = Mx(z1, a);
    }
    if (!inside) continue;
    // 같은 이름의 다른 지점은 제외하고 외곽 바로 옆 보도까지 허용한다.
    const pin = globalThis.__jumpSpots?.find(([label, px, pz]) => label === name &&
      Number.isFinite(px) && Number.isFinite(pz) && px >= x0 - 30 && px <= x1 + 30 && pz >= z0 - 30 && pz <= z1 + 30);
    if (pin) return { x: pin[1], z: pin[2], entrance: { yaw: pin[3] } };
  }
  // A manually surveyed entrance above takes precedence over the
  // estimated pavement point carried with a named building.
  if (buildingName && row[3] === buildingName && Number.isFinite(row[4] + row[5]))
    return { x: row[4], z: row[5], entrance: { yaw: Mat(row[4]-x, row[5]-z) } };
  return { x, z };
}

// Match the original pin and tenant. Keep just a pavement point,
// never the streamed sign mesh.
function shopPickups(g, x, z, target) {
  const doors = g?.scene?.userData?.shopEntrances;
  if (!doors) return;
  const near = new Map();
  for (const block of g.streamer?.root?.children || []) for (const mesh of block.children) {
    const signs = mesh.userData?.signInfo;
    if (!signs) continue;
    for (const s of signs) {
      if (target && (s?.pinX !== x || s?.pinZ !== z || s[3] !== target)) continue;
      const leaves = s?.[7] === 1 && s.pinX != null && doors.get(s);
      if (!leaves) continue;
      const key = [s.pinX, s.pinZ, s[3]].join(',');
      for (const leaf of leaves) {
        const px = leaf.x + .9 * leaf.nx, pz = leaf.z + .9 * leaf.nz, d = Mh(px - x, pz - z);
        if (d < (near.get(key)?.d ?? Infinity))
          near.set(key, { x: px, z: pz, d, entrance: { yaw: Mat(leaf.nx, leaf.nz), sill: leaf.y } });
      }
    }
  }
  return near;
}

function canHandOver(st, point, entrance, d, radius, ground) {
  if (d > radius) return false;
  const g = window.__game;
  if (st.metro || st.stay || st.home?.active || st.airRide || g?.traffic?.riding || g?.interact?.inside) return false;
  if (st.mode === 'drive') return true;
  if (st.mode !== 'walk' || st.seat || st.swimP) return false;
  if (!entrance) return true;
  // The walker's final search accepts 3 m. Keep a wider apron at a
  // building's shared door, but never collect upstairs or behind glass.
  const shop = entrance.sill != null;
  if (d > (shop ? 3 : 5) || Ma(st.pos.y - (entrance.sill ?? ground(point.x, point.z))) > 2) return false;
  return !shop || (st.pos.x - point.x) * Ms(entrance.yaw) + (st.pos.z - point.z) * Math.cos(entrance.yaw) > -.95;
}

export function createQuestManager({ scene, manifest, st, fleet, traffic, zones, env, heightAt, assetUrl, teleport, onToast, renderNow, renderer, getRoofProgress }) {
  const QI = getSh().ui.q, { toast: QT, btn: QB, hud: QH, titles: QTI, fallback: QF, codex: QC } = Q, P = st.pos;
  const O = manifest.origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
  const gr = manifest.grid, x1 = gr.x0 + (gr.nx - 1) * gr.cell, z1 = gr.z0 + (gr.nz - 1) * gr.cell;
  const dists = Dist.SEOUL_DISTRICTS.map(d => { const lm = Dist.SEOUL_HERO_LANDMARKS.find(l => l.gu === d.name), [tx, tz] = toXZ(lm ? lm.lat : d.lat, lm ? lm.lon : d.lon); return { ...d, tx, tz, lm: lm?.name || '' }; });
  const photos = PHOTO.map(p => { const [x, z] = toXZ(p.lat, p.lon); return { ...p, x, z }; });
  const walkId = 'orchard-walk';
  const english = () => !!globalThis.__i18n?.on;
  let walk;
  async function loadWalk() {
    return walk ||= await import('../grounds/orchards/visit.js');
  }
  const gates = [...(QSTAT.gates || []), ...Dist.TIME_MACHINE_RECONSTRUCTIONS].map(g => { const l = Dist.SEOUL_HERO_LANDMARKS.find(x => x.id === (g.landmarkId ?? g.id)), { lat, lon } = l ?? g, [x, z] = toXZ(lat, lon); return { ...g, lat, lon, x, z, hasHeroModel: !!l }; });

  const obj = (v, fb = {}) => v && typeof v === 'object' ? v : fb;
  const shopKey = o => [o.x, o.z, o.shop].join(',');
  // The phone holds the offer itself while the two shop tiles load.
  // Re-reading a receipt creates a new JSON object even on the same trip.
  const sameOffer = (a, b) => a === b || !!(a && b && a.shop === b.shop && a.file === b.file &&
    a.x === b.x && a.z === b.z && a.atX === b.atX && a.atZ === b.atZ);
  const thumbs = new Map(), state = {};
  const journals = ['visited', 'jobsDone', 'jumps', 'photos', 'gates', 'career'];
  let saved, queued, pending = false;
  function progress(sv) {
    const record = { xp: +sv.xp || 0, won: +sv.won || 0, visited: obj(sv.visited), jobsDone: obj(sv.jobsDone, { taxi: 0, delivery: 0, bus: 0 }), photos: obj(sv.photos), gates: obj(sv.gates) };
    if (sv.dayPasses) record.dayPasses = sv.dayPasses;
    if (Array.isArray(sv.orchard)) record.orchard = sv.orchard.slice(0, 12);
    // 일의 연속(shift)과 순간이동으로 마친 횟수(jumps, 등급에서 뺀다): 일 횟수처럼 신의 것
    if (sv.shift?.n > 0 && Number.isFinite(sv.shift.at)) record.shift = { n: sv.shift.n, at: sv.shift.at };
    record.jumps = obj(sv.jumps);
    record.career = career.read(sv.career, record.jobsDone); // 열린 직업(jobs/career.js)
    if (sv.football && typeof sv.football === 'object' && !Array.isArray(sv.football)) record.football = sv.football;
    if (sv.baseball && typeof sv.baseball === 'object' && !Array.isArray(sv.baseball)) record.baseball = sv.baseball;
    if (typeof sv.lastMeal === 'string') record.lastMeal = sv.lastMeal;
    const offer = sv.returnTrip;
    // A shop can ask for one favour on the way back. Only the latest
    // trip belongs to the exploration history.
    if (typeof offer?.shop === 'string' && offer.shop && typeof offer.file === 'string' &&
        [offer.x, offer.z, offer.atX, offer.atZ].every(Number.isFinite)) record.returnTrip = offer;
    return record;
  }
  function restore(sv) {
    accept(progress(sv));
  }
  // Keep the object used by the phone. Journal entries are replaced as
  // units, so the checkpoint needs only the keys, never photo buffers.
  function accept(data) {
    if (data !== state) {
      const offer = state.returnTrip;
      for (const key of Object.keys(state)) delete state[key];
      Object.assign(state, data);
      if (offer && sameOffer(offer, state.returnTrip)) state.returnTrip = offer;
    }
    saved = { ...state };
    for (const key of journals) state[key] = { ...state[key] };
    queued = null;
    pending = false;
  }
  // Another tab can earn XP or take photos before its storage event
  // reaches us. Apply only what changed here since the last good save.
  function reconcile(data, latest) {
    const next = progress(latest);
    next.won += data.won - saved.won;
    next.xp += data.xp - saved.xp;
    for (const key of journals) {
      let copied = false;
      for (const id of Object.keys(data[key])) {
        const value = data[key][id], previous = saved[key][id];
        if (value === previous) continue;
        if (!copied) { next[key] = { ...next[key] }; copied = true; }
        next[key][id] = key === 'jobsDone' || key === 'jumps'
          ? (next[key][id] || 0) + value - (previous || 0) : value;
      }
    }
    for (const key of ['shift', 'lastMeal', 'returnTrip', 'orchard', 'baseball', 'football']) {
      if (data[key] === saved[key]) continue;
      if (key === 'returnTrip' && !sameOffer(saved.returnTrip, next.returnTrip)) continue;
      if (key in data) next[key] = data[key]; else delete next[key];
    }
    return next;
  }
  // The first activity can load the wallet before life or phone exists.
  watchBody();
  restore(obj(ldJ(SKEY)));
  function readWallet(flush = false) {
    if (flush && pending && save() === false) return null;
    const latest = ldJ(SKEY);
    // No parked balance for a first-time citizen. The shared journal
    // can already contain another citizen's receipts in that case.
    if (latest && typeof latest === 'object' && !Array.isArray(latest)
        && !Object.hasOwn(latest, 'won')) return { ...latest, won: 0 };
    return latest;
  }
  function save(data = state, issuing = false) {
    if (data === state) pending = true;
    // Another tab may pay while a ride is loading. Saving a discovery
    // must not cancel its fare, even before the storage event arrives.
    if (!walletHolder()) return false;
    if (!issuing) {
      const latest = readWallet();
      if (latest) {
        if (!Number.isFinite(latest.won)) return false;
        data = reconcile(data, latest);
        if (!(data.won >= 0)) return false;
      } else if (saved.won || state.dayPasses) return false;
    }
    const ok = svJ(SKEY, data);
    if (ok !== false) accept(data);
    return ok;
  }
  // Keep the HUD and level check immediate. Serialize reward writes
  // with the receipt so two tabs can't read the same old XP total.
  function saveReward() {
    if (!state.dayPasses) return save();
    pending = true;
    if (queued) return;
    const commit = queued = () => {
      if (queued !== commit) return;
      queued = null;
      const xp = state.xp, won = state.won;
      save();
      if (xp !== state.xp || won !== state.won) upHud(true);
    };
    try { withPassLock(commit)?.catch(commit); }
    catch { commit(); }
  }
  function flushReward() { queued?.(); }
  function onWalletChange(event) {
    if (event.key !== SKEY || pending || state.won !== saved.won || !walletHolder()) return;
    const latest = readWallet();
    if (!Number.isFinite(latest?.won)) return;
    restore(latest);
    try { upHud(true); } catch (e) { console.warn('[quests] wallet HUD', e); }
  }
  // The selected citizen can be restored a moment before their NPC.
  // Confirm only when boarding, not while drawing nearby prompts.
  function refreshPass(owner) {
    if (walletHolder() !== owner) return false;
    const latest = readWallet(true);
    if (pending) return false;
    if (latest?.dayPasses || state.dayPasses) {
      if (!Number.isFinite(latest?.won)) return false;
      restore(latest);
    }
    return true;
  }
  // One save owns both the wallet and the receipt. A second tab can
  // present the same ticket even after the last won has been spent.
  function payPass(price, pass, ready) {
    if (walletHolder() !== pass.owner || !(Number.isSafeInteger(price) && price > 0)) return null;
    const latest = readWallet(true);
    if (!Number.isFinite(latest?.won)) return null;
    const entries = pass.stamp(latest.dayPasses);
    const fee = entries ? price : 0;
    if (fee > latest.won) return fee - latest.won;
    // A checkout can park a vehicle. Only do that with a valid paid ride.
    if (!ready() || walletHolder() !== pass.owner) return null;
    restore(latest);
    if (entries) {
      const won = state.won - fee;
      if (save({ ...state, won, dayPasses: entries }, true) === false) return null;
    }
    try { upHud(true); } catch (e) { console.warn('[quests] wallet HUD', e); }
    return true;
  }
  function addWon(w, options) {
    // A different tab can spend money or change bodies during a ride.
    // A stale tab must not confirm a credit either.
    const refund = options?.refundTo, holder = walletHolder();
    if (!holder || refund && holder !== refund) return false;
    if (w < 0 || refund) {
      const latest = readWallet(true);
      if (pending) return false;
      if (Number.isFinite(latest?.won) && (refund || latest.won !== saved.won)) restore(latest);
      else if ((refund || state.dayPasses) && !Number.isFinite(latest?.won)) return false;
    }
    const old = state.won, next = old + w;
    if (!(next >= 0)) return false;
    if (options?.requireSave) {
      // Issue a receipt only once the charge is stored. A late HUD error
      // cannot reverse a payment or a refund that has reached storage.
      if (save({ ...state, won: next }) === false) return false;
      try { upHud(true); } catch (e) { console.warn('[quests] wallet HUD', e); }
    } else {
      state.won = next; save(); upHud(true);
    }
    return true;
  }
  // 레벨과 경험치, 탐험 기록은 신의 것이고 돈(won)은 지금 깃든 몸의 지갑이다 (public/god/body.js)
  function beforeBody(event) {
    if (save() === false) event.preventDefault();
  }
  function afterBody() {
    // A normal switch flushed shared progress before replacing the wallet.
    // A rejoin skipped that flush. Neither should write stale quest fields.
    restore(obj(ldJ(SKEY)));
    try { upHud(true); } catch {}
  }
  addEventListener('pagehide', flushReward);
  addEventListener('storage', onWalletChange);
  addEventListener('koop:body-save', beforeBody);
  addEventListener('koop:body', afterBody);

  function reward(xp, won = 0) {
    const was = levelOf(state.xp);
    state.xp += xp; state.won += won; saveReward(); dispatchEvent(new CustomEvent('koop:log', { detail: { k: 'done' } })); // 플레이 기록(public/god/playlog.js)
    if (window.Passport?.xp) try { window.Passport.xp(GID, state.xp); } catch {}
    else { const pp = obj(ldJ(PPKEY)); (pp.xp ||= {})[GID] = Mx(pp.xp[GID] || 0, state.xp); svJ(PPKEY, pp); }
    // 경험치는 모두 여기를 지난다: 레벨이 오르면 한 번 알린다 (선물 고르기 카드 public/god/gift-ui.js)
    const lv = levelOf(state.xp);
    if (lv > was) {
      const d = { from: was, to: lv, xp: state.xp };
      dispatchEvent(new CustomEvent('koop:level', { detail: d }));
      if (globalThis.__god) import(new URL('../god/gift-ui.js', import.meta.url).href).then(m => m.levelUp(d)).catch(() => {});
    }
  }

  // 일 하나를 마친 셈: 연속, 팁, 등급을 더해 한 번에 준다. 길거리 택시와 119(public/carjack)도 이것을 부른다
  const direct = k => Mx(0, (state.jobsDone[k] || 0) - (state.jumps[k] || 0));
  const me = () => ({ career: state.career, count: direct, kinds: KINDS, job: window.__game?.npc?.life?.n?.occupation });
  const jobLook = k => career.look(k, me());
  function finishJob(kind, o) {
    const before = career.near(kind, me());
    const xp0 = o.xp ?? (JOB.xp[kind] || 0) * longer(o.route);
    if (o.count > (state.jobsDone[kind] || 0) + 1) state.jobsDone[kind] = o.count - 1; // 예전에 따로 세던 누적 (carjack 저장)
    const r = settle({ ...o, xp: xp0, shift: state.shift, done: direct(kind), now: Date.now(), giftTip: giftOf('tip'), giftMin: giftOf('combo') });
    state.jobsDone[kind] = (state.jobsDone[kind] || 0) + 1;
    if (r.jumped) state.jumps[kind] = (state.jumps[kind] || 0) + 1; else state.shift = r.shift;
    side = null;
    const next = career.near(kind, me());
    if (next?.ready && !before?.ready && (actM?.duty || hActs.hidden)) onToast?.(`${career.nameOf(next.k)} 자격 시험을 볼 수 있어요. 일감 창에서 시작해요`, 'must');
    if (!o.quiet) { aft = { kind, r, till: elap + 12 }; reward(r.xp, r.won); }
    return r;
  }

  const root = Object.assign(new THREE.Group(), { name: QI[11] }), [b0, b1] = Q.beacon;
  const bcn = mergeM([paint(new THREE.CylinderGeometry(b0[0], b0[1], b0[2], b0[3], 1, true).translate(0, b0[4], 0), b0[5], b0[6], b0[7]), paint(new THREE.TorusGeometry(b1[0], b1[1], b1[2], b1[3]).rotateX(PI / 2).translate(0, b1[4], 0), b1[5], b1[6], b1[7])], new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .72, depthWrite: false, side: THREE.DoubleSide }));
  bcn.m.renderOrder = 4;
  const gateM = mergeM((QSTAT.gateBoxes || []).map(([w, h, d, x, y, z, hex]) => (_c.setHex(hex), paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), _c.r, _c.g, _c.b))), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: .05, transparent: true, opacity: .92 }));
  gateM.m.name = QI[12]; root.add(bcn.m, gateM.m); scene.add(root);

  const hudEl = mkEl('div', { id: QI[0], className: 'glass', innerHTML: Q.hudHtml }, D.body);
  const modalEl = mkEl('div', { id: QI[1], innerHTML: Q.modalHtml }, D.body);
  const toggleActions = hudEl.querySelector(QI[2]), [hTitle, hDist] = toggleActions.children;
  const hBody = hudEl.querySelector(QI[3]), hActs = hudEl.querySelector(QI[4]);
  const setExpanded = show => {
    toggleActions.setAttribute?.('aria-expanded', String(show));
    hActs.hidden = hBody.hidden = !show;
  };
  toggleActions.onclick = () => { setExpanded(hActs.hidden); upHud(true); };
  const statsEl = modalEl.querySelector(QI[5]), bodyEl = modalEl.querySelector(QI[6]), tabBtns = [...modalEl.querySelectorAll(QI[7])];
  // 화면 읽기: J 창은 이름 있는 대화 상자(제목 h2), 열면 지금 탭에 초점, Tab 은 창 안에서 돌고, 닫으면 앞 초점으로(journey 접근성)
  { const h2 = modalEl.querySelector?.('h2'); if (h2) { h2.id ||= 'quest-title'; h2.textContent = '퀘스트, 도감'; modalEl.setAttribute?.('aria-labelledby', h2.id); } modalEl.setAttribute?.('role', 'dialog'); modalEl.setAttribute?.('aria-modal', 'true'); }
  if (D.body?.classList?.contains?.('mb-touch')) { const x = modalEl.querySelector?.('#q-close'); if (x) x.textContent = '닫기'; } // 32차: 터치 화면에는 키 안내(J / Esc) 없이
  let qReturn = null, qcN = 0;
  modalEl.addEventListener?.('keydown', e => {
    if (e.key !== 'Tab' || !open) return;
    const f = [...(modalEl.querySelectorAll?.('button,[href],textarea,input,select,summary,[tabindex]') || [])]
      .filter(x => x.offsetParent !== null && !x.disabled && x.tabIndex !== -1);
    if (!f.length) return;
    const i = f.indexOf(D.activeElement), n = e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : (i < 0 || i === f.length - 1 ? 0 : i + 1);
    e.preventDefault?.(); f[n].focus?.();
  });
  // 전국 도시 도장 탭(public/journey): 지방 도시 도착,발견 도장 목록. 처음 열 때 journey 모듈을 받음(서울 밖에서 이미 받았으면 같은 것)
  const CTAB = 'cities', cityTab = tabBtns[0] && mkEl('button', { type: 'button', textContent: '🧭 전국 도시 도장' }, tabBtns[0].parentNode);
  if (cityTab) { cityTab.dataset.qtab = CTAB; tabBtns.push(cityTab); }
  // 여정 안내 탭(public/journey/guide-core.js): 지역 놀이마다 짧은 설명과 키, 숫자는 각 놀이 데이터에서(모듈이 옛 판이면 탭 내용 없음)
  const GTAB = 'guide', guideTab = cityTab && mkEl('button', { type: 'button', textContent: '📖 여정 안내' }, cityTab.parentNode);
  if (guideTab) { guideTab.dataset.qtab = GTAB; tabBtns.push(guideTab); }
  // 수집 지도 탭(public/journey/progress-map-core.js): 시도마다 모은 것을 칠한 도식 지도, 시도를 누르면 그곳 목록(모듈이 옛 판이면 탭 내용 없음)
  const MTAB = 'map', mapTab = guideTab && mkEl('button', { type: 'button', textContent: '🗺️ 수집 지도' }, guideTab.parentNode);
  if (mapTab) { mapTab.dataset.qtab = MTAB; tabBtns.push(mapTab); }
  // 액티비티 탭: 도움말, 스마트폰과 같은 할 수 있는 일 목록(public/ui/things-to-do.js, 처음 열 때 받음). 단추를 누르면 그곳으로 바로 이동
  const ATAB = 'todo', todoTab = tabBtns[0] && mkEl('button', { type: 'button', textContent: '🏄 액티비티' }, tabBtns[0].parentNode);
  if (todoTab) { todoTab.dataset.qtab = ATAB; tabBtns.push(todoTab); }
  const names = { jobs: '직업', codex: '구 도감', photos: '사진 미션', timemachine: '한양 타임머신', cities: '도시 도장', guide: '여정 안내', map: '수집 지도', todo: '액티비티' };
  for (const b of tabBtns) { b.title = b.textContent; b.textContent = names[b.dataset.qtab] || b.textContent; }
  let mapSel = -1, mapFocus = -1;
  let cityP = null, cityTok = 0;
  const cityStat = mkEl('div', { className: 'qstats' }, statsEl.parentNode); // 도시 도장 수(journey 모듈을 받은 뒤에만, 25구 통계 줄과 따로라 그 줄 번역 그대로)
  const cityMod = () => (cityP ||= Promise.resolve(window.__game?.loadCities?.()).then(c => c || import(new URL('../journey/city-discovery.js', import.meta.url).href).then(m => m.createCityDiscovery({ toast: onToast, toXZ, teleport, G: window.__game, reward: (xp, won) => (reward(xp, won), upHud(true)) }))));

  let aft = null, side = null;
  let open = false, tab = QI[22], actM = null, tmOn = false, elap = 0, chkT = 0, hudT = 0, hSig = '', hActM = '';
  const upMark = () => {
    if (!actM || actM.idle) { bcn.m.visible = gateM.m.visible = false; return; }
    const gy = heightAt(actM.x, actM.z); bcn.m.visible = true; bcn.m.position.set(actM.x, gy, actM.z);
    gateM.m.visible = actM.kind === QI[13] && !actM.hasHeroModel; if (gateM.m.visible) gateM.m.position.set(actM.x, gy, actM.z);
  };
  const doneM = (xp, won, msg, hud) => { globalThis.__koopSfx?.cue?.('reward', .45); reward(xp, won); onToast?.(msg); actM = null; upMark(); if (hud) { upHud(true); if (open) renderModal(); } };

  // 일하는 동안의 한 줄: 팁이 남은 시간과 연속. 순간이동으로 가면 줄어드는 몫은 단추에 적는다
  const span = t => `<span>${t}</span>`;
  // 단추(hActs)는 글자만 쓰고, 제목과 줄과 남은 시간의 이모지는 선 아이콘으로
  const drawHud = () => { for (const el of [hTitle, hDist, hBody]) lineIcons(el, D); };
  const tipLeft = m => m.limit ? Mx(0, m.limit - (elap - m.t0)) : 0;
  function shiftLine() {
    const now = Date.now(), gm = giftOf('combo'), n = alive(state.shift, now, gm);
    if (!n) return span(actM || side ? '🔥 마치면 다음 일은 보수 +10%' : '🔥 직접 가서 마치면 그다음 일은 보수 +10%');
    const a = comboPct(n), b = comboPct(n + 1), min = Mx(1, Math.ceil((windowMs(gm) - now + state.shift.at) / 6e4));
    return span(`🔥 연속 ${n + 1}번째 일 +${a}%`) + span(b > a ? `그다음 +${b}%` : '가장 큰 보너스') + span(`${min}분 안에`);
  }
  const jumpy = m => m.route > 0 && m.carried < .5 * m.route;
  // 마친 일의 영수증: 요금과 팁, 보너스를 따로 보인다
  function receipt(r) {
    const w = v => v.toLocaleString(), row = (name, v) => v ? span(`${name} ${w(v)}원`) : '';
    return span(`요금 ${w(r.base)}원`) + (r.jumped ? span('순간이동으로 가서 25%만') : '')
      + row('팁', r.tip) + (r.hurt ? span('부딪혀서 팁이 줄었어요') : '') + row('안전 운전 팁', r.careful) + row('연속 보너스', r.combo) + row('등급 보너스', r.rank) + span(`경험치 +${w(r.xp)}`);
  }
  // 방금 한 일로 가까워진 다음 직업 하나
  function nextLine(a) {
    const n = career.near(a.kind, me()); if (!n) return '';
    return `<div class="qh-shift">${span(n.ready ? `${career.nameOf(n.k)} 자격 시험을 볼 수 있어요` : `${career.nameOf(n.k)} 시험까지 ${career.RULES[n.k].what} ${n.left}번`)}</div>`;
  }
  // 정해진 일이 없을 때 같은 자리: 길거리 손님과 119의 한 줄(side), 방금 마친 일과 '하나 더'(aft)
  function restHud(force) {
    if (aft && elap > aft.till) aft = null;
    if (!side && !aft) { if (force || hSig) { hudEl.style.display = 'none'; hSig = ''; } return; }
    const sig = side ? `s${side.t}|${side.d}|${Mf(Date.now() / 2e4)}` : 'a' + aft.till;
    if (!force && sig === hSig) return;
    if (hSig[0] !== sig[0]) setExpanded(!D.body.classList.contains('mb-touch'));
    hSig = sig; hudEl.style.display = 'block'; if (hudEl.dataset) hudEl.dataset.hotkey = '';
    const r = aft?.r, up = !side && r.up && rankInfo(r.done);
    hTitle.textContent = side ? side.title : up ? `⭐ 등급이 올랐어요: ${up.name}` : '일을 마쳤어요';
    hDist.textContent = side ? side.d || '' : `₩${r.won.toLocaleString()}`;
    if (hActs.hidden) return drawHud();
    hBody.innerHTML = side ? `<div>${escapeLabel(side.t)}</div><div class="qh-shift">${shiftLine()}</div>`
      : `<div class="qh-shift">${receipt(r)}</div><div class="qh-shift">${up ? span(`이제 보수 +${up.pay}%`) + span('더 멀고 비싼 일이 들어와요') : shiftLine()}</div>${nextLine(aft)}`;
    const btns = side || !aft.again ? '' : (career.near(aft.kind, me())?.ready ? fmt(Q.actBtn, { a: 'exam', l: '자격 시험 보기' }) : '') + fmt(Q.actBtn, { a: 'more', l: '하나 더' }) + fmt(Q.actBtn, { a: 'close', l: '닫기' });
    if (hActM !== btns) hActs.innerHTML = hActM = btns;
    drawHud();
  }
  const settled = (m, r, msg, modal) => { globalThis.__koopSfx?.cue?.('reward', .45); reward(r.xp, r.won); if (hActs.hidden || m.back || m.trip) onToast?.(msg); /* 펼친 칸의 영수증과 같은 말은 두 번 하지 않는다 */ actM = null; aft = { kind: m.kind, r, till: elap + 25, again: 1 }; upMark(); upHud(true); if (modal) renderModal(); };

  let jobOn = null, hudMode = null;
  // 근무(public/jobs/duty.js): 일감 칸의 제목, 줄, 단추를 근무가 정한다
  function dutyHud(m, force) {
    const d = m.idle ? 0 : Mr(Mh(m.x - P.x, m.z - P.z)), sig = `d${m.title}|${m.line}|${m.acts.map(a => a[0] + a[1])}|${d >> 2}|${m.idle ? m.clock : ''}|${hActs.hidden}`;
    if (!force && sig === hSig) return; hSig = sig;
    hudEl.style.display = 'block'; if (hudEl.dataset) hudEl.dataset.hotkey = '';
    hTitle.textContent = hActs.hidden ? m.targetName : m.title.replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, '');
    hDist.textContent = m.idle ? m.clock || '' : d < 1e3 ? `${d}m` : `${(d / 1e3).toFixed(1)}km`;
    if (hActs.hidden) return drawHud();
    hBody.innerHTML = (m.targetName !== m.title ? `<div>${escapeLabel(m.targetName)}</div>` : '') + (m.line ? `<div>${escapeLabel(m.line)}</div>` : '') + (m.idle ? `<div class="qh-shift">${shiftLine()}</div>` : '');
    const btns = m.acts.map(([a, l]) => fmt(Q.actBtn, { a, l })).join(''); if (hActM !== btns) hActs.innerHTML = hActM = btns;
    drawHud();
  }

  function upHud(force = false) {
    // 33차 비평: 걸을 때 펼친 일 카드가 차, 비행으로 바꿔도 펼친 채 남아 왼쪽 차 단추줄과 속도판을 덮었다. 폰에서는 모드가 바뀌면 접는다
    if (st.mode !== hudMode) { if (hudMode && !hActs.hidden && D.body.classList.contains('mb-touch')) setExpanded(false); hudMode = st.mode; force = true; }
    // 33차 비평: 일 중에 일정 카드 목표('Exercise 20:00 684m')와 일 줄이 함께 떠 목표가 둘이었다. 일하는 동안 일정 줄은 장소 카드를 펼칠 때만 (quests.css body.job-on)
    if (jobOn !== !!actM) { jobOn = !!actM; D.body.classList.toggle?.('job-on', jobOn); }
    if (!actM) return restHud(force);
    if (actM.duty) return dutyHud(actM, force);
    if (/^[sad]/.test(hSig)) force = true;
    const m = actM, dx = m.x - P.x, dz = m.z - P.z, d = Mr(Mh(dx, dz));
    const moving = window.__game?.map?.moving?.(m);
    const key = !!D.pointerLockElement && window.__game?.map?.travelTarget?.() === m;
    const left = m.phase === QI[19] ? Math.ceil(tipLeft(m) / 5) * 5 : 0;
    const sig = `m${left}|${side?.t || ''}|${jumpy(m)}|${key}|${moving}|${m.kind}|${m.phase}|${d >> 2}`;
    if (!force && sig === hSig) return; hSig = sig;
    const dir = `<span>${Q.dirs[Mr(((Mat(dx, -dz) * 180 / PI) + 360) % 360 / 45) % 8]}</span>`, dist = d < 1e3 ? `${d}m` : `${(d / 1e3).toFixed(1)}km`;
    hudEl.style.display = 'block';
    // 33차 비평: 접힌 줄이 'Gayabapsa... 34m', '213 pts 34m'뿐이라 픽업인지 배달인지, 팁 마감이 사라졌다. 동사와 남은 시간을 접힌 줄에, 가게 이름은 가게 이름 규칙(data-ps)으로
    const tl = left ? ` ⏱${Mf(left / 60)}:${String(left % 60).padStart(2, '0')}` : '';
    hDist.textContent = dist + tl;
    if (hActs.hidden) {
      const pk0 = m.phase === QI[18], verb = m.kind === QI[14] ? (pk0 ? '픽업하기' : '배달하기') : m.kind === QI[15] ? (pk0 ? '손님 태우기' : '내려 주기') : '';
      hTitle.innerHTML = (verb ? `<span class="qh-vb">${verb}</span> ` : '') + `<span ${m.kind === QI[14] && pk0 ? 'data-ps' : 'data-pl'} data-ko>${escapeLabel(m.targetName)}</span>`;
      drawHud(); return;
    }
    hTitle.textContent = m.title.replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, '');
    const ab = (a, l) => fmt(Q.actBtn, { a, l: l.replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, '') }), pk = m.phase === QI[18], fa = m.fare?.toLocaleString();
    let btns = ab('auto', moving ? '이동 중지' : '자동 이동') + ab('go', jumpy(m) && m.phase === QI[19] ? '바로 이동 (보수 25%)' : QB.go);
    const desc = {
      [QI[15]]: () => fmt(pk ? QH.taxiPickup : QH.taxiDrop, { from: m.fromName, to: m.toName, dir, dist, fare: fa }),
      [QI[14]]: () => fmt(pk ? QH.delPickup : QH.delDrop, { shop: escapeLabel(m.shopName), to: escapeLabel(m.toName), dir, dist, fare: fa }),
      [QI[17]]: () => (btns += ab('snap', QB.snap), fmt(QH.photo, { t: m.targetName, dir, dist })),
      [QI[13]]: () => (btns += ab('tm', tmOn ? QB.tmOn : QB.tmOff), fmt(QH.tm, { t: m.targetName, dir, dist })),
    }[m.kind]?.() || '';
    btns += ab('cancel', '취소');
    hBody.innerHTML = desc.replace(' ' + dist + ')', ')') + (KINDS.includes(m.kind) ? `<div class="qh-shift">${left ? span(left < 60 ? `⏱ ${left}초 안에 가면 팁` : `⏱ ${Mf(left / 60)}분 ${left % 60}초 안에 가면 팁`) : ''}${shiftLine()}</div>` : '') + (side ? `<div>${escapeLabel(side.t)}</div>` : '');
    if (hActM !== btns) hActs.innerHTML = hActM = btns;
    drawHud();
    if (key !== !!hudEl.dataset?.hotkey) hudEl.dataset.hotkey = key ? 'Z' : '';
  }

  hudEl.onclick = e => {
    const a = e.target?.dataset?.qact; if (!a) return;
    if (!actM) {
      const k = aft?.kind; aft = null; upHud(true);
      if (a === 'more' && k) void startJob(k);
      if (a === 'exam' && k) void startExam(career.near(k, me())?.k);
      e.target.blur?.(); return;
    }
    if (actM.duty) { actM.on(a); e.target.blur?.(); return; }
    if (a === 'auto') { window.__game?.map?.travel?.(actM); upHud(true); }
    else if (a === 'go') {
      const entrance = actM.phase === QI[18] ? actM.entrance : actM.toEntrance;
      const offset = entrance || actM.id === walkId ? 0 : 12;
      let yaw = entrance?.yaw, x = actM.x + offset, z = actM.z + offset;
      if (offset && st.mode === 'walk' && actM.kind === QI[14]) {
        // A diagonal step from an indoor pin can land in the next
        // building. Where the walls are loaded, step out of this one.
        const g = window.__game, at = { x: actM.x, z: actM.z };
        const y = g?.surfaceAt?.(at.x, at.z) ?? heightAt(at.x, at.z);
        if (g?.streamer?.collider?.push?.(at, .8, y + .5) && Mh(at.x - actM.x, at.z - actM.z) <= 24) {
          x = at.x; z = at.z;
          yaw = Mat(x - actM.x, z - actM.z);
        }
      }
      if (st.mode === 'walk' && Number.isFinite(yaw)) {
        st.camYaw = yaw; st.camPitch = -.04; st.yaw = st.camYaw - PI;
      }
      if (actM.phase === QI[19]) actM.skipStep = true;
      teleport(x, z); onToast?.(fmt(QT.go, { t: actM.targetName }));
    }
    else if (a === 'snap') capturePhoto(); else if (a === 'tm') toggleTimeMachineEra();
    else if (a === 'cancel') { actM = null; upMark(); upHud(true); onToast?.(QT.cancel); }
    e.target.blur?.();
  };

  // 6차: 새 자치구 발견 보상은 그 구의 구 카드 한 장에 (public/gov/gov.js district), 카드가 못 뜨면 알림 줄로
  function visitDistrictAt(x, z) {
    // 30차 비평: 강동구 둔촌동에서 '새 구 발견: 송파구'. 캠퍼스 구역(한국체대, 송파)이 경계 너머까지 잡혀 있었다. 구 경계(자리)를 먼저 보고, 경계 밖에서만 구역의 구
    const det = Dist.detectSeoulDistrictStrict(O.lat - z / O.kz, O.lon + x / O.kx);
    let f = det ? dists.find(d => d.code === det.code) || null : null;
    if (!f) { const zc = zones?.activeAt?.(x, z); f = zc?.gu ? dists.find(d => d.code === Q.zoneGu[zc.id] || d.en.toLowerCase().startsWith(zc.gu)) || null : null; }
    // 9차: 시작한 구(세션 첫 1분, 깃든 시민이 사는 곳)는 '발견'이 아니라 조용히 방문으로만 적는다 (시작 22초 뒤 '새 구 발견'이 뜨던 것)
    if (f && !state.visited[f.code] && performance.now() < 6e4) { state.visited[f.code] = Date.now(); save(); return f; }
    if (f && !state.visited[f.code]) { state.visited[f.code] = Date.now(); reward(150, 0); /* 탐험 보상은 신의 경험치만: 깃든 시민의 지갑에 돈이 생기지 않게 (7차 비평) */ if (!window.__game?.governance?.district?.(f.name, `🗺️ 새 구 발견 (+150 XP, ${nK(state.visited)}/25)`, fmt(QT.district, { n: f.name, c: nK(state.visited) }))) onToast?.(fmt(QT.district, { n: f.name, c: nK(state.visited) })); if (open && tab === QI[20]) renderModal(); }
    return f;
  }

  const pool = (manifest.places || []).filter(p => p.x >= gr.x0 + 80 && p.x <= x1 - 80 && p.z >= gr.z0 + 80 && p.z <= z1 - 80);
  const pkA = a => a[Mf(Mrnd() * Mx(1, a.length))];
  const pickPair = (mn = 480, mx = 2400, want = 950) => {
    if (pool.length < 2) return [{ name: QF.p1, x: P.x + 120, z: P.z + 80 }, { name: QF.p2, x: P.x - 520, z: P.z - 340 }];
    const i0 = Mf(Mrnd() * pool.length), a = pool[i0]; let b = pool[(i0 + 1) % pool.length], bd = Infinity;
    for (const p of pool) if (p !== a) { const d = Mh(p.x - a.x, p.z - a.z); if (d >= mn && d <= mx && Ma(d - want) < bd) { bd = Ma(d - want); b = p; } }
    return [a, b];
  };
  let request = 0;
  const activate = (m, msg) => { request++; aft = null; actM = m; setExpanded(!D.body.classList.contains('mb-touch')); upMark(); upHud(true); if (open) toggle(false); if (msg) onToast?.(msg); return actM; };

  const nearDrop = o => o && Mh(P.x - o.atX, P.z - o.atZ) <= 85;
  const canReturn = o => !actM && o === state.returnTrip && nearDrop(o);
  function checkReturn(o) {
    if (canReturn(o)) return true;
    if (!actM && o && o === state.returnTrip) {
      if (open) renderModal();
      onToast?.('배달지 근처에서만 부탁을 받을 수 있어요.');
    }
    return false;
  }
  function withdraw() {
    delete state.returnTrip; save();
    if (open) renderModal();
  }
  async function loadShops(file) {
    try {
      const r = await fetch(assetUrl('chunks/' + file));
      if (r.ok) {
        const rows = await r.json();
        const points = manifest.stationShopPoints?.[file];
        if (Array.isArray(rows)) return points ? rows.concat(points) : rows;
      }
    } catch {}
  }
  // A return order can start while the first block is unloaded. Only
  // look again on approach and when the drawn doors change. Keep the
  // public entrance for a building and never save a streamed door.
  let checkedDoors;
  function followShop(m) {
    const pickup = m.phase === QI[18];
    if (pickup ? m.entrance : !m.back || m.toEntrance) return;
    const g = window.__game, doors = g?.scene?.userData?.shopEntrances;
    if (!doors || checkedDoors === doors || Mh(m.x - P.x, m.z - P.z) > 90) return;
    checkedDoors = doors;
    const at = shopPickups(g, m.x, m.z, m.targetName)?.get([m.x, m.z, m.targetName].join(','));
    if (!at) return;
    // Automatic travel is bound to the old pin. Take it on to the door.
    const under = g.map?.moving?.(m);
    m.x = at.x; m.z = at.z; m.walkTo = { x: m.x, z: m.z };
    if (pickup) m.entrance = at.entrance;
    else {
      m.toX = m.x; m.toZ = m.z; m.toEntrance = at.entrance;
      // A pin shifting towards the player earns no carried metres.
      m.closest = Mn(m.closest, Mx(26, Mh(m.x - m.px, m.z - m.pz)));
    }
    upMark();
    if (under && !g.map.moving(m)) g.map.travel?.(m);
  }

  async function startJob(kind, returning = false) {
    const back = returning === true ? state.returnTrip : returning;
    if (returning && !checkReturn(back)) return;
    // 아직 열리지 않은 직업은 일감 창에서 남은 조건을 보인다. 지금 하는 근무의 퇴근은 막지 않는다
    if (!jobLook(kind).open && globalThis.__koopDuty?.role !== kind) return showJob(kind);
    const token = ++request;
    if (DUTY.includes(kind)) {
      const started = await (await import('../jobs/duty.js')).clockIn(kind);
      if (started && actM?.setup) showDuty();
      return started;
    }

    if (kind === QI[15]) {
      const far = tripScale(rankOf(direct(kind))), [a, b] = pickPair(500, 2200 * far, 950 * far);
      return activate({ kind, phase: QI[18], title: QTI.taxi, fromName: a.name, toName: b.name, targetName: a.name, x: a.x, z: a.z, toX: b.x, toZ: b.z, fare: taxiMeter(window.__game, a.x, a.z, Mh(b.x - a.x, b.z - a.z)) }, fmt(QT.taxiStart, { from: a.name, to: b.name }));
    }
    if (kind === QI[14]) {
      const offer = state.returnTrip;
      let home, originRows;
      if (back) {
        // Revalidate a saved request against current shops, never navigate
        // to a stale sign or two shops with the same name on different blocks.
        const file = manifest.chunks?.[Mf(back.x / 500) + ',' + Mf(back.z / 500)]?.sFile;
        originRows = file && file === back.file ? await loadShops(file) : [];
        if (token !== request || !checkReturn(back)) return;
        if (!originRows) return onToast?.('가게 정보를 불러오지 못했어요. 다시 시도해 주세요.');
        const s = originRows.find(a => a?.[0] === back.x && a[1] === back.z && a[4] === back.shop && a[3] !== 6);
        if (!s) {
          withdraw();
          return onToast?.('가게에서 부탁을 거뒀어요. 다른 주문을 받을 수 있어요.');
        }
        home = { name: s[4], ...deliveryPoint(s, Q.pickupAreas?.[file]) };
      }
      // Start on this block. If it has no stores, try the closest tile
      // boundary first. Avoid downloading eight more lists in a busy area.
      const x = back ? back.atX : P.x, z = back ? back.atZ : P.z, tx = Mf(x / 500), tz = Mf(z / 500), tiles = [];
      for (let i = tx - 1; i <= tx + 1; i++) for (let j = tz - 1; j <= tz + 1; j++) {
        const file = manifest.chunks?.[i + ',' + j]?.sFile;
        if (file) tiles.push({ file, distance: i === tx && j === tz ? -1 :
          Mh(Mx(0, Ma(x - i * 500 - 250) - 250), Mx(0, Ma(z - j * 500 - 250) - 250)) });
      }
      const pickups = shopPickups(window.__game, x, z);
      let shop, snack, missing = false;
      for (const { file, distance } of tiles.sort((a, b) => a.distance - b.distance)) {
        if (back && distance > 160) break;
        const rows = file === back?.file ? originRows : await loadShops(file);
        if (token !== request) return;
        if (!rows) missing = true;
        if (!rows?.length) continue;
        // Rank by the walkable collection point, not by the interior sign.
        // At a shared door vary the shop without sending the player away.
        const areas = Q.pickupAreas?.[file], local = [], here = [];
        let best = Infinity, atDoor;
        for (const s of rows) {
          if (!Number.isFinite(s?.[0]) || !Number.isFinite(s[1])) continue;
          const publicDoor = deliveryPoint(s, areas);
          const point = publicDoor.entrance ? publicDoor : pickups?.get([s[0], s[1], s[4]].join(',')) || publicDoor;
          const d = Mh(point.x - x, point.z - z);
          if (back) {
            if (d > 160 || !s[4] || Mh(point.x - home.x, point.z - home.z) < 200) continue;
            // Food-service data includes study rooms. If no restaurant is
            // available nearby, allow a convenience-store meal instead.
            if (s[3] === 1 && /^(GS25|CU\b|세븐일레븐|이마트24)|편의점/i.test(s[4]) &&
                (!snack || d < snack.d)) snack = { name: s[4], ...point, d };
            if (s[3] !== 0 || /스터디|무인|독서실/.test(s[4])) continue;
          }
          if (point.entrance?.sill != null && d <= 2 && (!atDoor || d < atDoor[1].d)) atDoor = [s, point];
          if (d < best) best = d;
          if (d <= 10 && point.entrance) here.push([s, point]);
          else if (d <= best + 35) local.push([s, point, d]);
        }
        if (!Number.isFinite(best)) continue;
        const [s, point] = atDoor || pkA(here.length ? here : local.filter(a => a[2] <= best + 35));
        shop = { name: s[4] || QF.shop, ...point };
        if (!back && s[4] && s[3] !== 6) shop.from = { shop: s[4], x: s[0], z: s[1], file };
        break;
      }
      if (back && !checkReturn(back)) return;
      shop ||= snack;
      if (back && !shop) {
        if (missing) return onToast?.('가게 정보를 불러오지 못했어요. 다시 시도해 주세요.');
        // Only a confirmed empty search retires a request, never a network failure.
        withdraw();
        return onToast?.('근처에 수령할 음식이 없어요. 다른 주문을 받을 수 있어요.');
      }
      if (!shop) { const p = pkA(pool); shop = p ? { name: p.name + Q.shopSfx, x: p.x, z: p.z } : { name: QF.shopArea, x: P.x + 80, z: P.z + 60 }; }
      const far = tripScale(rankOf(direct(kind)));
      const nm = !home && (manifest.namedBuildings || []).filter(b => { const d = Mh(b[0] - shop.x, b[1] - shop.z); return d >= 380 && d <= 1600 * far; }), db = nm && pkA(nm);
      const destTile = db && manifest.chunks?.[`${Mf(db[0] / 500)},${Mf(db[1] / 500)}`];
      const dst = home || (db ? { name: db[3], ...deliveryPoint(db, Q.pickupAreas?.[destTile?.sFile], db[3]) } : pkA(pool) || { name: QF.p1, x: shop.x + 420, z: shop.z + 240 });
      // First favour, a familiar counter, or an occasional new shop. The
      // pattern is stable across reloads and rerolling the same job.
      const from = shop.from;
      const trip = from && db && destTile?.sFile && (!state.lastMeal || state.lastMeal === shopKey(from) ||
        (Mr(from.x * 10) + Mr(from.z * 10) + from.shop.length + (state.jobsDone.delivery || 0)) % 3 === 0)
        ? { ...from, atX: dst.x, atZ: dst.z } : null;
      checkedDoors = null;
      return activate({ kind, trip, offer, back: !!back, phase: QI[18], title: QTI.delivery, shopName: shop.name, toName: dst.name, targetName: shop.name, walkTo: shop.entrance && { x: shop.x, z: shop.z }, entrance: shop.entrance, toEntrance: dst.entrance, x: shop.x, z: shop.z, toX: dst.x, toZ: dst.z, fare: 4200 + Mr(Mh(dst.x - shop.x, dst.z - shop.z) * .011) * 100 }, fmt(QT.delStart, { shop: shop.name, to: dst.name }));
    }
    return actM;
  }

  const aim = (spot, message) => activate({
    kind: QI[17], phase: 'snap', title: QTI.photo, ...spot,
  }, message);
  function startPhoto(id) {
    if (id === walkId) {
      if (walk) return beginWalk();
      const token = ++request;
      return loadWalk().then(() => token === request ? beginWalk() : null, () => {
        if (token === request) onToast?.(english() ? 'Try opening the walk again.' : '산책을 다시 열어 주세요.');
        return null;
      });
    }
    const s = photos.find(p => p.id === id) || photos[0];
    if (s) return aim({ id: s.id, targetName: s.name, x: s.x, z: s.z }, fmt(QT.photoStart, { n: s.name }));
  }
  function beginWalk() {
    const next = walk.begin(state.orchard, walk.today(), english());
    return aim(next, fmt(QT.photoStart, { n: next.targetName }));
  }
  function capturePhoto() {
    if (actM?.kind !== QI[17]) return false;
    const shot = actM.id === walkId && walk.shoot(state.orchard, actM, P, walk.today(), english());
    if (shot && !shot.rows) {
      if (shot.resume) aim(shot.resume, shot.message);
      else onToast?.(shot.message);
      return false;
    }
    const d = Mh(P.x - actM.x, P.z - actM.z); if (d > 140) { onToast?.(fmt(QT.photoFar, { d: Mr(d) })); return false; }
    try { renderNow?.(); const th = photoThumbnail(renderer?.domElement); if (th) thumbs.set(actM.id, th); } catch {}
    if (shot) {
      state.orchard = shot.rows;
      if (shot.next) {
        save();
        aim(shot.next, shot.message);
      } else if (shot.xp) {
        state.photos[walkId] = { name: actM.targetName, takenAt: Date.now() };
        doneM(shot.xp, 0, shot.message, 1);
      } else {
        actM = null;
        upMark();
        upHud(true);
        onToast?.(shot.message);
      }
      return true;
    }
    const f = !state.photos[actM.id], xp = f ? 250 : 60; state.photos[actM.id] = { name: actM.targetName, takenAt: Date.now() };
    doneM(xp, f ? 2e3 : 500, fmt(QT.photoOk, { t: actM.targetName, xp }), 1); return true;
  }
  function toggleTimeMachineEra(force) {
    tmOn = force != null ? !!force : !tmOn; D.body.classList.toggle(QI[10], tmOn); env?.applyTod?.(tmOn ? 1 : 0);
    onToast?.(tmOn ? QT.tmOn : QT.tmOff); upHud(true); if (open) renderModal(); return tmOn;
  }
  const startTimeMachine = id => { const g = gates.find(x => x.id === id) || gates[0]; if (!tmOn) toggleTimeMachineEra(true); return activate({ kind: QI[13], phase: 'inspect', id: g.id, landmarkId: g.landmarkId, title: QTI.timemachine, targetName: g.name, x: g.x, z: g.z, hasHeroModel: g.hasHeroModel }, fmt(QT.tmStart, { n: g.name })); };

  function update(dt) {
    elap += dt;
    if (actM?.duty) { actM.step(dt); if (actM?.duty && !actM.idle) { bcn.m.position.x = actM.x; bcn.m.position.z = actM.z; bcn.m.visible = Mh(actM.x - P.x, actM.z - P.z) > 18; /* 곁에서는 기둥이 사람을 가린다 */ } }
    if (bcn.m.visible) { const gy = heightAt(bcn.m.position.x, bcn.m.position.z); bcn.m.rotation.y += dt * 1.8; bcn.m.position.y = gy + .15 + Ms(elap * 3) * .35; if (gateM.m.visible) gateM.m.position.y = gy; }
    if ((chkT += dt) >= .45) { chkT = 0; visitDistrictAt(P.x, P.z); }
    if ((hudT += dt) < .22) return;
    if (!actM) { hudT = 0; if (aft || side || hSig) restHud(); return; }
    const stepTime = hudT; hudT = 0;
    if (actM.duty) return upHud();
    const m = actM;
    // A flight can pass over a target before it reaches the pavement.
    if (window.__game?.map?.flyingTo?.(m)) return upHud();
    if (m.kind === QI[14] && st.mode === 'walk') followShop(m);
    const d = Mh(m.x - P.x, m.z - P.z);
    if (m.kind === QI[15] || m.kind === QI[14]) {
      const isT = m.kind === QI[15];
      if (m.back && m.offer !== state.returnTrip) {
        // A different tab took or replaced this request. Retire only
        // this route, without marking a different shop as a regular.
        actM = null; upMark(); upHud(true);
        if (open) renderModal();
        onToast?.('가게에서 부탁을 거뒀어요. 다른 주문을 받을 수 있어요.');
        return;
      }
      // The suit can hover at the door with nothing happening. Say why once.
      if (!isT && st.mode === 'fly' && m.hinted !== m.phase && d <= (m.phase === QI[18] ? 24 : 26)) {
        m.hinted = m.phase;
        onToast?.('내려서 걸어가야 물건을 주고받을 수 있어요.');
      }
      if (m.phase === QI[18] && (isT ? d <= 26 : canHandOver(st, m, m.entrance, d, 24, heightAt))) {
        m.phase = QI[19]; m.targetName = m.toName; m.x = m.toX; m.z = m.toZ;
        checkedDoors = null;
        if (!isT) m.walkTo = m.toEntrance && { x: m.x, z: m.z };
        upMark();
        m.closest = Mh(m.x - P.x, m.z - P.z);
        m.route = Mx(0, m.closest - 26);
        m.carried = 0; m.px = P.x; m.pz = P.z;
        m.t0 = elap; m.limit = limitOf(m.kind, m.route); m.hp = st.car?.hp ?? 100;
        const text = isT ? QT.taxiPick : m.route ? '🛵 {to}까지 80% 이상 직접 이동하면 +60 XP' : QT.delPick;
        onToast?.(fmt(text, { to: m.toName }));
      } else if (m.phase === QI[19]) {
        // Count only new ground toward the drop radius. A detour or
        // going slowly costs nothing. A jump skips that part permanently.
        // The suit flies at up to 280 m/s, so only a faster step is a jump.
        const left = Mn(m.closest, Mx(d, 26));
        if (!m.skipStep && Mh(P.x - m.px, P.z - m.pz) <= 300 * stepTime + 2)
          m.carried += m.closest - left;
        m.closest = left; m.px = P.x; m.pz = P.z; m.skipStep = false;
        if (isT ? d > 26 : !canHandOver(st, m, m.toEntrance, d, 26, heightAt)) { upHud(); return; }
        const xp = isT ? 200 + (st.mode === QI[26] ? 80 : 0) : 180 + (m.route > 0 && m.carried >= .8 * m.route ? 60 : 0);
        const regular = m.back && state.lastMeal === shopKey(m.offer);
        if (!isT && m.offer !== state.returnTrip) m.trip = null;
        else if (!isT) {
          if (m.back) state.lastMeal = shopKey(m.offer);
          if (m.trip) state.returnTrip = m.trip;
          else delete state.returnTrip;
        }
        const drove = st.mode === QI[26];
        const r = m.paid = finishJob(m.kind, { base: m.fare, xp: xp * longer(m.route), tip: quickTip(elap - m.t0, m.limit, m.route), jumped: jumpy(m), drove, hurt: drove && (st.car?.hp ?? 100) < m.hp - .5, quiet: 1 });
        const message = isT ? QT.taxiDone : regular ? '“또 와 주셨네요! 덕분에 오늘도 제때 먹겠어요.” ₩{fare} + {xp} XP'
          : m.back ? '“혼자 가게 보느라 끼니를 놓칠 뻔했어요. 고마워요!” ₩{fare} + {xp} XP'
          : m.trip ? '배달 완료! ₩{fare} + {xp} XP. 알바 앱에 가게의 부탁이 왔어요.' : QT.delDone;
        settled(m, r, fmt(message, { fare: r.won.toLocaleString(), xp: r.xp }), !isT && open);
      }
    } else if (m.kind === QI[13] && d <= 45) {
      const f = !state.gates[m.id], xp = f ? 300 : 50; state.gates[m.id] = Date.now();
      doneM(xp, f ? 2500 : 300, fmt(QT.tmDone, { t: m.targetName, xp, c: nK(state.gates) }));
    }
    upHud();
  }

  function addCard(done, t, s, btns, e = '') {
    const c = mkEl('div', { className: QI[23] + (done ? ' done' : ''), innerHTML: fmt(Q.cardTpl, { t, s, e, b: btns.map(([l], i) => `<button type=button data-i=${i}>${[QB.go, QB.mis, QB.warp].includes(l) ? l.replace(/^\S+\s+/, '') : l}</button>`).join('') }) }, bodyEl);
    c.querySelectorAll('button').forEach((el, i) => { el.onclick = btns[i][1]; });
    // 같은 이름 단추(지도에 표시 등)가 여러 카드에 있으므로 단추마다 카드 제목을 설명으로 이어 줌
    const tb = c.querySelector?.('b'); if (tb) { tb.id = `qcard-t${++qcN}`; c.querySelectorAll('button').forEach(el => el.setAttribute?.('aria-describedby', tb.id)); }
    lineIcons(c, D); return c;
  }
  // ---- 자격 시험(jobs/exam.js) ----
  const EX = 'exam'; let exam = null, wantJob = '';
  function showJob(k) { exam = null; tab = QI[22]; wantJob = k; open ? renderModal() : toggle(true); }
  async function startExam(k) {
    const s = k && jobLook(k); if (!s || s.open || !s.ready) return k && showJob(k);
    const M = await import('../jobs/exam.js').catch(() => null); if (!M) return onToast?.('시험지를 불러오지 못했어요. 다시 시도해 주세요.', true);
    tab = QI[22]; exam = { k, list: M.paper(k), need: M.PASS, i: 0, ok: 0, pick: -1 }; open ? renderModal() : toggle(true);
  }
  function renderExam() {
    const E = exam, R = career.RULES[E.k], q = E.list[E.i], done = !q, pass = E.ok >= E.need, box = mkEl('div', { className: 'q-exam' }, bodyEl);
    const line = (tag, text, cls = '') => mkEl(tag, { className: cls, textContent: text }, box), row = (...b) => { const e = mkEl('div', { className: 'qbtn-row' }, box); for (const [t, f] of b) mkEl('button', { type: 'button', textContent: t, onclick: f }, e); return e; };
    const back = () => showJob(E.k);
    line('b', R.lic);
    if (done) {
      line('h3', pass ? '합격했어요' : '아쉽게 떨어졌어요'); line('p', `${E.list.length}문제 가운데 ${E.ok}문제를 맞혔어요`);
      line('p', pass ? `이제 ${career.nameOf(E.k)} 일을 할 수 있어요` : `${E.need}문제를 맞히면 붙어요. 바로 다시 볼 수 있어요`);
      const start = (QSTAT.jobs || []).find(j => j[0] === E.k)?.[3] || '시작';
      pass ? row([start, () => { exam = null; toggle(false); void startJob(E.k); }], ['일감 보기', back]) : row(['다시 시험 보기', () => void startExam(E.k)], ['그만두기', back]);
    } else {
      line('small', `${E.i + 1}번째 문제, 모두 ${E.list.length}문제`); line('h3', q.q);
      const list = mkEl('div', { className: 'q-picks' }, box);
      q.a.forEach((t, i) => {
        const b = mkEl('button', { type: 'button', textContent: t, disabled: E.pick >= 0, onclick: () => { E.pick = i; if (i === q.right) E.ok++; renderModal(); } }, list);
        if (E.pick >= 0) b.className = i === q.right ? 'right' : i === E.pick ? 'wrong' : '';
      });
      const say = line('p', E.pick < 0 ? '' : E.pick === q.right ? '맞았어요' : `맞는 답은 ${q.a[q.right]}`); say.setAttribute?.('role', 'status');
      if (E.pick >= 0) row(['다음', () => {
        E.i++; E.pick = -1;
        if (!E.list[E.i] && E.ok >= E.need) { state.career[E.k] = Date.now(); save(); globalThis.__koopSfx?.cue?.('reward', .45); }
        renderModal();
      }]); else row(['그만두기', back]);
    }
    box.querySelector?.(E.pick >= 0 || done ? '.qbtn-row button' : '.q-picks button')?.focus?.();
  }
  /** 아직 닫힌 직업의 카드 내용: 채운 경력, 남은 시험, 실제 요건 */
  function lockedCard(k, desc, s) {
    const R = career.RULES[k];
    if (!R.n) return desc + `<span class="q-need"><span class="q-real">${R.real}</span></span>`;
    return desc + `<span class="q-need"><span>${R.what} ${s.n}번 중 ${s.have}번</span><i><u style="width:${s.have / s.n * 100}%"></u></i><span>${s.wait ? `먼저 열어야 하는 직업: ${career.nameOf(s.wait)}` : s.ready ? `경력을 채웠어요. ${R.lic}에 붙으면 열려요` : `그다음 ${R.lic}에 붙으면 열려요`}</span><span class="q-real">${R.real}</span><span class="q-real">경력 횟수는 게임에 맞게 줄인 추정이에요</span></span>`;
  }
  // A job can use the same sheet as its qualifying exam for setup and records.
  let dutySheet = null;
  function showDuty() {
    if (!actM?.duty || !actM.panel) return;
    dutySheet = actM; exam = null; tab = QI[22]; toggle(true);
  }
  function renderModal() {
    const screens = window.__game?.screens;
    screens?.header(modalEl.querySelector('.qpanel'), 2);
    const { roofs, titles, hopBest, tankN } = getRoofProgress();
    statsEl.textContent = fmt(Q.statsTpl, { lv: levelOf(state.xp), xp: state.xp.toLocaleString(), won: state.won.toLocaleString(), v: nK(state.visited), r: nK(roofs), h: hopBest > 1 ? fmt(Q.comboTpl, { h: hopBest }) : '', t: tankN ? fmt(Q.tankTpl, { t: tankN }) : '', p: nK(state.photos), pn: photos.length + 1, g: nK(state.gates) });
    const cs = window.__game?.cities?.summary(); cityStat.textContent = cs?.cities ? `🧭 도착 도장 ${cs.cities}/${cs.total}, 완성 ${cs.complete}` : ''; lineIcons(cityStat, D);
    for (const b of tabBtns) {
      const active = b.dataset.qtab === tab;
      b.classList.toggle(QI[27], active);
      b.setAttribute?.('aria-pressed', String(active));
    }
    if (bodyEl.dataset) bodyEl.dataset.section = tab;
    bodyEl.replaceChildren();
    if (tab === QI[22] && dutySheet && dutySheet === actM && !exam) {
      bodyEl.dataset.section = EX;
      return dutySheet.panel(bodyEl, () => toggle(false));
    }
    if (tab === QI[22] && exam) { if (bodyEl.dataset) bodyEl.dataset.section = EX; return renderExam(); }
    if (tab === QI[22]) {
      const rank = k => { const i = career.ORDER.indexOf(k); return i < 0 ? 99 : i; };
      const items = [...QSTAT.jobs || []].sort((a, b) => !jobLook(a[0]).open - !jobLook(b[0]).open || rank(a[0]) - rank(b[0]));
      for (const [id, t, desc, btn] of items) {
        const s = jobLook(id);
        if (!s.open) {
          const go = s.wait || career.RULES[id].go, can = (QSTAT.jobs || []).find(j => j[0] === go);
          addCard(0, t, lockedCard(id, desc, s), s.ready ? [['자격 시험 보기', () => startExam(id)]] : jobLook(go).open && can ? [[can[3], () => startJob(go)]] : [[`${career.nameOf(go)} 조건 보기`, () => showJob(go)]]);
          continue;
        }
        const back = state.returnTrip, actions = [[btn, () => startJob(id)]];
        const k = rankInfo(direct(id));
        const rank = `<span class="q-rank"><span>등급 ${k.name}</span>${k.pay ? ` <span>보수 +${k.pay}%</span>` : ''}${k.left ? ` <span>${k.left}번 더 하면 ${k.nextName}, 보수 +${k.nextPay}%</span>` : ''}</span>`;
        let detail = desc;
        if (id === QI[14] && canReturn(back)) {
          const name = escapeLabel(back.shop);
          detail = fmt('{shop}에서 온 부탁 “돌아오실 때 제 식사도 좀 받아다 주실래요?”', { shop: name });
          actions.push(['돌아가는 길 배달', () => startJob(id, back)]);
        }
        addCard(0, fmt(Q.jobDone, { t, n: state.jobsDone[id] || 0 }), detail + rank, actions);
      }
      screens?.jobs(bodyEl, items, state.jobsDone, state.won, jobLook, wantJob); wantJob = '';
    } else if (tab === QI[20]) for (const d of dists) {
      const g = !!state.visited[d.code], tag = d.status === 'enriched' ? QC.enriched : d.lm ? QC.spec + d.lm : QC.ready;
      addCard(g, `${d.name} (${d.en})`, tag + (roofs[d.name] ? fmt(QC.roofDone, { h: roofs[d.name] }) : QC.roofNone) + (titles[d.name] ? ' 👑' : ''), [[QB.go, async () => { toggle(false); await teleport(d.tx, d.tz); visitDistrictAt(d.tx, d.tz); onToast?.(fmt(Q.warpToast, { n: d.name, l: d.lm ? ', ' + d.lm : '' })); }]]);
    } else if (tab === QI[21]) {
      const token = ++cityTok;
      const card = (p, g) => {
        const th = thumbs.get(p.id);
        addCard(g, p.name, p.gu ? `${p.gu}, ${p.tip}` : p.tip, [[QB.go, async () => { const m = startPhoto(p.id); const offset = p.id === walkId ? 0 : 18; await teleport(m.x + offset, m.z + offset); }], [QB.mis, () => startPhoto(p.id)]], th ? `<img class="${QI[24]}" src="${th}" alt="${p.name}" />` : '');
      };
      for (const p of photos) card(p, !!state.photos[p.id]);
      const series = () => {
        if (token !== cityTok || !open || tab !== QI[21]) return;
        const page = walk.summary(state.orchard, walk.today(), english());
        card({ id: walkId, name: page.title, tip: page.tip }, page.got);
      };
      if (walk) series();
      else loadWalk().then(series, () => {
        if (token === cityTok && open && tab === QI[21]) onToast?.(english()
          ? 'Reopen Photos to retry the orchard walk.' : '사진 미션을 다시 열면 과수원 산책을 불러옵니다.');
      });
    } else if (tab === CTAB) {
      const tok = ++cityTok;
      cityMod().then(cd => {
        if (tok !== cityTok || tab !== CTAB || !open) return;
        const sm = cd.summary();
        // 전국 여행 요약(도장 수, 도시 사이 이동 거리 추정)과 공유 문구 복사: 모듈이 옛 판이면 없음
        // 여행 업적: 놀이마다 배지와 막대, 가장 가까운 다음 추천(지도 표시, 가기)
        // 오늘의 도시: 지금 도시(서울이면 가장 가까운 도시)의 날씨,장날,축제,야시장,맛
        // Locations in all directories reuse the ordinary map and travel actions.
        const directoryOptions = () => {
          const map = window.__game?.map;
          return {
            position: P, toXZ, cities: cd.core?.cities,
            beginCircuit: tour => { toggle(false); cd.startTour(tour.id, tour); },
            mark: map && ((x, z, label) => {
              toggle(false);
              map.dest = { x, z, label };
              onToast?.('🧭 ' + label);
            }),
            travel: (x, z, name) => { toggle(false); teleport(x, z, name); },
          };
        };
        // Ignore a slow download if the player chose another guide or left this tab.
        let selection = 0;
        const guide = (label, load, failure) => [label, async () => {
          const request = ++selection;
          const active = () => request === selection && open && tab === CTAB && tok === cityTok;
          try {
            const show = await load();
            if (active()) await show(directoryOptions(), cd);
          } catch {
            if (active()) onToast?.(failure);
          }
        }];
        // Only build the chosen group. Keep the picker mounted while cards change.
        const picker = mkEl('select', { id: 'q-city-section' }, bodyEl);
        picker.setAttribute?.('aria-label', '도시 도장 분류');
        for (const [value, textContent] of [
          ['overview', '오늘과 지역 탐방'], ['stamps', '도시별 도장'],
          ['routes', '교통과 시티 투어'], ['travel', '여행 수집 기록'],
          ['play', '지역 놀이와 날씨'], ['records', '업적과 저장'],
          ['all', '모든 카드 보기'],
        ]) mkEl('option', { value, textContent }, picker);

        const showTour = () => {
          if (cd.tourCard) {
            // Keep the journey open for province changes. Replace only this card.
            function showTours(previous) {
              const v = cd.tourCard(P.x, P.z);
              const card = addCard(v.got, v.title, v.desc, v.btns.map(([b, f, browse]) => [b, () => {
                if (!browse) { toggle(false); f(); return; }
                f();
                showTours(card);
              }]));
              if (previous) {
                previous.replaceWith(card);
                card.scrollIntoView?.({ block: 'nearest' });
              }
            }
            showTours();
          }
        };
        const drawGroup = key => {
          const show = name => key === 'all' || key === name;
          if (show('overview')) {
            if (cd.todayCard) {
              const v = cd.todayCard(P.x, P.z);
              if (v) {
                const actions = v.btns.map(([b, f]) => [b, () => { toggle(false); f(); }]);
                actions.push(
                  guide('당일 여행 짜기',
                    async () => (await import(new URL('../journey/itinerary-directory.js', import.meta.url).href)).openItinerary,
                    '당일 일정을 불러오지 못했습니다.'),
                  guide('지역 역 도장 수첩',
                    async () => (await import(new URL('../journey/rail-ledger.js', import.meta.url).href)).openRailLedger,
                    '등록 자료를 불러오지 못했습니다.'),
                  guide('철도 환승 길찾기',
                    async () => (await import(new URL('../journey/rail-transfer-directory.js', import.meta.url).href)).openRailPlanner,
                    '철도 경로를 불러오지 못했습니다.'),
                  guide('기차역과 터미널 연계 버스',
                    async () => (await import(new URL('../journey/connection-directory.js', import.meta.url).href)).openConnectionDirectory,
                    '버스 노선을 불러오지 못했습니다.'),
                );
                addCard(v.got, v.title, v.desc, actions);
                const explore = [
                  guide('지역 장날 찾기',
                    async () => (await import(new URL('../journey/market-directory.js', import.meta.url).href)).openMarketDirectory,
                    '장날 자료를 불러오지 못했습니다.'),
                  guide('착한가격 메뉴 퍼즐',
                    async () => (await import(new URL('../journey/meals/view.js', import.meta.url).href)).openMeals,
                    '메뉴 자료를 불러오지 못했습니다.'),
                  guide('마을회관 찾기',
                    async () => (await import(new URL('../journey/village-halls/view.js', import.meta.url).href)).openVillageHalls,
                    '마을회관 자료를 불러오지 못했습니다.'),
                  guide('지역 공연과 축제 기록',
                    async () => (await import(new URL('../journey/culture-calendar.js', import.meta.url).href)).openCultureCalendar,
                    '등록 자료를 불러오지 못했습니다.'),
                  guide('사진 명소 찾기',
                    async () => (await import(new URL('../journey/album-directory.js', import.meta.url).href)).openAlbumDirectory,
                    '사진 명소를 불러오지 못했습니다.'),
                  guide('농산물 산지 탐방',
                    async () => (await import(new URL('../journey/crops/view.js', import.meta.url).href)).openCropTrail,
                    '산지 기록을 불러오지 못했습니다.'),
                  guide('저수지와 물길 퍼즐',
                    async () => (await import(new URL('../journey/waterways/view.js', import.meta.url).href)).openWaterways,
                    '저수지 자료를 불러오지 못했습니다.'),
                  guide('보호수 탐방',
                    async () => (await import(new URL('../journey/tree-directory.js', import.meta.url).href)).openTreeDirectory,
                    '등록 자료를 불러오지 못했습니다.'),
                  guide('공공도서관 장서와 열람석',
                    async () => (await import(new URL('../journey/reading-directory.js', import.meta.url).href)).openReadingDirectory,
                    '등록 자료를 불러오지 못했습니다.'),
                  guide('지역 국가유산 찾기',
                    async () => (await import(new URL('../journey/heritage-directory.js', import.meta.url).href)).openHeritageDirectory,
                    '등록 자료를 불러오지 못했습니다.'),
                  guide('옛 학교 연표',
                    async () => (await import(new URL('../journey/school-years.js', import.meta.url).href)).openSchoolYears,
                    '등록 자료를 불러오지 못했습니다.'),
                  guide('박물관과 미술관',
                    async () => (await import(new URL('../journey/museum-directory.js', import.meta.url).href)).openMuseumDirectory,
                    '등록 자료를 불러오지 못했습니다.'),
                ];
                if (!cd.tour?.saved?.active) explore.unshift(guide('시군 순환 코스',
                  async () => (await import(new URL('../journey/district-tour-directory.js', import.meta.url).href)).openDistrictTours,
                  '순환 코스를 불러오지 못했습니다.'));
                addCard(false, '지역 탐방', '', explore);
              }
            }
            if (cd.tour?.saved?.active) showTour();
          }
          if (show('records')) {
            if (cd.achieveCard) { const v = cd.achieveCard(P.x, P.z); addCard(v.got, v.title, v.desc, v.btns.map(([b, f]) => [b, () => { toggle(false); f(); }])).classList.add('q-passport'); }
            // 여행 돌아보기: 도장 50개면 열리는 한 장 요약
            if (cd.reviewCard) { const v = cd.reviewCard(); addCard(v.got, v.title, v.desc, []); }
            if (cd.summaryCard) { const j = cd.summaryCard(); addCard(j.got, j.title, j.desc, [['📋 공유 문구 복사', () => cd.copyShare()]]); }
            // 기념품 상자(도시 첫 도장 때 그 고장 기념품)
            if (cd.capsuleCard) {
              const v = cd.capsuleCard();
              addCard(false, v.title, v.desc, [[v.label, v.open]]);
            }
            if (cd.souvenirCard) { const v = cd.souvenirCard(); addCard(v.got, v.title, v.desc, []); }
            // 친구 엽서: 게임 주마다 다른 광역시 친구가 권한 명소, 버튼은 그 명소로 순간이동
            if (cd.mailCard) { const v = cd.mailCard(); addCard(v.got, v.title, v.desc, v.go ? [['✉️ 엽서 명소로', () => { toggle(false); v.go(); }]] : []); }
            // 광역시 기념품 선반: 광역시마다 도장 5개면 선반에 하나
            if (cd.shelfCard) { const v = cd.shelfCard(); addCard(v.got, v.title, v.desc, []); }
            if (cd.toastCard) { const v = cd.toastCard(); addCard(v.got, v.title, v.desc, v.btns.map(([b, f]) => [b, () => { toggle(false); f(); }])); }
            if (cd.saveCard) { const v = cd.saveCard(); addCard(v.got, v.title, v.desc, v.btns.map(([b, f]) => [b, () => { toggle(false); f(); }])); }
            if (cd.weekCard) { const v = cd.weekCard(); addCard(v.got, v.title, v.desc, v.btns); }
          }
          if (show('play')) {
            addCard(false, english() ? 'Light workshop' : '빛 작업실',
              english() ? 'Guide a beam through a virtual museum and design your own light art.' :
                '가상 과학관에서 빛을 움직이고 나만의 작품을 설계해 보세요.',
              [guide(english() ? 'Visit the light workshop' : '빛 작업실 입장', async () => {
                const { openLight } = await import(new URL('../journey/light/index.js', import.meta.url).href);
                return () => openLight(english());
              }, '빛 작업실을 다시 열어 주세요.')]);
            addCard(false, '서울 소개 수첩', '지인의 소개로 서울 시민을 만나세요. 평일과 휴일 약속을 비교하거나 연남동 축제의 배달과 추리 임무에 도전하세요.', [
              guide('소개 수첩 열기', async () => {
                const { showNotebook } = await import('../god/introductions/open.js');
                return () => showNotebook(cd.concerts);
              }, '소개 수첩을 열 수 없습니다. 다시 시도해 주세요.'),
            ]);
            addCard(false, '되감기 탐정', '동네 사람들의 하루를 되감아 잃어버린 물건의 행방을 추리하세요.', [
              guide('수사 수첩 열기', async () => {
                const { showNotebook } = await import('../god/rewind/notebook.js');
                return () => showNotebook(window.__game);
              }, '사건 수첩을 불러오지 못했습니다. 다시 시도해 주세요.'),
            ]);
            const en = english();
            addCard(false, en ? 'Until the first train' : '첫차까지',
              en ? 'Get home from Hongdae with 20,000 won in a story wallet.' : '홍대에서 이야기 속 2만 원으로 집에 돌아가세요.',
              [guide(en ? 'Choose a night' : '오늘 밤을 고르세요', async () => {
                const {openNight} = await import('../journey/first-train/index.js');
                return () => {
                  let storage;
                  try { storage = window.localStorage; } catch {}
                  const owner = selection;
                  openNight({
                    active: () => owner === selection && open && tok === cityTok && tab === CTAB,
                    addCard, storage, english: english(), back: () => picker.onchange(),
                    reset() {
                      while (picker.nextSibling) picker.nextSibling.remove();
                      bodyEl.scrollTop = 0;
                      window.__i18n?.releaseDetached?.();
                    }
                  });
                };
              }, en ? 'Reopen the story to retry.' : '이야기를 다시 열어 주세요.')]);
            // 동네 영웅: 광역시마다 지어낸 동네 사람의 부탁 세 가지
            // 야시장 밤참 길: 주말 밤 노점 4곳
            // 날씨 도장: 광역시에서 눈,비 속을 1분
            if (cd.wxCard) { const v = cd.wxCard(); addCard(v.got, v.title, v.desc, []); }
            if (cd.bitesCard) { const v = cd.bitesCard(); addCard(v.got, v.title, v.desc, v.go ? [['🏮 야시장으로', () => { toggle(false); v.go(); }]] : []); }
            // 야시장 간식 도장: 19시 뒤 열린 야시장 안을 걷다 가끔 찾는 간식 노점
            if (cd.findsCard) { const v = cd.findsCard(); addCard(v.got, v.title, v.desc, v.go ? [['🍢 야시장으로', () => { toggle(false); v.go(); }]] : []); }
            // 물수제비: 물가에서 Shift+K 두 번, 자리마다 최고 기록
            if (cd.skipCard) { const v = cd.skipCard(); addCard(v.got, v.title, v.desc, []); }
            addCard(false, '이삿날', '이웃 여덟 명의 짐을 싣고, 새집을 꾸미고, 짜장면 한 그릇을 나눠요.', [
              guide('이사 돕기', async () => {
                const { showMovingDay } = await import('../journey/move/open.js');
                return () => showMovingDay(cd);
              }, '이삿날 수첩을 열지 못했습니다.'),
            ]);
            // 고양이 도감: 지방 도시 골목의 길고양이와 친해진 털 무늬
            if (cd.catsCard) {
              const v = cd.catsCard();
              addCard(v.got, v.title, v.desc, [
                guide('고양이로 하루', async () => {
                  const { openAlley } = await import('../journey/alley/open.js');
                  return () => openAlley(cd, THREE);
                }, '골목을 열 수 없어요.'),
              ]);
            }
            // 시장 심부름: 광역시 전통시장 가게 주인의 작은 배달
            if (cd.errandCard) { const v = cd.errandCard(); addCard(v.got, v.title, v.desc, []); }
            // 제기차기: 지방 도시 명소,공원에서 한 판, 도시마다 최고 기록
            if (cd.jegiCard) { const v = cd.jegiCard(); addCard(v.got, v.title, v.desc, []); }
            // 윷놀이: 지방 도시 명소,공원, 동네 어르신과, 도시마다 승패
            if (cd.yutCard) { const v = cd.yutCard(); addCard(v.got, v.title, v.desc, []); }
            // 종이배: 지방 도시 물가, 도시마다 가장 멀리 간 종이배
            if (cd.boatCard) { const v = cd.boatCard(); addCard(v.got, v.title, v.desc, []); }
            // 광장 비둘기: 낮에 가만히 서 있으면 곁으로 오는 비둘기, 도시마다
            if (cd.pigeonCard) { const v = cd.pigeonCard(); addCard(v.got, v.title, v.desc, []); }
            // 연날리기: 낮에 바닷가,강변,언덕 위 공원에서 60초 버티기, 도시마다
            if (cd.kiteCard) { const v = cd.kiteCard(); addCard(v.got, v.title, v.desc, []); }
            // 물고기 도감: 지방 도시 물가 낚시, 처음 잡은 고기마다
            if (cd.fishCard) { const v = cd.fishCard(); addCard(v.got, v.title, v.desc, []); }
            if (cd.clamCard) { const v = cd.clamCard(); addCard(v.got, v.title, v.desc, []); }
            // 거리 공연: 저녁 버스커의 한 곡을 끝까지, 도시마다
            if (cd.buskCard) { const v = cd.buskCard(); addCard(v.got, v.title, v.desc, []); }
            // 소풍 보물찾기: 그날의 소풍 자리에서 돌 밑 쪽지 5장, 도시마다
            if (cd.picnicCard) { const v = cd.picnicCard(); addCard(v.got, v.title, v.desc, []); }
            // 눈사람: 지방 도시에 눈 올 때 굴려 만들기, 도시마다
            if (cd.snowCard) { const v = cd.snowCard(); addCard(v.got, v.title, v.desc, []); }
            // 밤바다 작은 불꽃 쇼: 밤 15분마다 90초, 자리마다 끝까지 보기
            if (cd.fireCard) { const v = cd.fireCard(); addCard(v.got, v.title, v.desc, []); }
            // 돌탑 쌓기: 지방 도시 숲,공원,바위 땅, 도시마다 가장 높은 탑
            if (cd.stoneCard) { const v = cd.stoneCard(); addCard(v.got, v.title, v.desc, []); }
            // 물웅덩이 첨벙: 비 오는 지방 도시, 도시마다 첨벙 10번
            if (cd.puddleCard) { const v = cd.puddleCard(); addCard(v.got, v.title, v.desc, []); }
            // 비눗방울: 지방 도시 공원,운동장, 바람 따라 가장 멀리
            if (cd.bubbleCard) { const v = cd.bubbleCard(); addCard(v.got, v.title, v.desc, []); }
            // 종이비행기: 지방 도시 공원,운동장,모래사장, 도시마다 가장 멀리
            if (cd.planeCard) { const v = cd.planeCard(); addCard(v.got, v.title, v.desc, []); }
            // 야호 메아리: 지방 도시 언덕,숲,모래사장, 도시마다 가장 먼 메아리
            if (cd.echoCard) { const v = cd.echoCard(); addCard(v.got, v.title, v.desc, []); }
            if (cd.heroCard) { const v = cd.heroCard(P.x, P.z); addCard(v.got, v.title, v.desc, v.go ? [['🦸 다음 부탁 자리로', () => { toggle(false); v.go(); }]] : []); }
          }
          if (show('routes')) {
            addCard(false, english() ? 'Thirty seconds at the bus stop' : '정류장의 30초',
              english() ? 'Would you wait for a runner? Compare three evenings and run a bus service.' :
                '뛰어오는 사람을 기다릴까요? 세 사람의 저녁을 비교하고 버스를 운영해 보세요.',
              [guide(english() ? 'Open the timetable' : '운행 수첩 열기', async () => {
                const { openThirty } = await import(new URL('../journey/thirty/index.js', import.meta.url).href);
                return () => openThirty(english());
              }, '운행 수첩을 다시 열어 주세요.')]);
            if (!cd.tour?.saved?.active || key !== 'all') showTour();
            // 광역시 기차 순례: 하루 안에 기차로 광역시 5곳, 오늘 진행과 다음 기차
            if (cd.hopperCard) { const v = cd.hopperCard(P.x, P.z); addCard(v.got, v.title, v.desc, v.btns.map(([b, f]) => [b, () => { toggle(false); f(); }])); }
            // 철도 여행자(KTX,SRT 역 도장): 노선마다, '다음 역으로'는 그 노선의 가장 가까운 미도장 역으로
            for (const c of cd.railCards?.(P.x, P.z) || []) addCard(c.got, c.title, c.desc, c.go ? [['🚄 다음 역으로', () => { toggle(false); c.go(); }]] : []);
          }
          if (show('travel')) {
            addCard(false, english() ? 'Seoul neighbourhood co-op' : '서울 이웃 협동조합',
              english() ? 'Try seven local jobs and carry parcels across eight districts.' : '일감 일곱 가지를 골라 서울 여덟 구에 꾸러미를 전하세요.',
              [guide(english() ? 'Open co-op journal' : '조합 수첩 열기', async () => {
                const { openMoving } = await import(new URL('../journey/moving-day/index.js', import.meta.url).href);
                return options => openMoving({
                  ...options, english: english(), districts: dists,
                  current: () => Dist.detectSeoulDistrictStrict(O.lat - P.z / O.kz, O.lon + P.x / O.kx)?.code
                });
              }, '조합 수첩을 다시 열어 주세요.')]);
            // 엽서 앨범: 지방 사진 명소 구도와 저장한 엽서
            if (cd.albumCard) {
              const v = cd.albumCard(P.x, P.z);
              const actions = v.btns.map(([b, f]) => [b, () => { toggle(false); f(); }]);
              actions.push(guide('사진 명소 찾기',
                async () => (await import(new URL('../journey/album-directory.js', import.meta.url).href)).openAlbumDirectory,
                '사진 명소를 불러오지 못했습니다.'));
              addCard(v.got, v.title, v.desc, actions);
            }
            // 맛보기 기록: 맛 지도 장소에서 Shift+T 로 맛본 그 고장 요리
            if (cd.tasteCard) { const v = cd.tasteCard(P.x, P.z); addCard(v.got, v.title, v.desc, v.btns.map(([b, f]) => [b, () => { toggle(false); f(); }])); }
            if (cd.legendCard) { const v = cd.legendCard(P.x, P.z); addCard(v.got, v.title, v.desc, v.btns.map(([b, f]) => [b, () => { toggle(false); f(); }])); }
            if (cd.sunCard) { const v = cd.sunCard(P.x, P.z); addCard(v.got, v.title, v.desc, v.btns.map(([b, f]) => [b, () => { toggle(false); f(); }])); }
            if (cd.metroCard) { const v = cd.metroCard(P.x, P.z); addCard(v.got, v.title, v.desc, v.btns.map(([b, f]) => [b, () => { toggle(false); f(); }])); }
            if (cd.viewCard) { const v = cd.viewCard(P.x, P.z); addCard(v.got, v.title, v.desc, v.go ? [['🏔️ 다음 전망 지점으로', () => { toggle(false); v.go(); }]] : []); }
            if (cd.quizCard) { const v = cd.quizCard(); addCard(v.got, v.title, v.desc, v.btns); }
            if (cd.passCard) { const v = cd.passCard(); addCard(v.got, v.title, v.desc, []); }
            // 팽이치기: 지방 도시 광장,인도와 얼음판, 도시마다 가장 오래 돈 팽이
            if (cd.topCard) { const v = cd.topCard(); addCard(v.got, v.title, v.desc, []); }
            // 바람개비: 지방 도시 바닷가,강변,언덕 위 공원에서 바람을 안고, 도시마다 가장 빨리 돈 rpm
            if (cd.pinwheelCard) { const v = cd.pinwheelCard(); addCard(v.got, v.title, v.desc, []); }
            // 투호: 지방 도시 명소 마당에서 화살 10개, 도시마다 가장 높은 점수
            if (cd.tuhoCard) { const v = cd.tuhoCard(); addCard(v.got, v.title, v.desc, []); }
            // 별똥별 소원: 맑은 밤 하늘 보기, 유성우마다 첫 소원
            if (cd.meteorCard) { const v = cd.meteorCard(); addCard(v.got, v.title, v.desc, []); }
            if (cd.bellCard) { const v = cd.bellCard(); addCard(v.got, v.title, v.desc, []); }
            if (cd.festCard) { const f = cd.festCard(P.x, P.z); addCard(f.got, f.title, f.desc, f.go ? [['🎉 지금 축제로', () => { toggle(false); f.go(); }]] : []); }
            if (cd.marketCard) {
              const m = cd.marketCard(P.x, P.z);
              const buttons = m.go ? [['🧺 가장 가까운 장으로', () => { toggle(false); m.go(); }]] : [];
              buttons.push(guide('지역 장날 찾기',
                async () => (await import(new URL('../journey/market-directory.js', import.meta.url).href)).openMarketDirectory,
                '장날 자료를 불러오지 못했습니다.'));
              addCard(m.got, m.title, m.desc + (m.haggle || ''), buttons);
            }
            for (const c of cd.photoCards?.(P.x, P.z) || []) addCard(c.got, c.title, c.desc, c.go ? [['📸 다음 명소로', () => { toggle(false); c.go(); }]] : []);
            for (const c of cd.foodCards?.(P.x, P.z) || []) {
              const actions = c.btns || [[QB.go, c.go]];
              addCard(c.got, c.title, c.desc, actions.map(([b, f]) => [b, () => { toggle(false); f(); }]), `<small>${c.blurb}</small>`);
            }
          }
          if (show('stamps')) {
            addCard(sm.cities > 0, `🧭 도착 도장 ${sm.cities}/${sm.total}, 완성 ${sm.complete}`, '서울 밖 도시에 들어서면 이름 배너와 첫 도착 도장, 도시 안 명소,역 근처(200~350m)에 가면 발견 도장. / 검색으로 해운대, 경주 첨성대 등', []);
            // Materialize a single page. Freeze the order while this modal is open.
            const cities = cd.cityPages?.(P.x, P.z) ?? cd.cards(P.x, P.z);
            const appendCities = start => {
              if (tok !== cityTok || tab !== CTAB || !open) return;
              const end = Math.min(cities.length, start + 18);
              let first;
              for (const c of cities.slice(start, end)) {
                const actions = c.here ? [['🧭 다음 발견 표시', () => { toggle(false); cd.mark(P.x, P.z); }]]
                  : [[QB.go, () => { toggle(false); c.go(); }]];
                const card = addCard(c.got, c.title, c.desc, actions);
                first ||= card;
              }
              if (end < cities.length) {
                const more = addCard(false, '도시 도장', end + ' / ' + cities.length, [['도시 더 보기', () => {
                  more.remove();
                  appendCities(end);
                }]]);
              }
              if (start) first?.querySelector('button')?.focus({ preventScroll: true });
            };
            appendCities(0);
          }
        };
        picker.onchange = () => {
          if (!open || tok !== cityTok || tab !== CTAB) return;
          ++selection;
          while (picker.nextSibling) picker.nextSibling.remove();
          bodyEl.scrollTop = 0;
          window.__i18n?.releaseDetached?.();
          drawGroup(picker.value);
        };
        drawGroup('overview');
      }).catch(() => {});
    } else if (tab === ATAB) {
      const tok = ++cityTok;
      import(new URL('../ui/things-to-do.js', import.meta.url).href).then(td => {
        if (tok !== cityTok || tab !== ATAB || !open) return;
        for (const [, rows] of td.THINGS) for (const [what, where, to] of rows) if (to?.length) addCard(0, what, where, to.map(t => [t[0] || '바로 이동', () => td.goThing(window.__game, what, t, { toast: onToast, leave: () => toggle(false) })]));
      }).catch(() => {});
    } else if (tab === GTAB) {
      const tok = ++cityTok;
      cityMod().then(cd => {
        if (tok !== cityTok || tab !== GTAB || !open) return;
        for (const g of cd.guide?.() || []) addCard(0, g.title, g.desc, []);
      }).catch(() => {});
    } else if (tab === MTAB) {
      const tok = ++cityTok;
      cityMod().then(cd => {
        if (tok !== cityTok || tab !== MTAB || !open || !cd.mapView) return;
        // 같은 시도를 다시 고르면 닫힘. 다시 그린 뒤 고른 단추에 초점(키보드로 이어 고르기)
        const v = cd.mapView(mapSel, { stats: false }), bs = v.provs.filter(p => p.n);
        const pick = k => { mapSel = mapSel === k ? -1 : k; mapFocus = bs.findIndex(p => p.k === k); renderModal(); };
        addCard(v.got, v.title, v.desc, bs.map(p => [p.label, () => pick(p.k)]));
        bodyEl.querySelectorAll?.('.jmap [data-prov]').forEach(el => { el.onclick = () => pick(+el.dataset.prov); });
        if (v.detail) addCard(v.detail.got, v.detail.title, v.detail.desc, []);
        if (mapFocus >= 0) { bodyEl.querySelector?.(`button[data-i="${mapFocus}"]`)?.focus?.(); mapFocus = -1; }
      }).catch(() => {});
    } else if (tab === QI[13]) {
      addCard(tmOn, Q.era.title, Q.era.desc, [[tmOn ? QB.eraOn : QB.eraOff, () => toggleTimeMachineEra()]]);
      for (const g of gates) addCard(!!state.gates[g.id], g.name, `${g.gu}, ${g.desc}`, [[QB.warp, async () => { startTimeMachine(g.id); await teleport(g.x + 18, g.z + 24); }]]);
    }
  }
  const toggle = force => {
    const was = open; open = force != null ? !!force : !open; modalEl.style.display = open ? 'flex' : 'none';
    if (open) { D.pointerLockElement && D.exitPointerLock(); renderModal(); if (!was) { qReturn = D.activeElement; (tabBtns.find(b => b.dataset.qtab === tab) || tabBtns[0])?.focus?.(); } }
    else if (was) { dutySheet = exam = null; try { qReturn?.focus?.(); if (D.activeElement && D.activeElement !== D.body && modalEl.contains?.(D.activeElement)) D.activeElement.blur?.(); } catch {} qReturn = null; }
    if (was && !open) {
      // Every tab rebuilds from game state. Detach images, SVGs and handlers
      // after focus returns, and invalidate pending city, guide or map renders.
      ++cityTok;
      mapFocus = -1;
      bodyEl.replaceChildren();
      window.__i18n?.releaseDetached?.();
    }
    return open;
  };

  tabBtns.forEach(b => { b.onclick = () => { dutySheet = exam = null; tab = b.dataset.qtab; renderModal(); bodyEl.scrollTop = 0; }; });
  modalEl.querySelector(QI[8]).onclick = () => toggle(false); modalEl.onclick = e => { if (e.target === modalEl) toggle(false); };
  const qb = D.getElementById(QI[9]); if (qb) qb.onclick = () => { toggle(); qb.blur(); };
  visitDistrictAt(st.pos.x, st.pos.z);

  return {
    get returnOffer() { return canReturn(state.returnTrip) ? { name: state.returnTrip.shop } : null; },
    get open() { return open; }, get activeMission() { return actM?.idle ? null : actM; }, get timeMachineOn() { return tmOn; },
    // 번들 밖 다른 모듈(public/journey 지방 도시 도장)이 주는 XP,원
    addXp: (xp, won = 0) => xp > 0 && won >= 0 && (reward(xp, won), upHud(true), open && renderModal(), true),
    // 길거리 택시와 119 (public/carjack): 하는 동안 한 줄, 마치면 셈. rank는 갈 거리를 정할 때
    finishJob: (kind, o) => { const r = finishJob(kind, o); upHud(true); return r; },
    // 근무: 일감 칸을 맡기고(m), 돌려받는다(null)
    duty: m => { if (m) { if (actM !== m) { request++; aft = null; actM = m; setExpanded(!D.body.classList.contains('mb-land')); if (open) toggle(false); } } else if (actM?.duty) { if (dutySheet) toggle(false); actM = null; } upMark(); upHud(true); },
    // Players update their scorecards in place. Keep each save distinct
    // from the previous snapshot when another tab buys a pass.
    saveFootball: data => { state.football = { ...data }; save(); },
    showDuty, saveBaseball: data => { state.baseball = { ...data }; save(); },
    get dutyNow() { return actM?.duty ? actM : null; },
    side: o => { if (!o && !side) return; side = o || null; if (side) aft = null; if (!o) upHud(true); },
    rank: k => rankOf(direct(k)),
    jobLook, startExam, state, toggle, startJob, addWon, payPass, refreshPass, startPhoto, capturePhoto, startTimeMachine, toggleTimeMachineEra, visitDistrictAt, update,
    onTeleport: pos => { visitDistrictAt(pos.x, pos.z); upMark(); upHud(true); },
    stats: () => ({ xp: state.xp, won: state.won, visitedDistricts: nK(state.visited), photosTaken: nK(state.photos), gatesVisited: nK(state.gates), jobsDone: { ...state.jobsDone }, activeKind: actM?.kind || null, timeMachineOn: tmOn }),
    dispose: () => {
      flushReward();
      globalThis.removeEventListener?.('pagehide', flushReward);
      globalThis.removeEventListener?.('storage', onWalletChange);
      globalThis.removeEventListener?.('koop:body-save', beforeBody);
      globalThis.removeEventListener?.('koop:body', afterBody);
      request++; cityTok++; D.body.classList.remove(QI[10]); scene.remove(root); [bcn.g, bcn.mat, gateM.g, gateM.mat].forEach(o => o.dispose()); hudEl.remove(); modalEl.remove(); },
  };
}
