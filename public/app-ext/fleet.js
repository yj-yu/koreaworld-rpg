import { flightView } from '../airports/flight-view.js';
import { garagePicker } from '../ui/transport.js';
import * as Own from '../life/own.js';
// 번들 밖 모듈(public/app-ext, src/lazy-entry.js 가 URL로 불러 make(의존성)을 부름; node 테스트,스크립트는 src 의 같은 이름 파일이 같은 make 를 불러 같은 이름으로 내보냄)
// 통합 차량, 항공 플릿 & 낙하산 매니저
import { placeVehicle, stepOut } from './fleet-boarding.js';
import { carLevels, lightLevel } from './fleet-light.js';
import { thrust } from './fleet-thrust.js';
import { addDent, dented, paintedWheels, ringGlass, seat, V0 } from './car-dents.js';
import { createDrive, follow, tune, G } from './fleet-drive.js';
import { createDriveView } from './drive-view.js';
import { createTyreMarks } from './tyre-marks.js';
import { createGlassBits } from './glass-bits.js';
import { addFall, FALL } from './scooter-scars.js';
import { groundSurface } from '../sfx/sfx-core.js';
import makeAircraft, { AIR_FUEL, airUse } from './fleet-aircraft.js';
import makeDamage from './fleet-damage.js';
import { wear } from '../traffic-ext/vehicle-wear.js';
import { humpsOf } from '../traffic-ext/humps.js';
import { createKerbRide, wheelOn, clearance, kerbLoss, kerbHit, burst, flatRide } from './kerb-ride.js';
import { HULLS, fall } from './fleet-contacts.js';
import { BOAT_ID, BOAT_SPEC, BOAT_FUEL, boatUse, createBoats } from './fleet-boat.js';
// 노면 붙잡는 힘(마른 길 1, 손으로 모는 차만): 빗길, 젖은 길 GRIP.wet(교통안전공단 2006~09 ABS 31개 차종 시속 100 km 급제동 마른 44.7, 젖은 48.9 m),
//   눈길(눈 오는 중이나 3 cm 넘게 쌓임) GRIP.snow(추정: 눈길 마찰계수 0.3~0.4 / 마른 0.8로 흔히 듦), 언 길(weather.icy) GRIP.ice(교통안전공단 2022 시속 60 km 승용차 마른 10.1, 빙판 49.9 m).
//   제동 감속, 회전 붙잡는 힘(fleet-drive.js mu)에 곱하고, 가속은 바퀴가 헛돌아 min(1, 2 x 붙잡는 힘)(추정)
export const GRIP = { wet: .91, snow: .4, ice: .2 };
export function roadGrip(W = globalThis.__game?.weather, coll, pos) {
  if (!W) return 1;
  if (W.icy || W.mode === 'snow' || W.snowCover >= 1) {
    if (pos && coll?.clearedAt?.(pos)) return GRIP.wet;
    return W.icy ? GRIP.ice : GRIP.snow;
  }
  return W.mode === 'rain' || W.wetCover > 0 ? GRIP.wet : 1;
}
// 손으로 몰기 시작해 눈길, 언 길이면 한 번 알림(차마다, 붙잡는 힘이 바뀌면 다시)
export const GRIP_MSG = { snow: '❄️ 눈길이에요. 미끄러우니 천천히 달리고 일찍 브레이크를 밟으세요', ice: '🧊 길이 얼었어요. 속도를 줄이고 앞차와 거리를 충분히 두세요' };
// 연료(땅 위 차, 경주 빼고): 연료통 FUEL.tank L, 연비 FUEL.kmL km/L(국산 중형 승용 복합연비 어림, 추정)로 달린 거리만큼 줄고,
//   FUEL.warn 몫 아래로 내려가면 경고등 알림, 다 떨어지면 가속이 안 된다. 주유소에서 산 리터(interact/city-interact.js fuel)만큼 다시 찬다(c.tank까지).
//   남은 양은 차마다 localStorage(FUEL.keyBy)에 5초마다(연료통 크기는 TANK)
export const FUEL = { tank: 50, kmL: 12, warn: .1, key: 'seoulworld-rpg.fuel.v1', keyBy: 'seoulworld-rpg.fuel-by.v1' };
export const FUEL_MSG = { low: '⛽ 연료 경고등이 켜졌어요. 남은 연료로 약 {km} km, 가까운 주유소에 들르세요(폰 지도에서 보여요)', empty: '⛽ 연료가 떨어졌어요. 걸어서 주유소에 가 기름을 사면 차에 채워져요(단순화)' };
// 추위: 영하 6.7도(20 F)에서 시내 연비가 25도(77 F)보다 약 15 % 낮다(미국 에너지부 fueleconomy.gov 추운 날씨 연비). 그 사이는 곧게, 더 추우면 그대로(추정)
export const FUEL_COLD = { t: [25, -6.7], drop: .15 };
export const coldK = T => { if (!Number.isFinite(T)) return 1; const [a, b] = FUEL_COLD.t, c = Math.max(0, Math.min(1, (a - T) / (a - b))); return 1 / (1 - FUEL_COLD.drop * c); };
// 더위: 아주 더운 날 에어컨을 켜면 연비가 25 % 넘게 떨어질 수 있다(짧은 길일수록, 미국 에너지부 fueleconomy.gov 더운 날씨 연비; 전기차는 비율로 더 큼).
//   25도부터 35도까지 곧게 늘려 35도 이상에서 20 %로 둠(긴 길도 섞여 머리 값보다 조금 낮게, 추정). 전기차는 BATT.hot
export const FUEL_HOT = { t: [25, 35], drop: .2 };
const hotC = T => (Number.isFinite(T) ? Math.max(0, Math.min(1, (T - FUEL_HOT.t[0]) / (FUEL_HOT.t[1] - FUEL_HOT.t[0]))) : 0);
/** 더운 날 에어컨 배율(1 이상), ev면 전기차 값 */
export const hotK = (T, ev) => 1 / (1 - (ev ? BATT.hot : FUEL_HOT.drop) * hotC(T));
// 차마다: 전기차(배터리는 BATT)와 긴급차(공무)는 연료 없음, 연비는 차종 어림(추정: 125cc 스쿠터 40, 1톤 경유 탑차 9, 경차 13, LPG 중형 택시 10 km/L: LPG는 휘발유보다 L당 덜 감). 연료통은 차 하나로 같이 씀(단순화)
// 사이렌과 경광등이 있는 차와 그 소리(public/sfx/sfx.js)
export const SIREN = { police_ev: 'siren_police', swat: 'siren_police', ambulance: 'siren_ambulance', firetruck: 'siren_fire' };
export const NO_FUEL = new Set(['police_ev', 'roadster', 'roadster_open', 'shuttle', 'suv_ev', 'pickup_ev', 'cab_2s', 'ambulance', 'firetruck', 'swat']);
// 전기차 배터리(긴급차 빼고): 80 kWh, 상온 5.5 km/kWh(중형 전기 SUV 인증 어림, 추정). 영하 7도 저온 인증 주행거리는 상온보다 약 19~25 % 짧아
//   (기후에너지환경부 무공해차 누리집 인증값, 보도) 20 %로 둠, 그 사이는 연료와 같은 꼴. 공공 급속충전기는 80 %까지(BATT.fast)
export const EV = new Set(['roadster', 'roadster_open', 'shuttle', 'suv_ev', 'pickup_ev', 'cab_2s']);
export const BATT = { kWh: 80, kmK: 5.5, cold: .2, hot: .2, fast: .8, key: 'seoulworld-rpg.batt.v1', keyBy: 'seoulworld-rpg.batt-by.v1' };
export const BATT_MSG = { low: '🔋 배터리가 10 % 아래예요. 남은 전기로 약 {km} km, 가까운 전기차 충전소에 들르세요(폰 지도에서 보여요)', empty: '🔋 배터리가 다 닳았어요. 보험 긴급출동이 약 {km} km 갈 만큼 충전해 줬어요(추정), 가까운 충전소로 가세요' };
// 쉬지 않고 오래 운전: 한국도로공사는 2시간마다 휴게소나 졸음쉼터에서 쉬라고 권한다(2023~2025 7월 고속도로 사망자 83 %가 졸음, 전방 주시 태만, 뉴시스 2026-07-07).
//   차가 움직인 시간을 더해 DRIVE_REST.warn초가 되면 알리고 그 뒤 again초마다 다시. 운전을 DRIVE_REST.reset초 넘게 쉬었거나(차에서 내림 포함)
//   휴게소에서 쉬어 가기(생활 행동 reststop)를 하면 처음부터. 시간은 실제 시각(게임 시계가 실제 한국 시각을 따름)
export const DRIVE_REST = { warn: 7200, again: 1800, reset: 900 };
export const DRIVE_REST_MSG = '😴 쉬지 않고 {h}시간 넘게 몰았어요. 졸음운전은 크게 위험해요. 가까운 휴게소나 졸음쉼터에서 쉬어 가세요(폰 지도에서 보여요)';
/** 운전 시간 상태 S {t, last, next}를 dt초 움직임으로 늘리고, 알릴 때면 지난 시간(초)을 돌려줌 */
export function driveRest(S, dt, moving, now = Date.now()) {
  if (!(now - (S.last ?? -Infinity) <= DRIVE_REST.reset * 1000)) { S.t = 0; S.next = DRIVE_REST.warn; }
  S.last = now; if (moving) S.t += dt;
  if (S.t < S.next) return 0;
  S.next += DRIVE_REST.again; return S.t;
}
export const DRIVE_S = { t: 0, next: DRIVE_REST.warn };
globalThis.addEventListener?.('koop:act', e => { if (e?.detail?.fx === 'reststop') { DRIVE_S.t = 0; DRIVE_S.next = DRIVE_REST.warn; } });
// 다 닳으면 긴급출동 충전(자동차보험 특약 어림, 추정): BATT_SOS km 갈 만큼만
export const BATT_SOS = 10;
export const evColdK = T => { if (!Number.isFinite(T)) return 1; const [a, b] = FUEL_COLD.t, c = Math.max(0, Math.min(1, (a - T) / (a - b))); return 1 / (1 - BATT.cold * c); };
// 빠르기: 시속 80~90 km에서 100~110 km로 올리면 휘발유 차 연비가 12~18 % 떨어진다(교통안전공단 실험, 서울시 미디어허브 2012 인용).
//   시속 FAST.v0 km 위로 1 km/h마다 FAST.k씩 더 씀(가운데 값 15 %를 25 km/h로 나눈 기울기 + 곧은 선으로 늘림, 추정). 그 아래는 그대로.
//   전기차도 같은 기울기로 둠(공기 저항이 커지는 것은 같음, 추정)
export const FAST = { v0: 80, k: .0072 };
/** 속도 v(m/s)에서 연료, 전기를 더 쓰는 배율(1 이상) */
export const speedK = v => 1 + FAST.k * Math.max(0, Math.abs(+v || 0) * 3.6 - FAST.v0);
// 전기차마다 배터리(kWh)와 상온 전비(km/kWh): 흔한 차급 어림(추정). 로드스터 80, 5.8; 셔틀(소형 전기 버스) 150, 1.3; 전기 SUV 80, 5.5;
//   전기 픽업 120, 3.6; 2인승 자율주행 택시 30, 7.5. 남은 양은 차마다 localStorage(BATT.keyBy)
//   세 번째 값: 차가 받는 급속 최대 출력 kW(추정: 작은 배터리일수록 낮음). 충전기보다 낮으면 충전 시간이 그만큼 길어짐(interact/city-interact.js evCharge)
export const BATT_BY = { roadster: [80, 5.8, 150], roadster_open: [80, 5.8, 150], shuttle: [150, 1.3, 100], suv_ev: [80, 5.5, 150], pickup_ev: [120, 3.6, 150], cab_2s: [30, 7.5, 50] };
export const capOf = id => BATT_BY[id]?.[0] ?? BATT.kWh, kmkOf = id => BATT_BY[id]?.[1] ?? BATT.kmK;
/** 달린 거리 m만큼 쓴 전기(kWh), v는 속도(m/s, 없으면 빠르기 없음), id는 차 */
export const battUse = (m, T, v, id) => Math.abs(m) / 1000 / kmkOf(id) * evColdK(T) * hotK(T, 1) * speedK(v);
export const KML = { scooter_125: 40, truck_1t: 9, kcar_box: 13, sedan_mid: 10, sedan_l: 9.5, suv_c: 11.5, suv_mid: 10.5 };
// 연료통(L): 차마다 따로(흔한 국산 차 제원 어림, 추정): 준중형 50, 대형 세단 70, 준중형 SUV 54, 중형 SUV 67, 박스형 경차 38, 1톤 탑차 65,
//   125cc 스쿠터 8, LPG 중형 택시 54(64 L 용기에 85 %까지만 채움). 남은 양도 차마다 따로 localStorage(FUEL.keyBy)에
export const TANK = { sedan_c: 50, sedan_l: 70, suv_c: 54, suv_mid: 67, kcar_box: 38, truck_1t: 65, scooter_125: 8, sedan_mid: 54 };
export const tankOf = id => TANK[id] ?? AIR_FUEL[id]?.tank ?? (id === BOAT_ID ? BOAT_FUEL.tank : null) ?? FUEL.tank;
/** 달린 거리 m만큼 쓴 연료(L), T는 기온(도, 없으면 추위 없음), id는 차, v는 속도(m/s) */
export const fuelUse = (m, T, id, v) => Math.abs(m) / 1000 / (KML[id] ?? FUEL.kmL) * coldK(T) * hotK(T) * speedK(v);
// 공회전: 서 있어도 시동이 걸려 있으면 휘발유 승용차는 10분에 130~170 cc를 쓴다(교통안전공단 에코 드라이브 10계명, 이투데이 2026 인용) -> 시간당 0.9 L.
//   다른 차는 연비 비율로 늘이고 줄임(스쿠터는 적게, 1톤 트럭은 많게, 추정). 전기차는 공회전 없음(냉난방은 뺌, 단순화)
export const IDLE = { Lh: .9 };
/** 서 있던 dt초 동안 공회전으로 쓴 연료(L) */
export const idleUse = (dt, id) => Math.max(0, +dt || 0) * IDLE.Lh / 3600 * FUEL.kmL / (KML[id] ?? FUEL.kmL);
// 속도계(#speed) 옆 작은 연료 눈금: 연료를 쓰는 차를 몰 때만, 남은 양 %(10 % 아래면 빨강). 바뀔 때만 글자를 고침
let fgEl = null;
export function fuelGauge(on, f, tank, D = globalThis.document, ic = '⛽') {
  if (!D) return null;
  if (!fgEl || !fgEl.isConnected) { const sp = D.getElementById('speed'); if (!sp) return null; fgEl = D.getElementById('spd-fuel') || D.createElement('small'); fgEl.id = 'spd-fuel'; fgEl.style.cssText = 'margin-left:8px;letter-spacing:0;text-transform:none'; sp.appendChild(fgEl); }
  if (!on || !(tank > 0)) { fgEl.style.display = 'none'; return fgEl; }
  const p = Math.round(Math.max(0, f) / tank * 100);
  if (fgEl._p !== ic + p) { fgEl._p = ic + p; fgEl.textContent = ic + ' ' + p + '%'; fgEl.style.color = p <= FUEL.warn * 100 ? '#f87171' : ''; }
  fgEl.style.display = ''; return fgEl;
}
const battMap = () => { try { const o = JSON.parse(globalThis.localStorage?.getItem(BATT.keyBy) || '{}'); return o && typeof o === 'object' ? o : {}; } catch { return {}; } };
/** 이 전기차의 남은 kWh: 저장한 값, 처음 타면 suv_ev만 옛 한 통 값(battLoad), 나머지는 80 % */
export const battLoadBy = id => { const v = +battMap()[id], cp = capOf(id); return Number.isFinite(v) && v >= 0 ? Math.min(cp, v) : id === 'suv_ev' ? Math.min(cp, battLoad()) : cp * BATT.fast; };
export const battSaveBy = (id, k) => { try { const o = battMap(); o[id] = +(+k).toFixed(2); globalThis.localStorage?.setItem(BATT.keyBy, JSON.stringify(o)); } catch {} };
const battLoad = () => { try { const L = globalThis.localStorage, r = L?.getItem(BATT.key), v = +r; return r != null && Number.isFinite(v) && v >= 0 ? Math.min(BATT.kWh, v) : BATT.kWh * BATT.fast; } catch { return BATT.kWh * BATT.fast; } };
const fuelLoad = () => { try { const v = +globalThis.localStorage?.getItem(FUEL.key); return Number.isFinite(v) && v >= 0 && globalThis.localStorage.getItem(FUEL.key) !== null ? Math.min(FUEL.tank, v) : FUEL.tank; } catch { return FUEL.tank; } };
// 차마다 남은 연료: { id: L }. 처음 타는 차는 예전 한 통 값(fuelLoad, 준중형 세단만) 또는 가득
const fuelMap = () => { try { const o = JSON.parse(globalThis.localStorage?.getItem(FUEL.keyBy) || '{}'); return o && typeof o === 'object' ? o : {}; } catch { return {}; } };
export const fuelLoadBy = id => { const v = +fuelMap()[id], t = tankOf(id); return Number.isFinite(v) && v >= 0 ? Math.min(t, v) : id === 'sedan_c' ? Math.min(t, fuelLoad()) : t; };
export const fuelSaveBy = (id, l) => { try { const o = fuelMap(); o[id] = +(+l).toFixed(2); globalThis.localStorage?.setItem(FUEL.keyBy, JSON.stringify(o)); } catch {} };
// 기체가 부딪혀 상했을 때(35 % 아래는 fleet-damage.js 의 불 경고가 대신한다)
const AIR_FUEL_MSG = {
  low: '⛽ 연료가 10 % 아래예요. 남은 연료로 약 {m}분 날 수 있어요. 공항에 내려 급유하세요',
  empty: '⛽ 연료가 떨어져 엔진이 멈췄어요. 활공하며 평평한 곳에 내리세요',
  heli: '⛽ 연료가 떨어져 엔진이 멈췄어요. 로터가 바람에 돌며 천천히 내려가요. 빈 땅으로 가세요',
};
const BOAT_FUEL_MSG = {
  low: '⛽ 배 연료가 10 % 아래예요. 남은 연료로 약 {m}분 갈 수 있어요. 가까운 항구에 들르세요',
  empty: '⛽ 배 연료가 떨어져 엔진이 멈췄어요. 급유선을 부를 수 있어요',
};
const BOAT_MSG = {
  on: '🚤 어선에 탔어요. {k}', garage: '🚤 배에서 내린 뒤 차를 고를 수 있어요',
  land: '💥 배가 뭍에 부딪혔어요. 내구도 {n}%', rock: '💥 배가 암초에 부딪혔어요. 내구도 {n}%', wall: '💥 배가 부딪혔어요. 내구도 {n}%',
  walk: '🚤 선원이 키를 넘겨받았어요. 갑판과 조타실을 걸어 다녀 보세요. 키 옆에서 다시 몰 수 있어요',
  left: '🚤 배에서 떨어졌어요. 선원이 배를 세우고 기다려요', blocked: '🚤 앞이 막혀 선원이 배를 세웠어요',
};
// 배 위에서 E 키로 하는 일
const BOAT_DO = { helm: '키 잡고 몰기', stop: '선원에게 배를 세워 달라고 하기', go: '선원에게 배를 몰아 달라고 하기', land: '뭍으로 내리기' };
const BOAT_KEYS = ['W S 앞뒤, A D 방향, Shift 힘껏, E 배 안 걷기, F 내리기', '왼쪽은 방향, 오른쪽은 앞뒤예요'];
const AIR_HIT = '💥 기체가 부딪혔어요. 내구도 {n}%';
export default function make(__lib) {
const { THREE, FleetSpecs, FLEET_ORDER, setFleetSpecs, fleetBrake, fleetNight, FleetModels, disposeObject3D, getSh, axes, fmt } = __lib;
const { createAircraft, loadAircraft, createParachute, updateAircraft } = makeAircraft(__lib), { createCarDamage } = makeDamage(__lib);


const { sin, cos, abs, min, max, atan2, pow, floor, PI } = Math, { clamp } = THREE.MathUtils, D = document;

const FLAT_MSG = '🛞 연석에 부딪혀 타이어가 터졌어요. 속도를 줄이고 정비소에서 고치세요';
const FLOOD_MSG = '🌊 차가 물에 빠져 시동이 꺼졌어요. 물가로 나와 차를 다시 부르세요';
const SHORE_MSG = '🌊 물에서는 차를 부를 수 없어요. 물가로 나와서 부르세요';
const NO_CAR = '가진 차가 없어요. 메뉴의 내 차, 자동차 매장에서 살 수 있어요';
const DECK_MSG = '차는 이 배의 차량 갑판에 있어요. 걸어 내려가서 타세요.';
function createFleetManager({ scene, st, coll, heightAt, surfaceAt, clampWorld, onToast, onModeChange }) {
  FleetSpecs[BOAT_ID] ||= BOAT_SPEC; // 차고 목록에는 없다. 항구에서만 탄다
  const say = (m, v) => onToast?.(Object.entries(v || {}).reduce((s, [k, x]) => s.replace('{' + k + '}', x), globalThis.__i18n?.tr?.(m) ?? m));
  const boats = createBoats({ THREE, scene, coll, st, heightAt, tell: w => say(BOAT_MSG[w], { n: Math.round(st.car.hp ?? 100) }) });
  let landId = null, berth = null, boatT = 0; // 배에 타기 전에 몰던 차, 타고 나온 배의 번호
  const sAt = surfaceAt || heightAt, UI = getSh()?.ui || {}, FT = UI.fltT || [], FC = UI.fltC;
  const root = Object.assign(new THREE.Group(), { name: FC[20] });
  scene.add(root);
  let currentId = FC[4], activeModel = null, sirenOn = false, sirenPhase = 0, paraMesh = null, paraOpen = false, garageOpen = false;
  const damage = createCarDamage({ scene, st, onToast, onWreck: () => onModeChange?.('wreck'), model: () => root, spec: () => FleetSpecs[currentId] });
  const truckLivery = () => activeModel?.userData.sanitation ? 'sanitation' : '';
  damage.onRepair = () => selectVehicle(currentId, true, truckLivery());
  wear().fx = damage.others; // 거리의 차, 배, 기체도 같은 연기와 불
  // 손으로 모는 차의 움직임(fleet-drive.js)과 뒤 카메라의 몸짓(drive-view.js)
  const D3 = createDrive(), M = D3.S, view = createDriveView(), land = { mu: 1, roll: 0, rough: 0, t: 0 }, I = {}, at = { x: 0, z: 0 };
  const marks = createTyreMarks(THREE, scene), bits = createGlassBits(THREE, scene, (x, z, y) => sAt(x, z, y, 1.2));
  // 마른 포장에서 미끄러지는 바퀴만 자국을 남긴다. 앞바퀴는 앞이 밀리거나 ABS 가 걸릴 때, 뒷바퀴는 뒤가 끌리거나 헛돌 때
  function leaveMarks(c, spec, gripped, off) {
    const v = abs(c.speed), T = tune(spec), wet = roadGrip() < 1, dry = !off && !wet && !c.impactAir && !(c.vy < 0) && !land.rough;
    const back = !dry ? 0 : max(gripped.hand && v > 3 ? .9 : 0, c.wrecked && v > 1 ? .9 : 0, c.slip > .22 ? min(1, c.slip * 1.6) : 0, T.drive !== 'F' ? M.spin : 0);
    const front = !dry ? 0 : max(c.wrecked && v > 1 ? .9 : 0, M.abs && v > 4 ? .34 : 0, M.slide > .75 && v > 8 ? .3 : 0, T.drive !== 'R' ? M.spin * .8 : 0);
    const sy = sin(c.yaw), cy = cos(c.yaw), half = T.two ? 0 : spec.width * .42;
    for (let k = 0; k < 4; k += T.two ? 2 : 1) {
      const f = k < 2 ? T.a : -T.b, s = k & 1 ? half : -half;
      marks.drag(k, c.pos.x - sy * f + cy * s, c.pos.y + f * sin(gp) + s * sin(gq) + .012, c.pos.z - cy * f - sy * s, k < 2 ? front : back, T.heavy ? .13 : .095, sy, cy);
    }
  }
  const sunk = { z: 0, p: 0, q: 0 }, POSE = { z: 0, p: 0, q: 0 };
  let grindAt = -1e9;
  // 바닥이나 옆면이 긁히는 소리(실제 녹음)
  function grind(k) { const n = performance.now(); if (n - grindAt < 380) return; grindAt = n; globalThis.__koopSfx?.cue?.('scrape', min(.6, k)); }
  let gp = 0, gq = 0, seenP = 0, seenR = 0, rise = 0, revT = 0;
  // 바퀴 밑: 흙, 풀밭은 덜 붙잡고 무겁게 구르며 차가 흔들린다(붙잡는 몫과 저항은 추정). 보도블록은 조금 거칠다
  function underWheels(c, dt) {
    if ((land.t -= dt) > 0) return; land.t = .12;
    const g = globalThis.__game, { x, y, z } = c.pos, onRoad = !coll?.roadAt || coll.roadAt(x, z, y + 1.6, y) > y - 1;
    const soft = !onRoad && y < heightAt(x, z) + .6 && groundSurface({ cover: g?.coverAt?.(x, z) ?? 0 }) === 'grass';
    land.mu = soft ? .62 : 1; land.roll = soft ? .55 : 0; land.rough = soft ? 1 : !onRoad && coll?.sidewalkAt?.(x, z) > -1e8 ? .22 : 0;
  }
  // 차체 앞, 가운데, 뒤의 세 원이 벽에 닿는지 본다. 닿은 자리에서 튕기므로 모서리를 박으면 차가 돌아간다
  function walls(c, spec) {
    const r = spec.width * .5 + .04, reach = max(0, spec.length * .5 - r);
    let best = null;
    for (const f of [0, reach, -reach]) {
      const px = -sin(c.yaw) * f, pz = -cos(c.yaw) * f; let hit;
      if (!f) hit = coll.push(c.pos, r, c.pos.y + .6);
      else {
        at.x = c.pos.x + px; at.z = c.pos.z + pz; hit = coll.push(at, r, c.pos.y + .6);
        if (hit) { c.pos.x = at.x - px; c.pos.z = at.z - pz; }
      }
      if (!hit) continue;
      const { nx, nz, b } = hit, closing = D3.bounce(c, spec, nx, nz, px, pz);
      if (closing > (best?.closing || 0)) best = { closing, nx, nz, b, x: px - nx * r, z: pz - nz * r };
    }
    return best;
  }
  st.car.onHit = (imp, nx, nz, percent) => {
    view.hit(imp); if (st.touchDrive && imp > 3) globalThis.navigator?.vibrate?.(min(140, imp * 9)); st.rumble?.(imp);
    const hp = st.car.hp ?? 100, other = st.car.struck; st.car.struck = null;
    const at0 = nx || nz ? st.car.hitAt : 0; st.car.hitAt = null;
    damage.hit(imp, nx, nz, percent);
    if (percent == null && imp > 6 && !isAir(currentId) && currentId !== BOAT_ID) { // 앞을 세게 박으면 그쪽 앞바퀴가 휘어 차를 끈다(왼쪽 +)
      const c = st.car, sy = sin(c.yaw), cy = cos(c.yaw), ahead = -nx * sy - nz * cy, left = nz * sy - nx * cy;
      if (ahead > .2) c.bent = clamp((c.bent || 0) + (left || 1) * min(.008, (imp - 5) * .0011), -.012, .012);
    }
    if (at0 !== 0 && imp > V0 && !st.car.wrecked && levels && FleetSpecs[currentId].kind !== 'moto') dentAt(imp, nx, nz, at0);
    if (other) wear().collide(other, percent ?? (imp < 3.5 ? 0 : (imp - 3) * 2.4), FleetSpecs[currentId].mass);
    if (isAir(currentId)) {
      const left = Math.round(st.car.hp ?? 100);
      if (percent == null && left < Math.round(hp) && left >= 35) onToast?.((globalThis.__i18n?.tr?.(AIR_HIT) ?? AIR_HIT).replace('{n}', left));
      return;
    }
    // 차 안의 나도 충격만큼 다치고, 아주 세면 튕겨 나온다(carjack.js throwMe)
    if (imp > 7 && !(st.car.eject?.imp > imp) && /car|bus|truck/.test(FleetSpecs[currentId].kind) && st.mode === 'drive' && !st.car.raceMode && !st.car.raceLock) st.car.eject = { imp, nx, nz, out: true };
    if (imp > FALL && FleetSpecs[currentId].kind === 'moto' && st.mode === 'drive' && !st.car.raceMode) {
      const c = st.car, sy = sin(c.yaw), cy = cos(c.yaw); c.eject = { imp, nx, nz };
      if (levels && addFall(c.dents ||= [], Math.sign(nz * sy - nx * cy) || 1, imp, -nx * sy - nz * cy > .5)) press(); // 넘어질 쪽(carjack.js ejectRider)이 긁힌다
    }
  };
  // 맞은 자리의 차체가 눌린다(car-dents.js). h: 차 가운데에서 닿은 자리까지 x, z 와 닿은 폭의 절반 half (모르면 그쪽 면 전체)
  let skinned = null; // 거리에서 빼앗은 차의 외장 { m, geo 원래 형상 }
  function dentAt(imp, nx, nz, h) {
    const c = st.car, sy = sin(c.yaw), cy = cos(c.yaw), left = (x, z) => z * sy - x * cy, ahead = (x, z) => -x * sy - z * cy;
    const x = h?.x || 0, z = h?.z || 0;
    if (!addDent(c.dents ||= [], FleetSpecs[currentId], imp, { x: left(x, z), z: ahead(x, z), ox: left(nx, nz), oz: ahead(nx, nz), half: h?.half ?? (abs(left(nx, nz)) > .75 ? .7 : undefined) }, levels.room)) return; // 벽을 옆으로 받으면 닿은 모서리 둘레만
    press();
  }
  // 자국대로 외장을 다시 만들고, 새로 깨진 유리가 있으면 소리를 낸다
  function press(quiet) {
    const c = st.car, geos = dentSkin() ? [skinned.m.geometry] : levels?.dent(c.dents), { x, y, z } = c.pos || {}, v = c.speed || 0;
    if (geos) ringGlass(c.dents, geos, { x, y, z, h: c.yaw + PI, vx: (c.kickX || 0) - sin(c.yaw) * v, vz: (c.kickZ || 0) - cos(c.yaw) * v }, quiet);
  }
  function dentSkin() {
    const c = st.car, m = root.children.find(o => o.isInstancedMesh && o.name.startsWith('carjack-'));
    if (skinned && skinned.m !== m) unskin();
    if (!m || !c.dents?.length) return false;
    globalThis.__game?.cj?.shut?.();
    skinned ||= { m, geo: m.geometry };
    const list = c.dents.map(k => ({ ...k, s: null })), spec = FleetSpecs[currentId]; seat(list, skinned.geo.attributes.position, spec); // 트럭의 적재함처럼 길이가 다른 외장
    const g = dented(THREE, skinned.geo, list, [0, 0, 0], paintedWheels(skinned.geo), { high: spec.height > 2.2, scuff: false });
    if (g) { if (m.geometry !== skinned.geo) m.geometry.dispose(); m.geometry = g; }
    return true;
  }
  st.car.redent = () => { st.car.flat = null; st.car.bent = 0; if (st.car.dents) press(true); }; // 찌그러진 거리 차를 빼앗아 탔을 때(carjack.js)
  function unskin() { if (skinned && skinned.m.geometry !== skinned.geo) skinned.geo.dispose(); skinned = null; } // 지금 형상은 carjack.js 가 버린다
  function mend() {
    st.car.dents = null; levels?.dent(null);
    if (skinned?.m.parent) { globalThis.__game?.cj?.shut?.(); if (skinned.m.geometry !== skinned.geo) skinned.m.geometry.dispose(); skinned.m.geometry = skinned.geo; }
    skinned = null;
  }
  // 하늘에 두고 내렸거나 터진 기체는 떨어진다
  let loose = false;
  // 차가 떠 있을 때 내렸거나 터지며 튕겨 나온 차: 바퀴가 땅에 닿을 때까지 이어서 떨어진다
  let dropping = false;
  // 기체가 앉을 수 있는 바닥: 땅, 도로, 다리, 배의 갑판, 건물 지붕
  const padAt = (x, z) => {
    const y = st.car.pos.y, s = sAt(x, z, y, 1.8), r = y > s + 1 ? coll?.roofAt?.(x, z, y, .6) ?? -Infinity : -Infinity;
    return max(s, r);
  };
  const isAir = id => { const k = FleetSpecs[id]?.kind; return k === 'plane' || k === 'heli'; };
  // 두 하향등과 후미등의 노면 반사를 한 번에 그린다. 우측 갓길 쪽을 조금 더 멀리 비추고 가장자리를 서서히 감쇠한다.
  const LAMP_N = { night: 1, sunset: .7, morning: .15, noon: 0 };
  const gap = { value: 0 }, nose = { value: 0 };
  const poolMat = new THREE.ShaderMaterial({
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    uniforms: { night: fleetNight, brake: fleetBrake, gap, nose },
    vertexShader: `varying vec2 road; uniform float nose;
      void main(){
        road=vec2(position.x,-position.z+sign(position.z)*nose);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `varying vec2 road;
      uniform float night,gap,brake;
      void main(){
        float x=road.x,d=road.y,w=.47+d*.29;
        if(d<0.){
          float tail=(1.-smoothstep(.0,.39-.2*d,abs(abs(x)-gap)))*smoothstep(0.,.72,-d)*(1.-smoothstep(.65,4.,-d));
          gl_FragColor=vec4(1.,.045,.025,night*(.075+.20*brake)*tail);
          return;
        }
        vec2 t=abs(vec2(x-gap,x+gap))/w;
        vec2 beam=1.-smoothstep(vec2(.04),vec2(1.),t);
        float reach=d-clamp(x,-1.,2.)*1.25;
        float light=dot(beam,vec2(.52))*smoothstep(.12,2.6,d)*(1.-smoothstep(3.,23.,reach));
        gl_FragColor=vec4(.91,.96,1.,night*.33*light);
      }`
  });
  // 앞은 사다리꼴, 뒤는 짧은 띠로 한정해 모바일에서 불필요한 투명 픽셀을 줄인다.
  const beams = new THREE.BufferGeometry(), vertices = new THREE.Float32BufferAttribute(new Float32Array(24), 3);
  beams.setAttribute('position', vertices);
  beams.setIndex([0, 2, 1, 1, 2, 3, 4, 6, 5, 5, 6, 7]);
  const pool = new THREE.Mesh(beams, poolMat);
  pool.renderOrder = 2; pool.visible = false; root.add(pool);
  function placeLamps(id) {
    gap.value = FleetSpecs[id].kind === 'moto' ? .1 : FleetSpecs[id].width * .36;
    const l = nose.value = FleetSpecs[id].length * .5;
    vertices.array.set([-9,0,-l-26, 9,0,-l-26, -1.6,0,-l, 1.6,0,-l, -2,0,l, 2,0,l, -2.3,0,l+4, 2.3,0,l+4]);
    vertices.needsUpdate = true;
    beams.computeBoundingSphere();
    pool.visible = false;
    fleetNight.value = fleetBrake.value = 0;
  }
  function updateLamps() {
    fleetNight.value = st.mode === 'drive' && !isAir(currentId) && currentId !== BOAT_ID && !st.car.wrecked ? Math.max(LAMP_N[globalThis.__game?.env?.tod] ?? 0, globalThis.__game?.env?.dark || 0) : 0;
    pool.visible = fleetNight.value > .1;
  }
  const garageEl = D.getElementById(FC[15]);
  const renderGarage = () => garageEl?.querySelectorAll(FC[17]).forEach(b => b.classList.toggle('active', b.dataset.veh === currentId));

  let levels, sun, sanitation, plough;
  function attach(model) {
    levels?.dispose();
    const id = currentId;
    const light = model.userData.sanitation ? sanitation.light
      : model.userData.light && FleetModels.loadLight && (() => FleetModels.loadLight(id));
    levels = isAir(id) || id === BOAT_ID || id === 'snowplow' || model.userData.ph ? null : carLevels(THREE, model, light, FleetSpecs[id]);
    model.rotation.y = PI;
    root.add(activeModel = model);
    if (st.car.dents?.length) levels?.dent(st.car.dents);
  }
  // 내 차를 잠시 다른 차로 바꿔 탈 때(택시, 근무 차): 부서진 정도와 연료를 적어 두었다가 그대로 되돌린다
  function remember() { const { hp, wrecked, ev, vid, bent, dents } = st.car; return { id: currentId, livery: truckLivery(), hp, wrecked, ev, vid, bent, dents, sirenOn }; }
  function recall({ id, livery, hp, wrecked, ev, vid, bent, dents, sirenOn: siren }) {
    sirenOn = siren; selectVehicle(id, true, livery);
    Object.assign(st.car, { hp, wrecked, ev, vid, bent, dents });
    if (dents) levels?.dent(dents);
  }
  // A phone taxi borrows the driving controls, never the parked car or its fuel.
  let parked = null;
  function boardTaxi() {
    if (parked || st.car.raceMode || st.car.raceLock) return false;
    parked = { ...remember(), pos: st.car.pos.clone(), yaw: st.car.yaw };
    sirenOn = false;
    selectVehicle('sedan_mid', true);
    return true;
  }
  function returnTaxi() {
    if (!parked) return;
    const p = parked;
    parked = null;
    st.car.pos.copy(p.pos);
    st.car.yaw = p.yaw;
    recall(p);
    Object.assign(st.car, { ai: null, onTakeover: null });
  }
  function selectVehicle(id, silent = false, livery = '') {
    // 옛 실제 차명 id(테스트,저장 호환)는 data ui.fltA로 새 일반 id로 바꾼다
    if (!FleetSpecs[id]) id = UI.fltA[id] || FC[4];
    if (parked && id !== 'sedan_mid') {
      // An explicit garage change supersedes the parked selection.
      parked = null;
      st.car.ai = null;
    }
    clearView();
    st.airPilot=null;
    damage.restore();
    currentId = id; st.car.dents = st.car.flat = null; unskin();
    st.car.agl = null; st.car.power = 0; // 새 기체의 계기에 앞 기체 값이 남지 않게
    if (activeModel) { root.remove(activeModel); if (activeModel.plough) activeModel.plough.dispose(); else disposeObject3D(activeModel); }
    if (id !== BOAT_ID) { landId = id; boats.sack(); boats.solid(st.car, false); boats.show(st.car.pos, false); if (berth != null) { ports()?.free(berth); berth = null; } }
    const model = id === 'snowplow' ? plough(THREE)
      : id === 'truck_1t' && livery === 'sanitation' ? sanitation.create()
      : createAircraft(id, livery) || (id === BOAT_ID ? boats.model() : FleetModels.create(id));
    attach(model);
    // 아직 안 받은 차(저폴리 대신 모습)면 전체 팩을 받은 뒤 모델만 바꾼다(속도, 내구도, 자리는 그대로, 멈춤 없음)
    if (model.userData.ph) FleetModels.loadFleetFull().then(() => {
      if (activeModel !== model || currentId !== id) return;
      root.remove(model); disposeObject3D(model);
      attach(FleetModels.create(id));
    }, () => {});
    const c = st.car; Object.assign(c, { id, speed: 0, steer: 0, pitch: 0, roll: 0, vy: 0, impactAir: false, eject: null, kickX: 0, kickZ: 0, spin: 0, drift: 0, agl: 0, sunk: 0, boat: id === BOAT_ID, smoke: HULLS[id]?.smoke || (id === BOAT_ID ? [0, 1.4, -2.4] : undefined) });
    loose = dropping = false; D3.reset(); view.reset(); gp = gq = seenP = seenR = rise = revT = c.heave = c.slip = sunk.z = sunk.p = sunk.q = 0; kerbs.reset();
    const g = sAt(c.pos.x, c.pos.z, c.pos.y);
    if (!isAir(id) || c.pos.y < g) c.pos.y = g;
    root.position.copy(c.pos); root.rotation.set(0, c.yaw, 0);
    placeLamps(id); damage.reset(); renderGarage();
    if (!silent) { const sp = FleetSpecs[id]; onToast?.(`${sp.icon} ${sp.name} 선택`); }
    return FleetSpecs[id];
  }

  function toggleSiren() {
    if (!SIREN[currentId]) { onToast?.(FT[0]); return false; }
    onToast?.(FT[(sirenOn = !sirenOn) ? 1 : 2]); return sirenOn;
  }

  function deployParachute(person, force = false) {
    if (paraOpen) return true;
    if (!force && (st.onGround || st.pos.y - sAt(st.pos.x, st.pos.z, st.pos.y) < 5.5)) return false;
    paraMesh ||= createParachute();
    if (paraMesh.parent !== person) person.add(paraMesh);
    paraMesh.visible = paraOpen = true; st.vy = max(st.vy, -4.5); onToast?.(FT[3]); return true;
  }

  function stowParachute(silent = false) {
    if (!paraOpen) return false;
    paraOpen = false; if (paraMesh) paraMesh.visible = false; if (!silent) onToast?.(FT[4]); return true;
  }

  function updateParachuteMotion(person, keys, dt, velVec) {
    if (!paraOpen) return false;
    const g = sAt(st.pos.x, st.pos.z, st.pos.y), [fwd, side, sh] = axes(keys);
    const glide = fwd || side ? (sh ? 16 : 11) : 5.5, a = fwd || side ? st.camYaw + PI - atan2(side, fwd) : st.yaw, tx = sin(a), tz = cos(a);
    st.pos.x += tx * glide * dt; st.pos.z += tz * glide * dt;
    if (fwd || side) { const d = a - st.yaw; st.yaw += atan2(sin(d), cos(d)) * min(1, dt * 8); }
    st.vy = max(-4.6, st.vy - 9.8 * dt); st.pos.y += st.vy * dt; velVec.set(tx * glide, st.vy, tz * glide);
    coll.push(st.pos, .45, st.pos.y + .5); clampWorld(st.pos);
    if (st.pos.y <= g + .05) { st.pos.y = g; st.vy = 0; st.onGround = true; stowParachute(true); onToast?.(FT[5]); }
    person.position.copy(st.pos); person.rotation.set(0, st.yaw, 0);
    const u = person.userData;
    if (u?.la) { u.la.rotation.set(0, 0, -.45); u.ra.rotation.set(0, 0, .45); u.ll.rotation.x = .25; u.rl.rotation.x = -.15; }
    return true;
  }

  // 지금 모는 차나 기체의 연료통으로 바꾼다. 앞서 몰던 것의 남은 양은 적어 둔다
  function fuelSlot(c) {
    if (c._fid === currentId) return;
    const keep = c._fid == null && Number.isFinite(c.fuel);
    if (c._fid && Number.isFinite(c.fuel)) fuelSaveBy(c._fid, c.fuel);
    c._fid = currentId; c.tank = tankOf(currentId); c.fuel = keep ? min(c.tank, c.fuel) : fuelLoadBy(currentId);
  }
  // 기체와 배의 연료: 거리가 아니라 엔진을 돌린 시간만큼 준다
  function burnTime(c, dt) {
    const f0 = c.fuel, warn = c.tank * FUEL.warn, ship = currentId === BOAT_ID, use = (s, k) => (ship ? boatUse(s, k) : airUse(currentId, s, k)), W = ship ? BOAT_FUEL_MSG : AIR_FUEL_MSG;
    c.fuel = max(0, f0 - use(dt, c.burn));
    if (f0 > warn && c.fuel <= warn) say(W.low, { m: Math.round(c.fuel / use(60)) });
    if (f0 > 0 && c.fuel <= 0) say(currentId === FC[6] ? W.heli : W.empty);
    if ((c._fs = (c._fs || 0) + dt) > 5 || f0 > 0 && !c.fuel) { c._fs = 0; fuelSaveBy(currentId, c.fuel); }
    if ((c._fg = (c._fg || 0) + dt) > .5 || c._fgOn !== 3) { c._fg = 0; c._fgOn = 3; fuelGauge(true, c.fuel, c.tank); }
  }

  const ports = () => globalThis.__game?.portBoats;
  function sail(dt, keys, velVec) {
    const c = st.car, a = axes(keys), t = st.padDrive || st.touchDrive; // 게임패드(pad/pad.js)와 터치 핸들은 같은 모양
    c.vid = BOAT_ID; c.ev = false; fuelSlot(c);
    const drive = t ? [t.gas ? t.throttle ?? 1 : t.brake ? -(t.brakePressure ?? 1) : a[0], t.steer || a[1], a[2]] : a;
    boats.solid(c, false);
    boats.step(c, dt, drive, keys.has('Space')); clampWorld(c.pos); boats.float(c, root, boatT += dt, dt);
    velVec.set(-sin(c.yaw) * c.speed + (c.kickX || 0), 0, -cos(c.yaw) * c.speed + (c.kickZ || 0));
    if (!c.wrecked) burnTime(c, dt);
  }
  /** 걸어서 닿는 배: 내가 몰던 배 또는 항구에 매어 둔 어선 */
  function boatNear() {
    if (st.mode !== 'walk') return null;
    const c = st.car, d = Math.hypot(c.pos.x - st.pos.x, c.pos.z - st.pos.z);
    return currentId === BOAT_ID && !c.wrecked && d < 8 ? { own: true, aboard: boats.aboard(), d, x: c.pos.x, z: c.pos.z } : ports()?.near?.(st.pos.x, st.pos.z, 8) || null;
  }
  function takeBoat(b) {
    if (!b.own) {
      if (berth != null) ports().free(berth);
      ports().take(berth = b.i); st.car.pos.set(b.x, 0, b.z); st.car.yaw = b.yaw + PI;
      const hurt = wear().of('port-' + b.i)?.hp ?? 100; wear().drop('port-' + b.i);
      selectVehicle(BOAT_ID, true); st.car.hp = hurt; activeModel.children[0].material.color.setRGB(...b.tint);
    }
    if (!boats.crew) st.car.speed = 0;
    boats.sack(); boats.solid(st.car, false); boats.load();
  }
  let stay = false, spotT = 0;
  /** 키를 선원에게 맡기고 조타실에 선다(몰던 속력 그대로) */
  function leaveHelm() { if (st.mode !== 'drive' || currentId !== BOAT_ID || st.car.wrecked) return false; stay = true; globalThis.__game.setMode('walk'); return true; }
  /** 걸어 다니는 동안의 배: 선원이 몰고, 세워 둔 배는 떠 있다 */
  function drift(c, dt) {
    if (boats.crew) {
      boats.voyage(c, dt); clampWorld(c.pos);
      const f0 = c.fuel; if (f0 > 0) { c.fuel = max(0, f0 - boatUse(dt, c.burn || 0)); if (!c.fuel) { say(BOAT_FUEL_MSG.empty); fuelSaveBy(BOAT_ID, 0); } }
      if (!boats.crew) { c.speed = c.kickX = c.kickZ = c.spin = 0; fuelSaveBy(BOAT_ID, c.fuel); }
    }
    boats.float(c, root, boatT += dt, dt); boats.solid(c, true); boats.show(c.pos, true); boats.seatCrew(root);
    if ((spotT -= dt) > 0 || !boats.body) return; spotT = .4;
    const on = boats.aboard(), do_ = (at, r, icon, label, run) => ({ at, r, icon, name: BOAT_SPEC.name, label, run }), S = [];
    if (on) {
      boats.level(activeModel);
      S.push(do_([0, .82, -1.95], 1.05, '🚤', BOAT_DO.helm, () => globalThis.__game.toggleCar()));
      S.push(do_([.04, .82, -4.3], 1.05, '🧑‍✈️', boats.crew?.v ? BOAT_DO.stop : BOAT_DO.go, () => { boats.order(c, !boats.crew?.v); spotT = 0; }));
      if (abs(c.speed) < 1 && boats.stepOff(c, st.pos, sAt, true)) for (const at of [[1.4, .82, -2.4], [-1.4, .82, -2.4], [0, 1.37, 3.6]]) S.push(do_(at, 1.3, '⚓', BOAT_DO.land, () => { if (boats.crew) boats.order(c, false); boats.stepOff(c, st.pos, sAt); st.vy = 0; }));
    }
    boats.body.spots = S;
  }

  // 네 바퀴 자리의 노면에서 차체 높이와 기울기를 잰다
  const rest = { y: 0, pitch: 0, roll: 0, lift: 0, tip: 0, lean: 0, up: 0, down: 0, crown: 0, belly: 0, f: 1.3, b: -1.3, w: .75 }, humps = humpsOf(scene);
  // 과속방지턱: 앞뒤 바퀴 자리마다 잰다. lift, tip, lean은 턱이 더한 높이와 앞뒤, 좌우 기울기
  const kerbs = createKerbRide(), W4 = [0, 0, 0, 0], ZERO = { lift: 0, tip: 0, lean: 0, up: 0, down: 0 };
  function overHump(c, fx, fz, rx, rz, y, f, b, w) {
    rest.lift = rest.tip = rest.lean = rest.crown = 0;
    if (!humps.near(c.pos.x, c.pos.z).length) return;
    const at = (l, s) => humps.lift(c.pos.x + fx * l + rx * s, c.pos.z + fz * l + rz * s, y), fl = at(f, -w), bl = at(b, -w), fr = w ? at(f, w) : fl, br = w ? at(b, w) : bl;
    rest.crown = at(0, 0);
    if (!(fl || fr || bl || br)) return;
    const front = (fl + fr) / 2, back = (bl + br) / 2, k = -b / (f - b);
    rest.lift = back + (front - back) * k; rest.tip = atan2(front - back, f - b); rest.lean = w && atan2((fr + br - fl - bl) / 2, w * 2);
  }
  // go: 이번 화면에 간 거리(달리는 중에만). 네 바퀴가 닿은 높이로 차의 자리를 정하고, 갑자기 바뀐 몫(연석)은 스프링에 맡긴다
  function stance(c, spec, cy, go, dt) {
    const two = spec.kind === 'moto', ax = activeModel?.userData.wheelContact, f = ax?.front ?? spec.length * .29, b = ax?.rear ?? -spec.length * .29, w = two ? 0 : (ax?.track || spec.width * .84) / 2;
    const fx = -sin(c.yaw), fz = -cos(c.yaw), rx = cos(c.yaw), rz = -sin(c.yaw), k = -b / (f - b);
    const hC = sAt(c.pos.x, c.pos.z, cy, 3.2), ground = (x, z) => { const h = sAt(x, z, cy, 3.2); return abs(h - hC) > 2.4 ? hC : max(hC - .35, h); };
    const on = (l, s) => wheelOn(ground, c.pos.x + fx * l + rx * s, c.pos.z + fz * l + rz * s, fx, fz);
    W4[0] = on(f, -w); W4[1] = w ? on(f, w) : W4[0]; W4[2] = on(b, -w); W4[3] = w ? on(b, w) : W4[2];
    const K = go === undefined ? ZERO : kerbs.step(W4, go, Math.tan(rest.pitch), f, b, w, dt), front = (W4[0] + W4[1]) / 2, back = (W4[2] + W4[3]) / 2, plane = back + (front - back) * k, room = clearance(spec);
    rest.f = f; rest.b = b; rest.w = w;
    rest.y = max(hC - room, plane) - K.lift + (two ? .008 : hC > heightAt(c.pos.x, c.pos.z) + .35 ? .02 : .09);
    rest.pitch = atan2(front - back, f - b) - K.tip; rest.roll = w && atan2((W4[1] + W4[3] - W4[0] - W4[2]) / 2, w * 2) - K.lean;
    overHump(c, fx, fz, rx, rz, rest.y, f, b, w);
    rest.belly = max(hC, plane) - plane + rest.crown - rest.lift - room; // 0보다 크면 바퀴 사이의 땅이 바닥에 닿는다
    rest.lift += K.lift; rest.tip += K.tip; rest.lean += K.lean; rest.up = K.up; rest.down = K.down;
    rest.y += rest.lift;
    return rest;
  }
  function drop(c, dt) {
    const spec = FleetSpecs[currentId], s = stance(c, spec, c.pos.y), v0 = c.vy || 0; kerbs.reset();
    s.pitch += s.tip; s.roll += s.lean;
    if (c.wrecked && spec.kind === 'moto') { s.roll = (c.roll < 0 ? -1 : 1) * 1.45; s.y += .27; } // 터진 이륜차는 옆으로 눕는다
    const k = min(1, dt * 9), p = c.pitch || 0, q = c.roll || 0;
    c.vy = max(-45, v0 - 9.81 * dt); c.pos.y += (v0 + c.vy) * .5 * dt;
    c.pitch = p + (s.pitch - p) * k; c.roll = q + (s.roll - q) * k;
    if (c.pos.y <= s.y) {
      c.pos.y = s.y; c.vy = 0; c.impactAir = false;
      if (abs(c.pitch - s.pitch) + abs(c.roll - s.roll) < .01) dropping = false;
    }
    pose(c);
  }

  // 깊은 물(사람이 헤엄치는 곳, swim/swim.js query)에 바퀴가 잠긴 자리인가. 다리 위와 물 위로 난 길은 뺀다
  function inWater({ x, y, z }) {
    const g = globalThis.__game;
    if (g?.coverAt?.(x, z) !== 3 || y > heightAt(x, z) + 1.5 || coll?.solids?.under?.({ x, y, z })) return false;
    const w = g.swim?.query?.(x, z);
    if (!w || y > w.S + .35) return false;
    const r = g.streamer?.nearestRoad?.(x, z, 20);
    return !(r && Math.hypot(r.x - x, r.z - z) < (r.w || 8) / 2 + 1 && (coll?.roadCeilAt?.(x, z, y, y + 60) ?? Infinity) === Infinity);
  }
  // 강이나 바다로 들어간 차: 물에 막혀 서고 시동이 꺼져 가라앉는다. FLOOD 초는 추정(실제 차는 몇 분 떠 있기도 한다)
  const FLOOD = 1.5;
  let floodT = 0, floodAt = 0, flooded = false;
  function flood(c, dt) {
    if (c.raceMode) return;
    if ((floodAt -= dt) <= 0) { floodAt = .2; flooded = inWater(c.pos); }
    if (!flooded) { floodT = 0; return; }
    c.speed *= pow(.06, dt);
    if ((floodT += dt) < FLOOD) return;
    floodT = 0; flooded = false; c.ai = null;
    onToast?.(FLOOD_MSG, 'must'); onModeChange?.('wreck');
    if (st.mode !== 'drive') { c.vy = 0; c.pos.y -= 5000; } // 견인된 차와 같은 자리(carjack.js tow). 다시 부르면 새로 온다
  }

  function warnGrip(c,gk,icy = gk <= GRIP.ice) {
    if(gk>=.5)c._gw=0;
    if (gk < .5 && c._gw !== gk && abs(c.speed) > 3) { c._gw = gk; onToast?.(GRIP_MSG[icy ? 'ice' : 'snow']); }
  }
  function updateGroundVehicle(dt, keys, velVec) {
    const c = st.car, spec = FleetSpecs[currentId]; c.nitro ??= 1;
    const driveLocked = c.raceLock || (activeModel?.userData.sanitation && st.duty?.job?.crewOutside);
    if (driveLocked) c.kickX = c.kickZ = c.spin = 0;
    if (driveLocked) { c.speed = c.drift = 0; c.boosting = false; velVec.set(0, 0, 0); root.position.copy(c.pos); root.rotation.set(0, c.yaw, 0); return; }
    let [, side, sh, , acc, brk] = c.wrecked ? [0, 0, 0, 0, 0, 0] : axes(keys), steerIn = -side, hand = keys.has('Space');
    const touch = !c.wrecked && (st.padDrive || st.touchDrive); // 게임패드(pad/pad.js)와 터치 핸들은 같은 모양
    if (touch) {
      if (touch.steer) { side = touch.steer; steerIn = -side; }
      if (touch.gas) acc = touch.throttle ?? 1;
      if (touch.brake) { acc = 0; brk = touch.brakePressure ?? 1; }
    }
    const winter=globalThis.__game?.weather?.winter;
    let gk = 1;
    if (!winter) gk = roadGrip(undefined, coll, c.pos);
    const ai = c.ai, hp = c.hp ?? 100, two = spec.kind === 'moto';
    // 상한 차: 내구도 70부터 엔진 힘이 줄고(0에서 절반), 앞을 박아 휜 바퀴는 한쪽으로 끈다. 고치면 돌아온다(크기는 추정)
    const weak = 1 - .5 * clamp((70 - hp) / 70, 0, 1); if (hp >= 100) { c.bent = 0; c.flat = null; }
    const surface=winter?.at(c.pos.x,c.pos.y,c.pos.z);
    const grip=surface?winter.traction(surface):gk;
    warnGrip(c,grip,surface?.ice);
    c.vid = currentId; const fuelOn = !parked && !c.raceMode && !c.raceLock && !NO_FUEL.has(currentId); if (fuelOn) fuelSlot(c);
    const evOn = c.ev = !c.raceMode && !c.raceLock && EV.has(currentId); if (evOn && c._bid !== currentId) { const keep = c._bid == null && Number.isFinite(c.batt); if (c._bid && Number.isFinite(c.batt)) battSaveBy(c._bid, c.batt); c._bid = currentId; c.cap = capOf(currentId); c.maxKW = BATT_BY[currentId]?.[2] ?? 0; c.batt = keep ? min(c.cap, c.batt) : battLoadBy(currentId); }
    // 자동 주행(traffic autopilot): 조향,가속,제동을 아날로그 값으로 넣는다. 방향키를 누르면 즉시 수동으로 돌아간다.
    if (ai) { if (acc || brk || side || hand) { c.ai = null; c.onTakeover?.(); } else { steerIn = ai.st / spec.steer; acc = ai.a; brk = ai.b; } }
    if (!c.wrecked && (hand || brk && !touch?.reverse && c.speed >= 0)) fleetBrake.value = 1;
    const boost = (sh || (c.raceMode && keys.has('KeyN'))) && c.nitro > .03 && !c.ai;
    // In free drive, Shift can supply throttle while a car is rolling forward.
    if (boost && !acc && !brk && !hand && !c.raceMode && spec.kind === 'car' && c.speed > .3) acc = 1;
    const fx = -sin(c.yaw), fz = -cos(c.yaw), cy = c.pos.y;
    const hSf = sAt(c.pos.x + fx * 2, c.pos.z + fz * 2, cy), hSb = sAt(c.pos.x - fx * 2, c.pos.z - fz * 2, cy), slope = abs(hSf - hSb) < 3.5 ? (hSf - hSb) / 4 : 0;
    // 최고속에 가까울수록 가속이 줄고, 발을 떼면 엔진 브레이크와 구름 저항으로 서서히 준다.
    if ((fuelOn && c.fuel <= 0 || evOn && c.batt <= 0) && acc > 0 && c.speed >= 0) acc = 0;
    c.boosting = !!(boost && acc);
    const spd0 = abs(c.speed), dr0 = hand && spd0 > 9;
    c.nitro = c.boosting ? max(0, c.nitro - dt * .24) : min(1, c.nitro + dt * (dr0 ? .24 : .14));
    const ox = c.pos.x, oz = c.pos.z, vmax = (boost ? spec.boostSpeed * 1.08 : spec.maxSpeed) * (hp < 30 ? .62 : 1);
    // 손으로 몰든 자동으로 달리든, 네 바퀴든 두 바퀴든 같은 셈을 지난다(fleet-drive.js)
    underWheels(c, dt);
    const soft = flatRide(c.flat, rest.f, rest.b, rest.w), rough = max(land.rough, spd0 > 1 ? soft.rough : 0);
    const back = c.speed < -.5; // 굴러가던 쪽과 반대 페달은 먼저 세운다
    revT = brk && c.speed < .5 ? revT + dt : 0;
    const rev = brk && c.speed < .5 && revT > .1 && !(touch?.brake && !touch.reverse);
    Object.assign(I, { auto: false, pull: (c.bent || 0) + soft.pull, acc: back ? 0 : acc, brk: back ? acc : rev ? 0 : brk, rev: rev ? brk : 0, steer: clamp(steerIn, -1, 1), hand, boost, slope, mu: gk * land.mu * soft.mu, roll: land.roll + soft.roll, wrecked: !!c.wrecked, air: !!c.impactAir || !!c.vy, vmax, race: c.raceMode, weak });
    I.mu=grip*land.mu*soft.mu;
    I.frozen=!!surface?.ice;
    if (c.ai) follow(I, c, spec);
    const { vx, vz } = D3.step(c, spec, I, dt);
    const spd = abs(c.speed); c.pos.x += vx * dt; c.pos.z += vz * dt;
    if (!parked && !c.raceMode && !c.raceLock) { const dh = driveRest(DRIVE_S, dt, abs(c.speed) > 1); if (globalThis.__game) globalThis.__game.driveRest = DRIVE_S; if (dh) onToast?.((globalThis.__i18n?.tr?.(DRIVE_REST_MSG) ?? DRIVE_REST_MSG).replace('{h}', Math.floor(dh / 3600))); }
    if (fuelOn && !c.speed && !c.wrecked && c.fuel > 0) c.fuel = max(0, c.fuel - idleUse(dt, currentId));
    if (fuelOn && c.speed) { const f0 = c.fuel; c.fuel = max(0, f0 - fuelUse(c.speed * dt, globalThis.__game?.weather?.liveData?.tempC, currentId, c.speed)); if (f0 > c.tank * FUEL.warn && c.fuel <= c.tank * FUEL.warn) onToast?.((globalThis.__i18n?.tr?.(FUEL_MSG.low) ?? FUEL_MSG.low).replace('{km}', Math.round(c.fuel / fuelUse(1000, globalThis.__game?.weather?.liveData?.tempC, currentId, c.speed)))); if (f0 > 0 && c.fuel <= 0) onToast?.(FUEL_MSG.empty);
      if ((c._fs = (c._fs || 0) + dt) > 5) { c._fs = 0; fuelSaveBy(currentId, c.fuel); } }
    if(evOn && !c.speed && c.batt>0){
      const t=globalThis.__game?.weather?.liveData?.tempC;
      if(Number.isFinite(t)&&t<5){
        const kw=Math.min(3.6,(5-t)*.16);
        c.batt=Math.max(0,c.batt-kw*dt/3600);
        if((c._bs=(c._bs||0)+dt)>5){c._bs=0;battSaveBy(currentId,c.batt);}
      }
    }
    if (evOn && c.speed) { const b0 = c.batt, T = globalThis.__game?.weather?.liveData?.tempC; c.batt = max(0, b0 - battUse(c.speed * dt, T, c.speed, currentId)); const tr = m => globalThis.__i18n?.tr?.(m) ?? m;
      if (b0 > c.cap * FUEL.warn && c.batt <= c.cap * FUEL.warn) onToast?.(tr(BATT_MSG.low).replace('{km}', Math.round(c.batt / battUse(1000, T, c.speed, currentId)))); if (b0 > 0 && c.batt <= 0) { c.batt = BATT_SOS / kmkOf(currentId); onToast?.(tr(BATT_MSG.empty).replace('{km}', BATT_SOS)); }
      if ((c._bs = (c._bs || 0) + dt) > 5) { c._bs = 0; battSaveBy(currentId, c.batt); } }
    { const gk = fuelOn ? 1 : evOn ? 2 : 0; if (!ai && ((c._fg = (c._fg || 0) + dt) > .5 || c._fgOn !== gk)) { c._fg = 0; c._fgOn = gk; fuelGauge(gk > 0, evOn ? c.batt : c.fuel, evOn ? c.cap : c.tank, undefined, evOn ? '🔋' : '⛽'); } }
    const hit = walls(c, spec);
    if (hit && !two && spd > 2.5 && hit.closing < spd * .6) grind(.12 + spd * .02); // 벽을 스치며 간다
    if (hit) { if (hit.closing > 3) onToast?.(FT[6]); c.struck = hit.b; c.hitAt = hit; c.onHit(hit.closing, -hit.nx, -hit.nz); }
    const hd = c.yaw - (c.drift || 0) * .58, mx = -sin(hd), mz = -cos(hd);
    if (c.pos.y + 1.45 > (coll?.roadCeilAt ? coll.roadCeilAt(c.pos.x, c.pos.z, c.pos.y, c.pos.y + 1.45) : Infinity)) { c.pos.x = ox; c.pos.z = oz; c.speed *= -.25; }
    clampWorld(c.pos);
    const { y: tgtY, pitch: slopePitch, roll: slopeRoll } = stance(c, spec, cy, (c.pos.x - ox) * fx + (c.pos.z - oz) * fz, dt);
    // 고갯마루를 빠르게 넘으면 오르던 기세로 바퀴가 뜬다: 땅이 꺾여 내려가는 빠르기가 떨어지는 빠르기보다 2.2 m/s 넘게 앞설 때만(도로 자료의 작은 꺾임에는 뜨지 않게, 추정)
    let landed = 0;
    if (!c.impactAir && !(c.vy > 0)) {
      const climb = c.speed * Math.tan(slopePitch); rise = max(climb, rise - G * dt);
      if (rise - climb > 2.2 && spd > 9 && !c.vy) { c.vy = max(.4, rise); }
    }
    const vy0 = c.vy || 0;
    // A launch must clear the normal .35 m wheel snap before falling back.
    if (c.vy > 0 || c.impactAir) {
      const y = c.pos.y + (c.vy - 4.905 * dt) * dt;
      const ceiling = coll.roadCeilAt?.(c.pos.x, c.pos.z, cy, y + 1.45) ?? Infinity;
      c.pos.y = max(tgtY, min(y, ceiling - 1.45));
      c.impactAir = c.pos.y > tgtY;
      c.vy = c.impactAir && y + 1.45 <= ceiling ? c.vy - 9.81 * dt : 0;
      if (!c.impactAir) { rise = 0; landed = max(0, -vy0 + c.speed * Math.tan(slopePitch)); }
    } else if (tgtY >= c.pos.y || c.pos.y - tgtY <= .35 && !vy0) { landed = -vy0; c.pos.y = tgtY; c.vy = 0; }
    else { c.vy = max(-45, (c.vy || 0) - G * dt); if ((c.pos.y += c.vy * dt) <= tgtY) { c.pos.y = tgtY; landed = -c.vy; c.vy = 0; } }
    velVec.set(mx * c.speed + (c.kickX || 0), c.vy || 0, mz * c.speed + (c.kickZ || 0));
    // 차체는 스프링 위에서 기운다. 이륜차는 도는 쪽으로 눕고 비탈에서도 곧게 선다
    // 부딪힘(impacts.js)이 차체 각도에 더한 몫은 스프링이 받아 되돌린다
    M.p += (c.pitch || 0) - seenP; M.q += (c.roll || 0) - seenR;
    const k = min(1, dt * (spd > 1 ? 16 : 11)), air = c.pos.y > tgtY + .02;
    if (!air) { gp += (slopePitch - gp) * k; gq += ((two ? 0 : slopeRoll) - gq) * k; }
    // 과속방지턱: 바퀴만 오르고 차체는 스프링 위에서 제자리에 남으려 한다. 빠를수록 세게 받친다
    const lift = air ? 0 : rest.lift, tip = air ? 0 : rest.tip, lean = air ? 0 : rest.lean, jolt = D3.hump(lift, tip, dt, two), v0 = M.vz;
    if (!air && rest.up + rest.down) {
      // 연석: 오르면 느려지고, 빠를수록 세게 덜컹한다
      const imp = kerbHit(spd, rest.up, rest.down); if (rest.up) c.speed = kerbLoss(c.speed, rest.up);
      if (rest.up && !c.wrecked && !c.raceMode && burst(c.flat ||= [0, 0, 0, 0], kerbs.out.at, spd, spec)) { c.hp = min(c.hp ?? 100, max(1, (c.hp ?? 100) - 4)); globalThis.__koopSfx?.cue?.('scrape', .5); onToast?.(FLAT_MSG); }
      if (imp > .3) { globalThis.__koopSfx?.thump?.(min(.9, imp * .22)); view.hit(imp * .8); if (imp > 1.2) st.rumble?.(imp); }
    } else if (jolt > .25 && abs(kerbs.out.lift) + abs(kerbs.out.tip) < .01) { globalThis.__koopSfx?.thump?.(min(.8, jolt * .3)); view.hit(jolt * 1.6); }
    D3.ride(spec, air ? M.gy : c.pos.y - lift, dt, spd, air ? 0 : rough, landed, !!c.wrecked);
    if (abs(M.vz - v0) > .32 && spd > 2.5 && !rough) globalThis.__koopSfx?.thump?.(min(.5, abs(M.vz - v0) * .5)); // 턱을 밟음
    // 바퀴 사이의 땅이 눌린 차체보다 높으면 바닥을 긁는다: 턱을 너무 빨리 넘거나 단에 걸쳤을 때
    const deep = air || two ? 0 : rest.belly - M.z; if (deep > 0 && spd > .5) { c.speed *= 1 - min(.5, deep * 12) * min(1, dt * 6); grind(.35 + deep * 4); globalThis.__koopSfx?.thump?.(min(1, .35 + deep * 12)); view.hit(1.6 + deep * 40); } c.belly = max(0, deep);
    M.ground = land.rough;
    if (landed > 1.5) { view.hit(landed * 1.4); globalThis.__koopSfx?.thump?.(min(1, landed / 7)); if (landed > 7) c.onHit((landed - 4) * .8, 0, 0); }
    // 바람 빠진 쪽으로 차가 내려앉는다. 바퀴(levels.move)는 땅에 남으므로 같은 몫을 스프링 값에 더해 넘긴다
    const f9 = min(1, dt * 7); sunk.z += (soft.drop - sunk.z) * f9; sunk.p += (soft.tip - sunk.p) * f9; sunk.q += (soft.lean - sunk.q) * f9;
    seenP = c.pitch = gp + tip + M.p + sunk.p; seenR = c.roll = gq + lean + M.q + sunk.q; c.heave = (two ? 0 : M.z) + sunk.z;
    POSE.z = c.heave; POSE.p = (two ? 0 : M.p) + sunk.p; POSE.q = two ? 0 : M.q + sunk.q;
    levels?.move((c.pos.x - ox) * mx + (c.pos.z - oz) * mz, c.steer, two && !soft.n ? undefined : POSE, soft.n ? c.flat : undefined);
    view.step(dt, c, M, rough);
    leaveMarks(c, spec, I, c.pos.y > tgtY + .02);
    if (pool.visible) {
      // 차체가 가감속으로 기울어도 조사면은 노면의 경사를 따른다.
      pool.rotation.set(slopePitch - c.pitch, 0, slopeRoll - c.roll);
      pool.position.y = .015 - (c.heave || 0);
    }
    root.position.copy(c.pos); root.position.y += c.heave || 0; root.rotation.set(0, 0, 0); root.rotateY(c.yaw); root.rotateX(c.pitch); root.rotateZ(c.roll);
    if (currentId === FC[8] && activeModel) thrust(activeModel, boost && spd > 8 ? min(1, spd / 45) : 0, boost && acc, dt, UI.fltN);
  }

  function pose(c) {
    root.position.copy(c.pos); root.rotation.set(0, 0, 0); root.rotateY(c.yaw); root.rotateX(c.pitch || 0);
    root.rotateZ((isAir(currentId) ? -1 : 1) * (c.roll || 0));
  }
  function clearView(){
    st.airView?.dispose();
    st.airView=null;
  }
  let departureModel, retryDepartureAt=0;
  const noKeys = new Set();
  function update(dt, keys, velVec) {
    // Assemble the closed flight model while its parked counterpart is visible.
    // A fast failure must not issue one request per frame in the hall.
    // Only speculative loads wait. Boarding can still request the jet now.
    if(coll?.airport?.inside && !departureModel && performance.now()>=retryDepartureAt)
      departureModel=loadAircraft('airliner').catch(()=>{
        departureModel=null;
        retryDepartureAt=performance.now()+5000;
      });
    if (parked && st.mode !== 'drive') returnTaxi();
    fleetBrake.value = 0;
    updateLamps(); damage.update(dt); wear().tick(dt); marks.update(dt); bits.update(dt, st.pos);
    if (st.mode === 'drive' && !isAir(currentId) && currentId !== BOAT_ID) flood(st.car, dt);
    if (st.car.dents && (st.car.hp ?? 100) >= 100) mend(); // 정비소에서 고쳤다
    if (skinned && !skinned.m.parent) { unskin(); levels?.dent(st.car.dents); } // 외장을 벗으면 안쪽 차가 같은 상처로 보인다
    if (levels) { // 1.2 km 밖의 차는 아래에서 그리지 않으므로 받지도 않는다
      sun ||= scene.children.find(o => o.isDirectionalLight);
      const cam = globalThis.__game?.camera, far = cam ? cam.position.distanceTo(st.car.pos) : 0;
      if (far < 1200) levels.want(lightLevel(far, !!sun && !sun.castShadow, cam ? cam.projectionMatrix.elements[5] / 1.732 : 1));
    }
    if (activeModel && currentId === FC[7]) {
      const r = activeModel.getObjectByName(FC[9]), b = activeModel.getObjectByName(FC[10]);
      if (r && b) {
        if (!sirenOn) r.visible = b.visible = false;
        else { sirenPhase += dt * 11; const t = !(floor(sirenPhase) & 1); r.visible = t; b.visible = !t; }
      }
    }
    const ride=st.airRide;
    st.airView?.step(dt,keys);
    ride?.step(dt,scene,createAircraft,coll,velVec,sAt);
    const jet=st.airRide?.model || (st.mode==='drive' && currentId==='airliner' ? activeModel : null);
    if(st.airView && st.airView.model!==jet)clearView();
    if(jet && !st.airView)st.airView=flightView(THREE,st,jet,!st.airRide,onToast);
    if(ride)return;
    if(coll?.airport?.pushback(st,dt)) {
      root.visible=true;
      root.position.copy(st.car.pos);root.rotation.set(0,st.car.yaw,0);
      st.pos.copy(st.car.pos);st.yaw=st.car.yaw+PI;velVec.set(0,0,0);
      return;
    }
    // 세워 둔 차가 멀리(1.2 km 밖) 있으면 그리지 않는다. 시청에서 9 km 밖 주차 차가 모바일 draw call 7개를 쓰고 있었다
    if (st.mode !== 'drive') {
      const c = st.car;
      if (c.vy > 0) loose = isAir(currentId); // 터지며 들썩인 기체도 다시 내려앉는다
      if (loose) {
        const imp = fall(c, dt, padAt, FleetSpecs[currentId].kind === 'plane', coll, currentId);
        if (imp) { loose = false; if (imp > 6) damage.hit(imp * 1.5); }
        clampWorld(c.pos); c.agl = c.pos.y - padAt(c.pos.x, c.pos.z);
        pose(c);
      } else if (c.vy > 0 && !isAir(currentId) && currentId !== BOAT_ID) dropping = true; // 세워 둔 차가 불에 타다 터질 때
      if (dropping) { if (c.tipped || c.pos.y < -1000) { dropping = false; c.vy = 0; } else drop(c, dt); } // 넘어지는 이륜차는 carjack.js가, 견인된 차는 땅 밑에 둔다
      if (!loose && currentId !== BOAT_ID) c.kickX = c.kickZ = c.spin = 0;
      if (currentId === BOAT_ID) drift(c, dt); else root.position.copy(c.pos);
      root.visible = (st.car.pos.x - st.pos.x) ** 2 + (st.car.pos.z - st.pos.z) ** 2 < 1.44e6; return;
    }
    root.visible = true;
    if (isAir(currentId) && activeModel) {
      const c = st.car;
      if (c.wrecked) {
        const fx = -sin(c.yaw), fz = -cos(c.yaw);
        c.kickX = (c.kickX || 0) + fx * c.speed; c.kickZ = (c.kickZ || 0) + fz * c.speed; c.speed = 0;
        fall(c, dt, padAt, FleetSpecs[currentId].kind === 'plane', coll, currentId); clampWorld(c.pos); velVec.set(c.kickX, c.vy, c.kickZ); pose(c);
      } else {
        c.vid = currentId; c.ev = false; fuelSlot(c);
        // 조종사가 기내를 걷는 동안 이동 키는 사람을 움직이고 기체는 자동 조종(c.auto)이 몬다
        updateAircraft(root, currentId, c, st.airView?.away ? noKeys : keys, dt, padAt, clampWorld, velVec, coll, FleetSpecs[currentId]);
        burnTime(c, dt);
      }
    }
    else if (currentId === BOAT_ID) sail(dt, keys, velVec);
    else updateGroundVehicle(dt, keys, velVec);
    if(st.airPilot) {
      const c=st.car, h=c.pos.y-sAt(c.pos.x,c.pos.z,c.pos.y);
      st.airPilot.gear=h>=25?0:h>.35?1:abs(c.speed)>1?2:3;
    }
    if (currentId === BOAT_ID) { boats.level(activeModel); boats.show(st.car.pos, true); }
    st.pos.copy(st.car.pos); st.yaw = st.car.yaw + PI;
  }

  // free: 놀이로 아무 차나 고르는 차고 (메뉴 안쪽에서만 연다). 보통 차고는 가진 차와 파는 차
  function toggleGarage(force, free = false) {
    if(st.airRide)return false;
    if (currentId === BOAT_ID && st.mode === 'drive' && force !== false) { say(BOAT_MSG.garage); return false; } // 물 위에서 차로 바뀌지 않게
    garageOpen = force != null ? !!force : !garageOpen;

    if (garageEl) { garageEl.style.display = garageOpen ? 'flex' : 'none'; if (garageOpen && D.pointerLockElement) D.exitPointerLock(); }
    if (garageOpen) picker?.show(currentId, free); else picker?.hide();
    return garageOpen;
  }

  let picker;
  const listEl = garageEl?.querySelector(FC[16]);
  if (listEl) {
    listEl.innerHTML = FLEET_ORDER.map(id => { const s = FleetSpecs[id]; return fmt(UI.fltCard, { i: id, c: s.icon, n: s.name, d: s.desc }); }).join('');
    picker = garagePicker(listEl.parentNode, listEl, FleetSpecs, (id, free) => {
      if(coll?.airport?.block(st,id,onToast)) {toggleGarage(false);return;}
      if (free) Own.play(true); else Own.market.use(id);
      selectVehicle(id);
      toggleGarage(false);
      if (st.mode !== 'drive') onModeChange?.('summon');
    }, id => isAir(id) ? loadAircraft(id) : FleetModels.loadFleetFull(), disposeObject3D, Own.market);
  }
  const fb = D.getElementById(FC[18]), cb = D.getElementById(FC[19]);
  if (fb) fb.onclick = () => { toggleGarage(); fb.blur(); };
  if (cb) cb.onclick = () => toggleGarage(false);
  selectVehicle(Own.car() || FC[4], true);

  return {
    root, view, specs: FleetSpecs, get motion() { return st.mode === 'drive' ? M : null; }, order: FLEET_ORDER, pose: () => pose(st.car),
    board(force,nearest,setMode,toast) {
      if (coll.airport?.use(st,this,toast,setMode,force)) return;
      if (st.mode==='drive' && !force) return setMode('walk');
      if (!force && st.deckCar && st.car.pos.distanceTo(st.pos)>9) return say(DECK_MSG); // 배 갑판에 세운 차는 걸어가서 탄다
      const boat=!force && boatNear();
      if (boat) { takeBoat(boat); return setMode('drive'); }
      // 배는 물에 두고, 땅에서 부르면 전에 몰던 차가 온다
      if (currentId===BOAT_ID) selectVehicle(landId || FC[4], true);
      // 멀리서 부르면 내 차가 온다. 훔친 차를 두고 왔으면 그 차 대신
      if (!force && !isAir(currentId) && !parked && st.car.pos.distanceTo(st.pos)>9 && Own.away(currentId)) {
        if (!Own.car()) return say(NO_CAR);
        selectVehicle(Own.car(), true);
      }
      const spec=FleetSpecs[currentId];
      if (force || st.car.pos.distanceTo(st.pos)>9) {
        const {pos,yaw}=st.car, was=pos.clone();
        placeVehicle(st,nearest,sAt,coll,spec.kind==='plane');
        if (!isAir(currentId) && inWater(pos)) { pos.copy(was); st.car.yaw=yaw; return say(SHORE_MSG); }
        if (!force) toast(`${spec.icon} ${spec.name} 호출!`);
      } else if (globalThis.__game?.cj?.board?.()) return; // 곁에 세워 둔 차: 문을 열고 앉은 뒤 carjack.js가 운전으로 바꾼다
      st.car.speed=0;
      setMode('drive');
    },
    setupDriver(touch,wheelHint) {
      const sp = this.currentSpec; st.camDist = this.isAircraft ? max(18, sp.length * 1.3) : sp.kind === 'bus' ? max(14, sp.length * 1.5) : sp.kind === 'moto' ? 5.6 : max(6.8, sp.length * 1.55);
      if (sp.kind === 'boat') { st.camDist = 17; const k = BOAT_KEYS[+!!touch]; say(BOAT_MSG.on, { k: globalThis.__i18n?.tr?.(k) ?? k }); return; }
      const k = sp.kind === 'plane' ? 5 : sp.kind === 'heli' ? 6 : 7;
      const hint = !touch ? UI.t[k] : k === 7 ? wheelHint ?? UI.tc[0] : UI.tc[k - 3];
      onToast(fmt(hint, { n: sp.name, i: sp.icon }));
    },
    dismount() {
      clearView();
      st.airPilot=null;
      if (currentId===BOAT_ID) {
        const c=st.car, crewed=!c.wrecked && (stay || !boats.stepOff(c,st.pos,sAt,true)); stay=false; st.vy=0;
        if (crewed) { boats.handOver(c); boats.float(c,root,boatT,0); boats.beside(c,st.pos); st.onGround=true; say(BOAT_MSG.walk); return false; }
        c.speed=c.kickX=c.kickZ=c.spin=0;
        boats.solid(c,true); boats.stepOff(c,st.pos,sAt);
        return false;
      }
      const {pos,yaw}=st.car;
      const c=st.car, bail=isAir(currentId) && pos.y>padAt(pos.x,pos.z)+6;
      if (isAir(currentId) && pos.y>padAt(pos.x,pos.z)+.5) {
        loose=true;
        c.kickX=(c.kickX||0)-sin(yaw)*c.speed; c.kickZ=(c.kickZ||0)-cos(yaw)*c.speed;
      }
      c.drift=c.speed=0;
      dropping = !isAir(currentId);
      if (bail) {
        st.pos.set(pos.x-cos(yaw)*2.5,pos.y-1.5,pos.z+sin(yaw)*2.5);
        st.onGround=false;
        st.vy=-2;
      } else stepOut(st,sAt,coll,isAir(currentId) ? max(2.2, FleetSpecs[currentId].body*.5+.6) : 2.2);
      return bail;
    },
    // Duty-only vehicle. Keep it out of the dealer and the garage.
    preparePlough(size, make) {
      FleetSpecs.snowplow ??= Object.freeze({ ...FleetSpecs.firetruck, id: 'snowplow', name: '제설차', icon: '❄️',
        length: size.length, width: size.width, body: 2.38, height: size.height, seats: 2,
        maxSpeed: 14, boostSpeed: 14, desc: '눈 쌓인 차도를 치우는 제설차' });
      plough = make;
    },
    get plough() { return activeModel?.plough; },
    async prepareSanitation() { sanitation ??= await FleetModels.loadSanitation(); },
    prepareTaxi: () => FleetModels.hasFleetModel('sedan_mid') ? undefined : FleetModels.loadFleetFull(),
    remember, recall, boardTaxi, returnTaxi, get phoneTaxi() { return !!parked; },
    get isSanitationTruck() { return !!activeModel?.userData.sanitation; },
    get currentId() { return currentId; }, get currentSpec() { return FleetSpecs[currentId]; }, get isAircraft() { return isAir(currentId); }, get isBoat() { return currentId === BOAT_ID; }, boatNear, leaveHelm, get sea() { return boats; },
    get snowAxles() { return rest; },
    get wheelSpin() { return levels?.spin ?? null; },
    get paraOpen() { return paraOpen; }, get garageOpen() { return garageOpen; }, get sirenOn() { return sirenOn && !!SIREN[currentId]; }, /** 이 차의 사이렌 소리 */ get sirenSound() { return SIREN[currentId] || null; }, /** 출동이 시작되거나 끝날 때 알림 없이 켜고 끈다 */ siren(on) { sirenOn = !!on; },
    // 함께 하기에서는 차 이름이 글자와 숫자만으로 온다(fishing_boat -> fishingboat)
    model: (name, livery, id = FleetSpecs[name] ? name : Object.keys(FleetSpecs).find(k => k.toLowerCase().replace(/[^a-z0-9]/g, '') === name)) => (id === 'snowplow' ? plough(THREE) : FleetSpecs[id] ? createAircraft(id, livery) || (id === BOAT_ID ? boats.model() : FleetModels.create(id)) : null),
    /** 차 한 대의 가벼운 형상 (상금 레이스의 상대 차) */ light: id => FleetModels.loadLight(id),
    selectVehicle, toggleGarage, toggleSiren, deployParachute, stowParachute, updateParachuteMotion, update,
    dispose() { boats.dispose(); clearView(); picker?.hide(); scene.remove(root); wear().fx = null; damage.dispose(); marks.dispose(); bits.dispose(); poolMat.dispose(); disposeObject3D(root); paraMesh?.removeFromParent(); disposeObject3D(paraMesh); },
  };
}
return { createFleetManager };
}
