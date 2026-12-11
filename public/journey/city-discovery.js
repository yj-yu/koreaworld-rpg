// 지방 도시 도착 배너, 도시별 발견 목록, 도장 모으기 (Vite 번들 밖, 서울 밖에 처음 나갔을 때 한 번 받음)
// 판정은 city-core.js, 데이터는 city-data.js(scripts/bake-city-discovery.mjs). 도장은 localStorage 'koreaCityStamps' 에 저장.
// main.js updateHud 가 서울 밖일 때 tick(x, z)를 부르고, 퀘스트 창(J) '전국 도시' 탭이 cards()로 목록을 그린다.
import { CITY_DATA } from './city-data.js';
import { createCityCore } from './city-core.js';
import { FOOD_DATA } from './food-data.js';

export const STORE_KEY = 'koreaCityStamps';
const KIND_ICON = { r: '🚉', s: '🚉', l: '📍', p: '🌳', a: '🏘️', m: '🧺', f: '🍜' };
const fmtD = d => (d < 1e3 ? `${Math.round(d)}m` : `${(d / 1e3).toFixed(1)}km`);

// 보상(퀘스트 XP, 원): 새 도장마다 한 번. 25구 첫 방문(150 XP, 1,000원)과 비슷한 크기
export const REWARD = { arrive: [120, 1000], spot: [50, 500], complete: [250, 3000], food: [40, 400], foodComplete: [200, 2000] };

export function createCityDiscovery({ toast, toXZ, teleport, G, reward }) {
  if (G?.cities) return G.cities; // main.js(서울 밖 첫 진입)와 퀘스트 탭이 같은 하나를 씀
  const D = document;
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch {}
  const core = createCityCore(CITY_DATA, toXZ, saved, FOOD_DATA);
  const save = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(core.saved)); } catch {} };

  const css = D.createElement('style');
  css.textContent = `#city-banner{position:fixed;left:50%;top:14%;transform:translate(-50%,-8px);z-index:40;pointer-events:none;text-align:center;color:#fff;opacity:0;transition:opacity .6s,transform .6s;text-shadow:0 2px 8px #000a;font-family:inherit}
#city-banner.on{opacity:1;transform:translate(-50%,0)}
#city-banner .cb-sub{font-size:13px;letter-spacing:.3em;opacity:.85}
#city-banner .cb-name{font-size:44px;font-weight:800;margin:2px 0 4px;letter-spacing:.08em}
#city-banner .cb-line{width:220px;height:2px;margin:0 auto 8px;background:linear-gradient(90deg,#fff0,#ffd36b,#fff0)}
#city-banner .cb-meta{font-size:13px;opacity:.95}
#city-banner .cb-list{margin-top:8px;font-size:12px;line-height:1.6;opacity:.9}
#city-banner .cb-list s{opacity:.55}
#city-banner .cb-blurb{max-width:420px;margin:6px auto 0;font-size:12px;line-height:1.5;opacity:.9}
@media (max-width:600px),(max-height:500px){#city-banner{top:9%;width:86vw}#city-banner .cb-name{font-size:30px}#city-banner .cb-list{font-size:11px;line-height:1.45}}`;
  D.head.appendChild(css);
  const el = Object.assign(D.createElement('div'), { id: 'city-banner' });
  el.setAttribute('aria-live', 'polite');
  D.body.appendChild(el);
  let hideT = 0, lastX = 0, lastZ = 0, markD = null, prevD = null, hintV = null;
  // 지도 목적지(G.map.dest, 미니맵 가장자리 방향 점, 차에서 Z 자동 주행)를 다음 미발견 지점에 빌려 씀. 다른 모듈처럼 앞 목적지를 기억했다 돌려줌
  const map = () => G?.map;
  const unmark = () => { const m = map(); if (m && markD && m.dest === markD) m.dest = prevD || null; markD = prevD = null; };
  function mark(x = lastX, z = lastZ, quiet = false) {
    const m = map(), nx = core.nextSpot(x, z);
    if (!m || !nx) { unmark(); return null; }
    if (!markD || m.dest !== markD) prevD = m.dest || null;
    m.dest = markD = { x: nx.spot.x, z: nx.spot.z, label: nx.spot.name };
    if (!quiet) toast?.(`🧭 다음 발견 ${nx.spot.name} ${fmtD(nx.d)}, 지도에 표시 (차에서 Z: 자동 주행)`);
    return nx;
  }

  const strike = (list, got) => list.map(s => (got[s.id] ? `<s>${KIND_ICON[s.kind] || '📍'} ${s.name}</s>` : `${KIND_ICON[s.kind] || '📍'} ${s.name}`));
  function show(html) { el.innerHTML = html; el.classList.add('on'); clearTimeout(hideT); hideT = setTimeout(() => el.classList.remove('on'), 5200); }
  // 광역시 시장,먹거리 줄: 맛 지도 진행과 소개 글(한국어, 영어 화면이면 i18n 이 en.json 으로 바꿈)
  const foodHtml = c => (c.food.length ? `<div class="cb-meta">🍜 맛 지도 ${core.foodProgress(c).got}/${c.food.length}: ${strike(c.food, core.saved.food).join(', ')}</div><div class="cb-blurb">${c.blurb[0]}</div>` : '');
  function banner(c, first, fresh = [], xp = 0) {
    const { got, n } = core.progress(c), stamped = core.stampCount();
    show(`<div class="cb-sub">${c.full}</div><div class="cb-name">${c.name}</div><div class="cb-line"></div>`
      + `<div class="cb-meta">${first ? `🎫 첫 도착 도장 (도시 ${stamped}곳째) +${xp} XP` : '다시 왔어요'}, 발견 ${got}/${n}</div>`
      + (fresh.length ? `<div class="cb-meta">✨ 방금 발견: ${fresh.map(s => s.name).join(', ')}</div>` : '') + `<div class="cb-list">${strike(c.spots, core.saved.spots).join('<br>')}</div>` + foodHtml(c));
  }


  function tick(x, z) {
    lastX = x; lastZ = z;
    const ev = core.step(x, z), c = core.current, R = REWARD;
    const nA = +ev.first, nS = ev.found.length, nC = +!!ev.complete, nF = ev.foodFound.length, nFC = +!!ev.foodComplete;
    const xp = nA * R.arrive[0] + nS * R.spot[0] + nC * R.complete[0] + nF * R.food[0] + nFC * R.foodComplete[0];
    const won = nA * R.arrive[1] + nS * R.spot[1] + nC * R.complete[1] + nF * R.food[1] + nFC * R.foodComplete[1];
    // 표시해 둔 지점을 찾았거나 도시를 떠났으면: 같은 도시에 남은 곳이 있으면 다음으로 옮기고, 없으면 앞 목적지로 돌려놓음
    const hitMark = s => s.x === markD.x && s.z === markD.z;
    if (markD && (ev.found.some(hitMark) || ev.foodFound.some(hitMark) || !c || ev.arrive)) { if (c && !ev.arrive && map()?.dest === markD) mark(x, z, true); else unmark(); }
    // 도착과 같은 순간 찾은 것은 배너에만: 검색 순간이동은 끝에 자기 알림을 띄워 같은 순간의 알림을 덮음
    if (ev.arrive) banner(ev.arrive, ev.first, [...ev.found, ...ev.foodFound], xp - nC * R.complete[0] - nFC * R.foodComplete[0]);
    else {
      for (const s of ev.found) { const { got, n } = core.progress(c); toast?.(`${KIND_ICON[s.kind] || '📍'} ${c.name} 발견: ${s.name} (${got}/${n}) +${R.spot[0]} XP`); }
      for (const s of ev.foodFound) { const { got, n } = core.foodProgress(c); toast?.(`${KIND_ICON[s.kind]} ${c.name} 맛 지도: ${s.name} (${got}/${n}) +${R.food[0]} XP`); }
    }
    if (ev.complete) setTimeout(() => toast?.(`🏅 ${ev.complete.name} 도장 완성! (완성 도시 ${core.completeCount()}곳) +${R.complete[0]} XP`), 1900);
    // 맛 지도 완성: 소개 글을 읽을 수 있게 배너로 (도장 완성 알림 뒤)
    if (ev.foodComplete) { const fc = ev.foodComplete; setTimeout(() => show(`<div class="cb-sub">${fc.full}</div><div class="cb-name">🍲 ${fc.name} 맛 지도 완성</div><div class="cb-line"></div><div class="cb-meta">+${R.foodComplete[0]} XP, ${R.foodComplete[1].toLocaleString()}원 (완성 ${core.foodCompleteCount()}곳)</div><div class="cb-blurb">${fc.blurb[0]}</div>`), ev.complete ? 3800 : 1900); }
    if (xp) try { reward?.(xp, won); } catch {}
    if (ev.first || nS || nF) save();
    const nx = core.nextSpot(x, z); hintV = nx && { name: nx.spot.name + ' ✨', d: nx.d };
    return ev;
  }


  // 퀘스트 창 '전국 도시' 탭 카드: 도착한 도시 먼저, 그다음 이름순
  function cards(x, z) {
    const S = core.saved, cur = core.current;
    return core.cities.slice().sort((a, b) => (!!S.cities[b.id] - !!S.cities[a.id]) || (a.name < b.name ? -1 : 1)).map(c => {
      const { got, n } = core.progress(c), been = !!S.cities[c.id], done = got === n;
      const items = c.spots.map(s => `${S.spots[s.id] ? '✅' : '⬜'} ${s.name}`).join(', ');
      const near = c === cur && core.nextSpot(x, z);
      return {
        here: c === cur && !!near, got: been, title: `${done ? '🏅' : been ? '🎫' : '⬜'} ${c.name} (${got}/${n})`,
        desc: items + (near ? `, 가장 가까운 미발견: ${near.spot.name} ${fmtD(near.d)}` : ''),
        // 도시 중심(첫 지역 중심)으로: 발견은 걸어가서 찾게 발견 지점 위로는 보내지 않음
        go: () => teleport?.(c.regions[0].x, c.regions[0].z, `${c.name} 도착`),
      };
    });
  }

  // 퀘스트 창 '전국 도시' 탭의 맛 지도 카드(광역시만): 소개 글 + 시장,골목 목록
  function foodCards(x, z) {
    const S = core.saved, cur = core.current;
    return core.cities.filter(c => c.food.length).map(c => {
      const { got, n } = core.foodProgress(c), near = c === cur && core.nextSpot(x, z);
      return {
        here: !!near, got: got === n, title: `${got === n ? '🍲' : '🍜'} ${c.name} 맛 지도 (${got}/${n})`,
        desc: c.food.map(s => `${S.food[s.id] ? '✅' : '⬜'} ${s.name}`).join(', '), blurb: c.blurb[0],
        go: () => teleport?.(c.regions[0].x, c.regions[0].z, `${c.name} 도착`),
      };
    });
  }
  const foodSummary = () => ({ found: Object.keys(core.saved.food).length, complete: core.foodCompleteCount(), total: core.cities.filter(c => c.food.length).length });

  // HUD 장소 줄(main.js updateHud)용: 지금 도시의 가장 가까운 미발견, 서울 밖 tick 뒤 값
  const api = { tick, cards, foodCards, foodSummary, mark, unmark, core, hint: () => hintV, get current() { return core.current; }, summary: () => ({ cities: core.stampCount(), complete: core.completeCount(), total: core.cities.length }) };
  if (G) G.cities = api;
  return api;
}
