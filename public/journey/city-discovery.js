// 지방 도시 도착 배너, 도시별 발견 목록, 도장 모으기 (Vite 번들 밖, 서울 밖에 처음 나갔을 때 한 번 받음)
// 판정은 city-core.js, 데이터는 city-data.js(scripts/bake-city-discovery.mjs). 도장은 localStorage 'koreaCityStamps' 에 저장.
// main.js updateHud 가 서울 밖일 때 tick(x, z)를 부르고, 퀘스트 창(J) '전국 도시' 탭이 cards()로 목록을 그린다.
import { CITY_DATA } from './city-data.js';
import { createCityCore } from './city-core.js';
import { releasePin, setPin } from './map-pins.js';
import { FOOD_DATA, regionalMeals } from './food-data.js';
import { createRailLog, unlock as reviewUnlock, buildReview, stampTotal, REVIEW_GOAL } from './review-core.js';
import { createHeroes, resolveHeroes, HEROES, STEPS, HERO_REWARD, THANKS } from './hero-core.js';
import { RAIL_DATA } from './rail-data.js';
import { createRailCore } from './rail-core.js';
import { createHopper, HOP_GOAL, HOP_REWARD, METRO_ORDER } from './hopper-core.js';
import { PHOTO_DATA } from './photo-data.js';
import { createPhotoCore } from './photo-core.js';
import { createSeasonFx, kstMonth } from './season-core.js';
import { createTripLog } from './trip-core.js';
import { MARKET_DATA } from './market-data.js';
import { createNightMarkets, TOAST_R as NM_TOAST_R, PROP_R as NM_PROP_R, DROP_R as NM_DROP_R, PICK_R as NM_PICK_R } from './night-market.js';
import { createSouvenirs } from './souvenir.js';
import { cityStampSources, createShelf, SHELF_GOAL, SHELF_REWARD } from './shelf-core.js';
import { createTransitPass, GOAL as PASS_GOAL } from './transit-pass.js';
import { createBusRide } from './bus-ride-core.js';
import { ridePanel } from './bus-ride-ui.js';
import { createFinds, FIND_REWARD, FIND_AFTER_H, SNACKS } from './finds-core.js';
import { createPuddles, puddlesNear, segHit as pdSegHit, wetK as pdWetK, GOAL as PD_GOAL, PUDDLE_XP, RIPPLE_S as PD_RIPPLE_S, DRY_MIN as PD_DRY_MIN } from './puddle-core.js';
import { createStones, swayAt as stSwayAt, radiusOf as stRadiusOf, STONE_COVER, STONE_COL, FLAT as ST_FLAT, MAX_STONES as ST_MAX, MIN_STONES as ST_MIN, NEAR_M as ST_NEAR, FALL_S as ST_FALL_S, STONE_XP } from './stone-core.js';
import { createBubbles, BUBBLE_COVER, BUBBLE_COL, BUBBLE_XP, GOAL_M as BB_GOAL, TOO_WINDY as BB_WINDY, POP_S as BB_POP_S, MAX_LIVE as BB_MAX, PUFF as BB_PUFF } from './bubble-core.js';
import { createPlanes, PLANE_COVER, PLANE_COL, PLANE_XP, GOAL_M as PL_GOAL, TOO_WINDY as PL_WINDY, REST_S as PL_REST_S } from './plane-core.js';
import { createEcho, prominence as echoProminence, ECHO_COVER, ECHO_XP, GOAL_M as EC_GOAL, HILL_M as EC_HILL } from './echo-core.js';
import { createFire, fireSites, showAt as fwShowAt, nextIn as fwNextIn, showFor as fwShowFor, pointsAt as fwPointsAt, SHOW_S as FW_SHOW_S, SEE_R as FW_SEE_R, WATCH_R as FW_WATCH_R, SOUND_V as FW_SOUND_V, FIRE_XP } from './fire-core.js';
import { createSnow, manParts, heightCm, PARTS_PER_MAN, SNOW_COL, SNOW_XP, R_MIN as SN_R_MIN, HEAD_R as SN_HEAD_R, MELT_H } from './snow-core.js';
import { createPicnic, siteOf as pcSiteOf, slipsFor, heat as pcHeat, daytime as pcDaytime, N as PC_N, SHOW_R as PC_SHOW_R, PICNIC_XP, SLIP_PARTS, SLIP_COL } from './picnic-core.js';
import { buskGuide } from './busk-guide.js';
import { guestStage } from './busk-guests.js';
import { createBusking, buskerOn, evening as bkEvening, songFor, notesBetween, midiHz, hash as bkHash, SHOW_R as BK_SHOW_R, LISTEN_R as BK_LISTEN_R, LEAVE_R as BK_LEAVE_R, BUSK_XP, BUSK_PARTS, BUSK_COL } from './busk-core.js';
import { createClamDig } from './clam-dig.js';
import { createBankAccess, bankCell, createFishing, waterKind, FISH, FISH_KEY, FISH_XP, BITE_S as FISH_BITE_S, WATER_NAME, FLOAT_PARTS, FLOAT_COL } from './fish-core.js';
import { visitLookup } from './visit/nearby.js';
import { visitor } from '../lib/visitor.js';
import { createKite, kiteSites, windSitesNear, KITE_R, KITE_PARTS, KITE_COL, HOLD_S as KITE_HOLD_S, DAY_H as KITE_DAY_H, KITE_XP } from './kite-core.js';
import { createPigeons, PIGEON_XP, FLY_S as PG_FLY_S } from './pigeon-core.js';
import { createJegi, localPlaySites, JEGI_R, WIN as JEGI_WIN, REC_XP as JEGI_XP, GOAL as JEGI_GOAL, GOAL_XP as JEGI_GOAL_XP } from './jegi-core.js';
import { createYut, NODES, LABEL, YUT_XP, YUT_R } from './yut-core.js';
import { createBoats, findLaunch, BOAT_COL, BOAT_XP, GOAL_M as BT_GOAL, REST_S as BT_REST_S } from './boat-core.js';
import { createErrands, fairStop, OFFER_R as ER_RADIUS, PARCELS as ERRAND_PARCELS } from './errand-core.js';
import { plainView } from '../lib/plain-view.js';
import { lineIcons } from '../ui/line-icons.js';
import { placeCat, placeFlock } from './street-animals.js';
import { createCats, COATS as CAT_COATS, CAT_REWARD } from './cat-core.js';
import { createSkips, waterRay, SKIP_KEY, REC_XP as SKIP_XP, PERIOD as SKIP_PERIOD } from './skip-core.js';
import { createSkipThrow } from './skip-throw.js';
import { kstNow as nmKst } from './night-market.js';
import { QUIZ_DATA } from './quiz-data.js';
import { VIEW_DATA } from './view-data.js';
import { createViewCore } from './view-core.js';
import { VIEW_TOP } from './view-top.js';
import { drawPostcard, layout as postLayout, kstStamp, safeName } from './postcard-core.js';
import { summarize, suggest, barHtml, tier, TIERS } from './achieve-core.js';
import { METRO_DATA } from './metro-data.js';
import { createSunSpots, sunTimes, hhmm as sunHHMM } from './sun-core.js';
import { todayLines, kstYMD, NEXT_MARKET_DAYS, NEXT_FEST_DAYS } from './today-core.js';
import { createLegends, miniPoints, LEGEND_REWARD } from './legend-core.js';
import { SPOT_R } from './city-core.js';
import { POOL as WEEK_POOL, pickWeek } from './challenge-core.js';
import { NIGHT_MARKETS } from './night-market.js';
import { createWeatherMoments, WX_CITIES, WX_KINDS, WX_NEED_S, WX_REWARD } from './weather-moments.js';
import { createBites, resolveTrail, weekendNight, BITES, BITE_N, BITE_SNAP, BITE_DOWS, BITES_REWARD } from './bites-core.js';
import { SOUVENIRS } from './souvenir.js';
import { HOLD as SUN_HOLD } from './sun-core.js';
import { METROS as RADIO_METROS, COOLDOWN as RADIO_COOL } from './radio-core.js';
import { PASS_CITIES } from './transit-pass.js';
import { MIN_STOPS as TOUR_MIN, MAX_STOPS as TOUR_MAX } from './tour-core.js';
import { STAMP_R as RAIL_STAMP_R } from './rail-core.js';
import { createWeekly, isoWeek, WEEK_REWARD } from './challenge-core.js';
import { createFriendMail, MAIL_DELAY_S, MAIL_FRIENDS } from './friend-mail.js';
import { allow as toastAllow, readLevel as readToastLevel, sceneLevel, writeLevel as writeToastLevel, LEVELS as TOAST_LEVELS } from './toast-level.js';
import { encode as saveEncode, decode as saveDecode, merge as saveMerge, applyInPlace, importDraft, summary as saveSummary } from './save-code.js';
import { compose as radioCompose, createRadioGate, TRAFFIC_R as RADIO_R, DELAY as RADIO_DELAY } from './radio-core.js';
import { createTrivia, card as triviaCard, TRIVIA_CITIES, SHOW_MS as TRIVIA_MS } from './trivia-core.js';
import { createMetroCollector, REACH_M as METRO_R } from './metro-core.js';
import { tourPicker } from './tour-picker.js';
import { tourCatalog, tourMeals, nearestUnfinished, label as tourLabel } from './tour-catalog.js';
import { createTourCore, REACH_M as TOUR_REACH_M } from './tour-core.js';
import { createBoundaryTourSession } from './boundary-tour-session.js';
import { projectCircuit } from './district-tour-core.js';
import { districtRows } from './district-tour-data.js';
import { crossingRows } from './district-links.js';
import { createTasting, TASTE_R, TASTE_REWARD } from './taste-core.js';
import { createHaggle, nearStall, HAGGLE_XP } from './haggle-core.js';
import { latitudeIndex } from './city-index.js';
import { scenicSpots, nearestScenic, frame as sceneFrame, clearShot, createAlbum, SCENE_R, SCENE_REWARD } from './scenic-core.js';
import { createQuizCore, createQuizLog, N_OPT as QUIZ_N } from './quiz-core.js';
import { MAP_DATA } from './map-data.js';
import { createCinema, isMetro as cineMetro } from './cine-core.js';
import { nearestCitySource, createNightSky, lightSources, lightPollution, skyAmount } from './night-sky.js';
import { createStargaze, llOf } from './stargaze-core.js';
import { createMeteors, hourlyRate, limitMag, skyVec, WISH_S, FIRST_XP as MT_FIRST_XP, SHOWER_XP as MT_SHOWER_XP, SHOWERS as MT_SHOWERS, STILL_M as MT_STILL_M } from './meteor-core.js';
import { createBells, templeTable, templeAt, serviceAt, hum, BELL_XP, BELL_R, MODES as BL_MODES, TAU as BL_TAU } from './bell-core.js';
import { CATS as MAP_CATS, LEVEL_FILL, collect as mapCollect, mapPaths, mapSvg, level as mapLevel } from './progress-map-core.js';
import { KEYS as GUIDE_KEYS, keyIs, quizPick, buildGuide, sectionHtml } from './guide-core.js';
import { FEST_DATA } from './festival-data.js';
import { createFestivalCore, kstNow, TOAST_R as F_TOAST_R, DECO_R as F_DECO_R, DROP_R as F_DROP_R, PIN_R as F_PIN_R, NEAR_FEST_M as F_NEAR_M, SITE_R as F_SITE_R, STALL_MIN as F_STALL_MIN } from './festival-core.js';
import { createMarketCore, marketVisitKey, marketVisited, weeklyMarketKey, kstDay, PROP_R, DROP_R, PICK_R as MK_PICK_R, MIN_SEGS as MK_MIN_SEGS } from './market-core.js';
import { createTops, TOP_COL, TOP_XP, FALL, REACH, ICE_C, ICE_R, PUT_M, GOAL_S as TP_GOAL, REST_S as TP_REST_S } from './top-core.js';
import { createPinwheels, handWind, axial, PW_COL, PW_R, R as PW_R_BLADE, A_START, GOAL_RPM as PW_GOAL, HOLD_S as PW_HOLD_S, DAY_H as PW_DAY_H, PW_XP } from './pinwheel-core.js';
import { createTuho, meterAt, TH_R, DAY_H as TH_DAY_H, POT_D, POT_H, MOUTH_R, EAR_OFF, EAR_H, EAR_R, HAND_H, ARROWS, GOAL as TH_GOAL, TH_XP, AIM_MAX, LEAVE_M } from './tuho-core.js';

export const STORE_KEY = 'koreaCityStamps';
const KIND_ICON = { r: '🚉', s: '🚉', l: '📍', p: '🌳', a: '🏘️', m: '🧺', f: '🍜' };
// 이름 목록은 이름마다 따로 된 글 조각(구분 쉼표를 따로 감쌈): 영어 화면 번역(public/i18n)이 이름 하나씩 맞추거나 로마자로 바꿈. 한 덩어리면 못 바꿈
const SEP = '<span>, </span>';
const fmtD = d => (d < 1e3 ? `${Math.round(d)}m` : `${(d / 1e3).toFixed(1)}km`);

// 보상(퀘스트 XP, 원): 새 도장마다 한 번. 25구 첫 방문(150 XP, 1,000원)과 비슷한 크기
export const REWARD = { arrive: [120, 1000], spot: [50, 500], complete: [250, 3000], food: [40, 400], foodComplete: [200, 2000], rail: [30, 300], railLine: [100, 1000], railAll: [500, 5000], photo: [40, 400], photoAll: [300, 3000], pass: [40, 400], passAll: [300, 3000], quiz: [60, 1000], view: [50, 500], viewAll: [300, 3000], metro: [10, 100], sun: [40, 400], sunAll: [300, 3000], metroLine: [200, 2000], metroCity: [300, 3000], tourStop: [20, 200], tour: [150, 1500] };
const fmtMin = m => (m >= 60 ? `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ''}` : `${m}분`);

// Shared by the browser and local PC trips. The caller owns the payment
// timing, including any hold after a teleport.
export function discoveryPay(ev) {
  const R = REWARD;
  const nA = +ev.first, nS = ev.found.length, nC = +!!ev.complete, nF = ev.foodFound.length, nFC = +!!ev.foodComplete;
  const xp = nA * R.arrive[0] + nS * R.spot[0] + nC * R.complete[0] + nF * R.food[0] + nFC * R.foodComplete[0];
  const won = nA * R.arrive[1] + nS * R.spot[1] + nC * R.complete[1] + nF * R.food[1] + nFC * R.foodComplete[1];
  return { xp, won, nS, nF, nC, nFC };
}

export function createCityDiscovery({ toast, toXZ, teleport, G, reward, requestedAt = performance.now() }) {
  // window.__game.traffic is a getter that returns the traffic manager (main.js G); the lazy-module context passes traffic: () => R.traffic
  const trafficNow = () => { const t = G?.traffic; return typeof t === "function" ? t() : t; };
  if (G?.cities) return G.cities; // main.js(서울 밖 첫 진입)와 퀘스트 탭이 같은 하나를 씀
  const D = document;
  const showCard = (box, html) => { box.innerHTML = html; lineIcons(box); }; // 놀이 카드의 그림 글자는 흰 선 그림으로 (ui/line-icons.js)
  // 여정 알림 정도(toast-level.js): 저절로 뜨는 알림만 거름. ambient 는 0.5 s 폴,tick 안이거나 그 안에서 걸어 둔 타이머 안일 때 1 이상.
  // 아래 setTimeout 은 걸 때의 ambient 를 기억해 실행할 때 되살림(이 함수 안 모든 타이머가 이것을 씀)
  // Daytime play (kite, pinwheel, picnic, pigeons, busker) follows the clock and the sky the player sees, not the clock on the wall
  const clockNow = now => { const h = G?.clockH?.(); return h >= 0 ? h : nmKst(now).h; };
  let toastLevel = readToastLevel(), ambient = 0;
  const amb = f => (...a) => { ambient++; try { return f(...a); } finally { ambient--; } };
  const setTimeout = (fn, ms) => { const a = ambient; return globalThis.setTimeout(() => { const p = ambient; ambient = a; try { fn(); } finally { ambient = p; } }, ms); };
  const userToast = toast;
  toast = m => { if (toastAllow(toastLevel, m, ambient > 0)) userToast?.(m); };
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch {}
  // Use the same province grid as the HUD. Visiting a southern city
  // must not load the northern atlas.
  const inNorth = (x, z) => G?.streamer?.korea?.north?.codeAt?.(x, z);
  const core = createCityCore(CITY_DATA, toXZ, saved, FOOD_DATA, inNorth);
  // The library journal commits independently, including in other tabs.
  // City stamps, local passports and journey codes never own this field.
  // Read it at the write boundary so an older tab cannot erase a delivery
  // or revive a journal removed since this city was loaded.
  function writeSnapshot(state, importHomes = false, importAlley = false) {
    const raw = localStorage.getItem(STORE_KEY);
    const latest = raw == null ? null : JSON.parse(raw);
    const libraryRelay = latest?.libraryRelay;
    // Only an explicit import can replace an outing from a newer tab.
    if (importAlley && JSON.stringify(latest?.alleyBook) !== JSON.stringify(core.saved.alleyBook)) {
      throw Error('Alley progress changed during import');
    }
    const alleyBook = importAlley ? state.alleyBook : latest?.alleyBook;
    // An older tab collecting a city stamp must not roll back a move.
    // Only an explicit import containing this field replaces the notebook.
    const movingHomes = importHomes ? state.movingHomes : latest?.movingHomes;
    localStorage.setItem(STORE_KEY, JSON.stringify({ ...state, libraryRelay, movingHomes, alleyBook }));
    if (alleyBook === undefined) delete core.saved.alleyBook;
    else core.saved.alleyBook = alleyBook;
    if (!importHomes && JSON.stringify(movingHomes) !== JSON.stringify(core.saved.movingHomes)) {
      if (movingHomes === undefined) delete core.saved.movingHomes;
      else core.saved.movingHomes = movingHomes;
    }
    if (libraryRelay === undefined) delete core.saved.libraryRelay;
    else core.saved.libraryRelay = libraryRelay;
  }
  const save = () => { try { writeSnapshot(core.saved); } catch {} };
  // 기념품 상자: 이미 도장 찍은 도시(이 기능 전에 찍은 것 포함)는 조용히 채움
  const souv = createSouvenirs(core.saved);
  // 광역시 기념품 선반(shelf-core.js): 도장 모음(사진,전망,동네 이야기 등)이 다 만들어진 뒤(동네 이야기 아래) 만듦
  let shelf = null, heroes = null;
  // 친구 엽서(아래 checkMail): 세션 시작 시각(엽서는 게임을 90초 한 뒤)
  const mail = createFriendMail(core.saved), mailT0 = Date.now();
  if (Object.keys(core.saved.cities).map(id => souv.grant(id)).some(Boolean)) save();

  const css = D.createElement('style');
  css.textContent = `#city-banner{position:fixed;left:50%;top:14%;transform:translate(-50%,-8px);z-index:40;pointer-events:none;text-align:center;color:#fff;opacity:0;transition:opacity .6s,transform .6s;text-shadow:0 2px 8px #000a;font-family:inherit;padding:10px 20px 12px;border-radius:16px;background:rgba(10,16,28,.7)}
#city-banner.on{opacity:1;transform:translate(-50%,0)}
#city-banner .cb-sub{font-size:13px;letter-spacing:.3em;opacity:.85}
#city-banner .cb-name{font-size:44px;font-weight:800;margin:2px 0 4px;letter-spacing:.08em}
#city-banner .cb-line{width:220px;height:2px;margin:0 auto 8px;background:linear-gradient(90deg,#fff0,#ffd36b,#fff0)}
#city-banner .cb-meta{font-size:13px;opacity:.95}
#city-banner .cb-list{margin-top:8px;font-size:12px;line-height:1.6;opacity:.9}
#city-banner .cb-list s{opacity:.82}
body.mb-port.cb-on #god-vg.folded{visibility:hidden}
body.cb-on #ui-coach.open{opacity:0;visibility:hidden;pointer-events:none;transition:none}
body.cb-on #toast{top:var(--cb-toast,calc(14% + 240px))!important}
body.mb-land.cb-on #toast{top:calc(100px + var(--mb-t,0px))!important;left:calc(12px + var(--mb-l,0px))!important;right:auto!important;transform:none!important;max-width:min(224px,calc(50vw - 190px))!important}
#city-banner .cb-blurb{max-width:420px;margin:6px auto 0;font-size:12px;line-height:1.5;opacity:.9}
#rail-card{position:fixed;left:16px;top:36%;z-index:40;pointer-events:none;padding:10px 14px;border-radius:12px;background:rgba(10,16,28,.78);border:1px solid rgba(255,255,255,.18);color:#fff;font-size:13px;line-height:1.55;opacity:0;transform:translateX(-10px);transition:opacity .5s,transform .5s;max-width:280px}
#rail-card.on{opacity:1;transform:none}
#rail-card b{font-size:15px}
#rail-card .rc-est{font-size:12px;opacity:.8}
#photo-frame{position:fixed;inset:7% 6%;z-index:31;pointer-events:none;display:none;color:#fff;text-shadow:0 1px 6px #000c;font-family:inherit}
body.photo-mode #photo-frame.on{display:block}
body.photo-mode > #photo-frame:not(#c):not(#ui-photo):not(#mb-root):not(#ui-menu):not(#toast):not(#koop-share){visibility:visible!important}
#photo-frame i{position:absolute;width:38px;height:38px;border:0 solid #fffd}
#photo-frame i:nth-child(1){left:0;top:0;border-width:3px 0 0 3px}#photo-frame i:nth-child(2){right:0;top:0;border-width:3px 3px 0 0}
#photo-frame i:nth-child(3){left:0;bottom:0;border-width:0 0 3px 3px}#photo-frame i:nth-child(4){right:0;bottom:0;border-width:0 3px 3px 0}
#photo-frame .pf-t{position:absolute;left:50%;top:10px;transform:translateX(-50%);font-size:15px;font-weight:800;letter-spacing:.04em;white-space:nowrap;padding:2px 10px;border-radius:8px;background:rgba(10,16,28,.66)}
#photo-frame .pf-h{position:absolute;left:50%;top:38px;transform:translateX(-50%);font-size:12px;white-space:nowrap;padding:1px 9px;border-radius:8px;background:rgba(10,16,28,.66)}
@media (max-width:600px),(max-height:500px){#city-banner{top:9%;width:86vw}#city-banner .cb-name{font-size:30px}#city-banner .cb-list{font-size:12px;line-height:1.45}}
body.mb-touch #city-banner{top:calc(var(--follow-y,145px) + 40px);left:calc(12px + var(--mb-l,0px));right:calc(60px + var(--mb-r,0px));width:auto;max-height:calc(100vh - var(--follow-y,145px) - 274px);overflow:hidden;padding:8px 12px 10px;transform:translateY(-8px)}body.mb-touch #city-banner.on{transform:none}body.mb-touch #city-banner .cb-name{font-size:28px}body.mb-touch #city-banner .cb-line{width:60%}@media (orientation:landscape){body.mb-touch #city-banner{top:calc(58px + var(--mb-t,0px));left:calc(50% + 20px);right:auto;width:min(250px,32vw);max-height:calc(100vh - 70px);transform:translate(-50%,-8px)}body.mb-touch #city-banner.on{transform:translate(-50%,0)}}
body.ui-z #city-banner{scale:var(--uiz);transform-origin:50% 0}body.ui-z #rail-card{scale:var(--uiz);transform-origin:0 50%}
body.ui-z #photo-frame .pf-t,body.ui-z #photo-frame .pf-h{scale:var(--uiz);transform-origin:50% 0}
#city-cine{position:fixed;inset:0;z-index:30;pointer-events:none;opacity:0;transition:opacity .5s;color:#fff;font-family:inherit}
#city-cine.on{opacity:1}
#city-cine::before,#city-cine::after{content:'';position:absolute;left:0;right:0;height:9vh;background:#000;transition:transform .6s}
#city-cine::before{top:0;transform:translateY(-100%)}#city-cine::after{bottom:0;transform:translateY(100%)}
#city-cine.on.move::before,#city-cine.on.move::after{transform:none}
#city-cine .cc-box{position:absolute;left:50%;top:36vh;transform:translateX(-50%);text-align:center;text-shadow:0 2px 10px #000d;white-space:nowrap}
#city-cine .cc-sub{font-size:14px;letter-spacing:.3em;opacity:.9}
#city-cine .cc-name{font-size:52px;font-weight:900;letter-spacing:.12em;line-height:1.15}
#city-cine .cc-line{width:120px;height:2px;margin:6px auto;background:#ffd36b}
#city-cine .cc-skip{font-size:12px;opacity:.75;margin-top:4px}
@media (max-width:600px),(max-height:500px){#city-cine .cc-name{font-size:34px}#city-cine .cc-box{top:34vh}}
body.ui-z #city-cine .cc-box{scale:var(--uiz);transform-origin:50% 0}
@media (prefers-reduced-motion:reduce){#city-banner,#rail-card{transition:opacity .2s}#city-cine,#city-cine::before,#city-cine::after{transition:none}}`;
  D.head.appendChild(css);
  const el = Object.assign(D.createElement('div'), { id: 'city-banner' });
  el.setAttribute('aria-live', 'polite'); el.setAttribute?.('role', 'status'); el.setAttribute?.('aria-atomic', 'true');
  D.body.appendChild(el);
  // 여정 알림이 거의 다 지나가는 번들 알림 칸(#toast)에 화면 읽기 알림 표시가 없으면 붙임(정중히 읽기만, 모양 그대로)
  try { const tEl = D.getElementById?.('toast'); if (tEl && !tEl.getAttribute?.('aria-live')) { tEl.setAttribute('role', 'status'); tEl.setAttribute('aria-live', 'polite'); } } catch {}
  // 철도 여행 카드(순간이동이 KTX,SRT 역에 내릴 때)와 철도 여행자 도장. 도장은 같은 저장 객체의 .rail
  const rail = createRailCore(RAIL_DATA, toXZ, core.saved);
  // 23차 비평: 검색 순간이동 판정을 한곳에서(searchJump). main.js teleport 가 내린 순간 st.tpFrom[3]에 'search'를 적고,
  //   첫 도착, 찾은 곳, 철도 여행자 도장, 주간 50 km 이동이 모두 이 판정을 지난다. 이미 본 출발 기록은 다시 판정하지 않는다
  const tpSeenSet = new WeakSet();
  let jumpAt = null;
  function seeJump(x, z) {
    const tp = G?.st?.tpFrom;
    if (Array.isArray(tp) && !tpSeenSet.has(tp)) { tpSeenSet.add(tp); jumpAt = searchJump(tp) ? { tp, x, z } : null; }
    return jumpAt;
  }
  // 광역시 기차 순례(hopper-core.js): 하루(한국 시간 날짜) 안에 기차 여행으로 광역시 HOP_GOAL 곳, J 창 카드(hopperCard)
  const hopper = createHopper(core.saved, rail);
  const card = Object.assign(D.createElement('div'), { id: 'rail-card' });
  card.setAttribute('aria-live', 'polite'); card.setAttribute?.('role', 'status');
  D.body.appendChild(card);
  let cardT = 0, seenTp = null;
  function railCard(t, ev) {
    // 이름,시간은 따로 감싸 영어 화면 번역이 조각마다 맞게
    card.innerHTML = `<b>🚄 <span>${t.line}</span>${t.via ? ' → <span>' + t.nextLine + '</span>' : ''}</b><br><span>${t.from}</span> → ${t.via ? '<span>' + t.via + '</span> → ' : ''}<span>${t.to}</span><br><span>${t.min ? `약 ${fmtMin(t.min)}` : '시간 정보 없음'}</span> <span class="rc-est">(추정, 기다림 포함)</span>`
      + (ev.stamped.length ? `<br>🎫 철도 여행자 도장 ${rail.progress().got}/${rail.progress().n}` : '');
    lineIcons(card); card.classList.add('on'); clearTimeout(cardT); cardT = setTimeout(() => card.classList.remove('on'), 6500);
  }
  // A train can wait at a platform for many polls. A visit starts when the
  // passenger steps off. Both the HUD and the background poll call us.
  function aboard() {
    if (!G?.st?.metro?.ride) return false;
    seenTp = G.st.tpFrom;
    return true;
  }
  // 순간이동 직후(5초 안) 출발점이 st.tpFrom 에 있음(main.js teleport). 도장은 걸어서 와도 찍힘
  function checkRail(x, z) {
    if (aboard()) return;
    const tp = G?.st?.tpFrom, R = REWARD, held = jumpHeld(x, z);
    let t = null;
    // 검색 순간이동은 기차 여행이 아님: 철도 카드, 광역시 순례, 기차 거리에 넣지 않는다
    if (tp && tp !== seenTp) { seenTp = tp; if (!(tp[2] < performance.now() - 5e3) && jumpAt?.tp !== tp && !relocation(tp)) t = rail.trip(tp[0], tp[1], x, z); }
    const ev = rail.stamp(x, z);
    if (t) {
      railCard(t, ev); hopTrip(t, tp);
      const a = rail.stations.find(s => s.name === t.from), b = rail.stations.find(s => s.name === t.to);
      if (a && b) {
        const via = t.via && rail.stations.find(s => s.name === t.via);
        const km = (u, v) => Math.hypot(u.x - v.x, u.z - v.z) / 1e3;
        recordRailRide(via ? km(a, via) + km(via, b) : km(a, b));
      }
    }
    const pay = (xp, won, msg) => { if (held) holdPay({ xp, won, msg }); else { if (msg) toast?.(msg); try { reward?.(xp, won); } catch {} } };
    for (const s of ev.stamped) pay(R.rail[0], R.rail[1], `🚄 철도 여행자 도장: ${s.name} (${rail.progress().got}/${rail.progress().n}) +${R.rail[0]} XP`);
    for (const l of ev.lines) pay(R.railLine[0], R.railLine[1], `🚆 ${l.name} 모든 역 도장! +${R.railLine[0]} XP`);
    if (ev.complete) {
      setTimeout(() => show(`<div class="cb-name">🏆 철도 여행자</div><div class="cb-line"></div><div class="cb-meta">고속, 일반열차 주요 역 ${rail.stations.length}곳 도장 완성 +${R.railAll[0]} XP, ${R.railAll[1].toLocaleString()}원</div>`), 4400);
      pay(R.railAll[0], R.railAll[1], held ? `🏆 철도 여행자 +${R.railAll[0]} XP` : '');
    }
    if (ev.stamped.length || ev.lines.length || ev.complete) save();
    return t;
  }
  // 서울 안(updateHud 가 tick 을 안 부름)에서도 역 도장과 순간이동을 보려고 0.5초마다 위치를 봄(모듈을 받은 뒤부터). tick 과 겹쳐도 도장,카드는 한 번만
  // 사진 명소(광역시 전망대, 언덕 위 공원): 가까이 오면 한 번 알려 주고, 사진 모드(F2, public/ui/menu.js 의 body.photo-mode)로 그 자리에서 보면 사진 도장 + 구도 틀.
  // 틀은 화면 위에만 그려져 저장되는 PNG(캔버스만 찍음)에는 안 들어감. 도장은 같은 저장 객체의 .photo
  const photo = createPhotoCore(PHOTO_DATA, toXZ, core.saved);
  const frame = Object.assign(D.createElement('div'), { id: 'photo-frame' });
  D.body.appendChild(frame);
  let nearId = null, frameKey = '';
  function checkPhoto(x, z) {
    const pm = !!D.body?.classList?.contains?.('photo-mode'), s = photo.near(x, z), R = REWARD;
    if (s && s.id !== nearId && !photo.saved[s.id] && !pm) toast?.(`📸 사진 명소 ${s.name}: F2 사진 모드로 둘러보면 사진 도장`);
    nearId = s ? s.id : null;
    const ev = photo.shoot(x, z, pm);
    if (ev.stamped) {
      const { got, n } = photo.progress();
      toast?.(`📸 사진 도장: ${ev.stamped.name} (${got}/${n}) +${R.photo[0]} XP`);
      if (ev.complete) setTimeout(() => toast?.(`🏆 사진 명소 ${n}곳 모두 찍음! +${R.photoAll[0]} XP, ${R.photoAll[1].toLocaleString()}원`), 2400);
      try { reward?.(R.photo[0] + (ev.complete ? R.photoAll[0] : 0), R.photo[1] + (ev.complete ? R.photoAll[1] : 0)); } catch {}
      save();
    }
    // 이름은 따로 감싸 영어 화면 번역이 맞게
    const key = s ? s.id + (photo.saved[s.id] ? '1' : '0') : '';
    if (key !== frameKey) {
      frameKey = key;
      if (s) frame.innerHTML = `<i></i><i></i><i></i><i></i><div class="pf-t">📸 <span>${CITY_NAME[s.city] || s.city}</span> <span>${s.name}</span></div><div class="pf-h">${photo.saved[s.id] ? `✅ 사진 도장 ${photo.progress().got}/${photo.progress().n}` : '사진 명소'}</div>`, lineIcons(frame);
    }
    frame.classList[s && pm ? 'add' : 'remove']('on');
    return ev;
  }
  const CITY_NAME = Object.fromEntries(core.cities.map(c => [c.id, c.name]));
  // 퀘스트 창 '전국 도시' 탭의 사진 명소 카드 하나: 명소 목록, '다음 명소로'는 가장 가까운 미도장 명소로 순간이동
  function photoCards(x, z) {
    const { got, n } = photo.progress(), nx = photo.next(x, z);
    return [{
      got: got === n, title: `${got === n ? '🏆' : '📸'} 사진 명소 (${got}/${n})`,
      desc: photo.spots.map(s => `${photo.saved[s.id] ? '✅' : '⬜'} <span>${CITY_NAME[s.city] || s.city}</span> <span>${s.name}</span>`).join(SEP) + '<br>명소에서 F2 사진 모드로 둘러보면 도장',
      go: nx && (() => teleport?.(nx.x, nx.z, nx.name)),
    }];
  }
  // 계절 날씨 연출(season-core.js): 지금 있는 도시, KST 달, 하루 때(env.tod)로 날씨 모드를 잠깐 빌림. 날씨 모듈이 실제로 받아진 뒤에만(대역은 root 가 없음):
  // 대역에 setWeather 를 부르면 모드를 못 읽어 되돌릴 수 없음
  const season = createSeasonFx();
  function checkSeason(x, z, now = Date.now()) {
    // 실황(그 자리의 실제 날씨, src/weather.js liveData.live)을 받았으면 계절 느낌으로 덮지 않는다: 강원에 눈이 안 오는데 눈을 내리거나,
    // 빌린 모드 때문에 실황이 바뀐 날씨를 못 넣는 일이 없게. 이미 빌렸으면 돌려준다
    if (G?.weather?.liveData?.live) { if (season.active) season.release(G.weather); return { applied: null, restored: false }; }
    const W = G?.weather?.root ? G.weather : null, c = core.cityAt(x, z);
    const ev = season.step(c?.id || null, kstMonth(now), G?.env?.tod, W);
    // 도착 순간의 순간이동 알림이 덮지 않게 조금 뒤에
    if (ev.applied) { const r = ev.applied; setTimeout(() => toast?.(`${r.icon} ${c.name}: ${r.label} (계절 연출)`), 2600); }
    return ev;
  }
  // 도시 사이 이동 거리(trip-core.js, 직선 추정): 자리 = 도시 id, 서울(시청에서 16 km 안, 근사) 'seoul', 그 밖 null.
  // 모듈은 서울 밖에 처음 나갔을 때 받으므로, 막 순간이동했으면 그 출발점(main.js st.tpFrom)을 첫 자리로 삼음
  const SEOUL_R = 16e3;
  const ctxAt = (x, z) => core.cityAt(x, z)?.id || (Math.hypot(x, z) < SEOUL_R ? 'seoul' : null);
  const trips = createTripLog(core.saved);
  // The web client starts a new position session. A point from the last
  // session is not evidence of an actual departure in this one.
  trips.saved.at = null;
  // 출발 기록마다 한 번만 판정해 기억한다 (seeJump 와 checkTrip 이 같은 답을 보게)
  const jumpKind = new WeakMap();
  let jumpTs = -Infinity;
  function searchJump(tp) {
    if (tp[3]) return tp[3] === 'search';
    if (jumpKind.has(tp)) return jumpKind.get(tp);
    // Older clients only recorded the search request time. 지방은 지도를 받느라 출발 기록이 검색보다 수십 초 늦으므로,
    // 60초 안의 아직 쓰지 않은 가장 새 검색과 맞추고 한 검색은 순간이동 하나에만 쓴다
    const ts = G?.st?.tpSearch, v = typeof ts === 'number' && ts > jumpTs && ts <= tp[2] + 500 && tp[2] - ts < 6e4;
    if (v) jumpTs = ts;
    jumpKind.set(tp, v);
    return v;
  }
  const relocation = tp => tp[3] === 'spawn' || searchJump(tp);
  // 여행 돌아보기(review-core.js)용 기차 거리: 기차 여행 한 번마다 출발역과 도착역 사이 직선 거리
  const railLog = createRailLog(core.saved);
  function recordRailRide(km) {
    railLog.add(km);
    save();
  }
  // A slow first download should not erase the trip that requested it.
  let tpSeen = G?.st?.tpFrom;
  if (tpSeen && tpSeen[2] >= requestedAt - 5e3 && !relocation(tpSeen)) {
    trips.seed(tpSeen[0], tpSeen[1], ctxAt(tpSeen[0], tpSeen[1]));
  }
  function checkTrip(x, z) {
    const place = ctxAt(x, z), tp = G?.st?.tpFrom;
    // A request can be cancelled or take several polls to load terrain.
    // Consume the actual move once, including jumps outside a city.
    if (tp && tp !== tpSeen) {
      tpSeen = tp;
      if (relocation(tp)) trips.saved.at = null;
    }
    // The regional HUD tick stops in Seoul. Release the previous city's
    // visit and borrowed pin on return, without granting any new stamps.
    if (place === 'seoul' && (core.current || markD)) {
      core.step(x, z);
      if (!core.current) { unmark(); hintV = null; }
    }
    const leg = trips.step(x, z, place);
    if (leg) save();
    return leg;
  }
  // 지역 교통 패스(transit-pass.js): 광역시에서 버스를 타고(B 키 승차, traffic.riding) 300 m 넘게 가면 그 도시 칸 도장, 6곳 중 5곳이면 완성
  const pass = createTransitPass(core.saved);
  function checkPass(x, z, now = Date.now()) {
    let rd = null; try { rd = trafficNow()?.riding || null; } catch {}
    const ev = pass.step(x, z, rd, core.cityAt(x, z)?.id || null, now), R = REWARD;
    if (!ev) return null;
    toast?.(`🚌 교통 패스 도장: ${CITY_NAME[ev.city] || ev.city} (${ev.got}/${PASS_GOAL}) +${R.pass[0]} XP`);
    if (ev.complete) setTimeout(() => toast?.(`🏆 교통 패스 완성! +${R.passAll[0]} XP, ${R.passAll[1].toLocaleString()}원`), 2400);
    try { reward?.(R.pass[0] + (ev.complete ? R.passAll[0] : 0), R.pass[1] + (ev.complete ? R.passAll[1] : 0)); } catch {}
    save();
    return ev;
  }
  // 지방 버스 타기 칸(bus-ride-core.js): 지방 시내버스를 타는 동안 다음 정류장 3곳(일반 지명, 남은 거리)과 교통카드 '요금 냄' 도장.
  // 저절로 뜨는 알림이 아니라 탄 동안의 안내라 알림 '끔'일 때만 숨김. 글이 바뀔 때만 다시 그림
  const busRide = createBusRide(core.saved, CITY_NAME);
  const { checkBus, cancelDrop } = ridePanel(G, userToast).attach({
    onPanel:busPanelChanged, hidden:() => toastLevel === 'off',
    step(rd,x,z,now,trip) {
      const ev = busRide.step(rd,core.cityAt(x,z)?.id || null,now,trip);
      if (ev.boarded) save();
      return ev.ride;
    }
  });
  // 물수제비(skip-core.js): 물가를 걸을 때(발밑은 땅, 둘레 10 m 안에 물) 작은 칸에 안내와 단추. Shift+K(또는 단추) 한 번에 힘 막대(CSS 로 오르내림),
  // 한 번 더에 돌을 놓음. 결과는 칸에(3초), 자리 최고 기록을 새로 세우면 '+XP' 알림. 돌과 물결은 던지는 동안만 그린다.
  // These games can overlap. Each one keeps the visitor who started it,
  // away from the saved scores. A repeat can be fun without being a record.
  function playerHere() {
    const present = visitor({ G: () => G });
    return () => present() && (G.st.mode === 'walk' || G.st.mode === 'run') && !trafficNow()?.riding;
  }
  const enjoy = () => G.life?.act?.('fun');
  let skipping, kicking, playingYut, flyingKite;
  const skip = createSkips(core.saved), skBox = D.createElement('div');
  const thrower = createSkipThrow(G, began => {
    if (skip.windStart === began) skip.cancel();
  });
  skBox.id = 'journey-skip';
  const skcss = D.createElement('style');
  skcss.textContent = `#journey-skip{position:fixed;right:16px;bottom:220px;z-index:39;max-width:min(240px,70vw);padding:8px 12px;border-radius:10px;background:rgba(20,24,32,.84);color:#fff;font-size:13px;line-height:1.5;opacity:0;transform:translateY(6px);transition:opacity .3s,transform .3s;pointer-events:none}#journey-skip.on{opacity:1;transform:none;pointer-events:auto}#journey-skip button{margin-top:4px;padding:3px 10px;border:0;border-radius:8px;background:#2f6fd1;color:#fff;font:inherit;cursor:pointer}#journey-skip .bar{height:8px;margin-top:4px;border-radius:4px;background:rgba(255,255,255,.18);overflow:hidden}#journey-skip .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#7dd3fc,#facc15);animation:jsk ${SKIP_PERIOD}s linear infinite}@keyframes jsk{0%{width:0}50%{width:100%}100%{width:0}}`;
  D.head?.appendChild?.(skcss); D.body?.appendChild?.(skBox);
  let skOn = false, skSig = '', skMsg = null, skMsgT = 0;
  const skPlace = (x, z) => core.cityAt(x, z)?.id || (Math.hypot(x, z) < SEOUL_R ? 'seoul' : 'elsewhere');
  const skName = id => (id === 'seoul' ? '서울' : id === 'elsewhere' ? '그 밖의 물가' : CITY_NAME[id] || id);
  const skRay = (x, z) => {
    const st = G?.st; let rd = null; try { rd = trafficNow()?.riding || null; } catch {}
    if (!st || (st.mode !== 'walk' && st.mode !== 'run') || rd || !G?.coverAt || toastLevel === 'off') return false;
    try { return waterRay(fsWater, x, z); } catch { return false; }
  };
  const skClaim = e => e?.type !== 'keyup' && keyIs(SKIP_KEY, e) && !/^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement?.tagName || '');
  const skKd = e => {
    if (!keyIs(SKIP_KEY, e)) return;
    const ae = D.activeElement; if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName || '')) return;
    e.preventDefault?.(); e.stopImmediatePropagation?.();
    if (!e.repeat) skipNow();
  };
  function skDraw(now) {
    const p = skPlace(G?.st?.pos?.x ?? 0, G?.st?.pos?.z ?? 0), b = skip.best(p), w = skip.winding(now);
    const head = `<b>🪨 물수제비</b>` + (b ? ` <small>이곳 최고 ${b}번</small>` : '');
    const body = skMsg && now < skMsgT ? `<div>${skMsg}</div>`
      : w != null ? `<div><small>한 번 더 누르면 놓기</small></div><div class="bar"><i></i></div>`
      : D.body?.classList?.contains?.('mb-touch')
        ? '<div><small>던지기를 누른 뒤 막대가 꽉 차면 놓기를 누르세요.</small></div>'
        : `<div><small>${SKIP_KEY.label} 로 돌 던지기</small></div>`;
    const html = head + body + `<button type="button" data-skip="1">🪨 ${w != null ? '놓기' : '던지기'}</button>`;
    if (html !== skSig) { skSig = html; showCard(skBox, html); }
  }
  skBox.addEventListener?.('click', e => { if (e?.target?.closest?.('[data-skip]') || e?.target?.dataset?.skip) skipNow(); });
  function showSkip(near, shore, now) {
    if (near !== skOn) {
      skOn = near; globalThis[near ? 'addEventListener' : 'removeEventListener']?.('keydown', skKd, true);
      // 본 게임 키 처리기에도 '맡은 키'로 알림(src/key-claims.js): Shift+K 는 본래 아바타 꾸미기라, window 에 바로 온 키도 물가에선 물수제비만
      const KC = (globalThis.__keyClaims ||= new Set()); if (near) KC.add(skClaim); else KC.delete(skClaim);
      if (!near) { skip.cancel(); skSig = ''; skMsg = null; skBox.classList.remove('on'); }
    }
    if (near) { skDraw(now); skBox.classList.add('on'); }
    else thrower.cancel(shore);
    return near;
  }
  function interruptedThrow() {
    if (skip.windStart == null || skipping?.()) return false;
    skip.cancel(); thrower.cancel(); return true;
  }
  function checkSkip(x, z, now = Date.now(), shore = !!skRay(x, z)) {
    interruptedThrow();
    return showSkip(shore && thrower.ready(), shore, now);
  }
  function skipNow(x = G?.st?.pos?.x, z = G?.st?.pos?.z, now = Date.now()) {
    const ray = Number.isFinite(x) && skRay(x, z);
    if (interruptedThrow() || !ray || !thrower.ready()) { showSkip(false, !!ray, now); return null; }
    let wx = null; try { wx = G?.weather?.mode ?? null; } catch {}
    const place = skPlace(x, z), ev = skip.press(place, now, wx === 'rain' || wx === 'snow' ? 1 : 0);
    if (!ev.wind) {
      if (ev.n) enjoy();
      skMsg = ev.n ? `<span>🪨 ${ev.n}번 튀었어요!</span>` + (ev.rec && ev.prev ? ' <small>(새 기록)</small>' : '') : '💦 퐁당! <small>막대가 꼭대기일 때 놓아 보세요</small>';
      skMsgT = now + 3000;
      if (ev.rec) { toast?.(`🪨 ${skName(place)} 물수제비 새 기록: ${ev.n}번 +${SKIP_XP} XP`); try { reward?.(SKIP_XP, 0); } catch {} }
      save();
    } else { skipping = playerHere(); skMsg = null; }
    showSkip(true, true, now);
    thrower.press(ray, ev, now);
    return ev;
  }
  function skipCard() {
    const P = skip.places(), top = P[0]?.[1] || 0;
    return {
      got: top >= 10, title: `${top >= 10 ? '🏆' : '🪨'} 물수제비 (최고 ${top}번)`,
      desc: (P.length ? P.map(([k, n]) => `🌊 <span>${skName(k)}</span> <small>최고 ${n}번</small>`).join(SEP) + '<br>' : '')
        + `<small><span>강가나 바닷가를 걸을 때 ${SKIP_KEY.label} 두 번: 막대가 꼭대기일 때 놓으면 많이 튀어요</span> <span>(10번 넘기면 완성)</span></small>`,
    };
  }
  // 길고양이(cat-core.js): 지방 도시 길을 걸으면 가끔 둘레 7~11 m 빈 땅(차도,물,건물,비탈 아님)에 고양이 한 마리(street-animals.js 세 버전, 그리기 1번,
  // 있는 동안만). 천천히 다가가면 친해져 털 무늬 도감(처음이면 +XP 알림), 뛰어서 다가가면 달아남. 안내는 왼쪽 아래 작은 칸(버스 칸 자리: 버스를 탄 동안엔 고양이 없음).
  // 알림 '끔'이면 고양이도 칸도 없음
  const cats = createCats(core.saved), ctBox = D.createElement('div');
  ctBox.id = 'journey-cat';
  ctBox.setAttribute?.('role', 'status');
  const ctcss = D.createElement('style');
  ctcss.textContent = '#journey-cat{position:fixed;left:16px;bottom:220px;z-index:39;max-width:min(280px,76vw);padding:8px 12px;border-radius:10px;background:rgba(20,24,32,.84);color:#fff;font-size:13px;line-height:1.5;opacity:0;transform:translateY(6px);transition:opacity .3s,transform .3s;pointer-events:none}#journey-cat.on{opacity:1;transform:none}body.mb-port #journey-cat{bottom:calc(252px + env(safe-area-inset-bottom,0px))}';
  D.head?.appendChild?.(ctcss); D.body?.appendChild?.(ctBox);
  let ctMesh = null, ctPrev = null, ctSig = '', ctMsg = null, ctMsgT = 0;
  const ctGround = (x, z) => G.heightAt?.(x, z) ?? 0;
  function ctOk(px, pz) {
    const C = G?.streamer?.collider, y0 = ctGround(px, pz);
    return (x, z) => {
      try {
        if (C?.kindAt && C.kindAt(x, z) === 1) return false;
        if (G.coverAt && G.coverAt(x, z) === 3) return false;
        const y = ctGround(x, z);
        if (C?.roofAt && C.roofAt(x, z, Infinity) > y + .3) return false;
        return Math.abs(y - y0) < 1.5;
      } catch { return false; }
    };
  }
  const ctLow = () => plainView(G);
  function ctDrop() { ctMesh?.(); ctMesh = null; }
  function ctBuild(c) {
    ctDrop();
    if (G?.THREE && G.scene) ctMesh = placeCat(G.THREE, G.scene, c, ctGround(c.x, c.z), ctLow);
  }
  function ctDraw(x, z, now) {
    const c = cats.cat;
    let html = '';
    if (ctMsg && now < ctMsgT) html = ctMsg;
    else if (c && c.petAt == null) html = `<b>🐈 길고양이: ${c.coat.name}</b><div><small>천천히 걸어서 다가가 보세요</small> <small>${fmtD(Math.hypot(c.x - x, c.z - z))}</small></div>`;
    if (html !== ctSig) { ctSig = html; showCard(ctBox, html); }
    ctBox.classList[html ? 'add' : 'remove']('on');
    dodge(ctBox);
  }
  // 20차 비평: 폰 제주에서 길고양이 카드가 기분 알약(#life-pill)을 72x11 덮었다. 폰에서는 왼쪽 카드들과 겹치면 가장 가까운 빈 줄(위나 아래)로 옮긴다
  function dodge(el) {
    el.style.top = el.style.bottom = '';
    if (!D.body?.classList?.contains('mb-touch') || !el.classList.contains('on') || !el.getBoundingClientRect) return;
    const ob = ['god-wish', 'life-pill', 'ui-nearby', 'npc-life-btn', 'hud', 'journey-bus', 'journey-radio', 'mb-stick'].map(i => D.getElementById(i))
      .filter(e => e && e !== el && e.checkVisibility?.({ opacityProperty: true, visibilityProperty: true })).map(e => e.getBoundingClientRect()).filter(r => r.width > 2 && r.height > 2);
    const hit = r => ob.some(b => Math.min(r.right, b.right) - Math.max(r.left, b.left) > 1 && Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top) > 1);
    const r = el.getBoundingClientRect(); if (!hit(r)) return;
    const h = r.height, ts = ob.flatMap(b => [b.top - h - 6, b.bottom + 6]).filter(t => t > 60 && t + h < innerHeight - 8).sort((a, b) => Math.abs(a - r.top) - Math.abs(b - r.top));
    for (const t of ts) if (!hit({ left: r.left, right: r.right, top: t, bottom: t + h })) { el.style.bottom = 'auto'; el.style.top = Math.round(t) + 'px'; return; }
  }
  function checkCats(x, z, now = Date.now()) {
    const st = G?.st; let rd = null; try { rd = trafficNow()?.riding || null; } catch {}
    const onFoot = !!st && (st.mode === 'walk' || st.mode === 'run') && !rd && toastLevel !== 'off';
    const dt = ctPrev ? (now - ctPrev.t) / 1000 : 0, speed = dt > 0 && dt < 3 ? Math.hypot(x - ctPrev.x, z - ctPrev.z) / dt : 0;
    ctPrev = { x, z, t: now };
    const city = onFoot ? core.cityAt(x, z) : null;
    const ev = cats.step({ city: city?.id || null, x, z, speed, onFoot, now, ok: ctOk(x, z) });
    if (ev?.type === 'spawn') ctBuild(ev.cat);
    else if (ev?.type === 'gone') ctDrop();
    else if (ev?.type === 'spook') { ctDrop(); ctMsg = `<b>🐈 ${ev.cat.coat.name}</b><div><small>놀라서 달아났어요. 다음엔 천천히 걸어서 다가가 보세요</small></div>`; ctMsgT = now + 4000; }
    else if (ev?.type === 'pet') {
      const c = ev.cat, cn = core.cityAt(c.x, c.z)?.name || c.city;
      ctMsg = `<b>🐈 ${c.coat.name}</b><div><small>골골골 소리를 내며 머리를 비볐어요</small></div>`; ctMsgT = now + 4000;
      if (ev.first) {
        toast?.(`🐈 ${cn} 골목에서 ${c.coat.name}와 친해졌어요 (고양이 도감 ${ev.got}/${ev.n}) +${CAT_REWARD.coat[0]} XP`);
        if (ev.all) setTimeout(() => toast?.(`🏆 고양이 도감 ${ev.n}가지 모두! +${CAT_REWARD.all[0]} XP, ${CAT_REWARD.all[1].toLocaleString()}원`), 2400);
        try { reward?.(CAT_REWARD.coat[0] + (ev.all ? CAT_REWARD.all[0] : 0), CAT_REWARD.coat[1] + (ev.all ? CAT_REWARD.all[1] : 0)); } catch {}
      }
      save();
    }
    if (!onFoot && cats.cat) { cats.clear(); ctDrop(); }
    ctDraw(x, z, now);
    return ev;
  }
  function catsCard() {
    const p = cats.progress(), C = cats.saved.cities, met = Object.keys(C).filter(k => Number.isInteger(C[k]) && C[k] > 0);
    return {
      got: p.done, title: `${p.done ? '🏆' : '🐈'} 고양이 도감 (${p.got}/${p.n})`,
      desc: CAT_COATS.map(c => `${cats.met(c.id) ? '✅' : '⬜'} <span>${c.name}</span>`).join(SEP)
        + (met.length ? `<br><small>만난 도시</small> ` + met.map(k => `<span>${CITY_NAME[k] || k}</span> <small>${C[k]}</small>`).join(SEP) : '')
        + `<br><small><span>지방 도시 골목을 걷다 보면 가끔 길고양이가 앉아 있어요</span> <span>(뛰면 달아나요)</span></small>`,
    };
  }
  // 시장 심부름 배달(errand-core.js): 광역시 전통시장 또는 오일장 영업 중인 노점 근처를 걸으면 오른쪽 아래 칸에 가게 주인의 부탁(같은 도시 다른 곳까지 꾸러미, 제한 시간).
  // Shift+O(또는 단추)로 맡으면 지도 목적지를 빌려 씀(다른 모듈처럼 앞 목적지를 기억했다 돌려줌). 닿으면 '+XP' 알림, 늦거나 순간이동하면 칸에만 알림.
  // 키는 칸이 떠 있을 때만 잡음. 알림 '끔'이면 부탁도 칸도 없음(맡은 일은 계속). 그리기 0
  const ER_KEY = { label: 'Shift+O', code: 'KeyO', shift: true };
  const erPlaces = {};
  for (const fc of FOOD_DATA.cities || []) {
    const cc = (CITY_DATA.cities || []).find(c => c.id === fc.id), pt = ([n, , la, lo]) => { const [x, z] = toXZ(la, lo); return [x, z, n]; };
    erPlaces[fc.id] = { markets: fc.spots.filter(t => t[1] === 'm').map(pt), dests: [...(cc?.spots || []), ...fc.spots].map(pt) };
  }
  const errands = createErrands(core.saved, erPlaces, undefined,
    (key, signal) => fairStop(key, signal, englishPass));
  const erBox = D.createElement('div');
  erBox.id = 'journey-errand';
  const ercss = D.createElement('style');
  ercss.textContent = '#journey-errand{position:fixed;right:16px;bottom:300px;z-index:39;max-width:min(260px,72vw);padding:8px 12px;border-radius:10px;background:rgba(20,24,32,.84);color:#fff;font-size:13px;line-height:1.5;opacity:0;transform:translateY(6px);transition:opacity .3s,transform .3s;pointer-events:none}#journey-errand.on{opacity:1;transform:none;pointer-events:auto}#journey-errand button{margin-top:4px;padding:3px 10px;border:0;border-radius:8px;background:#2f6fd1;color:#fff;font:inherit;cursor:pointer}';
  D.head?.appendChild?.(ercss); D.body?.appendChild?.(erBox);
  let erOffer = null, erKeyOn = false, erSig = '', erMsg = null, erMsgT = 0, errandPin = null;
  const mmss = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.max(0, Math.floor(s)) % 60).padStart(2, '0')}`;
  const erUnmark = () => { releasePin(errandPin); errandPin = null; };
  const erMark = j => { const m = G?.map; if (!m) return; errandPin = setPin(m, errandPin, { x: j.x, z: j.z, label: j.to }); };
  const erClaim = e => e?.type !== 'keyup' && keyIs(ER_KEY, e) && !/^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement?.tagName || '');
  const erKd = e => {
    if (!keyIs(ER_KEY, e)) return;
    const ae = D.activeElement; if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName || '')) return;
    e.preventDefault?.();
    if (!e.repeat) errandNow();
  };
  erBox.addEventListener?.('click', e => { if (e?.target?.closest?.('[data-errand]') || e?.target?.dataset?.errand) errandNow(); });
  function erDraw(x, z, now) {
    const j = errands.job, o = erOffer;
    let html = '';
    if (erMsg && now < erMsgT) html = erMsg;
    else if (j) html = `<b>📦 배달 중: ${j.parcel.icon} <span>${j.parcel.name}</span></b><div>📍 <span>${j.to}</span> <small>${fmtD(Math.hypot(j.x - x, j.z - z))}</small></div><div><small>남은 시간 ${mmss((j.until - now) / 1000)}</small></div><button type="button" data-errand="1">✋ 그만두기</button>`;
    else if (o) html = `<b>📦 <span>${o.from}</span> 심부름</b><div>${o.parcel.icon} <span>${o.parcel.name}</span> ➡️ <span>${o.to}</span> <small>${fmtD(o.d)}</small></div><div><small>${Math.ceil(o.limit / 60)}분 안에 가져다주면 +${o.xp} XP</small></div><div><small>${ER_KEY.label} 로 맡기</small></div><button type="button" data-errand="1">📦 맡기</button>`;
    if (html !== erSig) { erSig = html; showCard(erBox, html); }
    erBox.classList[html ? 'add' : 'remove']('on');
    const want = !!(j || o);
    // O 는 본 게임 키(커뮤니티 창, streamer-shaders.json ui.kMap): 칸이 떠 있는 동안 Shift+O 를 '맡은 키'로 올려 본 게임 처리기가 건너뛰게 함
    // (src/key-claims.js). 처리기는 버블 단계: 맛보기,흥정의 capture 키와 겹치지 않음
    if (want !== erKeyOn) {
      erKeyOn = want; globalThis[want ? 'addEventListener' : 'removeEventListener']?.('keydown', erKd);
      const KC = (globalThis.__keyClaims ||= new Set()); if (want) KC.add(erClaim); else KC.delete(erClaim);
    }
  }
  function checkErrand(x, z, now = Date.now()) {
    const st = G?.st, fly = st?.mode === 'fly', ev = errands.step({ x, z, fly, now });
    if (ev?.type === 'done') {
      const j = ev.job; erUnmark();
      toast?.(`📦 심부름 완료: ${j.to}에 ${j.parcel.name} 배달 (${ev.left}초 남김) +${j.xp} XP, ${j.won.toLocaleString()}원`);
      try { reward?.(j.xp, j.won); } catch {}
      erMsg = `<b>📦 고마워요!</b><div><small>가게 주인이 기뻐해요</small></div>`; erMsgT = now + 4000;
      save();
    } else if (ev?.type === 'late') { erUnmark(); erMsg = `<b>⌛ 시간이 지났어요</b><div><small>꾸러미는 시장으로 돌아갔어요</small></div>`; erMsgT = now + 5000; }
    else if (ev?.type === 'lost') { erUnmark(); erMsg = `<b>🌀 순간이동했어요</b><div><small>꾸러미는 시장으로 돌아갔어요</small></div>`; erMsgT = now + 5000; }
    let rd = null; try { rd = trafficNow()?.riding || null; } catch {}
    const onFoot = !!st && (st.mode === 'walk' || st.mode === 'run') && !rd && toastLevel !== 'off';
    if (!onFoot) errands.leave();
    erOffer = onFoot && !errands.job ? errands.offer(core.cityAt(x, z)?.id || null, x, z, kstDay(now).key,
      fiveDays()?.tradingAt?.(x, z, ER_RADIUS), core.cities) : null;
    erDraw(x, z, now);
    return ev;
  }
  // 맡기, 또는 맡은 일 그만두기
  function errandNow(x = G?.st?.pos?.x, z = G?.st?.pos?.z, now = Date.now()) {
    if (errands.job) { errands.cancel(); erUnmark(); erMsg = '<b>✋ 심부름을 그만뒀어요</b>'; erMsgT = now + 3000; erDraw(x, z, now); return null; }
    if (!erOffer) return null;
    const shown = erOffer;
    checkErrand(x, z, now);
    if (shown !== erOffer) return null;
    const j = errands.accept(erOffer, now, kstDay(now).key);
    if (!j) return null;
    erOffer = null; erMark(j); save(); erDraw(x, z, now);
    return j;
  }
  function errandCard() {
    // The six-city award still counts only the original metro markets.
    const S = errands.saved, all = Object.keys(erPlaces);
    const met = errands.cities().filter(id => Object.hasOwn(erPlaces, id));
    return {
      got: met.length >= all.length, title: `${met.length >= all.length ? '🏆' : '📦'} 시장 심부름 (도시 ${met.length}/${all.length})`,
      desc: all.map(k => `${S.cities[k] ? '✅' : '⬜'} <span>${CITY_NAME[k] || k}</span>${S.cities[k] ? ` <small>${S.cities[k]}번 배달</small>` : ''}`).join(SEP)
        + `<br><small><span>광역시 전통시장 안을 걸으면 가게 주인이 작은 배달을 부탁해요</span> <span>(시장마다 하루 한 번)</span></small>`,
    };
  }
  // 제기차기(jegi-core.js): 지방 도시 명소,공원,번화가(city-data l, p, a) 120 m 안을 걸으면 오른쪽 칸(아래에서 380 px)에 한 판 안내.
  // Shift+Space(또는 단추)로 시작, 판 동안 Space 로 차기(제기가 아래 칸에 닿을 때). 두 키 모두 그때만 '맡은 키'(src/key-claims.js)라
  // 본 게임(Space 뛰기)은 건너뜀. 처리기는 버블 단계(맛보기,흥정 capture 키와 겹치지 않음). 새 기록이면 '+XP' 알림, 알림 '끔'이면 칸도 없음. 그리기 0
  const jegi = createJegi(core.saved), playSites = localPlaySites(toXZ), jgBox = D.createElement('div');
  jgBox.id = 'journey-jegi';
  const jgcss = D.createElement('style');
  jgcss.textContent = `#journey-jegi{position:fixed;right:16px;bottom:380px;z-index:39;max-width:min(240px,70vw);padding:8px 12px;border-radius:10px;background:rgba(20,24,32,.84);color:#fff;font-size:13px;line-height:1.5;opacity:0;transform:translateY(6px);transition:opacity .3s,transform .3s;pointer-events:none}#journey-jegi.on{opacity:1;transform:none;pointer-events:auto}#journey-jegi button{margin-top:4px;padding:3px 10px;border:0;border-radius:8px;background:#2f6fd1;color:#fff;font:inherit;cursor:pointer}#journey-jegi .lane{position:relative;height:90px;width:36px;margin:6px auto;border-radius:8px;background:rgba(255,255,255,.12);overflow:hidden}#journey-jegi .lane b{position:absolute;left:0;right:0;bottom:0;height:${Math.round(JEGI_WIN * 100)}%;background:rgba(250,204,21,.35)}#journey-jegi .lane i{position:absolute;left:50%;top:0;font-style:normal;transform:translate(-50%,-50%);animation:jgf linear forwards}@keyframes jgf{from{top:0}to{top:100%}}`;
  D.head?.appendChild?.(jgcss); D.body?.appendChild?.(jgBox);
  // jgStill: 거의 서 있음(지난 폴부터 1.2 m/s 미만). Shift 는 달리기라 Shift+Space(달리며 뛰기)는 서 있을 때만 시작 키로 맡음
  let jgSite = null, jgSig = '', jgMsg = null, jgMsgT = 0, jgOn = false, jgPrev = null, jgStill = false;
  const jgInput = () => /^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement?.tagName || '');
  const jgPlain = e => !(e.ctrlKey || e.metaKey || e.altKey) && !jgInput();
  // 판 동안: Space(Shift 와 상관없이), 판이 없고 칸이 떠 있으면: Shift+Space
  const jgClaim = e => e?.type !== 'keyup' && e.code === 'Space' && jgPlain(e) && (jegi.round ? true : !!(jgSite && jgStill && e.shiftKey));
  const jgKd = e => {
    if (!jgClaim(e)) return;
    e.preventDefault?.();
    if (!e.repeat) jegiNow();
  };
  jgBox.addEventListener?.('click', e => { if (e?.target?.closest?.('[data-jegi]') || e?.target?.dataset?.jegi) jegiNow(); });
  function jgEnd(ev, now) {
    if (ev.n) enjoy();
    const cn = core.cityAt(G?.st?.pos?.x ?? 0, G?.st?.pos?.z ?? 0)?.name || CITY_NAME[ev.city] || ev.city;
    jgMsg = ev.n ? `<b>🪶 ${ev.n}번 찼어요!</b>` + (ev.rec && ev.prev ? ' <small>(새 기록)</small>' : '') : `<b>🪶 헛발질!</b><div><small>제기가 아래 칸에 닿을 때 차 보세요</small></div>`;
    if (ev.n && ev.why !== 'early') jgMsg += `<div><small>제기를 떨어뜨렸어요</small></div>`;
    jgMsgT = now + 3500;
    if (ev.rec && ev.n) { toast?.(`🪶 ${cn} 제기차기 새 기록: ${ev.n}번 +${JEGI_XP} XP`); try { reward?.(JEGI_XP, 0); } catch {} }
    if (ev.goal) { setTimeout(() => toast?.(`🏅 제기차기 ${JEGI_GOAL}번 넘김! +${JEGI_GOAL_XP} XP`), 2400); try { reward?.(JEGI_GOAL_XP, 0); } catch {} }
    save();
  }
  function jgDraw(now) {
    const r = jegi.round, site = jgSite;
    let html = '';
    if (r) html = `<b>🪶 제기차기 ${r.n}번</b><div class="lane"><b></b><i data-k="${r.n}" style="animation-duration:${r.P}s">🪶</i></div><div><small class="uc-kb">제기가 아래 칸에 닿을 때 Space</small><button class="uc-tc" type="button" data-jegi="1">아래 칸에 닿을 때 차기</button></div>`;
    else if (jgMsg && now < jgMsgT) html = jgMsg;
    else if (site) {
      const b = jegi.best(site.city);
      html = `<b>🪶 제기차기</b>` + (b ? ` <small>이곳 최고 ${b}번</small>` : '') + `<div><small class="uc-kb">서서 Shift+Space 로 시작</small><small class="uc-tc">멈춘 뒤 시작을 누르세요</small></div><button type="button" data-jegi="1">🪶 시작</button>`;
    }
    if (html !== jgSig) { jgSig = html; showCard(jgBox, html); }
    jgBox.classList[html ? 'add' : 'remove']('on');
    const want = !!(r || site);
    if (want !== jgOn) {
      jgOn = want; globalThis[want ? 'addEventListener' : 'removeEventListener']?.('keydown', jgKd);
      const KC = (globalThis.__keyClaims ||= new Set()); if (want) KC.add(jgClaim); else KC.delete(jgClaim);
    }
  }
  function checkJegi(x, z, now = Date.now()) {
    const st = G?.st; let rd = null; try { rd = trafficNow()?.riding || null; } catch {}
    const onFoot = !!st && (st.mode === 'walk' || st.mode === 'run') && !rd && toastLevel !== 'off';
    const dt = jgPrev ? (now - jgPrev.t) / 1000 : 0; jgStill = !!jgPrev && dt > 0 && dt < 3 && Math.hypot(x - jgPrev.x, z - jgPrev.z) / dt < 1.2; jgPrev = { x, z, t: now };
    const c = onFoot ? core.cityAt(x, z) : null;
    jgSite = null;
    if (c) { let bd = JEGI_R; for (const t of playSites(c)) { const d = Math.hypot(t.x - x, t.z - z); if (d < bd) { bd = d; jgSite = t; } } }
    if (jegi.round && (!jgSite || !kicking?.() || jgSite.city !== jegi.round.city)) jegi.cancel();
    const ev = jegi.tick(now);
    if (ev) jgEnd(ev, now);
    jgDraw(now);
    return ev;
  }
  // 시작하거나 차기
  function jegiNow(now = Date.now()) {
    if (jegi.round && !kicking?.()) { jegi.cancel(); jgDraw(now); return null; }
    if (jegi.round) { const ev = jegi.kick(now); if (ev?.end) jgEnd(ev, now); jgDraw(now); return ev; }
    if (!jgSite) return null;
    jgMsg = null; jgStill = true;
    kicking = playerHere();
    const r = jegi.start(jgSite.city, now); jgDraw(now);
    return r;
  }
  function jegiCard() {
    const P = jegi.places(), top = P[0]?.[1] || 0;
    return {
      got: top >= JEGI_GOAL, title: `${top >= JEGI_GOAL ? '🏅' : '🪶'} 제기차기 (최고 ${top}번)`,
      desc: (P.length ? P.map(([k, n]) => `<span>${CITY_NAME[k] || k}</span> <small>최고 ${n}번</small>`).join(SEP) + '<br>' : '')
        + `<small><span>지방 도시 명소나 공원에서 Shift+Space 로 한 판: 제기가 아래 칸에 닿을 때 Space</span> <span>(${JEGI_GOAL}번 넘기면 완성)</span></small>`,
    };
  }
  // 윷놀이(yut-core.js): 지방 도시 명소,공원,동네 자리(제기차기와 같은 자리, YUT_R m 안)에서 걸을 때 낮(아침,낮,노을)이고 비,눈이 안 오면 왼쪽 칸(아래에서 790 px,
  // 화면이 낮으면 위 120 px 띄움)에 '동네 어르신과 한 판'. 두면 화면 가운데 판(29 자리 점, 내 말 빨강, 어르신 말 파랑, 업은 말은 숫자). 내 차례: 던지기, 나온 결과를 말에 쓰기,
  // 어르신 차례는 0.9 초 뒤 한꺼번에(던진 것,옮긴 것 줄로). 처음 이긴 도시면 XP. 자리를 떠나거나 걷지 않으면 판을 접음(기록 안 함). 메시,프레임 없음
  const yut = createYut(core.saved), ytBox = D.createElement('div'), ytPanel = D.createElement('div');
  ytBox.id = 'journey-yut'; ytPanel.id = 'journey-yut-board';
  ytBox.setAttribute?.('role', 'status');
  const ytcss = D.createElement('style');
  ytcss.textContent = '#journey-yut{position:fixed;left:16px;bottom:min(790px,calc(100vh - 120px));z-index:39;max-width:min(250px,72vw);padding:8px 12px;border-radius:10px;background:rgba(70,40,24,.86);color:#fff;font-size:13px;line-height:1.5;opacity:0;transform:translateY(6px);transition:opacity .3s,transform .3s;pointer-events:none}#journey-yut.on{opacity:1;transform:none;pointer-events:auto}'
    + '#journey-yut button,#journey-yut-board button{margin:4px 4px 0 0;padding:3px 9px;border:0;border-radius:6px;background:#f0c27a;color:#3a2210;font-weight:600;cursor:pointer}'
    + '#journey-yut-board{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:41;width:min(300px,90vw);padding:12px;border-radius:12px;background:rgba(48,30,18,.94);color:#fff;font-size:13px;line-height:1.5;display:none}#journey-yut-board.on{display:block}'
    + '#journey-yut-board .yb{position:relative;width:200px;height:200px;margin:8px auto;border:2px solid #c9a36b;background:#e9d6b0}#journey-yut-board .yd{position:absolute;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;background:#8a6a43;font-size:11px;line-height:14px;text-align:center;color:#fff}#journey-yut-board .yd.big{width:18px;height:18px;margin:-9px 0 0 -9px;line-height:18px}#journey-yut-board .yd.p0{background:#d23b2e}#journey-yut-board .yd.p1{background:#2f62c8}#journey-yut-board .yl{font-size:12px;opacity:.85}';
  D.head?.appendChild?.(ytcss); D.body?.appendChild?.(ytBox); D.body?.appendChild?.(ytPanel);
  let ytOk = false, ytSite = null, ytCity = null, ytGame = null, ytSig = '', ytPSig = '', ytMsg = null, ytMsgT = 0, ytLog = [], ytTimer = 0;
  const ytClick = e => { const b = e?.target?.closest?.('[data-yut]') || (e?.target?.dataset?.yut ? e.target : null); if (b) yutAct(b.dataset?.yut); };
  ytBox.addEventListener?.('click', ytClick); ytPanel.addEventListener?.('click', ytClick);
  // 판 위 자리(%): 참먹이 오른쪽 아래, 시계 반대 방향
  const YT_XY = {};
  for (let k = 0; k < 20; k++) { const s = Math.floor(k / 5), f = (k % 5) / 5; YT_XY['O' + k] = [[100, 100 - 100 * f], [100 - 100 * f, 0], [0, 100 * f], [100 * f, 100]][s]; }
  Object.assign(YT_XY, { A1: [83.3, 16.7], A2: [66.7, 33.3], C: [50, 50], E1: [33.3, 66.7], E2: [16.7, 83.3], D1: [16.7, 16.7], D2: [33.3, 33.3], B1: [66.7, 66.7], B2: [83.3, 83.3] });
  const ytWhere = to => (to === 'OUT' ? '나기' : to === 'C' ? '방(가운데)' : to === 'O5' || to === 'O10' || to === 'O15' ? '모서리' : '');
  function ytDrawBoard() {
    const g = ytGame;
    if (!g) { if (ytPSig) { ytPSig = ''; ytPanel.innerHTML = ''; } ytPanel.classList.remove('on'); return; }
    let dots = '';
    for (const n of NODES) {
      const [x, y] = YT_XY[n], who = [0, 1].map(s => g.pieces[s].filter(p => p.pos === n).length), s = who[0] ? 0 : who[1] ? 1 : -1, k = s < 0 ? 0 : who[s];
      dots += `<i class="yd${s >= 0 ? ' p' + s : ''}${['O0', 'O5', 'O10', 'O15', 'C'].includes(n) ? ' big' : ''}" style="left:${x}%;top:${y}%">${k > 1 ? k : ''}</i>`;
    }
    const left = s => g.pieces[s].filter(p => p.pos === null).length, out = s => g.pieces[s].filter(p => p.pos === 'OUT').length;
    let html = `<b>윷놀이</b><div class="yb">${dots}</div><div class="yt-actions">`
      + `<div class="yl"><span>🔴 나: 기다림 ${left(0)}, 남 ${out(0)}</span> / <span>🔵 어르신: 기다림 ${left(1)}, 남 ${out(1)}</span></div>`
      + ytLog.slice(-3).map(l => `<div class="yl">${l}</div>`).join('');
    if (g.winner >= 0) html += g.winner === 0 ? '<div><b>🎉 이겼어요!</b></div>' : '<div><b>어르신이 이겼어요</b></div>';
    else if (g.turn === 1) html += '<div><small>어르신 차례</small></div>';
    else if (g.canThrow) html += (g.queue.length ? `<div><small>모은 결과: ${g.queue.map(n => LABEL[n]).join(', ')}</small></div>` : '') + '<button type="button" data-yut="throw">🥢 윷 던지기</button>';
    else html += '<div><small>어느 말을 옮길까요</small></div>' + yut.choices(g).map((c, k) => `<button type="button" data-yut="m${k}">${LABEL[c.n]}: ${g.pieces[0][c.i].pos === null ? '새 말' : '말 ' + (c.i + 1)}${ytWhere(c.to) ? ' (' + ytWhere(c.to) + ')' : ''}</button>`).join('');
    html += g.winner >= 0 ? '<button type="button" data-yut="close">닫기</button>' : '<button type="button" data-yut="quit">그만두기</button>';
    if (html !== ytPSig) { ytPSig = html; showCard(ytPanel, html + '</div>'); }
    ytPanel.classList.add('on');
  }
  function ytBoxDraw(now = Date.now()) {
    let html = '';
    if (ytGame) html = '';
    else if (ytMsg && now < ytMsgT) html = ytMsg + (ytOk ? '<button type="button" data-yut="start">🥢 한 판 더</button>' : '');
    else if (ytOk) html = '<b>🥢 윷놀이</b><div><small>동네 어르신이 윷판을 폈어요. 말 둘씩 빠른 판</small></div><button type="button" data-yut="start">🥢 한 판 두기</button>';
    if (html !== ytSig) { ytSig = html; showCard(ytBox, html); }
    ytBox.classList[html ? 'add' : 'remove']('on');
    ytDrawBoard();
  }
  function ytEnd(now = Date.now()) {
    const g = ytGame; if (!g) return;
    enjoy();
    const c = yut.saved.cities[g.city];
    ytMsg = g.winner === 0 ? `<b>🎉 어르신을 이겼어요</b><div><small>${CITY_NAME[g.city] || g.city} ${c?.w || 1}승 ${Math.max(0, (c?.p || 1) - (c?.w || 1))}패</small></div>` : `<b>🥢 어르신이 이겼어요</b><div><small>"한 판 더 하겠나?"</small></div>`;
    ytMsgT = now + 8000;
  }
  function ytAi() {
    ytTimer = 0;
    const g = ytGame; if (!g || g.turn !== 1 || g.winner >= 0) return;
    if (!playingYut?.()) { ytCancel(); ytBoxDraw(); return; }
    const parts = [];
    for (const e of yut.aiTurn(g)) {
      if (e.type === 'throw') parts.push(e.lost ? `${LABEL[e.n]}(못 씀)` : LABEL[e.n]);
      else parts.push(`${e.to === 'OUT' ? '말이 났어요' : e.caught ? '내 말을 잡았어요' : e.stacked ? '말을 업었어요' : '옮김'}`);
    }
    ytLog.push(`🔵 어르신: ${parts.join(', ')}`);
    if (g.winner >= 0) { ytEnd(); save(); }
    ytBoxDraw();
  }
  const ytAiLater = () => { if (!ytTimer && ytGame?.turn === 1 && ytGame.winner < 0) ytTimer = setTimeout(ytAi, 900); };
  function ytCancel() { if (ytTimer) clearTimeout(ytTimer); ytTimer = 0; ytGame = null; ytLog = []; }
  function yutAct(act, now = Date.now()) {
    if (ytGame && !playingYut?.()) { ytCancel(); ytBoxDraw(now); return null; }
    if (act === 'start') { if (!ytOk || ytGame) return null; playingYut = playerHere(); ytGame = yut.newGame(ytCity.id); ytLog = []; ytMsg = null; save(); ytBoxDraw(now); return ytGame; }
    const g = ytGame; if (!g) return null;
    if (act === 'quit') { ytCancel(); ytBoxDraw(now); return null; }
    if (act === 'close') { ytCancel(); ytBoxDraw(now); return null; }
    if (g.turn !== 0 || g.winner >= 0) return null;
    let ev = null;
    if (act === 'throw') {
      ev = yut.throwOnce(g);
      if (ev) ytLog.push(`🔴 나: ${LABEL[ev.n]}${ev.lost ? '(옮길 말이 없어 못 씀)' : ev.n >= 4 ? ', 한 번 더' : ''}`);
    } else if (/^m\d+$/.test(act || '')) {
      const c = yut.choices(g)[+act.slice(1)]; if (!c) return null;
      ev = yut.move(g, c.qi, c.i);
      if (ev) ytLog.push(`🔴 나: ${LABEL[ev.n]} ${ev.to === 'OUT' ? '말이 났어요' : ev.caught ? '어르신 말을 잡았어요, 한 번 더' : ev.stacked ? '말을 업었어요' : ''}`.trim());
      if (ev?.win) {
        ytEnd(now);
        if (ev.goal) { toast?.(`🥢 ${CITY_NAME[ev.goal.city] || ev.goal.city} 윷놀이 첫 승 +${YUT_XP} XP`); try { reward?.(YUT_XP, 0); } catch {} }
        save();
      }
    }
    ytAiLater(); ytBoxDraw(now);
    return ev;
  }
  function checkYut(x, z, now = Date.now()) {
    const st = G?.st; let rd = null; try { rd = trafficNow()?.riding || null; } catch {}
    const onFoot = !!st && (st.mode === 'walk' || st.mode === 'run') && !rd && toastLevel !== 'off';
    const c = onFoot ? core.cityAt(x, z) : null, wx = bbWx(), tod = G?.env?.tod;
    ytSite = null;
    if (c) { let bd = YUT_R; for (const t of playSites(c)) { const d = Math.hypot(t.x - x, t.z - z); if (d < bd) { bd = d; ytSite = t; } } }
    ytCity = c; ytOk = !!ytSite && tod !== 'night' && wx !== 'rain' && wx !== 'snow';
    // 판을 두고 감: 걷지 않음, 자리(YUT_R m)를 벗어남, 다른 도시
    if (ytGame && (!playingYut?.() || !onFoot || !c || c.id !== ytGame.city || !ytSite)) ytCancel();
    ytBoxDraw(now);
    return ytOk;
  }
  function yutCard() {
    const C = yut.saved.cities, K = Object.keys(C).filter(k => C[k].p > 0), got = K.filter(k => C[k].t).length;
    return {
      got: got >= 6, title: `${got >= 6 ? '🏆' : '🥢'} 윷놀이 (도시 ${got}곳에서 이김)`,
      desc: (K.length ? K.map(k => `<span>${CITY_NAME[k] || k}</span> <small>${C[k].w}승 ${C[k].p - C[k].w}패</small>`).join(SEP) + '<br>' : '')
        + '<small><span>지방 도시 명소,공원에서 낮에 동네 어르신과 둬요</span> <span>(처음 이기면 도시 도장)</span></small>',
    };
  }
  // 광장 비둘기(pigeon-core.js): 낮에 지방 도시 명소,공원,번화가(제기차기 자리) 가까이 비둘기 10마리(street-animals.js 세 버전, 앉으면 그리기 1번, 나는 동안 3번,
  // 있는 동안만). 가만히 서 있으면 곁으로 다가와 '곁에 모였어요'(도시마다 처음 +XP), 뛰어 들면 날아올라 조금 떨어진 곳에 내림(날 때 2.5초만 프레임마다 그림).
  // 칸은 없음(J 카드에 설명). 알림 '끔'이어도 비둘기는 있음(도장 알림만 숨음)
  const pigeons = createPigeons(core.saved);
  let pgMesh = null, pgPrev = null, pgRaf = 0;
  const pgRafF = f => (globalThis.requestAnimationFrame ? globalThis.requestAnimationFrame(f) : setTimeout(() => f(Date.now()), 16));
  function pgDrop() {
    if (pgRaf && globalThis.cancelAnimationFrame) globalThis.cancelAnimationFrame(pgRaf); pgRaf = 0;
    pgMesh?.drop(); pgMesh = null;
  }
  function pgDraw(f, now = Date.now()) {
    if (!G?.THREE || !G.scene || !f) return;
    pgMesh ||= placeFlock(G.THREE, G.scene, f.birds.length, ctLow);
    const fl = f.fly, u = fl ? Math.min(1, Math.max(0, (now - fl.t) / (PG_FLY_S * 1000))) : 1;
    pgMesh.draw(i => {
      const b = f.birds[i], a = fl ? fl.from[i] || b : b, x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u;
      return { x, z, y: (G.heightAt?.(x, z) ?? 0) + (fl ? Math.sin(Math.PI * u) * 4 : 0), yaw: b.yaw, flap: fl && u < 1 ? Math.sin(now / 45 + i) * .9 : null };
    });
  }
  function pgFly() {
    const loop = t => { const f = pigeons.flock; if (!f || !f.fly || !pgMesh) { pgRaf = 0; return; } const now = Date.now(); pgDraw(f, now); pgRaf = now < f.fly.until ? pgRafF(loop) : 0; };
    pgRaf = pgRafF(loop);
  }
  function checkPigeons(x, z, now = Date.now()) {
    const st = G?.st; let rd = null; try { rd = trafficNow()?.riding || null; } catch {}
    const onFoot = !!st && (st.mode === 'walk' || st.mode === 'run') && !rd;
    const dt = pgPrev ? (now - pgPrev.t) / 1000 : 0, speed = dt > 0 && dt < 3 ? Math.hypot(x - pgPrev.x, z - pgPrev.z) / dt : 0;
    pgPrev = { x, z, t: now };
    const c = core.cityAt(x, z);
    let site = null;
    if (c && !pigeons.flock) { let bd = Infinity; for (const t of playSites(c)) { const d = Math.hypot(t.x - x, t.z - z); if (d < bd) { bd = d; site = t; } } }
    const ev = pigeons.step({ city: c?.id || null, site, x, z, speed, h: clockNow(now), onFoot, now, ok: ctOk(x, z) });
    if (ev?.type === 'gone') pgDrop();
    else if (ev?.type === 'spawn' || ev?.type === 'hop') pgDraw(ev.flock, now);
    else if (ev?.type === 'fly') { pgDraw(ev.flock, now); pgFly(); globalThis.__koopSfx?.cue?.('wings', .4, x, z); }
    else if (ev?.type === 'gather') {
      pgDraw(ev.flock, now);
      if (ev.first) { const r = { xp: PIGEON_XP, won: 0, msg: `🕊️ ${c?.name || ev.flock.city} 비둘기들이 곁에 모였어요 (비둘기 도시 ${ev.n}곳) +${PIGEON_XP} XP` }; if (jumpHeld(x, z)) holdPay(r); else payHeld(r); save(); }
    }
    return ev;
  }
  // 연날리기(kite-core.js): 낮에 지방 바닷가,호숫가,강변 공원과 언덕 위 공원 150 m 안을 걸으면(비,눈 아님) 왼쪽 칸(아래에서 300 px)에 안내.
  // Shift+N(또는 단추)로 띄우고, 바람이 약해지면(💨) 2.5초 안에 Shift+N 로 줄 당기기. 60초 버티면 도시마다 처음 +XP. 연과 줄은 InstancedMesh 1개
  // (상자 7개, 그리기 1번), 떠 있는 동안만 프레임마다 그림. Shift+N 은 칸이 떠 있을 때만 '맡은 키'(Shift+Y 는 whatif 창, 본 게임 N 은 날씨 바꾸기라 Shift 없는 N 은 그대로). 알림 '끔'이면 칸도 연도 없음
  const KT_KEY = { label: 'Shift+N', code: 'KeyN', shift: true };
  const kite = createKite(core.saved), windSite = windSitesNear(kiteSites(CITY_DATA, VIEW_DATA, toXZ), playSites), ktBox = D.createElement('div');
  ktBox.id = 'journey-kite';
  const ktcss = D.createElement('style');
  ktcss.textContent = '#journey-kite{position:fixed;left:16px;bottom:300px;z-index:39;max-width:min(250px,72vw);padding:8px 12px;border-radius:10px;background:rgba(20,24,32,.84);color:#fff;font-size:13px;line-height:1.5;opacity:0;transform:translateY(6px);transition:opacity .3s,transform .3s;pointer-events:none}#journey-kite.on{opacity:1;transform:none;pointer-events:auto}#journey-kite button{margin:4px 4px 0 0;padding:3px 10px;border:0;border-radius:8px;background:#2f6fd1;color:#fff;font:inherit;cursor:pointer}#journey-kite .dip{color:#fde68a;font-weight:600}';
  D.head?.appendChild?.(ktcss); D.body?.appendChild?.(ktBox);
  let ktSite = null, ktSig = '', ktMsg = null, ktMsgT = 0, ktOn = false, ktMesh = null, ktRaf = 0;
  const ktRafF = f => (globalThis.requestAnimationFrame ? globalThis.requestAnimationFrame(f) : setTimeout(() => f(Date.now()), 16));
  const ktWet = () => { let m = null; try { m = G?.weather?.mode ?? null; } catch {} return m === 'rain' || m === 'snow'; };
  const ktClaim = e => e?.type !== 'keyup' && keyIs(KT_KEY, e) && !/^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement?.tagName || '');
  const ktKd = e => { if (!ktClaim(e)) return; e.preventDefault?.(); if (!e.repeat) kiteNow(); };
  ktBox.addEventListener?.('click', e => { const b = e?.target?.closest?.('[data-kite]') || (e?.target?.dataset?.kite ? e.target : null); if (b) (b.dataset?.kite === 'land' ? kiteLand('') : kiteNow()); });
  function ktDrop() {
    if (ktRaf && globalThis.cancelAnimationFrame) globalThis.cancelAnimationFrame(ktRaf); ktRaf = 0;
    if (!ktMesh) return;
    G?.scene?.remove?.(ktMesh); ktMesh.geometry?.dispose?.(); ktMesh.material?.dispose?.(); ktMesh.dispose?.(); ktMesh = null;
  }
  // 연 자리: 플레이어 손에서 바람 아래쪽(k.yaw)으로 높이에 따라 멀리, 살랑 흔들림. 줄은 손과 연 가운데를 잇는 가는 상자
  function ktDraw(now = Date.now()) {
    const k = kite.kite, T = G?.THREE, p = G?.st?.pos; if (!k || !T || !G?.scene || !p) return;
    if (!ktMesh) {
      ktMesh = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ color: 0xffffff, roughness: .8 }), KITE_PARTS.length + 1);
      ktMesh.name = 'journey-kite'; ktMesh.frustumCulled = false;
      const col = new T.Color(); KITE_PARTS.forEach((q, i) => ktMesh.setColorAt(i, col.setHex(KITE_COL[q[6]]))); ktMesh.setColorAt(KITE_PARTS.length, col.setHex(KITE_COL.line));
      if (ktMesh.instanceColor) ktMesh.instanceColor.needsUpdate = true;
      G.scene.add(ktMesh);
    }
    const h = kite.height(now), gy = G.heightAt?.(p.x, p.z) ?? 0, hz = 6 + h * .6, tt = now / 1000;
    const kx = p.x + Math.sin(k.yaw) * hz + Math.cos(k.yaw) * Math.sin(tt * .9) * 1.2, kz = p.z + Math.cos(k.yaw) * hz - Math.sin(k.yaw) * Math.sin(tt * .9) * 1.2, ky = gy + 1.3 + h;
    const o = ktDraw.o || (ktDraw.o = { k: new T.Object3D(), q: new T.Object3D(), m: new T.Matrix4() });
    o.k.position.set(kx, ky, kz); o.k.rotation.set(-.35, k.yaw + Math.PI, Math.sin(tt * 1.3) * .25); o.k.scale.set(1, 1, 1); o.k.updateMatrix();
    KITE_PARTS.forEach(([w, hh, d, ox, oy, oz], i) => { o.q.position.set(ox, oy, oz); o.q.rotation.set(0, 0, 0); o.q.scale.set(w, hh, d); o.q.updateMatrix(); o.m.multiplyMatrices(o.k.matrix, o.q.matrix); ktMesh.setMatrixAt(i, o.m); });
    const hx = p.x, hy = gy + 1.3, hzp = p.z, len = Math.hypot(kx - hx, ky - hy, kz - hzp);
    o.q.position.set((hx + kx) / 2, (hy + ky) / 2, (hzp + kz) / 2); o.q.rotation.set(0, 0, 0); o.q.scale.set(.02, .02, len); o.q.lookAt(kx, ky, kz); o.q.updateMatrix(); ktMesh.setMatrixAt(KITE_PARTS.length, o.q.matrix);
    ktMesh.instanceMatrix.needsUpdate = true;
  }
  function ktLoop() {
    if (ktRaf) return;
    const loop = () => {
      ktRaf = 0;
      if (!kite.kite) return;
      const now = Date.now();
      if (!flyingKite?.()) { kiteLand('', now); return; }
      ktEvent(kite.step(now), now);
      if (kite.kite) { ktDraw(now); ktRaf = ktRafF(loop); }
    };
    ktRaf = ktRafF(loop);
  }
  function ktEvent(ev, now) {
    if (!ev) return;
    if (ev.type === 'fall') { ktDrop(); ktMsg = `<b>🪁 연이 떨어졌어요</b><div><small>바람이 약할 때 ${KT_KEY.label} 로 줄을 당겨 보세요</small></div>`; ktMsgT = now + 4000; }
    else if (ev.type === 'held') {
      enjoy();
      const cn = core.cityAt(G?.st?.pos?.x ?? 0, G?.st?.pos?.z ?? 0)?.name || CITY_NAME[ev.kite.city] || ev.kite.city;
      ktMsg = `<b>🪁 ${KITE_HOLD_S}초 버텼어요!</b>`; ktMsgT = now + 3000;
      if (ev.first) { toast?.(`🪁 ${cn} 하늘에 연을 ${KITE_HOLD_S}초 띄웠어요 (연날리기 도시 ${ev.n}곳) +${KITE_XP} XP`); try { reward?.(KITE_XP, 0); } catch {} }
      save();
    }
    ktBoxDraw(now);
  }
  function ktBoxDraw(now) {
    const k = kite.kite;
    let html = '';
    if (k) {
      const dip = k.dip && now >= k.dip.t;
      html = `<b>🪁 높이 ${Math.round(kite.height(now))}m</b><div><small>버틴 시간 ${Math.min(KITE_HOLD_S, Math.floor((now - k.start) / 1000))}/${KITE_HOLD_S}초</small></div>`
        + (dip ? `<div class="dip">💨 바람이 약해요! ${KT_KEY.label} 로 줄 당기기</div>` : '')
        + (ktMsg && now < ktMsgT ? `<div>${ktMsg}</div>` : '')
        + `<button type="button" data-kite="pull">🪢 줄 당기기</button><button type="button" data-kite="land">🪁 내리기</button>`;
    } else if (ktMsg && now < ktMsgT) html = ktMsg;
    else if (ktSite) html = `<b>🪁 연날리기</b><div><small>${KT_KEY.label} 로 연을 띄워 보세요</small></div><button type="button" data-kite="go">🪁 띄우기</button>`;
    if (html !== ktSig) { ktSig = html; showCard(ktBox, html); }
    ktBox.classList[html ? 'add' : 'remove']('on');
    const want = !!(k || ktSite);
    if (want !== ktOn) {
      ktOn = want; globalThis[want ? 'addEventListener' : 'removeEventListener']?.('keydown', ktKd);
      const KC = (globalThis.__keyClaims ||= new Set()); if (want) KC.add(ktClaim); else KC.delete(ktClaim);
    }
  }
  function kiteLand(msg, now = Date.now()) {
    if (!kite.land()) return;
    ktDrop(); if (msg) { ktMsg = msg; ktMsgT = now + 4000; }
    ktBoxDraw(now);
  }
  function checkKite(x, z, now = Date.now()) {
    const st = G?.st; let rd = null; try { rd = trafficNow()?.riding || null; } catch {}
    const onFoot = !!st && (st.mode === 'walk' || st.mode === 'run') && !rd && toastLevel !== 'off';
    const h = clockNow(now), day = h >= KITE_DAY_H[0] && h < KITE_DAY_H[1], c = onFoot ? core.cityAt(x, z) : null;
    ktSite = c && day && !ktWet() ? windSite(c, x, z, KITE_R) : null;
    if (kite.kite) {
      if (!flyingKite?.() || !onFoot || (ktSite && ktSite.city !== kite.kite.city)) kiteLand('', now);
      else if (ktWet()) kiteLand('<b>🌧️ 비가 와서 연을 내렸어요</b>', now);
      else if (!ktSite) kiteLand('<b>🪁 연을 감아 내렸어요</b><div><small>연날리기 하는 곳을 벗어났어요</small></div>', now);
      else { ktEvent(kite.step(now), now); if (kite.kite) { ktDraw(now); ktLoop(); } }
    }
    ktBoxDraw(now);
    return ktSite;
  }
  // 띄우거나 줄 당기기
  function kiteNow(now = Date.now()) {
    if (kite.kite && !flyingKite?.()) { kiteLand('', now); return null; }
    if (kite.kite) { const r = kite.pull(now); ktBoxDraw(now); return r; }
    if (!ktSite) return null;
    ktMsg = null;
    flyingKite = playerHere();
    const k = kite.launch(ktSite.city, now);
    ktDraw(now); ktLoop(); ktBoxDraw(now);
    return k;
  }
  function kiteCard() {
    const C = kite.cities();
    return {
      got: C.length >= 6, title: `${C.length >= 6 ? '🏆' : '🪁'} 연날리기 (도시 ${C.length}곳)`,
      desc: (C.length ? C.map(k => `<span>${CITY_NAME[k] || k}</span>`).join(SEP) + '<br>' : '')
        + `<small><span>낮에 바닷가나 강변,언덕 위 공원에서 ${KT_KEY.label} 로 연을 띄우고 바람이 약할 때 줄을 당겨 ${KITE_HOLD_S}초 버티기</span></small>`,
    };
  }
  function pigeonCard() {
    const C = pigeons.cities();
    return {
      got: C.length >= 6, title: `${C.length >= 6 ? '🏆' : '🕊️'} 광장 비둘기 (도시 ${C.length}곳)`,
      desc: (C.length ? C.map(k => `<span>${CITY_NAME[k] || k}</span>`).join(SEP) + '<br>' : '')
        + `<small><span>낮에 지방 도시 명소나 공원에서 가만히 서 있으면 비둘기들이 곁으로 와요</span> <span>(뛰면 날아가요)</span></small>`,
    };
  }
  // 물가 낚시(fish-core.js): 지방 도시(서울 빼고) 물가를 걸으면(물수제비와 같은 판정) 왼쪽 칸(아래에서 430 px, 바닷가 공원에선 연날리기 칸(300 px, 단추 포함 높이 약 110 px) 위). Shift+F(또는 단추)로 찌 던지기,
  // 찌가 움직이면(🐟 입질) 1.3초 안에 Shift+F 로 챔질. 잡은 고기는 놓아 줌, 처음 잡은 고기마다 +XP(J 카드 도감). 찌와 줄은 InstancedMesh 1개
  // (상자 3개, 그리기 1번), 던져 둔 동안만 프레임마다 그림. 물 높이는 찌 자리 땅 + 1.1 m(강,호수 물낯 근사)와 서 있는 둑 높이 가운데 낮은 쪽(추정).
  // Shift+F 는 칸이 떠 있을 때만 '맡은 키'(본 게임 F 는 차 타기라 Shift 없는 F 는 그대로). 알림 '끔'이면 칸도 낚시도 없음
  const fishing = createFishing(core.saved), banks = createBankAccess(), fsBox = D.createElement('div');
  fsBox.id = 'journey-fish';
  const fscss = D.createElement('style');
  fscss.textContent = '#journey-fish{position:fixed;left:16px;bottom:430px;z-index:39;max-width:min(250px,72vw);padding:8px 12px;border-radius:10px;background:rgba(14,32,44,.86);color:#fff;font-size:13px;line-height:1.5;opacity:0;transform:translateY(6px);transition:opacity .3s,transform .3s;pointer-events:none}#journey-fish.on{opacity:1;transform:none;pointer-events:auto}#journey-fish button{margin:4px 4px 0 0;padding:3px 10px;border:0;border-radius:8px;background:#1d8a7a;color:#fff;font:inherit;cursor:pointer}#journey-fish .bite{color:#fde68a;font-weight:600}';
  D.head?.appendChild?.(fscss); D.body?.appendChild?.(fsBox);
  // On a bared tidal flat the same card and key dig for clams
  const clams = createClamDig({ saved: core.saved, game: () => G, key: FISH_KEY, toast, reward, save, redraw: () => fsBoxDraw(Date.now()) });
  let fsHere = null, fsSig = '', fsMsg = null, fsMsgT = 0, fsOn = false, fsMesh = null, fsRaf = 0, fsAt = null;
  const fsRafF = f => (globalThis.requestAnimationFrame ? globalThis.requestAnimationFrame(f) : setTimeout(() => f(Date.now()), 16));
  const fsWater = (a, b) => G.coverAt(a, b) === 3;
  const fsClaim = e => e?.type !== 'keyup' && keyIs(FISH_KEY, e) && !/^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement?.tagName || '');
  const fsKd = e => { if (!fsClaim(e)) return; e.preventDefault?.(); if (!e.repeat) fishNow(); };
  fsBox.addEventListener?.('click', e => { const b = e?.target?.closest?.('[data-fish]') || (e?.target?.dataset?.fish ? e.target : null); if (b) (b.dataset?.fish === 'reel' ? fishReel() : fishNow()); });
  // 지방 도시 밖은 옛 낚시터 표식 근처의 게임 속 물가에서만 허용
  function fsPlace(x, z, shore, cast = false) {
    const st = G?.st; let rd = null; try { rd = trafficNow()?.riding || null; } catch {}
    if (!st || (st.mode !== 'walk' && st.mode !== 'run') || rd || !G?.coverAt || toastLevel === 'off') return banks.leave();
    if (!fishing.line && clams.here) return banks.leave();
    const c = core.cityAt(x, z);
    if (c) banks.leave();
    else if (!bankCell(x, z)) return banks.leave();
    let ray;
    try {
      if (shore === undefined) ray = waterRay(fsWater, x, z);
      if (!(shore ?? ray)) return banks.leave();
    } catch { return banks.leave(); }
    if (!c && !banks.near(x, z)) return null;
    if (cast) fsAt = fsSpot(x, z, ray);
    let kind = 'fresh'; try { kind = waterKind(fsWater, x, z); } catch {}
    return c ? { city: c.id, name: c.name, kind } : { city: '물가', name: '물가', kind };
  }
  // 찌 자리: 가장 가까운 물 방향으로 물가에서 3 m 더
  function fsSpot(x, z, ray) {
    const far = fsWater(x + ray.farX, z + ray.farZ);
    const fx = x + (far ? ray.farX : ray.dx), fz = z + (far ? ray.farZ : ray.dz);
    const hb = G.heightAt?.(x, z) ?? 0, hw = G.heightAt?.(fx, fz) ?? 0;
    return { x: fx, z: fz, y: Math.min(hw + 1.1, hb) };
  }
  function fsDrop() {
    if (fsRaf && globalThis.cancelAnimationFrame) globalThis.cancelAnimationFrame(fsRaf); fsRaf = 0;
    if (!fsMesh) return;
    G?.scene?.remove?.(fsMesh); fsMesh.geometry?.dispose?.(); fsMesh.material?.dispose?.(); fsMesh.dispose?.(); fsMesh = null;
  }
  function fsDraw(now = Date.now()) {
    const T = G?.THREE, p = G?.st?.pos, l = fishing.line; if (!T || !G?.scene || !p || !l || !fsAt) return;
    if (!fsMesh) {
      fsMesh = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ color: 0xffffff, roughness: .6 }), FLOAT_PARTS.length + 1);
      fsMesh.name = 'journey-fish'; fsMesh.frustumCulled = false;
      const col = new T.Color(); FLOAT_PARTS.forEach((q, i) => fsMesh.setColorAt(i, col.setHex(FLOAT_COL[q[5]]))); fsMesh.setColorAt(FLOAT_PARTS.length, col.setHex(FLOAT_COL.line));
      if (fsMesh.instanceColor) fsMesh.instanceColor.needsUpdate = true;
      G.scene.add(fsMesh);
    }
    const o = fsDraw.o || (fsDraw.o = new T.Object3D()), bite = fishing.biting(now);
    const bob = bite ? -.1 - Math.abs(Math.sin(now / 70)) * .12 : Math.sin(now / 600) * .02, fy = fsAt.y + bob;
    FLOAT_PARTS.forEach(([w, h, d, ox, oy], i) => { o.position.set(fsAt.x + ox, fy + oy, fsAt.z); o.rotation.set(0, 0, 0); o.scale.set(w * 1.8, h * 1.8, d * 1.8); o.updateMatrix(); fsMesh.setMatrixAt(i, o.matrix); });
    const gy = G.heightAt?.(p.x, p.z) ?? 0, hx = p.x, hy = gy + 1.5, hz = p.z, tx = fsAt.x, ty = fy + .12, tz = fsAt.z, len = Math.hypot(tx - hx, ty - hy, tz - hz);
    o.position.set((hx + tx) / 2, (hy + ty) / 2, (hz + tz) / 2); o.rotation.set(0, 0, 0); o.scale.set(.012, .012, len); o.lookAt(tx, ty, tz); o.updateMatrix(); fsMesh.setMatrixAt(FLOAT_PARTS.length, o.matrix);
    fsMesh.instanceMatrix.needsUpdate = true;
  }
  function fsLoop() {
    if (fsRaf) return;
    const loop = () => { fsRaf = 0; if (!fishing.line) return; const now = Date.now(); fsEvent(fishing.step(now), now); if (fishing.line) { fsDraw(now); fsRaf = fsRafF(loop); } };
    fsRaf = fsRafF(loop);
  }
  function fsEvent(ev, now) {
    if (!ev) return;
    if (ev.type === 'late') { fsDrop(); fsMsg = `<b>🐟 놓쳤어요</b><div><small>찌가 움직이면 ${FISH_BITE_S}초 안에 ${FISH_KEY.label}</small></div>`; fsMsgT = now + 4000; save(); }
    else if (ev.type === 'early') { fsDrop(); fsMsg = '<b>🪝 빈 바늘</b><div><small>찌가 움직일 때까지 기다려 보세요</small></div>'; fsMsgT = now + 4000; save(); }
    else if (ev.type === 'catch') {
      fsDrop();
      const cn = core.cityAt(G?.st?.pos?.x ?? 0, G?.st?.pos?.z ?? 0)?.name || CITY_NAME[ev.line.city] || ev.line.city;
      fsMsg = `<b>🎣 ${ev.name} ${ev.cm}cm</b>` + (ev.rec ? ' <small>(가장 큰 것)</small>' : '') + '<div><small>사진 찍고 놓아 주었어요</small></div>'; fsMsgT = now + 5000;
      if (ev.first) { toast?.(`🎣 ${cn} 첫 ${ev.name} ${ev.cm}cm (도감 ${ev.n}/${FISH.length}) +${FISH_XP} XP`); try { reward?.(FISH_XP, 0); } catch {} }
      save();
    }
    fsBoxDraw(now);
  }
  function fsBoxDraw(now) {
    const l = fishing.line;
    let html = '';
    if (l) {
      const bite = fishing.biting(now);
      html = `<b>🎣 낚시</b> <small>${WATER_NAME[l.kind]}</small>`
        + (bite ? `<div class="bite">🐟 입질! ${FISH_KEY.label} 로 챔질</div>` : '<div><small>찌를 지켜보는 중</small></div>')
        + `<button type="button" data-fish="hook">🪝 챔질</button><button type="button" data-fish="reel">🎣 걷기</button>`;
    } else if (clams.here || clams.busy) html = clams.html(now);
    else if (fsMsg && now < fsMsgT) html = fsMsg + (fsHere ? `<button type="button" data-fish="cast">🎣 다시 던지기</button>` : '');
    else if (fsHere) html = `<b>🎣 낚시</b> <small>${WATER_NAME[fsHere.kind]}</small><div><small>${FISH_KEY.label} 로 찌 던지기</small></div><button type="button" data-fish="cast">🎣 던지기</button>`;
    if (html !== fsSig) { fsSig = html; showCard(fsBox, html); }
    fsBox.classList[html ? 'add' : 'remove']('on');
    const want = !!(l || fsHere || clams.here);
    if (want !== fsOn) {
      fsOn = want; globalThis[want ? 'addEventListener' : 'removeEventListener']?.('keydown', fsKd);
      const KC = (globalThis.__keyClaims ||= new Set()); if (want) KC.add(fsClaim); else KC.delete(fsClaim);
    }
  }
  function fishReel(now = Date.now()) {
    if (!fishing.cancel()) return;
    fsDrop(); fsMsg = null; fsBoxDraw(now);
  }
  const inReach = (x, z) => fsAt && Math.hypot(fsAt.x - x, fsAt.z - z) <= 16;
  function checkFish(x, z, now = Date.now(), shore) {
    clams.check(x, z, now, toastLevel === 'off');
    fsHere = fsPlace(x, z, shore);
    if (fishing.line) {
      // 물가를 벗어나거나 탈것에 타면 줄을 거둠(물가를 따라 몇 걸음은 괜찮음)
      if (!fsHere || !inReach(x, z)) { fishing.cancel(); fsDrop(); fsMsg = fsHere ? null : '<b>🎣 줄을 거뒀어요</b>'; fsMsgT = now + 3000; }
      else { fsEvent(fishing.step(now), now); if (fishing.line) { fsDraw(now); fsLoop(); } }
    }
    fsBoxDraw(now);
    return fsHere;
  }
  // 던지거나 챔질
  function fishNow(now = Date.now()) {
    const p = G?.st?.pos;
    if (fishing.line) {
      // Moving or boarding between polls must not award a catch.
      fsHere = p && inReach(p.x, p.z) ? fsPlace(p.x, p.z) : null;
      if (!fsHere) { banks.leave(); fishReel(now); return null; }
      const ev = fishing.hook(now); fsEvent(ev, now); return ev;
    }
    if (!p) return null;
    if (clams.press(now)) return null;
    const here = fsPlace(p.x, p.z, undefined, true); if (!here) return null;
    fsHere = here;
    fsMsg = null;
    const l = fishing.cast({ city: here.city, kind: here.kind, month: kstMonth(now) }, now);
    fsDraw(now); fsLoop(); fsBoxDraw(now);
    return l;
  }
  function fishCard() {
    const L = fishing.saved.log, sea = fishing.caught('sea'), fresh = fishing.caught('fresh'), all = sea.length + fresh.length;
    const row = (kind, got) => `${kind === 'sea' ? '🌊' : '🏞️'} <span>${WATER_NAME[kind]}</span> ${got.length}/${FISH.filter(f => f[1] === kind).length}`
      + (got.length ? ': ' + got.map(n => `<span>${n}</span> <small>${L[n].best}cm</small>`).join(SEP) : '');
    return {
      got: all >= FISH.length, title: `${all >= FISH.length ? '🏆' : '🎣'} 물고기 도감 (${all}/${FISH.length})`,
      desc: row('sea', sea) + '<br>' + row('fresh', fresh) + '<br>'
        + `<small><span>지방 도시 물가에서 ${FISH_KEY.label} 로 찌를 던지고 찌가 움직이면 챔질</span> <span>(철마다 잡히는 고기가 달라요)</span></small>`,
    };
  }
  // 거리 버스킹(busk-core.js): 저녁(18~22시 KST, 비,눈 아님) 지방 도시 명소,공원,번화가(제기차기 자리) 가운데 날마다 다른 60% 자리에 버스커
  // (상자 10개 InstancedMesh 1개, 그리기 1번, 200 m 안에서만, 프레임마다 그리지 않음). 15 m 안에 가면 새 곡을 시작하고, 25 m 밖으로 나가지 않고
  // 끝까지 들으면 도시마다 처음 +XP. 소리는 메뉴 설정 '도시 거리 소리'(seoulworld.ui.v1 snd, 기본 꺼짐)가 켜졌을 때만: 공용 문맥(__koopAC)에
  // 폴(0.5초)마다 0.8초 앞까지 음을 예약(새 타이머 없음). 소리가 꺼져 있으면 칸에 켜는 곳 안내. 키 없음(박수는 단추). 칸은 왼쪽 아래에서 300 px
  // (연날리기 칸과 같은 자리지만 연날리기는 낮에만, 버스킹은 저녁에만)
  const busk = createBusking(core.saved), bkBox = D.createElement('div');
  bkBox.id = 'journey-busk';
  const bkcss = D.createElement('style');
  bkcss.textContent = '#journey-busk{position:fixed;left:16px;bottom:300px;z-index:39;max-width:min(250px,72vw);padding:8px 12px;border-radius:10px;background:rgba(36,20,44,.86);color:#fff;font-size:13px;line-height:1.5;opacity:0;transform:translateY(6px);transition:opacity .3s,transform .3s;pointer-events:none}#journey-busk.on{opacity:1;transform:none;pointer-events:auto}#journey-busk button{margin:4px 4px 0 0;padding:3px 10px;border:0;border-radius:8px;background:#9d4edd;color:#fff;font:inherit;cursor:pointer}';
  D.head?.appendChild?.(bkcss); D.body?.appendChild?.(bkBox);
  let bkHere = null, bkSig = '', bkMsg = null, bkMsgT = 0, bkMesh = null, bkAudio = null;
  bkBox.addEventListener?.('click', e => { const b = e?.target?.closest?.('[data-busk]') || (e?.target?.dataset?.busk ? e.target : null); if (b) buskClap(); });
  const bkSndOn = () => { try { return !!JSON.parse(globalThis.localStorage?.getItem('seoulworld.ui.v1') || 'null')?.snd; } catch { return false; } };
  const bkWet = () => { let m = null; try { m = G?.weather?.mode ?? null; } catch {} return m === 'rain' || m === 'snow'; };
  // 가까이 가면 단순한 모양 대신 거리 시민과 같은 아바타가 선다 (npc/role-people.js). 돌려준 함수로 내린다
  function standIn(spot) {
    if (!globalThis.__game?.ensureAvatar) return null;
    let off = null, gone = false;
    import('../npc/role-people.js').then(m => { if (!gone) off = m.place(spot); }, () => {});
    return () => { gone = true; off?.(); };
  }
  const guests = guestStage();
  const concerts = buskGuide(core, playSites, G, busk, clockNow, bkWet, () => toastLevel === 'off');
  let bkOff = null;
  function bkDrop() {
    guests.drop();
    bkOff?.(); bkOff = null;
    if (!bkMesh) return;
    G?.scene?.remove?.(bkMesh); bkMesh.geometry?.dispose?.(); bkMesh.material?.dispose?.(); bkMesh.dispose?.(); bkMesh = null;
  }
  // 버스커 자리: 자리 둘레 첫 빈 땅(차도,물,지붕 밑 아님), 바라보는 쪽은 자리 이름 해시
  function bkPlace(site) {
    const ok = ctOk(site.x, site.z), a0 = (bkHash(site.name) % 360) * Math.PI / 180;
    for (const r of [0, 8, 16, 24]) for (let k = 0; k < (r ? 8 : 1); k++) { const a = a0 + k * Math.PI / 4, x = site.x + Math.cos(a) * r, z = site.z + Math.sin(a) * r; if (ok(x, z)) return { x, z, yaw: a0 }; }
    return null;
  }
  function bkDraw(b) {
    const T = G?.THREE; if (!T || !G?.scene || !b?.at) return;
    if (bkMesh) return;
    bkMesh = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ color: 0xffffff, roughness: .8 }), BUSK_PARTS.length);
    bkMesh.name = 'journey-busk'; bkMesh.frustumCulled = false;
    const col = new T.Color(), o = new T.Object3D(), { x, z, yaw } = b.at, y = G.heightAt?.(x, z) ?? 0, cs = Math.cos(yaw), sn = Math.sin(yaw);
    BUSK_PARTS.forEach(([w, h, d, ox, oy, oz, c], i) => {
      o.position.set(x + ox * cs + oz * sn, y + oy, z - ox * sn + oz * cs); o.rotation.set(0, yaw, 0); o.scale.set(w, h, d); o.updateMatrix();
      bkMesh.setMatrixAt(i, o.matrix); bkMesh.setColorAt(i, col.setHex(BUSK_COL[c]));
    });
    bkMesh.instanceMatrix.needsUpdate = true; if (bkMesh.instanceColor) bkMesh.instanceColor.needsUpdate = true;
    G.scene.add(bkMesh);
    const mesh = bkMesh;
    bkOff = standIn({ key: 'busk-' + b.site.name + b.day, role: 'busker', x, y, z, yaw, onShow: on => { mesh.visible = !on; } });
  }
  // 소리: 듣는 동안(busk.cur) 곡을 되풀이, 폴마다 0.8초 앞까지 예약. 거리에 따라 작게
  let bkPlaying = false;
  function bkFocus(active) {
    if (bkPlaying === active) return;
    bkPlaying = active;
    D.body?.classList?.toggle('hearing-busk', active);
    globalThis.dispatchEvent?.(new CustomEvent('koop:music-focus', { detail: { reason: 'busk', active } }));
  }
  function bkSound(now, d) {
    const cur = busk.cur, song = bkHere?.song;
    if (!cur || !song || !bkSndOn() || D?.hidden) { bkFocus(false); if (bkAudio) { try { bkAudio.g.gain.setTargetAtTime(0, bkAudio.ctx.currentTime, .2); } catch {} bkAudio.next = null; } return 0; }
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    let ctx = null; try { ctx = globalThis.__koopAC ||= AC ? new AC() : null; } catch {} if (!ctx) return 0;
    if (ctx.state === 'suspended') { try { ctx.resume?.()?.catch?.(() => {}); } catch {} }
    if (!bkAudio || bkAudio.ctx !== ctx) { const g = ctx.createGain(); g.gain.value = 0; g.connect(ctx.destination); bkAudio = { ctx, g, next: null }; }
    bkFocus(true);
    const A = bkAudio, spb = 60 / song.bpm, el = (now - cur.t0) / 1000, beatNow = el / spb, ahead = beatNow + .8 / spb;
    A.g.gain.setTargetAtTime(.16 * Math.max(.25, 1 - d / BK_LEAVE_R), ctx.currentTime, .3);
    if (A.next == null || A.next < beatNow - 1) A.next = beatNow;
    let n = 0;
    for (let b = A.next; b < ahead;) {
      const loop = Math.floor(b / song.beats), b0 = b - loop * song.beats, b1 = Math.min(song.beats, b0 + (ahead - b));
      for (const [t, m, dur, v, kind] of notesBetween(song, b0, b1)) {
        const when = ctx.currentTime + ((loop * song.beats + t) - beatNow) * spb; if (when < ctx.currentTime - .01) continue;
        const o = ctx.createOscillator(), e = ctx.createGain(), len = dur * spb * (kind === 'b' ? 1.4 : 1.8);
        o.type = kind === 'b' ? 'sine' : 'triangle'; o.frequency.value = midiHz(m);
        e.gain.setValueAtTime(0, when); e.gain.linearRampToValueAtTime(v * (kind === 'b' ? .9 : .55), when + .008); e.gain.exponentialRampToValueAtTime(.001, when + len);
        o.connect(e); e.connect(A.g); o.start(when); o.stop(when + len + .05); o.onended = () => { try { o.disconnect(); e.disconnect(); } catch {} };
        n++;
      }
      if (guests.count) guests.schedule(ctx, A.g, b0, b1, ctx.currentTime + (loop * song.beats - beatNow) * spb);
      b += b1 - b0;
    }
    A.next = ahead;
    return n;
  }
  let bkSec = '';
  function bkBoxDraw(now) {
    const cur = busk.cur, h = bkHere;
    let html = ''; bkSec = '';
    if (h && h.d <= BK_SHOW_R) {
      if (!cur) html = `<b>🎸 거리 공연</b><div><small>가까이 가서 들어 보세요</small></div>`;
      else {
        const sec = Math.min(Math.round(h.song.secs), Math.floor((now - cur.t0) / 1000));
        bkSec = cur.done ? '' : `끝까지 듣기 ${sec}/${Math.round(h.song.secs)}초`;
        html = `<b>🎸 〈${h.song.title}〉</b><div><small data-bk-s>${cur.done ? '끝까지 들었어요' : bkSec}</small></div>`
          + (bkSndOn() ? '' : `<div><small>🔇 메뉴 설정에서 도시 거리 소리를 켜면 들려요</small></div>`)
          + (bkMsg && now < bkMsgT ? `<div>${bkMsg}</div>` : '') + `<button type="button" data-busk="clap">👏 박수</button>`;
      }
    }
    if (html && guests.count) html += '<small> + ' + guests.count + ' 🎶</small>';
    // 23차: 초가 바뀔 때마다 카드 전체(박수 단추 포함)를 다시 그리던 것. 초 글자만 바뀌면 그 한 줄만 고친다
    const sig = bkSec ? html.replace(bkSec, '') : html;
    if (sig !== bkSig) { bkSig = sig; showCard(bkBox, html); }
    else if (bkSec) { const sm = bkBox.querySelector?.('[data-bk-s]'); if (!sm) showCard(bkBox, html); else if (sm.textContent !== bkSec) sm.textContent = bkSec; }
    bkBox.classList[html ? 'add' : 'remove']('on');
  }
  function checkBusk(x, z, now = Date.now()) {
    const st = G?.st; let rd = null; try { rd = trafficNow()?.riding || null; } catch {}
    const onFoot = !!st && (st.mode === 'walk' || st.mode === 'run') && !rd && toastLevel !== 'off';
    const c = core.cityAt(x, z), day = kstDay(now).key;
    let best = null;
    if (c && bkEvening(clockNow(now)) && !bkWet()) for (const t of playSites(c)) { if (!buskerOn(t, day)) continue; const d = Math.hypot(t.x - x, t.z - z); if (d < 200 && (!best || d < best.d)) best = { site: t, d }; }
    if (!best || best.site.name !== bkHere?.site.name || bkHere.day !== day) {
      bkDrop();
      bkHere = best ? { site: best.site, day, city: c.id, cn: c.name, song: songFor(`${best.site.name}|${day}`), at: bkPlace(best.site) } : null;
      if (bkHere && !bkHere.at) bkHere = null;
    }
    if (bkHere) { bkHere.d = Math.hypot(bkHere.at.x - x, bkHere.at.z - z); bkDraw(bkHere); }
    const ev = busk.step(bkHere && onFoot ? { site: bkHere.site, city: bkHere.city, song: bkHere.song, d: bkHere.d, now } : null);
    if (ev?.type === 'heard') {
      if (ev.first) { toast?.(`🎸 ${bkHere.cn} 거리 공연 〈${ev.cur.title}〉 끝까지 들었어요 (버스킹 도시 ${ev.n}곳) +${BUSK_XP} XP`); try { reward?.(BUSK_XP, 0); } catch {} }
      save();
    }
    concerts.poll(day, ev?.type === 'heard' ? bkHere : null);
    guests.update(bkHere, G, ctOk, busk.cur ? (now - busk.cur.t0) * bkHere.song.bpm / 60000 : 0);
    bkSound(now, bkHere?.d ?? 99);
    bkBoxDraw(now);
    return ev;
  }
  function buskClap(now = Date.now()) {
    if (!busk.cur) return 0;
    const n = busk.clap(); bkMsg = '🎸 버스커가 고개 숙여 인사해요'; bkMsgT = now + 2500; save(); bkBoxDraw(now);
    return n;
  }
  function buskCard() {
    const C = busk.saved.cities, K = Object.keys(C);
    return {
      got: K.length >= 6, title: `${K.length >= 6 ? '🏆' : '🎸'} 거리 공연 (도시 ${K.length}곳)`,
      desc: (K.length ? K.map(k => `<span>${CITY_NAME[k] || k}</span> <small>〈<span>${C[k].title}</span>〉</small>`).join(SEP) + '<br>' : '')
        + `<small><span>저녁에 지방 도시 명소나 번화가에서 버스커를 찾아 한 곡을 끝까지 들어 보세요</span> <span>(날마다 자리가 바뀌어요)</span></small>`,
    };
  }
  // 소풍 보물찾기(picnic-core.js): 낮(9~17시 KST)에 지방 도시마다 그날의 소풍 자리(제기차기 자리 가운데 하나) 둘레 40 m 안 빈 땅에
  // 돌 밑 쪽지 5장(돌+쪽지 상자 10개 InstancedMesh 1개, 그리기 1번, 120 m 안에서만, 프레임마다 그리지 않음). 오른쪽 칸(아래에서 500 px, 제기차기 칸 380 px 위)에
  // 가장 가까운 쪽지까지 '차가워요 ~ 뜨거워요', 1.6 m 안에 들어가면 줍기(키 없음), 쪽지마다 상품. 다 찾으면 그 도시 그날 한 번 +XP. 비,눈이어도 함(돌 밑)
  const picnic = createPicnic(core.saved), pcBox = D.createElement('div');
  pcBox.id = 'journey-picnic';
  const pccss = D.createElement('style');
  pccss.textContent = '#journey-picnic{position:fixed;right:16px;bottom:500px;z-index:39;max-width:min(250px,72vw);padding:8px 12px;border-radius:10px;background:rgba(30,40,20,.86);color:#fff;font-size:13px;line-height:1.5;opacity:0;transform:translateY(6px);transition:opacity .3s,transform .3s;pointer-events:none}#journey-picnic.on{opacity:1;transform:none}#journey-picnic .hot{color:#fca5a5;font-weight:600}#journey-picnic .warm{color:#fdba74}#journey-picnic .mild{color:#fde68a}#journey-picnic .cold{color:#93c5fd}';
  D.head?.appendChild?.(pccss); D.body?.appendChild?.(pcBox);
  const PC_HEAT = { hot: '🔥 뜨거워요!', warm: '따뜻해요', mild: '미지근해요', cold: '❄️ 차가워요' };
  let pcHere = null, pcSig = '', pcMsg = null, pcMsgT = 0, pcMesh = null, pcPruned = '';
  function pcDrop() {
    if (!pcMesh) return;
    G?.scene?.remove?.(pcMesh); pcMesh.geometry?.dispose?.(); pcMesh.material?.dispose?.(); pcMesh.dispose?.(); pcMesh = null;
  }
  // 돌과 쪽지 그리기: 찾은 쪽지는 크기 0(돌을 들춘 뒤 쪽지를 가져감: 돌은 남김)
  function pcDraw() {
    const T = G?.THREE, h = pcHere; if (!T || !G?.scene || !h) return;
    if (!pcMesh) {
      pcMesh = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ color: 0xffffff, roughness: .9 }), PC_N * SLIP_PARTS.length);
      pcMesh.name = 'journey-picnic'; pcMesh.frustumCulled = false;
      const col = new T.Color(); for (let i = 0; i < pcMesh.count; i++) pcMesh.setColorAt(i, col.setHex(SLIP_COL[SLIP_PARTS[i % SLIP_PARTS.length][6]]));
      if (pcMesh.instanceColor) pcMesh.instanceColor.needsUpdate = true;
      G.scene.add(pcMesh);
    }
    const o = pcDraw.o || (pcDraw.o = new T.Object3D()), got = picnic.found(h.city, h.day);
    h.slips.forEach(s => {
      const y = G.heightAt?.(s.x, s.z) ?? 0, cs = Math.cos(s.yaw), sn = Math.sin(s.yaw);
      SLIP_PARTS.forEach(([w, hh, l, ox, oy, oz, c], k) => {
        const gone = c === 'paper' && got.includes(s.i);
        o.position.set(s.x + ox * cs + oz * sn, y + oy, s.z - ox * sn + oz * cs); o.rotation.set(0, s.yaw, 0); o.scale.set(gone ? 0 : w, gone ? 0 : hh, gone ? 0 : l); o.updateMatrix();
        pcMesh.setMatrixAt(s.i * SLIP_PARTS.length + k, o.matrix);
      });
    });
    pcMesh.instanceMatrix.needsUpdate = true;
  }
  function pcBoxDraw(now, x, z) {
    const h = pcHere;
    let html = '';
    if (h) {
      const got = picnic.found(h.city, h.day).length, d = picnic.nearest(h.city, h.day, h.slips, x, z), w = d == null ? null : pcHeat(d);
      html = `<b>🎒 소풍 보물찾기</b> <small>쪽지 ${got}/${PC_N}</small>`
        + (pcMsg && now < pcMsgT ? `<div>${pcMsg}</div>` : '')
        + (w ? `<div class="${w}">${PC_HEAT[w]}</div><div><small>돌 밑에 숨은 쪽지를 찾아보세요</small></div>` : `<div><small>오늘 쪽지를 모두 찾았어요</small></div>`);
    }
    if (html !== pcSig) { pcSig = html; showCard(pcBox, html); }
    pcBox.classList[html ? 'add' : 'remove']('on');
  }
  function checkPicnic(x, z, now = Date.now()) {
    const st = G?.st; let rd = null; try { rd = trafficNow()?.riding || null; } catch {}
    const onFoot = !!st && (st.mode === 'walk' || st.mode === 'run') && !rd && toastLevel !== 'off';
    const c = onFoot ? core.cityAt(x, z) : null, day = kstDay(now).key;
    if (pcPruned !== day) { pcPruned = day; picnic.prune(day); }
    let want = null;
    if (c && pcDaytime(clockNow(now))) { const site = pcSiteOf(playSites(c), c.id, day); if (site && Math.hypot(site.x - x, site.z - z) < PC_SHOW_R) want = site; }
    if (!want || want.name !== pcHere?.site.name || pcHere.day !== day) {
      pcDrop(); pcHere = null;
      if (want) { const slips = slipsFor(want, day, ctOk(want.x, want.z)); if (slips) pcHere = { site: want, day, city: c.id, cn: c.name, slips }; }
      if (pcHere) pcDraw();
    }
    const ev = pcHere ? picnic.step({ city: pcHere.city, day, slips: pcHere.slips, x, z, now }) : null;
    if (ev?.type === 'pick') {
      pcMsg = `📜 쪽지 발견: 〈${ev.slip.prize}〉 당첨!`; pcMsgT = now + 4000; pcDraw();
      if (ev.all) { toast?.(`🎒 ${pcHere.cn} 소풍 보물찾기 쪽지 ${PC_N}장 모두 찾았어요 +${PICNIC_XP} XP`); try { reward?.(PICNIC_XP, 0); } catch {} }
      save();
    }
    pcBoxDraw(now, x, z);
    return ev;
  }
  function picnicCard() {
    const P = picnic.saved.prizes, K = Object.keys(P), C = picnic.doneCities();
    return {
      got: C.length >= 6, title: `${C.length >= 6 ? '🏆' : '🎒'} 소풍 보물찾기 (도시 ${C.length}곳)`,
      desc: (C.length ? C.map(k => `<span>${CITY_NAME[k] || k}</span>`).join(SEP) + '<br>' : '')
        + (K.length ? `📜 ${K.map(k => `<span>${k}</span>` + (P[k] > 1 ? ` <small>x${P[k]}</small>` : '')).join(SEP)}<br>` : '')
        + `<small><span>낮에 지방 도시 명소나 공원 가운데 그날의 소풍 자리에서 돌 밑 쪽지 ${PC_N}장 찾기</span> <span>(날마다 숨는 곳이 바뀌어요)</span></small>`,
    };
  }
  // 눈사람 만들기(snow-core.js): 지방 도시에 눈이 올 때(날씨 snow) 빈 땅(차도,물,지붕 밑 아님)을 걸으면 왼쪽 칸(아래에서 300 px: 연날리기,버스킹은
  // 눈 올 때 안 뜸). 단추로 굴리기 시작, 걸으면 공이 커지고, 몸통 놓기, 머리 굴려 얹기(키 없음). 만든 눈사람은 48시간 뒤 녹음(그 사이 조금씩 작아짐).
  // 300 m 안 눈사람 6개까지 + 굴리는 공을 구 InstancedMesh 1개(그리기 1번)로. 굴리는 동안만 프레임마다 그림(공이 발 앞을 따라옴)
  const snow = createSnow(core.saved), snBox = D.createElement('div');
  snBox.id = 'journey-snow';
  const sncss = D.createElement('style');
  sncss.textContent = '#journey-snow{position:fixed;left:16px;bottom:300px;z-index:39;max-width:min(250px,72vw);padding:8px 12px;border-radius:10px;background:rgba(24,40,64,.86);color:#fff;font-size:13px;line-height:1.5;opacity:0;transform:translateY(6px);transition:opacity .3s,transform .3s;pointer-events:none}#journey-snow.on{opacity:1;transform:none;pointer-events:auto}#journey-snow button{margin:4px 4px 0 0;padding:3px 10px;border:0;border-radius:8px;background:#3b82c4;color:#fff;font:inherit;cursor:pointer}#journey-snow button[disabled]{opacity:.5;cursor:default}';
  D.head?.appendChild?.(sncss); D.body?.appendChild?.(snBox);
  const SN_CAP = 6 * PARTS_PER_MAN + 2;
  let snOk = false, snCity = null, snSig = '', snMsg = null, snMsgT = 0, snMesh = null, snRaf = 0, snDir = [0, 1], snPrev = null, snDrawSig = '';
  const snRafF = f => (globalThis.requestAnimationFrame ? globalThis.requestAnimationFrame(f) : setTimeout(() => f(Date.now()), 16));
  snBox.addEventListener?.('click', e => { const b = e?.target?.closest?.('[data-snow]') || (e?.target?.dataset?.snow ? e.target : null); if (b) snowAct(b.dataset?.snow); });
  function snDrop() {
    if (snRaf && globalThis.cancelAnimationFrame) globalThis.cancelAnimationFrame(snRaf); snRaf = 0;
    if (!snMesh) return;
    G?.scene?.remove?.(snMesh); snMesh.geometry?.dispose?.(); snMesh.material?.dispose?.(); snMesh.dispose?.(); snMesh = null; snDrawSig = '';
  }
  // 그릴 것: 가까운 눈사람(녹는 만큼 작게) + 놓은 몸통 + 굴리는 공(발 앞)
  function snDraw(now = Date.now(), force = false) {
    const T = G?.THREE, p = G?.st?.pos; if (!T || !G?.scene || !p) return;
    const men = snow.near(p.x, p.z, 300).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)).slice(0, 6), r = snow.roll;
    const sig = men.map(m => m.t).join(',') + '|' + (r ? 1 : 0) + '|' + Math.floor(now / 6e5);
    if (!men.length && !r) { snDrop(); return; }
    if (!force && sig === snDrawSig && !r) return;
    snDrawSig = sig;
    if (!snMesh) {
      snMesh = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshStandardMaterial({ color: 0xffffff, roughness: .95 }), SN_CAP);
      snMesh.name = 'journey-snow'; snMesh.frustumCulled = false; G.scene.add(snMesh);
    }
    const o = snDraw.o || (snDraw.o = { o: new T.Object3D(), c: new T.Color() }), put = (i, x, y, z, sx, sy, sz, yaw, col) => {
      o.o.position.set(x, y, z); o.o.rotation.set(0, yaw, 0); o.o.scale.set(sx, sy, sz); o.o.updateMatrix(); snMesh.setMatrixAt(i, o.o.matrix); snMesh.setColorAt(i, o.c.setHex(SNOW_COL[col]));
    };
    let i = 0;
    for (const m of men) {
      const k = 1 - snow.melted(m, now) * .4, gy = G.heightAt?.(m.x, m.z) ?? 0, cs = Math.cos(m.yaw), sn = Math.sin(m.yaw);
      for (const [sx, sy, sz, ox, oy, oz, col] of manParts(m.r1 * k, m.r2 * k)) put(i++, m.x + ox * cs + oz * sn, gy + oy, m.z - ox * sn + oz * cs, sx, sy, sz, m.yaw, col);
    }
    if (r?.body) { const b = r.body, gy = G.heightAt?.(b.x, b.z) ?? 0; put(i++, b.x, gy + b.r * .96, b.z, b.r, b.r * .96, b.r, 0, 'snow'); }
    if (r) { const d = r.r + .6, x = p.x + snDir[0] * d, z = p.z + snDir[1] * d; put(i++, x, (G.heightAt?.(x, z) ?? 0) + r.r * .96, z, r.r, r.r * .96, r.r, 0, 'snow'); }
    snMesh.count = i; snMesh.instanceMatrix.needsUpdate = true; if (snMesh.instanceColor) snMesh.instanceColor.needsUpdate = true;
  }
  function snLoop() {
    if (snRaf) return;
    const loop = () => { snRaf = 0; if (!snow.roll) return; snDraw(Date.now(), true); snRaf = snRafF(loop); };
    snRaf = snRafF(loop);
  }
  function snBoxDraw(now, x, z) {
    const r = snow.roll;
    let html = '';
    if (r) {
      const cm = Math.round(r.r * 200), ok = snow.canPlace(), far = r.phase === 'head' && Math.hypot(x - r.body.x, z - r.body.z) > SN_HEAD_R;
      html = (r.phase === 'body' ? `<b>⛄ 몸통 굴리는 중 ${cm}cm</b>` : `<b>⛄ 머리 굴리는 중 ${cm}cm</b>`)
        + `<div><small>${!snOk ? '눈 쌓인 빈 땅에서 굴려요' : !ok ? '걸으면 커져요' : far ? '몸통 가까이 가서 얹어요' : '걸으면 더 커져요'}</small></div>`
        + (snMsg && now < snMsgT ? `<div>${snMsg}</div>` : '')
        + `<button type="button" data-snow="place"${ok && !far ? '' : ' disabled'}>⛄ ${r.phase === 'body' ? '몸통 놓기' : '머리 얹기'}</button><button type="button" data-snow="stop">그만두기</button>`;
    } else if (snMsg && now < snMsgT) html = snMsg;
    else if (snOk) html = `<b>⛄ 눈사람 만들기</b><div><small>눈이 와요! 눈을 굴려 눈사람을 만들어 보세요</small></div><button type="button" data-snow="start">⛄ 굴리기 시작</button>`;
    if (html !== snSig) { snSig = html; showCard(snBox, html); }
    snBox.classList[html ? 'add' : 'remove']('on');
  }
  function checkSnow(x, z, now = Date.now()) {
    const st = G?.st; let rd = null; try { rd = trafficNow()?.riding || null; } catch {}
    const onFoot = !!st && (st.mode === 'walk' || st.mode === 'run') && !rd && toastLevel !== 'off';
    let wx = null; try { wx = G?.weather?.mode ?? null; } catch {}
    const c = onFoot ? core.cityAt(x, z) : null;
    snCity = c; snOk = !!c && wx === 'snow' && ctOk(x, z)(x, z);
    if (snPrev) { const dx = x - snPrev[0], dz = z - snPrev[1], d = Math.hypot(dx, dz); if (d > .3 && d < 15) snDir = [dx / d, dz / d]; }
    snPrev = [x, z];
    if (snow.melt(now)) save();
    if (snow.roll) {
      if (!onFoot || !c || c.id !== snow.roll.city) { snow.cancel(); snMsg = '<b>⛄ 눈덩이를 두고 왔어요</b>'; snMsgT = now + 3000; if (snRaf) { globalThis.cancelAnimationFrame?.(snRaf); snRaf = 0; } }
      else { snow.move(x, z, snOk); snLoop(); }
    }
    snDraw(now);
    snBoxDraw(now, x, z);
    return snOk;
  }
  function snowAct(act, now = Date.now()) {
    const p = G?.st?.pos; if (!p) return null;
    let ev = null;
    if (act === 'start') { if (!snOk || snow.roll) return null; ev = snow.start(snCity.id, p.x, p.z, now); snMsg = null; snLoop(); }
    else if (act === 'stop') { ev = snow.cancel(); snMsg = null; }
    else if (act === 'place') {
      const r = snow.roll; if (!r) return null;
      // 놓는 자리: 굴리던 공 자리(발 앞)
      const d = r.r + .6, x = p.x + snDir[0] * d, z = p.z + snDir[1] * d, yaw = Math.atan2(-snDir[0], -snDir[1]);
      ev = snow.place(r.phase === 'body' ? x : p.x, r.phase === 'body' ? z : p.z, yaw, now);
      if (ev?.type === 'done') {
        snMsg = `<b>⛄ 눈사람 완성! 키 ${ev.h}cm</b>` + (ev.rec ? ' <small>(이 도시 가장 큰 눈사람)</small>' : '') + `<div><small>${MELT_H}시간 뒤 녹아요</small></div>`; snMsgT = now + 5000;
        if (ev.first) { toast?.(`⛄ ${snCity?.name || CITY_NAME[ev.man.city] || ev.man.city} 첫 눈사람 완성: 키 ${ev.h}cm +${SNOW_XP} XP`); try { reward?.(SNOW_XP, 0); } catch {} }
        save();
      }
    }
    // 다 만들었거나 그만두면 굴리던 프레임도 멈춤
    if (!snow.roll && snRaf) { globalThis.cancelAnimationFrame?.(snRaf); snRaf = 0; }
    snDraw(now, true); snBoxDraw(now, p.x, p.z);
    return ev;
  }
  function snowCard() {
    const C = snow.saved.cities, K = Object.keys(C);
    return {
      got: K.length >= 6, title: `${K.length >= 6 ? '🏆' : '⛄'} 눈사람 (도시 ${K.length}곳)`,
      desc: (K.length ? K.map(k => `<span>${CITY_NAME[k] || k}</span> <small>${C[k].h}cm</small>`).join(SEP) + '<br>' : '')
        + `<small><span>지방 도시에 눈이 올 때 빈 땅에서 눈을 굴려 몸통과 머리를 쌓아요</span> <span>(${MELT_H}시간 뒤 녹아요)</span></small>`,
    };
  }
  // 밤바다 작은 불꽃 쇼(fire-core.js, 게임 속 행사): 밤 19~23시 KST 15분마다 90초, 지방 바닷가,호숫가,강변 정원 위(비,눈이면 쉼).
  // 2 km 안이면 불꽃이 보임(THREE.Points 1개, 그리기 1번, 쇼 중에만 프레임마다 시각으로 계산). 오른쪽 칸(아래에서 500 px: 소풍 보물찾기는 낮에만).
  // 600 m 안에서 시작 10초 안부터 끝까지 보면 자리마다 처음 +XP. 소리는 '도시 거리 소리'가 켜졌을 때만: 펑 소리가 거리/343 m/s 만큼 늦게(폴마다 0.8초 앞까지 예약)
  const fire = createFire(core.saved), fwSites = fireSites(CITY_DATA, toXZ), fwBox = D.createElement('div');
  fwBox.id = 'journey-fire';
  const fwcss = D.createElement('style');
  fwcss.textContent = '#journey-fire{position:fixed;right:16px;bottom:500px;z-index:39;max-width:min(250px,72vw);padding:8px 12px;border-radius:10px;background:rgba(16,16,40,.86);color:#fff;font-size:13px;line-height:1.5;opacity:0;transform:translateY(6px);transition:opacity .3s,transform .3s;pointer-events:none}#journey-fire.on{opacity:1;transform:none}';
  D.head?.appendChild?.(fwcss); D.body?.appendChild?.(fwBox);
  const FW_MAX = 600;
  let fwSig = '', fwMsg = null, fwMsgT = 0, fwMesh = null, fwRaf = 0, fwCur = null, fwAudio = null, fwBuf = [];
  const fwRafF = f => (globalThis.requestAnimationFrame ? globalThis.requestAnimationFrame(f) : setTimeout(() => f(Date.now()), 16));
  const fwKst = now => { const d = new Date(now + 9 * 36e5); return { h: d.getUTCHours(), m: d.getUTCMinutes(), s: d.getUTCSeconds() + d.getUTCMilliseconds() / 1000 }; };
  function fwDrop() {
    if (fwRaf && globalThis.cancelAnimationFrame) globalThis.cancelAnimationFrame(fwRaf); fwRaf = 0;
    if (!fwMesh) return;
    G?.scene?.remove?.(fwMesh); fwMesh.geometry?.dispose?.(); fwMesh.material?.dispose?.(); fwMesh = null;
  }
  function fwDraw(now = Date.now()) {
    const T = G?.THREE, c = fwCur; if (!T || !G?.scene || !c) return;
    if (!fwMesh) {
      // 불티 크기는 화면 3 px 고정(거리에 따라 줄면 1.5 km 밖에선 1 px 아래로 사라짐)
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(FW_MAX * 3), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(FW_MAX * 3), 3));
      fwMesh = new T.Points(g, new T.PointsMaterial({ size: 3, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
      fwMesh.name = 'journey-fire'; fwMesh.frustumCulled = false; G.scene.add(fwMesh);
    }
    const t = (now - c.t0) / 1000, n = fwPointsAt(c.show, t, fwBuf, FW_MAX), P = fwMesh.geometry.attributes.position.array, C = fwMesh.geometry.attributes.color.array, gy = c.gy;
    for (let i = 0; i < n; i++) {
      const [x, y, z, col, a] = fwBuf[i];
      P[i * 3] = c.site.x + x; P[i * 3 + 1] = gy + y; P[i * 3 + 2] = c.site.z + z;
      C[i * 3] = ((col >> 16) & 255) / 255 * a; C[i * 3 + 1] = ((col >> 8) & 255) / 255 * a; C[i * 3 + 2] = (col & 255) / 255 * a;
    }
    fwMesh.geometry.setDrawRange(0, n); fwMesh.geometry.attributes.position.needsUpdate = true; fwMesh.geometry.attributes.color.needsUpdate = true;
  }
  function fwLoop() {
    if (fwRaf) return;
    const loop = () => { fwRaf = 0; if (!fwCur) return; const now = Date.now(); if ((now - fwCur.t0) / 1000 > FW_SHOW_S + 3) return; fwDraw(now); fwRaf = fwRafF(loop); };
    fwRaf = fwRafF(loop);
  }
  // 펑 소리: 소리 켬일 때만. 잡음 한 번 만들어 두고 불꽃마다 거리만큼 늦게
  const fwSndOn = () => { try { return !!JSON.parse(globalThis.localStorage?.getItem('seoulworld.ui.v1') || 'null')?.snd; } catch { return false; } };
  function fwSound(now, d) {
    const c = fwCur;
    if (!c || !fwSndOn() || D?.hidden) return 0;
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    let ctx = null; try { ctx = globalThis.__koopAC ||= AC ? new AC() : null; } catch {} if (!ctx) return 0;
    if (ctx.state === 'suspended') { try { ctx.resume?.()?.catch?.(() => {}); } catch {} }
    if (!fwAudio || fwAudio.ctx !== ctx) {
      const len = Math.floor((ctx.sampleRate || 44100) * .9), buf = ctx.createBuffer(1, len, ctx.sampleRate || 44100), ch = buf.getChannelData(0);
      let lp = 0; for (let i = 0; i < len; i++) { lp += ((Math.random() * 2 - 1) - lp) * .08; ch[i] = lp * 4 * Math.exp(-i / len * 6); }
      fwAudio = { ctx, buf };
    }
    const t = (now - c.t0) / 1000, delay = d / FW_SOUND_V, vol = .5 * Math.max(0, 1 - d / FW_SEE_R) ** 2;
    let n = 0;
    c.show.forEach((b, i) => {
      const hear = b.t + delay - t; if (c.heard.has(i) || hear < 0 || hear > .8) return;
      c.heard.add(i);
      if (globalThis.__koopSfx?.cue?.('firework', Math.min(1, 1.6 * vol * (.7 + (b.n - 50) / 130)), undefined, undefined, { own: true, delay: hear })) { n++; return; } // 녹음(public/sfx), 없으면 아래 합성
      const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = fwAudio.buf; g.gain.value = vol * (.7 + (b.n - 50) / 130);
      src.connect(g); g.connect(ctx.destination); src.start(ctx.currentTime + hear); src.onended = () => { try { src.disconnect(); g.disconnect(); } catch {} };
      n++;
    });
    return n;
  }
  function fwBoxDraw(now, near, d) {
    let html = '';
    const k = fwKst(now), c = fwCur, w = fire.watch;
    if (c) {
      const t = Math.min(FW_SHOW_S, Math.floor((now - c.t0) / 1000));
      html = `<b>🎆 밤바다 작은 불꽃 쇼</b><div><small>${t}/${FW_SHOW_S}초</small></div>`
        + `<div><small>${d > FW_WATCH_R ? `가까이(${FW_WATCH_R} m 안) 가서 끝까지 보면 도장` : w?.lost ? '너무 멀어졌어요' : w ? '끝까지 보는 중' : '다음 쇼는 처음부터 보세요'}</small></div>`;
    } else if (fwMsg && now < fwMsgT) html = fwMsg;
    else if (near) {
      const s = fwNextIn(k.h, k.m, k.s);
      if (s != null && s <= 300) html = `<b>🎆 밤바다 작은 불꽃 쇼</b><div><small>${Math.floor(s / 60)}분 ${Math.floor(s % 60)}초 뒤 시작</small></div>`;
    }
    if (html !== fwSig) { fwSig = html; showCard(fwBox, html); }
    fwBox.classList[html ? 'add' : 'remove']('on');
  }
  function checkFire(x, z, now = Date.now()) {
    const st = G?.st; let rd = null; try { rd = trafficNow()?.riding || null; } catch {}
    const onFoot = !!st && (st.mode === 'walk' || st.mode === 'run') && !rd && toastLevel !== 'off';
    let wx = null; try { wx = G?.weather?.mode ?? null; } catch {}
    const k = fwKst(now), sh = wx === 'rain' || wx === 'snow' ? null : fwShowAt(k.h, k.m, k.s), day = kstDay(now).key;
    let best = null; for (const t of fwSites) { const d = Math.hypot(t.x - x, t.z - z); if (d < FW_SEE_R && (!best || d < best.d)) best = { site: t, d }; }
    const key = sh && best ? `${best.site.name}|${day}|${sh.slot}` : null;
    if (key !== fwCur?.key) {
      fwDrop(); fwCur = null;
      if (key) fwCur = { key, site: best.site, show: fwShowFor(best.site.name, day, sh.slot), t0: now - sh.t * 1000, gy: G?.heightAt?.(best.site.x, best.site.z) ?? 0, heard: new Set() };
    }
    if (fwCur) { fwDraw(now); fwLoop(); }
    const ev = fire.step(fwCur && onFoot ? { site: fwCur.site, key: fwCur.key, t: sh.t, d: best.d, now } : { now });
    if (ev?.type === 'seen') {
      fwMsg = '<b>🎆 불꽃 쇼를 끝까지 봤어요</b>'; fwMsgT = now + 4000;
      if (ev.first) { toast?.(`🎆 ${ev.w.site} 작은 불꽃 쇼 끝까지 봤어요 (불꽃 쇼 ${ev.n}곳) +${FIRE_XP} XP`); try { reward?.(FIRE_XP, 0); } catch {} }
      save();
    }
    fwSound(now, best?.d ?? FW_SEE_R);
    fwBoxDraw(now, !!best && onFoot && !(wx === 'rain' || wx === 'snow'), best?.d ?? Infinity);
    return ev;
  }
  function fireCard() {
    const S = fire.saved.sites, K = Object.keys(S);
    return {
      got: K.length >= fwSites.length, title: `${K.length >= fwSites.length ? '🏆' : '🎆'} 밤바다 작은 불꽃 쇼 (${K.length}/${fwSites.length}곳)`,
      desc: (K.length ? K.map(k => `<span>${k}</span>`).join(SEP) + '<br>' : '')
        + `<small><span>밤 7시부터 11시까지 15분마다 지방 바닷가나 호숫가에서 90초 동안</span> <span>(게임 속 행사)</span></small>`,
    };
  }
  // 돌탑 쌓기(stone-core.js): 지방 도시 숲,공원,바위 땅(coverAt 1,2,6, 차도,물,지붕 밑 아님)을 걸으면 왼쪽 칸(아래에서 580 px: 다른 칸과 안 겹침).
  // 단추로 시작하면 발 앞에 바닥 돌, 다음 돌은 탑 위에서 흔들리고 '올리기'를 누른 순간 가운데 가까우면 얹힘(키 없음). 빗나가면 그 돌만 굴러떨어지고 끝.
  // 돌 3개 넘는 탑은 세상에 남음. 300 m 안 탑 6개까지 + 쌓는 탑 + 흔들리는 돌 + 떨어지는 돌을 InstancedMesh 1개(그리기 1번)로. 쌓는 동안,떨어지는 동안만 프레임
  const stones = createStones(core.saved), stBox = D.createElement('div');
  stBox.id = 'journey-stone';
  const stcss = D.createElement('style');
  stcss.textContent = '#journey-stone{position:fixed;left:16px;bottom:580px;z-index:39;max-width:min(250px,72vw);padding:8px 12px;border-radius:10px;background:rgba(40,36,30,.86);color:#fff;font-size:13px;line-height:1.5;opacity:0;transform:translateY(6px);transition:opacity .3s,transform .3s;pointer-events:none}#journey-stone.on{opacity:1;transform:none;pointer-events:auto}#journey-stone button{margin:4px 4px 0 0;padding:3px 10px;border:0;border-radius:8px;background:#7a6a55;color:#fff;font:inherit;cursor:pointer}#journey-stone button[disabled]{opacity:.5;cursor:default}';
  D.head?.appendChild?.(stcss); D.body?.appendChild?.(stBox);
  const ST_CAP = 7 * ST_MAX + 2;
  let stOk = false, stCity = null, stSig = '', stMsg = null, stMsgT = 0, stMesh = null, stRaf = 0, stDir = [0, 1], stPrev = null, stDrawSig = '', stFall = null;
  const stRafF = f => (globalThis.requestAnimationFrame ? globalThis.requestAnimationFrame(f) : setTimeout(() => f(Date.now()), 16));
  stBox.addEventListener?.('click', e => { const b = e?.target?.closest?.('[data-stone]') || (e?.target?.dataset?.stone ? e.target : null); if (b) stoneAct(b.dataset?.stone); });
  function stStop() { if (stRaf) globalThis.cancelAnimationFrame?.(stRaf); stRaf = 0; }
  function stDrop() {
    stStop();
    if (!stMesh) return;
    G?.scene?.remove?.(stMesh); stMesh.geometry?.dispose?.(); stMesh.material?.dispose?.(); stMesh.dispose?.(); stMesh = null; stDrawSig = '';
  }
  // 그릴 것: 가까운 탑 + 쌓는 탑 + 흔들리는 돌 + 떨어지는 돌(FALL_S 초)
  function stDraw(now = Date.now(), force = false) {
    const T = G?.THREE, p = G?.st?.pos; if (!T || !G?.scene || !p) return;
    const towers = stones.near(p.x, p.z, 300).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)).slice(0, 6), b = stones.build;
    if (stFall && (now - stFall.t) / 1000 > ST_FALL_S) stFall = null;
    const moving = !!b || !!stFall, sig = towers.map(t => t.t).join(',') + '|' + (moving ? 1 : 0);
    if (!towers.length && !moving) { stDrop(); return; }
    if (!force && sig === stDrawSig && !moving) return;
    stDrawSig = sig;
    if (!stMesh) {
      stMesh = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial({ color: 0xffffff, roughness: .9, flatShading: true }), ST_CAP);
      stMesh.name = 'journey-stone'; stMesh.frustumCulled = false; G.scene.add(stMesh);
    }
    const o = stDraw.o || (stDraw.o = { o: new T.Object3D(), c: new T.Color() });
    let i = 0;
    const put = (x, y, z, r, yaw, k) => {
      o.o.position.set(x, y, z); o.o.rotation.set(0, yaw, 0); o.o.scale.set(r * 1.1, r * ST_FLAT, r); o.o.updateMatrix(); stMesh.setMatrixAt(i, o.o.matrix); stMesh.setColorAt(i, o.c.setHex(STONE_COL[k % STONE_COL.length])); i++;
    };
    // 탑 하나: 돌마다 아래 돌 높이를 쌓아 올림. 돌려줌 맨 위 돌 윗면 높이
    const tower = (t, s) => {
      const gy = G.heightAt?.(t.x, t.z) ?? 0; let y = gy;
      s.forEach(([dx, dz, r, yaw], k) => { put(t.x + dx, y + r * ST_FLAT, t.z + dz, r, yaw, k); y += r * 2 * ST_FLAT; });
      return y;
    };
    for (const t of towers) tower(t, t.s);
    if (b) {
      const top = tower(b, b.s), k = b.s.length, [dx, dz] = stSwayAt(b, now), below = b.s[k - 1], r = stRadiusOf(k);
      put(b.x + below[0] + dx, top + r * ST_FLAT, b.z + below[1] + dz, r, now / 4000, k);
    }
    if (stFall) {
      // 탑 위에서 흔들리던 쪽으로 미끄러져 땅으로 떨어짐
      const f = stFall, u = (now - f.t) / 1000, len = Math.hypot(f.ax, f.az) || 1, out = f.dir * (.6 + 1.5 * u), gy = G.heightAt?.(f.x, f.z) ?? 0;
      const y = Math.max(gy + f.r * ST_FLAT, f.y - 4.9 * u * u);
      put(f.x + f.dx + f.ax / len * out, y, f.z + f.dz + f.az / len * out, f.r, u * 6, f.k);
    }
    stMesh.count = i; stMesh.instanceMatrix.needsUpdate = true; if (stMesh.instanceColor) stMesh.instanceColor.needsUpdate = true;
  }
  function stLoop() {
    if (stRaf) return;
    const loop = () => { stRaf = 0; if (!stones.build && !stFall) return; stDraw(Date.now(), true); if (stones.build || stFall) stRaf = stRafF(loop); };
    stRaf = stRafF(loop);
  }
  // 탑이 끝났을 때(다 쌓음,떨어짐,두고 옴): 메시지, 처음이면 +XP
  function stEnded(ev, now, head) {
    if (ev?.kept) {
      stMsg = `<b>${head}</b><div><small>돌탑 키 ${ev.h}cm, 돌 ${ev.n}개</small></div>` + (ev.rec ? '<div><small>이 도시 가장 높은 돌탑</small></div>' : '');
      if (ev.first) { toast?.(`🪨 ${stCity?.name || CITY_NAME[ev.tower.city] || ev.tower.city} 첫 돌탑: 돌 ${ev.n}개 +${STONE_XP} XP`); try { reward?.(STONE_XP, 0); } catch {} }
      save();
    } else stMsg = `<b>${head}</b><div><small>돌 ${ST_MIN}개는 쌓아야 탑이 남아요</small></div>`;
    stMsgT = now + 5000;
  }
  function stBoxDraw(now) {
    const b = stones.build;
    let html = '';
    if (b) {
      const n = b.s.length;
      html = `<b>🪨 돌탑 쌓는 중: 돌 ${n}개</b><div><small>흔들리는 돌이 가운데 올 때 올리세요</small></div>`
        + (stMsg && now < stMsgT ? `<div>${stMsg}</div>` : '')
        + `<button type="button" data-stone="drop">🪨 올리기</button><button type="button" data-stone="finish"${n >= ST_MIN ? '' : ' disabled'}>다 쌓았어요</button><button type="button" data-stone="stop">그만두기</button>`;
    } else if (stMsg && now < stMsgT) html = stMsg;
    else if (stOk) html = `<b>🪨 돌탑 쌓기</b><div><small>납작한 돌을 하나씩 올려 탑을 쌓아 보세요</small></div><button type="button" data-stone="start">🪨 쌓기 시작</button>`;
    if (html !== stSig) { stSig = html; showCard(stBox, html); }
    stBox.classList[html ? 'add' : 'remove']('on');
  }
  function checkStone(x, z, now = Date.now()) {
    const st = G?.st; let rd = null; try { rd = trafficNow()?.riding || null; } catch {}
    const onFoot = !!st && (st.mode === 'walk' || st.mode === 'run') && !rd && toastLevel !== 'off';
    const c = onFoot ? core.cityAt(x, z) : null;
    let cv = 0; try { cv = G?.coverAt?.(x, z) ?? 0; } catch {}
    stCity = c; stOk = !!c && STONE_COVER.has(cv) && ctOk(x, z)(x, z);
    if (stPrev) { const dx = x - stPrev[0], dz = z - stPrev[1], d = Math.hypot(dx, dz); if (d > .3 && d < 15) stDir = [dx / d, dz / d]; }
    stPrev = [x, z];
    const b = stones.build;
    if (b && (!onFoot || !c || c.id !== b.city || Math.hypot(x - b.x, z - b.z) > ST_NEAR * 2)) {
      const ev = stones.finish(now); stStop();
      stEnded(ev, now, ev?.kept ? '🪨 쌓던 돌탑을 두고 왔어요' : '🪨 쌓던 돌을 두고 왔어요');
    }
    stDraw(now);
    stBoxDraw(now);
    return stOk;
  }
  function stoneAct(act, now = Date.now()) {
    const p = G?.st?.pos; if (!p) return null;
    let ev = null;
    if (act === 'start') {
      if (!stOk || stones.build) return null;
      // 바닥 돌 자리: 발 앞 1.2 m
      ev = stones.start(stCity.id, p.x + stDir[0] * 1.2, p.z + stDir[1] * 1.2, now); stMsg = null; stFall = null; stLoop();
    } else if (act === 'stop') { ev = stones.cancel(); stMsg = null; stStop(); }
    else if (act === 'finish') {
      const b = stones.build; if (!b || b.s.length < ST_MIN) return null;
      ev = stones.finish(now); stStop(); stEnded(ev, now, '🪨 돌탑 완성!');
    } else if (act === 'drop') {
      const b = stones.build; if (!b) return null;
      const k = b.s.length, top = (G.heightAt?.(b.x, b.z) ?? 0) + b.s.reduce((a, s) => a + s[2] * 2 * ST_FLAT, 0), [ax, az] = stSwayAt(b, now);
      ev = stones.drop(now);
      if (ev?.type === 'on') { stMsg = null; stLoop(); }
      else if (ev?.type === 'fell') {
        stFall = { x: b.x, z: b.z, dx: b.s[k - 1][0] + ax, dz: b.s[k - 1][1] + az, ax, az, dir: 1, r: ev.fell.r, y: top + ev.fell.r * ST_FLAT, t: now, k };
        stEnded(ev, now, '🪨 돌이 굴러떨어졌어요'); stLoop();
      } else if (ev?.type === 'done') { stStop(); stEnded(ev, now, '🪨 돌탑 완성!'); }
    }
    stDraw(now, true); stBoxDraw(now);
    return ev;
  }
  function stoneCard() {
    const C = stones.saved.cities, K = Object.keys(C);
    return {
      got: K.length >= 6, title: `${K.length >= 6 ? '🏆' : '🪨'} 돌탑 (도시 ${K.length}곳)`,
      desc: (K.length ? K.map(k => `<span>${CITY_NAME[k] || k}</span> <small>돌 ${C[k].n}개</small>`).join(SEP) + '<br>' : '')
        + `<small><span>지방 도시 숲이나 공원, 바위 땅에서 흔들리는 돌을 하나씩 올려요</span> <span>(돌 ${ST_MIN}개부터 탑이 남아요)</span></small>`,
    };
  }
  // 물웅덩이 첨벙(puddle-core.js): 지방 도시에 비가 오면 빈 땅(차도,물,지붕 밑 아님)에 그날 정해진 물웅덩이, 비 그치면 15분 동안 줄어들다 마름.
  // 걸어서 밟으면 첨벙(폴 사이 지나간 선분으로 판정, 물결은 밟은 순간부터). 왼쪽 칸(아래에서 300 px: 연날리기,버스킹은 비 오면 안 뜨고 눈사람은 눈 올 때만).
  // 40 m 안 웅덩이 60개까지 + 물결 6개를 원판 InstancedMesh 1개(그리기 1번)로. 물결이 있을 때만 프레임. 소리는 '도시 거리 소리' 켬일 때만
  const puddles = createPuddles(core.saved), pdBox = D.createElement('div');
  pdBox.id = 'journey-puddle';
  const pdcss = D.createElement('style');
  pdcss.textContent = '#journey-puddle{position:fixed;left:16px;bottom:300px;z-index:39;max-width:min(250px,72vw);padding:8px 12px;border-radius:10px;background:rgba(28,44,60,.86);color:#fff;font-size:13px;line-height:1.5;opacity:0;transform:translateY(6px);transition:opacity .3s,transform .3s;pointer-events:none}#journey-puddle.on{opacity:1;transform:none}';
  D.head?.appendChild?.(pdcss); D.body?.appendChild?.(pdBox);
  const PD_R = 40, PD_MAX = 60, PD_RIP = 6, PD_COL = 0x26313c, PD_RCOL = 0xd2dde8;
  let pdLastRain = null, pdPrev = null, pdSet = null, pdSetKey = '', pdMesh = null, pdRaf = 0, pdRips = [], pdSig = '', pdDrawSig = '', pdCity = null, pdAudio = null, pdHad = false;
  const pdRafF = f => (globalThis.requestAnimationFrame ? globalThis.requestAnimationFrame(f) : setTimeout(() => f(Date.now()), 16));
  function pdDrop() {
    if (pdRaf) globalThis.cancelAnimationFrame?.(pdRaf); pdRaf = 0;
    if (!pdMesh) return;
    G?.scene?.remove?.(pdMesh); pdMesh.geometry?.dispose?.(); pdMesh.material?.dispose?.(); pdMesh.dispose?.(); pdMesh = null; pdDrawSig = '';
  }
  function pdDraw(now, k, force = false) {
    const T = G?.THREE, p = G?.st?.pos; if (!T || !G?.scene || !p) return;
    pdRips = pdRips.filter(r => (now - r.t) / 1000 < PD_RIPPLE_S);
    const list = (pdSet || []).map(q => [q, Math.hypot(q.x - p.x, q.z - p.z)]).filter(a => a[1] <= PD_R).sort((a, b) => a[1] - b[1]).slice(0, PD_MAX).map(a => a[0]);
    if ((!list.length || k <= 0) && !pdRips.length) { pdDrop(); return; }
    // 물결 수도 넣어야 물결이 끝났을 때(프레임이 멈춰도) 다시 그림
    const sig = list.map(q => q.id).join(',') + '|' + Math.round(k * 20) + '|' + pdRips.length;
    if (!force && !pdRips.length && sig === pdDrawSig) return;
    pdDrawSig = sig;
    if (!pdMesh) {
      // 원판(눕힌 원): 매끈하고 어두운 물(환경광 반사), 바닥 위로 살짝 + 깊이 쓰지 않음
      const g = new T.CircleGeometry(1, 20); g.rotateX(-Math.PI / 2);
      pdMesh = new T.InstancedMesh(g, new T.MeshStandardMaterial({ color: 0xffffff, roughness: .08, metalness: .45, transparent: true, opacity: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), PD_MAX + PD_RIP);
      pdMesh.name = 'journey-puddle'; pdMesh.frustumCulled = false; pdMesh.renderOrder = 1; G.scene.add(pdMesh);
    }
    const o = pdDraw.o || (pdDraw.o = { o: new T.Object3D(), c: new T.Color(), a: new T.Color(PD_COL), b: new T.Color(PD_RCOL) });
    let i = 0;
    const put = (x, z, sx, sz, yaw, dy, col) => {
      o.o.position.set(x, (G.heightAt?.(x, z) ?? 0) + .03 + dy, z); o.o.rotation.set(0, yaw, 0); o.o.scale.set(sx, 1, sz); o.o.updateMatrix();
      pdMesh.setMatrixAt(i, o.o.matrix); pdMesh.setColorAt(i, col); i++;
    };
    if (k > 0) for (const q of list) put(q.x, q.z, q.r * k, q.r * k * q.sq, q.yaw, 0, o.a);
    // 물결: 밟은 웅덩이에서 퍼지며 밝은 빛이 웅덩이 색으로 바램
    for (const r of pdRips.slice(-PD_RIP)) {
      const u = Math.max(0, (now - r.t) / 1000) / PD_RIPPLE_S, s = r.r * (1 + (r.big ? 1.6 : 1) * u);
      put(r.x, r.z, s, s, 0, .005, o.c.copy(o.b).lerp(o.a, u));
    }
    pdMesh.count = i; pdMesh.instanceMatrix.needsUpdate = true; if (pdMesh.instanceColor) pdMesh.instanceColor.needsUpdate = true;
  }
  function pdLoop() {
    if (pdRaf) return;
    const loop = () => { pdRaf = 0; const now = Date.now(); pdDraw(now, pdWetK(pdRain(), pdLastRain, now), true); if (pdRips.length) pdRaf = pdRafF(loop); };
    pdRaf = pdRafF(loop);
  }
  const pdRain = () => { try { return G?.weather?.mode === 'rain'; } catch { return false; } };
  // 첨벙 소리: 소리 켬일 때만(버스킹,불꽃과 같은 확인). 짧은 잡음 하나를 만들어 두고 크기만 바꿈
  const pdSndOn = () => { try { return !!JSON.parse(globalThis.localStorage?.getItem('seoulworld.ui.v1') || 'null')?.snd; } catch { return false; } };
  function pdSound(big) {
    if (!pdSndOn() || D?.hidden) return;
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    let ctx = null; try { ctx = globalThis.__koopAC ||= AC ? new AC() : null; } catch {} if (!ctx) return;
    if (ctx.state === 'suspended') { try { ctx.resume?.()?.catch?.(() => {}); } catch {} }
    if (!pdAudio || pdAudio.ctx !== ctx) {
      const len = Math.floor((ctx.sampleRate || 44100) * .35), buf = ctx.createBuffer(1, len, ctx.sampleRate || 44100), ch = buf.getChannelData(0);
      let hp = 0, prev = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; hp = .7 * (hp + w - prev); prev = w; ch[i] = hp * Math.exp(-i / len * 7) * (1 + .6 * Math.sin(i / 9)); }
      pdAudio = { ctx, buf };
    }
    if (globalThis.__koopSfx?.cue?.('puddle', big ? .7 : .45, undefined, undefined, { own: true, rate: big ? .88 : 1.08 })) return; // 녹음(public/sfx), 없으면 아래 합성
    const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = pdAudio.buf; g.gain.value = big ? .32 : .18; src.playbackRate.value = big ? .85 : 1.1;
    src.connect(g); g.connect(ctx.destination); src.start(); src.onended = () => { try { src.disconnect(); g.disconnect(); } catch {} };
  }
  function pdBoxDraw(now, k, raining) {
    let html = '';
    if (pdCity && k > 0) {
      const c = puddles.saved.cities[pdCity.id], run = puddles.run, cb = puddles.comboLive(now);
      html = `<b>☔ 물웅덩이 첨벙</b>`
        + `<div><small>${!raining ? '비가 그쳤어요: 웅덩이가 마르는 중' : run ? (cb >= 2 ? `첨벙 ${run}번, 연속 ${cb}번` : `첨벙 ${run}번`) : '웅덩이를 밟아 보세요'}</small></div>`
        + (c && !c.t ? `<div><small>이 도시 첨벙 ${c.n}/${PD_GOAL}</small></div>` : '');
    }
    if (html !== pdSig) { pdSig = html; showCard(pdBox, html); }
    pdBox.classList[html ? 'add' : 'remove']('on');
  }
  function checkPuddle(x, z, now = Date.now()) {
    const st = G?.st; let rd = null; try { rd = trafficNow()?.riding || null; } catch {}
    const onFoot = !!st && (st.mode === 'walk' || st.mode === 'run') && !rd && toastLevel !== 'off';
    const raining = pdRain(); if (raining) pdLastRain = now;
    const c = core.cityAt(x, z), k = c ? pdWetK(raining, pdLastRain, now) : 0;
    if (!c || k <= 0 || c.id !== pdCity?.id) { if (pdHad) puddles.reset(); pdHad = false; }
    pdCity = c && k > 0 ? c : null;
    if (!pdCity) { pdSet = null; pdSetKey = ''; pdPrev = null; pdDraw(now, 0); pdBoxDraw(now, 0, raining); return null; }
    // 웅덩이 목록: 10 m 칸을 옮길 때만 다시(빈 땅 확인이 비쌈)
    const day = kstDay(now).key, key = `${c.id}|${day}|${Math.floor(x / 10)}|${Math.floor(z / 10)}`;
    if (key !== pdSetKey) { pdSetKey = key; const ok = ctOk(x, z); pdSet = puddlesNear(x, z, PD_R + 12, day, ok); }
    let evs = [];
    if (pdPrev && onFoot) {
      const [ax, az, at] = pdPrev, d = Math.hypot(x - ax, z - az), dt = Math.max(1, now - at);
      if (d > .2 && d < 15) {
        const hits = [];
        for (const q of pdSet) { const f = pdSegHit(ax, az, x, z, q, k); if (f >= 0) hits.push({ p: q, t: at + f * dt }); }
        hits.sort((a, b) => a.t - b.t);
        const big = d / (dt / 1000) > 3;
        evs = puddles.step(c.id, hits, now);
        for (const e of evs) {
          pdHad = true; pdRips.push({ x: e.p.x, z: e.p.z, r: e.p.r * k, t: e.t, big }); pdSound(big);
          if (e.goal) { toast?.(`☔ ${c.name || CITY_NAME[c.id] || c.id} 물웅덩이 첨벙 ${PD_GOAL}번 +${PUDDLE_XP} XP`); try { reward?.(PUDDLE_XP, 0); } catch {} }
        }
        if (evs.length) save();
      }
    }
    pdPrev = onFoot ? [x, z, now] : null;
    pdDraw(now, k, evs.length > 0);
    if (pdRips.length) pdLoop();
    pdBoxDraw(now, k, raining);
    return evs;
  }
  function puddleCard() {
    const C = puddles.saved.cities, K = Object.keys(C).filter(k => C[k].t);
    return {
      got: K.length >= 6, title: `${K.length >= 6 ? '🏆' : '☔'} 물웅덩이 첨벙 (도시 ${K.length}곳)`,
      desc: (K.length ? K.map(k => `<span>${CITY_NAME[k] || k}</span> <small>연속 ${C[k].best}번</small>`).join(SEP) + '<br>' : '')
        + `<small><span>지방 도시에 비가 오면 빈 땅의 물웅덩이를 밟아요</span> <span>(도시마다 첨벙 ${PD_GOAL}번, 그친 뒤 ${PD_DRY_MIN}분이면 말라요)</span></small>`,
    };
  }
  // 비눗방울(bubble-core.js): 지방 도시 공원 잔디,학교 운동장(coverAt 2,4, 차도,물,지붕 밑 아님)을 걸을 때 비,눈이 안 오고 바람이 TOO_WINDY m/s 아래면
  // 오른쪽 칸(아래에서 620 px: 같은 쪽 소풍,불꽃 칸 500 px 위라 안 겹침). '불기'로 방울 PUFF 개가 보는 쪽으로 나가 날씨 바람을 따라 날아가고, 땅,건물,수명,비에 터짐.
  // 방울과 터지는 순간을 InstancedMesh 1개(그리기 1번)로, 방울이 있는 동안만 메시와 프레임. 날씨 모듈을 아직 안 불렀으면 그 기본 바람(285도 3.6 m/s)
  const bubbles = createBubbles(core.saved), bbBox = D.createElement('div');
  bbBox.id = 'journey-bubble';
  const bbcss = D.createElement('style');
  bbcss.textContent = '#journey-bubble{position:fixed;right:16px;bottom:620px;z-index:39;max-width:min(250px,72vw);padding:8px 12px;border-radius:10px;background:rgba(30,52,72,.86);color:#fff;font-size:13px;line-height:1.5;opacity:0;transform:translateY(6px);transition:opacity .3s,transform .3s;pointer-events:none}#journey-bubble.on{opacity:1;transform:none;pointer-events:auto}#journey-bubble button{margin:4px 4px 0 0;padding:3px 10px;border:0;border-radius:8px;background:#4f86a8;color:#fff;font:inherit;cursor:pointer}#journey-bubble button[disabled]{opacity:.5;cursor:default}';
  D.head?.appendChild?.(bbcss); D.body?.appendChild?.(bbBox);
  let bbOk = false, bbCity = null, bbSig = '', bbMsg = null, bbMsgT = 0, bbMesh = null, bbRaf = 0, bbDir = [0, 1], bbPrev = null, bbLast = 0, bbFrom = null, bbPops = [];
  const bbRafF = f => (globalThis.requestAnimationFrame ? globalThis.requestAnimationFrame(f) : setTimeout(() => f(Date.now()), 16));
  bbBox.addEventListener?.('click', e => { const b = e?.target?.closest?.('[data-bubble]') || (e?.target?.dataset?.bubble ? e.target : null); if (b) bubbleAct(b.dataset?.bubble); });
  const bbWx = () => { let m = null; try { m = G?.weather?.mode ?? null; } catch {} return m; };
  const bbWindMs = () => { let v = null; try { v = G?.weather?.liveData?.windSpeedMs; } catch {} return Number.isFinite(v) ? v : 3.6; };
  const bbWo = { x: 0, y: 0, z: 0 };
  function bbWind(x, y, z) {
    try { const w = G?.weather?.getWindVector?.(x, y, z, bbWo); if (w) return [w.x, w.y, w.z]; } catch {}
    const a = 285 * Math.PI / 180; return [-Math.sin(a) * 3.6, 0, Math.cos(a) * 3.6];
  }
  function bbStop() { if (bbRaf) globalThis.cancelAnimationFrame?.(bbRaf); bbRaf = 0; }
  function bbDrop() {
    bbStop();
    if (!bbMesh) return;
    G?.scene?.remove?.(bbMesh); bbMesh.geometry?.dispose?.(); bbMesh.material?.dispose?.(); bbMesh.dispose?.(); bbMesh = null;
  }
  // 그릴 것: 날아가는 방울 + 터지는 순간(POP_S 초 동안 커지며 사라짐)
  function bbDraw(now = Date.now()) {
    const T = G?.THREE; if (!T || !G?.scene) return;
    bbPops = bbPops.filter(p => (now - p.t) / 1000 < BB_POP_S);
    const L = bubbles.live;
    if (!L.length && !bbPops.length) { bbDrop(); return; }
    if (!bbMesh) {
      bbMesh = new T.InstancedMesh(new T.SphereGeometry(1, 14, 10), new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .34, roughness: .05, metalness: .35, depthWrite: false }), BB_MAX + BB_PUFF);
      bbMesh.name = 'journey-bubble'; bbMesh.frustumCulled = false; bbMesh.renderOrder = 2; G.scene.add(bbMesh);
    }
    const o = bbDraw.o || (bbDraw.o = { o: new T.Object3D(), c: new T.Color() });
    let i = 0;
    const put = (x, y, z, sx, sy, col) => { o.o.position.set(x, y, z); o.o.scale.set(sx, sy, sx); o.o.updateMatrix(); bbMesh.setMatrixAt(i, o.o.matrix); bbMesh.setColorAt(i, o.c.setHex(BUBBLE_COL[col])); i++; };
    // 방울은 날며 살짝 출렁임(위아래로 눌렸다 늘어남)
    for (const b of L) { const q = Math.sin(b.age * 7 + b.ph) * .06; put(b.x, b.y, b.z, b.r * (1 + q), b.r * (1 - q), b.col); }
    for (const p of bbPops) { if (i >= BB_MAX + BB_PUFF) break; const u = (now - p.t) / 1000 / BB_POP_S; put(p.x, p.y, p.z, p.r * (1 + u * .8), p.r * (1 + u * .8) * (1 - u * .5), p.col); }
    bbMesh.count = i; bbMesh.instanceMatrix.needsUpdate = true; if (bbMesh.instanceColor) bbMesh.instanceColor.needsUpdate = true;
  }
  // 한 프레임: 진행, 터짐 처리
  function bbTick(now = Date.now()) {
    const dt = Math.min(.25, Math.max(0, (now - bbLast) / 1000)); bbLast = now;
    const C = G?.streamer?.collider, wx = bbWx();
    const evs = bubbles.step(dt, {
      wind: bbWind, wet: wx === 'rain' || wx === 'snow',
      ground: (x, z) => G.heightAt?.(x, z) ?? 0,
      blocked: (x, y, z) => { try { return !!C?.roofAt && C.roofAt(x, z, Infinity) > y; } catch { return false; } },
    });
    for (const e of evs) {
      if (e.type === 'pop') {
        bbPops.push({ x: e.b.x, y: e.b.y, z: e.b.z, r: e.b.r, col: e.b.col, t: now });
        if (e.goal) { toast?.(`🫧 ${CITY_NAME[e.goal.city] || e.goal.city} 비눗방울 ${e.goal.d} m 날리기 +${BUBBLE_XP} XP`); try { reward?.(BUBBLE_XP, 0); } catch {} save(); }
      } else if (e.type === 'done') {
        bbMsg = `<b>🫧 방울이 다 터졌어요</b><div><small>가장 멀리 간 방울 ${e.best} m</small></div>` + (e.rec ? '<div><small>이 도시 가장 먼 비눗방울</small></div>' : '');
        bbMsgT = now + 5000; save(); bbBoxDraw(now);
      }
    }
    bbDraw(now);
  }
  function bbLoop() {
    if (bbRaf) return;
    const loop = () => { bbRaf = 0; bbTick(Date.now()); if (bubbles.live.length || bbPops.length) bbRaf = bbRafF(loop); };
    bbRaf = bbRafF(loop);
  }
  function bbBoxDraw(now) {
    const L = bubbles.live, r = bubbles.run;
    let html = '';
    if (L.length) {
      html = `<b>🫧 비눗방울 ${L.length}개 날아가는 중</b><div><small>지금 가장 멀리 ${r?.best || 0} m</small></div>`
        + (bbOk ? '<button type="button" data-bubble="blow">🫧 더 불기</button>' : '');
    } else if (bbMsg && now < bbMsgT) html = bbMsg + (bbOk ? '<button type="button" data-bubble="blow">🫧 다시 불기</button>' : '');
    else if (bbOk) html = `<b>🫧 비눗방울</b><div><small>바람을 따라 날아가요. ${BB_GOAL} m 넘게 날려 보세요</small></div><button type="button" data-bubble="blow">🫧 불기</button>`;
    if (html !== bbSig) { bbSig = html; showCard(bbBox, html); }
    bbBox.classList[html ? 'add' : 'remove']('on');
  }
  function checkBubble(x, z, now = Date.now()) {
    const st = G?.st; let rd = null; try { rd = trafficNow()?.riding || null; } catch {}
    const onFoot = !!st && (st.mode === 'walk' || st.mode === 'run') && !rd && toastLevel !== 'off';
    const c = onFoot ? core.cityAt(x, z) : null, wx = bbWx();
    let cv = 0; try { cv = G?.coverAt?.(x, z) ?? 0; } catch {}
    bbCity = c; bbOk = !!c && BUBBLE_COVER.has(cv) && wx !== 'rain' && wx !== 'snow' && bbWindMs() < BB_WINDY && ctOk(x, z)(x, z);
    if (bbPrev) { const dx = x - bbPrev[0], dz = z - bbPrev[1], d = Math.hypot(dx, dz); if (d > .3 && d < 15) bbDir = [dx / d, dz / d]; }
    bbPrev = [x, z];
    // 두고 감: 걷지 않음, 다른 도시, 분 자리에서 250 m 넘게
    const r = bubbles.run;
    if (bubbles.live.length && (!onFoot || !c || c.id !== r?.city || (bbFrom && Math.hypot(x - bbFrom[0], z - bbFrom[1]) > 250))) { bubbles.clear(); bbPops = []; bbDrop(); bbMsg = null; }
    bbBoxDraw(now);
    return bbOk;
  }
  function bubbleAct(act, now = Date.now()) {
    const p = G?.st?.pos; if (!p || act !== 'blow' || !bbOk) return null;
    const ev = bubbles.blow(bbCity.id, p.x, p.z, G.heightAt?.(p.x, p.z) ?? 0, bbDir, now);
    if (!ev) return null;
    bbFrom = [p.x, p.z]; bbMsg = null;
    if (!bbRaf) bbLast = now;
    bbDraw(now); bbLoop(); bbBoxDraw(now);
    return ev;
  }
  function bubbleCard() {
    const C = bubbles.saved.cities, K = Object.keys(C).filter(k => C[k].d > 0), got = K.filter(k => C[k].t).length;
    return {
      got: got >= 6, title: `${got >= 6 ? '🏆' : '🫧'} 비눗방울 (도시 ${got}곳)`,
      desc: (K.length ? K.map(k => `<span>${CITY_NAME[k] || k}</span> <small>${C[k].d} m</small>`).join(SEP) + '<br>' : '')
        + `<small><span>지방 도시 공원 잔디나 학교 운동장에서 비가 안 올 때 불어요</span> <span>(${BB_GOAL} m 넘게 날리면 도시 도장)</span></small>`,
    };
  }
  // 종이비행기(plane-core.js): 지방 도시 공원 잔디, 학교 운동장, 모래사장(coverAt 2, 4, 8, 차도, 물, 지붕 밑 아님)을 걸을 때 비, 눈이 안 오고 바람이 TOO_WINDY m/s 아래면
  // 왼쪽 칸(아래에서 680 px: 같은 쪽 돌탑 칸 580 px 위, 오른쪽 비눗방울 칸 620 px 과 반대쪽). '살짝'/'세게'로 보는 쪽으로 던지면 활공하며 날씨 바람을 따라 흐르고,
  // 땅, 건물, 물에 내려앉음. 비행기 1개 메시(그리기 1번), 나는 동안과 내려앉은 뒤 REST_S 초만 메시와 프레임. 날씨 모듈을 아직 안 불렀으면 그 기본 바람(285도 3.6 m/s)
  const planes = createPlanes(core.saved), plBox = D.createElement('div');
  plBox.id = 'journey-plane';
  const plcss = D.createElement('style');
  plcss.textContent = '#journey-plane{position:fixed;left:16px;bottom:680px;z-index:39;max-width:min(250px,72vw);padding:8px 12px;border-radius:10px;background:rgba(44,52,78,.86);color:#fff;font-size:13px;line-height:1.5;opacity:0;transform:translateY(6px);transition:opacity .3s,transform .3s;pointer-events:none}#journey-plane.on{opacity:1;transform:none;pointer-events:auto}#journey-plane button{margin:4px 4px 0 0;padding:3px 10px;border:0;border-radius:8px;background:#6a7fb8;color:#fff;font:inherit;cursor:pointer}';
  D.head?.appendChild?.(plcss); D.body?.appendChild?.(plBox);
  let plOk = false, plCity = null, plSig = '', plMsg = null, plMsgT = 0, plMesh = null, plRaf = 0, plDir = [0, 1], plPrev = null, plLast = 0, plFrom = null, plRest = null;
  plBox.addEventListener?.('click', e => { const b = e?.target?.closest?.('[data-plane]') || (e?.target?.dataset?.plane ? e.target : null); if (b) planeAct(b.dataset?.plane); });
  const plWhy = { ground: '땅에 내려앉았어요', wall: '건물에 부딪혔어요', water: '물에 떨어졌어요', time: '멀리 날아가 버렸어요', wet: '비에 젖었어요' };
  function plStop() { if (plRaf) globalThis.cancelAnimationFrame?.(plRaf); plRaf = 0; }
  function plDrop() {
    plStop();
    if (!plMesh) return;
    G?.scene?.remove?.(plMesh); plMesh.geometry?.dispose?.(); plMesh.material?.dispose?.(); plMesh = null;
  }
  // 종이비행기 모양: 앞(+x)이 뾰족한 날개 둘과 가운데 접은 용골(길이 0.28 m), 두 면 그림
  function plGeo(T) {
    const v = [.14, 0, 0, -.14, 0, .1, -.14, .012, 0, .14, 0, 0, -.14, .012, 0, -.14, 0, -.1, .14, 0, 0, -.14, -.04, 0, -.14, .012, 0];
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
  }
  function plDraw(now = Date.now()) {
    const T = G?.THREE; if (!T || !G?.scene) return;
    const p = planes.plane || (plRest && now < plRest.until ? plRest.p : null);
    if (!p) { plRest = null; plDrop(); return; }
    if (!plMesh) {
      plMesh = new T.Mesh(plGeo(T), new T.MeshStandardMaterial({ color: 0xffffff, roughness: .85, side: T.DoubleSide }));
      plMesh.name = 'journey-plane'; plMesh.frustumCulled = false; plMesh.rotation.order = 'YZX'; G.scene.add(plMesh);
    }
    plMesh.material.color.setHex(PLANE_COL[p.col] ?? 0xffffff);
    // 앞(+x)을 날아가는 쪽(psi)과 길 각(g)으로, 내려앉으면 평평하게
    plMesh.position.set(p.x, p.y + (planes.plane ? 0 : .02), p.z);
    plMesh.rotation.set(planes.plane ? p.roll : 0, -p.psi, planes.plane ? p.g : 0);
  }
  function plTick(now = Date.now()) {
    const dt = Math.min(.25, Math.max(0, (now - plLast) / 1000)); plLast = now;
    const C = G?.streamer?.collider, wx = bbWx();
    const evs = planes.step(dt, {
      wind: bbWind, wet: wx === 'rain' || wx === 'snow',
      ground: (x, z) => G.heightAt?.(x, z) ?? 0,
      water: (x, z) => { try { return G?.coverAt?.(x, z) === 3; } catch { return false; } },
      blocked: (x, y, z) => { try { return !!C?.roofAt && C.roofAt(x, z, Infinity) > y; } catch { return false; } },
    });
    for (const e of evs) {
      if (e.type !== 'land') continue;
      plRest = { p: e.p, until: now + PL_REST_S * 1000 };
      if (e.goal) { toast?.(`✈️ ${CITY_NAME[e.goal.city] || e.goal.city} 종이비행기 ${e.goal.d} m 날리기 +${PLANE_XP} XP`); try { reward?.(PLANE_XP, 0); } catch {} }
      plMsg = `<b>✈️ ${e.d} m</b><div><small>${plWhy[e.why] || ''}</small></div>` + (e.rec ? '<div><small>이 도시 가장 멀리 난 종이비행기</small></div>' : '');
      plMsgT = now + 6000; save(); plBoxDraw(now);
    }
    plDraw(now);
  }
  function plLoop() {
    if (plRaf) return;
    const loop = () => { plRaf = 0; plTick(Date.now()); if (planes.plane || plRest) plRaf = bbRafF(loop); };
    plRaf = bbRafF(loop);
  }
  function plBoxDraw(now) {
    const f = planes.plane, btn = '<button type="button" data-plane="soft">✈️ 살짝</button><button type="button" data-plane="hard">💨 세게</button>';
    let html = '';
    if (f) html = `<b>✈️ 날아가는 중</b><div><small>${Math.round(Math.hypot(f.x - f.x0, f.z - f.z0))} m</small></div>`;
    else if (plMsg && now < plMsgT) html = plMsg + (plOk ? btn : '');
    else if (plOk) html = `<b>✈️ 종이비행기</b><div><small>세게 던지면 멀리 가지만 잘 휘어요. ${PL_GOAL} m 넘게 날려 보세요</small></div>` + btn;
    if (html !== plSig) { plSig = html; showCard(plBox, html); }
    plBox.classList[html ? 'add' : 'remove']('on');
  }
  function checkPlane(x, z, now = Date.now()) {
    const st = G?.st; let rd = null; try { rd = trafficNow()?.riding || null; } catch {}
    const onFoot = !!st && (st.mode === 'walk' || st.mode === 'run') && !rd && toastLevel !== 'off';
    const c = onFoot ? core.cityAt(x, z) : null, wx = bbWx();
    let cv = 0; try { cv = G?.coverAt?.(x, z) ?? 0; } catch {}
    plCity = c; plOk = !!c && PLANE_COVER.has(cv) && wx !== 'rain' && wx !== 'snow' && bbWindMs() < PL_WINDY && ctOk(x, z)(x, z);
    if (plPrev) { const dx = x - plPrev[0], dz = z - plPrev[1], d = Math.hypot(dx, dz); if (d > .3 && d < 15) plDir = [dx / d, dz / d]; }
    plPrev = [x, z];
    // 두고 감: 걷지 않음, 다른 도시, 던진 자리에서 250 m 넘게
    const f = planes.plane;
    if (f && (!onFoot || !c || c.id !== f.city || (plFrom && Math.hypot(x - plFrom[0], z - plFrom[1]) > 250))) { planes.clear(); plRest = null; plDrop(); plMsg = null; }
    plBoxDraw(now);
    return plOk;
  }
  function planeAct(act, now = Date.now()) {
    const p = G?.st?.pos; if (!p || !plOk || (act !== 'soft' && act !== 'hard')) return null;
    const gy = G.heightAt?.(p.x, p.z) ?? 0, f = planes.toss(plCity.id, p.x, p.z, Number.isFinite(p.y) ? Math.max(p.y, gy) : gy, plDir, act, now);
    if (!f) return null;
    plFrom = [p.x, p.z]; plMsg = null; plRest = null;
    if (!plRaf) plLast = now;
    plDraw(now); plLoop(); plBoxDraw(now);
    return f;
  }
  function planeCard() {
    const C = planes.saved.cities, K = Object.keys(C).filter(k => C[k].d > 0), got = K.filter(k => C[k].t).length;
    return {
      got: got >= 6, title: `${got >= 6 ? '🏆' : '✈️'} 종이비행기 (도시 ${got}곳)`,
      desc: (K.length ? K.map(k => `<span>${CITY_NAME[k] || k}</span> <small>${C[k].d} m</small>`).join(SEP) + '<br>' : '')
        + `<small><span>지방 도시 공원 잔디, 학교 운동장, 모래사장에서 비가 안 올 때 던져요</span> <span>(${PL_GOAL} m 넘게 날리면 도시 도장, 언덕에서 던지면 더 멀리)</span></small>`,
    };
  }
  // 팽이치기(top-core.js): 지방 도시에서 걸을 때 비,눈이 안 오면 왼쪽 칸(아래에서 780 px, 화면이 낮으면 위 140 px 띄움: 종이비행기 칸 680 px 위).
  // 기온(날씨 liveData.tempC)이 ICE_C 도 아래면 보는 쪽(카메라 앞) ICE_R m 안 호수,개천(물낯이 0.5 m 넘는 물: 바다는 안 얼음)의 얼음 위, 아니면 발 앞 PUT_M m 포장된 땅
  // (coverAt 0, 차도, 물, 지붕 밑 아님)에 팽이를 놓고 '돌리기', 손이 닿는 REACH m 안에서 '채찍'. 팽이 1개 메시(그리기 1번), 도는 동안과 쓰러진 뒤 REST_S 초만 메시와 프레임.
  // 걷지 않거나 다른 도시로 가거나 팽이에서 60 m 넘게 멀어지면 두고 감(기록 안 함). 얼음 높이는 헤엄 모듈 물낯(G.swim.waterAt S, 호수 메시), 없으면 지형 높이
  const tops = createTops(core.saved), tpBox = D.createElement('div');
  tpBox.id = 'journey-top';
  const tpcss = D.createElement('style');
  tpcss.textContent = '#journey-top{position:fixed;left:16px;bottom:min(780px,calc(100vh - 140px));z-index:39;max-width:min(250px,72vw);padding:8px 12px;border-radius:10px;background:rgba(70,48,30,.86);color:#fff;font-size:13px;line-height:1.5;opacity:0;transform:translateY(6px);transition:opacity .3s,transform .3s;pointer-events:none}#journey-top.on{opacity:1;transform:none;pointer-events:auto}#journey-top button{margin:4px 4px 0 0;padding:3px 10px;border:0;border-radius:8px;background:#b07a45;color:#fff;font:inherit;cursor:pointer}#journey-top i{display:inline-block;height:6px;border-radius:3px;background:#ffd08a;vertical-align:middle}';
  D.head?.appendChild?.(tpcss); D.body?.appendChild?.(tpBox);
  let tpOk = false, tpCity = null, tpAt = null, tpDir = [0, 1], tpSig = '', tpMsg = null, tpMsgT = 0, tpMesh = null, tpRaf = 0, tpLast = 0, tpRest = null, tpY0 = 0, tpNote = '';
  tpBox.addEventListener?.('click', e => { const b = e?.target?.closest?.('[data-top]') || (e?.target?.dataset?.top ? e.target : null); if (b) topAct(b.dataset?.top); });
  const tpWhy = { fall: '쓰러졌어요', edge: '바닥 밖으로 미끄러졌어요', wet: '비에 젖었어요', time: '아주 오래 돌았어요' };
  const tpTemp = () => { let v = null; try { v = G?.weather?.liveData?.tempC; } catch {} return Number.isFinite(v) ? v : 5; };
  const tpWater = (x, z) => { try { return G?.coverAt?.(x, z) === 3; } catch { return false; } };
  const tpSurfY = (x, z) => { let s = null; try { s = G?.swim?.waterAt?.(x, z)?.S; } catch {} return Number.isFinite(s) ? s : (G?.heightAt?.(x, z) ?? 0); };
  // 놓을 자리: 얼음(추울 때 보는 쪽 첫 물 칸에서 1.5 m 안, 물낯 0.5 m 넘음) 또는 발 앞 포장
  function tpFind(x, z) {
    if (tpTemp() < ICE_C && !tpWater(x, z)) for (let s = 1; s <= ICE_R; s++) {
      const px = x + tpDir[0] * s, pz = z + tpDir[1] * s; if (!tpWater(px, pz)) continue;
      const qx = px + tpDir[0] * 1.5, qz = pz + tpDir[1] * 1.5, y = tpSurfY(qx, qz);
      if (tpWater(qx, qz) && y >= .5) return { x: qx, z: qz, y, surf: 'ice' };
      break;
    }
    let cv = 0; try { cv = G?.coverAt?.(x, z) ?? 0; } catch {}
    const qx = x + tpDir[0] * PUT_M, qz = z + tpDir[1] * PUT_M; let cq = 0; try { cq = G?.coverAt?.(qx, qz) ?? 0; } catch {}
    if (cv === 0 && cq === 0 && ctOk(x, z)(x, z) && ctOk(x, z)(qx, qz) && Math.abs(ctGround(qx, qz) - ctGround(x, z)) < .25) return { x: qx, z: qz, y: ctGround(qx, qz), surf: 'pave' };
    return null;
  }
  function tpDrop() {
    if (tpRaf) globalThis.cancelAnimationFrame?.(tpRaf); tpRaf = 0;
    if (!tpMesh) return;
    G?.scene?.remove?.(tpMesh); tpMesh.geometry?.dispose?.(); tpMesh.material?.dispose?.(); tpMesh = null;
  }
  function tpDraw(now = Date.now()) {
    const T = G?.THREE; if (!T || !G?.scene) return;
    const p = tops.top || (tpRest && now < tpRest.until ? tpRest.p : null);
    if (!p) { tpRest = null; tpDrop(); return; }
    if (!tpMesh) {
      // 팽이 모양: 아래가 뾰족한 원뿔(지름 9 cm, 높이 7 cm), 끝이 바닥에 닿음
      const g = new T.CylinderGeometry(.045, .003, .07, 14); g.translate(0, .035, 0);
      tpMesh = new T.Mesh(g, new T.MeshStandardMaterial({ color: 0xffffff, roughness: .7 }));
      tpMesh.name = 'journey-top'; tpMesh.frustumCulled = false; tpMesh.rotation.order = 'YXZ'; G.scene.add(tpMesh);
    }
    tpMesh.material.color.setHex(TOP_COL[p.col] ?? 0xffffff);
    tpMesh.position.set(p.x, p.y + (p.surf === 'ice' ? .01 : 0), p.z);
    // 기울기(도는 동안 기운 쪽이 돎), 쓰러지면 옆으로 누움
    tpMesh.rotation.set(tops.top ? p.wob * Math.PI / 180 : 1.35, tops.top ? p.prec : p.prec, 0);
  }
  function tpTick(now = Date.now()) {
    const dt = Math.min(.25, Math.max(0, (now - tpLast) / 1000)); tpLast = now;
    const p = tops.top, wx = bbWx(), C = G?.streamer?.collider;
    const ok = !p ? () => true : p.surf === 'ice' ? (x, z) => tpWater(x, z) && Math.abs(tpSurfY(x, z) - tpY0) < .2
      : (x, z) => { try { if (C?.kindAt && C.kindAt(x, z) === 1) return false; if (tpWater(x, z)) return false; return Math.abs(ctGround(x, z) - tpY0) < .25; } catch { return false; } };
    for (const e of tops.step(dt, { ok, wet: wx === 'rain' || wx === 'snow' })) {
      if (e.type !== 'end') continue;
      tpRest = { p: e.p, until: now + TP_REST_S * 1000 };
      if (e.goal) { toast?.(`🌀 ${CITY_NAME[e.goal.city] || e.goal.city} 팽이 ${e.goal.s}초 돌리기 +${TOP_XP} XP`); try { reward?.(TOP_XP, 0); } catch {} }
      tpMsg = `<b>🌀 ${e.s}초</b><div><small>${tpWhy[e.why] || ''}</small></div>` + (e.rec ? '<div><small>이 도시 가장 오래 돈 팽이</small></div>' : '');
      tpMsgT = now + 6000; save(); tpBoxDraw(now);
    }
    tpDraw(now);
    if (tops.top && now - (tpTick.b || 0) > 250) { tpTick.b = now; tpBoxDraw(now); }
  }
  function tpLoop() {
    if (tpRaf) return;
    const loop = () => { tpRaf = 0; tpTick(Date.now()); if (tops.top || tpRest) tpRaf = bbRafF(loop); };
    tpRaf = bbRafF(loop);
  }
  function tpBoxDraw(now) {
    const p = tops.top, spin = '<button type="button" data-top="spin">🌀 돌리기</button>';
    let html = '';
    if (p) {
      const wb = Math.min(100, Math.round(p.wob / FALL * 100));
      html = `<b>🌀 ${Math.floor(p.age)}초</b> <small>${Math.round(p.w * 60)} rpm</small><div><small>흔들림</small> <i style="width:${wb}px"></i></div>`
        + (tpNote ? `<div><small>${tpNote}</small></div>` : '') + '<button type="button" data-top="whip">🪢 채찍</button>';
    } else if (tpMsg && now < tpMsgT) html = tpMsg + (tpOk ? spin : '');
    else if (tpOk) html = `<b>🌀 팽이치기${tpAt?.surf === 'ice' ? ' (얼음판)' : ''}</b><div><small>느려지면 채찍으로 치세요. 너무 자주 치면 쓰러져요. ${TP_GOAL}초 넘게 돌려 보세요</small></div>` + spin;
    if (html !== tpSig) { tpSig = html; showCard(tpBox, html); }
    tpBox.classList[html ? 'add' : 'remove']('on');
  }
  function checkTop(x, z, now = Date.now()) {
    const st = G?.st; let rd = null; try { rd = trafficNow()?.riding || null; } catch {}
    const onFoot = !!st && (st.mode === 'walk' || st.mode === 'run') && !rd && toastLevel !== 'off';
    const c = onFoot ? core.cityAt(x, z) : null, wx = bbWx(), yaw = st?.camYaw;
    if (Number.isFinite(yaw)) tpDir = [-Math.sin(yaw), -Math.cos(yaw)];
    tpCity = c; tpAt = c && wx !== 'rain' && wx !== 'snow' ? tpFind(x, z) : null; tpOk = !!tpAt;
    // 두고 감: 걷지 않음, 다른 도시, 팽이에서 60 m 넘게
    const p = tops.top;
    if (p && (!onFoot || !c || c.id !== p.city || Math.hypot(x - p.x, z - p.z) > 60)) { tops.clear(); tpRest = null; tpDrop(); tpMsg = null; }
    tpBoxDraw(now);
    return tpOk;
  }
  function topAct(act, now = Date.now()) {
    const pos = G?.st?.pos;
    if (act === 'whip') {
      if (!pos || !tops.top) return null;
      const r = tops.whip(pos.x, pos.z, now);
      tpNote = r.ok ? '' : r.why === 'far' ? `가까이 가서 치세요(${REACH} m 안)` : ''; tpSig = ''; tpBoxDraw(now);
      return r;
    }
    if (act !== 'spin' || !tpOk || !tpAt || !tpCity) return null;
    const p = tops.spin(tpCity.id, tpAt.x, tpAt.y, tpAt.z, tpAt.surf, now);
    if (!p) return null;
    tpY0 = tpAt.y; tpMsg = null; tpRest = null; tpNote = '';
    if (!tpRaf) tpLast = now;
    tpDraw(now); tpLoop(); tpBoxDraw(now);
    return p;
  }
  function topCard() {
    const C = tops.saved.cities, K = Object.keys(C).filter(k => C[k].s > 0), got = K.filter(k => C[k].t).length;
    return {
      got: got >= 6, title: `${got >= 6 ? '🏆' : '🌀'} 팽이치기 (도시 ${got}곳)`,
      desc: (K.length ? K.map(k => `<span>${CITY_NAME[k] || k}</span> <small>${C[k].s}초</small>`).join(SEP) + '<br>' : '')
        + `<small><span>지방 도시 광장,인도에서 비가 안 올 때 돌려요</span> <span>(${TP_GOAL}초 넘게 돌리면 도시 도장, 영하 ${-ICE_C}도 밑이면 얼음판에서 더 오래)</span></small>`,
    };
  }
  // 바람개비(pinwheel-core.js): 지방 도시 연날리기 자리(windSite) PW_R m 안을 낮에 걸을 때 비,눈이 아니면 오른쪽 칸(아래에서 300 px부터,
  // 같은 쪽에 떠 있는 칸(물수제비 220, 심부름 300, 제기 380, 소풍,불꽃 500, 비눗방울 620, 메아리 740, 종이배 860 px)과 110 px 넘게 떨어진 가장 낮은 자리).
  // '들기'로 손에 들면 실제 날씨 바람(G.weather 바람 벡터, 손 높이로 줄임: 서 있는 땅 coverAt 거칠기)과 내 걸음(위치 변화)에서 앞(st.yaw)으로 받는 바람만큼 돎.
  // 바람을 안고 서거나 걸으면 빨라지고, 뒤에서 불면 느리게 거꾸로 돎. 바람개비 메시 2개(날개 1, 막대 1: 그리기 2번), 든 동안만 메시와 프레임.
  // 걷지 않거나 자리를 벗어나거나 비,눈,밤이면 내려놓음
  const pinwheels = createPinwheels(core.saved), pwBox = D.createElement('div');
  pwBox.id = 'journey-pinwheel';
  const pwcss = D.createElement('style');
  pwcss.textContent = '#journey-pinwheel{position:fixed;right:16px;bottom:300px;z-index:39;max-width:min(250px,72vw);padding:8px 12px;border-radius:10px;background:rgba(24,46,70,.86);color:#fff;font-size:13px;line-height:1.5;opacity:0;transform:translateY(8px);transition:opacity .25s,transform .25s;pointer-events:none}'
    + '#journey-pinwheel.on{opacity:1;transform:none;pointer-events:auto}#journey-pinwheel button{margin:6px 6px 0 0;padding:3px 10px;border:0;border-radius:8px;background:#4aa3df;color:#fff;font-size:12px;cursor:pointer}'
    + '#journey-pinwheel i{display:inline-block;height:6px;border-radius:3px;background:#f2c230;vertical-align:middle}';
  D.head?.appendChild?.(pwcss); D.body?.appendChild?.(pwBox);
  const PW_SIDE = [['skip', 220], ['errand', 300], ['jegi', 380], ['picnic', 500], ['fire', 500], ['bubble', 620], ['echo', 740], ['boat', 860]];
  let pwBottom = 300, pwSite = null, pwSig = '', pwMsg = null, pwMsgT = 0, pwMesh = null, pwRaf = 0, pwLast = 0, pwP = null, pwV = [0, 0], pwA = 0;
  pwBox.addEventListener?.('click', e => { const b = e?.target?.closest?.('[data-pinwheel]') || (e?.target?.dataset?.pinwheel ? e.target : null); if (b) pinwheelAct(b.dataset?.pinwheel); });
  function pwDrop() {
    if (pwRaf) globalThis.cancelAnimationFrame?.(pwRaf); pwRaf = 0;
    if (!pwMesh) return;
    G?.scene?.remove?.(pwMesh);
    pwMesh.traverse?.(o => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
    pwMesh = null;
  }
  // 바람개비 모양: 반지름 R 날개 4장(가운데에서 끝으로 접힌 삼각형, 접힌 귀가 앞으로 2.5 cm), 손잡이 막대 35 cm. 그룹 +z = 앞
  function pwDraw() {
    const T = G?.THREE, h = pinwheels.held, p = G?.st?.pos; if (!T || !G?.scene || !h || !p) return;
    if (!pwMesh) {
      const P = [], C = [], c = new T.Color();
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI / 2, b = a + Math.PI / 2; c.setHex(PW_COL[k]);
        P.push(0, 0, 0, PW_R_BLADE * Math.cos(a), PW_R_BLADE * Math.sin(a), 0, PW_R_BLADE * .5 * Math.cos(b), PW_R_BLADE * .5 * Math.sin(b), .025);
        for (let v = 0; v < 3; v++) C.push(c.r, c.g, c.b);
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
      const blades = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .9 })); blades.name = 'journey-pinwheel-blades';
      const sg = new T.BoxGeometry(.012, .35, .012); sg.translate(0, -.175, -.012);
      const stick = new T.Mesh(sg, new T.MeshStandardMaterial({ color: 0xd8c39a, roughness: .9 }));
      pwMesh = new T.Group(); pwMesh.name = 'journey-pinwheel'; pwMesh.add(blades, stick); pwMesh.traverse(o => { o.frustumCulled = false; });
      G.scene.add(pwMesh);
    }
    const yaw = Number.isFinite(G.st.yaw) ? G.st.yaw : 0, y = (Number.isFinite(p.y) ? p.y : G.heightAt?.(p.x, p.z) ?? 0) + 1.3;
    pwMesh.position.set(p.x + Math.sin(yaw) * .45 + Math.cos(yaw) * .2, y, p.z + Math.cos(yaw) * .45 - Math.sin(yaw) * .2);
    pwMesh.rotation.set(0, yaw, 0); pwMesh.children[0].rotation.z = h.ang;
  }
  // 앞에서 받는 바람(m/s): 날씨 바람을 손 높이로 줄이고 내 속도를 뺌
  function pwAxial(p, cv) {
    const w = bbWind(p.x, 10, p.z), k = handWind(1, cv), yaw = Number.isFinite(G?.st?.yaw) ? G.st.yaw : 0;
    return axial([w[0] * k, w[2] * k], pwV, yaw);
  }
  function pwTick(now = Date.now()) {
    const dt = Math.min(.25, Math.max(0, (now - pwLast) / 1000)), p = G?.st?.pos; pwLast = now;
    if (!pinwheels.held || !p) return;
    // 내 속도: 프레임 사이 위치 변화(부드럽게), 0.5 초 넘게 비면 0
    if (pwP && dt > 0) { const k = 1 - Math.exp(-dt / .25); pwV = [pwV[0] + ((p.x - pwP[0]) / dt - pwV[0]) * k, pwV[1] + ((p.z - pwP[1]) / dt - pwV[1]) * k]; }
    pwP = [p.x, p.z];
    let cv = 0; try { cv = G?.coverAt?.(p.x, p.z) ?? 0; } catch {}
    pwA = pwAxial(p, cv);
    for (const e of pinwheels.step(dt, pwA, now)) {
      if (e.type !== 'goal') continue;
      const cn = CITY_NAME[pinwheels.held.city] || pinwheels.held.city;
      if (e.first) { toast?.(`🌬️ ${cn} 바람개비 ${PW_GOAL} rpm 돌리기 +${PW_XP} XP`); try { reward?.(PW_XP, 0); } catch {} }
      pwMsg = `<b>🌬️ ${PW_GOAL} rpm 넘었어요!</b>`; pwMsgT = now + 3000; save();
    }
    pwDraw();
    if (now - (pwTick.b || 0) > 250) { pwTick.b = now; pwBoxDraw(now); }
  }
  function pwLoop() {
    if (pwRaf) return;
    const loop = () => { pwRaf = 0; pwTick(Date.now()); if (pinwheels.held) pwRaf = bbRafF(loop); };
    pwRaf = bbRafF(loop);
  }
  function pwBoxDraw(now) {
    const h = pinwheels.held;
    let html = '';
    if (h) {
      const rpm = Math.round(h.avg), rec = pinwheels.saved.cities[h.city]?.r || 0;
      const hint = pwA < -A_START ? '바람이 뒤에서 불어요. 돌아서 보세요' : Math.abs(pwA) < A_START ? '바람을 안고 서거나 걸어 보세요' : rpm < PW_GOAL ? '바람 쪽으로 걸으면 더 빨리 돌아요' : '';
      html = `<b>🌬️ ${rpm} rpm</b> <i style="width:${Math.min(120, Math.round(rpm / PW_GOAL * 60))}px"></i>`
        + (hint ? `<div><small>${hint}</small></div>` : '') + (rec ? `<div><small>이 도시 기록 ${rec} rpm</small></div>` : '')
        + (pwMsg && now < pwMsgT ? `<div>${pwMsg}</div>` : '') + '<button type="button" data-pinwheel="stop">🖐️ 내려놓기</button>';
    } else if (pwMsg && now < pwMsgT) html = pwMsg + (pwSite ? '<button type="button" data-pinwheel="hold">🌬️ 들기</button>' : '');
    else if (pwSite) html = `<b>🌬️ 바람개비</b><div><small>바람을 안고 서거나 걸으면 돌아요. ${PW_GOAL} rpm 을 ${PW_HOLD_S}초 넘게 돌려 보세요</small></div><button type="button" data-pinwheel="hold">🌬️ 들기</button>`;
    if (html !== pwSig) { pwSig = html; showCard(pwBox, html); }
    if (html) {
      const on = PW_SIDE.filter(([id]) => D.getElementById?.('journey-' + id)?.classList?.contains?.('on')).map(r => r[1]);
      const b = [300, 410, 520, 630, 740, 850, 970].find(y => on.every(o => Math.abs(o - y) >= 110)) ?? 300;
      if (b !== pwBottom) { pwBottom = b; pwBox.style.bottom = b + 'px'; }
    }
    pwBox.classList[html ? 'add' : 'remove']('on');
  }
  function pwStop(why, now = Date.now()) {
    const r = pinwheels.stop(); pwDrop(); pwP = null; pwV = [0, 0]; pwA = 0;
    if (!r) return null;
    pwMsg = (why ? `<b>🌬️ ${why}</b>` : `<b>🌬️ 가장 빨리 ${r.best} rpm</b>`) + (r.rec ? '<div><small>이 도시 가장 빨리 돈 바람개비</small></div>' : '');
    pwMsgT = now + 5000; save(); pwBoxDraw(now);
    return r;
  }
  function checkPinwheel(x, z, now = Date.now()) {
    const st = G?.st; let rd = null; try { rd = trafficNow()?.riding || null; } catch {}
    const onFoot = !!st && (st.mode === 'walk' || st.mode === 'run') && !rd && toastLevel !== 'off';
    const hr = clockNow(now), day = hr >= PW_DAY_H[0] && hr < PW_DAY_H[1], wx = bbWx(), wet = wx === 'rain' || wx === 'snow', c = onFoot ? core.cityAt(x, z) : null;
    pwSite = c && day && !wet ? windSite(c, x, z, PW_R) : null;
    const h = pinwheels.held;
    if (h) {
      if (!onFoot || !c || c.id !== h.city) { pwStop('', now); pwMsg = null; }
      else if (wet) pwStop('비가 와서 내려놓았어요', now);
      else if (!pwSite) pwStop(day ? '바람개비 놀던 곳을 벗어났어요' : '해가 져서 내려놓았어요', now);
    }
    pwBoxDraw(now);
    return pwSite;
  }
  function pinwheelAct(act, now = Date.now()) {
    if (act === 'stop') return pwStop('', now);
    if (act !== 'hold' || !pwSite || pinwheels.held) return null;
    const h = pinwheels.hold(pwSite.city, now); if (!h) return null;
    pwMsg = null; pwLast = now; pwP = null; pwV = [0, 0];
    pwDraw(); pwLoop(); pwBoxDraw(now);
    return h;
  }
  function pinwheelCard() {
    const C = pinwheels.saved.cities, K = Object.keys(C), got = pinwheels.cities().length;
    return {
      got: got >= 6, title: `${got >= 6 ? '🏆' : '🌬️'} 바람개비 (도시 ${got}곳)`,
      desc: (K.length ? K.map(k => `<span>${CITY_NAME[k] || k}</span> <small>${C[k].r} rpm</small>`).join(SEP) + '<br>' : '')
        + `<small><span>낮에 바닷가나 강변,언덕 위 공원에서 바람을 안고 들어요</span> <span>(${PW_GOAL} rpm 을 ${PW_HOLD_S}초 넘게 돌리면 도시 도장, 바닷가 바람이 세요)</span></small>`,
    };
  }
  // 투호(tuho-core.js): 지방 도시 명소(city-data 종류 l) TH_R m 안을 낮에 걸을 때 비,눈이 아니면 오른쪽 칸(아래에서 300 px부터 바람개비 칸처럼
  // 떠 있는 오른쪽 칸들을 비켜 섬). '항아리 놓기'로 보는 쪽(카메라 앞) POT_D m 땅(차도,물,지붕 밑 아님, 높이 차 0.3 m 밑)에 항아리를 두고 화살 ARROWS 개.
  // 칸의 힘 막대가 오르내리고 '던지기'를 누른 순간의 세기로 보는 쪽에 던짐. 바람은 날씨 바람을 손 높이로 줄인 것(handWind). 서서 던져야 하고(0.5 m/s 밑)
  // 항아리에서 1.5~6 m, 항아리 쪽 AIM_MAX 도 안을 볼 때만. 메시 3개(항아리, 귀 2개 InstancedMesh, 화살 ARROWS 개 InstancedMesh: 그리기 3번)는
  // 놀이 중과 끝난 뒤 TH_REST_S 초만. 걷지 않거나 다른 도시, 항아리에서 LEAVE_M m 넘게, 비,눈이면 그만둠(기록 안 함)
  const TH_REST_S = 8;
  const tuho = createTuho(core.saved), thBox = D.createElement('div');
  thBox.id = 'journey-tuho';
  const thcss = D.createElement('style');
  thcss.textContent = '#journey-tuho{position:fixed;right:16px;bottom:300px;z-index:39;max-width:min(250px,72vw);padding:8px 12px;border-radius:10px;background:rgba(52,36,26,.88);color:#fff;font-size:13px;line-height:1.5;opacity:0;transform:translateY(8px);transition:opacity .25s,transform .25s;pointer-events:none}'
    + '#journey-tuho.on{opacity:1;transform:none;pointer-events:auto}#journey-tuho button{margin:6px 6px 0 0;padding:3px 10px;border:0;border-radius:8px;background:#c0763a;color:#fff;font-size:12px;cursor:pointer}'
    + '#journey-tuho .m{display:block;width:120px;height:8px;margin-top:4px;border-radius:4px;background:rgba(255,255,255,.2)}#journey-tuho .m i{display:block;height:8px;border-radius:4px;background:#f2c230}';
  D.head?.appendChild?.(thcss); D.body?.appendChild?.(thBox);
  const TH_SIDE = [['skip', 220], ['errand', 300], ['pinwheel', 300], ['jegi', 380], ['picnic', 500], ['fire', 500], ['bubble', 620], ['echo', 740], ['boat', 860]];
  let thBottom = 300, thSite = null, thSig = '', thMsg = null, thMsgT = 0, thNote = '', thPot = null, thArrows = [], thMesh = null, thRaf = 0, thRestT = 0, thP = null, thPT = 0, thV = 0;
  thBox.addEventListener?.('click', e => { const b = e?.target?.closest?.('[data-tuho]') || (e?.target?.dataset?.tuho ? e.target : null); if (b) tuhoAct(b.dataset?.tuho); });
  const thDir = () => { const y = G?.st?.camYaw; return Number.isFinite(y) ? [-Math.sin(y), -Math.cos(y)] : [0, 1]; };
  // 손 높이 바람 [x, z]: 날씨 10 m 바람을 서 있는 땅 거칠기로 줄임
  function thWind(x, z) { const w = bbWind(x, 10, z); let cv = 0; try { cv = G?.coverAt?.(x, z) ?? 0; } catch {} const k = handWind(1, cv); return [w[0] * k, w[2] * k]; }
  // 항아리 놓을 자리: 보는 쪽 POT_D m
  function thFind(x, z) {
    const d = thDir(), px = x + d[0] * POT_D, pz = z + d[1] * POT_D, ok = ctOk(x, z);
    if (!ok(x, z) || !ok(px, pz) || Math.abs(ctGround(px, pz) - ctGround(x, z)) >= .3) return null;
    return { x: px, y: ctGround(px, pz), z: pz };
  }
  function thDrop() {
    if (thRaf) globalThis.cancelAnimationFrame?.(thRaf); thRaf = 0;
    if (!thMesh) return;
    G?.scene?.remove?.(thMesh); thMesh.traverse?.(o => { o.geometry?.dispose?.(); o.material?.dispose?.(); }); thMesh = null;
  }
  // 항아리(옆모습 선대로 늘인 원통, 입 반지름 MOUTH_R, 높이 POT_H), 귀 2개(속 빈 짧은 원통, 위가 EAR_H), 화살(길이 60 cm 막대)
  function thDraw(now = Date.now()) {
    const T = G?.THREE; if (!T || !G?.scene || !thPot) return;
    if (!thMesh) {
      // 원통 꼭짓점을 높이별 반지름(옆모습 선을 이음)으로 늘이고 줄임: 바닥은 막고 입은 열림
      const prof = [[0, .09], [.12, .15], [.22, .16], [.36, .12], [.42, .075], [POT_H, MOUTH_R]], pg = new T.CylinderGeometry(1, 1, POT_H, 20, 12, true), pa = pg.attributes.position;
      const rAt = y => { for (let i = 1; i < prof.length; i++) if (y <= prof[i][0]) { const [y0, r0] = prof[i - 1], [y1, r1] = prof[i]; return r0 + (r1 - r0) * (y - y0) / (y1 - y0); } return MOUTH_R; };
      for (let i = 0; i < pa.count; i++) { const y = pa.getY(i) + POT_H / 2, r = rAt(y); pa.setXYZ(i, pa.getX(i) * r, y, pa.getZ(i) * r); }
      pg.computeVertexNormals();
      const pot = new T.Mesh(pg, new T.MeshStandardMaterial({ color: 0x3f5a4a, roughness: .5, side: T.DoubleSide })); pot.name = 'journey-tuho-pot';
      const eg = new T.CylinderGeometry(EAR_R, EAR_R, .06, 10, 1, true); eg.translate(0, EAR_H - .03, 0);
      const ears = new T.InstancedMesh(eg, new T.MeshStandardMaterial({ color: 0x3f5a4a, roughness: .5, side: T.DoubleSide }), 2); ears.name = 'journey-tuho-ears';
      const m4 = new T.Matrix4(); [1, -1].forEach((e, i) => ears.setMatrixAt(i, m4.makeTranslation(e * thPot.ex * EAR_OFF, 0, e * thPot.ez * EAR_OFF)));
      const ag = new T.BoxGeometry(.008, .008, .6);
      const arrows = new T.InstancedMesh(ag, new T.MeshStandardMaterial({ color: 0xb98a52, roughness: .8 }), ARROWS); arrows.name = 'journey-tuho-arrows'; arrows.count = 0;
      thMesh = new T.Group(); thMesh.name = 'journey-tuho'; thMesh.add(pot, ears, arrows); thMesh.traverse(o => { o.frustumCulled = false; });
      thMesh.position.set(thPot.x, thPot.y, thPot.z); G.scene.add(thMesh);
    }
    // 화살: 날아가는 것은 길(1/60 초마다)을 따라, 다 날면 끝 자리에 끝 속도 쪽으로 꽂힘(촉이 끝 자리)
    const am = thMesh.children[2], o = thDraw.o || (thDraw.o = { q: new T.Object3D() });
    thArrows.forEach(({ r, t }, i) => {
      const P = r.path, k = Math.min(P.length - 1, Math.max(1, Math.floor((now - t) / 1000 * 60))), done = k === P.length - 1;
      const a = P[k], b = done ? [a[0] - r.vel[0], a[1] - r.vel[1], a[2] - r.vel[2]] : P[k - 1], L = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) || 1;
      const u = [(a[0] - b[0]) / L, (a[1] - b[1]) / L, (a[2] - b[2]) / L];
      o.q.position.set(a[0] - u[0] * .3 - thPot.x, a[1] - u[1] * .3 - thPot.y, a[2] - u[2] * .3 - thPot.z);
      o.q.lookAt(o.q.position.x + u[0], o.q.position.y + u[1], o.q.position.z + u[2]); o.q.updateMatrix(); am.setMatrixAt(i, o.q.matrix);
    });
    am.count = thArrows.length; am.instanceMatrix.needsUpdate = true;
  }
  const thFlying = now => thArrows.some(({ r, t }) => (now - t) / 1000 * 60 < r.path.length);
  function thTick(now = Date.now()) {
    const p = G?.st?.pos;
    if (p) { if (thP && now > thPT) { const s = Math.hypot(p.x - thP[0], p.z - thP[1]) / ((now - thPT) / 1000); thV += (s - thV) * (1 - Math.exp(-(now - thPT) / 250)); } thP = [p.x, p.z]; thPT = now; }
    if (!tuho.game && !thFlying(now) && now >= thRestT) { thPot = null; thArrows = []; thDrop(); return; }
    thDraw(now);
    if (tuho.game) { const m = thBox.querySelector?.('.m i'); if (m) m.style.width = Math.round(meterAt(now, tuho.game.t0) * 120) + 'px'; }
  }
  function thLoop() {
    if (thRaf) return;
    const loop = () => { thRaf = 0; thTick(Date.now()); if (thPot) thRaf = bbRafF(loop); };
    thRaf = bbRafF(loop);
  }
  function thBoxDraw(now) {
    const g = tuho.game, put = '<button type="button" data-tuho="start">🏺 항아리 놓기</button>';
    let html = '';
    if (g) {
      const p = G?.st?.pos, w = p ? thWind(p.x, p.z) : [0, 0], d = [g.pot.ez, -g.pot.ex], cw = -d[1] * w[0] + d[0] * w[1], hw = -(d[0] * w[0] + d[1] * w[1]);
      html = `<b>🏹 ${g.pts}점</b> <small>남은 화살 ${g.left}개</small><span class="m"><i style="width:0px"></i></span>`
        + `<div><small>바람 ${cw >= 0 ? '→' : '←'} ${Math.abs(cw).toFixed(1)} m/s, ${hw >= 0 ? '맞바람' : '뒷바람'} ${Math.abs(hw).toFixed(1)} m/s</small></div>`
        + (thNote ? `<div><small>${thNote}</small></div>` : '') + '<button type="button" data-tuho="throw">🏹 던지기</button><button type="button" data-tuho="quit">그만하기</button>';
    } else if (thMsg && now < thMsgT) html = thMsg + (thSite ? put : '');
    else if (thSite) html = `<b>🏺 투호</b><div><small>항아리에 화살 ${ARROWS}개를 던져요. 힘 막대가 알맞을 때 던지고, 바람이 불면 바람 부는 쪽 반대로 조금 겨눠요. ${TH_GOAL}점 넘기기</small></div>` + put;
    if (html !== thSig) { thSig = html; showCard(thBox, html); }
    if (html) {
      const on = TH_SIDE.map(([id, y]) => { const e = D.getElementById?.('journey-' + id); return e?.classList?.contains?.('on') ? (parseInt(e.style?.bottom, 10) || y) : null; }).filter(y => y !== null);
      const b = [300, 410, 520, 630, 740, 850, 970].find(y => on.every(o => Math.abs(o - y) >= 110)) ?? 300;
      if (b !== thBottom) { thBottom = b; thBox.style.bottom = b + 'px'; }
    }
    thBox.classList[html ? 'add' : 'remove']('on');
  }
  function thQuit(msg, now = Date.now()) {
    if (!tuho.clear()) return false;
    thPot = null; thArrows = []; thDrop(); thNote = ''; thMsg = msg || null; thMsgT = now + 4000; thBoxDraw(now);
    return true;
  }
  function checkTuho(x, z, now = Date.now()) {
    const st = G?.st; let rd = null; try { rd = trafficNow()?.riding || null; } catch {}
    const onFoot = !!st && (st.mode === 'walk' || st.mode === 'run') && !rd && toastLevel !== 'off';
    const hr = clockNow(now), wx = bbWx(), wet = wx === 'rain' || wx === 'snow', c = onFoot ? core.cityAt(x, z) : null;
    thSite = null;
    if (c && hr >= TH_DAY_H[0] && hr < TH_DAY_H[1] && !wet) { let bd = TH_R; for (const t of c.spots) { if (t.kind !== 'l') continue; const d = Math.hypot(t.x - x, t.z - z); if (d < bd) { bd = d; thSite = t; } } }
    const g = tuho.game;
    if (g) {
      if (!onFoot || !c || c.id !== g.city) thQuit('', now);
      else if (wet) thQuit('<b>🌧️ 비가 와서 투호를 접었어요</b>', now);
      else if (Math.hypot(x - g.pot.x, z - g.pot.z) > LEAVE_M) thQuit('<b>🏺 항아리를 두고 떠났어요</b>', now);
    }
    thBoxDraw(now);
    return thSite;
  }
  function tuhoAct(act, now = Date.now()) {
    const p = G?.st?.pos;
    if (act === 'quit') return thQuit('', now);
    if (act === 'start') {
      if (!thSite || !p || tuho.game) return null;
      const at = thFind(p.x, p.z); if (!at) { thMsg = '<b>🏺 앞에 평평한 땅이 없어요</b><div><small>차도,물,지붕 밑이 아닌 마당 쪽을 보세요</small></div>'; thMsgT = now + 4000; thSig = ''; thBoxDraw(now); return null; }
      const g = tuho.start(thSite.city, at, thDir(), now); if (!g) return null;
      thPot = g.pot; thArrows = []; thMsg = null; thNote = ''; thV = 0; thP = null; thDrop(); thDraw(now); thLoop(); thBoxDraw(now);
      return g;
    }
    if (act !== 'throw' || !tuho.game || !p) return null;
    const g = tuho.game, d = thDir(), dist = Math.hypot(g.pot.x - p.x, g.pot.z - p.z), ang = Math.abs(Math.atan2(d[0] * (g.pot.z - p.z) - d[1] * (g.pot.x - p.x), d[0] * (g.pot.x - p.x) + d[1] * (g.pot.z - p.z))) * 180 / Math.PI;
    const why = thV > .5 ? '멈춰 서서 던지세요' : dist < 1.5 ? '조금 물러서세요' : dist > 6 ? '항아리에 다가가세요' : ang > AIM_MAX ? '항아리 쪽을 보세요' : '';
    if (why) { thNote = why; thSig = ''; thBoxDraw(now); return { why }; }
    const hy = ctGround(p.x, p.z) + HAND_H, r = tuho.throw([p.x + d[0] * .3, hy, p.z + d[1] * .3], d, thWind(p.x, p.z), now);
    thArrows.push({ r, t: now });
    thNote = r.hit === 'ear' ? '🎯 귀에 들어갔어요! +2' : r.hit ? '🏺 들어갔어요! +1' : r.short ? '짧았어요'
      : `${r.long >= 0 ? '길었어요' : '짧았어요'} ${Math.round(Math.abs(r.long) * 100)} cm, ${r.side >= 0 ? '오른쪽' : '왼쪽'} ${Math.round(Math.abs(r.side) * 100)} cm`;
    if (r.end) {
      const e = r.end, cn = CITY_NAME[e.city] || e.city;
      if (e.goal?.first) { toast?.(`🏺 ${cn} 투호 ${e.pts}점 +${TH_XP} XP`); try { reward?.(TH_XP, 0); } catch {} }
      thMsg = `<b>🏺 ${e.pts}점</b><div><small>${thNote}</small></div>` + (e.rec ? '<div><small>이 도시 가장 높은 점수</small></div>' : ''); thMsgT = now + 8000; thNote = '';
      thRestT = now + TH_REST_S * 1000; save();
    }
    thSig = ''; thDraw(now); thLoop(); thBoxDraw(now);
    return r;
  }
  function tuhoCard() {
    const C = tuho.saved.cities, K = Object.keys(C), got = tuho.cities().length;
    return {
      got: got >= 6, title: `${got >= 6 ? '🏆' : '🏺'} 투호 (도시 ${got}곳)`,
      desc: (K.length ? K.map(k => `<span>${CITY_NAME[k] || k}</span> <small>${C[k].s}점</small>`).join(SEP) + '<br>' : '')
        + `<small><span>낮에 지방 도시 명소 마당에서 항아리를 놓고 던져요</span> <span>(화살 ${ARROWS}개로 ${TH_GOAL}점 넘기면 도시 도장, 귀는 2점)</span></small>`,
    };
  }
  // 별똥별 보기(meteor-core.js): 밤하늘이 보일 때(night-sky skyAmount amt > 0: 밤, 비,눈 아님, 짙게 흐리지 않음) 걸으면 오른쪽 칸(바람개비,투호 칸처럼
  // 떠 있는 오른쪽 칸들을 비켜 섬)에 지금 여기서 한 시간에 보일 수(실제 날짜,시각,자리: 유성우 활동, 복사점 고도, 빛 공해, 연무, 달). '하늘 보기'를 누르고
  // 서 있으면 그 수대로(포아송, 500 ms 마다) 별똥별이 지나가고, WISH_S 초 안에 '소원 빌기'. 별똥별은 보는 쪽 하늘(카메라 앞, 위로 12~75도: 놀이용으로
  // 보이는 쪽에 둠, 실제는 온 하늘)에서 복사점 반대쪽으로 날아가는 가는 띠(메시 1개, 그리기 1번, 지나가는 1초 남짓만 메시와 프레임).
  // 걷거나 차를 타거나 하늘이 안 보이면 그만 봄
  const MT_SIDE = [['skip', 220], ['errand', 300], ['pinwheel', 300], ['tuho', 300], ['jegi', 380], ['picnic', 500], ['fire', 500], ['bubble', 620], ['echo', 740], ['boat', 860]];
  const meteors = createMeteors(core.saved), mtBox = D.createElement('div'), mtSrc = lightSources(CITY_DATA.cities, toXZ, core.cities), mtLL = llOf(toXZ);
  mtBox.id = 'journey-meteor';
  const mtcss = D.createElement('style');
  mtcss.textContent = '#journey-meteor{position:fixed;right:16px;bottom:300px;z-index:39;max-width:min(250px,72vw);padding:8px 12px;border-radius:10px;background:rgba(14,18,40,.88);color:#fff;font-size:13px;line-height:1.5;opacity:0;transform:translateY(8px);transition:opacity .25s,transform .25s;pointer-events:none}'
    + '#journey-meteor.on{opacity:1;transform:none;pointer-events:auto}#journey-meteor button{margin:6px 6px 0 0;padding:3px 10px;border:0;border-radius:8px;background:#5a64c8;color:#fff;font-size:12px;cursor:pointer}'
    + '#journey-meteor button[data-meteor="wish"]{background:#f2c230;color:#222;font-weight:700}';
  D.head?.appendChild?.(mtcss); D.body?.appendChild?.(mtBox);
  let mtBottom = 300, mtOk = false, mtRate = null, mtSig = '', mtMsg = null, mtMsgT = 0, mtLast = 0, mtP = null, mtMesh = null, mtRaf = 0;
  mtBox.addEventListener?.('click', e => { const b = e?.target?.closest?.('[data-meteor]') || (e?.target?.dataset?.meteor ? e.target : null); if (b) meteorAct(b.dataset?.meteor); });
  const mtOvc = () => { try { const s = G.scene.children.find(o => o.material?.uniforms?.uOvc); return s ? s.material.uniforms.uOvc.value : 0; } catch { return 0; } };
  // 지금 여기 하늘: { amt(night-sky), rate(hourlyRate), lp }
  // weather read guarded like the other checks (a throwing weather getter must not fail the meteor check: tests/journey-game-shape)
  function mtSky(x, z, now) {
    let wx = null; try { wx = G?.weather?.mode ?? null; } catch {}
    const sk = skyAmount({ tod: G?.env?.tod, weather: wx, ovc: mtOvc(), x, z, sources: mtSrc });
    if (!(sk.amt > 0)) return { amt: 0, rate: null };
    const [la, lo] = mtLL(x, z), lp = lightPollution(x, z, mtSrc);
    return { amt: sk.amt, lp, rate: hourlyRate(now, la, lo, limitMag(now, lo, lp, wx === 'haze')) };
  }
  function mtDrop() {
    if (mtRaf) globalThis.cancelAnimationFrame?.(mtRaf); mtRaf = 0;
    if (!mtMesh) return;
    G?.scene?.remove?.(mtMesh); mtMesh.geometry?.dispose?.(); mtMesh.material?.dispose?.(); mtMesh = null;
  }
  // 별똥별 띠: 카메라에서 MT_D m 하늘 공 위, 머리 P0 + v tan(L s), 꼬리는 머리 뒤 L/2, 꼬리 검정(더하기 섞기라 안 보임) 머리 흰빛
  const MT_D = 2500, RAD_M = Math.PI / 180;
  function mtDraw(m, now = Date.now()) {
    const T = G?.THREE, cam = G?.camera; if (!T || !G?.scene || !cam?.matrixWorld) return false;
    const e = cam.matrixWorld.elements, cp = [e[12], e[13], e[14]], f = [-e[8], -e[9], -e[10]], fa = Math.atan2(f[0], -f[2]) / RAD_M, fe = Math.asin(Math.max(-1, Math.min(1, f[1]))) / RAD_M;
    if (!m.geo) {
      const az = fa + (m.dir[0] - .5) * 40, el = Math.max(12, Math.min(75, fe + 8 + m.dir[1] * 14)), P = skyVec(az, el);
      const R = m.rad ? skyVec(m.rad.az, m.rad.alt) : null; let v;
      if (R) { const d = P[0] * R[0] + P[1] * R[1] + P[2] * R[2]; v = [P[0] - R[0] * d, P[1] - R[1] * d, P[2] - R[2] * d]; }
      else { const b = [m.dir[2] - .5, -1, m.dir[0] - .5], d = b[0] * P[0] + b[1] * P[1] + b[2] * P[2]; v = [b[0] - P[0] * d, b[1] - P[1] * d, b[2] - P[2] * d]; }
      const n = Math.hypot(...v) || 1; m.geo = { P, v: v.map(c => c / n), L: (8 + m.dir[2] * 14) * RAD_M, dur: 350 + m.dir[2] * 300 };
    }
    const g = m.geo, s = Math.min(1, (now - m.t) / g.dur), fade = Math.max(0, 1 - Math.max(0, now - m.t - g.dur) / 250);
    if (fade <= 0) return false;
    const pt = th => { const q = [g.P[0] + g.v[0] * Math.tan(th), g.P[1] + g.v[1] * Math.tan(th), g.P[2] + g.v[2] * Math.tan(th)], n = Math.hypot(...q); return q.map((c, i) => cp[i] + c / n * MT_D); };
    const hd = pt(g.L * s), tl = pt(g.L * s - g.L * .5 * Math.min(1, s * 2)), sd = [g.v[1] * f[2] - g.v[2] * f[1], g.v[2] * f[0] - g.v[0] * f[2], g.v[0] * f[1] - g.v[1] * f[0]], sn = Math.hypot(...sd) || 1, w = MT_D * .0022;
    const pos = [...tl, ...hd.map((c, i) => c + sd[i] / sn * w), ...hd.map((c, i) => c - sd[i] / sn * w)];
    if (!mtMesh) {
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(9), 3)); geo.setAttribute('color', new T.Float32BufferAttribute([0, 0, 0, 1, 1, 1, 1, 1, 1], 3));
      mtMesh = new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false, side: T.DoubleSide }));
      mtMesh.name = 'journey-meteor'; mtMesh.frustumCulled = false; mtMesh.renderOrder = 2; G.scene.add(mtMesh);
    }
    const pa = mtMesh.geometry.attributes.position; pa.array.set(pos); pa.needsUpdate = true; mtMesh.material.opacity = fade;
    return true;
  }
  function mtLoop(m) {
    if (mtRaf) globalThis.cancelAnimationFrame?.(mtRaf);
    const loop = () => { mtRaf = 0; if (mtDraw(m, Date.now())) mtRaf = bbRafF(loop); else mtDrop(); };
    mtRaf = bbRafF(loop);
  }
  function mtBoxDraw(now) {
    const w = meteors.watch, r = mtRate, top = r ? r.parts.filter(p => p.id !== 'SPO' && p.hr >= .5).sort((a, b) => b.hr - a.hr)[0] : null;
    const per = r ? (r.total >= 10 ? `한 시간에 약 ${Math.round(r.total)}개` : r.total >= 1 ? `한 시간에 ${r.total.toFixed(1)}개쯤` : '한 시간에 1개도 어려워요') : '';
    const here = r ? (r.total >= 10 ? `지금 여기서 한 시간에 약 ${Math.round(r.total)}개` : r.total >= 1 ? `지금 여기서 한 시간에 ${r.total.toFixed(1)}개쯤` : '지금 여기서는 한 시간에 1개도 어려워요') : '';
    let html = '';
    if (w) {
      const live = w.cur && !w.cur.wished && now - w.cur.t <= WISH_S * 1000;
      html = `<b>🌠 본 별똥별 ${w.seen}개, 소원 ${w.wishes}개</b>` + (r ? `<div><small>${per}</small>${top ? ` <small>${top.name}</small>` : ''}</div>` : '')
        + (live ? '<button type="button" data-meteor="wish">🌠 소원 빌기!</button>' : '<div><small>하늘을 보고 있어요. 별똥별이 지나가면 얼른 소원을 비세요</small></div>')
        + (mtMsg && now < mtMsgT ? `<div>${mtMsg}</div>` : '') + '<button type="button" data-meteor="stop">그만 보기</button>';
    } else if (mtMsg && now < mtMsgT) html = mtMsg;
    else if (mtOk && r) html = `<b>🌠 별똥별 보기</b><div><small>${here}</small>${top ? ` <small>${top.name}</small>` : ''}</div><div><small>도시 불빛에서 멀수록, 달이 없을수록 많아요</small></div><button type="button" data-meteor="watch">🌌 하늘 보기</button>`;
    if (html !== mtSig) { mtSig = html; showCard(mtBox, html); }
    if (html) {
      const on = MT_SIDE.map(([id, y]) => { const el = D.getElementById?.('journey-' + id); return el?.classList?.contains?.('on') ? (parseInt(el.style?.bottom, 10) || y) : null; }).filter(y => y !== null);
      const b = [300, 410, 520, 630, 740, 850, 970].find(y => on.every(o => Math.abs(o - y) >= 110)) ?? 300;
      if (b !== mtBottom) { mtBottom = b; mtBox.style.bottom = b + 'px'; }
    }
    mtBox.classList[html ? 'add' : 'remove']('on');
  }
  function mtStop(msg, now = Date.now()) {
    const w = meteors.stop(); mtDrop(); mtP = null; if (!w) return null;
    mtMsg = msg || `<b>🌠 별똥별 ${w.seen}개, 소원 ${w.wishes}개</b>`; mtMsgT = now + 5000; save(); mtBoxDraw(now);
    return w;
  }
  function checkMeteor(x, z, now = Date.now()) {
    const st = G?.st; let rd = null; try { rd = trafficNow()?.riding || null; } catch {}
    const onFoot = !!st && (st.mode === 'walk' || st.mode === 'run') && !rd && toastLevel !== 'off';
    const sk = onFoot ? mtSky(x, z, now) : { amt: 0, rate: null };
    mtOk = sk.amt > 0; mtRate = sk.rate;
    const w = meteors.watch;
    if (w) {
      const moved = mtP && Math.hypot(x - mtP[0], z - mtP[1]) > MT_STILL_M;
      if (!onFoot) { mtStop('', now); mtMsg = null; }
      else if (!mtOk) mtStop('<b>🌠 하늘이 안 보여요</b>', now);
      else if (moved) mtStop('', now);
      else {
        const dt = Math.min(1, Math.max(0, (now - mtLast) / 1000)), m = meteors.step(dt, mtRate, now);
        if (m) { const p = mtRate.parts.find(q => q.id === m.id); m.rad = p && p.id !== 'SPO' ? { az: p.az, alt: p.alt } : null; mtDrop(); mtDraw(m, now); mtLoop(m); }
      }
    }
    mtLast = now; if (meteors.watch && !mtP) mtP = [x, z];
    mtBoxDraw(now);
    return mtOk;
  }
  function meteorAct(act, now = Date.now()) {
    const p = G?.st?.pos;
    if (act === 'stop') return mtStop('', now);
    if (act === 'watch') { if (!mtOk || !p || meteors.watch) return null; const w = meteors.start(now); mtMsg = null; mtLast = now; mtP = [p.x, p.z]; mtBoxDraw(now); return w; }
    if (act !== 'wish') return null;
    const r = meteors.wish(now); if (!r.ok) return r;
    if (r.first) { toast?.(`🌠 처음으로 별똥별에 소원을 빌었어요 +${MT_FIRST_XP} XP`); try { reward?.(MT_FIRST_XP, 0); } catch {} }
    if (r.shower) { toast?.(`🌠 ${r.name} ${r.shower.slice(3)} 소원 +${MT_SHOWER_XP} XP`); try { reward?.(MT_SHOWER_XP, 0); } catch {} }
    mtMsg = '<small>소원을 빌었어요 ✨</small>'; mtMsgT = now + 2500; save(); mtBoxDraw(now);
    return r;
  }
  function meteorCard() {
    const S = meteors.saved, K = Object.keys(S.showers).sort(), nm = Object.fromEntries(MT_SHOWERS.map(s => [s[0], s[1]]));
    return {
      got: K.length >= 3, title: `${K.length >= 3 ? '🏆' : '🌠'} 별똥별 소원 (${S.wishes}개)`,
      desc: (K.length ? K.map(k => `<span>${nm[k.slice(0, 3)] || k} ${k.slice(3)}</span> <small>${S.showers[k]}개</small>`).join(SEP) + '<br>' : '')
        + '<small><span>맑은 밤 도시 불빛에서 먼 곳에서 하늘을 보세요</span> <span>(유성우 극대: 쌍둥이자리 12월 14일, 페르세우스자리 8월 12일, 사분의자리 1월 4일 무렵)</span></small>',
    };
  }
  // 범종 치기(bell-core.js): 절(world-static heroLandmarks 의 'OO사', bell-core 에 구운 표: 네트워크 없음) BELL_R m 안을 예불 때(실제 한국 시각: 새벽 28번,
  // 저녁 33번) 걸으면 오른쪽 칸(별똥별 칸처럼 떠 있는 칸을 비켜 섬). '종 치기'로 한 번씩 침: 앞 타종 뒤 맥놀이(약 3초)가 두 번 지나야 치고, 소리가
  // 잦아드는 골에 치면 맑은 울림. 칸의 막대는 지금 울림 세기(치는 동안만 프레임 고리). 소리 설정이 켜져 있으면 두 고유음(64.06, 64.38 Hz: 맥놀이)과
  // 윗소리(168 Hz 둘레, 더 높은 둘은 추정)로 종소리. 다 치면 그 절 처음 한 번 BELL_XP. 절에서 멀어지거나 차를 타거나 예불이 끝나면 그만
  const bells = createBells(core.saved), blBox = D.createElement('div');
  blBox.id = 'journey-bell';
  const blcss = D.createElement('style');
  blcss.textContent = '#journey-bell{position:fixed;right:16px;bottom:300px;z-index:39;max-width:min(250px,72vw);padding:8px 12px;border-radius:10px;background:rgba(56,38,18,.88);color:#fff;font-size:13px;line-height:1.5;opacity:0;transform:translateY(8px);transition:opacity .25s,transform .25s;pointer-events:none}'
    + '#journey-bell.on{opacity:1;transform:none;pointer-events:auto}#journey-bell button{margin:6px 6px 0 0;padding:3px 10px;border:0;border-radius:8px;background:#a8742c;color:#fff;font-size:12px;cursor:pointer}'
    + '#journey-bell button[data-bell="strike"]{background:#e0b04a;color:#2a1a08;font-weight:700}#journey-bell .bl-bar{height:6px;margin-top:4px;border-radius:3px;background:rgba(255,255,255,.15)}#journey-bell .bl-bar i{display:block;height:100%;border-radius:3px;background:#f3d27a}';
  D.head?.appendChild?.(blcss); D.body?.appendChild?.(blBox);
  let blSites = null, blT = null, blSvc = null, blSig = '', blMsg = null, blMsgT = 0, blBottom = 300, blRaf = 0;
  blBox.addEventListener?.('click', e => { const b = e?.target?.closest?.('[data-bell]') || (e?.target?.dataset?.bell ? e.target : null); if (b) bellAct(b.dataset?.bell); });
  function blDraw(now = Date.now()) {
    const r = bells.ring; let html = '';
    if (r) {
      const w = Math.min(100, Math.round(hum(r.ts, now) * 40) * 5);
      html = `<b>🔔 ${r.temple.name} ${r.svc.name} ${r.ts.length}/${r.svc.n}번</b><div><small>맑은 울림 ${r.good}번</small></div><div class="bl-bar"><i style="width:${w}%"></i></div>`
        + '<div><small>울림이 잦아드는 때에 치세요</small></div>' + (blMsg && now < blMsgT ? `<div>${blMsg}</div>` : '')
        + '<button type="button" data-bell="strike">🔔 종 치기</button><button type="button" data-bell="stop">그만</button>';
    } else if (blMsg && now < blMsgT) html = blMsg;
    else if (blT && blSvc) html = `<b>🔔 ${blT.name} ${blSvc.name} 범종</b><div><small>${blSvc.n}번 칩니다. 맥놀이(울림이 커졌다 잦아듦)가 잦아들 때 치면 맑게 울려요</small></div><button type="button" data-bell="strike">🔔 종 치기</button>`;
    if (html !== blSig) { blSig = html; showCard(blBox, html); }
    if (html) {
      const on = [...MT_SIDE, ['meteor', 300]].map(([id, y]) => { const el = D.getElementById?.('journey-' + id); return el?.classList?.contains?.('on') ? (parseInt(el.style?.bottom, 10) || y) : null; }).filter(y => y !== null);
      const b = [300, 410, 520, 630, 740, 850, 970].find(y => on.every(o => Math.abs(o - y) >= 110)) ?? 300;
      if (b !== blBottom) { blBottom = b; blBox.style.bottom = b + 'px'; }
    }
    blBox.classList[html ? 'add' : 'remove']('on');
  }
  function blLoop() {
    if (blRaf) return;
    const loop = () => { blRaf = 0; if (!bells.ring) return; blDraw(Date.now()); blRaf = bbRafF(loop); };
    blRaf = bbRafF(loop);
  }
  const blLoopStop = () => { if (blRaf) globalThis.cancelAnimationFrame?.(blRaf); blRaf = 0; };
  function blSound() {
    if (!pdSndOn() || D?.hidden) return;
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    let ctx = null; try { ctx = globalThis.__koopAC ||= AC ? new AC() : null; } catch {} if (!ctx?.createOscillator) return;
    if (ctx.state === 'suspended') { try { ctx.resume?.()?.catch?.(() => {}); } catch {} }
    if (globalThis.__koopSfx?.cue?.('temple_bell', .7, undefined, undefined, { own: true })) return; // 녹음 범종(public/sfx), 없으면 아래 고유음 합성
    const t = (ctx.currentTime || 0) + .02;
    // [진동수, 세기, 울림 시간 상수 초]: 두 고유음(맥놀이), 168 Hz 둘레, 더 높은 둘(추정, 작은 스피커에서도 들리게)은 빨리 잦아듦
    try {
      for (const [f, a, k] of [[BL_MODES[0], .16, BL_TAU], [BL_MODES[1], .16, BL_TAU], [168.5, .1, BL_TAU / 2], [233, .06, BL_TAU / 5], [351, .04, BL_TAU / 8]]) {
        const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + .015); g.gain.setTargetAtTime(0, t + .02, k);
        o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + k * 3); o.onended = () => { try { o.disconnect(); g.disconnect(); } catch {} };
      }
    } catch {}
  }
  function blStop(msg, now = Date.now()) {
    const r = bells.stop(); blLoopStop(); if (!r) return null;
    blMsg = msg || (r.ts.length ? `<b>🔔 ${r.temple.name} 범종 ${r.ts.length}번, 맑은 울림 ${r.good}번</b>` : null); blMsgT = now + 5000; blDraw(now);
    return r;
  }
  function checkBell(x, z, now = Date.now()) {
    const st = G?.st; let rd = null; try { rd = trafficNow()?.riding || null; } catch {}
    const onFoot = !!st && (st.mode === 'walk' || st.mode === 'run') && !rd && toastLevel !== 'off';
    const t = onFoot ? templeAt(blSites ||= templeTable(toXZ), x, z) : null, svc = t ? serviceAt(now) : null;
    blT = svc ? t : null; blSvc = svc;
    const r = bells.ring;
    if (r && (!blT || blT.id !== r.temple.id || svc.name !== r.svc.name)) blStop(onFoot && t && !svc ? `<b>🔔 ${r.svc.name}이 끝났어요</b>` : '', now);
    blDraw(now);
    return !!blT;
  }
  function bellAct(act, now = Date.now()) {
    if (act === 'stop') return blStop('', now);
    if (act !== 'strike') return null;
    if (!bells.ring) { if (!blT || !blSvc) return null; bells.start(blT, blSvc); blMsg = null; }
    const r = bells.ring, s = bells.strike(now);
    if (!s.ok) { blMsg = '<small>아직 울림이 커요. 맥놀이가 두 번 지나고 잦아들 때 치세요</small>'; blMsgT = now + 1500; blDraw(now); return s; }
    blSound();
    blMsg = s.good ? '<small>맑은 울림 🔔</small>' : '<small>울림이 겹쳤어요. 잦아들 때 치세요</small>'; blMsgT = now + 1800;
    if (s.done) {
      const t = r.temple, svc = r.svc; bells.stop(); blLoopStop();
      blMsg = `<b>🔔 ${t.name} ${svc.name} 범종 ${svc.n}번을 다 쳤어요</b><div><small>맑은 울림 ${s.goodN}번</small></div>`; blMsgT = now + 6000;
      if (s.first) { toast?.(`🪷 ${t.name} ${svc.name} 범종 ${svc.n}번 +${BELL_XP} XP`); try { reward?.(BELL_XP, 0); } catch {} }
      save();
    } else blLoop();
    blDraw(now);
    return s;
  }
  function bellCard() {
    const S = bells.saved, K = Object.keys(S.temples), nm = Object.fromEntries((blSites ||= templeTable(toXZ)).map(t => [t.id, t.name]));
    return {
      got: K.length >= 3, title: `${K.length >= 3 ? '🏆' : '🔔'} 범종 치기 (${K.length}곳)`,
      desc: (K.length ? K.map(k => `<span>${nm[k] || k}</span> <small>${S.temples[k].n}번, 맑은 울림 ${S.temples[k].best}번</small>`).join(SEP) + '<br>' : '')
        + `<small><span>절에서 새벽 예불(4시 무렵) 28번, 저녁 예불(6시 무렵) 33번</span> <span>(절 ${BELL_R} m 안에서 걸을 때)</span></small>`,
    };
  }
  // 종이배(boat-core.js): 지방 도시 물가에서 걸을 때 비,눈이 안 오고 보는 쪽(카메라 앞) LAUNCH_R m 안에 물(coverAt 3)이 있으면 오른쪽 칸(아래에서 860 px,
  // 화면이 낮으면 위 160 px 띄움: 메아리 칸 740 px 위). '띄우기'로 물에 놓으면 물낯(지형 높이)을 따라 흘러가고 날씨 바람을 조금 탐. 배 1개 메시(그리기 1번),
  // 떠 있는 동안과 멈춘 뒤 REST_S 초만 메시와 프레임. 걷지 않거나 다른 도시로 가거나 배에서 300 m 넘게 멀어지면 두고 감(기록 안 함)
  const boats = createBoats(core.saved), btBox = D.createElement('div');
  btBox.id = 'journey-boat';
  const btcss = D.createElement('style');
  btcss.textContent = '#journey-boat{position:fixed;right:16px;bottom:min(860px,calc(100vh - 160px));z-index:39;max-width:min(250px,72vw);padding:8px 12px;border-radius:10px;background:rgba(28,64,78,.86);color:#fff;font-size:13px;line-height:1.5;opacity:0;transform:translateY(6px);transition:opacity .3s,transform .3s;pointer-events:none}#journey-boat.on{opacity:1;transform:none;pointer-events:auto}#journey-boat button{margin:4px 4px 0 0;padding:3px 10px;border:0;border-radius:8px;background:#4f9aa8;color:#fff;font:inherit;cursor:pointer}';
  D.head?.appendChild?.(btcss); D.body?.appendChild?.(btBox);
  let btOk = false, btCity = null, btAt = null, btDir = [0, 1], btSig = '', btMsg = null, btMsgT = 0, btMesh = null, btRaf = 0, btLast = 0, btRest = null;
  btBox.addEventListener?.('click', e => { const b = e?.target?.closest?.('[data-boat]') || (e?.target?.dataset?.boat ? e.target : null); if (b) boatAct(b.dataset?.boat); });
  const btWhy = { aground: '물가에 닿았어요', still: '고인 물에서 멈췄어요', time: '멀리 떠내려갔어요' };
  const btWater = (x, z) => { try { return G?.coverAt?.(x, z) === 3; } catch { return false; } };
  const btSurf = (x, z) => { try { return G?.heightAt?.(x, z) ?? 0; } catch { return 0; } };
  function btDrop() {
    if (btRaf) globalThis.cancelAnimationFrame?.(btRaf); btRaf = 0;
    if (!btMesh) return;
    G?.scene?.remove?.(btMesh); btMesh.geometry?.dispose?.(); btMesh.material?.dispose?.(); btMesh = null;
  }
  // 종이배 모양: 앞뒤(x)로 길이 0.24 m, 두 뱃전(위가 넓은 사다리꼴)과 가운데 세모 돛, 두 면 그림
  function btGeo(T) {
    const v = [-.12, .05, .06, .12, .05, .06, .07, 0, .03, -.12, .05, .06, .07, 0, .03, -.07, 0, .03,
      -.12, .05, -.06, -.07, 0, -.03, .07, 0, -.03, -.12, .05, -.06, .07, 0, -.03, .12, .05, -.06,
      -.07, 0, .03, .07, 0, .03, .07, 0, -.03, -.07, 0, .03, .07, 0, -.03, -.07, 0, -.03,
      -.08, .03, 0, .08, .03, 0, 0, .13, 0];
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
  }
  function btDraw(now = Date.now()) {
    const T = G?.THREE; if (!T || !G?.scene) return;
    const b = boats.boat || (btRest && now < btRest.until ? btRest.b : null);
    if (!b) { btRest = null; btDrop(); return; }
    if (!btMesh) {
      btMesh = new T.Mesh(btGeo(T), new T.MeshStandardMaterial({ color: 0xffffff, roughness: .85, side: T.DoubleSide }));
      btMesh.name = 'journey-boat'; btMesh.frustumCulled = false; btMesh.rotation.order = 'YXZ'; G.scene.add(btMesh);
    }
    btMesh.material.color.setHex(BOAT_COL[b.col] ?? 0xffffff);
    btMesh.position.set(b.x, b.y + .01, b.z);
    btMesh.rotation.set(b.roll, -b.yaw, 0);
  }
  function btTick(now = Date.now()) {
    const dt = Math.min(.25, Math.max(0, (now - btLast) / 1000)); btLast = now;
    for (const e of boats.step(dt, { water: btWater, surf: btSurf, wind: bbWind })) {
      if (e.type !== 'end') continue;
      btRest = { b: e.b, until: now + BT_REST_S * 1000 };
      if (e.goal) { toast?.(`⛵ ${CITY_NAME[e.goal.city] || e.goal.city} 종이배 ${e.goal.d} m 띄워 보내기 +${BOAT_XP} XP`); try { reward?.(BOAT_XP, 0); } catch {} }
      btMsg = `<b>⛵ ${e.d} m</b><div><small>${btWhy[e.why] || ''}</small></div>` + (e.rec ? '<div><small>이 도시 가장 멀리 간 종이배</small></div>' : '');
      btMsgT = now + 6000; save(); btBoxDraw(now);
    }
    btDraw(now);
  }
  function btLoop() {
    if (btRaf) return;
    const loop = () => { btRaf = 0; btTick(Date.now()); if (boats.boat || btRest) btRaf = bbRafF(loop); };
    btRaf = bbRafF(loop);
  }
  function btBoxDraw(now) {
    const b = boats.boat, btn = '<button type="button" data-boat="launch">⛵ 띄우기</button>';
    let html = '';
    if (b) html = `<b>⛵ 떠가는 중</b><div><small>${Math.round(b.d)} m</small></div>`;
    else if (btMsg && now < btMsgT) html = btMsg + (btOk ? btn : '');
    else if (btOk) html = `<b>⛵ 종이배</b><div><small>물을 보고 띄우면 물길을 따라 흘러가요. ${BT_GOAL} m 넘게 보내 보세요</small></div>` + btn;
    if (html !== btSig) { btSig = html; showCard(btBox, html); }
    btBox.classList[html ? 'add' : 'remove']('on');
  }
  function checkBoat(x, z, now = Date.now()) {
    const st = G?.st; let rd = null; try { rd = trafficNow()?.riding || null; } catch {}
    const onFoot = !!st && (st.mode === 'walk' || st.mode === 'run') && !rd && toastLevel !== 'off';
    const c = onFoot ? core.cityAt(x, z) : null, wx = bbWx(), yaw = st?.camYaw;
    if (Number.isFinite(yaw)) btDir = [-Math.sin(yaw), -Math.cos(yaw)];
    btCity = c; btAt = c && wx !== 'rain' && wx !== 'snow' ? findLaunch(x, z, btDir, btWater) : null; btOk = !!btAt;
    // 두고 감: 걷지 않음, 다른 도시, 배에서 300 m 넘게
    const b = boats.boat;
    if (b && (!onFoot || !c || c.id !== b.city || Math.hypot(x - b.x, z - b.z) > 300)) { boats.clear(); btRest = null; btDrop(); btMsg = null; }
    btBoxDraw(now);
    return btOk;
  }
  function boatAct(act, now = Date.now()) {
    if (act !== 'launch' || !btOk || !btAt) return null;
    const b = boats.launch(btCity.id, btAt, btSurf(btAt.x, btAt.z), btDir, now);
    if (!b) return null;
    btMsg = null; btRest = null;
    if (!btRaf) btLast = now;
    btDraw(now); btLoop(); btBoxDraw(now);
    return b;
  }
  function boatCard() {
    const C = boats.saved.cities, K = Object.keys(C).filter(k => C[k].d > 0), got = K.filter(k => C[k].t).length;
    return {
      got: got >= 6, title: `${got >= 6 ? '🏆' : '⛵'} 종이배 (도시 ${got}곳)`,
      desc: (K.length ? K.map(k => `<span>${CITY_NAME[k] || k}</span> <small>${C[k].d} m</small>`).join(SEP) + '<br>' : '')
        + `<small><span>지방 도시 개천,강,호수 물가에서 비가 안 올 때 띄워요</span> <span>(${BT_GOAL} m 넘게 보내면 도시 도장, 흐르는 물이 멀리 가요)</span></small>`,
    };
  }
  // 메아리(echo-core.js): 지방 도시에서 걸을 때 둘레보다 HILL_M 넘게 높은 데(언덕,산 위)나 숲,모래사장(coverAt 1,8, 지붕 밑 아님)이면
  // 오른쪽 칸(아래에서 740 px: 비눗방울 620 px 위). '야호'로 외치면 땅 높이(G.heightAt)와 건물 지붕(collider.roofAt)으로 둘레 반사면을 찾아
  // 메아리가 돌아오는 때(2d / 343 m/s)에 칸에 하나씩 보이고, 소리 켬이면 작아지고 둔해진 '야호'를 그 방향(왼쪽,오른쪽)에서 들려줌. 메시,프레임 없음(칸 글만, 시계 몇 개)
  const echo = createEcho(core.saved), ecBox = D.createElement('div');
  ecBox.id = 'journey-echo';
  ecBox.setAttribute?.('role', 'status');
  const eccss = D.createElement('style');
  eccss.textContent = '#journey-echo{position:fixed;right:16px;bottom:740px;z-index:39;max-width:min(260px,74vw);padding:8px 12px;border-radius:10px;background:rgba(34,56,40,.86);color:#fff;font-size:13px;line-height:1.5;opacity:0;transform:translateY(6px);transition:opacity .3s,transform .3s;pointer-events:none}#journey-echo.on{opacity:1;transform:none;pointer-events:auto}#journey-echo button{margin-top:6px;padding:3px 10px;border:0;border-radius:6px;background:#8fd19e;color:#12301a;font-weight:600;cursor:pointer}#journey-echo .ec{display:block;transition:opacity .4s}';
  D.head?.appendChild?.(eccss); D.body?.appendChild?.(ecBox);
  let ecOk = false, ecCity = null, ecSig = '', ecRun = null, ecTimers = [];
  ecBox.addEventListener?.('click', e => { const b = e?.target?.closest?.('[data-echo]') || (e?.target?.dataset?.echo ? e.target : null); if (b) echoAct(b.dataset?.echo); });
  const ecGround = (x, z) => G.heightAt?.(x, z) ?? 0;
  const ecSolid = (x, z) => { try { const r = G?.streamer?.collider?.roofAt?.(x, z, Infinity); return Number.isFinite(r) ? r : -Infinity; } catch { return -Infinity; } };
  // '야호' 소리(소리 켬일 때만): 톱니파를 모음 두 곳(포먼트) 띠 거르개로 '야' -> '호', 메아리는 작고(gain) 둔하고(lp) 그 방향(pan)
  function ecVoice(ctx, t0, gain, pan, lp) {
    const o = ctx.createOscillator(), f1 = ctx.createBiquadFilter(), f2 = ctx.createBiquadFilter(), lo = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    o.type = 'sawtooth'; f1.type = f2.type = 'bandpass'; f1.Q.value = 6; f2.Q.value = 8; lo.type = 'lowpass'; lo.frequency.value = lp;
    const F = o.frequency, A = f1.frequency, B = f2.frequency, V = g.gain;
    F.setValueAtTime(290, t0); F.linearRampToValueAtTime(410, t0 + .22); F.linearRampToValueAtTime(430, t0 + .36); F.linearRampToValueAtTime(330, t0 + .78);
    A.setValueAtTime(350, t0); A.linearRampToValueAtTime(820, t0 + .08); A.setValueAtTime(820, t0 + .3); A.linearRampToValueAtTime(520, t0 + .4);
    B.setValueAtTime(2200, t0); B.linearRampToValueAtTime(1250, t0 + .1); B.setValueAtTime(1250, t0 + .3); B.linearRampToValueAtTime(880, t0 + .4);
    V.setValueAtTime(0, t0); V.linearRampToValueAtTime(gain, t0 + .05); V.linearRampToValueAtTime(gain * .35, t0 + .28); V.linearRampToValueAtTime(gain, t0 + .36); V.linearRampToValueAtTime(0, t0 + .8);
    o.connect(f1); o.connect(f2); f1.connect(lo); f2.connect(lo); lo.connect(g);
    if (p) { p.pan.value = pan; g.connect(p); p.connect(ctx.destination); } else g.connect(ctx.destination);
    o.start(t0); o.stop(t0 + .85);
    o.onended = () => { try { for (const n of [o, f1, f2, lo, g, p]) n?.disconnect(); } catch {} };
  }
  function ecSound(echoes) {
    if (!pdSndOn() || D?.hidden) return;
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    let ctx = null; try { ctx = globalThis.__koopAC ||= AC ? new AC() : null; } catch {} if (!ctx?.createOscillator) return;
    if (ctx.state === 'suspended') { try { ctx.resume?.()?.catch?.(() => {}); } catch {} }
    // 카메라 오른쪽(matrixWorld 첫 열)으로 왼쪽,오른쪽
    let rx = 1, rz = 0; try { const e = G.camera.matrixWorld.elements, m = Math.hypot(e[0], e[2]); if (m > 0) { rx = e[0] / m; rz = e[2] / m; } } catch {}
    const t = (ctx.currentTime || 0) + .02;
    if (globalThis.__koopSfx?.cue?.('yaho', .6, undefined, undefined, { own: true })) { for (const e of echoes) globalThis.__koopSfx?.cue?.('yaho', .6 * e.gain, undefined, undefined, { own: true, delay: e.delay, pan: Math.max(-.9, Math.min(.9, e.dx * rx + e.dz * rz)), lp: Math.max(900, 5000 - e.d * 3) }); return; } // 녹음 외침과 그 메아리
    try {
      ecVoice(ctx, t, .22, 0, 6000);
      for (const e of echoes) ecVoice(ctx, t + e.delay, .22 * e.gain, Math.max(-.9, Math.min(.9, e.dx * rx + e.dz * rz)), Math.max(900, 5000 - e.d * 3));
    } catch {}
  }
  function ecClear() { for (const t of ecTimers) clearTimeout(t); ecTimers = []; ecRun = null; }
  const ecLine = e => `<span class="ec">${e.wall ? `〰 ${e.dir} 건물에서 ${e.d} m` : `〰 ${e.dir} 비탈에서 ${e.d} m`} <small>(${e.delay.toFixed(1)}초)</small></span>`;
  function ecBoxDraw(now = Date.now()) {
    let html = '';
    if (ecRun) {
      const heard = ecRun.ev.echoes.filter(e => now >= ecRun.t + e.delay * 1000), all = heard.length === ecRun.ev.echoes.length;
      html = `<b>🏔️ 야호!</b>` + heard.map(ecLine).join('');
      if (!ecRun.ev.echoes.length) html += '<div><small>메아리가 안 돌아와요: 둘레가 트였어요. 비탈이나 건물을 마주 보는 데서 외쳐 보세요</small></div>';
      else if (!all) html += '<div><small>귀 기울이는 중</small></div>';
      else html += `<div><small>가장 먼 메아리 ${ecRun.ev.far} m</small></div>` + (ecRun.ev.rec ? '<div><small>이 도시 가장 먼 메아리</small></div>' : '');
      if (all && ecOk) html += '<button type="button" data-echo="shout">🏔️ 다시 외치기</button>';
    } else if (ecOk) html = `<b>🏔️ 메아리</b><div><small>외치기 좋은 데예요. ${EC_GOAL} m 넘게 먼 메아리를 들어 보세요</small></div><button type="button" data-echo="shout">🏔️ 야호 외치기</button>`;
    if (html !== ecSig) { ecSig = html; showCard(ecBox, html); }
    ecBox.classList[html ? 'add' : 'remove']('on');
  }
  function checkEcho(x, z, now = Date.now()) {
    const st = G?.st; let rd = null; try { rd = trafficNow()?.riding || null; } catch {}
    const onFoot = !!st && (st.mode === 'walk' || st.mode === 'run') && !rd && toastLevel !== 'off';
    const c = onFoot ? core.cityAt(x, z) : null;
    let ok = false;
    if (c) {
      let cv = 0; try { cv = G?.coverAt?.(x, z) ?? 0; } catch {}
      const y = ecGround(x, z);
      ok = ecSolid(x, z) <= y + .3 && (ECHO_COVER.has(cv) || echoProminence(x, z, ecGround) >= EC_HILL);
    }
    ecCity = c; ecOk = ok;
    // 두고 감: 걷지 않음, 다른 도시, 외친 자리에서 60 m 넘게
    if (ecRun && (!onFoot || !c || c.id !== ecRun.city || Math.hypot(x - ecRun.x, z - ecRun.z) > 60)) ecClear();
    // 다 들린 지 6초가 지나면 처음 칸으로
    if (ecRun && now > ecRun.t + (ecRun.ev.echoes.reduce((m, e) => Math.max(m, e.delay), 0) + 6) * 1000) ecRun = null;
    ecBoxDraw(now);
    return ecOk;
  }
  function echoAct(act, now = Date.now()) {
    const p = G?.st?.pos; if (!p || act !== 'shout' || !ecOk || !ecCity) return null;
    // 건물 지붕은 가까운 청크(900 m)만 불러와 있으니 그 안에서만 물음
    const ev = echo.shout(ecCity.id, p.x, p.z, ecGround, (x, z) => (Math.hypot(x - p.x, z - p.z) > 900 ? -Infinity : ecSolid(x, z)), now);
    if (!ev) return null;
    ecClear();
    ecRun = { ev, t: now, x: p.x, z: p.z, city: ecCity.id };
    ecSound(ev.echoes);
    // 메아리마다 돌아오는 때에 칸을 다시 그림
    for (const e of ev.echoes) ecTimers.push(setTimeout(() => ecBoxDraw(Date.now()), e.delay * 1000 + 10));
    if (ev.goal) { toast?.(`🏔️ ${CITY_NAME[ev.goal.city] || ev.goal.city} 메아리 ${ev.goal.d} m 듣기 +${ECHO_XP} XP`); try { reward?.(ECHO_XP, 0); } catch {} }
    save(); ecBoxDraw(now);
    return ev;
  }
  function echoCard() {
    const C = echo.saved.cities, K = Object.keys(C).filter(k => C[k].d > 0), got = K.filter(k => C[k].t).length;
    return {
      got: got >= 6, title: `${got >= 6 ? '🏆' : '🏔️'} 야호 메아리 (도시 ${got}곳)`,
      desc: (K.length ? K.map(k => `<span>${CITY_NAME[k] || k}</span> <small>${C[k].d} m</small>`).join(SEP) + '<br>' : '')
        + `<small><span>지방 도시 언덕,산 위나 숲,모래사장에서 외쳐요</span> <span>(${EC_GOAL} m 넘게 먼 메아리면 도시 도장)</span></small>`,
    };
  }
  // 퀘스트 창 '전국 도시' 탭: 교통 패스 카드(6칸, 받은 칸에 노선 번호)
  function passCard() {
    const p = pass.progress();
    return {
      got: p.done, title: `${p.done ? '🏆' : '🚌'} 지역 교통 패스 (${Math.min(p.got, PASS_GOAL)}/${PASS_GOAL})`,
      desc: pass.items().map(i => `${i.got ? '✅' : '⬜'} <span>${CITY_NAME[i.city] || i.city}</span>${i.no ? ` <span>🚌 ${i.no}</span>` : ''}`).join(SEP)
        + `<br>광역시에서 정류장에 선 버스 옆에서 B 키로 타고 300 m쯤 가면 도장, ${PASS_GOAL}곳이면 완성`,
    };
  }
  // 오일장(market-core.js, 데이터는 뉴스 앱과 같은 korea.json o5): 장날이면 가까이 왔을 때 알림 한 번(하루에 장마다),
  // 장 서는 시각(mkt.h)에 장 자리 700 m 안이면 가장 가까운 도로 양쪽 가장자리에 노점 10칸. 멀어지거나 장이 끝나면 치움
  // 업적(장 구경, 축제 구경) 기록 칸: 저장된 값이 물건이 아니면 새로
  const VISIT_M = 400, savedObj = k => (core.saved[k] && typeof core.saved[k] === 'object' && !Array.isArray(core.saved[k]) ? core.saved[k] : (core.saved[k] = {}));
  const market = createMarketCore(MARKET_DATA, toXZ), mkSeen = new Set();
  const marketCity = m => core.cities[MARKET_DATA.cityIndices[m.i]];
  let stalls = null;
  const dsTxt = m => m.ds.map(d => d || 10).join(',');
  // public/fivedays 가 전국 오일장을 실제 노점으로 세운다: 거기 있는 장은 상자 노점 대신 그 자리를 쓰고, 20곳 목록에 없는 읍면 장날도 같은 알림과 흥정을 쓴다
  const fiveDays = () => G?.scene?.userData?.fiveDays;
  const marketNear = (x, z, now) => {
    const m = market.nearToday(x, z, now), far = fiveDays()?.today(x, z, kstDay(now).d, m ? Math.min(1200, Math.hypot(m.x - x, m.z - z) + 300) : 1200);
    return far ? { name: far.name, sd: far.sido, x: far.x, z: far.z, ds: far.days, visit: marketVisitKey(m, far) } : m;
  };
  // 노점 모양과 자리, 살 것: props-ext/market-day-stalls.js (거리 노점과 같은 틀 하나, 그리기 2번)
  const standUp = (key, list, road) => {
    const h = { gone: false, off: null };
    h.ready = import('../props-ext/market-day-stalls.js').then(m => { if (!h.gone) h.off = m.standUp(G, key, list, road); return h; }).catch(e => { console.warn('[stalls]', e); return h; });
    return h;
  };
  const takeDown = h => { h.gone = true; h.off?.(); h.off = null; };
  function dropStalls() {
    if (!stalls) return;
    // The streamed five-day market owns its display. Only remove our fallback.
    if (stalls.up) takeDown(stalls.up);
    stalls = null;
  }
  function buildStalls(m, road) {
    const spots = market.layoutFit(road), n = spots.length;
    // 콘솔 확인용 노점 위치(위도, 경도): (await __game.loadCities()).stalls.at
    stalls = { m, up: standUp('market-day', spots, road), n, road: { x: road.x, z: road.z, w: road.w }, at: spots.map(([x, z]) => [x, z]) };
  }
  function marketVisit(m, x, z, now) {
    if (!m || !market.open(now) || !(Math.hypot(m.x - x, m.z - z) < VISIT_M)) return null;
    return m.visit === undefined ? m.name : m.visit;
  }
  function checkMarket(x, z, now = Date.now()) {
    const m = marketNear(x, z, now), K = kstDay(now), H = market.hours;
    if (m && !mkSeen.has(m.name + K.key)) {
      mkSeen.add(m.name + K.key);
      toast?.(`🧺 오늘은 ${m.name} 장날 (${dsTxt(m)}일장, ${H[0]}~${H[1]}시, 추정)`);
    }
    // 업적용 장 구경 기록(알림 없이): 장 서는 시간에 장터 VISIT_M 안
    const key = marketVisit(m, x, z, now);
    if (key) {
      const v = savedObj('mktv');
      if (!marketVisited(v, key)) { v[key] = K.key; save(); }
    }
    if (stalls && (!market.isDay(stalls.m, now) || !market.open(now) || Math.hypot(stalls.m.x - x, stalls.m.z - z) > DROP_R)) dropStalls();
    const real = m && fiveDays()?.open(m.name);
    if (real) {
      if (stalls?.at !== real || stalls.m.name !== m.name) {
        dropStalls();
        stalls = { m, n: real.length, at: real };
      }
      return m;
    }
    if (fiveDays()) { dropStalls(); return m; } // 실제 노점 자료가 있으면 상자 노점은 세우지 않음
    if (!stalls && m && market.open(now) && Math.hypot(m.x - x, m.z - z) < PROP_R && G?.THREE && G?.scene) {
      // 넓은 장 길 먼저(market-core pickRoad), 없으면 근처 길이 충분히 불러와진 뒤(MIN_SEGS)에만 가장 가까운 길: 순간이동 직후
      // 청크가 덜 들어온 때 골목을 잡아 굳히지 않게. roadSegsAround 가 없는 streamer 는 예전처럼 가장 가까운 길
      let segs = null; try { segs = G.streamer?.roadSegsAround?.(m.x, m.z, MK_PICK_R, 5) || null; } catch {}
      let road = segs ? market.pickRoad(segs, m.x, m.z) : null;
      if (!road && (!segs || segs.length >= MK_MIN_SEGS)) road = G.streamer?.nearestRoad?.(m.x, m.z, 250);
      if (road) buildStalls(m, road);
    }
    return m;
  }
  // 장날 흥정(haggle-core.js): 장 서는 시간에 노점(stalls.at) HAGGLE_R 안을 걸을 때(운전 중 아님) Shift+H 로 흥정 한 장면.
  // 알림은 장마다 하루 한 번. 키는 노점 가까이 있을 때만 잡음(평소 H 는 키 막대 숨기기). 돈은 오가지 않음, 장마다 처음 한 번 XP
  const haggle = createHaggle(core.saved), hgSeen = new Set();
  let hgOn = false;
  const hgAt = (x, z, now) => (stalls && G?.st?.mode !== 'drive' && market.open(now) && market.isDay(stalls.m, now) && nearStall(stalls.at, x, z) != null ? stalls.m : null);
  const hgKd = e => {
    if (!keyIs(GUIDE_KEYS.haggle, e)) return;
    if (G?.st?.mode === 'drive') return;
    const ae = D.activeElement; if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName || '')) return;
    e.preventDefault?.(); e.stopImmediatePropagation?.();
    if (!e.repeat) haggleNow();
  };
  function checkHaggle(x, z, now = Date.now()) {
    const m = hgAt(x, z, now), K = kstDay(now);
    if (m && !hgSeen.has(m.name + K.key)) { hgSeen.add(m.name + K.key); toast?.(`🧺 ${m.name} 노점: Shift+H 로 흥정해 보기`); }
    if (!!m !== hgOn) { hgOn = !!m; globalThis[hgOn ? 'addEventListener' : 'removeEventListener']?.('keydown', hgKd, true); }
    return m;
  }
  // 내가 묻는 말, 상인의 대답(1.2 s 뒤), 깎은 값(2.4 s 뒤). 돈은 그대로(보여 주기만)
  function haggleNow(x = G?.st?.pos?.x, z = G?.st?.pos?.z, now = Date.now()) {
    const m = Number.isFinite(x) ? hgAt(x, z, now) : null;
    if (!m) { toast?.('🤝 흥정은 장날 노점 가까이에서 걸을 때 Shift+H'); return null; }
    const ev = haggle.haggle(m.name, kstDay(now).key);
    if (ev.again) { toast?.(`🧑‍🌾 ${ev.line}`); return ev; }
    if (fiveDays()) fiveDays().bargain = { market: m.name, day: kstDay(now).key, share: ev.cut / ev.price };
    toast?.(`🙋 ${ev.ask}`);
    setTimeout(() => toast?.(`🧑‍🌾 ${ev.yes}`), 1200);
    const p = ev.price.toLocaleString(), f = ev.final.toLocaleString(), c = ev.cut.toLocaleString();
    setTimeout(() => (ev.first ? toast?.(`🤝 흥정: ${ev.icon} ${ev.name} ${p}원 > ${f}원 (${c}원 깎음) +${HAGGLE_XP} XP`) : toast?.(`🤝 흥정: ${ev.icon} ${ev.name} ${p}원 > ${f}원 (${c}원 깎음)`)), 2400);
    if (ev.first) try { reward?.(HAGGLE_XP, 0); } catch {}
    save();
    return ev;
  }
  // 마지막 흥정 한 줄(장 카드 아래)
  function hgLine() {
    const h = haggle.log[0];
    if (!h) return '';
    return `<br><small><span>🤝 최근 흥정:</span> <span>${h.m}</span> <span>${h.icon} ${h.name}</span> <span>${h.price.toLocaleString()}원 > ${h.final.toLocaleString()}원</span></small>`;
  }
  // 퀘스트 창 '전국 도시' 탭: 오늘 장 서는 곳 카드 하나, '가장 가까운 장으로'
  function marketCard(x, z, now = Date.now()) {
    const L = market.today(now), K = kstDay(now);
    const distance2 = m => (m.x - x) ** 2 + (m.z - z) ** 2;
    L.sort((a, b) => distance2(a) - distance2(b));
    const nx = L[0];
    const names = list => list.map(m => '<span>' + m.name + '</span>').join(SEP);
    const more = L.length > 4 ? '<details><summary>+' + (L.length - 4) + '</summary>' + names(L.slice(4)) + '</details>' : '';
    return {
      got: false, title: `🧺 오늘 장 서는 곳 (${K.d}일)`, haggle: hgLine(),
      desc: names(L.slice(0, 4)) + more + `<br>닷새마다 서는 장, ${market.hours[0]}~${market.hours[1]}시 (추정)`,
      go: nx && (() => teleport?.(nx.x, nx.z, nx.name)),
    };
  }
  // 지역 축제 달력(festival-core.js, 데이터는 뉴스 앱과 같은 korea.json fest, 기간 추정, 이름은 장소 + 주제):
  // 기간 안이면 그 도시 도착 배너에 한 줄, 도시 목록 밖 축제(화천, 태백, 함평)는 4 km 안에서 알림 한 번(하루에 축제마다).
  // 축제 자리 900 m 안이면 가장 가까운 도로를 가로질러 등불 줄(기둥, 등, 줄: InstancedMesh 3개, 그리기 3번), 1.3 km 밖이나 기간이 끝나면 dispose
  const fest = createFestivalCore(FEST_DATA, toXZ), fSeen = new Set();
  const festCity = new Map(fest.fests.map(f => [f.id, core.cityAt(f.x, f.z)]));
  let deco = null;
  const festLine = f => `${f.icon} 지금 축제 기간: <span>${f.name}</span> <span>(${f.season}, 추정)</span>`;
  function dropDeco() {
    if (!deco) return;
    G?.scene?.remove?.(deco.group);
    for (const o of deco.group.children) { o.geometry?.dispose?.(); o.material?.dispose?.(); o.dispose?.(); }
    deco = null;
  }
  function buildDeco(f, road) {
    const T = G.THREE, L = fest.layout(road), grp = new T.Group(), dm = new T.Object3D(), col = new T.Color();
    grp.name = 'journey-festival-lanterns';
    const mk = (geo, mat, count) => { const im = new T.InstancedMesh(geo, mat, count); im.frustumCulled = false; grp.add(im); return im; };
    const pole = mk(new T.BoxGeometry(.12, 6.3, .12), new T.MeshStandardMaterial({ color: 0x5b6470, roughness: .8 }), L.poles.length);
    const lamp = mk(new T.BoxGeometry(.42, .55, .42), new T.MeshStandardMaterial({ color: 0xffffff, roughness: .6, emissive: 0x3a2208, emissiveIntensity: 1 }), L.lanterns.length);
    const rope = mk(new T.BoxGeometry(1, .03, .03), new T.MeshStandardMaterial({ color: 0x2b2b2b, roughness: .9 }), L.ropes.length);
    const put = (im, j, x, y, z, yaw = 0, sx = 1) => { dm.position.set(x, y, z); dm.rotation.set(0, yaw, 0); dm.scale.set(sx, 1, 1); dm.updateMatrix(); im.setMatrixAt(j, dm.matrix); };
    const h = (x, z) => G.heightAt?.(x, z) ?? 0;
    L.poles.forEach(([x, z], i) => put(pole, i, x, h(x, z) + 3.15, z));
    const LC = [0xe0443a, 0xf2b630, 0x3f7fd1, 0x46a85b, 0xf5efe6];
    L.lanterns.forEach(([x, z, y], i) => { put(lamp, i, x, h(x, z) + y, z); lamp.setColorAt(i, col.setHex(LC[i % LC.length])); });
    L.ropes.forEach(([x, z, y, len, yaw], i) => put(rope, i, x, h(x, z) + y, z, yaw, len));
    for (const im of [pole, lamp, rope]) im.instanceMatrix.needsUpdate = true;
    if (lamp.instanceColor) lamp.instanceColor.needsUpdate = true;
    G.scene.add(grp);
    deco = { f, group: grp };
  }
  function checkFest(x, z, now = Date.now()) {
    const f = fest.nearActive(x, z, now), K = f && kstNow(now);
    if (f && !fSeen.has(f.id + K.key)) {
      // A 2 km town banner cannot cover a 4 km festival approach. Keep
      // the festival in the city's calendar, and remind only outside town.
      const city = festCity.get(f.id);
      if (!city || (city.regions.every(r => r.rM < F_TOAST_R) && core.cityAt(x, z) !== city)) {
        fSeen.add(f.id + K.key);
        toast?.(`${f.icon} 지금 축제 기간: ${f.name} (${f.season}, 추정)`);
      }
    }
    // 업적용 축제 구경 기록(알림 없이): 기간 중 축제 자리 VISIT_M 안
    if (f && Math.hypot(f.x - x, f.z - z) < VISIT_M) { const v = savedObj('festv'); if (!v[f.id]) { v[f.id] = K.key; save(); } }
    if (deco && (!fest.active(deco.f, now) || Math.hypot(deco.f.x - x, deco.f.z - z) > F_DROP_R)) dropDeco();
    if (!deco && f && Math.hypot(f.x - x, f.z - z) < F_DECO_R && G?.THREE && G?.scene) {
      const road = G.streamer?.nearestRoad?.(f.x, f.z, 250);
      if (road) buildDeco(f, road);
    }
    return f;
  }
  // 축제 노점(festival-core stallSites): 기간 중 축제 자리 DECO_R 안이면 등불 줄과 같은 길(nearestRoad 같은 질의) 양옆 차도 밖(보도, 광장, 물가 땅)에 노점 12칸까지
  // DROP_R 밖이나 기간이 끝나면 치움
  let fStalls = null, fStallNone = null;
  function dropFestStalls() {
    if (!fStalls) return;
    takeDown(fStalls.up); fStalls = null;
  }
  // 노점 자리 판정 재료(festival-core stallSites env): 불러온 가까운 청크 도로(roadWaysAround), 충돌체 차도 판(kindAt, 격자가 다 된 뒤),
  // 물(coverAt 3), 건물(지붕 roofAt, 벽 push), 땅 높이. 청크나 격자가 아직이면 null(다음 확인에 다시)
  function festStallEnv(f) {
    const S = G?.streamer, C = S?.collider;
    if (C?.roadReady && !C.roadReady(f.x, f.z, F_SITE_R + 30)) return null;
    const ways = S?.roadWaysAround ? [...S.roadWaysAround(f.x, f.z, F_SITE_R + 60)] : [];
    if (!ways.length) return null;
    const gh = (x, z) => G.heightAt?.(x, z) ?? 0, tmp = { x: 0, y: 0, z: 0 };
    return {
      ways, center: [f.x, f.z],
      kindAt: C?.kindAt ? (x, z) => C.kindAt(x, z) : null,
      water: G.coverAt ? (x, z) => G.coverAt(x, z) === 3 : null,
      blocked: C?.roofAt ? (x, z) => { const y = gh(x, z); if (C.roofAt(x, z, Infinity) > y + 0.3) return true; if (!C.push) return false; tmp.x = x; tmp.y = y + 1; tmp.z = z; return !!C.push(tmp, 0.3, y + 1); } : null,
      ground: G.heightAt ? gh : null,
    };
  }
  function buildFestStalls(f, spots, road) { fStalls = { f, up: standUp('festival', spots, road), n: spots.length, spots }; }
  function checkFestStalls(x, z, now = Date.now()) {
    if (fStalls && (!fest.active(fStalls.f, now) || Math.hypot(fStalls.f.x - x, fStalls.f.z - z) > F_DROP_R)) dropFestStalls();
    const f = fest.nearActive(x, z, now, F_DECO_R);
    if (fStallNone && (!fest.active(fStallNone, now) || Math.hypot(fStallNone.x - x, fStallNone.z - z) > F_DROP_R)) fStallNone = null;
    if (!fStalls && f && f !== fStallNone && G?.THREE && G?.scene) {
      const road = G.streamer?.nearestRoad?.(f.x, f.z, 250), env = road && festStallEnv(f);
      if (env) {
        // 차도 밖 빈자리가 STALL_MIN 보다 적으면 노점 없이(멀어졌다 오면 다시 봄)
        const spots = fest.stallSites(road, env);
        if (spots.length >= F_STALL_MIN) buildFestStalls(f, spots, road); else fStallNone = f;
      }
    }
    return fStalls;
  }
  // 축제 미니맵 핀: 기간 중 PIN_R(20 km) 안 축제를 미니맵에 아이콘 핀(밖이면 가장자리 작은 점이 방향). 숨은 명소 핀처럼 #mini 위 내 캔버스(#fest-mini), drawMini 감쌈
  let festPins = [], festCv = null, festDrawn = false;
  const festCanvas = () => {
    if (festCv) return festCv;
    const box = D.getElementById?.('mini'), base = D.getElementById?.('minic'); if (!box || !base || typeof box.appendChild !== 'function') return null;
    const c = D.createElement('canvas'); c.id = 'fest-mini'; c.width = base.width; c.height = base.height;
    c.setAttribute?.('aria-hidden', 'true');
    Object.assign(c.style, { position: 'absolute', left: '0', top: '0', width: '100%', height: '100%', pointerEvents: 'none' });
    box.appendChild(c);
    return (festCv = c);
  };
  function drawFestPins(st) {
    const cv = festCanvas(), g = cv?.getContext?.('2d'); if (!g) return;
    const show = !!(festPins.length && st?.pos && !D.body?.classList?.contains?.('photo-mode'));
    if (!show && !festDrawn) return;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); festDrawn = show;
    if (!show) return;
    const pts = miniPoints(festPins, st, cv.width), hR = cv.width * 0.5;
    g.save(); g.beginPath(); g.arc(hR, hR, hR - 2, 0, Math.PI * 2); g.clip();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const { pin, x, y, edge } of pts) {
      g.beginPath(); g.arc(x, y, edge ? 5 : 13, 0, Math.PI * 2);
      g.fillStyle = 'rgba(225,29,72,.92)'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#ffd36b'; g.stroke();
      if (!edge) { g.font = '14px sans-serif'; g.fillText(pin.icon, x, y + 1); }
    }
    g.restore();
  }
  function hookFestMini() {
    const m = map(); if (!m || m.__festPins || typeof m.drawMini !== 'function') return;
    const orig = m.drawMini;
    m.__festPins = true;
    m.drawMini = function (st, cam, force) { const r = orig.call(this, st, cam, force); if (r === false) return r; try { drawFestPins(st); } catch {} return r; };
  }
  function checkFestPins(x, z, now = Date.now()) {
    festPins = fest.nearbyPins(x, z, now, F_PIN_R);
    if (festPins.length) hookFestMini();
    return festPins;
  }
  // 도시 도착 배너용: 이 도시에서 지금 기간인 축제
  const festFor = (cityId, now = Date.now()) => fest.fests.find(f => festCity.get(f.id)?.id === cityId && fest.active(f, now)) || null;
  // 퀘스트 창 '전국 도시' 탭: 축제 달력 카드(지금 기간이면 🎉), '지금 축제로'
  function festCard(x, z, now = Date.now()) {
    const on = fest.activeList(now);
    let nx = null, bd = Infinity;
    for (const f of on) { const d = Math.hypot(f.x - x, f.z - z); if (d < bd) { bd = d; nx = f; } }
    return {
      got: on.length > 0, title: `🎉 지역 축제 달력 (지금 ${on.length}곳)`,
      desc: fest.fests.map(f => `${fest.active(f, now) ? '🎉' : f.icon} <span>${f.name}</span> <span>(${f.season})</span>`).join('<br>') + '<br>기간은 해마다 열리는 대략의 시기 (추정)',
      go: nx && (() => teleport?.(nx.x, nx.z, nx.name)),
    };
  }
  // 야시장(night-market.js: 부산 부평깡통 매일, 전주 남부시장 금,토, 시각과 위치 추정): 여는 시각에 1.2 km 안이면 알림 한 번(하루에 시장마다),
  // 700 m 안이면 큰길이 아닌 가장 가까운 골목에 불 켠 노점, 1 km 밖이나 닫으면 치움
  const night = createNightMarkets(toXZ), nSeen = new Set();
  let nStalls = null;
  function dropNight() {
    if (!nStalls) return;
    takeDown(nStalls.up); nStalls = null;
  }
  function buildNight(m, road) {
    const spots = market.layoutFit(road);
    nStalls = { m, up: standUp('night-market', spots, road), n: spots.length, road: { x: road.x, z: road.z, w: road.w }, at: spots.map(([x, z]) => [x, z]) };
  }
  function checkNight(x, z, now = Date.now()) {
    const m = night.nearOpen(x, z, now, NM_TOAST_R), K = kstDay(now);
    if (m && !nSeen.has(m.id + K.key)) { nSeen.add(m.id + K.key); toast?.(`🏮 ${m.name} 열렸어요 (${night.when(m)}, 추정)`); }
    if (nStalls && (!night.open(nStalls.m, now) || Math.hypot(nStalls.m.x - x, nStalls.m.z - z) > NM_DROP_R)) dropNight();
    if (!nStalls && m && Math.hypot(m.x - x, m.z - z) < NM_PROP_R && G?.THREE && G?.scene) {
      let segs = null; try { segs = G.streamer?.roadSegsAround?.(m.x, m.z, NM_PICK_R, 5) || null; } catch {}
      // 큰길뿐이면 노점 없이 알림만. roadSegsAround 가 없는 streamer 는 가장 가까운 길
      const road = segs ? night.pickRoad(segs, m.x, m.z) : G.streamer?.nearestRoad?.(m.x, m.z, 250);
      if (road) buildNight(m, road);
    }
    return m;
  }
  // 야시장 밤참 길(bites-core.js): 주말 밤(금,토,일) 광역시 야시장이 열려 있으면 700 m 안에서 노점 4곳 자리를 골목에 붙이고(하루 한 번),
  // 노점마다 작은 등(InstancedMesh 2개, 그리기 2번), 미니맵 점선 길(#bites-mini, 다른 미니맵 덧그림처럼 map.drawMini 를 감쌈).
  // 걸어서(나는 중,운전 중 아님) 차례대로 들르면 +XP, 넷째에서 밤참 도장. 닫거나 1 km 밖이면 등을 치움(미니맵 길은 닫힐 때까지)
  const bites = createBites(core.saved), bSeen = new Set();
  let bTrail = null, bDay = null, bLamps = null, bitesCv = null, bitesDrawn = false;
  const bitesMarkets = () => night.markets.filter(m => BITES[m.id]);
  const bitesDow = now => new Date(now + 9 * 36e5).getUTCDay();
  function biteSnap(x, z) {
    let segs = null; try { segs = G.streamer?.roadSegsAround?.(x, z, BITE_SNAP, 5) || null; } catch {}
    const r = segs ? night.pickRoad(segs, x, z, BITE_SNAP) : G?.streamer?.nearestRoad?.(x, z, BITE_SNAP);
    return r && Number.isFinite(r.x) && Number.isFinite(r.z) ? { x: r.x, z: r.z } : null;
  }
  function dropBiteLamps() {
    if (!bLamps) return;
    G?.scene?.remove?.(bLamps);
    for (const o of bLamps.children) { o.geometry?.dispose?.(); o.material?.dispose?.(); o.dispose?.(); }
    bLamps = null;
  }
  function biteLamps(t, k) {
    if (bLamps) { const lamp = bLamps.children[1], c = new G.THREE.Color(); t.stalls.forEach((s, i) => lamp.setColorAt(i, c.setHex(i < k ? 0x6b7280 : 0xff5a3c))); if (lamp.instanceColor) lamp.instanceColor.needsUpdate = true; return; }
    if (!G?.THREE || !G?.scene) return;
    const T = G.THREE, g = new T.Group(), dm = new T.Object3D(), n = t.stalls.length, c = new T.Color();
    g.name = 'journey-night-bites';
    const pole = new T.InstancedMesh(new T.BoxGeometry(.08, 2.6, .08), new T.MeshStandardMaterial({ color: 0x3f3a36, roughness: .8 }), n);
    const lamp = new T.InstancedMesh(new T.SphereGeometry(.32, 12, 8), new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), n);
    t.stalls.forEach((s, i) => {
      const y = G.heightAt?.(s.x, s.z) ?? 0;
      dm.position.set(s.x, y + 1.3, s.z); dm.updateMatrix(); pole.setMatrixAt(i, dm.matrix);
      dm.position.set(s.x, y + 2.75, s.z); dm.updateMatrix(); lamp.setMatrixAt(i, dm.matrix);
      lamp.setColorAt(i, c.setHex(i < k ? 0x6b7280 : 0xff5a3c));
    });
    for (const im of [pole, lamp]) { im.frustumCulled = false; im.instanceMatrix.needsUpdate = true; g.add(im); }
    G.scene.add(g); bLamps = g;
  }
  const bitesCanvas = () => {
    if (bitesCv) return bitesCv;
    const box = D.getElementById?.('mini'), base = D.getElementById?.('minic'); if (!box || !base || typeof box.appendChild !== 'function') return null;
    const c = D.createElement('canvas'); c.id = 'bites-mini'; c.width = base.width; c.height = base.height;
    c.setAttribute?.('aria-hidden', 'true');
    Object.assign(c.style, { position: 'absolute', left: '0', top: '0', width: '100%', height: '100%', pointerEvents: 'none' });
    box.appendChild(c);
    return (bitesCv = c);
  };
  // 미니맵: 노점을 차례로 잇는 점선(흰 테두리 위 주황), 들른 노점은 회색 점, 다음 노점은 큰 주황 점에 아이콘
  function drawBitesTrail(st) {
    const cv = bitesCanvas(), g = cv?.getContext?.('2d'); if (!g) return;
    const show = !!(bTrail && st?.pos && !bites.stamped(bTrail.id) && !D.body?.classList?.contains?.('photo-mode'));
    if (!show && !bitesDrawn) return;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); bitesDrawn = show;
    if (!show) return;
    const k = bites.at(bTrail.id, bDay) ?? BITE_N, pts = miniPoints(bTrail.stalls, st, cv.width), hR = cv.width * 0.5;
    g.save();
    g.beginPath(); g.arc(hR, hR, hR - 2, 0, Math.PI * 2); g.clip();
    g.lineCap = 'round';
    for (const [w, col] of [[5, 'rgba(255,255,255,.9)'], [3, '#f97316']]) {
      g.setLineDash?.([5, 5]); g.lineWidth = w; g.strokeStyle = col; g.beginPath();
      pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.stroke();
    }
    g.setLineDash?.([]); g.textAlign = 'center'; g.textBaseline = 'middle';
    pts.forEach((p, i) => {
      const nx = i === k, r = p.edge ? 4 : nx ? 10 : 6;
      g.beginPath(); g.arc(p.x, p.y, r, 0, Math.PI * 2); g.fillStyle = i < k ? 'rgba(107,114,128,.9)' : '#f97316'; g.fill();
      g.lineWidth = 2; g.strokeStyle = '#ffffff'; g.stroke();
      if (nx && !p.edge) { g.font = '12px sans-serif'; g.fillText(p.pin.icon, p.x, p.y + 1); }
    });
    g.restore();
  }
  function hookBitesMini() {
    const m = map(); if (!m || m.__bitesTrail || typeof m.drawMini !== 'function') return;
    const orig = m.drawMini;
    m.__bitesTrail = true;
    m.drawMini = function (st, cam, force) { const r = orig.call(this, st, cam, force); if (r === false) return r; try { drawBitesTrail(st); } catch {} return r; };
  }
  function checkBites(x, z, now = Date.now()) {
    const day = kstDay(now).key, dow = bitesDow(now);
    // 닫힘,주말 아님,날 바뀜: 등 치우고 길 내림. 멀어지면 등만
    if (bTrail) {
      const m = night.markets.find(q => q.id === bTrail.id);
      if (!weekendNight(night.open, m, now, dow) || bDay !== day) { bTrail = null; dropBiteLamps(); }
      else if (Math.hypot(m.x - x, m.z - z) > NM_DROP_R) dropBiteLamps();
    }
    if (!bTrail) {
      const m = bitesMarkets().find(q => weekendNight(night.open, q, now, dow) && Math.hypot(q.x - x, q.z - z) < NM_PROP_R);
      if (!m || bites.stamped(m.id) || bSeen.has('miss' + m.id + day)) return null;
      const t = resolveTrail(m, biteSnap);
      if (!t) { bSeen.add('miss' + m.id + day); return null; }
      bTrail = t; bDay = day; hookBitesMini();
      if (!bSeen.has(m.id + day)) {
        bSeen.add(m.id + day);
        const s = t.stalls[bites.at(m.id, day) ?? 0];
        toast?.(`🌙 ${m.name} 밤참 길: 노점 ${BITE_N}곳을 차례로 들르면 밤참 도장 (미니맵 점선)`);
        setTimeout(() => toast?.(`➡️ 다음 노점: ${s.icon} ${s.food}`), 1500);
      }
    }
    const m = night.markets.find(q => q.id === bTrail.id);
    if (Math.hypot(m.x - x, m.z - z) <= NM_DROP_R) biteLamps(bTrail, bites.at(bTrail.id, day) ?? BITE_N);
    if (G?.st?.mode === 'fly' || G?.st?.mode === 'drive') return bTrail;
    const ev = bites.step(bTrail, day, x, z, now), R = BITES_REWARD;
    if (!ev) return bTrail;
    if (ev.done) {
      toast?.(`🌙 ${m.city} 밤참 도장: ${m.name} 노점 ${BITE_N}곳 모두! +${R.stall[0] + R.done[0]} XP, ${(R.stall[1] + R.done[1]).toLocaleString()}원`);
      try { reward?.(R.stall[0] + R.done[0], R.stall[1] + R.done[1]); } catch {}
      dropBiteLamps();
    } else {
      toast?.(`${ev.stall.icon} 밤참 ${ev.k}/${BITE_N}: ${ev.stall.food} +${R.stall[0]} XP`);
      // 1.5 s 사이에 다음 노점까지 들렀으면(또는 도장) 안 띄움
      const tid = bTrail.id;
      setTimeout(() => { if (bites.at(tid, day) === ev.k) toast?.(`➡️ 다음 노점: ${ev.next.icon} ${ev.next.food}`); }, 1500);
      try { reward?.(R.stall[0], R.stall[1]); } catch {}
      biteLamps(bTrail, ev.k);
    }
    save();
    return bTrail;
  }
  // J 창 '전국 도시' 탭: 밤참 길이 있는 야시장마다 한 줄(도장, 오늘 길 진행, 열리는 때), 시장으로 가기
  // 야시장 간식 찾기(finds-core.js): 열린 야시장 안을 19시 뒤 걸으면 가끔 흔한 간식 노점을 찾아 간식 도장(시장마다 하룻밤 한 번)
  const finds = createFinds(core.saved);
  function checkFinds(x, z, now = Date.now()) {
    const st = G?.st; let rd = null; try { rd = trafficNow()?.riding || null; } catch {}
    const K = nmKst(now), onFoot = !!st && (st.mode === 'walk' || st.mode === 'run') && !rd;
    const ev = finds.step({ m: night.nearOpen(x, z, now, NM_TOAST_R), x, z, h: K.h, day: K.key, onFoot, now });
    if (!ev) return null;
    const R = FIND_REWARD, s = ev.snack;
    if (ev.first) toast?.(`${s.icon} 야시장 간식 도장: ${s.name} 노점을 찾았어요 (${ev.got}/${ev.n}) +${R.snack[0]} XP`);
    else toast?.(`${s.icon} 오늘 밤 ${s.name} 노점을 또 찾았어요 +${R.again[0]} XP`);
    if (ev.all) setTimeout(() => toast?.(`🏆 야시장 간식 도장 ${ev.n}개 모두! +${R.all[0]} XP, ${R.all[1].toLocaleString()}원`), 2400);
    const k = ev.first ? R.snack : R.again;
    try { reward?.(k[0] + (ev.all ? R.all[0] : 0), k[1] + (ev.all ? R.all[1] : 0)); } catch {}
    save();
    return ev;
  }
  function findsCard(now = Date.now()) {
    const p = finds.progress(), day = nmKst(now).key, open = night.markets.filter(m => night.open(m, now));
    const rows = night.markets.map(m => `🏮 <span>${m.name}</span> <span>${finds.tonight(m.id, day) ? '✅ 오늘 밤 찾음' : night.open(m, now) ? '🔎 지금 열림' : night.when(m)}</span>`);
    const nx = open.find(m => !finds.tonight(m.id, day)) || night.markets[0];
    return {
      got: p.done, title: `${p.done ? '🏆' : '🍢'} 야시장 간식 도장 (${p.got}/${p.n})`,
      desc: `${(() => { const S = finds.saved.snacks; return SNACKS.map(s => `${S[s.id] ? '✅' : '⬜'} ${s.icon} <span>${s.name}</span>`).join(SEP); })()}<br>${rows.join('<br>')}`
        + `<br><small><span>야시장이 열린 ${FIND_AFTER_H}시 뒤 시장 안을 걸으면 가끔 간식 노점을 찾아요</span> <span>(시장마다 하룻밤 한 번)</span></small>`,
      go: nx && (() => teleport?.(nx.x, nx.z, nx.name)),
    };
  }
  function bitesCard(now = Date.now()) {
    const ms = bitesMarkets(), got = ms.filter(m => bites.stamped(m.id)).length, day = kstDay(now).key;
    const rows = ms.map(m => {
      const st = bites.stamped(m.id) ? '✅ 밤참 도장' : bTrail?.id === m.id ? `노점 ${bites.at(m.id, day)}/${BITE_N}` : night.when({ ...m, dows: BITE_DOWS });
      return `🏮 <span>${m.name}</span> <span>${st}</span>`;
    });
    const nx = ms.find(m => !bites.stamped(m.id));
    return {
      got: got === ms.length, title: `🌙 야시장 밤참 길 (${got}/${ms.length})`,
      desc: rows.join('<br>') + `<br><small><span>주말 밤 야시장에서 노점 ${BITE_N}곳을 차례로 걸어서 들르면 밤참 도장</span> <span>(미니맵 점선 / 노점 자리는 추정)</span></small>`,
      go: nx && (() => teleport?.(nx.x, nx.z, nx.name)),
    };
  }
  // 광역시 날씨 순간(weather-moments.js): 게임 날씨가 눈,비일 때 광역시에 있으면 그 도시 첫눈,첫 비 알림 한 번(저장, 저절로 뜨는 알림이라 알림 설정을 따름),
  // 밖에서 걸어 1분 버티면 그 도시 날씨 도장(+XP 알림이라 '조용히'에도 보임). 날씨 모드는 읽기만 함
  const wxm = createWeatherMoments(core.saved);
  function checkWx(x, z, now = Date.now()) {
    let mode = null; try { mode = G?.weather?.mode ?? null; } catch {}
    const c = core.cityAt(x, z), md = G?.st?.mode, onFoot = md !== 'fly' && md !== 'drive';
    const ev = wxm.step({ city: c?.id || null, mode, onFoot, now });
    if (!ev.first && !ev.stamp) return ev;
    const K = WX_KINDS[ev.first || ev.stamp], name = c.name;
    // 눈,비마다 따로 쓴 문장(영어 번역이 조각 없이 통째로 맞게)
    const snow = (ev.first || ev.stamp) === 'snow', done = wxm.stamped(c.id);
    if (ev.first) toast?.(snow ? (done ? `${K.icon} ${name}의 첫눈이에요` : `${K.icon} ${name}의 첫눈이에요. 밖에서 1분 걸으면 날씨 도장`)
      : (done ? `${K.icon} ${name}에 비가 와요` : `${K.icon} ${name}에 비가 와요. 밖에서 1분 걸으면 날씨 도장`));
    if (ev.stamp) {
      const R = WX_REWARD;
      // 아이콘은 날씨 종류대로(눈 ❄️, 비 🌧️). ☔ 는 J 카드 제목(날씨 도장 묶음)에만
      toast?.(snow ? `❄️ ${name} 날씨 도장: 눈 속을 1분 걸었어요! +${R[0]} XP, ${R[1].toLocaleString()}원` : `🌧️ ${name} 날씨 도장: 빗속을 1분 걸었어요! +${R[0]} XP, ${R[1].toLocaleString()}원`);
      try { reward?.(WX_REWARD[0], WX_REWARD[1]); } catch {}
    }
    save();
    return ev;
  }
  // J 창 '전국 도시' 탭: 광역시마다 날씨 도장(눈,비)
  function wxCard() {
    const p = wxm.progress(), S = wxm.saved;
    const rows = WX_CITIES.map(id => { const r = S[id]; return `${r?.done ? (WX_KINDS[r.kind]?.icon || '✅') : '⬜'} <span>${id}</span>`; });
    return {
      got: p.got === p.n, title: `☔ 날씨 도장 (${p.got}/${p.n})`,
      desc: rows.join(SEP) + `<br><small><span>광역시에 눈이나 비가 오면 밖에서 ${WX_NEED_S / 60}분 걸어 보세요</span> <span>(게임 날씨 기준)</span></small>`,
    };
  }
  // 0.5 s 폴: 검사마다 따로 감쌈. 하나가 던지면(예: window.__game 게터를 함수로 부르던 일) 그 뒤 검사가 다 멈추고 아무 말이 없었음.
  // 이제 그 검사만 건너뛰고 콘솔에 한 번 경고(gpu-a uishot 이 콘솔 경고를 기록)
  const pollWarned = new Set(), guard = (k, f) => (x, z) => { try { return f(x, z); } catch (e) { if (!pollWarned.has(k)) { pollWarned.add(k); console.warn('[journey] ' + k + ' failed', e); } } };
  // What a visitor can do at the main sights (visit/): the module comes with the first of them that is near
  let visit = null, visitP = null;
  const visitSites = G?.scene ? visitLookup(toXZ) : null;
  function checkVisit(x, z) {
    if (visit) return visit.step(x, z);
    if (visitP || !G?.interact?.show || !visitSites?.(x, z, 100)) return null;
    visitP = import('./visit/index.js').then(m => { visit = m.createVisit({ G, toast, toXZ, reward, saved: core.saved, save, visitSites }); }).catch(e => console.warn('[visit]', e));
    return null;
  }
  // Only the paired, synchronous 500 ms checks share a result.
  // Direct input, a failed probe or a position change resamples the bank.
  let shoreX, shoreZ, polledShore;
  function pollSkipping(x, z) {
    polledShore = undefined;
    shoreX = x; shoreZ = z;
    // Fishing shares the water probe, not the throwing pose. Walking along a bank keeps the line.
    polledShore = !!skRay(x, z);
    return checkSkip(x, z, Date.now(), polledShore);
  }
  function pollFishing(x, z) {
    const near = x === shoreX && z === shoreZ ? polledShore : undefined;
    polledShore = undefined;
    return checkFish(x, z, Date.now(), near);
  }
  const pollChecks = { checkVisit, checkBell, checkPuddle, checkStone, checkBubble, checkPlane, checkEcho, checkFire, checkSnow, checkPicnic, checkBusk, checkFish: pollFishing, checkKite, checkPigeons, checkJegi, checkYut, checkBoat, checkErrand, checkCats, checkSkip: pollSkipping, checkFinds, checkBus, checkMail, checkWx, checkBites, checkReview, checkHero, checkScene, checkTaste, checkHaggle, checkWeek, checkLegend, checkRadio, checkRail, checkSun, checkPhoto, checkPost, checkSeason, checkMetro, checkTrip, checkMarket, checkNight, checkTour, checkView, checkFest, checkFestStalls, checkFestPins, checkStars, checkShelf, checkPass, checkTop, checkPinwheel, checkTuho, checkMeteor };
  const safe = Object.fromEntries(Object.entries(pollChecks).map(([k, f]) => [k, guard(k, amb(f))]));
  // 아래 이름들은 감싼 것(safe)으로 가림
  let radioChkRef = null; // 19차: 떠난 도시의 라디오와 퀴즈를 내리는 점검 (아래에서 채움)
  function leaveDeparture() {
    // Unload the departure scene without discovering stops through the window.
    if (nearId) { frame.classList.remove('on'); nearId = null; }
    dropStalls(); dropDeco(); dropFestStalls(); dropNight(); dropBiteLamps();
  }
  if (G?.st?.pos) { const iv = setInterval(() => { try { radioChkRef?.(); } catch {} if (aboard()) return leaveDeparture(); try { flushHeld(G.st.pos.x, G.st.pos.z); } catch {} safe.checkShelf(); safe.checkScene(G.st.pos.x, G.st.pos.z); safe.checkHero(G.st.pos.x, G.st.pos.z); safe.checkReview(); safe.checkBites(G.st.pos.x, G.st.pos.z); safe.checkWx(G.st.pos.x, G.st.pos.z); safe.checkMail(G.st.pos.x, G.st.pos.z); safe.checkTaste(G.st.pos.x, G.st.pos.z); safe.checkHaggle(G.st.pos.x, G.st.pos.z); safe.checkBus(G.st.pos.x, G.st.pos.z); safe.checkLegend(G.st.pos.x, G.st.pos.z); safe.checkFinds(G.st.pos.x, G.st.pos.z); safe.checkWeek(G.st.pos.x, G.st.pos.z); safe.checkFestStalls(G.st.pos.x, G.st.pos.z); safe.checkStars(); safe.checkFestPins(G.st.pos.x, G.st.pos.z); safe.checkSkip(G.st.pos.x, G.st.pos.z); safe.checkCats(G.st.pos.x, G.st.pos.z); safe.checkErrand(G.st.pos.x, G.st.pos.z); safe.checkJegi(G.st.pos.x, G.st.pos.z); safe.checkPigeons(G.st.pos.x, G.st.pos.z); safe.checkKite(G.st.pos.x, G.st.pos.z); safe.checkFish(G.st.pos.x, G.st.pos.z); safe.checkBusk(G.st.pos.x, G.st.pos.z); safe.checkPicnic(G.st.pos.x, G.st.pos.z); safe.checkSnow(G.st.pos.x, G.st.pos.z); safe.checkFire(G.st.pos.x, G.st.pos.z); safe.checkStone(G.st.pos.x, G.st.pos.z); safe.checkPuddle(G.st.pos.x, G.st.pos.z); safe.checkBubble(G.st.pos.x, G.st.pos.z); safe.checkPlane(G.st.pos.x, G.st.pos.z); safe.checkEcho(G.st.pos.x, G.st.pos.z); safe.checkYut(G.st.pos.x, G.st.pos.z); safe.checkBoat(G.st.pos.x, G.st.pos.z); safe.checkTop(G.st.pos.x, G.st.pos.z); safe.checkVisit(G.st.pos.x, G.st.pos.z); safe.checkPinwheel(G.st.pos.x, G.st.pos.z); safe.checkTuho(G.st.pos.x, G.st.pos.z); safe.checkMeteor(G.st.pos.x, G.st.pos.z); safe.checkBell(G.st.pos.x, G.st.pos.z); const p = G.st.pos, { checkRadio, checkRail, checkSun, checkPhoto, checkPost, checkSeason, checkMetro, checkTrip, checkMarket, checkNight, checkBites, checkTour, checkView, checkFest, checkPass } = safe; checkRadio(p.x, p.z); checkRail(p.x, p.z); checkSun(p.x, p.z); checkPhoto(p.x, p.z); checkPost(p.x, p.z); checkSeason(p.x, p.z); checkMetro(p.x, p.z); checkTrip(p.x, p.z); checkTour(p.x, p.z); checkMarket(p.x, p.z); checkNight(p.x, p.z); checkView(p.x, p.z); checkFest(p.x, p.z); checkPass(p.x, p.z); }, 500); iv.unref?.(); }
  let hideT = 0, lastX = 0, lastZ = 0, markD = null, prevD = null, hintV = null;
  // 지도 목적지(G.map.dest, 미니맵 가장자리 방향 점, 차에서 Z 자동 주행)를 다음 미발견 지점에 빌려 씀. 다른 모듈처럼 앞 목적지를 기억했다 돌려줌
  const map = () => G?.map;
  let mealStop = null, discoveryLeg = null;
  const unmark = () => { releasePin(prevD); markD = prevD = mealStop = discoveryLeg = null; };
  function setMark(m, spot, meal = null) {
    mealStop = meal;
    discoveryLeg = null;
    prevD = setPin(m, prevD, { x: spot.x, z: spot.z, label: spot.name });
    markD = prevD.marker;
  }
  function mark(x = lastX, z = lastZ, quiet = false) {
    const m = map(), nx = core.nextSpot(x, z);
    if (!m || !nx) { unmark(); return null; }
    setMark(m, nx.spot);
    // City coverage is discontinuous. Allow road detours through unclassified
    // ground, bounded by the distance via the player from origin to target.
    const budget = nx.d * 1.25 + 1000;
    discoveryLeg = { city: core.current, x, z, budget, driveBudget: Math.min(budget + 10000, nx.d * 2 + 5000), tp: G?.st?.tpFrom };
    if (!quiet) toast?.(`🧭 다음 발견 ${nx.spot.name} ${fmtD(nx.d)}, 지도에 표시 (차에서 Z: 자동 주행)`);
    return nx;
  }
  // A winding road can go well outside the usual corridor. Extend it only
  // while the car is guided to this exact pin. Never request a route here.
  function beyondLeg(leg, x, z) {
    const via = Math.hypot(x - leg.x, z - leg.z) + Math.hypot(x - markD.x, z - markD.z);
    if (via <= leg.budget) return false;
    if (G?.st?.mode !== 'drive' || via > leg.driveBudget) return true;
    const ap = trafficNow()?.apm?.AP;
    if (ap?.on) return ap.dest?.[0] !== markD.x || ap.dest?.[1] !== markD.z;
    const m = map(), goal = m?.phoneGoal;
    return goal?.x !== markD.x || goal.z !== markD.z || !m.street?.(goal);
  }

  const strike = (list, got) => list.map(s => (got[s.id] ? `<s>${KIND_ICON[s.kind] || '📍'} ${s.name}</s>` : `${KIND_ICON[s.kind] || '📍'} ${s.name}`));
  // 배너가 떠 있는 동안 위쪽을 한 줄로 쌓음: 처음 가이드 카드(#ui-coach)는 잠시 숨기고(메뉴의 dim 과 같은 방식), 알림(#toast)은 배너 바로 아래로.
  // body.cb-on 과 --cb-toast(배너 아래 끝 + 10px)는 이 모듈 CSS 만 씀, 번들 CSS 는 그대로
  // The first-visit title and the arrival banner occupy the same notification area.
  // Recheck the occupied height after translation and when a phone rotates.
  const touch = () => !!D.body?.classList?.contains?.('mb-touch');
  let occupied = null, cbWait = null, cineClosing = 0, releaseT = 0;
  const positionToast = () => {
    if (!occupied?.offsetHeight) return;
    const bottom = occupied.offsetTop + occupied.offsetHeight;
    D.documentElement?.style?.setProperty('--cb-toast', Math.round(bottom + 10) + 'px');
  };
  const resize = globalThis.ResizeObserver && new ResizeObserver(positionToast);
  const stack = (on, card = el) => {
    resize?.disconnect();
    occupied = on ? card : null;
    D.body?.classList?.toggle('cb-on', on);
    if (on) {
      positionToast();
      resize?.observe(card);
      if (!resize) globalThis.setTimeout?.(positionToast, 700);
    }
  };
  function show(html) {
    // 알림 끔이면 저절로 뜨는 도시 배너도 숨김(도장은 그대로 찍힘)
    if (toastLevel === 'off' && ambient) return;
    if (cineClosing || D.getElementById?.('city-cine')?.classList?.contains?.('on')) { cbWait = html; return; }
    showCard(el, html); el.classList.add('on');
    // 22차 비평: 폰 세로에서 배너 윗변이 장소 카드(#hud)에 5 px 걸렸다. 장소 카드 바로 아래에 두고 남은 높이만큼만
    if (touch() && el.style) { const hb = D.getElementById?.('hud')?.getBoundingClientRect?.(), land = (globalThis.innerWidth || 0) > (globalThis.innerHeight || 0); if (hb && hb.bottom > 0 && !land) { el.style.top = Math.round(hb.bottom + 8) + 'px'; el.style.maxHeight = Math.max(120, Math.round((globalThis.innerHeight || 600) - hb.bottom - 240)) + 'px'; } else { el.style.top = ''; el.style.maxHeight = ''; } }
    stack(true); clearTimeout(hideT); clearTimeout(releaseT);
    // 배너가 사라지는 0.6초 동안에도 라디오,퀴즈가 위에 뜨지 않게 cb-on 은 조금 늦게 끈다
    hideT = setTimeout(() => el.classList.remove('on'), 5200);
    releaseT = setTimeout(() => stack(false), 5900);
  }
  // 광역시 시장,먹거리 줄: 맛 지도 진행과 소개 글(한국어, 영어 화면이면 i18n 이 en.json 으로 바꿈)
  // 폰에서는 목록을 세 곳과 '+N곳 더'로 줄인다 (전체 목록은 J 창 전국 도시 탭, 22차 비평: 목록 아래가 잘렸다)
  const cut = (l, sep) => (touch() && l.length > 3 ? l.slice(0, 3).join(sep) + sep + `<span>+${l.length - 3}곳 더</span>` : l.join(sep));
  const foodHtml = c => (c.food.length ? `<div class="cb-meta">🍜 맛 지도 ${core.foodProgress(c).got}/${c.food.length}<br>${cut(strike(c.food, core.saved.food), SEP)}</div><div class="cb-blurb">${c.blurb[0]}</div>` : '');
  function banner(c, first, fresh = [], xp = 0, gift = null, fe = null, hold = false) {
    const { got, n } = core.progress(c), stamped = core.stampCount();
    show(`<div class="cb-sub">${c.full}</div><div class="cb-name">${c.name}</div><div class="cb-line"></div>`
      + `<div class="cb-meta">${first ? (hold ? `🎫 첫 도착 도장 (도시 ${stamped}곳째): 100 m 걷거나 1분 머물면 +${REWARD.arrive[0]} XP` : `🎫 첫 도착 도장 (도시 ${stamped}곳째) +${xp} XP`) : '다시 왔어요'}, 발견 ${got}/${n}</div>`
      + (fe ? `<div class="cb-meta">${festLine(fe)}</div>` : '')
      + (gift ? `<div class="cb-meta">🎁 기념품: ${gift.icon} <span>${gift.name}</span> (기념품 상자 ${souv.progress().got}/${souv.progress().n})</div>` : '')
      + (fresh.length ? `<div class="cb-meta">✨ 방금 발견: ${fresh.map(s => s.name).join(SEP)}</div>` : '') + `<div class="cb-list">${cut(strike(c.spots, core.saved.spots), '<br>')}</div>` + foodHtml(c));
  }


  // 광역시 첫 방문 장면(cine-core.js): 4초 카메라 훑기와 이름 카드, 아무 키,마우스로 건너뜀. 여정 알림을 줄였거나 메시지 '최소'면 쉼, 움직임 줄이기면 카드만
  const cineEl = Object.assign(D.createElement('div'), { id: 'city-cine' });
  cineEl.setAttribute?.('role', 'status'); cineEl.setAttribute?.('aria-live', 'polite');
  D.body.appendChild(cineEl);
  const raf = globalThis.requestAnimationFrame ? f => globalThis.requestAnimationFrame(f) : f => globalThis.setTimeout(f, 16);
  const caf = id => (globalThis.cancelAnimationFrame ? globalThis.cancelAnimationFrame(id) : globalThis.clearTimeout(id));
  const reducedMotion = () => { try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches; } catch { return false; } };
  const cineSkip = () => { if (cine.active) cine.skip(); };
  const cineEvents = on => { const f = on ? 'addEventListener' : 'removeEventListener'; for (const t of ['keydown', 'mousedown', 'wheel', 'touchstart']) globalThis[f]?.(t, cineSkip, true); };
  const cine = createCinema({
    G, saved: core.saved, raf, caf, now: () => Date.now(), level: () => sceneLevel(), reduced: reducedMotion,
    canStart: () => !D.body?.classList?.contains?.('photo-mode') && !G?.quests?.open,
    card: (c, on) => {
      if (on) cineEl.innerHTML = `<div class="cc-box"><div class="cc-sub">${c.full}</div><div class="cc-name">${c.name}</div><div class="cc-line"></div><div class="cc-sub">첫 방문</div><div class="cc-skip">아무 키나 누르면 건너뛰어요</div></div>`;
      cineEl.classList.toggle('on', on); cineEl.classList.toggle('move', on && !reducedMotion()); cineEvents(on);
      clearTimeout(cineClosing);
      cineClosing = 0;
      if (on) {
        clearTimeout(hideT); clearTimeout(releaseT);
        if (el.classList?.contains?.('on')) { cbWait = el.innerHTML; el.classList.remove('on'); }
        stack(true, cineEl.querySelector?.('.cc-box') || cineEl);
      } else {
        // Reserve space through the fade, including when the player skips the scene.
        cineClosing = setTimeout(() => {
          cineClosing = 0;
          const html = cbWait;
          cbWait = null;
          stack(false);
          if (html) show(html);
        }, 650);
      }
    },
    onEnd: () => save(),
  });
  // 지방 밤하늘(night-sky.js): 맑은 밤 시골에서 별과 은하수. 게임 장면이 있을 때만(시험,옛 판은 없음), 프레임마다 밝기와 카메라 따라가기
  let nightSky = null;
  if (G?.scene?.add && G?.THREE?.ShaderMaterial && G?.camera) {
    try {
      nightSky = createNightSky({ THREE: G.THREE, scene: G.scene, G, sources: mtSrc });
      const loop = () => { try { nightSky.update(G.camera); } catch {} raf(loop); };
      raf(loop);
      G.nightSky = nightSky;
    } catch { nightSky = null; }
  }
  // 별 보기(stargaze-core.js): 맑은 시골 밤 Shift+L 로 은하수 쪽을 올려다보고 놀이용 별자리 4개 이름, 처음 한 번 도장. 알림 줄은 '끔'이면 숨김
  let stargaze = null;
  if (G?.st && typeof G?.shot === 'function') {
    try { stargaze = createStargaze({ G, toXZ, saved: core.saved, save, toast, reward: (xp, won) => reward?.(xp, won), level: () => toastLevel, D }); } catch { stargaze = null; }
  }
  function checkStars() { return stargaze ? stargaze.tick() : false; }
  // 도심: CITY_DATA 도시 중심(위도, 경도)
  const cineArrive = c => {
    if (!cineMetro(c)) return null;
    const cd0 = CITY_DATA.cities.find(q => q.id === c.id), [dx, dz] = cd0 ? toXZ(cd0.lat, cd0.lon) : [lastX, lastZ];
    const r = cine.arrive(c, dx, dz); if (r === 'play' || r === 'card') save();
    return r;
  };

  // 22차 비평: 검색 순간이동 한 번에 첫 도착 도장 +120 XP, 기념품, 비둘기 +10 XP가 한꺼번에 들어왔다. 순간이동으로 내린 뒤에는
  //   그 자리에서 100 m를 걷거나 1분을 머물러야 받는다 (도장은 바로 찍히고 보상만 기다림). 걸어서, 차로, 기차로 들어오면 예전처럼 바로.
  //   기차 여행도 순간이동(st.tpFrom)이라, 실제 도착한 이동 중 검색만 골라 기다리게 한다.
  //   기다리는 보상은 자료로 따로 저장(HELD_KEY): 1분 안에 게임을 꺼도 다음에 켜면 받는다 (첫 도착은 다시 얻을 수 없어서)
  const HOLD_M = 100, HOLD_MS = 6e4, HELD_KEY = STORE_KEY + ':held';
  const held = (() => { try { const a = JSON.parse(globalThis.localStorage?.getItem(HELD_KEY) || '[]'); return Array.isArray(a) ? a.filter(r => r && Number.isFinite(r.xp)) : []; } catch { return []; } })();
  const keepHeld = () => { try { globalThis.localStorage?.setItem(HELD_KEY, JSON.stringify(held)); } catch {} };
  const holdPay = r => { held.push(r); keepHeld(); };
  function jumpHeld(x, z) {
    const j = seeJump(x, z);
    return !!j && performance.now() - j.tp[2] < HOLD_MS && Math.hypot(x - j.x, z - j.z) < HOLD_M;
  }
  // r: { xp, won, msg 알림, gift 기념품 도시 id }. 목록을 먼저 비우고 저장한 뒤 준다(두 번 주지 않게)
  function payHeld(r) {
    const g = r.gift ? souv.grant(r.gift) : null;
    if (r.msg) toast?.(r.msg);
    if (g) setTimeout(() => toast?.(`🎁 기념품: ${g.icon} ${g.name}`), 2200);
    if (r.xp || r.won) try { reward?.(r.xp, r.won || 0); } catch {}
    if (r.gift) save();
  }
  // 23차 비평: 여러 도시의 보상이 한꺼번에 풀리면 알림 줄(4칸)에서 앞 알림이 밀려 XP가 조용히 올랐다. 둘 넘게 풀리면 합쳐 한 장으로
  const flushHeld = (x, z) => {
    if (!held.length || jumpHeld(x, z)) return;
    const list = held.splice(0); keepHeld();
    if (list.length < 3) { for (const r of list) { try { payHeld(r); } catch {} } return; }
    let xp = 0, won = 0;
    list.forEach((r, i) => { xp += r.xp || 0; won += r.won || 0; const g = r.gift ? souv.grant(r.gift) : null; if (g) setTimeout(() => toast?.(`🎁 기념품: ${g.icon} ${g.name}`), 2200 + i * 1200); });
    toast?.(`🎁 기다린 보상 ${list.length}개: +${xp} XP, ${won.toLocaleString()}원`);
    if (xp || won) try { reward?.(xp, won); } catch {}
    if (list.some(r => r.gift)) save();
  };
  function tick(x, z) {
    if (aboard()) return;
    lastX = x; lastZ = z;
    flushHeld(x, z);
    checkRail(x, z); checkPhoto(x, z);
    const ev = core.step(x, z), c = core.current, R = REWARD;
    const { xp, won, nS, nF, nC, nFC } = discoveryPay(ev);
    // Only advance a pin we still own, including a find on re-entering the same city.
    const hitMark = s => s.x === markD.x && s.z === markD.z;
    if (mealStop) {
      // Discovery can fire 150 m before you can actually stop for food.
      // Some routes cross gaps in city coverage. Keep the pin through them.
      if (map()?.dest !== markD || (c && c.id !== mealStop.city) ||
          (onFootForMeal() && Math.hypot(mealStop.x - x, mealStop.z - z) < TASTE_R)) unmark();
    } else if (discoveryLeg) {
      const leg = discoveryLeg;
      if (map()?.dest !== markD || (c && c !== leg.city)) unmark();
      else if (!c) {
        if (G?.st?.tpFrom !== leg.tp || x * x + z * z < SEOUL_R ** 2 || beyondLeg(leg, x, z)) unmark();
      } else if (ev.found.some(hitMark) || ev.foodFound.some(hitMark)) mark(x, z, true);
      else leg.tp = G?.st?.tpFrom;
    }
    // 도착과 같은 순간 찾은 것은 배너에만: 검색 순간이동은 끝에 자기 알림을 띄워 같은 순간의 알림을 덮음
    // 첫 도착 도장이면 그 도시 기념품(souvenir.js)을 상자에 넣고 배너에 한 줄로
    const hold = ev.first && ev.arrive && jumpHeld(x, z), ac = ev.arrive;
    const gift = ev.first && ev.arrive && !hold ? souv.grant(ev.arrive.id) : null;
    let fe = ev.arrive ? festFor(ev.arrive.id) : null;
    if (fe && ev.arrive.regions.every(r => r.rM < F_TOAST_R)) {
      const notice = fe.id + kstNow(Date.now()).key;
      if (fSeen.has(notice)) fe = null;
      else fSeen.add(notice);
    }
    if (ev.arrive) banner(ev.arrive, ev.first, [...ev.found, ...ev.foodFound], xp - nC * R.complete[0] - nFC * R.foodComplete[0], gift, fe, hold);
    if (hold) holdPay({ xp: R.arrive[0], won: R.arrive[1], gift: ac.id, msg: `🎫 ${ac.name} 첫 도착 도장 (도시 ${core.stampCount()}곳째) +${R.arrive[0]} XP` });
    if (quiz && c && c.id !== quiz.city) closeQuiz(); // 21차 비평: 부산에서 제주로 옮겨도 '부산 퀴즈'가 남았다
    if (ev.arrive) { cineArrive(ev.arrive); queueQuiz(ev.arrive); }
    else {
      for (const s of ev.found) { const { got, n } = core.progress(c); toast?.(`${KIND_ICON[s.kind] || '📍'} ${c.name} 발견: ${s.name} (${got}/${n}) +${R.spot[0]} XP`); }
      for (const s of ev.foodFound) { const { got, n } = core.foodProgress(c); toast?.(`${KIND_ICON[s.kind]} ${c.name} 맛 지도: ${s.name} (${got}/${n}) +${R.food[0]} XP`); }
    }
    if (ev.complete) setTimeout(() => toast?.(`🏅 ${ev.complete.name} 도장 완성! (완성 도시 ${core.completeCount()}곳) +${R.complete[0]} XP`), 1900);
    // 맛 지도 완성: 소개 글을 읽을 수 있게 배너로 (도장 완성 알림 뒤)
    if (ev.foodComplete) { const fc = ev.foodComplete; setTimeout(() => show(`<div class="cb-sub">${fc.full}</div><div class="cb-name">🍲 ${fc.name} 맛 지도 완성</div><div class="cb-line"></div><div class="cb-meta">+${R.foodComplete[0]} XP, ${R.foodComplete[1].toLocaleString()}원 (완성 ${core.foodCompleteCount()}곳)</div><div class="cb-blurb">${fc.blurb[0]}</div>`), ev.complete ? 3800 : 1900); }
    const xp0 = xp - (hold ? R.arrive[0] : 0), won0 = won - (hold ? R.arrive[1] : 0);
    // 내린 자리에서 찾은 곳의 XP도 걷거나 머문 뒤에, 받을 때 알림과 함께 (23차: 조용히 오르는 XP 없게)
    if (xp0) { if (jumpHeld(x, z)) holdPay({ xp: xp0, won: won0, msg: `✨ ${(c || ac)?.name || ''} 발견 보상 +${xp0} XP` }); else try { reward?.(xp0, won0); } catch {} }
    if (ev.first || nS || nF) save();
    if (markD) hintV = { name: markD.label + ' ✨', d: Math.hypot(markD.x - x, markD.z - z) };
    else {
      const nx = core.nextSpot(x, z);
      hintV = nx && { name: nx.spot.name + ' ✨', d: nx.d };
    }
    return ev;
  }


  // 퀘스트 창 '전국 도시' 탭 카드: 도착한 도시 먼저, 그다음 이름순
  function cityPages(x, z) {
    const S = core.saved, cur = core.current;
    const order = core.cities.slice().sort((a, b) => Number(b === cur) - Number(a === cur)
      || (!!S.cities[b.id] - !!S.cities[a.id]) || (a.name < b.name ? -1 : 1));
    const card = c => {
      const { got, n } = core.progress(c), been = !!S.cities[c.id], done = got === n;
      const items = c.spots.map(s => `${S.spots[s.id] ? '✅' : '⬜'} ${s.name}`).join(SEP);
      const near = c === cur && core.nextSpot(x, z);
      return {
        here: c === cur && !!near, got: been, title: `${done ? '🏅' : been ? '🎫' : '⬜'} ${c.name} (${got}/${n})`,
        desc: items + (near ? `<br>가장 가까운 미발견: ${near.spot.name} ${fmtD(near.d)}` : ''),
        // 도시 중심(첫 지역 중심)으로: 발견은 걸어가서 찾게 발견 지점 위로는 보내지 않음
        go: () => teleport?.(c.regions[0].x, c.regions[0].z, `${c.name} 도착`),
      };
    };
    // Keep only the sorted references until a page is requested.
    return { length: order.length, slice: (start, end) => order.slice(start, end).map(card) };
  }
  function cards(x, z, paged = false) {
    const pages = cityPages(x, z);
    return paged ? pages : pages.slice();
  }

  // 퀘스트 창 '전국 도시' 탭의 맛 지도 카드(광역시만): 소개 글 + 시장,골목 목록
  function foodCards(x, z) {
    const S = core.saved, cur = core.current;
    return core.cities.filter(c => c.food.length).map(c => {
      const { got, n } = core.foodProgress(c), local = c === cur && c === core.cityAt(x, z) ? mealCard(c, x, z) : null;
      return {
        here: !!local, btns: local?.btns, got: got === n, title: `${got === n ? '🍲' : '🍜'} ${c.name} 맛 지도 (${got}/${n})`,
        desc: c.food.map(s => `${S.food[s.id] ? '✅' : '⬜'} ${s.name}`).join(SEP) + (local?.desc || ''), blurb: c.blurb[0],
        go: () => teleport?.(c.regions[0].x, c.regions[0].z, `${c.name} 도착`),
      };
    });
  }
  const foodSummary = () => ({ found: Object.keys(core.saved.food).length, complete: core.foodCompleteCount(), total: core.cities.filter(c => c.food.length).length });

  // 퀘스트 창 '전국 도시' 탭의 철도 여행자 카드: 노선마다 역 도장, '다음 역으로'는 이 노선의 가장 가까운 미도장 역으로 순간이동(여행 카드가 뜸)
  function railCards(x, z) {
    return rail.lines.map(l => {
      const { got, n } = rail.lineProgress(l), nx = rail.nextOnLine(l, x, z);
      return {
        got: got === n, title: `${got === n ? '🚆' : '🚄'} <span>${l.name}</span> (${got}/${n})`, desc: l.st.map(s => `${rail.saved[s.name] ? '✅' : '⬜'} ${s.name}`).join(SEP),
        go: nx && (() => teleport?.(nx.x, nx.z, nx.name)),
      };
    });
  }
  const railSummary = () => rail.progress();
  // 기차 여행이 광역시 역에 닿으면 오늘 목록에 더하고 알림(철도 카드 6.5 초 뒤), 오늘 처음 목표면 배지 띠(처음 한 번 보상)
  function hopTrip(t, tp, now = Date.now()) {
    const ev = hopper.onTrip(t, tp?.[0], tp?.[1], now), R = HOP_REWARD;
    if (!ev.counted) return ev;
    const n = Math.min(ev.cities.length, HOP_GOAL);
    if (ev.done) {
      if (ev.first) { try { reward?.(R[0], R[1]); } catch {} }
      setTimeout(() => show(`<div class="cb-name">🏅 광역시 기차 순례</div><div class="cb-line"></div><div class="cb-meta"><span>하루에 광역시 ${HOP_GOAL}곳을 기차로 다녔어요</span>${ev.first ? ` <span>+${R[0]} XP</span> <span>${R[1].toLocaleString()}원</span>` : ''}</div>`), 7000);
    } else if (ev.added.length && n < HOP_GOAL) setTimeout(() => toast?.(`🚄 광역시 기차 순례: 오늘 ${n}/${HOP_GOAL} (${ev.added.join('/')})`), 7000);
    save();
    return ev;
  }
  // J 창 '전국 도시' 탭 카드: 오늘 간 광역시(✅/⬜), 오늘 탄 기차, 가장 많이 간 날, 배지, 다음 기차(바로 기차 여행이 되는 안 간 광역시 역)로 단추
  function hopperCard(x, z, now = Date.now()) {
    const s = hopper.state(now), nx = hopper.next(x, z, now);
    const cities = METRO_ORDER.map(c => `${s.cities.includes(c) ? '✅' : '⬜'} <span>${c}</span>`).join(SEP);
    const legs = s.legs.length ? s.legs.map(([a, b]) => `<span>${a}</span> → <span>${b}</span>`).join('<br>') : '<span>오늘 탄 기차가 아직 없어요</span>';
    const meta = [`<span>가장 많이 간 날 ${s.best}곳</span>`, s.badge ? `<span>🏅 배지 (해낸 날 ${s.days}일)</span>` : ''].filter(Boolean).join(SEP);
    return {
      got: !!s.badge, title: `${s.badge ? '🏅' : '🚄'} 광역시 기차 순례 (오늘 ${s.got}/${s.goal})`,
      desc: `${cities}<br>${legs}<br>${meta}<br><small>하루(한국 시간 날짜) 안에 고속, 일반열차로 광역시 ${HOP_GOAL}곳을 오가면 배지예요. 기차역 800 m 안으로 바로 가면 기차 여행이에요</small>`,
      btns: nx ? [[`🚄 다음 기차: ${nx.st.name}`, () => teleport?.(nx.st.x, nx.st.z, nx.st.name)]] : [],
      next: nx,
    };
  }

  // 퀘스트 창 '전국 도시' 탭 맨 위 여행 요약 카드와 공유 문구(클립보드만, 네트워크 없음)
  function journeySummary() {
    const sm = api.summary(), fs = core.cities.reduce((n, c) => n + c.food.length, 0);
    return { cities: sm.cities, total: sm.total, complete: sm.complete, food: Object.keys(core.saved.food).length, foodTotal: fs,
      photo: photo.progress().got, photoTotal: photo.progress().n, rail: rail.progress().got, railTotal: rail.progress().n, km: Math.round(trips.km), legs: trips.n };
  }
  const fmtKm = km => km.toLocaleString('en-US');
  function summaryCard() {
    const j = journeySummary();
    return {
      got: j.cities > 0, title: `🗺️ 전국 여행 요약`,
      desc: `<span>🎫 도시 ${j.cities}/${j.total} (완성 ${j.complete})</span><br><span>🍜 맛 지도 ${j.food}/${j.foodTotal}</span><span>, </span><span>📸 사진 명소 ${j.photo}/${j.photoTotal}</span><span>, </span><span>🚄 철도 역 ${j.rail}/${j.railTotal}</span><br><span>🧭 도시 사이 약 ${fmtKm(j.km)} km (${j.legs}번 이동, 직선 추정)</span>`,
    };
  }
  // 공유 문구: 영어 화면이면 번역기(public/i18n)로 바꿔서 복사
  function shareText() {
    const j = journeySummary();
    const t = `🧭 내 전국 여행: 도시 ${j.cities}/${j.total}, 맛 지도 ${j.food}/${j.foodTotal}, 사진 명소 ${j.photo}/${j.photoTotal}, 철도 역 ${j.rail}/${j.railTotal}, 도시 사이 약 ${fmtKm(j.km)} km (추정)`;
    return globalThis.__i18n?.on ? globalThis.__i18n.tr(t) : t;
  }
  async function copyShare() {
    const t = shareText();
    let ok = false;
    try { await globalThis.navigator?.clipboard?.writeText(t); ok = !!globalThis.navigator?.clipboard; } catch {}
    if (!ok) try { const a = D.createElement('textarea'); a.value = t; D.body.appendChild(a); a.select?.(); ok = !!D.execCommand?.('copy'); a.remove?.(); } catch {}
    toast?.(ok ? '📋 여행 요약을 복사했어요' : '📋 복사하지 못했어요: ' + t);
    return t;
  }

  // HUD 장소 줄(main.js updateHud)용: 지금 도시의 가장 가까운 미발견, 서울 밖 tick 뒤 값
  // 퀘스트 창 '전국 도시' 탭: 기념품 상자 카드 하나(받은 것 아이콘, 못 받은 곳 ⬜)
  function capsuleCard() {
    const en = englishPass(), current = core.saved.capsule;
    const title = en ? 'Time capsule' : '타임캡슐';
    const desc = current
      ? (en ? 'Return to the spot where you left your letter.' : '편지를 묻은 곳으로 돌아가 보세요.')
      : (en ? 'Leave a souvenir and a letter for yourself in 30 days.' : '30일 뒤의 나에게 기념품과 편지를 남겨 보세요.');
    const label = current ? (en ? 'Check capsule' : '캡슐 확인') : (en ? 'Write a letter' : '편지 쓰기');
    async function open() {
      try {
        const { openCapsule } = await import('./capsule.js');
        openCapsule({ G, saved: core.saved, key: STORE_KEY, souvenirs: souv.items(), toXZ, hour: () => clockNow(Date.now()) });
      } catch { toast?.(englishPass() ? 'Unable to load the time capsule.' : '타임캡슐을 불러오지 못했습니다.'); }
    }
    return { title, desc, label, open };
  }
  function souvenirCard() {
    const { got, n } = souv.progress();
    return {
      got: got > 0, title: `🎁 기념품 상자 (${got}/${n})`,
      desc: souv.items().map(s => `${s.got ? s.icon : '⬜'} <span>${CITY_NAME[s.id] || s.id}</span> <span>${s.name}</span>`).join(SEP) + '<br>도시에 처음 도착하면 그 고장 기념품 하나 (상표 없는 놀이용)',
    };
  }
  // 도시 퀴즈(quiz-core.js, 저장소 데이터의 사실만): 도시에 처음 닿고 배너가 걷힌 뒤(5.6 s) 오른쪽 옆에 작은 카드로 보기 3개 문제 하나, 맞히면 보너스. 고르지 않아도 되는 놀이:
  // 1, 2, 3 키나 누르기로 답, Esc 나 ✕ 로 넘김, 15 s 지나면 조용히 닫힘(넘김). 포인터 잠금은 건드리지 않음(마우스로 누르려면 잠금이 풀려 있을 때).
  // 도시마다 한 번(맞힘, 틀림, 넘김 모두 기록), '퀴즈 그만 보기'면 다시 묻지 않음(J 창 카드에서 다시 켜기)
  const qz = createQuizCore({ cities: CITY_DATA.cities, rail: RAIL_DATA, food: FOOD_DATA, quiz: QUIZ_DATA, toXZ }), qlog = createQuizLog(core.saved);
  // 18차 비평: 퀴즈 카드가 PC에서 미니맵(오른쪽 아래 212 px 원과 시계 칩)을 덮었고, 폰에서는 지역 라디오 카드와 겹쳤다. PC는 미니맵 위(아래에서 276 px),
  //   폰은 퀴즈가 떠 있는 동안(15초까지) 라디오를 잠시 숨긴다
  const qcss = D.createElement('style');
  qcss.textContent = `#city-quiz{position:fixed;right:14px;top:auto;bottom:276px;max-height:calc(100vh - 360px);overflow:auto;transform:translateX(10px);z-index:44;width:min(272px,40vw);padding:10px 12px 9px;border-radius:14px;background:rgba(10,16,28,.9);border:1px solid rgba(255,211,107,.35);color:#f1f5f9;font-size:13px;line-height:1.5;opacity:0;pointer-events:none;transition:opacity .25s,transform .25s}
#city-quiz.on{opacity:1;transform:none;pointer-events:auto}
#city-quiz .qz-k{font-size:12px;font-weight:800;letter-spacing:.06em;color:#ffd36b}
#city-quiz .qz-q{margin:3px 0 7px;font-size:13px;font-weight:700}
#city-quiz .qz-o{display:grid;gap:5px}
#city-quiz button{all:unset;cursor:pointer;padding:6px 10px;border-radius:9px;background:#ffffff14;display:flex;gap:8px;align-items:center}
#city-quiz button:hover{background:#ffffff26}
#city-quiz button kbd{font:800 12px system-ui;color:#0b0f16;background:#ffd36b;border-radius:5px;padding:1px 6px}
#city-quiz .qz-x{position:absolute;right:8px;top:6px;background:none;padding:2px 6px;color:#a8b5c7}
#city-quiz .qz-f{display:flex;justify-content:space-between;margin-top:7px;font-size:12px;color:#a8b5c7}
#city-quiz .qz-f button{background:none;padding:0;color:#a8b5c7;text-decoration:underline}
#city-quiz .qz-r{margin-top:2px;font-weight:700}
#city-quiz .qz-s{font-size:12px;color:#a8b5c7;margin-top:3px}
#city-quiz button:focus-visible{outline:2px solid #ffd36b;outline-offset:2px}
body.ui-z #city-quiz{scale:var(--uiz);transform-origin:100% 50%}
@media (prefers-reduced-motion:reduce){#city-quiz{transition:none}}
body:is(.photo-mode,.ui-modal,.ui-quiet,.map-open,.hm-in,.ci-inside,.road-drive) #city-quiz,
body:has(#ui-coach.open,#ui-nearby[open],#journey-yut-board.on,#ui-menu.open,#ui-place[open],#ph.on,#koop-mot-hud,#god-q,#god-vg,#koop-bd,#quest-hud[style*="block"]) #city-quiz{visibility:hidden!important;pointer-events:none}
body.mb-touch #city-quiz{right:calc(64px + var(--mb-r,0px));width:min(240px,60vw);top:calc(92px + var(--mb-t,0px));transform:translateX(8px);font-size:12px}body.mb-touch #city-quiz.on{transform:none}
body.mb-touch #city-quiz .qz-h{display:none}
body.mb-touch:has(#city-quiz.on) #ui-nearby:not([open]){visibility:hidden!important}
body.mb-touch:has(#city-quiz.on,#journey-radio.on,#city-banner.on) #god-wish{visibility:hidden!important}
body:has(#journey-radio.on,#city-banner.on) #ui-coach.open{opacity:0;visibility:hidden;pointer-events:none;transition:none}
body.mb-touch:has(#city-banner.on) :is(#ui-nearby:not([open]),#toast){visibility:hidden!important}
body.mb-touch :is(#city-banner,#journey-radio):not(.on){transition:none;visibility:hidden}
body:has(#city-banner.on) #gov-chip{visibility:hidden}
body.mb-touch:has(#city-quiz.on,#journey-radio.on,#city-banner.on) :is(#gov-chip,#ui-nearby:not([open])){visibility:hidden!important}
body.mb-touch #city-banner .cb-blurb{display:none}
body.mb-touch.mb-land:has(#city-quiz.on) #journey-radio{box-sizing:border-box;left:calc(var(--edge-x,12px) + 30vw + 6px);transform:none;translate:none;max-width:calc(20vw - var(--edge-x,12px) - 14px);font-size:12px}`; // 21차 비평: 도착 배너(5초) 위에 구정 칩이 겹쳐 깜박였고, 가로 폰에서 퀴즈와 라디오가 160x26 겹쳤다. 배너 동안 칩을 미루고, 퀴즈가 떠 있으면 라디오를 장소 카드와 퀴즈 사이 빈자리에 둔다 // 도착 배너(5초)가 도착 알림('📍 제주')과 같은 말을 하므로 그동안 알림과 칩을 숨긴다 // 19차 비평: 폰에서 반쯤 비치는 퀴즈 카드 밑으로 '주변 활동' 칩이 보였다. 퀴즈가 떠 있는 동안(15초까지) 숨긴다
  D.head.appendChild(qcss);
  const qel = Object.assign(D.createElement('div'), { id: 'city-quiz' });
  // 화면 읽기: 저절로 뜨는 문제라 초점을 뺏지 않는 이름 있는 영역 + 정중한 알림(문제와 결과를 읽어 줌). 보기 단추는 Tab 으로 닿고 1~3 키도 그대로
  qel.setAttribute('role', 'region'); qel.setAttribute?.('aria-label', '도시 퀴즈'); qel.setAttribute?.('aria-live', 'polite');
  D.body.appendChild(qel);
  let quiz = null, qT = 0, afterQuiz = null;
  // 22차 비평: 폰에서 도착 카드가 한꺼번에 쌓였다(라디오 위에 퀴즈). 폰에서는 배너, 라디오, 퀴즈 차례로 하나씩
  // 처음 가이드(#ui-coach)가 열려 있으면 퀴즈가 기다린다. 퀴즈가 가이드를 숨기면 둘 다 안 보이는 때가 있었다 (CI ui 검사)
  const quizCovered = () => D.body?.matches?.('.ui-modal,.photo-mode,.ui-quiet,.map-open,.cb-on,.hm-in,.ci-inside,.road-drive') || (touch() && D.getElementById?.('journey-radio')?.classList?.contains?.('on')) ||
    D.querySelector?.('#ui-coach.open,#ui-nearby[open],#journey-yut-board.on,#ui-menu.open,#ui-place[open],#city-banner.on,#city-cine.on,#ph.on,#koop-mot-hud,#god-q,#god-vg,#koop-bd,#quest-hud[style*="block"]');
  const qkd = e => {
    if (quizCovered()) return;
    if (!quiz || quiz.done || e.shiftKey || e.altKey || e.metaKey || e.ctrlKey) return;
    const i = e.code === GUIDE_KEYS.quizSkip.code ? -1 : quizPick(e.code, QUIZ_N);
    if (i == null || i >= quiz.opts.length) return;
    e.preventDefault?.(); e.stopImmediatePropagation?.(); answer(i);
  };
  function closeQuiz() {
    clearTimeout(qT); qel.classList.remove('on'); quiz = null;
    const f = afterQuiz; afterQuiz = null; if (f) setTimeout(f, 700); // 퀴즈 뒤로 미룬 라디오 (폰)
    globalThis.removeEventListener?.('keydown', qkd, true);
  }
  function answer(i) {
    if (!quiz || quiz.done) return;
    const q = quiz, ok = i === q.ans, R = REWARD;
    q.done = true; clearTimeout(qT);
    qlog.mark(q.city, i < 0 ? -1 : ok ? 1 : 0); save();
    if (i < 0) return closeQuiz();
    if (ok) { try { reward?.(R.quiz[0], R.quiz[1]); } catch {} }
    qel.innerHTML = `<div class="qz-k"><span>${q.name}</span> 퀴즈</div><div class="qz-q">${q.q}</div>`
      + `<div class="qz-r">${ok ? `✅ 정답! 보너스 +${R.quiz[0]} XP, +${R.quiz[1].toLocaleString()}원` : '❌ 아쉬워요. 정답:'} <span>${q.opts[q.ans]}</span></div><div class="qz-s">근거: ${q.src}</div>`;
    lineIcons(qel); qT = setTimeout(closeQuiz, 3200);
    return ok;
  }
  function openQuiz(c, rnd) {
    if (quiz || !qlog.due(typeof c === 'string' ? c : c?.id)) return null;
    const q = qz.make(c, rnd);
    if (!q) return null;
    quiz = q;
    qel.innerHTML = `<button type="button" class="qz-x" data-i="-1" aria-label="퀴즈 넘기기 (Esc)">✕</button><div class="qz-k"><span>${c.name}</span> 퀴즈</div><div class="qz-q">${q.q}</div>`
      + `<div class="qz-o">${q.opts.map((o, i) => `<button type="button" data-i="${i}"><kbd>${i + 1}</kbd><span>${o}</span></button>`).join('')}</div>`
      + `<div class="qz-f"><span class="qz-h">1, 2, 3 키로 답, Esc 넘기기</span><button type="button" data-off="1">퀴즈 그만 보기</button></div>`;
    qel.onclick = e => {
      const b = e.target?.closest?.('button'); if (!b) return;
      if (b.dataset.off) { qlog.off(); save(); if (!quiz.done) { quiz.done = true; qlog.mark(quiz.city, -1); save(); } closeQuiz(); toast?.('🧠 도시 퀴즈를 껐어요. J 창 전국 도시 탭에서 다시 켤 수 있어요'); return; }
      answer(+b.dataset.i);
    };
    qel.classList.add('on');
    globalThis.addEventListener?.('keydown', qkd, true);
    // Do not time out behind the menu or a board. Give the player time to resume.
    const expire = () => {
      if (D.hidden || quizCovered()) qT = setTimeout(expire, 5000);
      else answer(-1);
    };
    qT = setTimeout(expire, 15000);
    return q;
  }
  function queueQuiz(c) {
    if (quiz || !qlog.due(c.id) || !qz.kinds(c).length) return;
    // 알림을 줄였으면 묻지 않음(물은 것으로 치지 않아 나중에 다시 물을 수 있음)
    if (toastLevel !== 'all') return;
    const tryOpen = n => {
      if (toastLevel !== 'all' || quiz || !qlog.due(c.id) || core.current?.id !== c.id) return;
      // 20차 비평: 부산에서 성격 질문 카드(#god-q)와 도시 퀴즈가 겹쳐 둘 다 숫자 키를 받았다. 질문 카드가 떠 있으면 닫힌 뒤에 연다
      if (quizCovered() || (D.getElementById?.('god-vg') || D.getElementById?.('god-q')) && n < 6) return setTimeout(() => tryOpen(n + 1), 5000);
      openQuiz(c);
    };
    setTimeout(() => tryOpen(0), 5600);
  }
  // 퀘스트 창 '전국 도시' 탭: 퀴즈 기록 카드, 꺼 두었으면 '다시 켜기'
  function quizCard() {
    const { asked, right } = qlog.stats(), off = !!core.saved.quizOff;
    return {
      got: right > 0, title: `🧠 도시 퀴즈 (맞힘 ${right}/${asked})`,
      desc: (off ? '꺼 둠. ' : '') + '도시에 처음 닿으면 그 도시 문제 하나 (투어 방문지, 도, 인구 순위, 시장, 열차 노선)',
      btns: [
        ...(off ? [['🧠 퀴즈 다시 켜기', () => { delete core.saved.quizOff; save(); toast?.('🧠 도시 퀴즈를 다시 켰어요'); }]] : []),
        [englishPass() ? 'Local quiz practice' : '우리 고장 퀴즈 연습',async()=>{
          try {
            const {openPractice} = await import('./local-quiz/practice.js');
            // Match the postcard at outlying landmarks without changing arrival stamps.
            const pos = G?.st?.pos;
            const current = (pos && sceneNear(pos.x,pos.z)?.city) ?? core.current?.id;
            openPractice({en:englishPass(),current});
          } catch {
            toast?.(englishPass()?'Could not load practice questions':'연습 문제를 불러오지 못했어요');
          }
        }],
      ],
    };
  }
  // 정상 전망(view-core.js): 산 정상(아틀라스)과 언덕 위 사진 명소 가까이 걸어 올라 지형으로 확인한 높은 곳에 서면 화면 가운데 아래에 작은 안내
  // (돌아가는 화살표, 둘러본 정도, 도심 방향 ◀ ▶). 플레이어가 직접 3/4 바퀴 둘러보면 도장. 카메라는 움직이지 않음(st.camYaw 를 읽기만)
  const view = createViewCore(VIEW_DATA, toXZ, core.saved, VIEW_TOP);
  const vcss = D.createElement('style');
  vcss.textContent = `#view-hint{position:fixed;left:50%;top:62%;transform:translate(-50%,6px);z-index:39;pointer-events:none;padding:8px 14px;border-radius:12px;background:rgba(10,16,28,.72);border:1px solid rgba(255,255,255,.18);color:#fff;font-size:13px;line-height:1.5;text-align:center;opacity:0;transition:opacity .4s,transform .4s}
#view-hint.on{opacity:1;transform:translate(-50%,0)}
#view-hint .vh-a{display:inline-block;font-size:20px;animation:vh-spin 4s linear infinite}
@keyframes vh-spin{to{transform:rotate(-360deg)}}
#view-hint .vh-d{font-size:12px;opacity:.85}
body.ui-z #view-hint{scale:var(--uiz);transform-origin:50% 50%}
@media (prefers-reduced-motion:reduce){#view-hint .vh-a{animation:none}#view-hint{transition:opacity .2s}}
body.photo-mode #view-hint{display:none}`;
  D.head.appendChild(vcss);
  // 전망 안내(#view-hint)는 둘러보기 %가 0.5 s 마다 바뀌어 읽기 알림을 일부러 안 붙임(처음 알림이 같은 말을 알려 줌)
  const vel = Object.assign(D.createElement('div'), { id: 'view-hint' });
  D.body.appendChild(vel);
  const nearCity = (x, z) => nearestCitySource(mtSrc, x, z);
  let vAt = null;
  function checkView(x, z, now = Date.now()) {
    const st = G?.st, walk = !!st && st.mode === 'walk' && st.onGround !== false && !trafficNow()?.riding;
    let ev;
    try { ev = view.step({ x, z, walk, camYaw: st?.camYaw }, G?.heightAt, now); } catch { ev = { at: null }; }
    const R = REWARD;
    if (ev.at) {
      if (vAt !== ev.at) { vAt = ev.at; toast?.(`🏔️ ${ev.at.name}: 높은 곳이에요. 마우스로 천천히 한 바퀴 둘러보면 전망 도장`); }
      const c = nearCity(x, z), r = view.rel(x, z, c.x, c.z, st?.camYaw ?? 0), dir = Math.abs(r) < 0.35 ? '▲' : r > 0 ? '◀' : '▶';
      vel.innerHTML = `<span class="vh-a">⟲</span> 둘러보기 ${Math.round(ev.turned * 100)}%<div class="vh-d">${dir} <span>${c.name}</span> 도심 방향</div>`;
      vel.classList.add('on');
    } else { vAt = null; vel.classList.remove('on'); }
    if (ev.stamped) {
      const { got, n } = view.progress();
      toast?.(`🏔️ 전망 도장: ${ev.stamped.name} (${got}/${n}) +${R.view[0]} XP`);
      if (ev.complete) setTimeout(() => toast?.(`🏆 정상 전망 ${n}곳 모두! +${R.viewAll[0]} XP, ${R.viewAll[1].toLocaleString()}원`), 2400);
      try { reward?.(R.view[0] + (ev.complete ? R.viewAll[0] : 0), R.view[1] + (ev.complete ? R.viewAll[1] : 0)); } catch {}
      save();
    }
    return ev;
  }
  // 퀘스트 창 '전국 도시' 탭: 정상 전망 카드, '다음 전망 지점으로'(위치는 추정이라 도착 뒤 걸어서 꼭대기로)
  // 시티 투어 버스(tour-core.js): 도시마다 3~5곳을 도는 기본 코스와 별도로 불러오는 시군 순환 코스와 산책. J 창 카드에서 고르면 다음 정류장을 지도 목적지로(차에서 Z 자동 주행),
  // 미니맵에 고리 선과 번호 점(번들 지도는 그대로: map.drawMini 를 감싸 그린 뒤 같은 캔버스에 덧그림, 불투명 선이라 겹쳐 그려도 같음), 정류장마다 알림
  const tour = createTourCore(tourCatalog(CITY_DATA.cities, toXZ), core.saved,
    async (id, signal) => {
      const mod = await import(new URL('./district-tour-core.js', import.meta.url).href);
      if (!signal.aborted) return mod.resolveDistrict(id, core.cities, toXZ, signal);
    });
  let tourSelection = null;
  let boundarySelection = null;
  let tourD = null, tourPrevD = null;

  // Boundary circuits reuse the reviewed 48 cross-province round trips. They
  // share the city-world coordinates, but keep their progress in a separate
  // bounded ledger so an ordinary city tour can never mint the same reward.
  const boundaryRoutes = (() => {
    const rows = districtRows(), cities = new Map(core.cities.map(c => [c.id, c]));
    return crossingRows(rows, () => true).map(pair => {
      const [from, to, row, home, away] = pair;
      const first = cities.get(from), last = cities.get(to);
      const link = { id: row[0], name: first.name + ' ↔ ' + last.name, ends: [[home, first], [away, last]] };
      return projectCircuit(row, link, toXZ);
    }).filter(route => route?.boundary);
  })();
  const boundaryStorage = {
    getItem: () => localStorage.getItem(STORE_KEY),
    setItem: (_key, value) => {
      try {
        const next = JSON.parse(value), raw = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
        localStorage.setItem(STORE_KEY, JSON.stringify({ ...raw, boundary: next.boundary }));
      } catch {}
    },
    removeItem: () => {}
  };
  const boundary = createBoundaryTourSession({
    routes: boundaryRoutes, saved: core.saved, storage: boundaryStorage,
    key: 'koreaCityStamps'
  });
  const tourDest = (explicit = true) => {
    const nx = tour.next() || boundary.snapshot().next;
    if (!nx || !nx.stop) { releasePin(tourPrevD); tourD = tourPrevD = null; return; }
    const m = map(); if (!m) return;
    tourPrevD = setPin(m, tourPrevD, { x: nx.stop.x, z: nx.stop.z, label: nx.stop.name }, explicit);
    tourD = tourPrevD?.marker;
  };
  function drawTourRoute(st) {
    const t = tour.active || boundary.core.active, cv = D.getElementById?.('minic'); if (!t || !cv || !st?.pos) return;
    const boundaryActive = !tour.active && !!boundary.core.active;
    const gotNames = boundaryActive ? new Set(boundary.core.got) : null;
    const gotIndices = boundaryActive ? t.stops.map((s, i) => gotNames.has(s.name) ? i : -1).filter(i => i >= 0) : tour.got;
    const nextStop = boundaryActive ? boundary.snapshot().next?.stop : tour.next()?.stop;
    const g = cv.getContext('2d'); if (!g) return;
    // src/map.js drawMini 와 같은 투영(반경, 진행 방향 위, 차에서 내 위치 아래로)
    const Rw = cv.width, hR = Rw * .5, radM = st.mode === 'fly' ? 680 : st.mode === 'drive' ? 320 : 185, ppm = hR / radM;
    const ang = st.miniUp ? 0 : st.camYaw, oy = !st.miniUp && st.mode === 'drive' ? hR * .32 : 0, ca = Math.cos(ang), sa = Math.sin(ang);
    const pt = (x, z) => { const dx = (x - st.pos.x) * ppm, dz = (z - st.pos.z) * ppm; return [hR + dx * ca - dz * sa, hR + oy + dx * sa + dz * ca]; };
    const got = gotIndices, nx = nextStop;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    g.beginPath(); g.arc(hR, hR, hR - 2, 0, Math.PI * 2); g.clip();
    g.lineCap = g.lineJoin = 'round';
    const path = () => { g.beginPath(); t.stops.forEach((s, i) => { const [px, py] = pt(s.x, s.z); i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.closePath(); };
    path(); g.strokeStyle = '#ffffff'; g.lineWidth = 9; g.stroke();
    path(); g.strokeStyle = '#7c3aed'; g.lineWidth = 5; g.stroke();
    g.font = 'bold 15px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    t.stops.forEach((s, i) => {
      const [px, py] = pt(s.x, s.z);
      g.beginPath(); g.arc(px, py, 11, 0, Math.PI * 2);
      g.fillStyle = got.includes(i) ? '#9ca3af' : nx?.name === s.name || nx?.i === i ? '#f59e0b' : '#7c3aed'; g.fill();
      g.lineWidth = 3; g.strokeStyle = '#ffffff'; g.stroke();
      g.fillStyle = '#ffffff'; g.fillText(String(i + 1), px, py + 1);
    });
    g.restore();
  }
  function hookMini() {
    const m = map(); if (!m || m.__tourRoute || typeof m.drawMini !== 'function') return;
    const orig = m.drawMini;
    m.__tourRoute = true;
    m.drawMini = function (st, cam, force) { const r = orig.call(this, st, cam, force); if (r === false) return r; try { drawTourRoute(st); } catch {} return r; };
  }
  // Load only on explicit request or a saved journey.
  let regionalPass, opening, passController;
  const englishPass = () => document.documentElement?.lang === 'en';
  function disposePass() {
    passController?.abort();
    passController = opening = regionalPass = null;
  }
  function loadPass() {
    if (opening) return opening;
    passController = new AbortController();
    const { signal } = passController;
    opening = import('./regional-pass/index.js').then(async module => {
      if (signal.aborted) return;
      const api = await module.connect({ signal, saved:core.saved, save, map, toXZ, toast, position:()=>G?.st?.pos, english:englishPass });
      if (signal.aborted) return;
      if (tour.saved.active && api.active) api.stop();
      regionalPass = api;
      return api;
    }).catch(() => {
      if (signal.aborted) return;
      opening = null;
      toast?.(englishPass() ? 'Could not load journeys' : '여행을 불러오지 못했어요');
    });
    return opening;
  }
  if (core.saved.passTrip && !tour.saved.active) loadPass();
  const regionalButton = () => [englishPass() ? 'Regional journeys' : '지방 여행 수첩',
    async () => { const api = await loadPass(); if (!tour.saved.active) api?.open(); }];
  function startBoundary(id, direction = 1) {
    if (tour.active || boundary.core.active) return null;
    const route = boundaryRoutes.find(r => r.id === id);
    if (!route || !boundary.open(id, { direction, hub: direction === -1 ? route.stops.at(-1).name : route.stops[0].name })) return null;
    boundarySelection = null;
    hookMini(); tourDest(); save();
    const nx = boundary.snapshot().next;
    toast?.(`🧭 ${route.name || id} 도 경계 탐방 시작: ${direction === -1 ? '역방향' : '정방향'}, 다음 거점 ${nx?.stop?.name || ''}`);
    return route;
  }
  function stopBoundary() {
    const snap = boundary.snapshot(), n = snap.visited.length;
    boundary.core.stop(); tourDest(); save();
    if (n) toast?.(`⏸ 도 경계 탐방 저장, ${n}곳 방문`);
    else toast?.('🧭 도 경계 탐방을 그만뒀어요');
  }
  function savedBoundaryRoutes() {
    return boundaryRoutes.map(route => {
      const record = boundary.routeRecord(route.id);
      return record && !record.done && record.visited.length ? { route, record } : null;
    }).filter(Boolean).sort((a, b) => b.record.visited.length - a.record.visited.length || a.route.id.localeCompare(b.route.id));
  }
  function resumeBoundary(id) {
    if (tour.active || boundary.core.active) return null;
    const route = boundaryRoutes.find(r => r.id === id);
    const record = route && boundary.routeRecord(id);
    if (!route || !record || record.done || !record.visited.length) return null;
    const active = record.active || {};
    const direction = active.direction === -1 ? -1 : 1;
    const hub = route.stops.some(s => s.name === active.hub)
      ? active.hub
      : (direction === -1 ? route.stops.at(-1).name : route.stops[0].name);
    if (!boundary.resumeSaved(id, { direction, hub })) return null;
    boundarySelection = null;
    hookMini(); tourDest(); save();
    const next = boundary.snapshot().next;
    toast?.(`▶️ ${route.name || id} 도 경계 탐방 재개: ${record.visited.length}/${route.stops.length}, 다음 거점 ${next?.stop?.name || '누락 구간'}`);
    return route;
  }
  function nearestBoundaryHub(route, x, z) {
    if (!route?.stops?.length || !Number.isFinite(x) || !Number.isFinite(z)) return null;
    return route.stops.reduce((best, stop) => {
      const d = Math.hypot(stop.x - x, stop.z - z);
      return !best || d < best.distance ? { stop, distance: d } : best;
    }, null)?.stop || null;
  }
  function reverseBoundaryAt(x, z) {
    if (tour.active || !boundary.core.active) return null;
    const route = boundary.core.active, hub = nearestBoundaryHub(route, x, z);
    if (!hub || !boundary.resumeAt(hub.name, -1)) return null;
    tourDest(); save();
    toast?.(`↩️ ${hub.name} 거점에서 역방향으로 재개합니다`);
    return hub;
  }
  function revisitBoundary() {
    if (tour.active || !boundary.core.active) return null;
    const snap = boundary.snapshot();
    if (!snap.missing.length || !boundary.revisit(boundary.core.active.id)) return null;
    tourDest(); save();
    toast?.(`🔁 누락 구간 ${boundary.snapshot().missing.length}곳을 재탐방합니다`);
    return boundary.snapshot();
  }
  function boundaryPicker(x, z) {
    const routes = boundaryRoutes.slice().sort((a, b) => {
      const da = Math.hypot(a.stops[0].x - x, a.stops[0].z - z);
      const db = Math.hypot(b.stops[0].x - x, b.stops[0].z - z);
      return da - db;
    }).slice(0, 6);
    if (!boundarySelection?.route) {
      return {
        got: false, title: '🧭 도 경계 탐방',
        desc: '기존 시군 왕복 코스와 겹치지 않는 도 경계 코스예요. 가까운 6개를 표시합니다.',
        btns: routes.map(route => [`🗺️ ${route.name}`, () => { boundarySelection = { route }; }])
      };
    }
    const record = boundary.routeRecord(route.id);
    const hasResume = record && !record.done && record.visited.length;
    return {
      got: false, title: `🧭 ${route.name} 도 경계 탐방`,
      desc: route.stops.map((s, i) => `${i + 1}. ${s.icon} <span>${s.name}</span>`).join(SEP) + (hasResume
        ? `<br>저장된 진행 ${record.visited.length}/${route.stops.length} · 누락 구간을 이어서 탐방할 수 있습니다.`
        : '<br>중간 거점에서 역방향 재개·우회·누락 구간 재탐방을 지원합니다.'),
      btns: [
        ...(hasResume ? [[`▶️ 이어서 탐방 (${record.visited.length}/${route.stops.length})`, () => resumeBoundary(route.id)]] : []),
        ['정방향 출발', () => startBoundary(route.id, 1)],
        ['역방향 출발', () => startBoundary(route.id, -1)],
        ['이전 코스', () => { boundarySelection = null; }],
      ],
    };
  }

  function startTour(id, district) {
    const t = tour.startIfIdle(id, district);
    if (!t) {
      if (tour.saved.active) toast?.('진행 중인 투어를 먼저 마치거나 중단하세요.');
      return null;
    }
    if (regionalPass?.active) regionalPass.stop();
    else if (core.saved.passTrip || (opening && !regionalPass)) {
      // A pending or offline restore has no active API to stop. Retire it
      // before saving, even if this tour ends before the pack arrives.
      disposePass();
      delete core.saved.passTrip;
    }
    hookMini(); tourDest(); save();
    const nx = tour.next();
    if (tour.got.length) toast?.(`🚌 ${tourLabel(t)} 투어 이어가기 ${tour.got.length}/${t.stops.length}, 다음 ${nx.stop.name}`);
    else toast?.(`🚌 ${tourLabel(t)} 시티 투어 출발: ${t.stops.length}곳 한 바퀴 ${fmtD(t.len)}, 첫 정류장 ${nx.stop.name} (지도에 표시, 차에서 Z: 자동 주행)`);
    return t;
  }
  function stopTour() {
    const t = tour.active, n = tour.got.length;
    tour.stop(); tourDest(); save();
    if (!t) return;
    if (n) {
      tourSelection = null;
      toast?.(`⏸ ${tourLabel(t)} 투어 저장, ${n}/${t.stops.length}곳 방문`);
    } else toast?.(`🚌 ${tourLabel(t)} 시티 투어 그만둠`);
  }
  function checkTour(x, z, now = Date.now()) {
    if (boundary.core.active) {
      hookMini(); if (!tourD || tourPrevD.map !== map()) tourDest(false);
      const before = boundary.snapshot(), ev = boundary.step(x, z, now);
      if (!ev) return before.next?.type === 'closure' ? before.next : null;
      if (ev.type === 'complete') {
        toast?.(`🏆 ${before.active?.id || '도 경계'} 완주! 중복 보상 없이 기록을 병합했어요`);
        try { reward?.(REWARD.tour[0], REWARD.tour[1]); } catch {}
      } else if (ev.type === 'stop') {
        toast?.(`🧭 도 경계 거점 ${ev.route.stop.name} 방문, 남은 구간 ${ev.missing.length}곳`);
      }
      tourDest(false); save(); return ev;
    }
    if (!tour.active) { if (!tour.saved.active) regionalPass?.step(x, z); return null; }
    // 다시 불러온 판(저장된 진행 중 투어)도 미니맵 고리와 목적지를 이어 감
    hookMini(); if (!tourD || tourPrevD.map !== map()) tourDest(false);
    const ev = tour.step(x, z, now), R = REWARD;
    if (!ev) return null;
    if (ev.done) toast?.(`🏆 ${tourLabel(ev.tour)} 시티 투어 한 바퀴 완주! ${ev.stop.name}까지 ${ev.total}곳 +${R.tour[0]} XP, ${R.tour[1].toLocaleString()}원`);
    else toast?.(`🚌 ${tourLabel(ev.tour)} 시티 투어 ${ev.n}/${ev.total}: ${ev.stop.name} 도착! 다음 ${ev.next.stop.name} ${fmtD(Math.hypot(ev.next.stop.x - x, ev.next.stop.z - z))}`);
    try { reward?.(ev.done ? R.tour[0] : R.tourStop[0], ev.done ? R.tour[1] : R.tourStop[1]); } catch {}
    tourDest(false);
    save();
    return ev;
  }
  function tourCard(x, z) {
    const boundaryState = boundary.snapshot();
    if (boundary.core.active) {
      const next = boundaryState.next;
      if (next?.type === 'closure' || boundaryState.pending) {
        const choice = boundaryState.pending || next;
        return {
          got: false, title: '🧭 구간 폐쇄 · 우회 선택',
          desc: `${choice.reason}<br>우회 경로를 고르거나 취소하면 같은 거점에서 다시 선택할 수 있어요.`,
          btns: choice.options.map(o => [`↪ ${o.label}`, () => { boundary.choose(o.id); tourDest(); save(); }])
            .concat([['취소', () => { boundary.cancelChoice(); save(); }]]),
        };
      }
      const visited = new Set(boundaryState.visited), route = boundary.core.active;
      return {
        got: false, title: `🧭 ${route.name || route.id} (${visited.size}/${route.stops.length})`,
        desc: route.stops.map(s => `${visited.has(s.name) ? '✅' : boundaryState.next?.stop?.name === s.name ? '➡️' : '⬜'} ${s.icon} <span>${s.name}</span>`).join(SEP),
        btns: [
          ['🧭 다음 거점 표시', () => tourDest()],
          ...(visited.size ? [['↩️ 현재 위치에서 역방향 재개', () => reverseBoundaryAt(x, z)], ['🔁 누락 구간 재탐방', revisitBoundary]] : []),
          [visited.size ? '⏸ 저장하고 멈추기' : '🛑 탐방 그만두기', stopBoundary],
        ],
      };
    }
    if (tourSelection?.boundary) return boundaryPicker(x, z);
    const t = tour.active, done = tour.saved.done;
    const pending = tour.pending;
    if (pending) {
      return {
        got: false, title: '시군 순환 코스',
        desc: '저장한 코스를 불러오고 있습니다. 연결이 끊겼다면 다시 시도하세요.',
        btns: [
          ['다시 시도', () => { if (tour.pending === pending) return tour.restore(); }],
          ['🛑 투어 그만두기', () => { if (tour.pending === pending) stopTour(); }],
        ],
      };
    }
    if (t) {
      const got = tour.got, nx = tour.next();
      return {
        got: false, title: `🚌 ${tourLabel(t)} 시티 투어 (${got.length}/${t.stops.length})`,
        desc: t.stops.map((s, i) => `${got.includes(i) ? '✅' : nx?.i === i ? '➡️' : '⬜'} ${i + 1}. ${s.icon} <span>${s.name}</span>`).join(SEP) + `<br>한 바퀴 ${fmtD(t.len)}, 미니맵 보라색 고리를 따라 정류장 ${TOUR_REACH_M} m 안에 들면 도착`,
        btns: [['🧭 다음 정류장 표시', () => tourDest()], [got.length ? '⏸ 저장하고 멈추기' : '🛑 투어 그만두기', () => stopTour()]],
      };
    }
    const card = tourPicker(tour.tours, done, x, z, tourSelection, value => { tourSelection = value; }, startTour, fmtD, tour.saved.paused);
    if (!tourSelection) {
      const resumes = savedBoundaryRoutes();
      for (const { route, record } of resumes.slice(0, 3).reverse()) {
        card.btns.unshift([`▶️ ${route.name} 이어가기 (${record.visited.length}/${route.stops.length})`, () => resumeBoundary(route.id)]);
      }
      card.btns.unshift(['🧭 도 경계 탐방', () => { tourSelection = { boundary: true }; }]);
      card.btns.unshift(regionalButton());
    }
    return card;
  }
  // 엽서(postcard-core.js): 사진 명소(photo.near) 안이나 정상 전망 꼭대기(view.near 이고 isTop)에서 Shift+P 로 지금 화면을 종이 틀에 넣어
  // 장소 이름, 도시, 날짜(KST)를 찍고 JPEG 로 내려받기(toDataURL, 네트워크 없음). 화면 캔버스는 사진 모드,폰 카메라처럼 그리기 직후 바로 읽음.
  // Shift+P 는 캡처 단계에서 먼저 받아 다른 P 동작으로 안 감(public/life/life.js Shift+J 와 같은 방식), 운전 중은 빼고. 키 듣기는 그런 자리에
  // 서 있는 동안만 붙임(다른 곳의 키 동작과 퀴즈 카드 키 듣기에 손대지 않음). 처음 그 자리에 오면 알림 한 번
  let postKey = null, postOn = false;
  const postSeen = new Set();
  // 지방 사진 명소(scenic-core.js): 광역시 밖 도시 명소(l, p) SCENE_R 안에서 사진 모드(F2)를 켜면 명소 쪽으로 구도를 잡고 엽서 앨범에 담음.
  // F2 는 메뉴(public/ui/menu.js)가 먼저 잡아 멈추므로 키 대신 body.photo-mode 가 켜지는 순간을 0.5 s 확인에서 봄. 엽서(Shift+P)도 여기서 되고 앨범에 담김
  const scenic = scenicSpots(CITY_DATA.cities, toXZ, { projected: core.cities, skipCities: PHOTO_DATA.cities.map(c => c.id), avoid: [...photo.spots, ...view.views] });
  const album = createAlbum(core.saved), sceneSeen = new Set();
  let scenePm = false, sceneDist = null;
  // 가림막 확인(clearShot): 청크 충돌체(streamer.collider) 건물 지붕 아래(roofAt)와 담,벽(push, 랜드마크 제외). src/lazy-entry.js shotBlocked 와 같은 판정
  const sceneTmp = { x: 0, y: 0, z: 0 };
  const sceneBlocked = () => { const c = G?.streamer?.collider; if (!c?.roofAt) return null; return (x, y, z) => { if (c.roofAt(x, z, Infinity, .6, y) > y) return true; if (!c.push) return false; sceneTmp.x = x; sceneTmp.y = y; sceneTmp.z = z; const w = c.push(sceneTmp, 0.3, y); return !!(w && !w.b?._landmark); }; };
  const sceneNear = latitudeIndex(scenic, true, scenic, SCENE_R);
  const sceneId = s => 's:' + s.id;
  const sceneGot = () => scenic.filter(s => album.has(sceneId(s))).length;
  function checkScene(x, z) {
    const s = G?.st?.mode === 'drive' ? null : sceneNear(x, z), pm = !!D.body?.classList?.contains?.('photo-mode');
    if (s && !pm && !album.has(sceneId(s)) && !sceneSeen.has(s.id)) { sceneSeen.add(s.id); toast?.(`🖼️ ${s.name}: F2 사진 모드로 구도 잡기`); }
    const turnedOn = pm && !scenePm, turnedOff = !pm && scenePm; scenePm = pm;
    // 사진 모드를 끄면 구도 잡을 때 바꾼 카메라 거리를 되돌림(그사이 휠로 바꿨으면 그대로)
    if (turnedOff && sceneDist && G?.st && G.st.camDist === sceneDist.set) G.st.camDist = sceneDist.prev;
    if (turnedOff) sceneDist = null;
    return turnedOn && s ? frameScene(s) : null;
  }
  function rewardScene(name) {
    const R = SCENE_REWARD;
    toast?.(`🖼️ 엽서 앨범에 담았어요: ${name} (${sceneGot()}/${scenic.length}) +${R[0]} XP`);
    try { reward?.(R[0], R[1]); } catch {}
  }
  function frameScene(s, now = Date.now()) {
    const st = G?.st; if (!st?.pos) return null;
    const f = sceneFrame(st.pos, s, G?.heightAt);
    st.camYaw = f.yaw; st.camPitch = f.pitch;
    // 카메라 앞 CLEAR_M(6 m) 안 가림막이면 올리고 거리를 바꿔 맑은 자리로(머리 높이는 src/main.js 와 같은 +1.6)
    const T = { x: st.pos.x, y: (st.pos.y ?? 0) + 1.6, z: st.pos.z }, cam = G?.camera;
    const cs = clearShot(T, f.yaw, f.pitch, st.camDist ?? 7, sceneBlocked(), { fov: cam?.fov || 65, aspect: cam?.aspect || 16 / 9, ground: G?.heightAt });
    st.camPitch = cs.pitch;
    if (Number.isFinite(st.camDist) && cs.dist !== st.camDist) { sceneDist = { prev: sceneDist?.prev ?? st.camDist, set: cs.dist }; st.camDist = cs.dist; }
    f.pitch = cs.pitch; f.dist = cs.dist; f.clear = cs.clear;
    const ev = album.add(sceneId(s), s.name, '🖼️', now);
    if (ev.first) rewardScene(s.name);
    else toast?.(`🖼️ ${s.name} 구도를 잡았어요 (앨범에 있어요)`);
    save();
    return { spot: s, ...f, first: ev.first };
  }
  function albumCard(x, z) {
    const ls = album.list(), got = sceneGot(), n = scenic.length;
    const nx = nearestScenic(scenic, x, z, Infinity, s => !album.has(sceneId(s)));
    const day = t => { const d = new Date(t + 9 * 36e5); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };
    return {
      got: got === n, title: `🖼️ 엽서 앨범 (${ls.length})`,
      desc: (ls.length ? ls.slice(0, 12).map(e => `${e.k} <span>${e.p}</span> ${day(e.l)}${e.n > 1 ? ` x${e.n}` : ''}`).join('<br>') : '<span>지방 도시 명소에서 사진 모드(F2)를 켜거나 엽서(Shift+P)를 저장하면 여기에 모여요</span>')
        + (ls.length > 12 ? `<br><span>그 밖에 ${ls.length - 12}장</span>` : '') + `<br><span>지방 사진 명소 ${got}/${n}</span>`,
      btns: nx ? [['🖼️ 다음 사진 명소로', () => { teleport?.(nx.x, nx.z, nx.name); }]] : [],
    };
  }
  function postPlace(x, z) {
    const s = photo.near(x, z); if (s) return { id: 'p:' + s.id, place: s.name, kind: '📸' };
    const v = view.near(x, z);
    try { if (v && view.isTop(x, z, G?.heightAt)) return { id: 'v:' + v.id, place: v.name, kind: '🏔️' }; } catch {}
    const sc = sceneNear(x, z); if (sc) return { id: sceneId(sc), place: sc.name, city: sc.cityName, kind: '🖼️' };
    return null;
  }
  function checkPost(x, z) {
    const pl = postPlace(x, z), k = pl?.id || null;
    const touch = D.body?.classList?.contains?.('mb-touch');
    if (touch && k !== postKey) {
      let offer = D.getElementById?.('journey-post');
      if (!offer && k) {
        offer = D.createElement('div'); offer.id = 'journey-post';
        offer.innerHTML = '<button type="button">엽서 저장</button>';
        offer.onclick = () => makePostcard();
        D.body.appendChild(offer);
      }
      offer?.classList?.toggle('on', !!k);
    }
    if (!touch && k && k !== postKey && !postSeen.has(k)) { postSeen.add(k); setTimeout(() => toast?.(`📮 ${pl.place}: Shift+P 엽서 저장`), 2600); }
    postKey = k;
    if (!!pl !== postOn) { postOn = !!pl; globalThis[postOn ? 'addEventListener' : 'removeEventListener']?.('keydown', postKd, true); }
    return pl;
  }
  function makePostcard(x = G?.st?.pos?.x, z = G?.st?.pos?.z, now = Date.now()) {
    const pl = Number.isFinite(x) ? postPlace(x, z) : null;
    if (!pl) { toast?.('📮 엽서는 사진 명소나 정상 전망 꼭대기에서 Shift+P'); return null; }
    const r = G?.renderer, c = r?.domElement; if (!c?.width) return null;
    try { r.render?.(G.scene, G.camera); } catch {}
    const L = postLayout(c.width, c.height), cv = D.createElement('canvas'); cv.width = L.W; cv.height = L.H;
    const g = cv.getContext?.('2d'); if (!g) return null;
    const tr = s => { try { return globalThis.__i18n?.tr?.(s) ?? s; } catch { return s; } };
    drawPostcard(g, c, c.width, c.height, { place: pl.place, city: pl.city || core.cityAt(x, z)?.name || '', kind: pl.kind, now, tr });
    let url = ''; try { url = cv.toDataURL('image/jpeg', .92); } catch {}
    if (!url) { toast?.('📮 엽서를 만들지 못했어요'); return null; }
    const name = `postcard-${safeName(pl.place)}-${kstStamp(now).file}.jpg`, a = D.createElement('a');
    a.href = url; a.download = name; D.body?.appendChild?.(a); a.click?.(); a.remove?.();
    if (!core.saved.post || typeof core.saved.post !== 'object') core.saved.post = {};
    // Touch and keyboard exports share the F2 album key. Other stamps
    // have their own rewards. Only a successful export can claim this one.
    const firstScene = pl.id.startsWith('s:') && !album.has(pl.id);
    core.saved.post[pl.id] = (core.saved.post[pl.id] || 0) + 1; album.add(pl.id, pl.place, '📮', now); save();
    if (firstScene) rewardScene(pl.place);
    toast?.(`📮 엽서 저장: ${pl.place}`);
    return { name, url, place: pl.place, w: L.W, h: L.H };
  }
  const postKd = e => {
    // 여정 안내의 GUIDE_KEYS.postcard(Shift+P)와 같은 키(tests/journey-guide.mjs 가 맞춤 확인)
    if (e.code !== 'KeyP' || !e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
    // 운전 중 Shift+P 는 차 네온 색 바꾸기(public/carjack/carjack.js)라 그대로 둠
    if (G?.st?.mode === 'drive') return;
    const ae = D.activeElement; if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName || '')) return;
    e.preventDefault?.(); e.stopImmediatePropagation?.();
    if (!e.repeat) makePostcard();
  };
  // 맛보기(taste-core.js): 맛 지도 장소 TASTE_R 안에서 걸을 때(운전 중 아님) Shift+T 로 그 고장 요리 한 그릇. 처음 한 번 XP, 도시 요리 모두면 보너스.
  // 키는 여정 안내 GUIDE_KEYS.taste. 가까이 있을 때만 잡는 키라 평소 T(시간대 바꾸기)는 그대로
  const tasting = createTasting(core.saved, FOOD_DATA, toXZ, tourMeals(regionalMeals())), tasteSeen = new Set();
  const touchMeal = () => D.body?.classList?.contains?.('mb-touch');
  let tasteAt = null, tasteOn = false;
  function onFootForMeal() {
    const mode = G?.st?.mode;
    return (mode === 'walk' || mode === 'run') && !trafficNow()?.riding;
  }
  // Revalidate the exact spot when a touch action fires. The player may have
  // moved since the local city card or the national tasting log was drawn.
  function mealAction(here) {
    return [tasting.saved[here.id] ? '한 그릇 더' : '여기서 맛보기', () => {
      const p = G?.st?.pos;
      if (!onFootForMeal() || !p || tasting.near(p.x, p.z) !== here) return toast?.('시장이나 골목 가까이에서 걸을 때 맛볼 수 있어요.');
      return tasteNow();
    }];
  }
  function mealCard(city, x, z) {
    const { here, last, next } = tasting.local(city.id, x, z);
    const btns = [], known = here && !!tasting.saved[here.id];
    const line = (label, s) => `<br>${s.icon} <span>${label}</span> <span>${esc(s.name)}</span>, <span>${esc(s.dish)}</span>`;
    let desc = '';
    if (here) {
      desc = line(known ? '다시 찾은 맛' : '여기서 맛볼 요리', here);
      if (onFootForMeal()) btns.push(mealAction(here));
      else desc += '<br><span>시장이나 골목 가까이에서 걸을 때 맛볼 수 있어요.</span>';
    } else if (last) desc = line('지난번에 맛본 요리', last);
    const target = here && !known ? null : next || (!here && last);
    if (target) {
      if (next) desc += line('다음 한 끼', target);
      if (map()) btns.push([next ? '다음 맛 지도에 표시' : '다시 갈 곳 표시', () => {
        const m = map(), p = G?.st?.pos;
        if (!m || !p || core.cityAt(p.x, p.z)?.id !== city.id) return toast?.('이 도시에 돌아오면 길을 안내할게요.');
        setMark(m, target, target);
        toast?.(`🧭 ${target.name} ${fmtD(Math.hypot(target.x - p.x, target.z - p.z))}, 지도에 표시`);
      }]);
    }
    return { desc, btns };
  }
  function checkTaste(x, z) {
    const s = onFootForMeal() ? tasting.near(x, z) : null;
    if (s && s.id !== tasteAt?.id && !tasteSeen.has(s.id)) {
      tasteSeen.add(s.id);
      if (touchMeal()) toast?.(`${s.icon} ${s.name}, 전국 도시에서 ${s.dish} 맛보기`);
      else toast?.(tasting.saved[s.id] ? `${s.icon} ${s.name}: Shift+T 로 ${s.dish} 한 그릇 더` : `${s.icon} ${s.name}: Shift+T 로 ${s.dish} 맛보기`);
    }
    tasteAt = s;
    if (!!s !== tasteOn) { tasteOn = !!s; globalThis[tasteOn ? 'addEventListener' : 'removeEventListener']?.('keydown', tasteKd, true); }
    return s;
  }
  function tasteNow(x = G?.st?.pos?.x, z = G?.st?.pos?.z, now = Date.now()) {
    const s = Number.isFinite(x) && onFootForMeal() ? tasting.near(x, z) : null, R = TASTE_REWARD;
    if (!s) {
      if (touchMeal()) toast?.('시장이나 골목 가까이에서 걸을 때 맛볼 수 있어요.');
      else toast?.('😋 맛보기는 맛 지도 시장,먹거리 골목 가까이에서 걸을 때 Shift+T');
      return null;
    }
    const ev = tasting.taste(s, now);
    if (s === mealStop) unmark();
    if (!ev.first) { toast?.(`${s.icon} ${s.dish} 한 그릇 더 (맛보기 기록은 그대로예요)`); return ev; }
    toast?.(`${s.icon} ${s.dish} 맛봤어요: ${s.name} (${ev.got}/${ev.n}) +${R.dish[0]} XP`);
    if (ev.cityDone) setTimeout(() => toast?.(`🏆 ${CITY_NAME[s.city] || s.city} 대표 요리 모두 맛봄! +${R.city[0]} XP, ${R.city[1].toLocaleString()}원`), 2400);
    try { reward?.(R.dish[0] + (ev.cityDone ? R.city[0] : 0), R.dish[1] + (ev.cityDone ? R.city[1] : 0)); } catch {}
    save();
    return ev;
  }
  const tasteKd = e => {
    if (!keyIs(GUIDE_KEYS.taste, e)) return;
    if (G?.st?.mode === 'drive') return;
    const ae = D.activeElement; if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName || '')) return;
    e.preventDefault?.(); e.stopImmediatePropagation?.();
    if (!e.repeat) tasteNow();
  };
  function tasteCard(x, z) {
    const { entries: lg, next: nx } = tasting.journal(x, z), got = lg.length, n = tasting.spots.length;
    const here = tasting.near(x, z), btns = [];
    const regional = here?.regional;
    // A township may be far outside its city's arrival circle. Always expose
    // the local touch action here and recheck position on the actual tap.
    if (regional && onFootForMeal()) btns.push(mealAction(here));
    const target = nx && (!regional || nx !== here) ? nx : null;
    if (target) btns.push(['😋 다음 맛보기로', () => { teleport?.(target.x, target.z, target.name); }]);
    const place = s => s.regional ? ' / <span>' + esc(CITY_NAME[s.city] || s.city) + '</span>' : '';
    const line = s => '<span>' + esc(s.dish) + '</span>, <span>' + esc(s.name) + '</span>' + place(s);
    return {
      got: got === n, title: `${got === n ? '🏆' : '😋'} 맛보기 기록 (${got}/${n})`,
      desc: (lg.length ? lg.slice(-3).map(s => s.icon + ' ' + line(s)).join('<br>')
        : touchMeal() ? '<span>시장이나 먹거리 골목까지 걸어가서 ‘여기서 맛보기’를 누르세요.</span>'
        : '<span>맛 지도 시장,먹거리 골목 가까이에서 Shift+T 로 그 고장 요리를 맛보세요</span>')
        + (regional ? '<br>📍 ' + line(here) : '')
        + (regional && !onFootForMeal() ? '<br><span>시장이나 골목 가까이에서 걸을 때 맛볼 수 있어요.</span>' : '')
        + (target ? '<br>➡️ ' + line(target) : '')
        + (regional || nx?.regional ? '<br><span>지역 특산물로 만든 게임 속 메뉴입니다.</span>' : ''),
      btns,
    };
  }
  // 수집 지도(J 창 🗺️ 수집 지도 탭): 시도마다 도시 도장, 명소, 사진 명소, 맛보기를 세어 도식 지도에 칠함. sel 은 고른 시도 차례(MAP_DATA.provs), -1 이면 없음
  let mapPathsC = null;
  function mapView(sel = -1, { stats = true } = {}) {
    const provs = MAP_DATA.provs;
    const st = mapCollect(provs, { cities: core.cities, saved: core.saved, scenic, albumHas: id => album.has(id), taste: tasting.spots, tasteSaved: tasting.saved }, stats ? undefined : provs[sel] ?? null);
    mapPathsC ||= mapPaths(MAP_DATA);
    let got = 0, n = 0; for (const p of provs) { got += st[p].got; n += st[p].n; }
    const started = provs.filter(p => st[p].got).length, k = sel >= 0 && sel < provs.length ? sel : -1;
    const sw = L => `<i style="display:inline-block;width:10px;height:10px;border-radius:2px;margin:0 3px 0 6px;vertical-align:-1px;background:${LEVEL_FILL[L]}" aria-hidden="true"></i>`;
    const legend = `${sw(0)}<span>아직 없음</span>${sw(2)}<span>조금 모음</span>${sw(4)}<span>모두 모음</span>`;
    const list = provs.map((p, i) => ({ k: i, name: p, got: st[p].got, n: st[p].n, level: mapLevel(st[p].got, st[p].n), label: `🗺️ ${p} ${st[p].got}/${st[p].n}` }));
    let detail = null;
    if (k >= 0) {
      const p = provs[k], s = st[p];
      const body = s.n ? MAP_CATS.filter(c => s[c.key].length).map(c => `${c.icon} <span>${c.name}</span> ${s[c.key].filter(e => e.got).length}/${s[c.key].length}<br>`
        + s[c.key].map(e => `${e.got ? '✅' : '⬜'} <span>${e.name}</span>`).join(SEP)).join('<br>')
        : '<span>이 지도에 모을 것이 없는 곳이에요 (서울 25구는 퀘스트 도감에서 모아요)</span>';
      detail = { got: s.n > 0 && s.got === s.n, title: `${s.n && s.got === s.n ? '🏆' : '🗺️'} ${p} 수집 (${s.got}/${s.n})`, desc: body };
    }
    return {
      got: n > 0 && got === n, title: `🗺️ 수집 지도 (${got}/${n})`,
      desc: mapSvg(MAP_DATA, st, k, mapPathsC, `수집 지도: ${started}개 시도에서 모음 (${got}/${n})`) + legend + '<br><span>지도나 아래 단추에서 시도를 고르면 그곳 목록이 보여요</span>',
      provs: list, detail, stats: stats ? st : undefined,
    };
  }
  function viewCard(x, z) {
    const { got, n } = view.progress(), nx = view.next(x, z);
    return {
      got: got === n, title: `${got === n ? '🏆' : '🏔️'} 정상 전망 (${got}/${n})`,
      desc: view.views.map(v => `${view.saved[v.id] ? '✅' : '⬜'} <span>${v.name}</span>`).join(SEP) + '<br>높은 곳에 걸어 올라 마우스로 한 바퀴 둘러보면 도장',
      go: nx && (() => teleport?.(nx.x, nx.z, nx.name)),
    };
  }
  // 여행 업적(achieve-core.js): J 창 '전국 도시' 탭 맨 위 배지 카드 하나, 놀이마다 배지와 막대, 가장 가까운 못 한 것 하나를 '다음 추천'으로
  function achieveCats() {
    const sm = api.summary(), fT = core.cities.reduce((n, c) => n + c.food.length, 0), pp = pass.progress();
    return [
      { key: 'city', icon: '🎫', name: '도시 도장', got: sm.cities, n: sm.total },
      { key: 'food', icon: '🍜', name: '맛 지도', got: Object.keys(core.saved.food || {}).length, n: fT },
      { key: 'photo', icon: '📸', name: '사진 명소', ...photo.progress() },
      { key: 'view', icon: '🏔️', name: '정상 전망', ...view.progress() },
      { key: 'rail', icon: '🚄', name: '철도 역', ...rail.progress() },
      { key: 'pass', icon: '🚌', name: '교통 패스', got: pp.got, n: pp.n, goal: pp.goal },
      { key: 'souv', icon: '🎁', name: '기념품', ...souv.progress() },
      { key: 'market', icon: '🧺', name: '오일장 구경', got: market.markets.filter(m => marketVisited(savedObj('mktv'), m.name)).length, n: market.markets.length },
      { key: 'fest', icon: '🎉', name: '축제 구경', got: fest.fests.filter(f => savedObj('festv')[f.id]).length, n: fest.fests.length },
      { key: 'tour', icon: '🗺️', name: '시티 투어', got: tour.tours.filter(t => tour.saved.done[t.id]).length, n: tour.tours.length },
    ].map(c => ({ key: c.key, icon: c.icon, name: c.name, got: c.got, n: c.n, goal: c.goal }));
  }
  const centre = c => c?.regions?.[0] || null;
  function achieveCands(x, z, now = Date.now()) {
    const out = [], near = (list, f) => { let b = null, bd = Infinity; for (const it of list) { const p = f(it); if (!p) continue; const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; b = { it, p }; } } return b; };
    const S = core.saved;
    let b = near(core.cities.filter(c => !S.cities?.[c.id]), centre); if (b) out.push({ key: 'city', icon: '🎫', label: `${b.it.name} 도착 도장`, ...b.p });
    b = near(core.cities.flatMap(c => c.food).filter(s => !S.food?.[s.id]), s => s); if (b) out.push({ key: 'food', icon: '🍜', label: b.it.name, ...b.p });
    const ph = photo.next(x, z); if (ph) out.push({ key: 'photo', icon: '📸', label: ph.name, x: ph.x, z: ph.z });
    const vw = view.next(x, z); if (vw) out.push({ key: 'view', icon: '🏔️', label: `${vw.name} 꼭대기`, x: vw.tx ?? vw.x, z: vw.tz ?? vw.z });
    b = near(rail.stations.filter(st => !rail.saved[st.name]), st => st); if (b) out.push({ key: 'rail', icon: '🚄', label: b.it.name, ...b.p });
    if (!pass.progress().done) { b = near(pass.items().filter(i => !i.got), i => centre(core.cities.find(c => c.id === i.city))); if (b) out.push({ key: 'pass', icon: '🚌', label: `${CITY_NAME[b.it.city] || b.it.city} 버스 타기`, ...b.p }); }
    // 장: 오늘이나 앞으로 9일 안 장날이 오는 못 가 본 장, 이름 옆에 언제인지
    b = near(market.markets.filter(m => !marketVisited(savedObj('mktv'), m.name)), m => m);
    if (b) { let k = 0; while (k < 10 && !market.isDay(b.it, now + k * 864e5)) k++; if (k < 10) out.push({ key: 'market', icon: '🧺', label: k ? `${b.it.name} (${k}일 뒤 장날)` : `${b.it.name} (오늘 장날)`, ...b.p }); }
    // 축제: 지금 기간인 것만
    b = near(fest.activeList(now).filter(f => !savedObj('festv')[f.id]), f => f); if (b) out.push({ key: 'fest', icon: b.it.icon, label: b.it.name, ...b.p });
    // 시티 투어: 하고 있으면 다음 정류장을 먼저, 아니면 가장 가까운 안 돈 투어의 출발점
    const nx = tour.next();
    if (nx) out.push({ key: 'tour', icon: '🗺️', label: `시티 투어 다음 정류장 ${nx.stop.name}`, x: nx.stop.x, z: nx.stop.z, prefer: true });
    else {
      const first = nearestUnfinished(tour.tours, tour.saved.done, x, z, tour.saved.paused);
      if (first) {
        const target = first.target(tour.saved.paused?.[first.id]);
        out.push({ key: 'tour', icon: '🗺️', label: `${tourLabel(first)} 시티 투어`, x:target.x, z:target.z });
      }
    }
    return out;
  }
  function achieveCard(x, z, now = Date.now()) {
    const sm = summarize(achieveCats()), nx = suggest(achieveCands(x, z, now), x, z);
    return {
      got: sm.gold === sm.total, title: `🏅 여행 업적 (금 배지 ${sm.gold}/${sm.total}, ${sm.pct}%)`,
      desc: sm.rows.map(barHtml).join('') + (nx ? `<div class="ach-next">💡 다음 추천: ${nx.icon} <span>${nx.label}</span> ${fmtD(nx.d)}</div>` : '<div class="ach-next">🎉 지금 할 수 있는 것은 모두 했어요</div>'),
      next: nx,
      btns: nx ? [['🧭 추천 지도에 표시', () => { const m = map(); if (m) m.dest = { x: nx.x, z: nx.z, label: nx.label }; toast?.(`🧭 ${nx.label} ${fmtD(nx.d)}, 지도에 표시`); }], ['🚀 추천으로 가기', () => teleport?.(nx.x, nx.z, nx.label)]] : [],
      rows: sm.rows,
    };
  }
  const acss = D.createElement('style');
  acss.textContent = '.ach-row{margin:3px 0;font-size:13px}.ach-h{display:flex;align-items:baseline;gap:4px;white-space:nowrap}.ach-h span{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}.ach-h .line-ic{flex:none;align-self:center;margin:0 .1em}.ach-h em{flex:none;margin-left:auto;font-style:normal;opacity:.8;font-variant-numeric:tabular-nums}.ach-bar{height:6px;border-radius:3px;background:rgba(255,255,255,.18);overflow:hidden;margin-top:2px}.ach-bar i{display:block;height:100%;background:linear-gradient(90deg,#f59e0b,#fde68a)}.ach-next{margin-top:6px;font-size:13px;opacity:.95}';
  D.head?.appendChild?.(acss);
  // 역 수집가(metro-core.js, 데이터 metro-data.js): 지방 도시철도는 탈 수 없으니 걸어서 역 출입구 30 m 안에 들면 그 역 수집.
  // 노선마다 배지(achieve-core 단계: 하나 🥉, 절반 🥈, 모두 🥇), 노선을 다 모으면 보상, 도시 노선을 모두 모으면 도시 완성
  const metro = createMetroCollector(METRO_DATA, core.saved);
  function checkMetro(x, z, now = Date.now()) {
    const st = G?.st;
    if (st && (st.mode !== 'walk' || trafficNow()?.riding)) return null;
    const ev = metro.step(x, z, now), R = REWARD;
    if (!ev) return null;
    toast?.(`🚇 역 수집: ${ev.station.name} (${ev.lines.map(l => `${l.line.name} ${l.got}/${l.n}`).join(', ')})`);
    let xp = R.metro[0], won = R.metro[1];
    for (const l of ev.lines) if (l.done) { xp += R.metroLine[0]; won += R.metroLine[1]; setTimeout(() => toast?.(`🥇 ${l.line.name} 역을 모두 모았어요! +${R.metroLine[0]} XP, ${R.metroLine[1].toLocaleString()}원`), 2400); }
    if (ev.cityDone) { xp += R.metroCity[0]; won += R.metroCity[1]; setTimeout(() => toast?.(`🏆 ${ev.station.city} 도시철도 역 수집 완성! +${R.metroCity[0]} XP, ${R.metroCity[1].toLocaleString()}원`), 4800); }
    try { reward?.(xp, won); } catch {}
    save();
    return ev;
  }
  let stationDirectory;
  async function openStations(x, z) {
    if (stationDirectory) return;
    const request = stationDirectory = new AbortController();
    const done = () => { if (stationDirectory === request) stationDirectory = null; };
    try {
      const { openDirectory } = await import('./metro-services/view.js');
      if (!request.signal.aborted) openDirectory({
        metro, x, z, map, en:englishPass(), signal:request.signal, done,
      });
    } catch {
      done();
      if (!request.signal.aborted) toast?.(englishPass() ?
        'Could not open station facilities' : '역 편의시설을 불러오지 못했어요.');
    }
  }
  function metroCard(x, z) {
    const p = metro.progress(), nx = metro.next(x, z);
    const rows = [...new Set(metro.lines.map(l => l.city))].map(city => `<div class="ach-next"><b><span>${city}</span></b></div>` + metro.cityLines(city).map(l => {
      const lp = metro.lineProgress(l), t = tier(lp.got, lp.n);
      return barHtml({ badge: TIERS[t], icon: '🚇', name: l.name, got: lp.got, goal: lp.n, frac: lp.got / lp.n });
    }).join('')).join('');
    const btns = nx ? [['🧭 가까운 역 지도에 표시', () => { const m = map(); if (m) m.dest = { x: nx.x, z: nx.z, label: nx.station.name }; toast?.(`🧭 ${nx.station.name} ${fmtD(nx.d)}, 지도에 표시`); }]] : [];
    btns.push([englishPass() ? 'Metro station facilities' : '도시철도역 편의시설', () => openStations(x, z)]);
    return {
      got: p.lines === p.nLines, title: `🚇 역 수집가 (${p.got}/${p.n}역, 노선 ${p.lines}/${p.nLines})`,
      desc: rows + `<div class="ach-next">지방 도시철도는 탈 수 없어요. 걸어서 역 출입구 ${METRO_R} m 안에 들면 그 역 수집${nx ? `<br>💡 가장 가까운 안 간 역: <span>${nx.station.name}</span> ${fmtD(nx.d)}` : ''}</div>`,
      btns,
      next: nx,
    };
  }
  // 해돋이, 해넘이 도장(sun-core.js): 바닷가 해돋이 5곳, 해넘이 2곳. 시간대(T)가 맞고 해 쪽을 바라보면 도장. 처음 오면 알림 한 번,
  // 카드에 실제 오늘 시각(계산). 카메라와 시간대는 읽기만 함(바꾸지 않음)
  const sun = createSunSpots({ cities: CITY_DATA.cities, photo: PHOTO_DATA.cities, views: VIEW_DATA.views, tops: VIEW_TOP }, toXZ, core.saved);
  let sunHint = null;
  function checkSun(x, z, now = Date.now()) {
    const st = G?.st, ev = sun.step({ x, z, ok: !st || st.mode !== 'fly', camYaw: st?.camYaw, tod: G?.env?.tod }, now), R = REWARD;
    const at = ev.at;
    if (at && at.id !== sunHint && !ev.done && !ev.stamped) {
      const rise = at.kind === 'rise', t = sun.todayTime(at, now);
      // 19차 비평: 키보드 없는 폰에 'T 키' 안내가 떴다. 터치면 미니맵 옆 시계를 누르라고
      const tk = D.body?.classList?.contains?.('mb-touch');
      toast?.(rise ? (tk ? `🌅 ${at.name}: 해돋이 명소. 시계를 눌러 아침으로 바꾸고 동쪽을 보면 도장 (오늘 해돋이 ${t})` : `🌅 ${at.name}: 해돋이 명소예요. T 키로 아침 시간대로 바꾸고 동쪽 바다를 바라보면 도장 (실제 오늘 해돋이 ${t}, 계산)`)
        : tk ? `🌇 ${at.name}: 해넘이 명소. 시계를 눌러 노을로 바꾸고 서쪽을 보면 도장 (오늘 해넘이 ${t})` : `🌇 ${at.name}: 해넘이 명소예요. T 키로 노을 시간대로 바꾸고 서쪽 바다를 바라보면 도장 (실제 오늘 해넘이 ${t}, 계산)`);
    }
    sunHint = at ? at.id : null;
    if (ev.stamped) {
      const { got, n } = sun.progress(), s = ev.stamped;
      toast?.(s.kind === 'rise' ? `🌅 해돋이 도장: ${s.name} (${got}/${n}) +${R.sun[0]} XP` : `🌇 해넘이 도장: ${s.name} (${got}/${n}) +${R.sun[0]} XP`);
      if (ev.complete) setTimeout(() => toast?.(`🏆 해돋이, 해넘이 ${n}곳 모두! +${R.sunAll[0]} XP, ${R.sunAll[1].toLocaleString()}원`), 2400);
      try { reward?.(R.sun[0] + (ev.complete ? R.sunAll[0] : 0), R.sun[1] + (ev.complete ? R.sunAll[1] : 0)); } catch {}
      save();
    }
    return ev;
  }
  function sunCard(x, z, now = Date.now()) {
    const { got, n } = sun.progress(), nx = sun.next(x, z);
    return {
      got: got === n, title: `${got === n ? '🏆' : '🌅'} 해돋이, 해넘이 (${got}/${n})`,
      desc: sun.spots.map(s => `${sun.saved[s.id] ? '✅' : '⬜'} ${s.kind === 'rise' ? '🌅' : '🌇'} <span>${s.name}</span> <span>${s.kind === 'rise' ? '해돋이' : '해넘이'} ${sun.todayTime(s, now)}</span>`).join(SEP)
        + '<br>바닷가에서 T 키로 시간대를 아침(해돋이)이나 노을(해넘이)로 바꾸고 해 쪽 바다를 바라보면 도장. 시각은 오늘 실제 시각(계산, 추정)',
      btns: nx ? [['🧭 가까운 곳 지도에 표시', () => { const m = map(); if (m) m.dest = { x: nx.spot.x, z: nx.spot.z, label: nx.spot.name }; toast?.(`🧭 ${nx.spot.name} ${fmtD(nx.d)}, 지도에 표시`); }]] : [],
      next: nx,
    };
  }
  // 지역 라디오(radio-core.js): 광역시에 들어서고 RADIO_DELAY(배너,계절 연출 뒤) 지나서 작은 라디오 칸 하나(8 s, 알림 1.8 s 로는 못 읽음).
  // 게임 상태만 읽음: 둘레 움직이는 차 수, 시간대, 날씨, 달, 그 도시 안 오늘 장날,축제,야시장. 같은 도시는 30분 안에 다시 안 함
  const radioGate = createRadioGate(), radio = D.createElement('div');
  radio.id = 'journey-radio';
  radio.setAttribute?.('role', 'status'); radio.setAttribute?.('aria-live', 'polite'); radio.setAttribute?.('aria-atomic', 'true');
  const rcss = D.createElement('style');
  /* 20차 비평: PC 부산에서 라디오 카드가 왼쪽 아래 소원 카드(#god-wish)를 덮었다(168x60). 소원 카드가 있으면 그 오른쪽에 */
  rcss.textContent = '#journey-radio{position:fixed;left:16px;bottom:120px;z-index:39;max-width:min(360px,80vw);padding:8px 12px;border-radius:10px;background:rgba(20,24,32,.82);color:#fff;font-size:13px;line-height:1.45;pointer-events:none;opacity:0;transition:opacity .4s}#journey-radio.on{opacity:1}#journey-radio b{display:block;margin-bottom:2px;color:#fde68a}body:not(.mb-touch) #journey-radio{left:104px}body.mb-touch #journey-radio{bottom:auto;top:calc(200px + var(--mb-t,0px));left:calc(12px + var(--mb-l,0px));max-width:min(300px,calc(100vw - 100px))}@media (orientation:landscape){body.mb-touch #journey-radio{top:calc(56px + var(--mb-t,0px));left:50%;transform:translateX(-50%);max-width:min(280px,34vw)}}body.cb-on #journey-radio,body:has(#city-banner.on,#city-cine.on) #journey-radio{visibility:hidden}body.ui-z #journey-radio{scale:var(--uiz);transform-origin:0 100%}body:not(.mb-touch):has(#god-wish) #journey-radio{left:356px;max-width:min(360px,calc(100vw - 600px))}';
  D.head?.appendChild?.(rcss); D.body?.appendChild?.(radio);
  let radioT = 0, radioLast = null, panelOpen = false, delayed = null;
  // Give the controls priority, then resume the local broadcast only
  // if we are still in its city. Refresh the traffic and weather on exit.
  function busPanelChanged(open) {
    if (panelOpen === open) return;
    panelOpen = open;
    if (open) {
      if (radio.classList?.contains?.('on')) {
        clearTimeout(radioT); radio.classList.remove('on');
      } else delayed = null;
      return;
    }
    const waiting = delayed, p = G?.st?.pos;
    delayed = null;
    if (!waiting || !p || toastLevel !== 'all') return;
    const city = core.cityAt(p.x,p.z);
    if (city && city.id === waiting.city) showRadio(waiting.card || radioCompose(radioState(city,p.x,p.z)), waiting.ms);
  }
  const esc = t => String(t).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
  function radioState(city, x, z, now = Date.now()) {
    let cars = null;
    try {
      const ag = trafficNow()?.agents;
      if (Array.isArray(ag)) cars = ag.filter(a => a?.active && !a.parked && a.motion && Math.hypot(a.motion[4] - x, a.motion[6] - z) < RADIO_R).length;
    } catch {}
    const mk = market.markets.find(m => marketCity(m).id === city.id && market.isDay(m, now));
    const fs = festFor(city.id, now);
    const dow = new Date(now + 9 * 36e5).getUTCDay(), nm = night.markets.find(m => m.city === city.id && (!m.dows || m.dows.includes(dow)));
    let weather = null; try { weather = G?.weather?.mode ?? null; } catch {}
    return { city: city.name, cars, tod: G?.env?.tod, weather, month: kstMonth(now), market: mk?.name || null, fest: fs?.name || null, night: nm?.name || null };
  }
  function showRadio(r, ms = 8000) {
    if (toastLevel !== 'all') return;
    const p = G?.st?.pos;
    delayed = { city:p && core.cityAt(p.x,p.z)?.id, card:ms === TRIVIA_MS ? r : null, ms };
    if (panelOpen) return;
    if (touch() && quiz && !quiz.done && qel.classList?.contains?.('on')) { afterQuiz = () => { const q = G?.st?.pos; if (q && core.cityAt(q.x, q.z)?.id === delayed?.city) showRadio(r, ms); }; return; }
    radioLast = r;
    radio.innerHTML = `<b>${esc(r.title)}</b>` + r.lines.map(l => `<div>${l.icon} <span>${esc(l.text)}</span></div>`).join('');
    lineIcons(radio); radio.classList.add('on'); clearTimeout(radioT); radioT = setTimeout(() => { radio.classList.remove('on'); radioT = setTimeout(() => { if (!radio.classList.contains('on')) radio.innerHTML = ''; }, 600); }, ms);
    radioCity = delayed.city;
  }
  // 19차 비평: 서귀포에 '부산 지역 라디오' 카드가 남았다. 그 도시를 떠나면(순간이동 포함) 바로 내린다
  let radioCity = null;
  radioChkRef = () => { /* 도시 순찰(setInterval 하나)에서 부른다. 따로 타이머를 돌리면 시험의 타이머 흉내가 끝나지 않는다 */ const p = G?.st?.pos; if (!p) return; const here = core.cityAt(p.x, p.z)?.id; if (quiz && !quiz.done && quiz.city && here !== quiz.city) closeQuiz(); /* 떠난 도시의 퀴즈도 내린다 (묻지 않은 것으로) */ if (radio.classList?.contains?.('on') && radioCity && here !== radioCity) { clearTimeout(radioT); radio.classList.remove('on'); radio.innerHTML = ''; delayed = null; } };
  // 오늘의 도시(today-core.js): 지금 있는 지방 도시, 서울이면 가장 가까운 도시. 날씨,장날,축제,야시장,맛은 다른 놀이의 데이터,계산 그대로
  function todayState(city, now = Date.now(), x, z) {
    const K = kstYMD(now), day = 864e5;
    const mine = market.markets.filter(m => marketCity(m).id === city.id), today = mine.filter(m => market.isDay(m, now));
    // A rural market may sit outside the stamp radius of its municipality.
    // Prefer the same active market as the proximity card at that location.
    const local = Number.isFinite(x + z) && market.nearToday(x, z, now);
    if (local && marketCity(local).id === city.id && today[0] !== local) {
      const i = today.indexOf(local);
      if (i >= 0) today.splice(i, 1);
      today.unshift(local);
    }
    let nextMarket = null;
    if (!today.length) for (let k = 1; k <= NEXT_MARKET_DAYS && !nextMarket; k++) { const t = now + k * day, m = mine.find(q => market.isDay(q, t)); if (m) { const D = kstYMD(t); nextMarket = { m: D.m, d: D.d, name: m.name }; } }
    const fs = festFor(city.id, now), ll = CITY_DATA.cities.find(c => c.id === city.id);
    let nearFest = null;
    if (!fs && ll) {
      const [cx, cz] = toXZ(ll.lat, ll.lon);
      for (const f of fest.activeList(now)) { if (festCity.get(f.id)) continue; const d = Math.hypot(f.x - cx, f.z - cz); if (d < F_NEAR_M && (!nearFest || d < nearFest.d)) nearFest = { name: f.name, km: Math.round(d / 1000), d, f }; }
    }
    let nextFest = null;
    if (!fs) for (let k = 1; k <= NEXT_FEST_DAYS && !nextFest; k++) { const t = now + k * day, f = festFor(city.id, t); if (f) { const D = kstYMD(t); nextFest = { m: D.m, d: D.d, name: f.name }; } }
    const hm = h => `${Math.floor(h)}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
    const nm = night.markets.find(m => m.city === city.id && (!m.dows || m.dows.includes(K.dow)));
    let sun = null; try { const t = ll && sunTimes(ll.lat, ll.lon, K.y, K.m, K.d); if (t) sun = { rise: sunHHMM(t.rise), set: sunHHMM(t.set) }; } catch {}
    const fd = FOOD_DATA.cities.find(c => c.id === city.id), dish = fd?.dishes?.length ? fd.dishes[Math.floor((now + 9 * 36e5) / day) % fd.dishes.length][0] : null;
    let weather = null; try { weather = G?.weather?.mode ?? null; } catch {}
    return { m: K.m, d: K.d, dow: K.dow, weather, month: K.m, sun, markets: today.map(m => m.name), nextMarket, fest: fs?.name || null, nextFest, nearFest: nearFest && { name: nearFest.name, km: nearFest.km }, night: nm ? { name: nm.name, from: hm(nm.hours[0]), to: hm(nm.hours[1]) } : null, dish, go: today[0] || fs || nearFest?.f || null };
  }
  function todayCard(x, z, now = Date.now()) {
    // Only the guide follows the market. Arrival stamps keep their own radius.
    const local = market.nearSite(x, z, VISIT_M);
    const here = local ? marketCity(local) : core.cityAt(x, z), city = here || nearCity(x, z)?.city;
    if (!city) return null;
    const st = todayState(city, now, x, z), go = st.go;
    // A market may be outside its owner's arrival circle. Keep the local
    // tasting button reachable on touch without changing arrival stamps.
    const tastingSpot = tasting.near(x, z);
    const owner = tastingSpot?.regional ? core.cities.find(c => c.id === tastingSpot.city) : here;
    const meal = owner ? mealCard(owner, x, z) : null;
    const btns = go ? [[st.markets.length ? '🧺 오늘 장으로' : '🎉 지금 축제로', () => { teleport?.(go.x, go.z, go.name); }]] : [];
    if (meal) btns.push(...meal.btns);
    return {
      got: false, title: here ? `📰 오늘의 ${city.name}` : `📰 오늘의 ${city.name} (가장 가까운 도시)`,
      desc: todayLines(meal?.desc ? { ...st, dish: null } : st).map(l => `${l.icon} <span>${esc(l.text)}</span>`).join('<br>') + (meal?.desc || ''),
      state: st, btns,
    };
  }
  function checkRadio(x, z, now = Date.now()) {
    const c = core.cityAt(x, z);
    if (!radioGate(c?.name || null, now)) return false;
    // 늦게: 배너와 계절 연출(2.6 s)이 날씨를 바꾼 뒤의 상태로. 그사이 도시를 떠났으면 안 함
    setTimeout(() => {
      const p = G?.st?.pos, px = p?.x ?? x, pz = p?.z ?? z;
      if (core.cityAt(px, pz)?.id !== c.id) return;
      showRadio(radioCompose(radioState(c, px, pz)));
    }, RADIO_DELAY);
    return true;
  }
  // 라디오 지역 상식(trivia-core.js): 폰 음악이 곡 사이에 보내는 koop:song-break 에, 광역시 안이면 그 도시 사실 한 가지와 출처(12 s).
  // 라디오와 같은 알림 설정(모두일 때만). 도시마다 차례로 돌며 저장(saved.trivia)
  const trivia = createTrivia(core.saved);
  function songBreak(x, z) {
    const c = core.cityAt(x, z);
    if (!c || !TRIVIA_CITIES.includes(c.id) || toastLevel !== 'all') return null;
    const f = trivia.next(c.id); if (!f) return null;
    save(); showRadio(triviaCard(c.name, f), TRIVIA_MS);
    return f;
  }
  globalThis.addEventListener?.('koop:song-break', e => {
    const p = G?.st?.pos;
    // Don't lower the next song for an absent, muted or deferred card.
    if (p && songBreak(p.x, p.z) && !panelOpen && e?.detail) e.detail.shown = true;
  });
  // 숨은 명소 핀(legend-core.js, 자리는 legend-data.js): 광역시마다 3~5곳(항만 크레인, 포구 어선, 강변길, 환승역,종점역, 시장 아케이드, 야시장).
  // 그 도시 안이면 미니맵에 핀: 번들 미니맵 캔버스(#minic)는 건드리지 않고 #mini 안에 겹친 내 캔버스(#legend-mini, 클릭 통과)에 그림.
  // map.drawMini 를 감싸 미니맵이 그려질 때마다 같은 투영으로 다시 그림(시티 투어 고리와 따로). 날지 않고 닿으면 발견 +XP. J 창 카드
  const legends = createLegends(core.saved);
  // 광역시 도장 목록(위치는 그대로라 한 번만): 도착, 숨은 명소, 맛 지도, 사진 명소, 정상 전망, 동네 이야기, 해돋이,해넘이, KTX,SRT 역. [저장 묶음, id]
  const sources = cityStampSources(core, photo, view, legends, sun, rail);
  const makeShelf = saved => createShelf(saved, id => sources.shelf.get(id).map(([g, k]) => !!saved[g]?.[k]));
  shelf = makeShelf(core.saved);
  shelf.sync(true);
  // 동네 영웅(hero-core.js): 자리는 명소(spot), 동네 이야기(legend), 맛 지도 시장(food) 이름으로 찾음(새 좌표 없음)
  const heroPlace = (kind, name, city) => {
    // Tour stop names repeat across provinces. Resolve against the matching
    // circuit only and leave the player's tour progress untouched.
    if (kind === 'tour') {
      const stop = tour.tours.find(t => t.id === city)?.stops.find(s => s.name === name);
      return stop && { x: stop.x, z: stop.z };
    }
    if (kind === 'spot') { for (const c of core.cities) { const s = c.spots.find(q => q.name === name); if (s) return { x: s.x, z: s.z }; } return null; }
    if (kind === 'legend') { for (const c of core.cities) { const p = legends.ofCity(c.id).find(q => q.name === name); if (p) return { x: p.x, z: p.z }; } return null; }
    if (kind === 'food') { for (const c of FOOD_DATA.cities) { const s = c.spots.find(q => q[0] === name); if (s) { const [x, z] = toXZ(s[2], s[3]); return { x, z }; } } return null; }
    return null;
  };
  heroes = createHeroes(core.saved, resolveHeroes(heroPlace));
  // 5번째 도장을 모은 다음 확인(0.5 s 폴 맨 앞이라 그 도장 알림,보상 다음): 알림(+XP 라 '조용히'에도 보임)과 보상, 저장
  function checkShelf(now = Date.now()) {
    if (!shelf) return [];
    const nw = shelf.sync(false, now), R = SHELF_REWARD;
    for (const it of nw) { toast?.(`🎁 ${CITY_NAME[it.id] || it.id} 기념품 선반: ${it.icon} ${it.name} +${R[0]} XP`); try { reward?.(R[0], R[1]); } catch {} }
    if (nw.length) save();
    return nw;
  }
  // J 창 '전국 도시' 탭: 선반 한 칸에 도시 하나(받으면 아이콘과 이름, 아직이면 🔒 와 도장 수)
  const shelfCss = D.createElement?.('style');
  if (shelfCss) { shelfCss.textContent = '.sh-row{display:flex;flex-wrap:wrap;gap:4px;padding:4px 4px 6px;border-bottom:5px solid #8a5a33;border-radius:2px;background:linear-gradient(#0000 70%,#8a5a3322)}.sh-slot{flex:1 1 30%;min-width:58px;text-align:center;font-size:11px;line-height:1.25;opacity:.55}.sh-slot.on{opacity:1}.sh-slot b{display:block;font-size:22px}'; D.head?.appendChild?.(shelfCss); }
  // 동네 영웅: 곁(HERO_R)을 걸을 때 알림 한 번(세션), Shift+R 로 말 걸기(키는 곁에서만 잡음, 평소 R 은 그대로).
  // 부탁 장소(STEP_R)에 닿으면(걷거나 운전, 나는 중 아님) 다음 부탁, 셋째를 끝내면 그 도시 동네 영웅 도장. 영웅 350 m 안이면 간단한 사람 모양(그리기 2번)
  const heroSeen = new Set(), FIG_R = 350, FIG_DROP = 500;
  let heroOn = false, heroFig = null;
  const heroAt = (x, z) => (heroes && G?.st?.mode !== 'fly' && G?.st?.mode !== 'drive' ? heroes.near(x, z) : null);
  const heroKd = e => {
    if (!keyIs(GUIDE_KEYS.hero, e)) return;
    if (G?.st?.mode === 'drive') return;
    const ae = D.activeElement; if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName || '')) return;
    e.preventDefault?.(); e.stopImmediatePropagation?.();
    if (!e.repeat) heroTalk();
  };
  function heroFigure(x, z) {
    if (heroFig && Math.hypot(heroFig.h.x - x, heroFig.h.z - z) > FIG_DROP) {
      heroFig.off?.(); G.scene?.remove?.(heroFig.g);
      for (const o of heroFig.g.children) { o.geometry?.dispose?.(); o.material?.dispose?.(); }
      heroFig = null;
    }
    if (heroFig || !G?.THREE || !G?.scene) return;
    const h = heroes.near(x, z, FIG_R); if (!h) return;
    const T = G.THREE, g = new T.Group(), y = G.heightAt?.(h.x, h.z) ?? 0;
    // 다리 둘, 몸통, 팔 둘 (멀리서 보는 모양: 가까이의 아바타와 같은 키와 옷 색)
    const body = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }), 5), o = new T.Object3D(), col = new T.Color();
    [[.15, .8, .18, -.1, .4, 0x3c3d45], [.15, .8, .18, .1, .4, 0x3c3d45], [.36, .62, .22, 0, 1.08, h.color], [.1, .62, .12, -.24, 1.06, 0x77736c], [.1, .62, .12, .24, 1.06, 0x77736c]].forEach(([w, t, d, bx, by, c], i) => {
      o.position.set(bx, by, 0); o.scale.set(w, t, d); o.updateMatrix(); body.setMatrixAt(i, o.matrix); body.setColorAt(i, col.setHex(c));
    });
    const head = new T.Mesh(new T.SphereGeometry(0.125, 10, 8), new T.MeshStandardMaterial({ color: 0xe0b89a, roughness: 0.7 }));
    head.position.set(0, 1.53, 0);
    g.add(body, head); g.position.set(h.x, y, h.z); g.name = 'journey-local-hero';
    G.scene.add(g); heroFig = { h, g };
    heroFig.off = standIn({ key: 'hero-' + h.city, role: { '🎣': 'fisher', '👵': 'vendor', '🚕': 'driver', '🌳': 'gardener' }[h.icon] || 'vendor', color: h.color, greet: true,
      x: h.x, y, z: h.z, yaw: 0, onShow: on => { g.visible = !on; } });
  }
  function checkHero(x, z) {
    if (!heroes) return null;
    const h = heroAt(x, z);
    if (h && !heroSeen.has(h.city)) { heroSeen.add(h.city); toast?.(`🦸 ${h.who}: Shift+R 로 말 걸기`); }
    if (!!h !== heroOn) { heroOn = !!h; globalThis[heroOn ? 'addEventListener' : 'removeEventListener']?.('keydown', heroKd, true); }
    heroFigure(x, z);
    if (G?.st?.mode === 'fly') return h;
    const R = HERO_REWARD;
    for (const ev of heroes.tick(x, z)) {
      if (ev.done) {
        toast?.(`🦸 ${ev.h.city} 동네 영웅 도장: ${ev.h.who}의 부탁 모두 끝냄! +${R.done[0]} XP, ${R.done[1].toLocaleString()}원`);
        setTimeout(() => toast?.(`🗨️ ${ev.h.who}의 말: ${THANKS}`), 1500);
        try { reward?.(R.done[0], R.done[1]); } catch {}
      } else {
        toast?.(`✅ ${ev.h.who} 부탁 ${ev.k}/${STEPS} 끝: ${ev.did.task} +${R.step[0]} XP`);
        setTimeout(() => toast?.(`📝 ${ev.h.who} 부탁 (${ev.k + 1}/${STEPS}): ${ev.next.task}`), 1500);
        try { reward?.(R.step[0], R.step[1]); } catch {}
      }
      save();
    }
    return h;
  }
  function heroTalk(x = G?.st?.pos?.x, z = G?.st?.pos?.z) {
    const h = Number.isFinite(x) ? heroAt(x, z) : null;
    if (!h) { toast?.('🦸 동네 영웅은 광역시 곳곳과 지방 명소에 있어요. 걸어서 곁에 가면 Shift+R'); return null; }
    const t = heroes.talk(h);
    if (t.start) { toast?.(`🗨️ ${h.who}의 말: ${h.hello}`); setTimeout(() => toast?.(`📝 ${h.who} 부탁 (1/${STEPS}): ${t.step.task}`), 1500); save(); }
    else if (t.remind) toast?.(`📝 ${h.who} 부탁 (${t.k + 1}/${STEPS}): ${t.step.task}`);
    else toast?.(`🗨️ ${h.who}의 말: ${THANKS}`);
    return t;
  }
  // J 창 '전국 도시' 탭: 영웅마다 한 줄(만남 전, 부탁 n/3, 도장), 아직 안 끝낸 가장 가까운 영웅(또는 지금 부탁 자리)으로 가기
  function heroCard(x = G?.st?.pos?.x ?? 0, z = G?.st?.pos?.z ?? 0) {
    const p = heroes.progress(), rows = heroes.heroes.map(h => {
      const k = heroes.state(h.city), st = k == null ? '아직 못 만남' : k >= STEPS ? '✅ 도장' : `부탁 ${k + 1}/${STEPS}`;
      return `<span>${h.icon} ${h.city}</span> <span>${h.who}</span> <span>${st}</span>`;
    });
    let nx = null, bd = Infinity;
    for (const h of heroes.heroes) { const k = heroes.state(h.city); if (k === STEPS) continue; const t = k == null ? h : h.steps[k], d = Math.hypot(t.x - x, t.z - z); if (d < bd) { bd = d; nx = { x: t.x, z: t.z, l: h.who }; } }
    const help = `<br><small><span>동네 영웅 곁에서 Shift+R 로 말을 걸면 명소를 도는 부탁 ${STEPS}가지</span> <span>(지어낸 인물)</span></small>`;
    return { got: p.got === p.n, title: `🦸 동네 영웅 (${p.got}/${p.n})`, desc: rows.join('<br>') + help, go: nx && (() => teleport?.(nx.x, nx.z, nx.l)) };
  }
  // 여행 돌아보기: 도장을 모두 합쳐 REVIEW_GOAL 개가 된 다음 폴에서 한 번 알림(🏅, '조용히'에도 보임), J 창 '전국 도시' 탭 맨 위 카드
  function checkReview(now = Date.now()) {
    if (core.saved.review || !reviewUnlock(core.saved, now)) return false;
    toast?.(`🏅 도장 ${stampTotal(core.saved)}개! J 창 전국 도시 탭에 여행 돌아보기 카드가 열렸어요`);
    save(); return true;
  }
  function journeyReview(now = Date.now()) {
    return buildReview(core.saved, {
      cityTotal: core.cities.length, tasteTotal: tasting.progress().n, photoTotal: photo.progress().n, fests: fest.fests,
      perCity: sources.totals(core.saved),
    }, now);
  }
  function reviewCard(now = Date.now()) {
    const r = journeyReview(now);
    if (!r.open) return { got: false, title: `📖 여행 돌아보기 (도장 ${r.stamps}/${r.goal})`, desc: `<span>도장을 모두 합쳐 ${r.goal}개 모으면 다녀온 길을 돌아보는 카드가 열려요</span>` };
    const rows = [
      `<span>🎫 다녀온 도시 ${r.cities.got}/${r.cities.n}</span>`,
      `<span>🚄 기차로 약 ${fmtKm(Math.round(r.rail.km))} km</span> <span>(${r.rail.n}번 탐)</span>`,
      `<span>😋 맛본 음식 ${r.taste.got}/${r.taste.n}</span>`,
      `<span>📸 사진 명소 ${r.photo.got}/${r.photo.n}</span>`,
      `<span>🎉 본 축제 ${r.fest.got}/${r.fest.n}</span>`,
    ];
    if (r.best) rows.push(`<span>⭐ 가장 많이 돈 도시</span> <span>${r.best.name}</span> <span>(도장 ${r.best.n})</span>`);
    const foot = `<br><small>${r.since ? `<span>첫 도장 ${r.since}</span> <span>/</span> ` : ''}<span>${r.year}년 도장 ${r.thisYear}</span> <span>/</span> <span>기차 거리는 역 사이 직선 추정</span></small>`;
    return { got: true, title: `📖 여행 돌아보기 (도장 ${r.stamps})`, desc: rows.join('<br>') + foot };
  }
  function shelfCard() {
    const l = shelf.items(), got = l.filter(i => i.on).length;
    return {
      got: got === l.length, title: `🎁 광역시 기념품 선반 (${got}/${l.length})`,
      desc: `<div class="sh-row">${l.map(i => `<div class="sh-slot${i.on ? ' on' : ''}"><b>${i.on ? i.icon : '🔒'}</b><span>${CITY_NAME[i.id] || i.id}</span><br><small>${i.on ? `<span>${i.name}</span>` : `<span>도장 ${Math.min(i.got, SHELF_GOAL)}/${SHELF_GOAL}</span>`}</small></div>`).join('')}</div>`
        + `<small><span>광역시에서 그 도시 도장 ${SHELF_GOAL}개를 모으면 선반에 기념품 하나 (상표 없는 놀이용)</span><br><span>도장 종류: 도착/숨은 명소/맛 지도/사진 명소/전망/동네 이야기/해돋이 해넘이/기차역</span></small>`,
      items: l,
    };
  }
  let legendCity = null, legendCv = null, legendDrawn = false;
  const legendCanvas = () => {
    if (legendCv) return legendCv;
    const box = D.getElementById?.('mini'), base = D.getElementById?.('minic'); if (!box || !base || typeof box.appendChild !== 'function') return null;
    const c = D.createElement('canvas'); c.id = 'legend-mini'; c.width = base.width; c.height = base.height;
    c.setAttribute?.('aria-hidden', 'true');
    Object.assign(c.style, { position: 'absolute', left: '0', top: '0', width: '100%', height: '100%', pointerEvents: 'none' });
    box.appendChild(c);
    return (legendCv = c);
  };
  function drawLegendPins(st) {
    const cv = legendCanvas(), g = cv?.getContext?.('2d'); if (!g) return;
    const show = !!(legendCity && st?.pos && !D.body?.classList?.contains?.('photo-mode'));
    if (!show && !legendDrawn) return;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); legendDrawn = show;
    if (!show) return;
    const pts = miniPoints(legends.ofCity(legendCity), st, cv.width), hR = cv.width * 0.5, S = legends.saved;
    g.save();
    g.beginPath(); g.arc(hR, hR, hR - 2, 0, Math.PI * 2); g.clip();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const { pin, x, y, edge } of pts) {
      const got = !!S[pin.id];
      g.beginPath(); g.arc(x, y, edge ? 5 : 12, 0, Math.PI * 2);
      g.fillStyle = got ? 'rgba(107,114,128,.85)' : 'rgba(13,148,136,.92)'; g.fill();
      g.lineWidth = 2; g.strokeStyle = '#ffffff'; g.stroke();
      if (!edge) { g.font = '13px sans-serif'; g.globalAlpha = got ? 0.55 : 1; g.fillText(pin.icon, x, y + 1); g.globalAlpha = 1; }
    }
    g.restore();
  }
  function hookLegendMini() {
    const m = map(); if (!m || m.__legendPins || typeof m.drawMini !== 'function') return;
    const orig = m.drawMini;
    m.__legendPins = true;
    m.drawMini = function (st, cam, force) { const r = orig.call(this, st, cam, force); if (r === false) return r; try { drawLegendPins(st); } catch {} return r; };
  }
  function checkLegend(x, z, now = Date.now()) {
    const c = core.cityAt(x, z), city = c && legends.cities.includes(c.id) ? c.id : null;
    if (city !== legendCity) { legendCity = city; if (city) hookLegendMini(); }
    if (!city) return null;
    const ev = legends.step({ x, z, ok: G?.st?.mode !== 'fly' }, now), R = LEGEND_REWARD;
    if (!ev) return null;
    const f = ev.found;
    toast?.(`📍 숨은 명소 발견: ${f.name} (${ev.got}/${ev.n}) +${R.pin[0]} XP`);
    if (ev.cityDone) setTimeout(() => toast?.(`🏆 ${f.city} 숨은 명소 ${ev.n}곳 모두 찾음! +${R.city[0]} XP, ${R.city[1].toLocaleString()}원`), 2400);
    try { reward?.(R.pin[0] + (ev.cityDone ? R.city[0] : 0), R.pin[1] + (ev.cityDone ? R.city[1] : 0)); } catch {}
    save();
    return ev;
  }
  function legendCard(x, z) {
    const { got, n } = legends.progress(), here = core.cityAt(x, z)?.id, nx = legends.next(x, z, legends.cities.includes(here) ? here : null) || legends.next(x, z);
    const rows = legends.cities.map(c => { const p = legends.progress(c); return `${p.got === p.n ? '✅' : '⬜'} <span>${c}</span> ${p.got}/${p.n}: ` + legends.ofCity(c).map(q => (legends.saved[q.id] ? q.icon : '❔')).join(' '); });
    return {
      got: got === n, title: `${got === n ? '🏆' : '📍'} 숨은 명소 (${got}/${n})`,
      desc: rows.join(SEP) + '<br>광역시 안에서는 미니맵에 청록 핀으로 보여요. 가까이 가면 발견. 자리는 저장소 자료(추정)',
      btns: nx ? [['🧭 가까운 숨은 명소 지도에 표시', () => { const m = map(); if (m) m.dest = { x: nx.pin.x, z: nx.pin.z, label: nx.pin.name }; toast?.(`🧭 ${nx.pin.name} ${fmtD(nx.d)}: ${nx.pin.hint}`); }]] : [],
      next: nx,
    };
  }
  // 주간 지역 도전(challenge-core.js): ISO 주마다 과제 3개(주 이름으로 정해짐). 그 주에 새로 한 것만 셈: 기존 기능과 같은 판정을
  // 주마다 비우는 따로 둔 상태로 돌림(해돋이 도장, 역 수집, 교통 패스 칸은 원래 기록과 따로), 누적값(이동 거리, 퀴즈 정답, 엽서)은 그 주 처음 값과의 차이
  const weekly = createWeekly(core.saved), WEEK_NIGHT_R = 200;
  if (weekly.sync()) save();
  let wkInst = null, wkSig = '';
  const wkTools = () => {
    const W = weekly.state;
    if (wkInst?.key === W.key && wkInst.sub === W.sub) return wkInst;
    weekly.sub('bus');
    return (wkInst = {
      key: W.key, sub: W.sub,
      bus: createTransitPass(weekly.sub('bus'), [W.city]),
      sun: createSunSpots({ cities: CITY_DATA.cities, photo: PHOTO_DATA.cities, views: VIEW_DATA.views, tops: VIEW_TOP }, toXZ, weekly.sub('sun')),
      metro: createMetroCollector(METRO_DATA, weekly.sub('metro')),
    });
  };
  const weekText = t => ({
    bus: `🚌 ${weekly.state.city}에서 버스 300 m 넘게 타기`, market: '🧺 장날에 오일장 2곳 구경', sun: '🌅 바닷가에서 해돋이나 해넘이 보기', night: '🏮 열린 시간에 야시장 들르기',
    trips: '🧳 도시 사이 50 km 이동', post: '📮 엽서 2장 저장', tour: '🗺️ 시티 투어 한 바퀴', metro: '🚇 지하철역 5곳 출입구 지나기',
  })[t.id];
  function checkWeek(x, z, now = Date.now()) {
    if (weekly.sync(now)) save();
    const T = wkTools(), st = G?.st, on = id => weekly.active(id), out = [];
    let rd = null; try { rd = trafficNow()?.riding || null; } catch {}
    const cityId = core.cityAt(x, z)?.id || null, K = kstDay(now);
    if (on('bus')) { const e = T.bus.step(x, z, rd, cityId, now); if (e) out.push(weekly.mark('bus', e.city, now)); }
    if (on('market')) {
      const key = marketVisit(marketNear(x, z, now), x, z, now);
      if (key) out.push(weekly.mark('market', weeklyMarketKey(weekly.state.keys.market, key), now));
    }
    if (on('sun')) { const e = T.sun.step({ x, z, ok: !st || st.mode !== 'fly', camYaw: st?.camYaw, tod: G?.env?.tod }, now); if (e.stamped) out.push(weekly.mark('sun', e.stamped.id, now)); }
    if (on('night')) { const m = night.nearOpen(x, z, now, WEEK_NIGHT_R); if (m) out.push(weekly.mark('night', `${m.id}@${K.key}`, now)); }
    if (on('metro') && !(st && (st.mode !== 'walk' || rd))) { const e = T.metro.step(x, z, now); if (e) out.push(weekly.mark('metro', e.station.id, now)); }
    if (on('trips')) out.push(weekly.report('trips', core.saved.trips?.km ?? 0, now));
    if (on('post')) out.push(weekly.report('post', Object.values(core.saved.post || {}).reduce((a, b) => a + (Number(b) || 0), 0), now));
    if (on('tour')) { const wk = isoWeek(now); out.push(weekly.report('tour', Object.values(core.saved.tour?.done || {}).filter(t => t >= wk.start && t < wk.end).length, now)); }
    const fin = out.filter(Boolean), R = WEEK_REWARD;
    for (const f of fin) {
      // 버스 문장은 도시 이름이 든 틀이라 따로(겹친 틀은 영어 화면에서 로마자로 바뀜)
      toast?.(f.task.id === 'bus' ? `🏅 주간 도전 완료: ${weekly.state.city}에서 버스 300 m 넘게 탔어요 +${R.task[0]} XP` : `🏅 주간 도전 완료: ${weekText(f.task)} +${R.task[0]} XP`);
      if (f.all) setTimeout(() => toast?.(`🏆 이번 주 도전 3개 모두! +${R.all[0]} XP, ${R.all[1].toLocaleString()}원`), 2400);
      try { reward?.(R.task[0] + (f.all ? R.all[0] : 0), R.task[1] + (f.all ? R.all[1] : 0)); } catch {}
    }
    // 이번 주 진행이 바뀌었을 때만 저장
    const W = weekly.state, sig = JSON.stringify([W.keys, W.val, W.base]);
    if (fin.length || sig !== wkSig) { wkSig = sig; save(); }
    return fin;
  }
  function weekCard(now = Date.now()) {
    weekly.sync(now);
    const ts = weekly.tasks(), got = ts.filter(t => t.done).length, [, m, d] = isoWeek(now).endDate;
    const num = t => (t.id === 'trips' ? `${Math.floor(t.got)}/${t.goal} km` : `${t.got}/${t.goal}`);
    return {
      got: got === ts.length, title: `${got === ts.length ? '🏆' : '📅'} 이번 주 지역 도전 (${got}/${ts.length})`,
      desc: ts.map(t => `${t.done ? '✅' : '⬜'} <span>${weekText(t)}</span> ${num(t)}`).join('<br>') + `<br>🔄 새 과제: ${m}월 ${d}일 월요일 0시 (한국 시간)`,
      btns: [], tasks: ts,
    };
  }
  // 여정 저장 코드(save-code.js): 지금 도장 기록을 짧은 코드로 클립보드에 복사, 다른 브라우저에서 붙여 넣어 합치거나 덮어씀. 네트워크 없음.
  // 붙여 넣기 창(#journey-code)은 열 때만 만들고 닫으면 지움. 글 칸에 있는 동안 게임 키는 main.js 가 무시함(입력 칸 검사)
  const CODE_ERR = { format: '❌ 저장 코드 모양이 아니에요', version: '❌ 더 새 게임판에서 만든 코드예요. 게임을 새로 고친 뒤 다시', damaged: '❌ 코드가 잘렸거나 바뀌었어요 (검사값이 안 맞음)',
    json: '❌ 코드 안 기록이 올바르지 않아요', schema: '❌ 코드 안 기록이 올바르지 않아요', size: '❌ 코드가 너무 커요', nozip: '❌ 이 브라우저는 압축된 코드를 못 풀어요' };
  const codeErr = e => CODE_ERR[e?.code] || CODE_ERR.format;
  async function copyText(t) {
    let ok = false;
    try { await globalThis.navigator?.clipboard?.writeText(t); ok = !!globalThis.navigator?.clipboard; } catch {}
    if (!ok) try { const a = D.createElement('textarea'); a.value = t; D.body.appendChild(a); a.select?.(); ok = !!D.execCommand?.('copy'); a.remove?.(); } catch {}
    return ok;
  }
  async function exportCode() {
    let code;
    if (core.saved.capsule && !globalThis.confirm?.(globalThis.__i18n?.on
      ? 'The code includes your time capsule. Anyone with the code can read the letter, even before opening day. Copy it?'
      : '타임캡슐이 포함됩니다. 코드를 가진 사람은 개봉일 전에도 편지를 읽을 수 있습니다. 복사할까요?')) return null;
    try { code = await saveEncode(core.saved); }
    catch (e) { toast?.(codeErr(e)); return null; }
    const ok = await copyText(code);
    toast?.(ok ? `📤 여정 코드를 복사했어요 (${code.length}자). 다른 브라우저의 J 창에서 붙여 넣으세요` : '📤 복사하지 못했어요. 붙여 넣기 창에 코드를 띄웠어요');
    if (!ok) openImport(code, true);
    return code;
  }
  // mode: 'merge' 합치기(잃는 것 없음) | 'replace' 덮어쓰기. 돌려줌 { ok, msg, sum, dropped }
  // Prepare the exact JSON that will be resumed next session. Do not mutate
  // a running activity, the map or the tour until the single write succeeds.
  function prepareImport(next, now, mode) {
    const draft = importDraft(core.saved, next);
    // Keep local pass navigation while retaining the imported tour's visited
    // stops. Pausing the draft also works offline for named district stops.
    const importedTour = createTourCore(tour.tours, draft);
    if (mode === 'merge' && core.saved.passTrip && !tour.saved.active) importedTour.stop();
    if (draft.tour.active) delete draft.passTrip;
    const gifts = createSouvenirs(draft);
    for (const id of Object.keys(draft.cities)) gifts.grant(id, now);
    makeShelf(draft).sync(true, now);
    createWeekly(draft).sync(now);
    return draft;
  }
  async function importCode(code, mode = 'merge', current = () => true) {
    let d, next;
    try {
      d = await saveDecode(code);
      if (!current()) return;
      next = mode === 'replace' ? d.data : saveMerge(core.saved, d.data, tour.tours);
    } catch (e) { return { ok: false, msg: codeErr(e) }; }
    // Replacing with an older save must leave live counters usable.
    next.trips ??= { km: 0, n: 0, at: null };
    // Import totals, retaining only a departure witnessed on this device.
    next.trips.at = trips.saved.at;
    next.tour ??= { active: null, done: {} };
    for (const k of ['cities', 'spots', 'food']) next[k] ??= {};
    const now = Date.now();
    let draft;
    try {
      draft = prepareImport(next, now, mode);
      writeSnapshot(draft, Object.hasOwn(next, 'movingHomes'), Object.hasOwn(next, 'alleyBook'));
    } catch {
      return { ok: false, msg: '❌ 저장 실패. 남은 공간과 권한을 확인하세요' };
    }
    // Parcels and pending offers belong to the ledger that issued them.
    // A legacy code without errands keeps that ledger and its active job.
    if (mode === 'replace' && next.errands) {
      errands.cancel();
      erUnmark();
      erOffer = erMsg = null;
      erDraw(0, 0, now);
    }
    // Invalidate pending catalogue reads only after storage has committed.
    // The old pass also holds cached sets for stamps and bookmarks.
    stationDirectory?.abort();
    stationDirectory = null;
    disposePass();
    const hadTourDestination = tourD && map()?.dest === tourD;
    // Applying only the imported fields keeps omitted legacy activity maps
    // and their nested references alive. Shelf stamps are local and additive.
    applyInPlace(core.saved, { ...next, tour: draft.tour, souv: draft.souv, week: draft.week });
    if (!draft.passTrip) delete core.saved.passTrip;
    Object.assign(shelf.saved, draft.shelf);
    tour.restore();
    tourSelection = null;
    weekly.sync(now);
    // Refresh or release a tour hidden under another activity, too.
    tourDest(hadTourDestination || !map()?.dest);
    if (core.saved.passTrip && !tour.saved.active) loadPass();
    const sum = saveSummary(core.saved);
    // 두 틀을 따로(겹친 틀은 영어 화면에서 로마자로 바뀜)
    const msg = mode === 'replace' ? `📥 여정을 덮어썼어요: 도시 ${sum.cities}곳, 발견 ${sum.spots}곳, 맛 지도 ${sum.food}곳, 철도 역 ${sum.rail}곳` : `📥 여정을 합쳤어요: 도시 ${sum.cities}곳, 발견 ${sum.spots}곳, 맛 지도 ${sum.food}곳, 철도 역 ${sum.rail}곳`;
    toast?.(msg);
    return { ok: true, msg, sum, dropped: d.dropped };
  }
  let codeBox = null;
  let codeReturn = null;
  function closeImport() { if (!codeBox) return; codeBox.remove?.(); codeBox = null; try { codeReturn?.focus?.(); } catch {} codeReturn = null; }
  function openImport(prefill = '', exported = false) {
    closeImport();
    const b = codeBox = D.createElement('div');
    b.id = 'journey-code';
    // 화면 읽기: 이름 있는 대화 상자(aria-modal), 알림 줄은 바로 읽음(role alert). 열면 글 칸에 초점, Tab 은 상자 안에서 돌고, 닫으면 앞 초점으로
    b.setAttribute?.('role', 'dialog'); b.setAttribute?.('aria-modal', 'true'); b.setAttribute?.('aria-labelledby', 'jc-title');
    codeReturn = D.activeElement || null;
    b.innerHTML = `<b id="jc-title">${exported ? '📤 여정 코드 (직접 골라 복사하세요)' : '📥 여정 코드 붙여 넣기'}</b><textarea rows="5" spellcheck="false" aria-label="여정 코드"></textarea>`
      + '<div class="jc-msg" role="alert"></div><div class="jc-btns"><button type="button" data-m="merge">합치기</button><button type="button" data-m="replace">덮어쓰기</button><button type="button" data-m="close">닫기</button></div>';
    if (!D.getElementById?.('journey-code-css')) { const cs = D.createElement('style'); cs.id = 'journey-code-css'; cs.textContent = '#journey-code button{font:inherit;margin:4px 6px 0 0;padding:5px 12px;border-radius:8px;border:1px solid #60a5fa66;background:#1d4ed8cc;color:#fff;cursor:pointer}#journey-code button:focus-visible,#journey-code textarea:focus-visible{outline:2px solid #ffd36b;outline-offset:2px}#journey-code .jc-msg{min-height:1.4em;color:#fde68a}body.ui-z #journey-code{scale:var(--uiz);transform-origin:50% 0}'; D.head?.appendChild?.(cs); }
    Object.assign(b.style, { position: 'fixed', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', zIndex: 60, width: 'min(440px,90vw)', color: '#fff', font: '13px/1.45 sans-serif' });
    D.body.appendChild(b); lineIcons(b);
    const ta = b.querySelector?.('textarea'), msg = b.querySelector?.('.jc-msg');
    if (ta) { Object.assign(ta.style, { width: '100%', boxSizing: 'border-box', margin: '6px 0', font: '12px monospace', wordBreak: 'break-all' }); ta.value = prefill; }
    // 붙여 넣기 창이면 클립보드에서 읽어 보기(권한이 없으면 그냥 빈 칸)
    if (!exported && !prefill) globalThis.navigator?.clipboard?.readText?.().then(t => { if (ta && !ta.value && /^\s*SWJ\d/.test(t || '')) ta.value = t.trim(); }).catch(() => {});
    ta?.focus?.(); if (exported) ta?.select?.();
    let armed = null, pending = null;
    ta?.addEventListener?.('input', () => {
      armed = pending = null;
      if (msg) msg.textContent = '';
    });
    b.addEventListener?.('keydown', e => {
      if (codeBox !== b) return;
      // Keep game shortcuts out of every dialog control, including buttons.
      // Native typing, copy, paste and button activation still use their defaults.
      e.stopPropagation?.();
      if (e.key === 'Escape') { e.preventDefault?.(); closeImport(); return; }
      if (e.key !== 'Tab') return;
      const f = [...(b.querySelectorAll?.('textarea,button') || [])]; if (!f.length) return;
      const i = f.indexOf(D.activeElement), n = e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : (i < 0 || i === f.length - 1 ? 0 : i + 1);
      e.preventDefault?.(); f[n].focus?.();
    });
    b.addEventListener?.('click', async e => {
      if (codeBox !== b) return;
      const m = e.target?.dataset?.m; if (!m) return;
      if (m === 'close') return closeImport();
      if (pending) return;
      const code = ta?.value || '';
      // Confirmation belongs to one exact code and is consumed on any attempt.
      if (m === 'replace' && armed !== code) {
        armed = code;
        if (msg) { msg.textContent = '⚠️ 덮어쓰면 이 브라우저의 여정이 코드 내용으로 바뀌어요. 한 번 더 누르면 덮어써요'; lineIcons(msg); }
        return;
      }
      armed = null;
      const attempt = pending = {};
      const current = () => codeBox === b && pending === attempt && (ta?.value || '') === code;
      let r;
      try {
        r = await importCode(code, m, current);
        if (!current()) return;
      } finally {
        if (pending === attempt) pending = null;
      }
      if (!r.ok) { if (msg) msg.textContent = r.msg; return; }
      closeImport();
    });
    return b;
  }
  function saveCard() {
    const sum = saveSummary(core.saved);
    return {
      got: false, title: '💾 여정 저장 코드',
      desc: `<span>도시 ${sum.cities}곳, 발견 ${sum.spots}곳, 맛 지도 ${sum.food}곳, 철도 역 ${sum.rail}곳</span><br>다른 브라우저로 옮기기: 코드를 복사해 그쪽 J 창에서 붙여 넣으면 합치거나 덮어써요. 서버로 보내지 않아요`,
      btns: [['📤 코드 복사', () => { exportCode(); }], ['📥 코드 붙여 넣기', () => { openImport(); }]],
    };
  }
  // 여정 알림 설정 카드: 모두 / 조용히(도장만) / 끔. 누르면 바로 저장하고 알려 줌(누른 대답이라 늘 보임)
  const TOAST_NAME = { all: '🔔 모두', quiet: '🔕 조용히 (도장만)', off: '🚫 끔' };
  // 제목은 정도마다 따로 쓴 글(겹친 틀은 영어 화면에서 로마자로 바뀜)
  const TOAST_TITLE = { all: '🔔 여정 알림: 모두', quiet: '🔕 여정 알림: 조용히 (도장만)', off: '🚫 여정 알림: 끔' };
  function setToastLevel(v) {
    if (!writeToastLevel(v)) return false;
    toastLevel = v;
    if (v === 'off') cancelDrop();
    if (v !== 'all') { delayed = null; radio.classList.remove('on'); }
    toast(v === 'all' ? '🔔 여정 알림: 모두 보여요' : v === 'quiet' ? '🔕 여정 알림: 도장과 보상만 보여요 (라디오, 퀴즈, 안내 숨김)' : '🚫 여정 알림: 끔 (도장과 보상은 그대로 받아요)');
    return true;
  }
  // 설정에서 메시지 받는 정도를 바꾸면 여정도 따른다 (여정만 따로 고른 값은 그때 지워진다)
  globalThis.addEventListener?.('koop:messages', () => { toastLevel = readToastLevel(); if (toastLevel === 'off') cancelDrop(); if (toastLevel !== 'all') { delayed = null; radio.classList.remove('on'); } });
  function toastCard() {
    return {
      got: false, title: TOAST_TITLE[toastLevel],
      desc: '모두: 다 보여요<br>조용히: 도장과 보상 알림만 (지역 라디오, 도시 퀴즈, 장날,야시장,명소 안내 숨김)<br>끔: 저절로 뜨는 여정 알림과 도시 배너 숨김. 도장과 보상은 그대로 받아요',
      btns: TOAST_LEVELS.filter(v => v !== toastLevel).map(v => [TOAST_NAME[v], () => setToastLevel(v)]),
    };
  }
  // 여정 안내(guide-core.js): 숫자는 모두 지금 쓰는 데이터,상수에서. J 창 '📖 여정 안내' 탭이 카드로 보여 줌
  function guideFacts() {
    const sr = Object.values(SPOT_R);
    return {
      reward: REWARD, cities: core.cities.length, spots: core.cities.reduce((t, c) => t + c.spots.length, 0), spotR: [Math.min(...sr), Math.max(...sr)], souvenirs: SOUVENIRS.length,
      foodCities: core.cities.filter(c => c.food.length).length, food: core.cities.reduce((t, c) => t + c.food.length, 0),
      railLines: rail.lines.length, railStations: rail.stations.length, railR: RAIL_STAMP_R,
      markets: market.markets.length, marketHours: market.hours, night: NIGHT_MARKETS.length, fests: fest.fests.length, wx: WX_CITIES.length, wxNeed: WX_NEED_S, wxReward: WX_REWARD, bites: BITE_N, bitesReward: [BITES_REWARD.stall[0] + BITES_REWARD.done[0]], review: REVIEW_GOAL, heroes: HEROES.length, heroSteps: STEPS, heroReward: HERO_REWARD.done,
      radioCities: RADIO_METROS.length, radioDelay: RADIO_DELAY / 1000, radioCool: RADIO_COOL / 6e4, quizOpts: QUIZ_N,
      tours: tour.tours.length, tourStops: [TOUR_MIN, TOUR_MAX], tourR: TOUR_REACH_M, passCities: PASS_CITIES.length, passGoal: PASS_GOAL,
      metroLines: metro.lines.length, metroStations: metro.stations.length, metroR: METRO_R, photo: photo.spots.length, views: view.views.length,
      sun: sun.spots.length, sunHold: SUN_HOLD, legends: legends.pins.length, legendReward: LEGEND_REWARD,
      scenic: scenic.length, sceneR: SCENE_R, sceneReward: SCENE_REWARD, tasteR: TASTE_R, dishes: tasting.spots.length, tasteReward: TASTE_REWARD,
      weekPool: WEEK_POOL.length, weekPick: pickWeek(isoWeek().key).ids.length, weekReward: WEEK_REWARD,
    };
  }
  const guide = () => buildGuide(guideFacts()).map(g => ({ ...g, desc: sectionHtml(g) }));
  const api = { get visit() { return visit; }, get boundary() { return boundary; }, clamCard: clams.page, clams, checkPuddle, puddleCard, get puddles() { return puddles; }, checkTop, topAct, topCard, get tops() { return tops; }, checkPinwheel, pinwheelAct, pinwheelCard, get pinwheels() { return pinwheels; }, checkTuho, tuhoAct, tuhoCard, get tuho() { return tuho; }, checkMeteor, meteorAct, meteorCard, get meteors() { return meteors; }, checkBell, bellAct, bellCard, get bells() { return bells; }, checkStone, stoneAct, stoneCard, get stones() { return stones; }, checkBubble, bubbleAct, bubbleCard, get bubbles() { return bubbles; }, checkPlane, planeAct, planeCard, get planes() { return planes; }, checkEcho, echoAct, echoCard, get echo() { return echo; }, checkFire, fireCard, get fire() { return fire; }, checkSnow, snowAct, snowCard, get snow() { return snow; }, checkPicnic, picnicCard, get picnic() { return picnic; }, checkBusk, buskClap, buskCard, concerts, get busk() { return busk; }, checkFish, fishNow, fishReel, fishCard, get fishing() { return fishing; }, checkKite, kiteNow, kiteLand, kiteCard, get kite() { return kite; }, checkPigeons, pigeonCard, get pigeons() { return pigeons; }, checkJegi, jegiNow, jegiCard, get jegi() { return jegi; }, checkYut, yutAct, yutCard, get yut() { return yut; }, get yutGame() { return ytGame; }, checkBoat, boatAct, boatCard, get boats() { return boats; }, checkErrand, errandNow, errandCard, get errands() { return errands; }, checkCats, catsCard, get cats() { return cats; }, checkSkip, skipNow, skipCard, get skip() { return skip; }, checkFinds, findsCard, get finds() { return finds; }, checkBus, get busRide() { return busRide; }, songBreak, get trivia() { return trivia; }, get wx() { return wxm; }, checkWx, wxCard, get bites() { return bites; }, get bitesTrail() { return bTrail; }, checkBites, bitesCard, drawBitesTrail, journeyReview, reviewCard, checkReview, get railLog() { return railLog; }, get heroes() { return heroes; }, checkHero, heroTalk, heroCard, get haggle() { return haggle; }, haggleNow, checkHaggle, get shelf() { return shelf; }, shelfCard, checkShelf, hopper, hopperCard, hopTrip, get stargaze() { return stargaze; }, checkStars, get nightSky() { return nightSky; }, cine, cineArrive, mapView, todayCard, todayState, scenic, album, checkScene, frameScene, albumCard, tasting, checkTaste, tasteNow, tasteCard, guide, guideFacts, tick: amb(tick), get toastLevel() { return toastLevel; }, setToastLevel, toastCard, exportCode, importCode, openImport, closeImport, saveCard, weekly, checkWeek, weekCard, legends, checkLegend, legendCard, checkRadio, radioState, get radioLast() { return radioLast; }, sun, checkSun, sunCard, metro, checkMetro, metroCard, achieveCard, achieveCats, achieveCands, cityPages, cards, foodCards, foodSummary, railCards, railSummary, checkRail, rail, photoCards, checkPhoto, photo, checkSeason, season, checkTrip, trips, checkMarket, marketCard, market, night, checkNight, checkPost, makePostcard, tour, tourCard, startTour, stopTour, checkTour, get nightStalls() { return nStalls; }, dropNight, souv, souvenirCard, fest, checkFest, festCard, checkFestStalls, checkFestPins, get festStalls() { return fStalls; }, get festPins() { return festPins; }, dropFestStalls, pass, checkPass, passCard, qz, qlog, view, checkView, viewCard, openQuiz, answer, closeQuiz, queueQuiz, quizCard, get quiz() { return quiz; }, festFor, get deco() { return deco; }, dropDeco, get stalls() { return stalls; }, dropStalls, journeySummary, summaryCard, shareText, copyShare, mark, unmark, core, hint: () => hintV, get current() { return core.current; }, summary: () => ({ cities: core.stampCount(), complete: core.completeCount(), total: core.cities.length }) };
  api.storeAlleyBook = (alleyBook, expected) => {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      const current = raw == null ? {} : JSON.parse(raw);
      if (!current || typeof current !== 'object' || Array.isArray(current) ||
          JSON.stringify(current.alleyBook) !== expected) return false;
      localStorage.setItem(STORE_KEY, JSON.stringify({ ...current, alleyBook }));
      core.saved.alleyBook = alleyBook;
      return true;
    } catch { return false; }
  };
  api.storeMovingHomes = movingHomes => {
    try {
      // A move is independent of errands, library deliveries and other tabs.
      // Refuse a stale edit instead of replacing a newer household.
      const raw = localStorage.getItem(STORE_KEY);
      const prior = raw === null ? {} : JSON.parse(raw);
      if (!prior || typeof prior !== 'object' || Array.isArray(prior)) return false;
      if (JSON.stringify(prior.movingHomes) !== JSON.stringify(core.saved.movingHomes)) {
        if (prior.movingHomes === undefined) delete core.saved.movingHomes;
        else core.saved.movingHomes = prior.movingHomes;
        return false;
      }
      localStorage.setItem(STORE_KEY, JSON.stringify({ ...prior, movingHomes }));
    }
    catch { return false; }
    core.saved.movingHomes = movingHomes;
    return true;
  };
  // Write only completed calendar puzzles. A failed write leaves the previous
  // collection untouched and the player can retry after freeing space.
  api.stampMarketCalendar = (id, level) => {
    if (typeof id !== 'string' || !id.includes('/') || id.length > 160 || /[<>\u0000-\u001f]/.test(id) ||
        (level !== 1 && level !== 2)) return false;
    const old = core.saved.marketPassport;
    if (old && (typeof old !== 'object' || Array.isArray(old))) return false;
    if (old?.[id] >= level) return true;
    const marketPassport = { ...old, [id]: level };
    try { writeSnapshot({ ...core.saved, marketPassport }); }
    catch { return false; }
    core.saved.marketPassport = marketPassport;
    return true;
  };
  // 친구 엽서(friend-mail.js): 게임 주마다 한 번, 게임을 90초 한 뒤 다른 지역의 지어낸 친구가 명소 하나를 권하는 짧은 알림.
  // 0.5 s 폴에서 확인(저절로 뜨는 알림이라 알림 설정을 따름: '조용히','끔'이면 숨고 J 카드에만). 명소로 가기는 J 카드 버튼(순간이동)
  const mailedPhoto = s => album.has(sceneId(s));
  function checkMail(x, z, now = Date.now()) {
    const played = (now - mailT0) / 1e3;
    if (played < MAIL_DELAY_S) return null;
    const wk = isoWeek(now);
    if (mail.last?.week === wk.key) return null;
    // Only resolve the nearby album site once a postcard is due.
    const here = core.cityAt(x, z)?.id || null;
    const p = mail.due(wk, played, here, core.cities, id => !!core.saved.spots?.[id],
      now, scenic, mailedPhoto, sceneNear(x, z)?.city);
    if (!p) return null;
    toast?.(`💌 ${p.city} 친구의 엽서: ${p.msg} ➡️ ${p.name} (J 창에서 바로 가기)`);
    save();
    return p;
  }
  function mailCard(now = Date.now()) {
    const m = mail.last;
    const s = m?.scene ? scenic.find(q => q.city === m.city && q.id === m.spot)
      : m && core.cities.find(c => c.id === m.city)?.spots.find(q => q.id === m.spot);
    if (!m || !s) return { got: false, title: '💌 친구 엽서', desc: '<span>게임 한 주에 한 번 다른 지역 친구가 엽서로 명소 하나를 알려 줘요</span>' };
    const seen = m.scene ? mailedPhoto(s) : !!core.saved.spots?.[m.spot];
    const icon = m.scene ? '📷' : MAIL_FRIENDS[m.city]?.[0] || '💌';
    return {
      got: seen, title: m.week === isoWeek(now).key ? `💌 ${m.city} 친구의 엽서` : `💌 ${m.city} 친구의 지난 엽서`,
      desc: `${icon} <span>${m.msg}</span><br>➡️ <span>${s.name}</span>${seen ? ' ✅' : ''}`,
      go: () => teleport?.(s.x, s.z, s.name),
    };
  }
  Object.assign(api, { mail, checkMail, mailCard, capsuleCard });
  api.recordRailRide = recordRailRide;
  if (G) G.cities = api;
  return api;
}
