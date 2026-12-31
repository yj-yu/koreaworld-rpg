import { busInService } from './bus-seat.js';
import { climbIn, doorPoint, onBus, stepUp, oneDoor, FLANK } from '../traffic-ext/bus-doors.js';
export { createBusSeats } from './bus-seat.js';
import { treePeak } from '../lib/tree-season.js';
import { lunarPhase, isBuddhaDay, holyDay } from '../lib/kr-holidays.js';
import { TEMPLES } from '../journey/bell-core.js';
import { createNightlife, NIGHT_PED, NIGHT_SPOTS, NIGHT_FADE, nightEve, nyeMetro } from '../traffic-ext/nightlife.js';
import { TERMINALS, inService as termOpen, pointAt } from '../traffic-ext/terminals.js';
import { createTaxiDemand } from '../traffic-ext/taxi-demand.js';
// [BLDG-B] Regional citizens by hour, and five-day market crowds (outside Seoul only; npc.js uses it when korea.detectRegion hits).
// The Seoul crowd shape comes from the citizen capacity grid (public/data/citizens/capacity.bin, Seoul cells only); regional cells
// had none, so their crowd was flat (crowdMix 0.35) apart from 4 coarse sidewalk periods, and the 40-person cap flattened the day.
// PED_SHARE: ESTIMATED share of people out on the street by hour, from the seoulsim weekday departure histogram in the repo
// (public/data/news/pulse.json dep, simulated, not measured), smoothed over the hour either side (1/4, 1/2, 1/4) for time spent out,
// scaled to its peak, floor 0.04. It peaks at 18 and 12 to 13 (lunch) and 07 to 08, near empty 23 to 05; the regional traffic curve
// (public/traffic-ext/regional.js RUSH_SHARE) peaks at the same 08 and 18. tests/korea-regional-crowd.mjs re-derives it from pulse.json.
export const PED_SHARE = [0.04, 0.04, 0.04, 0.04, 0.04, 0.05, 0.41, 0.94, 0.91, 0.53, 0.45, 0.78, 0.93, 0.59, 0.37, 0.34, 0.38, 0.71, 1, 0.86, 0.54, 0.34, 0.15, 0.04];
// a five-day market (public/journey/market-data.js, real places and market days, approximate position) on its day, while open
// (in-game hour within its hours): walking crowd x MKT_HOUR by hour (MKT_MUL was a flat 1.8; kept for callers) within MKT_R of it, and MKT_CAP more
// people allowed in view
export const MKT_R = 260, MKT_MUL = 1.8, MKT_CAP = 18, CROWD_FLOOR = 4;
// an intercity bus terminal (traffic-ext/terminals.js, approximate place) in service hours: travellers about, like a market day:
// walking crowd x TERM_MUL within TERM_CR of it and TERM_CAP more people in view (the boarding queues borrow from this crowd)
export const TERM_CR = 250, TERM_MUL = 1.8, TERM_CAP = 14;
// [BLDG-B] visitor sites outside the towns (gpu-a shots-1214-z, Suncheonman wetland entrance wl0 to wl3 near 34.8870,127.5090: 0 people
// within 80 m, 2 to 11 in view, while cars drive). A rural chunk has few residents, so the street crowd there is the floor. While the
// site is open (in-game hour in [open, close)), the walking crowd within r of its entrance is x VISIT_HOUR by hour (x VISIT_WE on a
// weekend) and VISIT_CAP more people are allowed in view, like a market day: visitors between the car and bus parks and the gate.
// [name, lat, lon, r m, open, close]: entrance from OSM (tourism=attraction node 11233673838, ODbL); r covers the parks along the
// approach; hours and curve ESTIMATED (typical opening hours, the busiest time late morning to mid afternoon; no visitor counts by hour)
// [BLDG-B] dayN, nightN (optional 7th, 8th): walkers each 500 m chunk net inside the circle gets at least (npc.js), where the lanes are
// too thin for the lift above to reach one: dayN at the VISIT_HOUR peak while open (scaled by the curve), nightN from closing to
// VISIT_NIGHT_END (residents and overnight guests out at dusk). Hahoe folk village, Andong (gpu-a shots-1215-a hh0 to hh4 near
// 36.5390,128.5180: 0 people at 13 and 20 h; the lane chains came to 0.3 walkers a chunk): middle at the Samsindang tree (OSM node
// 13778683701, ODbL), r over the village; hours, dayN, nightN ESTIMATED (typical opening hours; a lived-in village with guest houses;
// dayN 40: 7.5 km of lanes over about 4 chunk nets, so about 3 walkers per 80 m circle at the peak, the in-view cap still bounding)
export const VISIT_SITES = [['Suncheonman', 34.8852, 127.5103, 420, 8, 19]];
// the sites added after Suncheonman (tests/regional-visit-sites.mjs pins VISIT_SITES)
// [BLDG-B] Seomun market, Daegu (gpu-a shots-1215-f sm0 to sm4: the approach streets should be busy by day; it is a permanent market, not
//   a five-day one of MARKET_DATA): middle between the market districts 1, 2, 4 and the metro station (OSM nodes 6439953954,
//   6439952674, 6439953734, way 889577321, ODbL), r over the approach streets; hours (9 to 19 h), dayN 24 ESTIMATED, no night floor
// [BLDG-B] Taehwagang National Garden, Ulsan (gpu-a shots-1215-h th0 to th4 near 35.5480,129.2980: 0 people within 80 m at 13 and 20 h):
//   middle in the garden's main section (OSM relation 11313014 outline, public/props/park-walks.json), r over it; 9 to 19 h, dayN 96,
//   nightN 36 (evening walkers by the river until VISIT_NIGHT_END). High because the garden's 20 km of walks spread a chunk net's
//   walkers over the whole 500 m chunk and npc.js takes the candidates within 245 m nearest first: at 32 / 12, 1 to 3 within 80 m of
//   th0 and th1 (the people-in-view cap still bounds the total). ESTIMATED
export const VISIT_SITES_MORE = [['Hahoe', 36.5394, 128.5175, 450, 9, 18, 40, 3], ['Seomun market', 35.8694, 128.5805, 400, 9, 19, 24, 0], ['Taehwa garden', 35.5485, 129.2975, 700, 9, 19, 96, 36],
  // [BLDG-B] Daejeon Eunhaeng-dong (lead request 2026-12-13, with PED_WALKS_EXTRA): the street and the mall exits on Jungang-ro by its north
  //   end; shops 10 to 19 h at dayN 48, then the evening crowd nightN 160 to VISIT_NIGHT_END (only 35 to 48 people were placed against an
  //   in-view cap of 58 with the street chains alone). ESTIMATED
  ['Eunhaeng-dong', 36.3285, 127.4283, 400, 10, 19, 48, 160],
  // [BLDG-B] Suwon Haenggung-dong cafe streets (lead request 2026-12-13, with WALL_WALKS): the lanes inside the wall between the Haenggung
  //   and Hwaseomun (no car-free ways there, so the street nets); cafes 11 to 18 h at dayN 40, the evening crowd nightN 120 to
  //   VISIT_NIGHT_END (8 to 12 people placed against an in-view cap of 19 to 28 before). ESTIMATED circle (OSM maps 34 cafes, restaurants
  //   and bars between the wall and the Haenggung, scattered)
  ['Haenggung-dong', 37.2845, 127.0125, 350, 11, 18, 40, 120]];
export const VISIT_NIGHT_END = 22;
export const VISIT_HOUR = [1, 1, 1, 1, 1, 1, 1, 1, 1.6, 2.2, 2.8, 3.2, 3.2, 3.2, 3.2, 3, 2.6, 2.1, 1.6, 1, 1, 1, 1, 1], VISIT_WE = 1.4, VISIT_CAP = 16;
// PED_SHARE_WE: the weekend street curve (Saturday and Sunday; PED_SHARE is a weekday). ESTIMATED, from pulse.json gus: the seoulsim
// weekend living population by district and hour (fitted to Seoul Open Data OA-15439, weekend shape median 0.96). People away from
// their 03:00 district, summed over the 25 districts and halved (each move counted once), is the share of people out and about; smoothed
// (1/4, 1/2, 1/4), scaled to its peak x WE_PEAK. Trips within a district do not show in it, so it is kept at WE_LOCAL of the weekday
// curve at least (an estimated share of local errands and walks near home), floor 0.04. On weekdays that sum is office time (indoors), so
// weekdays keep the trip curve. It is quiet before 10 (a quarter of a weekday morning), rises through the late morning, peaks at 14 and thins into the evening (Friday and Saturday nights
// are the night lift, traffic-ext/nightlife.js). WE_PEAK: the weekend peak against the weekday 18:00 peak, estimated.
// tests/korea-crowd-time.mjs re-derives it from pulse.json.
export const WE_PEAK = 0.9, WE_LOCAL = 0.25;
export const PED_SHARE_WE = [0.04, 0.04, 0.04, 0.04, 0.04, 0.04, 0.1, 0.24, 0.23, 0.23, 0.45, 0.64, 0.77, 0.87, 0.9, 0.86, 0.76, 0.64, 0.53, 0.45, 0.34, 0.21, 0.1, 0.04];
export const isWeekendDay = wd => wd === 0 || wd === 6;
// on the hour = halfway between the hour buckets either side (as PED_SHARE); a 24-entry table T by hour
const byHour = (T, h) => { const t = (((h - 0.5) % 24) + 24) % 24, i = Math.floor(t), f = t - i; return T[i] * (1 - f) + T[(i + 1) % 24] * f; };
// we: a weekend day (isWeekendDay(wd)); without it the weekday curve, as before
export function pedDensity(h, we = false) {
  if (!Number.isFinite(h)) return 1;
  return byHour(we ? PED_SHARE_WE : PED_SHARE, h);
}
// Places with their own day (multipliers on the street curve, by hour, weekday / weekend; ESTIMATED shapes, the reasons below):
// DOWN: the regional downtowns (traffic-ext/nightlife.js NIGHT_SPOTS, full within their radius, fading over NIGHT_FADE). Shops open
//   from 10 to 11: below the street curve early, above it from late morning into the evening; on weekends the shoppers come in the
//   afternoon (pulse.json: the commercial districts Jung-gu, Jongno-gu, Gangnam-gu fill on weekends from 10, most at 13 to 15, about
//   0.6 of their weekday daytime, and those are visitors out on the street, not office staff inside). 1 at 22 and 23 (the night lift
//   takes over).
// UNI: regional university quarters (UNI_SPOTS, named by their dong, approximate middle of the student streets outside the main gate,
//   estimated). Weekday classes 09 to 18 and student evenings to 23 well above the street; quiet weekends (pulse.json Seodaemun-gu, the
//   most university-heavy district: weekend daytime presence about a fifth of the weekday one). In the university vacation
//   (lib/kr-holidays.js BREAKS.uni, estimated) a weekday is halfway between the two curves (seasonal semesters, libraries, part-time jobs).
export const DOWN_WD = [1, 1, 1, 1, 1, 1, 1, 0.9, 0.9, 1, 1.1, 1.3, 1.4, 1.35, 1.3, 1.3, 1.35, 1.4, 1.4, 1.4, 1.3, 1.1, 1, 1];
export const DOWN_WE = [1, 1, 1, 1, 1, 1, 1, 0.9, 0.9, 1, 1.3, 1.6, 1.8, 1.9, 1.9, 1.9, 1.8, 1.7, 1.6, 1.5, 1.3, 1.1, 1, 1];
export const UNI_WD = [1, 1, 1, 1, 1, 1, 1, 1, 1.2, 1.7, 1.7, 1.7, 1.8, 1.7, 1.7, 1.7, 1.7, 1.6, 1.5, 1.5, 1.5, 1.4, 1.3, 1.1];
export const UNI_WE = [1, 1, 1, 1, 1, 1, 1, 1, 0.8, 0.7, 0.7, 0.7, 0.75, 0.75, 0.75, 0.75, 0.75, 0.75, 0.8, 0.85, 0.9, 0.9, 1, 1];
export const UNI_SPOTS = [
  // [dong (area label, no institution name), lat, lon, full radius m]
  ['Jangjeon-dong', 35.2318, 129.0868, 400],
  ['Sangyeok-dong', 35.8920, 128.6095, 400],
  ['Yongbong-dong', 35.1765, 126.9115, 400],
  ['Gung-dong', 36.3620, 127.3495, 400],
  ['Mugeo-dong', 35.5445, 129.2565, 350],
  ['Deokjin-dong', 35.8465, 127.1295, 400],
];
// markets by the hour: from opening (08) busy by 10, busiest 10 to 13, thinning to the close (16); x MKT_WE on a weekend market day.
// Terminals: Friday 15 to 21 (going home for the weekend) and Sunday 13 to 20 (coming back) x TERM_PEAK, Saturday morning x 1.2 (out).
export const MKT_HOUR = [1, 1, 1, 1, 1, 1, 1, 1, 1.4, 1.7, 2, 2, 2, 2, 1.8, 1.5, 1.3, 1, 1, 1, 1, 1, 1, 1], MKT_WE = 1.15, TERM_PEAK = 1.35;
// 설, 추석 연휴(lunarPhase 1, 2)는 귀성, 귀경으로 터미널이 하루 내내 TERM_HOL배(KTX 역 ktx-stations.js KTX_HOL과 같은 값, 추정)
export const TERM_HOL = 1.6;
export const PLACE_CAP = 0.3;
// 부처님오신날 TEMPLE_H 시(봉축 법요식부터 저녁 연등까지) 절(journey/bell-core.js TEMPLES: world-static 절 이름, 전국) TEMPLE_R m 안은
// 거리 사람 TEMPLE_HOL 배, 화면 TEMPLE_CAP 명 더, 산속 절도 TEMPLE_FLOOR 명은 (추정: 절별 방문객 집계 없음). __game.buddhaDay가 있으면 그것,
// 요일을 고정한 시험(__game.weekday)에선 꺼짐
export const TEMPLE_R = 250, TEMPLE_HOL = 2.5, TEMPLE_CAP = 10, TEMPLE_FLOOR = 12, TEMPLE_H = [9, 21];
// 교회, 성당(props/church-lights.js가 그린 십자가 자리, scene.userData.churches [[x, z]], npc.js가 data.churches로 넘김) CHURCH_R m 안:
//   일요일 CHURCH_SUN 시(예배 앞뒤) CHURCH_SUN_K배, 성탄 전야 밤과 성탄절 낮(kr-holidays holyDay k 0) CHURCH_HOL배, 화면 CHURCH_CAP명 더 (추정: 교회별 출석 집계 없음;
//   2015 인구주택총조사 개신교 19.7 %, 천주교 7.9 %). __game.holy가 있으면 그 값({k, w} 또는 null), 요일 고정 시험에선 성탄 없음
export const CHURCH_R = 120, CHURCH_SUN = [10, 13.5], CHURCH_SUN_K = 1.3, CHURCH_HOL = 1.8, CHURCH_CAP = 6;
let hdC = { t: -1e15, v: null };
export function holyNow(t = Date.now()) {
  const g = globalThis.__game; if (g && 'holy' in g) return g.holy; if (Number.isInteger(g?.weekday)) return null;
  if (Math.abs(t - hdC.t) > 60e3) hdC = { t, v: holyDay(t) }; return hdC.v;
}
let bdC = { t: -1e15, v: false };
export function buddhaDay(t = Date.now()) {
  const g = globalThis.__game; if (g && 'buddhaDay' in g) return !!g.buddhaDay; if (Number.isInteger(g?.weekday)) return false;
  if (Math.abs(t - bdC.t) > 60e3) bdC = { t, v: isBuddhaDay(t) }; return bdC.v;
}
// [BLDG-B] late fares on any night (traffic-ext/taxi-demand.js: the downtowns from 23:00, the stations round the last trains, the KTX
// stations from 22:00): the walking crowd is lifted toward LATE_PED of the 18:00 peak by the demand weight (time x place), people off the
// late trains and out of the bars, on their way to a taxi; passing taxis stop at the kerb for them (src/traffic/index.js hail).
// ESTIMATED, as the demand windows.
export const LATE_PED = 0.35;
// [BLDG-B] walkers on the regional beach promenades (gpu-a shots-1214-g: Gangneung Gyeongpo beach front 0 citizens within 80 m at 20:00).
// The citizens walk the pavement chains npc.js builds from the OSM roads, and a beach front walk is no road there, so the sand edge had no
// chain at all. promChains makes chains along the promenade lines of public/props/promenades.json (beaches: the paved front 3 m inland of
// the sand, estimated from ESA WorldCover) and seafronts.json (OSM foot paths along the shore): two lanes, PROM_D m to the land side and
// to the sea side of the line (the rail is at +2.6 m and the benches at +1.6 m, props/promenades.js), cut where a lane point is under a
// roof, on water or on the carriageway (ok), in pieces of up to PROM_PIECE m at the same arc positions in every chunk, so the pieces of
// neighbouring chunks meet end to end and link. A chunk keeps the pieces whose middle is in it. Zone park, a pedestrian way (class 6).
// PROM_WD, PROM_WE: ESTIMATED multipliers on the park street curve by hour (weekday, weekend), from the general pattern of Korean beach
// fronts (strolls after dinner, the busiest time 19 to 22; weekend afternoons). Not measured
// PROM_MIX: the outdoor mix a promenade chain counts with (the chunk's own mix from its residents is lower on a beach front), estimated
export const PROM_D = [-1.2, 0.4], PROM_PIECE = 120, PROM_STEP = 3, PROM_V = 0.5, PROM_MIX = 1.6;
// [BLDG-B] evening strollers on the sand (lead request after gpu-a 1215: Gwangalli, Yeongildae, Haeundae at 20 h read as black slabs, nobody
// on the sand): a beach line (ln.beach, the promenades.json beaches) also gets lanes SAND_D m to the sea side, on the sand (the sand runs
// 44 to 86 m from the line to the water at the median, 20 m at the narrowest, WorldCover 40 m cells), cut where the walkable check says
// water. Their pieces carry sand 1. Same hour curve as the promenade. ESTIMATED distances
export const SAND_D = [10, 20];
// [BLDG-B] Sea walk attractions visited all day (gpu-a shots-1214-p: the Odongdo causeway, Yeosu, had 0 citizens around at 13:00 on a
// Friday and walkers only in the evening; a beach front is busiest after dinner, but a walk out to a tourist island is walked all day).
// On the promenade chains within an attraction's radius (full weight, fading over ATTR_FADE m) the hour weight is the larger of the
// promenade curve and ATTR_DAY (x ATTR_WE on a weekend). [name, lat, lon, radius m]: Odongdo from the causeway's land end to the island
// (src/korea-stream.js PED_WAYS 61958321). ESTIMATED shape and size (no visitor counts).
export const ATTR_WALKS = [['Odongdo', 34.7440, 127.7600, 600]];
// [BLDG-B] city hill parks walked on their trails (gpu-a shots-1214-y, Mokpo Yudalsan foot yd0/yd1/yd4 near 34.7880,126.3780: 0 to 1
// citizens within 80 m at 20 h). The trails are OSM foot paths and steps that the regional road data mostly lacks; public/props/
// hill-walks.json carries them (scripts/bake-hill-walks.mjs) and npc.js walks them as promenade chains (promChains, pr). attrW counts a
// HILL_WALKS circle as ATTR_WALKS: hikers by day, the promenade curve in the evening. [name, lat, lon, radius m]: ESTIMATED circle
// round the park's trails; the same circles as the bake's.
export const HILL_WALKS = [['Yudalsan', 34.7905, 126.3745, 700]];
// [BLDG-B] garden parks walked all day (attrW as ATTR_WALKS): the walks of public/props/park-walks.json (scripts/bake-hill-walks.mjs --set
//   park; npc.js walks them as promenade chains, with bldg-d's public/props/garden-walks.json garden paths when that file is there).
//   [name, lat, lon, radius m]: the garden's core by the river (the bamboo grove and the flower gardens, gpu-a's th0 to th4), so by day
//   the walks there get the attraction weight and the rest of the 3 km garden fades to the promenade curve (ATTR_FADE). ESTIMATED
export const PARK_WALKS = [['Taehwa garden', 35.5480, 129.2980, 450]];
// HILL_K: x on the weight of a trail chain (c.hill, from a hill-walks.json line). A chunk of hill park has few residents and its trails
// are short pieces, so at the promenade weight its share came to about 7 walkers over the 500 m chunk at 20 h (1 within 80 m).
// ESTIMATED (no visitor counts)
export const HILL_K = 3;
// [BLDG-B] 단풍 절정과 벚꽃 만개 무렵(lib/tree-season.js treePeak, 그 위도의 날짜)에는 산 공원 길과 성곽 길에 나들이객이 는다:
//   단풍 주말 x1.6 평일 x1.2, 벚꽃 x1.3 (추정, 산 공원 날짜별 방문 자료 없음). 요일을 정해 둔 점검(__game.weekday)에서는 1
export const HILL_SEASON = { foliage: [1.2, 1.6], bloom: [1.3, 1.3] };
export const hillSeason = (lat, we, t = Date.now(), lon = NaN) => { if (Number.isInteger(globalThis.__game?.weekday) || !Number.isFinite(lat)) return 1; const p = treePeak(t, lat, lon); /* 경도를 주면 벚꽃 지역 차(BLOOM_ST)도 */ return p ? HILL_SEASON[p][we ? 1 : 0] : 1; };
// [BLDG-B] city walls walked on top (lead request 2026-12-13, Suwon Hwaseong 37.2870,127.0110 to 37.2880,127.0200: nobody on the wall).
// public/props-ext/wall-walks.json (scripts/bake-wall-walks.mjs) holds the walkway middle lines measured in the wall GLBs, with their
// heights; wallLines makes them promenade lines (wall 1, the heights in Y), walked in WALL_D lanes about the middle (the walkway is about
// 2 m wide). Their chains carry wy (the walkway height at each point) and npc.js keeps the walkers at it. attrW counts a WALL_WALKS circle
// as ATTR_WALKS (visitors by day, the promenade curve in the evening) and WALL_K is x on a wall chain's weight, as HILL_K (at 3 the wall
// took every walker in view by Janganmun at 14 h and left the streets below empty). [name, lat, lon, radius m]: the whole ring (37.2772 to 37.2893, 127.0087 to 127.0253).
// ESTIMATED (no visitor counts). 0.75: the whole wall is one walk now, which gives it more metres in view
export const WALL_WALKS = [['Hwaseong', 37.2832, 127.0170, 950]], WALL_D = [-0.45, 0.45], WALL_K = 0.75;
// wall-walks.json -> promenade lines [{ P, Y, water: 1, wall: 1 }]
export function wallLines(j) {
  const out = [];
  for (const w of j?.walls || []) for (const q of w.lines || []) { const P = [], Y = []; for (let i = 0; i + 2 < q.length; i += 3) { P.push([q[i], q[i + 1]]); Y.push(q[i + 2]); } if (P.length > 1) out.push({ P, Y, water: 1, wall: 1 }); }
  return out;
}
// [BLDG-B] more sea and river walks visited all day (ATTR_WALKS pinned by tests/regional-plates-day-walks.mjs): the Soyanggang Skywalk,
// Chuncheon (OSM viewpoint node 9706460617, ODbL), on the river walk of public/props/river-walks.json (lead request 2026-12-13,
// 37.8950,127.7200: 0 people at every hour). ESTIMATED radius, the ATTR_DAY curve
export const ATTR_WALKS_MORE = [['Soyanggang Skywalk', 37.8946, 127.7235, 450]];
// [BLDG-B] pedestrian shopping streets walked as promenades (gpu-a shots-1215-d Cheongju Seongan-gil sa0 to sa4: the in-view cap reached,
// but 1 to 12 people within 80 m, none down the middle of the street): the OSM pedestrian ways (kind 0) of public/traffic-ext/car-free.json
// inside a circle become promenade chains down the street (pedLines; npc.js lets them run on the carriageway, which no car uses), with
// the attraction day curve (attrW) over the promenade evening curve. [name, lat, lon, radius m] (the V73 car-free zone). ESTIMATED
export const PED_WALKS = [['Seongan-gil', 36.6355, 127.4885, 550]];
// [BLDG-B] more streets [name, lat, lon, r, kinds of car-free.json rows]: Daegu Dongseong-ro (gpu-a shots-1215-f ds0 to ds4: 0 to 17
// people within 80 m, the street read as an office district), whose main street is an OSM living street (kind 1) in car-free.json
export const PED_WALKS_MORE = [['Dongseong-ro', 35.8693, 128.5955, 450, [0, 1]]];
// [BLDG-B] and the streets after those (looked up by name; same entries): Gwangju Chungjang-ro (gpu-a shots-1215-g), whose lines are the
// rows of public/traffic-ext/car-free-more.json (npc.js and shop-fronts.js pass car-free.json's rows and those together)
export const PED_WALKS_EXTRA = [['Chungjang-ro', 35.1500, 126.9140, 550, [0]],
  // [BLDG-B] Daejeon Eunhaeng-dong (lead request 2026-12-13; 36.3280,127.4270: 2 to 6 people within 80 m on the street at 20 h, none
  // walking down it): the OSM pedestrian ways of car-free.json (Jungang-ro 164beon-gil, the Euneungjeongi street, and the lanes east
  // of it toward Daejeon station) and car-free-more.json wMore. The circle holds the street (36.3271 to 36.3294, 127.4277 to 127.4290)
  // and the east lanes (to 127.4325). ESTIMATED
  ['Eunhaeng-dong', 36.3290, 127.4300, 450, [0]],
  // Chuncheon Myeongdong-gil and its pedestrian side streets. Estimated shopping radius.
  ['Chuncheon Myeongdong-gil', 37.8785, 127.72625, 280, [0]]];
const pedAll = () => [...PED_WALKS.map(q => [...q, [0]]), ...PED_WALKS_MORE, ...PED_WALKS_EXTRA];
// and PED_CAP more people in view inside the circle while the shops are open (PED_OPEN to PED_CLOSE h; at() ped). ESTIMATED
export const PED_CAP = 16, PED_OPEN = 10, PED_CLOSE = 22;
// rows [kind, x0, z0, x1, z1, ...] of car-free.json -> promenade lines [{ P, water: 1, ped: 1 }] of the ways (kind 0 pedestrian; PED_WALKS_MORE
// lists its kinds) with a point in a PED_WALKS or PED_WALKS_MORE circle (O: the manifest origin)
export function pedLines(rows, O) {
  const C = pedAll().map(([, la, lo, r, k]) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz, r, k]), out = [];
  for (const r of rows || []) {
    const P = []; for (let i = 1; i + 1 < r.length; i += 2) P.push([r[i], r[i + 1]]);
    if (P.some(([x, z]) => C.some(([cx, cz, cr, k]) => k.includes(r[0]) && Math.hypot(x - cx, z - cz) <= cr))) out.push({ P, water: 1, ped: 1 });
  }
  return out;
}
export const ATTR_DAY = [1, 1, 1, 1, 1, 1, 1.2, 1.5, 2.5, 3.5, 4.5, 5, 5, 5, 5, 5, 5, 4.5, 3.5, 2.5, 1.5, 1.2, 1, 1], ATTR_WE = 1.2, ATTR_FADE = 300;
// the attraction weight (0..1) at world (x, z); O: the manifest origin
export function attrW(x, z, O) {
  let w = 0;
  for (const [, la, lo, r] of [...ATTR_WALKS, ...ATTR_WALKS_MORE, ...PED_WALKS, ...PED_WALKS_MORE, ...PED_WALKS_EXTRA, ...HILL_WALKS, ...PARK_WALKS, ...WALL_WALKS]) { const d = Math.hypot((lo - O.lon) * O.kx - x, (O.lat - la) * O.kz - z); w = Math.max(w, d <= r ? 1 : 1 - (d - r) / ATTR_FADE); }
  return w > 0 ? w : 0;
}
// the hour weight of a promenade chain at attraction weight aw: the promenade curve, or the attraction curve where that is higher
export const promHourW = (h, we, aw = 0) => { const i = ((Math.floor(h) % 24) + 24) % 24, p = (we ? PROM_WE : PROM_WD)[i]; return aw > 0 ? Math.max(p, p + (ATTR_DAY[i] * (we ? ATTR_WE : 1) - p) * aw) : p; };
// [BLDG-B] season on the beach fronts: the promenade and the sand fill in the bathing season (해수욕장 개장, mostly 7/1 to 8/31; Haeundae
//   partly from 6/1) and thin out in winter; a winter evening stroll on the promenade still happens, a walk on the sand much less.
//   PROM_SEASON (promenade) and SAND_SEASON (sand lanes, on top), by KST month 1..12. ESTIMATED shape (no monthly counts per beach front).
//   promSeason(sand, m): __game.month if set, else 1 in a check that fixes __game.weekday, else the real KST month
export const PROM_SEASON = [.6, .6, .75, .9, 1, 1.2, 1.6, 1.7, 1.1, 1, .8, .65], SAND_SEASON = [.4, .4, .5, .7, .9, 1, 1.3, 1.4, .9, .7, .5, .4];
export const promSeason = (sand = false, m = globalThis.__game?.month) => {
  if (!Number.isInteger(m)) { if (Number.isInteger(globalThis.__game?.weekday)) return 1; m = new Date(Date.now() + 9 * 36e5).getUTCMonth() + 1; }
  const i = (((m - 1) % 12) + 12) % 12; return PROM_SEASON[i] * (sand ? SAND_SEASON[i] : 1);
};
export const PROM_WD = [1, 1, 1, 1, 1, 1, 1.2, 1.2, 1, 1, 1, 1, 1, 1, 1, 1.1, 1.3, 1.6, 2.2, 3, 3.4, 2.6, 1.8, 1.2];
export const PROM_WE = [1, 1, 1, 1, 1, 1, 1.2, 1.3, 1.3, 1.4, 1.6, 1.8, 1.9, 2, 2.1, 2.1, 2.1, 2.2, 2.6, 3.2, 3.4, 2.8, 2, 1.4];
// lines: [{ P: [[x, z]...], water }] (props/promenades.js linesOf, without the rivers); cs: the chunk size; ok(x, z): a walkable point;
// y(x, z): the ground. Returns [{ p: [x, z, ...], u: [arc], l, y0, y1, x, z }] for the chunk (tx, tz)
export function promChains(lines, tx, tz, cs, ok, y) {
  const out = [], x0 = tx * cs - 200, x1 = (tx + 1) * cs + 200, z0 = tz * cs - 200, z1 = (tz + 1) * cs + 200;
  for (const ln of lines) {
    if (!ln.P.some(([x, z]) => x >= x0 && x <= x1 && z >= z0 && z <= z1)) continue;
    // [BLDG-B] a wall line (ln.Y): WALL_D lanes, cy the walkway height at each point (chain wy)
    for (const d of ln.Y ? WALL_D : ln.lanes ? ln.lanes : ln.beach ? [...PROM_D, ...SAND_D] : PROM_D) {
      let cur = [], cl = 0, s = 0, nx0 = 0, cy = [];
      const flush = () => {
        if (cur.length >= 6 && cl >= 11) {
          const m = cur.length >> 2 << 1, mx = cur[m], mz = cur[m + 1];
          if (Math.floor(mx / cs) === tx && Math.floor(mz / cs) === tz) {
            const u = [0]; for (let i = 2; i < cur.length; i += 2) u.push(u.at(-1) + Math.hypot(cur[i] - cur[i - 2], cur[i + 1] - cur[i - 1]));
            // [BLDG-B] hill: a trail of public/props/hill-walks.json (HILL_K); plain: a village lane of village-walks.json (no promenade weight)
            out.push({ p: cur, u, l: u.at(-1), y0: ln.Y ? cy[0] : y(cur[0], cur[1]), y1: ln.Y ? cy.at(-1) : y(cur.at(-2), cur.at(-1)), x: mx, z: mz, ...(ln.hill ? { hill: 1 } : {}), ...(ln.plain ? { plain: 1 } : {}), ...(ln.beach ? { beach: 1 } : {}), ...(ln.beach && d > 1 ? { sand: 1 } : {}), ...(ln.Y ? { wall: 1, wy: cy } : {}) });
          }
        }
        cur = []; cl = 0; cy = [];
      };
      for (let i = 1; i < ln.P.length; i++) {
        const [ax, az] = ln.P[i - 1], [bx, bz] = ln.P[i], L = Math.hypot(bx - ax, bz - az);
        if (L < 0.1) continue;
        const ux = (bx - ax) / L, uz = (bz - az) / L, nx = -uz * ln.water, nz = ux * ln.water;
        // samples every PROM_STEP m of arc along the whole line (nx0: the arc of the next one)
        for (let t = nx0 - s; t <= L; t += PROM_STEP, nx0 += PROM_STEP) {
          const px = ax + ux * t + nx * d, pz = az + uz * t + nz * d;
          if (!ok(px, pz)) { flush(); continue; }
          if (cur.length) cl += Math.hypot(px - cur.at(-2), pz - cur.at(-1));
          cur.push(px, pz);
          if (ln.Y) cy.push(ln.Y[i - 1] + (ln.Y[i] - ln.Y[i - 1]) * Math.min(1, Math.max(0, t / L)));
          if (cl >= PROM_PIECE) { const ex = cur.at(-2), ez = cur.at(-1), ey = cy.at(-1); flush(); cur.push(ex, ez); if (ln.Y) cy.push(ey); }
        }
        s += L;
      }
      flush();
    }
  }
  return out;
}
const spotW = (s, x, z) => {
  const dx = s.x - x, dz = s.z - z, outer = s.r + NIGHT_FADE;
  if (Math.abs(dx) > outer || Math.abs(dz) > outer) return 0;
  const d = Math.hypot(dx, dz);
  return d <= s.r ? 1 : Math.max(0, 1 - (d - s.r) / NIGHT_FADE);
};
const withinSite = (q, x, z, r) => Math.abs(q.x - x) < r && Math.abs(q.z - z) < r && Math.hypot(q.x - x, q.z - z) < r;

// 시도별 걷기 통행 분담률(%, 국가교통조사 2021, 행정안전부 '자전거 이용 현황' 2023의 '시도별 통행수단별 분담률' 표 보행 열, 전국 31.41):
// 거리 인구는 건물 수용력(region-pop)이 정하고, 그 가운데 걸어 다니는 몫을 전국 대비 비(WALK_K, 0.55~1.4)로 곱한다. 제주 0.58(차로 다님),
// 세종 1.34. 시도 평균이라 도시와 시골 차이는 없다(단순화). 시도는 게임의 국토 스트리머(__game.manifest.origin, streamer.korea.detectRegion), 모르면 1
export const WALK_SHARE = { 서울: 33.99, 부산: 32.44, 대구: 34.60, 인천: 29.90, 광주: 31.33, 대전: 32.69, 울산: 31.71, 세종: 42.22, 경기: 26.81, 강원: 31.38, 충북: 32.08, 충남: 31.89, 전북: 33.88, 전남: 34.70, 경북: 31.96, 경남: 34.49, 제주: 18.16 };
export const WALK_NAT = 31.41;
// 주간인구지수(주간인구 / 상주인구 x 100, 2025 인구주택총조사 표본 표 29): 경기, 인천, 세종처럼 밖으로 일하러 나가는 곳은 평일 낮 거리가 덜 차고
//   충남, 경북, 울산처럼 들어오는 곳은 더 찬다. 평일 DAY_POP_H 시(가장자리 1시간은 반쯤)에만 거리 사람에 곱한다 (시도 평균, 모형 추정)
export const DAY_POP = { 서울: 111.3, 부산: 99.5, 대구: 96.7, 인천: 93.4, 광주: 97.2, 대전: 99.3, 울산: 102.3, 세종: 92.5, 경기: 93.2, 강원: 100.7, 충북: 102.3, 충남: 103.3, 전북: 100.1, 전남: 102.2, 경북: 103.4, 경남: 99.5, 제주: 100.0 };
export const DAY_POP_H = [9, 18];
export const dayPopK = (sido, h, we) => {
  const v = DAY_POP[sido]; if (!v || we || !Number.isFinite(h)) return 1;
  const hh = ((h % 24) + 24) % 24, [a, b] = DAY_POP_H, w = hh >= a && hh < b ? 1 : hh >= a - 1 && hh < a ? hh - (a - 1) : hh >= b && hh < b + 1 ? b + 1 - hh : 0;
  return 1 + (v / 100 - 1) * w;
};
export const walkK = sido => (WALK_SHARE[sido] ? Math.min(1.4, Math.max(0.55, WALK_SHARE[sido] / WALK_NAT)) : 1);
const sidoXZ = (x, z) => { const g = globalThis.__game, O = g?.manifest?.origin; return O ? g.streamer?.korea?.detectRegion?.(O.lat - z / O.kz, O.lon + x / O.kx)?.sido ?? null : null; };

// towns: the rows of public/data/country/fivedays.json, five-day markets of the towns, in metres of the map
// markets: [name, sido, lat, lon, [day digits]] as MARKET_DATA.markets; toXZ(lat, lon) -> [x, z]; day = KST day of month
// Friday and Saturday nights in the regional downtowns (traffic-ext/nightlife.js): the walking crowd is lifted toward NIGHT_PED of
// the 18:00 peak, by the night weight (time x place), until 01:00
export function createRegionalCrowd(data, toXZ) {
  const mk = (data?.markets || []).map(([name, , la, lo, ds]) => { const [x, z] = toXZ(la, lo); return { name, x, z, ds }; }).concat((data?.towns || []).map(([name, , ds, x, z]) => ({ name, x, z, ds }))), NL = createNightlife(toXZ);
  const tm = TERMINALS.map(t => { const [x, z] = toXZ(t.lat, t.lon); return { name: t.n, x, z }; });
  const dn = NIGHT_SPOTS.map(([name, la, lo, r]) => { const [x, z] = toXZ(la, lo); return { name, x, z, r }; });
  // the station lists are fetched in a page only (taxi-demand load); until then only the downtowns count
  const TD = createTaxiDemand(toXZ);
  if (typeof document !== 'undefined') TD.load(new URL('../traffic-ext/taxi-demand.js', import.meta.url));
  const pw = pedAll().map(([name, la, lo, r]) => { const [x, z] = toXZ(la, lo); return { name, x, z, r }; });
  const vs = [...VISIT_SITES, ...VISIT_SITES_MORE].map(([name, la, lo, r, o, c, dn = 0, nn = 0]) => { const [x, z] = toXZ(la, lo); return { name, x, z, r, o, c, dn, nn }; });
  const un = UNI_SPOTS.map(([name, la, lo, r]) => { const [x, z] = toXZ(la, lo); return { name, x, z, r }; });
  const tpl = TEMPLES.map(([, name, la, lo]) => { const [x, z] = toXZ(la, lo); return { name, x, z }; });
  const templeNear = (x, z, hh) => hh >= TEMPLE_H[0] && hh < TEMPLE_H[1] && buddhaDay() ? tpl.find(q => withinSite(q, x, z, TEMPLE_R)) || null : null;
  const churchK = (x, z, hh, wd) => {
    const hd = holyNow(), xm = hd?.k === 0 && hh >= hd.w[0] && hh < hd.w[1], su = wd === 0 && hh >= CHURCH_SUN[0] && hh < CHURCH_SUN[1];
    if (!xm && !su) return 1;
    const L = data?.churches?.() || []; for (const c of L) if (Math.hypot(c[0] - x, c[1] - z) < CHURCH_R) return xm ? CHURCH_HOL : CHURCH_SUN_K;
    return 1;
  };
  const near = (L, x, z) => { let w = 0, s = null; for (const q of L) { const v = spotW(q, x, z); if (v > w) { w = v; s = q; } } return { w, name: s?.name || null }; };
  // Only check the open cohort. No per-tick filtering or distance arrays.
  const marketDays = Array.from({ length: 10 }, () => []);
  for (const q of mk) for (const digit of q.ds) marketDays[digit].push(q);
  const hours = data?.hours || [8, 16];
  // 시도 걷기 몫: 1 km 칸마다 한 번 (sido(x, z)는 시험용, 없으면 게임의 국토 스트리머)
  const provinces = new Map(), sidoAt = data?.sido || sidoXZ;
  function provinceAt(x, z) {
    const key = Math.floor(x / 1000) + ',' + Math.floor(z / 1000);
    const cached = provinces.get(key);
    if (cached) return cached;
    // A missing region during streaming may resolve on the next poll.
    // Keep this poll consistent and avoid caching the provisional result.
    const sd = sidoAt(x, z);
    if (!sd) return null;
    if (provinces.size >= 4096) provinces.clear();
    provinces.set(key, sd);
    return sd;
  }
  // f: multiplier on the regional walking crowd; cap(base): people allowed in view; market: the open market in reach, if any
  // wd: weekday (0 Sunday .. 6 Saturday) for the weekend curve, the night lift and the terminal peaks; npc.js passes the real one
  // (nightlife.js weekday()), callers without it get a weekday with no night lift
  // place: the downtown and university weights (0..1) at x, z; mul: the place multiplier on the street curve (1 elsewhere)
  // uniBreak: true in the university vacation (npc.js passes lib/kr-holidays.js breakNow(true)); callers without it get term time
  function at(x, z, h, day, wd, uniBreak = false) {
    const we = isWeekendDay(wd), dw = near(dn, x, z), uw = near(un, x, z);
    const uv = we ? byHour(UNI_WE, h) : uniBreak ? (byHour(UNI_WD, h) + byHour(UNI_WE, h)) / 2 : byHour(UNI_WD, h);
    const mul = 1 + (byHour(we ? DOWN_WE : DOWN_WD, h) - 1) * dw.w + (uv - 1) * uw.w;
    const b = pedDensity(h, we) * mul, n = wd == null ? { w: 0, name: null } : NL.at(x, z, h, wd), p0 = b + Math.max(0, NIGHT_PED * (n.w ? nightEve() : 1) - b) * n.w, lw = TD.at(x, z, h).w, p = p0 + Math.max(0, LATE_PED - p0) * lw;
    let m = null;
    if (h >= hours[0] && h < hours[1] && marketDays[day % 10]) {
      // Distinct markets can share the same days and street (Eonyang).
      // Choose the nearest active anchor, retaining source order on ties.
      let best = MKT_R * MKT_R;
      for (const q of marketDays[day % 10]) {
        const dx = q.x - x, dz = q.z - z;
        const distance = dx * dx + dz * dz;
        if (distance < best) { m = q; best = distance; }
      }
    }
    const t = termOpen(h) ? tm.find(q => withinSite(q, x, z, TERM_CR)) : null;
    const hh = ((h % 24) + 24) % 24, tp = !t ? 1 : lunarPhase() ? TERM_HOL : (wd === 5 && hh >= 15 && hh < 21) || (wd === 0 && hh >= 13 && hh < 20) ? TERM_PEAK : wd === 6 && hh >= 8 && hh < 12 ? 1.2 : 1;
    // [BLDG-B] an open visitor site in reach (VISIT_SITES)
    const v = vs.find(q => hh >= q.o && hh < q.c && withinSite(q, x, z, q.r)) || null;
    const tq = templeNear(x, z, hh), cq = churchK(x, z, hh, wd);
    // [BLDG-B] a pedestrian shopping street with its shops open (PED_WALKS), or a Friday or Saturday night out on it (nightlife.js:
    //   the night crowd must not drop below the 19 h street crowd when the shops shut at 22 h; tests/regional-night-crowd.mjs)
    const ps = (hh >= PED_OPEN && hh < PED_CLOSE) || ((wd === 5 || wd === 6) && n.w > 0) ? pw.find(q => withinSite(q, x, z, q.r)) || null : null;
    const sd = provinceAt(x, z), walk = walkK(sd);
    const f = walk * dayPopK(sd, h, we) * p * (m ? byHour(MKT_HOUR, h) * (we ? MKT_WE : 1) : 1) * (t ? TERM_MUL * tp : 1) * (v ? byHour(VISIT_HOUR, h) * (we ? VISIT_WE : 1) : 1) * (tq ? TEMPLE_HOL : 1) * cq;
    // more people in view where the place lifts the street above its peak (busy downtown weekends, student streets, the Friday and
    // Saturday nights out), up to PLACE_CAP more
    const extra = base => Math.round(base * PLACE_CAP * Math.min(1, Math.max(0, p - 1)));
    return { f, walk, late: lw, market: m?.name || null, terminal: t?.name || null, visit: v?.name || null, ped: ps?.name || null, temple: tq?.name || null, church: cq > 1, night: n.name, nightW: n.w, down: dw.w > 0 ? dw.name : null, uni: uw.w > 0 ? uw.name : null, mul, we,
      cap: base => Math.max(CROWD_FLOOR, Math.round(base * Math.min(1, p)) + extra(base) + (m ? MKT_CAP : 0) + (t ? TERM_CAP : 0) + (v ? VISIT_CAP : 0) + (ps ? PED_CAP : 0) + (tq ? TEMPLE_CAP : 0) + (cq > 1 ? CHURCH_CAP : 0)) };
  }
  // A sidewalk refresh tests every chain in the same chunk. Keep just the
  // last chunk's possible sites, including circles across a chunk edge.
  // Only coordinates are cached. Hours, weekends and holidays stay live.
  const floorSites = [], floorTemples = [], visitPeak = Math.max(...VISIT_HOUR);
  let lastX, lastZ;
  function selectFloorSites(x, z) {
    const cx = Math.floor(x / 500) * 500 + 250, cz = Math.floor(z / 500) * 500 + 250;
    if (cx === lastX && cz === lastZ) return;
    lastX = cx; lastZ = cz;
    floorSites.length = floorTemples.length = 0;
    for (const q of vs) if ((q.dn || q.nn) && Math.abs(q.x - cx) <= 250 + q.r && Math.abs(q.z - cz) <= 250 + q.r) floorSites.push(q);
    for (const q of tpl) if (Math.abs(q.x - cx) <= 250 + TEMPLE_R && Math.abs(q.z - cz) <= 250 + TEMPLE_R) floorTemples.push(q);
  }
  // [BLDG-B] the least walkers a chunk net at (x, z) gets at hour h (VISIT_SITES dayN, nightN); 0 outside the sites
  function floorAt(x, z, h, we = false) {
    selectFloorSites(x, z);
    if (!floorSites.length && !floorTemples.length) return 0;
    const hh = ((h % 24) + 24) % 24; let n = 0;
    for (const q of floorSites) {
      if (!withinSite(q, x, z, q.r)) continue;
      const v = hh >= q.o && hh < q.c ? Math.round(q.dn * byHour(VISIT_HOUR, h) / visitPeak * (we ? VISIT_WE : 1)) : hh >= q.c && hh < VISIT_NIGHT_END ? q.nn : 0;
      n = Math.max(n, v);
    }
    if (floorTemples.length && hh >= TEMPLE_H[0] && hh < TEMPLE_H[1] && buddhaDay()) {
      for (const q of floorTemples) if (withinSite(q, x, z, TEMPLE_R)) return Math.max(n, TEMPLE_FLOOR);
    }
    return n;
  }
  return { at, floorAt, markets: mk };
}

// Regional building capacity for the crowd size (public/korea/cp_{gx}_{gz}.bin, scripts/bake-korea-capacity.mjs: 500 m chunks, the same
// columns and rules as Seoul's public/data/citizens/capacity.bin, scaled to sigungu population; estimated). Without it every regional
// chunk counted as empty (crowdMix 0.35, the floor) and Dongseong-ro drew a third of the crowd of a Seoul shopping street.
// need(tx, tz): fetch the 16 km tile holding that chunk once; onCells([[tx, tz, cap5], ...]) when it arrives. fetchBuf(path) -> ArrayBuffer|null
export const KCAP_MAGIC = 0x5041434b;
export function decodeKCapTile(ab, gx, gz) {
  const dv = new DataView(ab), out = [];
  if (dv.byteLength < 8 || dv.getUint32(0, true) !== KCAP_MAGIC) return out;
  for (let k = 0, n = dv.getUint16(4, true); k < n; k++) {
    const o = 8 + k * 16, sl = dv.getUint16(o, true);
    out.push([gx * 32 + (sl & 31), gz * 32 + (sl >> 5), [dv.getUint32(o + 2, true), dv.getUint32(o + 6, true), dv.getUint16(o + 10, true), dv.getUint16(o + 12, true), dv.getUint16(o + 14, true)]]);
  }
  return out;
}
// index: korea-capacity.json, which lists the tiles that exist. Open sea and islands without buildings have none (Dokdo asked for a 404)
export function createRegionalCap(fetchBuf, onCells, index) {
  const asked = new Set(), listed = Promise.resolve(index).then(j => { const t = j?.tiles; return t && new Set(t.filter((_, i) => !(i & 1)).map((x, i) => x + '_' + t[2 * i + 1])); }).catch(() => null);
  return {
    need(tx, tz) {
      const gx = tx >> 5, gz = tz >> 5, k = gx + '_' + gz; if (asked.has(k)) return; asked.add(k);
      listed.then(has => has && !has.has(k) ? null : fetchBuf(`korea/cp_${k}.bin`)).then(ab => { if (ab) onCells(decodeKCapTile(ab, gx, gz)); }).catch(() => {});
    },
  };
}

// [BLDG-B] Regional bus riders: citizens board a dwelling regional bus by the front door and others step off by the rear door.
// There is no Seoul boarding code to reuse: Seoul stops only have a standing queue (npc-places.js 'bq:', which also stands at the
// regional shelters, so boarders come from it first). This reuses the npc.js target walk
// (a.st with h: the citizen hides on arrival, a.ab) that taxis and doorways use. Per stop call (one bus dwelling at a stop within
// 160 m of the player, where the citizens are):
//  board: waiting citizens within 14 m of the front door (the stop queue first), about 7 in 10 of them (the rest wait for another
//         line), up to 6; one that has not reached the door when it closes stays at the stop.
//  alight: 0 to 3 riders (hashed per call), from 1 s after opening with at least 1.4 s between riders. Step through the rear door (or the shared door),
//         turn at a walkable spot on the pavement and walk up to 25 m along it; at the end of that walk (or after 40 s) they are hidden again.
// Riders are citizens borrowed from the npc crowd: ones that boarded earlier, else crowd walkers out of view. Every borrowed citizen
// gets its own place and walk back (queue refills, crowds do not drain) once it is out of view and 30 s have passed, or at once when the
// npc manager drops it. Estimated behaviour (no ridership data).
// For a new path starting at the citizen's current position, waypoint
// zero is the origin. Target one first. Reaching a waypoint can trigger
// a rest or a detour, which must not happen on the very first step out.
// a borrowed citizen keeps its own state in a._rb (bus riders and metro flow); restoreRb puts it back exactly
// (its walk chain too: a homeward walker, below, walks a way of its own)
const saveRb = a => { a._rb ||= { x: a.x, z: a.z, y: a.y, pts: a.pts, vi: a.vi, d: a.d, wt: a.wt, yaw: a.yaw, ab: a.ab | 0, ch: a.ch, pCh: a.pCh, zone: a.zone, g: a._g }; };
const restoreRb = a => { const r = a._rb; if (a.buskLift) a.buskLift = 0; if (!r) return; Object.assign(a, { x: r.x, z: r.z, y: r.y, pts: r.pts, vi: r.vi, d: r.d, wt: r.wt, yaw: r.yaw, ab: r.ab, st: 0, _tv: -1, ch: r.ch, pCh: r.pCh, zone: r.zone, _g: r.g }); a._rb = null; a._rd = 0; };

// [BLDG-B] The walk home in the evening (estimated: no regional trip data). People who come up from a metro exit or step off a regional
// bus (createMetroFlow, createBusRiders below) walk 12 to 25 m and are hidden at the end. Now a share of them by hour, HOME_SHARE
// (most from 18:00 to 21:59, fewer after 22:00, none in the day), walk home to a lane instead: a regional road of class HOME_CLASS (4:
// the 3 to 6 m lanes, 2971 of 5305 edges around Seomyeon) whose middle is HOME_MIN to HOME_MAX m away.
// The way (homePath) follows the regional road graph (ctx.graph(): the traffic manager's graph, edges kr), not the npc.js walk chains:
// around a centre such as Seomyeon those are too broken up to route on (334 of 984 chains have any link; from a metro exit they reach
// 2 to 8 chains, often none within 25 m of where the people come up).
//  - It starts where the citizen steps out: the stair mouth (3 m out, on the pavement) or the pavement point outside the bus door; on
//    the HOME_SNAP_N nearest edges within HOME_SNAP m (a metro exit can open onto a square 50 m from the road), either way along them.
//  - A state is (edge, direction, side). The walker keeps HOME_OFF m beyond the carriageway edge on that side; on a lane, which has no
//    pavement, it walks the lane itself, HOME_LANE of its width right of the middle. The road widths are class defaults (every class 1
//    road 26 m), so at each point (every HOME_DENSE m or closer) the line takes the walkable spot nearest that offset within HOME_ADAPT
//    m: pavement first, else open ground (on a lane anything not under a roof). It stops short of each node by half the widest other
//    road there plus HOME_OFF (the corner, not the junction box), and at a node goes on to any other edge, on either side.
//  - Every line (along an edge, between two edges, from the start point) must be walkable, sampled every HOME_STEP m with ctx.ok(x, z)
//    (-2 water, -1 roof, 0 open ground, 1 carriageway, 2 pavement): no water, no roof over more than HOME_ROOF m running (a footprint
//    or canopy edge over the pavement), and off the lanes the carriageway only in runs of HOME_PAD m or less with no pedestrian light
//    over them (ctx.lit: an unsignalled side street or lane mouth, crossed at once as any regional walker does; the signal crossings
//    are left to the walk graph, where people wait for the light).
//  - Shortest first (a binary heap, up to HOME_EXP states); the goal is picked by a hash among the first HOME_GOALS lanes reached; the
//    way ends in the lane's middle.
// The search runs on the main thread a slice at a time (HOME_MS a frame for both flows together; a way takes 2 to 9 ms, a few up to
// 70 ms): the citizen starts the short walk as before and turns onto its way home when the way is ready (within about a second); if
// the short walk ends first it is hidden as before. The citizen walks that way (a.pts); the others walk the short way as before. At the end, out of view, it is
// hidden (gone indoors), as after HOME_T s once out of view (ways run up to about 600 m, 7.5 min); in view it walks on along the lanes (homeOn) until out of view. Then it
// waits in the pool and is given back as before. Without ctx.graph, ctx.ok or ctx.h (tests, Seoul) nothing changes.
export const HOME_SHARE = [0.3, 0.2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.5, 0.85, 0.85, 0.85, 0.8, 0.65, 0.45];
export const HOME_SNAP = 60, HOME_SNAP_N = 4, HOME_MIN = 80, HOME_MAX = 260, HOME_CLASS = 4, HOME_T = 540;
export const HOME_MS = 1;
// [BLDG-B] each flow sends at most this share of the crowd home at once (at least 2): the walk home borrows crowd citizens for minutes,
// and at a big station (Seomyeon, 31 exits) it took half the crowd off the walk graph at 18:00, so few were left to walk the streets and
// cross at the junctions (bldg-b-48)
export const HOME_CAP = 0.15;
export const HOME_OFF = 1.6, HOME_LANE = 0.25, HOME_DENSE = 8, HOME_ADAPT = 6, HOME_ROOF = 3, HOME_PAD = 12, HOME_STEP = 2, HOME_EXP = 3000, HOME_GOALS = 4;
export const homeShare = h => (h === h && h != null ? HOME_SHARE[Math.floor((((h % 24) + 24) % 24))] : 0);
const skey = (e, dir, s) => e.id * 4 + (dir > 0 ? 0 : 2) + (s > 0 ? 0 : 1);
// per graph: the walkable regional edges by node, and the caches of offset lines and walkable stretches
const gIx = new WeakMap();
// The frame budget is checked between yields, including on the first graph build and snap.
const HOME_BATCH = 64;
function* gBuild(graph) {
  let o = gIx.get(graph);
  if (o?.done) return o;
  if (!o) { o = { E: [], nearby: new Map(), at: new Map(), line: new Map(), off: new Map(), i: 0, done: false }; gIx.set(graph, o); }
  const all = graph.edges;
  while (o.i < all.length) {
    for (const n = Math.min(all.length, o.i + HOME_BATCH); o.i < n; o.i++) {
      const e = all[o.i];
      if (!(e.kr && !e.dead && e.c >= 1 && !e.bridge && e.pts?.length >= 4)) continue;
      o.E.push(e); for (const v of [e.u, e.v]) { const a = o.at.get(v); a ? a.push(e) : o.at.set(v, [e]); }
    }
    yield;
  }
  o.done = true;
  return o;
}
function gInfo(graph) { const it = gBuild(graph); let r; while (!(r = it.next()).done); return r.value; }
// the end trims of an edge: half the widest other road at each node plus HOME_OFF (at most 40 % of the edge)
function trims(G, e) {
  const t = n => { let w = 0; for (const e2 of G.at.get(n) || []) if (e2 !== e) w = Math.max(w, e2.w); return w ? Math.min(w / 2 + HOME_OFF, e.L * 0.4) : 0; };
  return [t(e.u), t(e.v)];
}
// the walker's line along edge e travelling dir (1: u to v) on side s (1 or -1 of the travel direction), trimmed at the nodes: flat points
function* offLineGen(G, e, dir, s, ok, warm) {
  const k = skey(e, dir, s); let o = G.off.get(k);
  if (!o) {
    const P = e.pts, n = P.length >> 1, lane = e.c >= HOME_CLASS, d = lane ? e.w * HOME_LANE : HOME_OFF + e.w / 2, [tu, tv] = trims(G, e);
    // the centre line from tu to L - tv (u to v), with its directions
    const C = [], cum = [0];
    for (let i = 1; i < n; i++) cum.push(cum[i - 1] + Math.hypot(P[i * 2] - P[i * 2 - 2], P[i * 2 + 1] - P[i * 2 - 1]));
    const L = cum[n - 1], at = m => { let i = 1; while (i < n - 1 && cum[i] < m) i++; const f = (m - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]); return [P[i * 2 - 2] + (P[i * 2] - P[i * 2 - 2]) * f, P[i * 2 - 1] + (P[i * 2 + 1] - P[i * 2 - 1]) * f, i]; };
    const a = at(Math.min(tu, L / 2)), b = at(Math.max(L - tv, L / 2));
    C.push([a[0], a[1], a[2]]);
    for (let i = a[2]; i < b[2]; i++) C.push([P[i * 2], P[i * 2 + 1], i + 1]);
    C.push([b[0], b[1], b[2]]);
    if (dir < 0) C.reverse();
    // points every HOME_DENSE m or closer, each with the direction of its stretch
    const D = [];
    for (let j = 0; j < C.length; j++) {
      const p = C[Math.max(0, j - 1)], q = C[Math.min(C.length - 1, j + 1)];
      let tx = q[0] - p[0], tz = q[1] - p[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
      if (j) { const [ax, az] = C[j - 1], m = Math.floor(Math.hypot(C[j][0] - ax, C[j][1] - az) / HOME_DENSE); for (let i = 1; i <= m; i++) { const f = i / (m + 1); D.push([ax + (C[j][0] - ax) * f, az + (C[j][1] - az) * f, D[D.length - 1][2], D[D.length - 1][3]]); } }
      D.push([C[j][0], C[j][1], tx, tz]);
    }
    o = [];
    for (const [cx, cz, tx, tz] of D) {
      yield;
      // the walkable spot nearest the offset d (side s): pavement first, then open ground (a lane: anything not under a roof); open
      // ground within 2 m ends the search
      let x = cx - tz * d * s, z = cz + tx * d * s, best = 9;
      if (ok) for (let k = 0; k <= HOME_ADAPT * 2 && best > 0 && !(best === 1 && k > 4); k++) {
        // Two terrain probes per step, even at a completely blocked curb.
        if (k && !(k & 1)) yield;
        const dd = d + (k & 1 ? 1 : -1) * Math.ceil(k / 2); if (dd < (lane ? 0 : e.w / 2 - HOME_ADAPT) || dd < 0) continue;
        const qx = cx - tz * dd * s, qz = cz + tx * dd * s;
        if (warm) while (!warm(qx, qz, lane)) yield;
        const q = ok(qx, qz, lane), r = lane ? (q >= 0 ? 0 : 9) : q === 2 ? 0 : q === 0 ? 1 : 9;
        if (r < best) { best = r; x = qx; z = qz; }
      }
      if (!o.length || Math.hypot(x - o[o.length - 2], z - o[o.length - 1]) > 0.3) o.push(x, z);
    }
    if (o.length < 4) o.push(o[0], o[1]);
    G.off.set(k, o);
  }
  return o;
}
function offLine(G, e, dir, s, ok) { const it = offLineGen(G, e, dir, s, ok); let r; while (!(r = it.next()).done); return r.value; }
// a line walkable (see above), kept by key; lane: the carriageway allowed
function* walkOkGen(G, k, pts, ok, lit, lane, warm) {
  let v = G.line.get(k);
  if (v === undefined) {
    v = true; let run = 0, rx = 0, rz = 0, roof = 0, sc = 0;
    outer: for (let i = 2; i < pts.length; i += 2) {
      const ax = pts[i - 2], az = pts[i - 1], L = Math.hypot(pts[i] - ax, pts[i + 1] - az), n = Math.max(1, Math.ceil(L / HOME_STEP));
      for (let t = i === 2 ? 0 : 1; t <= n; t++) {
        if ((sc & 1) === 0) yield;
        sc++;
        const x = ax + (pts[i] - ax) * t / n, z = az + (pts[i + 1] - az) * t / n;
        if (warm) while (!warm(x, z, lane)) yield;
        const q = ok(x, z, lane);
        if (q === -2) { v = false; break outer; }
        if (q === -1) { roof += L / n; if (roof > HOME_ROOF) { v = false; break outer; } continue; }
        roof = 0;
        if (lane) continue;
        if (q === 1) { if (!run) { rx = x; rz = z; } run += L / n; if (run > HOME_PAD) { v = false; break outer; } }
        else if (run) { if (lit?.((rx + x) / 2, (rz + z) / 2)) { v = false; break outer; } run = 0; }
      }
    }
    if (v && run && lit?.(rx, rz)) v = false;
    if (G.line.size > 2e5) G.line.clear();
    G.line.set(k, v);
  }
  return v;
}
function walkOk(G, k, pts, ok, lit, lane) { const it = walkOkGen(G, k, pts, ok, lit, lane); let r; while (!(r = it.next()).done); return r.value; }
// the way home from (x, z): { pts (flat x, z), e (the lane edge), dir, s, g: [x, z] } or null. homeSearch yields after each state
// and after each line it builds or checks (homeward runs it HOME_MS a frame), homePath runs it through
export function homePath(graph, x, z, hk, ok, lit) { const it = homeSearch(graph, x, z, hk, ok, lit); let r; while (!(r = it.next()).done); return r.value; }
export function* homeSearch(graph, x, z, hk, ok, lit, warm, goal) {
  if (!graph?.edges || !ok) return null;
  const G = yield* gBuild(graph);
  // the nearest points of the HOME_SNAP_N nearest walkable edges within HOME_SNAP, with the walker's side of each (relative to u to v)
  // Gather destination lanes in the same pass. Two uninterrupted scans used to run
  // before the first search yield, even when the graph index was already warm.
  // Riders exiting in the same 256 m cell reuse an ordered shortlist. A long
  // edge can be snapped near its end even when its centre is beyond HOME_MAX.
  // Publish only a complete scan. Other searches may run between yields.
  const cx = Math.floor(x / 256), cz = Math.floor(z / 256), cell = cx + ',' + cz;
  const cached = G.nearby.get(cell), edges = cached || G.E, nearby = cached || [];
  const cand = [], goals = new Set();
  for (let j = 0; j < edges.length; j++) {
    if (j && j % HOME_BATCH === 0) yield;
    const e = edges[j], mx = e.mx, mz = e.mz;
    if (!cached) {
      const limit = 128 + Math.max(HOME_MAX, e.L / 2 + HOME_SNAP);
      if (Math.abs(mx - (cx * 256 + 128)) > limit || Math.abs(mz - (cz * 256 + 128)) > limit) continue;
      nearby.push(e);
    }
    const ax = Math.abs(mx - x), az = Math.abs(mz - z);
    if (e.c >= HOME_CLASS && ax <= HOME_MAX && az <= HOME_MAX) {
      const dist = Math.hypot(ax, az);
      if (dist >= HOME_MIN && dist <= HOME_MAX) goals.add(e);
    }
    if (ax > e.L / 2 + HOME_SNAP || az > e.L / 2 + HOME_SNAP) continue;
    const P = e.pts; let bd = HOME_SNAP, b = null;
    for (let i = 0; i + 3 < P.length; i += 2) {
      if (i && i % (2 * HOME_BATCH) === 0) yield;
      const dx = P[i + 2] - P[i], dz = P[i + 3] - P[i + 1], L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - P[i]) * dx + (z - P[i + 1]) * dz) / L2));
      const d = Math.hypot(P[i] + dx * t - x, P[i + 1] + dz * t - z);
      if (d < bd) { bd = d; b = [d, e, i >> 1, t, (-dz * (x - P[i]) + dx * (z - P[i + 1])) >= 0 ? 1 : -1]; }
    }
    if (b) cand.push(b);
  }
  if (!cached && !G.nearby.has(cell)) {
    if (G.nearby.size >= 8) G.nearby.delete(G.nearby.keys().next().value);
    G.nearby.set(cell, nearby);
  }
  if (!cand.length) return null;
  cand.sort((p, q) => p[0] - q[0]);
  if (!goals.size) return null;
  // states [edge, dir, s] at the edge's far end; a binary heap of [cost, key]; a start state keeps the first vertex past the walker (sv)
  const cost = new Map(), prev = new Map(), st = new Map(), sv = new Map(), heap = [], found = [];
  const up = i => { while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const down = i => { for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } };
  const go = (e, dir, s, c, from, v0) => { const k = skey(e, dir, s); if ((cost.get(k) ?? Infinity) <= c) return; cost.set(k, c); prev.set(k, from); st.set(k, [e, dir, s]); if (from < 0) sv.set(k, v0); else sv.delete(k); heap.push([c, k]); up(heap.length - 1); };
  // start: along each candidate from the walker either way, on its side (travelling v to u that side is s = -1); the leg from the walker
  // to the first vertex past it must be walkable, the rest of the line too
  for (const [d0, e0, bi, bt, side] of cand.slice(0, HOME_SNAP_N)) {
    const sA = e0.cumLen ? e0.cumLen[bi] + (e0.cumLen[bi + 1] - e0.cumLen[bi]) * bt : e0.L / 2;
    for (const dir of [1, -1]) {
      yield;
      const s = side * dir, ln = yield* offLineGen(G, e0, dir, s, ok, warm), n2 = ln.length >> 1, v0 = Math.max(0, Math.min(n2 - 1, dir > 0 ? bi + 1 : n2 - 1 - bi));
      yield;
      if (!(yield* walkOkGen(G, 'w' + skey(e0, dir, s), ln, ok, lit, e0.c >= HOME_CLASS, warm)) || !(yield* walkOkGen(G, 's' + x.toFixed(1) + ',' + z.toFixed(1) + ':' + skey(e0, dir, s), [x, z, ln[v0 * 2], ln[v0 * 2 + 1]], ok, lit, false, warm))) continue;
      if (goals.has(e0)) { found.push([-1, e0, dir, s, v0]); continue; }
      go(e0, dir, s, d0 + (dir > 0 ? e0.L - sA : sA), -1, v0);
    }
  }
  let n = 0;
  while (heap.length && n < HOME_EXP && found.length < HOME_GOALS) {
    const t = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; down(0); }
    const [c, k] = t;
    if (c > cost.get(k)) continue;
    n++;
    yield;
    const [e, dir, s] = st.get(k), ln = yield* offLineGen(G, e, dir, s, ok, warm), ex = ln[ln.length - 2], ez = ln[ln.length - 1], node = dir > 0 ? e.v : e.u, nb = G.at.get(node) || [];
    for (const e2 of nb) {
      // no turning back on the same edge unless it is a dead end
      if (e2 === e && nb.length > 1) continue;
      const dir2 = e2.u === node ? 1 : -1;
      for (const s2 of [s, -s]) {
        // The junction crossing adds nonnegative distance. Avoid probing it
        // if even a zero-length crossing cannot improve this directed side.
        const k2 = skey(e2, dir2, s2), destination = goals.has(e2);
        if (destination ? found.some(f => f[1] === e2) : cost.get(k2) <= c + e2.L) continue;
        if (G.line.get('w' + k2) === false) continue;
        const l2 = yield* offLineGen(G, e2, dir2, s2, ok, warm);
        const c2 = c + Math.hypot(l2[0] - ex, l2[1] - ez);
        if (!destination && cost.get(k2) <= c2 + e2.L) continue;
        const lk = [ex, ez, l2[0], l2[1]];
        yield;
        if (!(yield* walkOkGen(G, 'l' + k + ':' + k2, lk, ok, lit, false, warm))) continue;
        if (!(yield* walkOkGen(G, 'w' + k2, l2, ok, lit, e2.c >= HOME_CLASS, warm))) continue;
        if (destination) { found.push([k, e2, dir2, s2, 0]); continue; }
        go(e2, dir2, s2, c2 + e2.L, k);
      }
    }
  }
  if (!found.length) return null;
  // For a known home choose the closest of the already walkable lanes.
  // Keep the same search budget and never cut across the carriageway.
  let pick = found[hk % found.length];
  if (goal) {
    let best = Math.hypot(goal.x - x, goal.z - z);
    pick = null;
    for (const f of found) {
      const e = f[1], d = Math.hypot(goal.x - e.mx, goal.z - e.mz);
      if (d < best) { best = d; pick = f; }
    }
    if (!pick) return null;
  }
  const [kf, eg, dg, sg, gv] = pick, seq = [];
  for (let k = kf; k >= 0; k = prev.get(k)) seq.unshift([...st.get(k), sv.get(k)]);
  const pts = [x, z], add = (P, from = 0, to = P.length >> 1) => { for (let i = from; i < to; i++) { const x2 = P[i * 2], z2 = P[i * 2 + 1]; if (Math.hypot(x2 - pts[pts.length - 2], z2 - pts[pts.length - 1]) > 0.3) pts.push(x2, z2); } };
  // the start edge from the first vertex past the walker, the others whole
  for (const [e, dir, s, v0] of seq) add(yield* offLineGen(G, e, dir, s, ok, warm), v0 ?? 0);
  // the lane to its middle vertex (from its start, or from past the walker when the start edge is a lane)
  const lg = yield* offLineGen(G, eg, dg, sg, ok, warm), half = Math.max(1, lg.length >> 2);
  add(lg, gv, Math.max(gv, half) + 1);
  return { pts, e: eg, dir: dg, s: sg, g: [pts[pts.length - 2], pts[pts.length - 1]] };
}
// walking on in view at the end of the way: the rest of the lane, then on along up to 3 more walkable edges (by a hash); flat points
// from the end of the way; w (e, dir, s) is moved on
export function homeOn(graph, w, hk, ok, lit) {
  const G = gInfo(graph), out = [];
  let { e, dir, s } = w;
  const ln = offLine(G, e, dir, s, ok);
  for (let i = ln.length >> 2; i < ln.length >> 1; i++) out.push(ln[i * 2], ln[i * 2 + 1]);
  for (let step = 0; step < 3 && out.length; step++) {
    const node = dir > 0 ? e.v : e.u, ex = out[out.length - 2], ez = out[out.length - 1], k = skey(e, dir, s), c = [];
    for (const e2 of G.at.get(node) || []) if (e2 !== e) {
      const d2 = e2.u === node ? 1 : -1;
      for (const s2 of [s, -s]) { const l2 = offLine(G, e2, d2, s2, ok), k2 = skey(e2, d2, s2); if (walkOk(G, 'l' + k + ':' + k2, [ex, ez, l2[0], l2[1]], ok, lit) && walkOk(G, 'w' + k2, l2, ok, lit, e2.c >= HOME_CLASS)) c.push([e2, d2, s2, l2]); }
    }
    if (!c.length) break;
    const [e2, d2, s2, l2] = c[(hk >>> (step * 3)) % c.length];
    for (let i = 0; i < l2.length; i += 2) out.push(l2[i], l2[i + 1]);
    e = e2; dir = d2; s = s2;
  }
  Object.assign(w, { e, dir, s });
  return out;
}
// ctx with the flow's env (npc.js rcEnv: h, wkEnd, graph, ok, lit, warm) filled in where ctx has none
const withEnv = (ctx, ev) => (ev ? { ...ctx, h: ctx.h ?? ev.h, wkEnd: ctx.wkEnd ?? ev.wkEnd, graph: ctx.graph || ev.graph, ok: ctx.ok || ev.ok, lit: ctx.lit || ev.lit, warm: ctx.warm || ev.warm } : ctx);
// the homeward walkers of one flow: start (at the end of the first walk) and finish (hidden indoors when out of view)
// the frame's search budget, shared by the flows (keyed by the frame time)
let hmNow = NaN, hmLeft = 0;
function homeward(stats) {
  const L = [], Q = [];
  return {
    L,
    get Q() { return Q; },
    // a citizen just out of the stairs or the bus door, walking its short way (on the list walkers): its way home from (x, z) is
    // searched; true when queued
    // cap: walking home or searching at once (set by the flow each frame: HOME_CAP of the crowd)
    cap: Infinity,
    want(a, ctx, hk, x, z, goal) {
      if (!ctx.graph || !ctx.ok || !(hk % 1000 < homeShare(ctx.h) * 1000)) return false;
      // homeCap: not sent home, the cap reached
      if (L.length + Q.length >= this.cap) { stats.homeCap = (stats.homeCap || 0) + 1; return false; }
      // homeTry: walks home tried; homeNo: no way found; homeLate: the short walk ended first
      stats.homeTry = (stats.homeTry || 0) + 1;
      Q.push({ a, it: homeSearch(ctx.graph(), x, z, hk >>> 10, ctx.ok, ctx.lit, ctx.warm, goal), hk });
      return true;
    },
    // the searches (HOME_MS a frame); a way found turns its walker (still on walkers) onto it. At the end of the way: hidden there once
    // out of view, else on along the lanes (homeOn); after HOME_T s hidden once out of view; done ones go to the pool
    frame(now, ctx, pool, walkers) {
      if (now !== hmNow) { hmNow = now; hmLeft = HOME_MS; }
      if (Q.length && hmLeft > 0) {
        const t0 = performance.now();
        while (Q.length && performance.now() - t0 < hmLeft) {
          const q = Q[0], r = q.it.next();
          if (!r.done) continue;
          Q.shift();
          const wi = walkers.findIndex(w => w.a === q.a), w = r.value;
          if (wi < 0) { stats.homeLate = (stats.homeLate || 0) + 1; continue; }
          if (!w || w.pts.length < 4) { stats.homeNo = (stats.homeNo || 0) + 1; continue; }
          const a = q.a; walkers.splice(wi, 1);
          Object.assign(a, { pts: [a.x, a.z, ...w.pts], vi: 1, d: 1, ch: null, pCh: null, _g: 0, _tv: -1 });
          L.push({ a, t: now, w, hk: q.hk, x0: a.x, z0: a.z, on: 0 }); stats.home = (stats.home || 0) + 1;
        }
        // homeMsMax: the longest search slice of a frame (one state can run over the budget)
        const dt = performance.now() - t0; hmLeft = Math.max(0, hmLeft - dt); if (dt > (stats.homeMsMax || 0)) stats.homeMsMax = dt;
      }
      // searches whose walker is gone (hidden, or dropped by the npc manager)
      for (let i = Q.length - 1; i >= 0; i--) if (!walkers.some(w => w.a === Q[i].a)) { Q.splice(i, 1); stats.homeLate = (stats.homeLate || 0) + 1; }
      for (let i = L.length - 1; i >= 0; i--) {
        const r = L[i], a = r.a, P = a.pts, end = a.vi >= (P.length >> 1) - 1 && Math.hypot(a.x - P[P.length - 2], a.z - P[P.length - 1]) < 1;
        if (end && !r.on) { r.on = 1; stats.homeIn = (stats.homeIn || 0) + 1; }
        if ((r.on || now - r.t > HOME_T) && ctx.unseen(a.x, a.z)) {
          a.ab = 1; L.splice(i, 1); pool.push({ a, t: now });
        } else if (end && ctx.graph) {
          r.hk = Math.imul(r.hk + 1, 2654435761) >>> 0;
          const more = homeOn(ctx.graph(), r.w, r.hk, ctx.ok, ctx.lit);
          if (more.length >= 4) Object.assign(a, { pts: [a.x, a.z, ...more], vi: 1, d: 1, _tv: -1 });
        }
      }
    },
  };
}
// A flow handed an empty list is leaving the area. It must release
// everyone, even when the other flow already has a full roster.
const noCrowd = new Set();
// An explicit walking commute is already on its way. A nearby bus or
// station still needs a different rider. Errands by the same person may ride.
const walking = a => a.activity === 'commute_transit' && a.npc?.commute === 'walk';
// _own: somebody street-scenes.js keeps walking, so that not everybody near the player stands in a queue
const idle = q => !q._own && !q.ab && !q.ch?.sky && !q.ch?.wy && !q.st && !q._rd && !(q.wt > 0);
// The caller only takes one walker. Strict comparison retains the first
// citizen on ties, exactly as a stable sort by distance would.
// When the shelter is on a known pavement, check the approach at
// intervals shorter than a traffic lane (estimate). Only on a vacancy,
// and only for a closer candidate. Do not require a mapped rural kerb.
function alongPavement(x, z, dx, dz, d, ok) {
  const steps = Math.ceil(d / 2.5);
  for (let i = 1; i < steps; i++) {
    if (!ok(x + dx*i/steps, z + dz*i/steps)) return false;
  }
  return true;
}
function nearestIdle(crowd, x, z, radius, pavement) {
  let answer;
  if (crowd) for (const a of crowd) {
    const dx = a.x - x, dz = a.z - z;
    if (Math.abs(dx) >= radius || Math.abs(dz) >= radius || !idle(a) || walking(a)) continue;
    const d = Math.hypot(dx, dz);
    if (d < radius && (!pavement || alongPavement(x, z, dx, dz, d, pavement))) { radius = d; answer = a; }
  }
  return answer;
}

// Entrances, terminal bays and shelters only need the closest 2 to 5
// records. Keep sorted scratch space per flow, never one tuple per input.
// Distances use the same hypot and tie order as the original full sort.
function nearestStops(limit, radius, mouth = false, inclusive = true) {
  const distances = new Float64Array(limit), picks = [];
  return (list, x, z) => {
    let n = 0;
    if (list) for (const stop of list) {
      const dx = (mouth ? stop.mx : stop.x) - x, dz = (mouth ? stop.mz : stop.z) - z;
      if (Math.abs(dx) > radius || Math.abs(dz) > radius) continue;
      const d = Math.hypot(dx, dz);
      if (!(inclusive ? d <= radius : d < radius) || (n === limit && d >= distances[n - 1])) continue;
      let i = Math.min(n, limit - 1);
      while (i && d < distances[i - 1]) {
        distances[i] = distances[i - 1]; picks[i] = picks[i - 1]; i--;
      }
      distances[i] = d; picks[i] = stop;
      if (n < limit) n++;
    }
    picks.length = n;
    return picks;
  };
}
// A turn of the camera should not move the passer-by at your shoulder
// to a distant exit. Protect a short walking radius (estimated metres)
// when casting a background passenger, never on a real boarding or return.
function backgroundWalker(crowd, ctx) {
  let pick, best = 16 * 16, shopping = 0;
  for (const q of crowd || []) {
    if (!idle(q) || walking(q)) continue;
    // 적은 정원에서는 시장 보행자 세 명까지 먼 출구로 빌려 보내지 않는다.
    // 정류장과 계단 앞의 실제 승하차, 기존 승객의 복귀는 그대로 둔다.
    if (q.marketWalk && crowd.length<=7 && q.ch?.c===6 && ++shopping<=3) continue;
    const d = (q.x - ctx.px) ** 2 + (q.z - ctx.pz) ** 2;
    if (d > best && ctx.unseen(q.x, q.z)) { pick = q; best = d; }
  }
  return pick;
}
const roster = (crowd, ctx) => crowd?.length ? ctx?.liveCrowd || new Set(crowd) : noCrowd;
const RIDE_R = 14, RIDE_MAX = 6, RIDE_OUT = 0.7, RIDE_NEAR = 160, RIDE_WALK = 1.3, BOARD_S = 2.6, RIDE_HOLD = 25;
// Freeze the destination when the passenger boards. Population-clock and
// worker schedules already name the destination in transit. In the older
// routines "shelter" is the stop, so use the visit after the ride instead.
function rideGoal(a, bus, env) {
  const n = a.npc, plan = n?.plan, h = env?.h;
  if (!plan?.length || !Number.isFinite(h) || !env.toX || !env.toZ) return;
  let i = plan.findIndex(r => r[0] <= h && h < r[1]);
  if (i < 0 || (plan[i][2] !== 'commute_transit' && a.activity !== 'commute_transit')) return;
  while (plan[i]?.[3] === 'shelter') i++;
  const key = plan[i]?.[3], p = n.anchors?.[key];
  if (!Number.isFinite(p?.lat) || !Number.isFinite(p.lon)) return;
  const x = env.toX(p.lon), z = env.toZ(p.lat), d = Math.hypot(x - bus.motion[4], z - bus.motion[6]);
  // Estimated local service radius, exclude distant borrowed profiles.
  if (d < 50000) return { x, z, home:key === 'home', best:d, door:bus.doorAt };
}

// At a door opening only. Follow at most 24 already planned road edges,
// shared across riders. No graph search or guess at a turn not yet chosen.
function nextBusStop(bus) {
  let e = bus.edge, i = bus.kri;
  const route = bus.kro, seq = route?.seq;
  for (let k = 0; k < 24; k++) {
    if (seq && seq[i] === e) {
      i = i + 1 < seq.length ? i + 1 : route.loop | 0;
      e = seq[i];
    } else if (!k && bus.nf === e && bus.nx) e = bus.nx;
    else e = e.nbs?.[bus.krt];
    if (!e || e.dead || e === bus.edge) return;
    if (!(e.stopS > 0)) continue;
    if (e.pts?.length >= 4) return pointAt(e, e.stopS);
    return;
  }
}

// Estimated walking tradeoff. Stay for a stop that saves at least 20 m
// over the best stop so far. Without a known next stop (often in Seoul),
// require both actual progress and a heading towards the destination.
function leaveHere(g, bus, next) {
  if (g.door === bus.doorAt) return g.due;
  const m = bus.motion, dx = g.x - m[4], dz = g.z - m[6], d = Math.hypot(dx, dz), best = g.best;
  g.best = Math.min(best, d);
  g.door = bus.doorAt;
  g.due = next ? !(Math.hypot(g.x - next[0], g.z - next[1]) + 20 < g.best)
    : !(d + 20 < best && dx * m[7] + dz * m[8] > 60);
  return g.due;
}

// The nearest queue can be on the other side of the bus.
// Compare the actual door side, including stops on a median.
function doorSide(a, m) {
  return (a.z - m[6])*m[7] - (a.x - m[4])*m[8] >= FLANK + .3;
}

// Keep the opening and the short path to the pavement clear, including
// people who are staying at the stop for a different service.
function clearDoor(st, exit, ok, waiting, line) {
  if (!exit) { st.avoid = null; return; }
  if (st.avoid !== exit) {
    st.avoid = exit; st.side = 0; st.squeeze = false;
    // u runs along the bus. v starts at the outside of the step.
    // Probe only on arrival. Keep the order of spots on either side.
    const { x, z, tx, tz } = exit;
    const u = (st.x-x)*tx + (st.z-z)*tz, v = (st.z-z)*tx - (st.x-x)*tz;
    const edge = exit.depth < 1.45, sign = u < 0 ? -1 : 1;
    if (v < 3.24 && (edge || Math.abs(u) < (exit.front ? 1.75 : .82) || v < 1.14)) {
      const pass = edge && exit.front === (u >= 0);
      let along = Math.max(Math.abs(u), .78);
      for (const a of waiting) {
        const t = a.st;
        if (!t || t === st || a._rd !== 10 || !t.qk) continue;
        const du = sign*((t.qx-x)*tx + (t.qz-z)*tz);
        if (du < 0 || du >= Math.abs(u)) continue;
        along = Math.max(along, Math.max(du, .78) + (exit.front && !edge ? .8 : .66));
      }
      // Try the same side first. A second row must fit between the
      // waiting spots and the turn of the alighting passengers.
      const offsets = pass ? [exit.depth >= 1.05 ? .74 : .45, .45, .4, .35, v]
        : [Math.max(v, 1.15), 1.07, 1.02, .84, exit.depth > 2.58 ? 1.96 : .5, Math.max(v, .45)];
      for (const d of [along*sign, -sign*along]) {
        for (const side of offsets) {
          const px = x + tx*d - tz*side, pz = z + tz*d + tx*side;
          if (ok && !ok(px, pz, 1)) continue;
          if (nearLine(waiting, px, pz, true, st)) continue;
          if (!edge && line?.some(p => p?.st?.aside && (p.st.x-px)**2 + (p.st.z-pz)**2 < (side > 1.5 ? .76 : .36))) continue;
          st.side = [px, pz]; st.squeeze = pass && side > .65;
          break;
        }
        if (st.side) break;
      }
    }
  }
  if (st.side) [st.x, st.z] = st.side;
}

// Compare targets, not the distance left to walk to them.
function nearLine(line, x, z, waiting, skip) {
  if (line) for (const a of line) {
    if (!a?.st || a.st === skip || waiting && a._rd !== 10) continue;
    if ((a.st.x-x)**2 + (a.st.z-z)**2 < (waiting ? .32 : .56)) return true;
  }
  return false;
}

// Both sources of passengers use the same line. Reset it each tick
// before drawing from the street and then the shelter. A null space
// marks the previous passenger still tapping in.
function approachDoor(a, ag, door, queue, ok) {
  const s = a.st, m = ag.motion, line = queue.line;
  if (!s || a.ab) return;
  if (s.in) {
    climbIn(a, ag);
    if ((a.x-s.x)**2 + (a.z-s.z)**2 > .23) line.push(null);
    return;
  }
  s.kerb = m;
  // A wider landing can fit a second file beside the exit path.
  s.singleFile = !!(queue.tight || queue.wait && queue.exit.depth < 3.5);
  s.boarders = line;
  // At a shared door on a narrow kerb, keep the outside lane
  // clear for alighting. Do not veer across it to pass a waiter.
  s.obstacles = queue.waiters;
  const dx = a.x - door[0], dz = a.z - door[1], rank = line.length + (queue.wait ? 1 : 0);
  // Leave the row before turning along the kerb, clear of people
  // waiting for another service. The distances here are estimates.
  const side = dx*m[7] + dz*m[8], back = dz*m[7] - dx*m[8];
  if (queue.tight && queue.exit?.front && queue.wait && Math.abs(side) < 2.4) s.obstacles = null;
  // Keep the exit open even for people arriving from behind the bus.
  const e = queue.alighting;
  if (e && !e.front) {
    const u = (a.x-e.x)*e.tx + (a.z-e.z)*e.tz;
    if (s.aside || u < .79) {
      // Pick a place just once. Re-picking on every step can make two
      // people on the same side of the opening walk each other back.
      if (!s.aside) {
        s.aside = true;
        const sign = u < 0 ? -1 : 1, v = (a.z-e.z)*e.tx - (a.x-e.x)*e.tz;
        let d = Math.max(.73, Math.abs(u));
        // Reserve space for those already between us and the exit,
        // even when they follow us in the boarding order.
        if (u >= 0 && queue.people) for (const p of queue.people) {
          const w = (p.x-e.x)*e.tx + (p.z-e.z)*e.tz;
          if (p !== a && w >= 0 && w < u) d += .76;
        }
        // On a narrow strip, wait behind the cleared opening.
        if (e.depth < 1.45 && u < -.78) d = Math.max(d, 1.38);
        for (const p of line) if (p?.st) {
          const w = sign*((p.st.x-e.x)*e.tx + (p.st.z-e.z)*e.tz);
          if (w > 0 && Math.abs(w-d) < .75 && Math.abs((p.st.z-e.z)*e.tx - (p.st.x-e.x)*e.tz - v) < .67) d = w + .76;
        }
        const n = e.depth < 1.45 ? .34 : Math.min(v, e.depth - .58);
        const x = e.x + e.tx*d*sign - e.tz*n, z = e.z + e.tz*d*sign + e.tx*n;
        if (!ok || ok(x, z, 1)) { s.x = x; s.z = z; }
        else { s.x = a.x; s.z = a.z; }
        s.h = 0; s.behind = -1; s.yaw = Math.atan2(-dx, -dz);
      }
      line.push(a);
      return;
    }
  }
  const edgeFirst = a._rd === 11 || queue.tight && queue.exit?.front && queue.waiters?.length && side > 0;
  if (edgeFirst && back <= 0.012) s.atEdge = true;
  if (edgeFirst && !s.atEdge && Math.abs(side) > 0.56) {
    const x = door[0] + m[7]*side + (queue.tight ? m[8]*.05 : 0), z = door[1] + m[8]*side - (queue.tight ? m[7]*.05 : 0);
    if ((!ok || ok(x, z, 1)) && !line.some(p => p && (p.x-x)**2 + (p.z-z)**2 < 0.62)) {
      s.x = x; s.z = z; s.h = 0; s.behind = -1; s.yaw = Math.atan2(-dx, -dz);
      line.push(a);
      return;
    }
  }
  if (rank) {
    // The person just ahead can still be walking to their place.
    // Pause behind them without changing sides or stepping back.
    s.h = 0;
    // One person can approach from each side. Pick the nearest
    // shoulder and allow for the other one when the kerb is wide.
    let nearest = .64, next = .64, close, second;
    for (const p of line) if (p) {
      const vx = p.x - a.x, vz = p.z - a.z, gap = vx*vx + vz*vz;
      if (gap >= .64 || dx*vx + dz*vz >= 1.1) continue;
      if (gap < nearest) { next = nearest; second = close; nearest = gap; close = p; }
      else if (gap < next) { next = gap; second = p; }
    }
    // At the back of a shared landing there is no more room to
    // step away from the aisle. Follow the kerb only until clear.
    if (close && queue.wait && back > e.depth - .97 && Math.abs(side) < 1.6) {
      const step = side < 0 ? -.75 : .75;
      const x = a.x + m[7]*step, z = a.z + m[8]*step;
      if (!ok || ok(x, z, 1)) {
        s.x = x; s.z = z; s.behind = -1; s.yaw = Math.atan2(-dx, -dz);
        line.push(a);
        return;
      }
    }
    if (close) {
      const vx = close.x - a.x, vz = close.z - a.z;
      s.x = a.x; s.z = a.z; s.yaw = Math.atan2(-dx, -dz); s.behind = -1;
      // Make space if the person ahead turns across us.
      // On a narrow strip the pair cannot sidestep to pass.
      const length = Math.hypot(vx, vz), space = queue.tight || back > .2 ? .73 : .66;
      if (length > .01 && length < space) {
        const shift = 1 - space / length;
        let x = a.x + vx*shift, z = a.z + vz*shift;
        if (second && !queue.tight) {
          const ux = a.x-second.x, uz = a.z-second.z, d = Math.hypot(ux, uz);
          if (d > .01 && d < space) {
            const push = space/d - 1;
            x += ux*push; z += uz*push;
          }
        }
        const offEdge = (z-m[6])*m[7] - (x-m[4])*m[8] < 1.9;
        if (offEdge || !queue.tight && queue.wait && Math.abs(side) < .5 && back < 3.61) {
          const along = vx*m[7] + vz*m[8];
          const backUp = !queue.tight && offEdge && Math.abs(side) > 1.4;
          const n = along + ((backUp ? side < 0 : along > 0) ? -space : space);
          x = a.x + m[7]*n; z = a.z + m[8]*n;
        }
        if ((z-m[6])*m[7] - (x-m[4])*m[8] >= 1.9 && (!ok || ok(x, z, 1))) {
          s.x = x; s.z = z;
        }
      }
      line.push(a);
      return;
    }
    // Hold a chosen spot while people are still passing the queue.
    const hold = s.behind > 0 && e && !queue.tight;
    if (s.behind !== rank && !hold || !s.shelterKnown && queue.waiters) {
      s.shelterKnown = !!queue.waiters;
      const tight = s.singleFile, sign = side < 0 || tight && queue.wait && side < .58 ? -1 : 1;
      const d = Math.hypot(dx, dz), k = d ? Math.min(1, .89*rank/d) : 0;
      const rest = Math.max(.41, back*k);
      s.x = a.x; s.z = a.z;
      // Try the approach, one step further in and the narrow strip by
      // the kerb. Leave a longer gap opposite a shared exit.
      for (let j = 0; j < (rank+2)*3; j++) {
        const out = tight ? -0.03 : j%3 === 2 ? .01 : rest + .81*(j%3);
        const gap = queue.wait || out < .82 ? .85 : 0;
        const along = sign*(tight ? .83 + .8*j : Math.max(gap, Math.abs(side)*k) + .81*Math.floor(j/3));
        // Wait where we are if joining the line takes us past another
        // row on an otherwise open landing. The next spots are farther.
        if (tight && queue.wait && !queue.tight && Math.abs(side) > .8 &&
            back < e.depth - .95 && Math.abs(along) > Math.abs(side) + .72) break;
        if (!tight && !queue.wait && out*out + along*along > d*d + .94) continue;
        const x = door[0] - m[8]*out + m[7]*along, z = door[1] + m[7]*out + m[8]*along;
        if (e && !e.front && (x-e.x)*e.tx + (z-e.z)*e.tz < .78) continue;
        if (nearLine(line, x, z, false) || nearLine(queue.waiters, x, z, true) || ok && !ok(x, z, 1)) continue;
        s.x = x; s.z = z; s.yaw = Math.atan2(door[0]-x, door[1]-z);
        break;
      }
      s.behind = rank;
    }
  } else {
    if (s.behind) { s.x = door[0]; s.z = door[1]; s.yaw = Math.atan2(m[8], -m[7]); s.behind = 0; }
    // Line up with the step, then cross only with enough time before
    // the doors close. Stay visible on the kerb if the bus must go.
    s.h = 1;
    if (dx*dx + dz*dz < .24) {
      const out = (a.z-m[6])*m[7] - (a.x-m[4])*m[8];
      const needed = .72 + (out - .78) / (a.spd || RIDE_WALK);
      if (ag._dw - m[2] < .6 || m[2] < needed || Math.abs(side) > .16) s.h = 0;
    }
    climbIn(a, ag);
  }
  line.push(a);
}

// opt.seoul: Seoul city buses (edges without e.kr; npc.js outside the regions), same boarding and alighting at their stops
export function createBusRiders(opt = {}) {
  const calls = new Map(), pool = [], walkers = [];
  const stats = { calls: 0, board: 0, alight: 0, perCall: [] }, hw = homeward(stats);
  const save = saveRb, restore = restoreRb;
  // A shelter queue and a pavement queue feed the same vehicle. The
  // waiting area must not recycle a seated rider into its next queue.
  function board(bus, a, now) {
    save(a); a.ab = 1; a._rd = 3; a.st = a.buskLift = 0;
    pool.push({ a, t:now, bus, spawn:bus.spawnN, goal:rideGoal(a,bus,api.env) });
  }
  function nearby(bus, spawn, px, pz, agents) {
    return busInService(bus, spawn) &&
      Math.hypot(bus.motion[4] - px, bus.motion[6] - pz) < RIDE_NEAR && agents.includes(bus);
  }
  // Called only on a roster refresh. The boarding pavement may be
  // several tiles behind us. Keep the actual rider until the rear door,
  // then use the walker's own position, including the evening walk home.
  function travelers(px, pz, agents, keep) {
    for (const p of pool) if (nearby(p.bus, p.spawn, px, pz, agents)) keep(p.a);
    for (const [bus,c] of calls) {
      if (bus.doorAt !== c.door || !nearby(bus, c.spawn, px, pz, agents)) continue;
      for (const r of c.alight) if (!r.on) keep(r.a);
    }
    for (const list of [walkers, hw.L]) for (const {a} of list) {
      if (Math.hypot(a.x - px, a.z - pz) < RIDE_NEAR) keep(a);
    }
  }
  // Only a completed boarding can turn into a later alighting. Vehicles
  // reuse slots, and people finishing a walk also use the recovery pool.
  function passengers(ag, demand) {
    const riders = [], other = [];
    let next;
    for (const p of pool) {
      if (p.bus !== ag || p.spawn !== ag.spawnN) continue;
      if (!p.goal) other.push(p);
      else {
        if (next === undefined) next = nextBusStop(ag) || null;
        if (leaveHere(p.goal, ag, next) && riders.length < RIDE_MAX) riders.push(p);
      }
    }
    // Reserve the first door slots for scheduled exits, even on a quiet
    // service. The remaining demand can only take an unplanned rider.
    for (const p of other) { if (riders.length >= demand) break; riders.push(p); }
    for (const p of riders) pool.splice(pool.indexOf(p), 1);
    return riders;
  }
  function close(ag, c, now, live) {
    // 문이 닫힐 때 이미 발판에 오른 사람은 탄 것이다. 차 안에 남겨 두면 버스가 영영 출발하지 못한다
    for (const a of c.board) if (a._rd === 1 && !a.ab && a.st?.in && live.has(a)) { a.buskLift = 0; board(ag, a, now); c.nb++; stats.board++; api.onBoard?.(ag, a.npc); }
    for (const a of c.board) if (a._rd === 1) {
      if (!live.has(a) || a.ab) restore(a);
      else { a.st = 0; a.wt = a._rb ? a._rb.wt : 0; a._rb = null; a._rd = 0; }
    }
    for (const r of c.alight) if (!r.on) {
      if (live.has(r.a)) pool.push(r.passenger || { a:r.a, t:now, bus:ag, spawn:c.spawn });
      else restore(r.a);
    }
    stats.perCall.push([c.nb, c.na, c.near, c.q, c.qd]);
    if (stats.perCall.length > 200) stats.perCall.shift();
    calls.delete(ag);
  }
  // 버스가 들어오거나 떠날 때 연석 끝에 선 사람은 한 걸음 물러선다. 서로 밀려 차체 자리까지 나온 사람 때문에 버스가 서 버렸다
  function stepBack(dt, agents, crowd, ctx) {
    for (const ag of agents) {
      const m = ag.motion, e = ag.edge;
      if (!ag.isBus || !ag.active || !e || !e.kr !== !!opt.seoul || !(e.stopS > 0) || Math.abs(e.stopS - m[0]) > 14 || Math.hypot(m[4] - ctx.px, m[6] - ctx.pz) > RIDE_NEAR) continue;
      for (const a of crowd || []) {
        if (a.ab || a._rd === 1 || a._rd === 2 || a._rd === 11 || !(a.wt > 0) || Math.abs(a.x - m[4]) > 20 || Math.abs(a.z - m[6]) > 20) continue;
        const [lat, along] = onBus(ag, a.x, a.z), k = Math.min(1.99 - lat, .9 * dt);
        if (lat > -.4 && k > 0 && along > -7 && along < 18) { a.x -= m[8] * k; a.z += m[7] * k; }
      }
    }
  }
  function frame(dt, now, agents, crowd, ctx0) {
    if (agents.length === 0 && !calls.size && !pool.length && !walkers.length && !hw.L.length && !hw.Q.length) return;
    const ctx = withEnv(ctx0, api.env);
    const live = roster(crowd, api.env);
    stepBack(dt, agents, crowd, ctx);
    hw.cap = Math.max(2, Math.round((crowd?.length || 0) * HOME_CAP));
    // a borrowed citizen the npc manager dropped gets its own state back now (it is not drawn; if it comes back it is as it was)
    for (const L of [pool, walkers, hw.L]) for (let i = L.length - 1; i >= 0; i--) if (!live.has(L[i].a)) { restore(L[i].a); L.splice(i, 1); }
    for (const [ag,c] of calls) {
      if (!busInService(ag, c.spawn) || ag.doorAt !== c.door || !agents.includes(ag)) {
        close(ag,c,now,live);
        continue;
      }
      for (let i = c.board.length - 1; i >= 0; i--) {
        const a = c.board[i];
        if (!live.has(a)) { if (a._rd === 1) restore(a); c.board.splice(i,1); }
      }
      for (let i = c.alight.length - 1; i >= 0; i--) {
        const r = c.alight[i];
        if (!live.has(r.a)) { if (!r.on) restore(r.a); c.alight.splice(i,1); }
      }
    }
    for (const ag of agents) {
      const m = ag.motion, dw = ag.isBus && busInService(ag, ag.spawnN) && ag.edge && !ag.edge.kr === !!opt.seoul && m[2] > 0 && ag._dw > 0 && (calls.has(ag) || Math.hypot(m[4] - ctx.px, m[6] - ctx.pz) < RIDE_NEAR);
      let c = calls.get(ag);
      if (dw && !c) {
        const fx = m[7], fz = m[8], rx = -fz, rz = fx, h = (Math.imul((ag.slot | 0) + 1, 0x9e3779b1) ^ Math.imul((ag.edge.id | 0) + stats.calls * 131 + 7, 0x85ebca6b)) >>> 0;
        const door = doorPoint(ag, 0, 1.25 + RIDE_OUT), rear = doorPoint(ag, 1, 1.25 + .3), aisle = doorPoint(ag, 1, .75);
        const tight = api.env?.pavement && !api.env.pavement(door[0] + rx*.8, door[1] + rz*.8, 1);
        c = { t0: now, spawn: ag.spawnN, door: ag.doorAt, front: door, queue: { line: [], tight }, board: [], alight: [], nb: 0, na: 0, near: 0, q: 0, qd: -1 };
        // boarders: idle citizens near the front door, queue first, then nearest
        const near = (crowd || []).filter(a => !a.ab && !a.ch?.sky && !a.ch?.wy && !a.st && !(a.wt > 99 && a.activity !== 'commute_transit') && !a._rd && !walking(a) && doorSide(a, m) && Math.hypot(a.x - door[0], a.z - door[1]) < RIDE_R)
          .sort((a, b) => (b.activity === 'commute_transit') - (a.activity === 'commute_transit') || Math.hypot(a.x - door[0], a.z - door[1]) - Math.hypot(b.x - door[0], b.z - door[1]));
        c.near = near.length; c.q = near.filter(a => a.activity === 'commute_transit').length;
        for (const q of crowd || []) if (q.activity === 'commute_transit' && !q._rd && !walking(q)) { const d = Math.hypot(q.x - door[0], q.z - door[1]); if (c.qd < 0 || d < c.qd) c.qd = Math.round(d); }
        for (const a of near) {
          if (c.board.length >= RIDE_MAX) break;
          if (((h >>> 3) + Math.imul(a.hs0 | 0, 7)) % 10 >= 7) continue;
          save(a); a._rd = 1; a.st = { x: door[0], z: door[1], y: a.y, yaw: Math.atan2(-rx, -rz), s: 1, h: 1 }; a.wt = 20; c.board.push(a);
        }
        // the driver waits for the boarders: walk to the door (RIDE_WALK m/s, estimated) and about BOARD_S each to tap and step in
        //   (성명언 외 2014, 대한교통학회지 32(2): 9.75 s for 3.78 boarders a group); at most RIDE_HOLD s at a stop. The door clock (_dw) moves with it
        if (c.board.length) {
          let far = 0, step = 0;
          for (const a of c.board) {
            far = Math.max(far, Math.hypot(a.x - door[0], a.z - door[1]));
            step += Math.max(BOARD_S, 2.27 / (a.spd || RIDE_WALK));
          }
          const want = Math.min(RIDE_HOLD, far / RIDE_WALK + step + 1.8);
          if (want > m[2]) { ag._dw += want - m[2]; m[2] = want; c.hold = want; }
        }
        // Background demand is 0 to 3, on top of which a group can all reach their stop.
        // in the evening (homeShare) 1 to 3 riders step off, else 0 to 3
        const na = homeShare(ctx.h) > 0.4 ? 1 + (h >>> 11) % 3 : (h >>> 11) % 4;
        const exits = passengers(ag, na);
        c.queue.people = c.board;
        // Turn onto the pavement before a wall or fence on the far
        // side of a narrow stop. Probe once per stop.
        let landing = 2.2;
        const paved = api.env?.pavement;
        if (paved && (na || exits.length)) {
          for (const d of [2.2, 1.7, 1.35, 1.08, 1, .94, .77, .64, .54, .43]) {
            if (paved(rear[0] + rx*d, rear[1] + rz*d, 1)) { landing = d; break; }
          }
        }
        // Cross behind the queue before turning along a wide pavement.
        if ((na || exits.length) && landing === 2.2 && c.board.length && (!paved || paved(rear[0] + rx*3.2, rear[1] + rz*3.2, 1))) {
          landing = 3.2;
          if (oneDoor(ag) && (!paved || paved(rear[0] + rx*4.55, rear[1] + rz*4.55, 1))) landing = 4.55;
        }
        // Without a destination, walk away from a long line. Do not
        // change the direction to a home or a scheduled activity.
        const front = oneDoor(ag);
        const blocked = !front && c.board.some(p => (p.z - rear[1])*fx - (p.x - rear[0])*fz > landing - .7);
        // On a short landing at a shared door there is no room to
        // walk around the line. Turn away from its occupied side.
        const narrow = front && landing < .9;
        const forward = narrow
          ? !c.board.some(p => (p.x - rear[0])*fx + (p.z - rear[1])*fz > 0)
          : landing < 1.45 || blocked ? front : (h >>> 19) & 1;
        for (let k = 0; k < Math.max(na, exits.length); k++) {
          const passenger = exits[k], g = passenger?.goal;
          let a = passenger?.a;
          if (!a) a = backgroundWalker(crowd, ctx);
          if (!a) break;
          save(a); a._rd = 2; a.ab = 1; a.st = 0;
          const p1 = [rear[0] + rx * landing, rear[1] + rz * landing];
          // Clear the door but avoid overshooting a nearby entrance.
          const along = g ? (g.x - p1[0]) * fx + (g.z - p1[1]) * fz : forward ? 25 : -25;
          const step = (along < 0 ? -1 : 1) * Math.min(25, Math.max(3, Math.abs(along)));
          const p2 = [p1[0] + fx * step, p1[1] + fz * step];
          // A faster follower must leave a slower rider room for the turn.
          const prior = c.alight.at(-1);
          const extra = Math.max(0, landing - 2.2);
          const delay = prior && (3.22 + extra) / (prior.a.spd || RIDE_WALK) - (2 + extra) / (a.spd || RIDE_WALK);
          const at = prior ? prior.at + Math.max(1.4, delay) : now + 1;
          c.alight.push({ a, passenger, at, ahead: prior?.a, pts: [...aisle, p1[0], p1[1], p2[0], p2[1]] });
        }
        // The last passenger still has to walk out of the door.
        // The front stays open in parallel except on single-door buses.
        const end = c.alight.at(-1), queue = c.queue;
        if (end) {
          const distance = front ? Math.max(narrow ? 2.75 : 2.08, Math.min(3.58, landing + 1.1)) : 2.08;
          const clear = end.at + distance / (end.a.spd || RIDE_WALK);
          queue.exit = { x: rear[0], z: rear[1], tx: fx, tz: fz, depth: landing, front, until: clear + (front ? 1.75 : landing < 1.86 ? 1.52 : .42) };
          if (front) c.yieldTo = clear;
          let want = clear - now;
          if (c.board.length && c.yieldTo) {
            for (const a of c.board) want += Math.max(1.92, 2.3 / (a.spd || RIDE_WALK));
            want = Math.max(clear - now, Math.min(RIDE_HOLD, want + 1));
          }
          if (want > m[2]) { ag._dw += want - m[2]; m[2] = want; }
        }
        calls.set(ag, c); stats.calls++;
      }
      if (!c) continue;
      // the rear door: riders appear one by one and walk off
      for (const r of c.alight) if (dw && !r.on && now >= r.at) {
        const a = r.a; r.on = true; c.na++; stats.alight++;
        api.onAlight?.(ag, a.npc);
        Object.assign(a, { x: r.pts[0], z: r.pts[1], y: null, pts: r.pts, vi: 1, d: 1, _tv: -1, ab: 0, st: 0, wt: 0, buskLift: stepUp(.75), yaw: Math.atan2(r.pts[2] - r.pts[0], r.pts[3] - r.pts[1]) });
        a._rb.exitPath = r.pts; a._rb.exit = c.queue.exit; a._rb.ahead = r.ahead;
        // Up to 25 m along the pavement; some walk home instead (homeward above: the way from the pavement point clear of the door)
        const goal = r.passenger?.goal;
        walkers.push({ a, t:now, end:[r.pts[4], r.pts[5]], goal, bus:ag });
        if (!goal || goal.home) hw.want(a, ctx, (Math.imul(stats.alight, 2654435761) ^ Math.imul(Math.round(r.pts[2] * 4), 0x85ebca6b)) >>> 0, r.pts[2], r.pts[3], goal);
      }
      c.queue.line.length = 0;
      c.queue.wait = now < c.yieldTo ? c.yieldTo - now : 0;
      c.queue.alighting = c.queue.exit && now < c.queue.exit.until ? c.queue.exit : null;
      for (const a of c.board) if (a._rd === 1 && !a.ab) approachDoor(a, ag, c.front, c.queue, api.env?.pavement);
      // A line that has to go round a shelter can take longer than
      // the initial estimate. Keep the original limit and door clock.
      if (dw && c.queue.line.length && m[2] < 2.85 && ag._dw < RIDE_HOLD) {
        const add = Math.min(2.85 - m[2], RIDE_HOLD - ag._dw);
        ag._dw += add; m[2] += add; m[3] = Math.max(m[3], m[2] + 4);
      }
      for (const a of c.board) if (a._rd === 1 && a.ab) {
        board(ag,a,now); c.nb++; stats.board++;
        api.onBoard?.(ag, a.npc);
      }
      if (!dw) close(ag,c,now,live);
    }
    hw.frame(now, ctx, pool, walkers);
    for (let i = walkers.length - 1; i >= 0; i--) {
      const w = walkers[i], a = w.a;
      if (w.bus) { a.buskLift = stepUp(onBus(w.bus, a.x, a.z)[0]); if (!a.buskLift) w.bus = null; } // 뒷문 발판을 내려선다
      if (now - w.t <= 40) {
        if (w.linked) continue;
        if (Math.hypot(a.x - w.end[0], a.z - w.end[1]) >= .8) {
          // Step clear of the bus first. Take the sidewalk while it
          // is still beside the stop, before a bend or driveway. Give
          // a specialised walk home precedence over this local join.
          if (w.goal && !w.tried && a.vi === 2) {
            w.tried = true;
            if (!hw.Q.some(q => q.a === a)) w.linked = api.env.joinWalk?.(a,w.goal);
          }
          continue;
        }
      }
      // If there was no connection at the kerb, try once at the end
      // of the short walk. Never hide a planned arrival on camera.
      if (w.goal && !ctx.unseen(a.x, a.z)) {
        if (!w.linked && !w.waiting) {
          w.linked = api.env.joinWalk?.(a,w.goal);
          w.waiting = !w.linked;
        }
        if (w.waiting) a.wt = Math.max(a.wt || 0, 1);
        continue;
      }
      a.ab = 1; a._rd = 3; walkers.splice(i, 1); pool.push({ a, t: now });
    }
    // A passenger on a nearby bus can still step off after a long red
    // light. Recover unseen actors once the vehicle leaves the detail area.
    for (let i = pool.length - 1; i >= 0; i--) {
      const p = pool[i], r = p.a._rb, bus = p.bus;
      if (now - p.t <= 30) continue;
      if (nearby(bus,p.spawn,ctx.px,ctx.pz,agents)) continue;
      if (!r || ctx.unseen(r.x, r.z)) { restore(p.a); pool.splice(i, 1); }
    }
  }
  const api = { frame, board, travelers, doorLine: ag => calls.get(ag)?.queue, stats, env: null, get pending() { return calls.size; }, get pool() { return pool.length; }, get walking() { return walkers.length; }, get homing() { return hw.L.length + hw.Q.length; }, get homers() { return hw.L; } };
  return api;
}

// [BLDG-B] Regional metro entrances (public/props-ext/metro-entrances.js puts each stair mouth on scene.userData.mx): citizens come up
// out of the stairs and walk off, and others walk to the mouth and go down (a passer-by within 12 m first). Same borrowing as the bus riders: the people coming up are
// crowd walkers out of view (or ones that went down earlier) and everyone gets its own place back later, so crowds do not drain.
// Rate per entrance, for the 4 entrances nearest the player within 150 m (the people borrowed are few, so they go where the player is): METRO_PEAK people a minute each way at the busiest hour, shaped by the departure curve
// (pedDensity, PED_SHARE above), at full rate only in the weekday commute hours 7 to 9 and 17:30 to 19:30 and x METRO_OFF (0.45) otherwise:
// metro trips are mostly commutes, so the metro is far quieter at noon than the street is. Estimated (no regional ridership data).
export const METRO_PEAK = 3, METRO_OFF = 0.45, METRO_NEAR = 150, METRO_MAX = 4;
// 서울 지하철 출입구(app-ext/subway.js scene.userData.mxSeoul): 서울교통공사 1~8호선 2025 하루 평균 수송 669만 2천 명(한국경제 2026-03-10),
//   약 275역, 이 저장소 역 자료의 역당 출구 5.88개 -> 출구당 하루 약 4,100명이 내려감. 위 지방 비율로는 출구당 1,176명이라 SEOUL_METRO_K배.
//   수송 인원에 환승이 들어 있어 개찰구로 드나드는 사람은 이보다 적음(약 0.85로 줄임, 추정)
export const SEOUL_METRO_K = 3;
// 서울 평일 막차는 0시 30분 무렵(app-ext/subway.js metroSchedule): 들어가는 사람은 그때까지, 나오는 사람은 45분 더(지방 METRO_HOURS와 같은 틈)
export const SEOUL_METRO_LATE = { down: 24.5, up: 25.25 };
// 날씨: 서울교통공사 2025년 승차 분석(2026-06 보도) 비 오는 날(하루 10 mm 이상) 평일 -3.5%, 주말 -5.6%; 폭염(6~9월 최고 33도 이상)
// 평일 -3.5%, 주말 -5.4%. 비는 날씨 모드 rain, 폭염은 실황 기온에서 그날 최고를 어림(일교차 반폭 4.2도, weather.js DIURNAL과 같음, 추정).
// 서울 자료를 지방 도시철도에 그대로 씀(추정)
// 눈: 서울 대중교통 카드 자료(2016~17) 폭설 날 대중교통 이용 평상시보다 약 9.9% 늘어남(차를 두고 나옴, 대한토목학회논문집 39(6) 2019). 날씨 모드 snow면
//   평일, 주말 같은 값(추정). 한파는 그 연구에서 유의하지 않아 넣지 않음
// 미세먼지 비상저감조치 날(weather liveData.planDay가 오늘, 요일을 고정한 점검은 __game.dustPlan): 서울시 2019-03 발령 주 대중교통 승객 평일 -0.4%,
//   주말 -8.6%(내손안에서울 2019-04-03, 나들이를 줄임). 지방 도시철도도 같은 비(추정)
export const METRO_WX = { rain: [.965, .944], heat: [.965, .946], hot: 33, snow: [1.099, 1.099], plan: [.996, .914] };
export function metroWx(wkEnd, h, W = globalThis.__game?.weather, mon = new Date(Date.now() + 9 * 36e5).getUTCMonth() + 1) { // 달은 한국 시각(브라우저 시간대 아님)
  const i = wkEnd ? 1 : 0, L = W?.liveData;
  let f = W?.mode === 'rain' ? METRO_WX.rain[i] : W?.mode === 'snow' ? METRO_WX.snow[i] : 1;
  const g = globalThis.__game; if (g?.weekday != null ? g.dustPlan : L?.planDay && L.planDay === new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10)) f *= METRO_WX.plan[i];
  if ((W?.liveOn || W?.climOn) && mon >= 6 && mon <= 9 && Number.isFinite(L?.tempC)) { // 실황, 또는 실황이 없을 때 평년 날씨(climOn, 날마다 치우침 포함) 기온
    const hi = L.tempC + 4.2 - 4.2 * Math.cos(((h - 15) / 24) * 2 * Math.PI);
    if (hi >= METRO_WX.hot) f *= METRO_WX.heat[i];
  }
  return f;
}
// 행사(야구, 축구, 실내 경기, 축제, 해수욕장, 대학 축제 등 news.js 소식의 crowd)가 열리는 곳 가까운 출입구는 그 시간 동안 드나드는 사람이
// 행사 인파 배율만큼 늘어난다(경기 앞뒤로 역이 붐빔, 배율은 소식의 보행 인파 배율을 그대로 씀, 추정). 도시 전체 배율(e.city)은 빼고, 위 METRO_EV 캡
export const METRO_EV = 3;
export const evCrowd = (x, z, N = globalThis.__game?.news) => { const v = N?.crowd?.(x, z, 1); return Number.isFinite(v) ? Math.min(METRO_EV, Math.max(1, v)) : 1; };
export const metroEvent = (m, N) => evCrowd(m.mx, m.mz, N);
export const metroRate = (h, wkEnd) => METRO_PEAK * pedDensity(h) * (!wkEnd && ((h >= 7 && h < 9) || (h >= 17.5 && h < 19.5)) ? 1 : METRO_OFF);
// [BLDG-B] the way up in the evening: on weekdays people keep coming home after the commute peak, so up to METRO_EVE (21:30) the way
// up keeps the full rate (the way down stays metroRate); estimated
export const METRO_EVE = 21.5;
export const metroUpRate = (h, wkEnd) => (!wkEnd && h >= 17.5 && h < METRO_EVE ? METRO_PEAK * pedDensity(h) : metroRate(h, wkEnd));
// 운행 시간: 지방 도시철도(부산, 대구, 대전, 광주)는 첫차가 5시대, 막차가 0시 무렵 출발이라 그 사이에만 사람이 드나든다. 내려가는 사람은
// 5:15(첫차 기다림)부터 막차 출발 0:00까지, 올라오는 사람은 첫 열차가 닿는 5:35부터 막차가 닿는 0:45까지. 도시, 노선마다 몇십 분
// 다름(일반적인 운행 시간을 어림한 추정). 그 밖에는 출입구가 닫혀(셔터) 아무도 드나들지 않음
export const METRO_HOURS = { down: [5.25, 24], up: [5.6, 24.75] };
export const metroOpen = (h, way, late = 0, H = METRO_HOURS) => { if (!Number.isFinite(h)) return 1; const [a, b] = H[way], x = h < 3 ? h + 24 : h; return x >= a && x < Math.max(b, late) ? 1 : 0; };
const openIn = metroOpen; // createMetroFlow binds a station's own hours under the same name
// Seoul exits come up in waves: a train empties at the platform and its passengers reach the street some 35 s later (stairs and
// gates), most within the first minute. Headways follow app-ext/subway.js metroSchedule (3 min at the weekday peaks, 5.5 off
// peak, 7 weekends, 8 to 9 late). Two trains (one each way) per station, phases hashed from a 400 m cell so the exits of one
// station mostly share them; a quarter of the people coming up is steady (transfers, slow walkers). Shape and delay estimated.
export const PULSE = { delay: 35, span: 60, steady: .25 };
export const seoulHeadway = (h, wkEnd) => { const x = ((h % 24) + 24) % 24; if (!wkEnd && ((x >= 7.5 && x < 9) || (x >= 18 && x < 20))) return 3; if (x < 7 || x >= 22.5) return wkEnd ? 9 : 8; return wkEnd ? 7 : 5.5; };
export function metroPulse(m, now, h, wkEnd, hw) { // hw: this station's own minutes between trains (provincial lines)
  const H = (hw || seoulHeadway(h, wkEnd)) * 60, hk = (Math.imul(Math.floor(m.mx / 400), 0x9e3779b1) ^ Math.imul(Math.floor(m.mz / 400), 0x85ebca6b)) >>> 0, pk = 2 * H / PULSE.span;
  let f = 0;
  for (let s = 0; s < 2; s++) { const ph = ((hk >>> (s * 11)) & 2047) / 2048 * H, age = ((now + ph) % H + H) % H - PULSE.delay; if (age >= 0 && age < PULSE.span) f += pk * (1 - age / PULSE.span); }
  return PULSE.steady + (1 - PULSE.steady) * f / 2;
}
// Seoul stations by hour (public/data/seoul-metro-hours.json: Seoul Open Data OA-12252, card taps per station and hour, a month's daily
// mean, lines 1 to 9). Each station keeps the people the model gives it over the day (the generic rate above x 24 hours, both ways),
// but they come and go by the station's own hours and direction: at an office district such as Gangnam about 5 alight for 1 who
// boards at 08:00 and the other way round at 18:00, at a home district such as Sillim the opposite. The source mixes weekdays and
// weekends; on a weekend only the station's busy hours count, not the direction (estimated). Stations missing from the table
// (other operators' lines) keep the generic rate. stationHourF(name, h, wkEnd, way) -> factor on the generic rate, way 0 up, 1 down.
let MH = null;
const mhDay = [0, 0];
export function setMetroHours(st) { MH = st || null; mhDay[0] = mhDay[1] = 0; }
function mhModelDay(wkEnd) { // the generic rate summed over the 24 hours, both ways, as the gates open (Seoul hours)
  const i = wkEnd ? 1 : 0; if (mhDay[i]) return mhDay[i];
  let t = 0; for (let k = 0; k < 24; k++) { const h = k + .5; t += metroUpRate(h, wkEnd) * metroOpen(h, 'up', SEOUL_METRO_LATE.up) + metroRate(h, wkEnd) * metroOpen(h, 'down', SEOUL_METRO_LATE.down); }
  return (mhDay[i] = t);
}
const mhAt = (a, h) => { const x = (((h - .5) % 24) + 24) % 24, k = Math.floor(x), f = x - k; return a[k] * (1 - f) + a[(k + 1) % 24] * f; };
export function stationHourF(name, h, wkEnd, way) {
  const v = name && MH?.[name]; if (!v || !Number.isFinite(h)) return 1;
  const tot = v._t ??= v[0].reduce((a, b) => a + b, 0) + v[1].reduce((a, b) => a + b, 0); if (!(tot > 0)) return 1;
  const real = wkEnd ? (mhAt(v[0], h) + mhAt(v[1], h)) / 2 : mhAt(v[way ? 0 : 1], h), model = way ? metroRate(h, wkEnd) : metroUpRate(h, wkEnd);
  if (!(model > 1e-6)) return 1;
  return Math.min(4, mhModelDay(wkEnd) * real / tot / model);
}

// opt.rate(m, ctx) -> [up, down] people a minute for one entrance (station doors after a train, createStationFlow below); default metroRate
export function createMetroFlow(opt = {}) {
  const closest = nearestStops(METRO_MAX, METRO_NEAR, true);
  const acc = new Map(), pool = [], walkers = [], downs = [];
  const stats = { up: 0, down: 0, entrances: 0 }, hw = homeward(stats);
  function frame(dt, now, mx, crowd, ctx0) {
    // An unloaded entrance can still have passengers coming or going. Drain them first.
    const near = closest(mx, ctx0?.px, ctx0?.pz);
    if (!near.length && !pool.length && !walkers.length && !downs.length && !hw.L.length && !hw.Q.length) { stats.entrances = 0; return; }
    const ctx = withEnv(ctx0, api.env), live = roster(crowd, api.env);
    hw.cap = Math.max(2, Math.round((crowd?.length || 0) * HOME_CAP));
    for (const L of [pool, walkers, downs, hw.L]) for (let i = L.length - 1; i >= 0; i--) if (!live.has(L[i].a)) { restoreRb(L[i].a); L.splice(i, 1); }
    // api.times (provincial lines, journey/metro-times.js entranceFlow): the real hours and mean headway of the nearest station
    // (urban rail standard data) instead of METRO_HOURS and a steady stream; null until its table is in, or for an unknown station
    const real = api.times && near.length && api.times(near.find(m => m.city) || near[0], ctx.h) || null, HR = real?.hours, wave = opt.pulse || real?.headway, metroOpen = HR ? (h, w, late) => openIn(h, w, late, HR) : openIn;
    const wx = metroWx(ctx.wkEnd, ctx.h), lt = w => Math.max(nyeMetro(), opt.late && !ctx.wkEnd ? opt.late[w] : 0), r0 = metroRate(ctx.h, ctx.wkEnd) * wx * metroOpen(ctx.h, 'down', lt('down')) / 60, rU = metroUpRate(ctx.h, ctx.wkEnd) * wx * metroOpen(ctx.h, 'up', lt('up')) / 60;
    let n = 0;
    for (const m of near) {
      n++;
      const k = m.x.toFixed(1) + ',' + m.z.toFixed(1), fx = -Math.sin(m.yaw), fz = -Math.cos(m.yaw);
      const hk = (Math.imul(Math.round(m.x * 10), 0x9e3779b1) ^ Math.imul(Math.round(m.z * 10), 0x85ebca6b)) >>> 0;
      // start phases hashed from the place (reproducible), each way in [0, 1)
      let t = acc.get(k);
      if (!t) {
        t = [(hk & 1023) / 1024, ((hk >>> 10) & 1023) / 1024];
        acc.set(k, t);
      }
      const rate = opt.rate?.(m, ctx);
      for (let i = 0; i < 2; i++) {
        t[i] += (rate ? rate[i] / 60 : (i ? r0 : rU * (wave ? metroPulse(m, now, ctx.h, ctx.wkEnd, real?.headway) : 1)) * metroEvent(m) * (opt.k || 1) * (opt.real ? stationHourF(m.s, ctx.h, ctx.wkEnd, i) : 1)) * dt;
      }
      // up: from 1.2 m inside the canopy (top of the stairs) out of the mouth, then 12 to 18 m along the pavement
      if (t[0] >= 1) {
        t[0] -= 1;
        let a = pool.shift()?.a;
        if (!a) a = backgroundWalker(crowd, ctx);
        // a train wave can outrun the people free to borrow: keep up to 4 waiting for the next free one (Seoul pulse only)
        if (!a && wave) t[0] = Math.min(t[0] + 1, 4);
        if (a) {
          saveRb(a);
          const h = (stats.up * 2654435761) >>> 0, L = 12 + (h % 7), x0 = m.mx + fx * -1.2, z0 = m.mz + fz * -1.2, x1 = m.mx + fx * 3, z1 = m.mz + fz * 3;
          const pts = [x0, z0, x1, z1, x1 + fx * L, z1 + fz * L];
          Object.assign(a, { x: x0, z: z0, y: null, pts, vi: 1, d: 1, _tv: -1, ab: 0, st: 0, wt: 0, _rd: 4, yaw: m.yaw + Math.PI });
          // L m straight on; some walk home instead (homeward above: the way from the mouth, 3 m out, on the pavement)
          walkers.push({ a, t: now, end: [pts[4], pts[5]] });
          if (!opt.rate) hw.want(a, ctx, (Math.imul(stats.up + 1, 2246822519) ^ Math.imul(Math.round(m.mz * 4), 0x9e3779b1)) >>> 0, x1, z1);
          stats.up++;
        }
      }
      // down: an idle passer-by within 12 m walks into the mouth (hidden 1 m inside, at the top of the stairs); with none, a borrowed
      // citizen starts 12 to 18 m out on the pavement where nobody sees it appear and walks in
      if (t[1] >= 1) {
        let a = nearestIdle(crowd, m.mx, m.mz, 12);
        const h = (stats.down * 2246822519 + 7) >>> 0, L = 12 + (h % 7), sx = m.mx + fx * (3 + L), sz = m.mz + fz * (3 + L);
        if (!a && ctx.unseen(sx, sz)) {
          a = pool.shift()?.a || backgroundWalker(crowd, ctx);
          if (a) { saveRb(a); Object.assign(a, { x: sx, z: sz, y: null, ab: 0, wt: 0, _tv: -1, yaw: m.yaw }); }
        }
        if (a) { t[1] -= 1; saveRb(a); a._rd = 5; a.st = { x: m.mx - fx * 1, z: m.mz - fz * 1, y: m.y, yaw: m.yaw, s: 1, h: 1 }; a.wt = 25; downs.push({ a, t: now }); }
        else t[1] = Math.min(t[1], 1.5);
      }
    }
    near.length = 0;
    stats.entrances = n;
    for (let i = downs.length - 1; i >= 0; i--) { const d = downs[i], a = d.a; if (a.ab) { stats.down++; downs.splice(i, 1); pool.push({ a, t: now }); } else if (now - d.t > 25) { a.st = 0; a.wt = a._rb ? a._rb.wt : 0; a._rb = null; a._rd = 0; downs.splice(i, 1); } }
    // the ways home (homeward above); the other people come up are hidden at the end of their walk or after 40 s
    hw.frame(now, ctx, pool, walkers);
    for (let i = walkers.length - 1; i >= 0; i--) { const w = walkers[i], a = w.a; if (Math.hypot(a.x - w.end[0], a.z - w.end[1]) < 0.8 || now - w.t > 40) { a.ab = 1; walkers.splice(i, 1); pool.push({ a, t: now }); } }
    for (let i = pool.length - 1; i >= 0; i--) { const p = pool[i], b = p.a._rb; if (now - p.t > 30 && (!b || ctx.unseen(b.x, b.z))) { restoreRb(p.a); pool.splice(i, 1); } }
  }
  const api = { frame, stats, env: null, times: null, get pool() { return pool.length; }, get walking() { return walkers.length + downs.length; }, get homing() { return hw.L.length + hw.Q.length; }, get homers() { return hw.L; } };
  return api;
}


// [BLDG-B] Regional KTX stations (public/props-ext/ktx-stations.js puts each station door on scene.userData.kx, with the trains that
// arrived): the metro flow at station doors, with its rate from the trains. Per door, people a minute:
//  out: STN_UP x the departure curve, plus each arrival's passengers (n, shared by the station's doors) released over STN_SPAN s,
//       most at once and tapering off (triangle);
//  in:  STN_DOWN x the departure curve (people coming for their train).
// The clock is performance.now() in seconds, the one ktx-stations.js stamps arrivals with. Estimated (no ridership data).
export const STN_UP = 0.6, STN_DOWN = 1.6, STN_SPAN = 180;
export function stationRate(m, h, now) {
  let up = STN_UP * pedDensity(h);
  for (const [t, n] of m.arr || []) { const age = now - t; if (age >= 0 && age < STN_SPAN) up += (n / (m.nd || 1)) * (2 / STN_SPAN) * (1 - age / STN_SPAN) * 60; }
  return [up, STN_DOWN * pedDensity(h)];
}
export function createStationFlow() {
  return createMetroFlow({ rate: (m, ctx) => stationRate(m, ctx.h, ctx.now ?? performance.now() / 1e3) });
}

// [BLDG-B] Regional intercity bus terminals (traffic-ext/terminals.js puts each bay on scene.userData.tb: door point on the pavement,
// travel direction, the coach standing there with left = seconds to its departure slot, arr = seconds since it came in). For the 2 bays
// nearest the player within TERM_NEAR:
//  queue: a line along the pavement from the bay door point, 0.9 m apart (ahead or behind, up to 1.4 m out: the longest run on the
//         pavement), people facing its front. 2 to 4 wait at any time in service
//         (later coaches); while a coach stands it fills to TERM_QMAX, one more every 2.5 s (else every 8 s). Joiners are idle passers-by
//         within 30 m, or citizens borrowed out of view starting 20 m back on the pavement where nobody sees them appear;
//  board: from TERM_BOARD s before the departure slot, the queue front walks to the coach door one every 1.6 s and gets on (hidden);
//         the rest move up; the coach leaves on its slot with whoever is aboard;
//  alight: when a coach comes in, 4 to 10 people step out of its door one every 1.3 s from 2 s and walk 25 m along the pavement.
// Same borrowing as the bus riders (saveRb / restoreRb), so crowds do not drain. Estimated behaviour (no ridership data).
export const TERM_NEAR = 170, TERM_MAX = 2, TERM_QMAX = 10, TERM_BOARD = 18, TERM_GAP = 0.9, TERM_HOLD = 150;
export function createTerminalFlow() {
  const closest = nearestStops(TERM_MAX, TERM_NEAR);
  // A call survives a road replan at the same bay, but not reuse of the
  // fleet slot. Weak keys don't retain streamed edges after departure.
  const Q = new Map(), pool = [], walkers = [], seenArr = new WeakSet();
  const stats = { bays: 0, joined: 0, boarded: 0, alighted: 0, maxQueue: 0, departures: [] };
  const currentCall = b => {
    const c = b.coach;
    return c && c.ag.active && c.ag.edge === b.e && c.ag.spawnN === c.n && !b.e.dead ? c : null;
  };
  function frame(dt, now, tb, crowd, ctx) {
    if (!tb?.length && !Q.size && !pool.length && !walkers.length) return;
    const live = roster(crowd, ctx);
    // (an alighting walker has no citizen until its turn: a null a is kept)
    for (const L of [pool, walkers]) for (let i = L.length - 1; i >= 0; i--) if (L[i].a && !live.has(L[i].a)) { restoreRb(L[i].a); L.splice(i, 1); }
    for (const q of Q.values()) for (let i = q.line.length - 1; i >= 0; i--) if (!live.has(q.line[i])) { restoreRb(q.line[i]); q.line.splice(i, 1); }
    const near = closest(tb, ctx.px, ctx.pz);
    // a bay out of range gives its queue back
    for (const [b, q] of Q) if (!near.includes(b)) { for (const a of q.line) restoreRb(a); Q.delete(b); }
    stats.bays = near.length;
    for (const b of near) {
      let q = Q.get(b);
      if (!q) {
        // slots along the pavement from the door point: the longest run on the pavement of the lines ahead or behind, at 0 to 1.4 m out
        let slots = [];
        for (const dir of [1, -1]) for (const off of [0, 0.7, -0.7, 1.4]) {
          const run = [];
          for (let k = 0; k < TERM_QMAX; k++) { const x = b.x + b.fx * TERM_GAP * k * dir + b.rx * off, z = b.z + b.fz * TERM_GAP * k * dir + b.rz * off; if (ctx.ok && !ctx.ok(x, z)) break; run.push([x, z]); }
          if (run.length > slots.length) slots = run;
          if (slots.length >= TERM_QMAX) break;
        }
        const qd = slots.length > 1 ? Math.sign((slots[1][0] - slots[0][0]) * b.fx + (slots[1][1] - slots[0][1]) * b.fz) || 1 : 1;
        const hk = (Math.imul(Math.round(b.x), 0x9e3779b1) ^ Math.imul(Math.round(b.z), 0x85ebca6b)) >>> 0;
        Q.set(b, q = { slots, qd, line: [], t: 0, bt: 0, base: 2 + hk % 3, hk });
      }
      const call = currentCall(b);
      const coach = call && b.left >= 0;
      const yaw = Math.atan2(-b.fx * q.qd, -b.fz * q.qd), cap = Math.min(q.slots.length, coach ? TERM_QMAX : q.base);
      // Finish the old door movement before dispatching anyone else. Two
      // successive arrivals may have no empty frame between their stands.
      for (let i = q.line.length - 1; i >= 0; i--) {
        const a = q.line[i];
        if (a._rd !== 7) continue;
        if (a.ab) {
          q.line.splice(i, 1);
          stats.boarded++;
          q.boarded++;
          pool.push({ a, t: now });
        } else if (q.call !== call || !coach || !b.takes) {
          a._rd = 6;
        }
      }
      if (q.call !== call) {
        if (q.call?.departed) {
          stats.departures.push(q.boarded);
          if (stats.departures.length > 100) stats.departures.shift();
        }
        q.call = call;
        q.boarded = 0;
        q.bt = 1.6;
      }
      if (b.closing && q.line.length) {
        for (const a of q.line) restoreRb(a);
        q.line.length = 0;
      }
      // join
      q.t += dt;
      if (!b.closing && q.line.length < cap && q.t >= (coach ? 2.5 : 8)) {
        q.t = 0;
        let a = nearestIdle(crowd, b.x, b.z, 30);
        const sx = b.x - b.fx * 20, sz = b.z - b.fz * 20;
        if (!a && ctx.unseen(sx, sz)) {
          a = pool.shift()?.a || backgroundWalker(crowd, ctx);
          if (a) { saveRb(a); Object.assign(a, { x: sx, z: sz, y: null, ab: 0, wt: 0, _tv: -1, yaw }); }
        }
        if (a) { saveRb(a); a._rd = 6; q.line.push(a); stats.joined++; }
      }
      // board: the front walks to the coach door from TERM_BOARD s before the slot, one every 1.6 s
      const door = b.dx === b.dx ? [b.dx, b.dz] : [b.x, b.z];
      if (coach && b.takes !== false && b.left < TERM_BOARD && b.arr > 3) {
        q.bt += dt;
        const a = q.bt >= 1.6 && q.line.find(v => v._rd === 6);
        if (a) { q.bt = 0; a._rd = 7; a.st = { x: door[0], z: door[1], y: a.y, yaw: Math.atan2(-b.rx, -b.rz), s: 1, h: 1 }; a.wt = 20; }
      } else q.bt = 1.6;
      // everyone else stands in their slot (moves up as the front leaves)
      let k = 0;
      for (const a of q.line) { if (a._rd !== 6) continue; const [x, z] = q.slots[Math.min(k++, q.slots.length - 1)]; a.st = { x, z, y: a.y, yaw, s: 1 }; a.wt = 60; }
      stats.maxQueue = Math.max(stats.maxQueue, q.line.length);
      // Time the exits from the actual arrival. Walking up to a coach
      // about to leave must not replay the whole arrival from the start.
      if (coach && b.drops !== false && b.arr >= 0 && !seenArr.has(call)) {
        seenArr.add(call);
        const key = Math.round(now - b.arr);
        const n = 4 + ((q.hk + key * 7) >>> 0) % 7;
        for (let i = 0; i < n; i++) {
          const delay = 2 + 1.3 * i - b.arr;
          if (delay >= 0 && delay < b.left) walkers.push({ b, call, at: now + delay, a: null });
        }
      }
    }
    // the alighting people: appear at the door, step onto the pavement and walk 25 m back along it
    for (let i = walkers.length - 1; i >= 0; i--) {
      const w = walkers[i];
      if (!w.a) {
        const b = w.b;
        if (!near.includes(b) || currentCall(b) !== w.call || b.drops === false) { walkers.splice(i, 1); continue; }
        if (now < w.at) continue;
        const a = pool.shift()?.a || backgroundWalker(crowd, ctx);
        if (!a) { walkers.splice(i, 1); continue; }
        saveRb(a);
        const x0 = b.dx === b.dx ? b.dx : b.x, z0 = b.dz === b.dz ? b.dz : b.z;
        const x1 = x0 + b.rx * 2.5, z1 = z0 + b.rz * 2.5, x2 = x1 - b.fx * 25, z2 = z1 - b.fz * 25;
        Object.assign(a, { x: x0, z: z0, y: null, pts: [x0, z0, x1, z1, x2, z2], vi: 1, d: 1, _tv: -1, ab: 0, st: 0, wt: 0, _rd: 8, yaw: Math.atan2(b.rx, b.rz) });
        w.b = w.call = null;
        w.a = a; w.t = now; w.end = [x2, z2]; stats.alighted++;
        continue;
      }
      const a = w.a;
      if (Math.hypot(a.x - w.end[0], a.z - w.end[1]) < 0.8 || now - w.t > 40) { a.ab = 1; walkers.splice(i, 1); pool.push({ a, t: now }); }
    }
    near.length = 0;
    // boarders are kept 150 s (not 30 s as the bus riders): the next coach in brings people off, out of this pool first
    for (let i = pool.length - 1; i >= 0; i--) { const p = pool[i], r = p.a._rb; if (now - p.t > TERM_HOLD && (!r || ctx.unseen(r.x, r.z))) { restoreRb(p.a); pool.splice(i, 1); } }
  }
  // The manager uses walking to decide whether to send a cleanup frame.
  // Pending door departures need that frame even before an actor is cast.
  return { frame, stats, get queues() { return [...Q.values()].map(q => q.line.length); }, get places() { return [...Q.values()].map(q => q.slots.length); }, get pool() { return pool.length; }, get walking() { return walkers.length + [...Q.values()].reduce((s, q) => s + q.line.length, 0); } };
}

// [BLDG-B] Waiting at regional bus shelters. The city shelters (src/props/bus-stops.js fitFixedStops: scene.userData.xsP, the fitted
// centre and road direction) and the compact shelters and sign poles where the city shelter did not fit (scene.userData.xsK) had no one
// waiting: a bus took on only passers-by within 14 m of its door (createBusRiders), so most calls took nobody on. For the WAIT_SH
// shelters nearest the player within WAIT_NEAR:
//  wait: waitTarget(h) people stand under the shelter (1.6 m apart along it, facing the road; by the pole for a pole-only stop):
//        WAIT_PEAK x the walking-crowd curve (pedDensity) x 0.6 to 1.4 by shelter, at most WAIT_MAX. One joins every 5 to 9 s: an idle
//        passer-by within 35 m walks over, else a citizen borrowed out of view appears 18 m along the pavement and walks in;
//  board: a regional bus standing with its front door within WAIT_DOOR of the shelter takes its riders: each waiter rides one of the
//        stop's routes (2 in 3 take this bus, by person and bus), and walks to the door one every 1.1 s while 2 s of the stop remain;
//        the bus holds its doors up to WAIT_HOLDBUS s for anyone still walking up; whoever is still out then goes back under the shelter;
//  give up: a waiter left WAIT_LONG s walks off 25 m along the pavement.
// Same borrowing as the bus riders (saveRb / restoreRb). Estimated behaviour (no ridership or stop-level demand data).
export const WAIT_NEAR = 140, WAIT_SH = 5, WAIT_MAX = 4, WAIT_PEAK = 4, WAIT_DOOR = 16, WAIT_LONG = 240, WAIT_HOLD = 60, WAIT_HOLDBUS = 8;
// ev: 행사 인파 배율(evCrowd, 경기 끝나고 가까운 정류장에 줄이 길어짐, 추정), 줄은 여전히 WAIT_MAX까지
// Seoul city buses: about 4.4 million boardings a day over some 11,000 stops (Seoul bus statistics, rounded), so a stop takes on
// roughly 400 a day, 25 to 40 an hour at the commute peaks; with several routes calling every few minutes about 3 to 6 people wait
// at once, more at the trunk stops. WAIT_SEOUL: [peak, cap]; estimated
export const WAIT_SEOUL = [6, 7];
// 시도 버스 통근 몫(2025 인구주택총조사 표본 표 27: 시내버스 + 시외버스 + 통근통학차량 + 복합수단 %, 전국 20.8): 지방 정류장에 서는 사람(WAIT_PEAK)에
//   이 비를 곱한다(.5~1.3). 전남, 경북처럼 차로 다니는 곳은 정류장이 덜 붐빈다 (시도 평균, 추정)
export const BUS_RIDE = { 서울: 26.3, 부산: 26.1, 대구: 19.0, 인천: 21.2, 광주: 20.6, 대전: 20.2, 울산: 18.9, 세종: 14.8, 경기: 23.3, 강원: 11.1, 충북: 14.1, 충남: 15.0, 전북: 13.7, 전남: 13.3, 경북: 12.5, 경남: 16.7, 제주: 17.2 };
export const BUS_RIDE_NAT = 20.8;
export const busRideK = sido => (BUS_RIDE[sido] ? Math.min(1.3, Math.max(.5, BUS_RIDE[sido] / BUS_RIDE_NAT)) : 1);
export const waitTarget = (h, hk, we = false, ev = 1, pk = WAIT_PEAK, mx = WAIT_MAX) => Math.min(mx, Math.floor(pk * pedDensity(h, we) * ev * (0.6 + (hk % 5) * 0.2) + ((hk >>> 5) % 10) / 10));
// Seoul stops by their own boardings (public/data/seoul-bus-stop-hours.json: Seoul Open Data OA-12913 card taps per stop and hour,
// OA-15067 stop positions; a month's daily mean, all routes at the stop). A shelter takes the stop within BS_NEAR m and the waiting
// line follows it: the model's line (WAIT_SEOUL x the walking curve) x this stop's boardings at the hour over the average stop's
// (the stop's day x its typical-day shape), so a trunk stop on Gangnam-daero fills and a side-street stop stays short, and an
// office stop is busy at 18:00 while a stop in a housing estate is busy at 07:00. At most BS_MAX times the model, at least none; a
// shelter with no stop near keeps the model. The month mixes weekdays and weekends (estimated).
export const BS_NEAR = 30, BS_MAX = 2.5;
let BS = null;
export function setBusStopHours(j) {
  BS = null; if (!j?.s || !Array.isArray(j.mean) || !Array.isArray(j.shapes)) return;
  const b = typeof atob === 'function' ? Uint8Array.from(atob(j.s), c => c.charCodeAt(0)) : new Uint8Array(Buffer.from(j.s, 'base64'));
  const n = Math.floor(b.length / 7), dv = new DataView(b.buffer, b.byteOffset, b.byteLength), X = new Float32Array(n), Z = new Float32Array(n), T = new Uint16Array(n), L = new Uint8Array(n), G = new Map();
  for (let i = 0; i < n; i++) { X[i] = dv.getInt16(i * 7, true) * 2; Z[i] = dv.getInt16(i * 7 + 2, true) * 2; T[i] = dv.getUint16(i * 7 + 4, true); L[i] = dv.getUint8(i * 7 + 6); const k = Math.floor(X[i] / 64) + ',' + Math.floor(Z[i] / 64); (G.get(k) || G.set(k, []).get(k)).push(i); }
  BS = { X, Z, T, L, G, mean: j.mean, shapes: j.shapes };
}
// the stop a shelter at (x, z) stands for: index or -1
export function busStopAt(x, z) {
  if (!BS) return -1; let best = -1, bd = BS_NEAR * BS_NEAR; const gx = Math.floor(x / 64), gz = Math.floor(z / 64);
  for (let a = gx - 1; a <= gx + 1; a++) for (let c = gz - 1; c <= gz + 1; c++) for (const i of BS.G.get(a + ',' + c) || []) { const d = (BS.X[i] - x) ** 2 + (BS.Z[i] - z) ** 2; if (d < bd) { bd = d; best = i; } }
  return best;
}
// this stop's boardings at hour h over the average stop's (1 with no stop or no table)
export function busStopF(i, h) {
  if (!BS || !(i >= 0) || !Number.isFinite(h)) return 1;
  const x = (((h - .5) % 24) + 24) % 24, k = Math.floor(x), f = x - k, sh = BS.shapes[BS.L[i]], m = BS.mean[k] * (1 - f) + BS.mean[(k + 1) % 24] * f;
  if (!sh || !(m > .05)) return 1;
  const v = BS.T[i] * (sh[k] * (1 - f) + sh[(k + 1) % 24] * f) / 1000;
  return Math.min(BS_MAX, v / m);
}
export function createShelterWait(riders, opt = {}) {
  const closest = nearestStops(WAIT_SH, WAIT_NEAR, false, false);
  const S = new Map(), pool = [], walkers = [], calls = new Map();
  const stats = { shelters: 0, joined: 0, boarded: 0, gaveUp: 0, maxWait: 0, calls: 0, perCall: [] };
  const hash = (x, z) => (Math.imul(Math.round(x * 2), 0x9e3779b1) ^ Math.imul(Math.round(z * 2), 0x85ebca6b)) >>> 0;
  let tick = 0;
  function release(a) { a._bus = null; restoreRb(a); }
  function close(ag, c) {
    if (c.q) {
      for (const a of c.q.line) if (a._rd === 11 && a._bus === ag) {
        a._rd = 10; a._bus = null; a.ab = a.buskLift = 0;
      }
      stats.perCall.push([c.n, c.w, c.d, c.s, c.dw]);
      if (stats.perCall.length > 200) stats.perCall.shift();
    }
    calls.delete(ag);
  }
  function frame(dt, now, h, shelters, agents, crowd, ctx) {
    if (!shelters?.length && !agents?.length && !S.size && !calls.size && !pool.length && !walkers.length) {
      // An empty scene still advances the one-second refresh cadence.
      if ((tick -= dt) <= 0) { tick = 1; stats.shelters = 0; }
      return;
    }
    const live = roster(crowd, ctx);
    for (const L of [pool, walkers]) for (let i = L.length - 1; i >= 0; i--) if (!live.has(L[i].a)) { restoreRb(L[i].a); L.splice(i, 1); }
    for (const q of S.values()) for (let i = q.line.length - 1; i >= 0; i--) if (!live.has(q.line[i])) { release(q.line[i]); q.line.splice(i, 1); }
    // the shelters in reach, once a second; one out of reach gives its people back once nobody sees it (or it is far)
    if ((tick -= dt) <= 0) {
      tick = 1;
      const keep = new Set();
      const nearby = closest(shelters, ctx.px, ctx.pz);
      for (const s of nearby) {
        const k = Math.round(s.x) + ',' + Math.round(s.z); keep.add(k);
        // A late pavement tile can replace a pole with a shallow shelter
        // at the same rounded location. Keep the queue and any open door.
        const previous = S.get(k), roof = opt.seoul ? undefined : (s.k ?? 0);
        if (previous && previous.roof === roof && previous.x === s.x && previous.z === s.z) continue;
        const tl = Math.hypot(s.tx, s.tz) || 1, ux = s.tx / tl, uz = s.tz / tl, nx = -uz, nz = ux, hk = hash(s.x, s.z);
        // stand spots: along the shelter (or around the pole, 2.3 m back along the road, 0.9 m toward it), on the pavement if one is
        const base = roof === 3 ? [[-1, -.25], [1, -.25], [0, -.25], [2.1, -.25]] : roof === 2 ? [[-2.3, -0.2], [-3.4, -0.2], [-1.2, -0.2], [-4.5, -0.2]] : roof === 1 ? [[-1, -0.2], [1, -0.2], [0, -0.2], [-2.2, -0.4]] : [[-2.4, -0.3], [-0.8, -0.3], [0.8, -0.3], [2.4, -0.3]].concat(opt.seoul ? [[-3.8, -0.6], [3.8, -0.6], [-1.6, -1.1], [1.6, -1.1]] : []); // Seoul: past the ends and toward the kerb when it fills
        const slots = base.map(([u, v]) => { for (const dv of [0, 0.5, -0.5]) { const x = s.x + ux * u + nx * (v + dv), z = s.z + uz * u + nz * (v + dv); if (!ctx.ok || ctx.ok(x, z)) return [x, z]; } return [s.x + ux * u + nx * v, s.z + uz * u + nz * v]; });
        if (previous) {
          // Recompute targets even when the fit moved only along z.
          for (const a of previous.line) if (a.st?.qk === previous) a.st.qk = null;
          Object.assign(previous, { roof, x: s.x, z: s.z, ux, uz, nx, nz, slots, yaw: Math.atan2(-nx, -nz) });
          continue;
        }
        S.set(k, { roof, md: s.md, x: s.x, z: s.z, ux, uz, nx, nz, hk, slots, line: [], t: 2 + hk % 4, bs: null, yaw: Math.atan2(-nx, -nz), bk: opt.seoul ? 1 : busRideK((opt.sido || sidoXZ)(s.x, s.z)) });
      }
      for (const [k, q] of S) if (!keep.has(k) && (ctx.unseen(q.x, q.z) || Math.hypot(q.x - ctx.px, q.z - ctx.pz) > 260)) { for (const a of q.line) release(a); q.line.length = 0; S.delete(k); }
      nearby.length = 0;
      stats.shelters = keep.size;
    }
    for (const q of S.values()) {
      const bi = opt.seoul && BS ? (q.bs ??= busStopAt(q.x, q.z)) : -1;
      const want = opt.seoul ? (bi >= 0 ? Math.min(WAIT_SEOUL[1], Math.floor(WAIT_SEOUL[0] * pedDensity(h, !!ctx.we) * evCrowd(q.x, q.z) * busStopF(bi, h) + ((q.hk >>> 5) % 10) / 10)) : waitTarget(h, q.hk, !!ctx.we, evCrowd(q.x, q.z), WAIT_SEOUL[0], WAIT_SEOUL[1])) : waitTarget(h, q.hk, !!ctx.we, evCrowd(q.x, q.z), WAIT_PEAK * (q.bk ?? 1));
      if ((q.t -= dt) <= 0 && q.line.length < want) {
        q.t = 5 + (q.hk + stats.joined) % 5;
        // nobody is called over from the pavement to a median stop: they would walk through the traffic
        let a = q.md ? null : nearestIdle(crowd, q.x, q.z, 35, ctx.ok?.(q.x, q.z) && ctx.ok);
        const sd = (q.hk + stats.joined) & 1 ? 1 : -1, sx = q.x + q.ux * 18 * sd + q.nx * 0.2, sz = q.z + q.uz * 18 * sd + q.nz * 0.2;
        if (!a && ctx.unseen(sx, sz)) {
          a = pool.shift()?.a || backgroundWalker(crowd, ctx);
          if (a) { saveRb(a); Object.assign(a, { x: sx, z: sz, y: null, ab: 0, wt: 0, _tv: -1, yaw: Math.atan2(-q.ux * sd, -q.uz * sd) }); }
        }
        if (a) {
          // Keep each person's place until they actually leave. Someone at
          // the door may still come back. Fill a vacancy only on arrival.
          let used = 0, place = 0;
          for (const b of q.line) used |= 1 << b._rb.waitPlace;
          while (used & (1 << place)) place++;
          saveRb(a); a._rd = 10; a._rb.waitPlace = place; a._wt0 = now;
          a._wh = (Math.imul(a.hs0 | 0, 0x27d4eb2d) ^ stats.joined) >>> 0;
          q.line.push(a); stats.joined++;
        }
      }
      stats.maxWait = Math.max(stats.maxWait, q.line.length);
    }
    // Close the old door before assigning anyone to a replacement bus.
    for (const [ag,c] of calls) if (!busInService(ag, c.spawn) || ag.doorAt !== c.at || !agents?.includes(ag)) close(ag,c);
    // a regional bus standing at a shelter takes on its riders through the front door
    for (const ag of agents || []) {
      const m = ag.motion, dw = ag.isBus && busInService(ag, ag.spawnN) && ag.edge && !ag.edge.kr === !!opt.seoul && m[2] > 0 && ag._dw > 0;
      let c = calls.get(ag);
      if (!dw) { if (c) close(ag,c); continue; }
      if (!c) {
        const fx = m[7], fz = m[8], rx = -fz, rz = fx, door = doorPoint(ag, 0, 1.95);
        let q = null, qd = WAIT_DOOR;
        for (const s of S.values()) {
          if (!doorSide(s, m)) continue;
          const d = Math.hypot(s.x - door[0], s.z - door[1]);
          if (d < qd) { qd = d; q = s; }
        }
        c = { q, door, spawn:ag.spawnN, at:ag.doorAt, yaw: Math.atan2(-rx, -rz), t: 0.6, n: 0, s: 0, h: 0, w: q ? q.line.length : 0, d: Math.round(qd), dw: Math.round(m[2]) };
        calls.set(ag, c); if (q) stats.calls++;
      }
      const q = c.q;
      if (q) {
        const queue = riders?.doorLine?.(ag) || (c.queue ??= { line: [] });
        queue.waiters = q.line;
        if (queue === c.queue) queue.line.length = 0;
        const exit = queue.alighting;
        c.aisle = queue.exit; c.aisleLine = queue.line;
        // Leave the shelter as the last passenger clears the shared
        // exit or taps in. approachDoor still reserves the sill.
        // At a narrow stop leave one place to walk past. No third
        // person sets off from the shelter before the first boards.
        const narrow = queue.tight && queue.exit?.depth < .9;
        const free = (!queue.line.length || queue.line.length === 1 && queue.line[0] === null) &&
          !(narrow && c.s - c.n >= 2);
        if ((c.t -= dt) <= 0 && !(queue.wait > .82) && free && m[2] > .8 && c.h < WAIT_HOLDBUS) {
          // Break ties within 55 cm in arrival order. A detour past
          // the other seats, the sill and door closing all take time.
          let a, ready, best = Infinity;
          for (const v of q.line) if (v._rd === 10 && ((v._wh + (ag.slot | 0) * 7) >>> 0) % 3 !== 0) {
            if (!doorSide(v, m)) continue;
            if (queue.tight && queue.people?.some(p => !p.ab && (p.x-v.x)**2 + (p.z-v.z)**2 < .64**2)) continue;
            if (q.line.some(p => p._rd === 11 && !p.ab && (p.x-v.x)**2 + (p.z-v.z)**2 < .64**2)) continue;
            if (exit && !exit.front && (v.x-exit.x)*exit.tx + (v.z-exit.z)*exit.tz < .81) continue;
            const d = Math.hypot(v.x-c.door[0], v.z-c.door[1]), speed = v.spd || RIDE_WALK;
            const done = Math.max(c.free || 0, now + 1.22*d/speed) + 1.58/speed;
            if (d + .55 < best && done < now + m[2] + WAIT_HOLDBUS - c.h - 1.1) {
              best = d; a = v; ready = done + .21/speed;
            }
          }
          if (a) {
            c.t = .76; c.free = ready; c.s++;
            // Join the moving line in order. Others keep their places.
            q.line.splice(q.line.indexOf(a), 1);
            q.line.splice(q.line.findLastIndex(p => p._rd === 11)+1, 0, a);
            a._rd = 11; a._bus = ag;
            a.st = { x: c.door[0], z: c.door[1], y: a.y, yaw: c.yaw, s: 1, h: 1 };
            a.wt = 20;
          }
        }
        // Both sources of passengers use the same extra time at a
        // one-door stop. The limit applies to the whole queue.
        let hold = queue.line.length && (queue.exit?.front || narrow) ? 2.87 : 0;
        for (let i = 0; i < q.line.length; i++) {
          const a = q.line[i];
          if (a._rd !== 11 || a._bus !== ag) continue;
          if (!a.ab) {
            approachDoor(a, ag, c.door, queue, ctx.ok);
            hold = Math.max(hold, .78 + 1.59 / (a.spd || RIDE_WALK));
            continue;
          }
          q.line.splice(i--, 1); a._bus = null; c.n++; stats.boarded++;
          if (riders) riders.board(ag,a,now);
          else { a._rd = 12; a.st = a.buskLift = 0; pool.push({ a, t: now }); }
          api.onBoard?.(ag, a.npc);
        }
        // the driver waits for someone walking up to the door, up to WAIT_HOLDBUS s (motion m[2] = stop time left, m[3] = no new stop
        // until it runs out, kept past m[2] so the bus does not call again where it stands)
        if (m[2] < hold && c.h < WAIT_HOLDBUS) {
          const add = Math.min(hold - m[2], WAIT_HOLDBUS - c.h);
          c.h += add; m[2] += add; ag._dw += add;
          m[3] = Math.max(m[3], m[2] + 4);
        }
      }
    }
    // everyone waiting stands in a spot under the shelter; a long wait ends in a walk off along the pavement
    // 버스가 정류장에 서 있으면 타지 않을 사람도 그 버스(앞문) 쪽을 본다 (번호를 확인하는 눈길)
    let atQ;
    for (const c of calls.values()) if (c.q) (atQ ??= new Map()).set(c.q, c);
    for (const q of S.values()) {
      for (let i = q.line.length - 1; i >= 0; i--) {
        const a = q.line[i];
        if (a._rd === 10 && now - a._wt0 > WAIT_LONG) {
          q.line.splice(i, 1); stats.gaveUp++;
          const sd = a._wh & 1 ? 1 : -1, x2 = a.x + q.ux * 25 * sd, z2 = a.z + q.uz * 25 * sd;
          Object.assign(a, { pts: [a.x, a.z, x2, z2], vi: 1, d: 1, _tv: -1, st: 0, wt: 0, _rd: 13 });
          walkers.push({ a, t: now, end: [x2, z2] });
        }
      }
      // 기다리는 사람은 차도를 똑바로 보며 줄 맞춰 서지 않는다: 열에 일곱은 버스가 오는 쪽(우측 통행이라 차도를 보고 왼쪽)으로 20~60도 돌아서고,
      // 나머지는 앞이나 조금 오른쪽을 본다. 자리도 사람마다 길 따라 +-15 cm, 차도 쪽으로 +-10 cm 어긋난다 (각도와 폭은 추정)
      const bus = atQ?.get(q), door = bus?.door;
      q.serving = !!door;
      for (const a of q.line) {
        if (a._rd !== 10) continue;
        // The offset is fixed until the pavement fit changes. Still
        // check walkability as tiles load, restoring both coordinates.
        const warm = !q.roof && !!globalThis.__game?.weather?.winter?.warmStop?.(q.x,q.z);
        if (a.st?.qk !== q || warm !== !!a.st.winterShade) {
          let [x0, z0] = q.slots[a._rb.waitPlace];
          if (warm) {
            const slot=globalThis.__game.weather.winter.queueSlot(a._rb.waitPlace);
            if(slot){
              const [u,v]=slot;
              x0=q.x+q.ux*u+q.nx*v;z0=q.z+q.uz*u+q.nz*v;
            }
          }
          const h = Math.imul(a._wh ^ a._wh >>> 16, 0x45d9f3b) >>> 0, j = (h >>> 3) % 100 / 100;
          const du = ((h >>> 10) % 31 - 15) / 100, dn = ((h >>> 15) % 21 - 10) / 100;
          const x = x0 + q.ux * du + q.nx * dn, z = z0 + q.uz * du + q.nz * dn;
          const yaw = q.yaw + (j < .7 ? .35 + .7 * j : -.35 + .5 * j);
          a.st = { x, z, y: a.y, yaw, s: 1, winterShade: warm, qk: q, qx: x, qz: z, qYaw: yaw };
        }
        const st = a.st;
        if (ctx.ok && !ctx.ok(st.qx, st.qz)) [st.x, st.z] = q.slots[a._rb.waitPlace];
        else { st.x = st.qx; st.z = st.qz; }
        clearDoor(st, bus?.aisle, ctx.ok, q.line, bus?.aisleLine);
        st.yaw = st.avoid && st.squeeze ? Math.atan2(st.avoid.tz, -st.avoid.tx) : door ? Math.atan2(door[0] - st.x, door[1] - st.z) : st.qYaw;
        a.wt = 60;
      }
    }
    for (let i = walkers.length - 1; i >= 0; i--) { const w = walkers[i], a = w.a; if (Math.hypot(a.x - w.end[0], a.z - w.end[1]) < 0.8 || now - w.t > 30) { a.ab = 1; walkers.splice(i, 1); pool.push({ a, t: now }); } }
    for (let i = pool.length - 1; i >= 0; i--) { const p = pool[i], r = p.a._rb; if (now - p.t > WAIT_HOLD && (!r || ctx.unseen(r.x, r.z))) { restoreRb(p.a); pool.splice(i, 1); } }
  }
  const api = { frame, stats, get pending() { return calls.size; }, get waiting() { return [...S.values()].map(q => q.line.length); }, get pool() { return pool.length; }, get walking() { return walkers.length + [...S.values()].reduce((n, q) => n + q.line.length, 0); }, get spots() { return [...S.values()]; } };
  return api;
}
