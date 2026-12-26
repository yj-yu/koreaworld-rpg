import { SEEKING } from '../lib/kr-occupation.js';
// Weekday and family-day codes per resident, shared activity lookup. A quarter hour
// is one tick. Trips occupy the origin and destination halves of the trip.
export const HOME = 0, WORK = 1, SCHOOL = 2, OUT = 3, LEAVE = 4, ARRIVE = 5, RETURN = 6, BACK = 7, LUNCH = 8, WALK = 9;
const actions = ['home_rest', 'work_focus', 'work_focus', 'errand_shop', 'commute_transit', 'commute_transit', 'commute_transit', 'commute_transit', 'lunch_local', 'park_leisure'];
const atDestination = [false,true,true,false,false,true,true,false,true,false];
const visible = [false,false,false,true,true,true,true,true,true,true];

// 일하는 사람이 집을 나서는 시(시각대)와 몫(64명 가운데): 통계청 통근 근로자 이동 특성 2024(통신 3사 기지국 이동, 2024-12-20 발표를 전한 보도)
//   출근 6시대 15.7 %, 7시대 31.5, 8시대 28.7, 평균 8시 10분. 9시대는 남 13.3, 여 17.6의 가운데이고, 나머지 9 %를 5시대와 10시대로 나눈 것은 추정이다
//   발표의 '출근 시간'은 집을 나서는 시각으로 읽었다(그래야 퇴근 18시 18분, 근무지 체류 9.1시간과 맞는다). 예전엔 7시대 31.5 %를 7시 전으로 잘못 읽었다
export const LEAVE_HOUR = [[5, 3], [6, 10], [7, 20], [8, 18], [9, 10], [10, 3]];
// 편도 출근 시간(15분 칸)과 몫(64명 가운데): 2020 인구주택총조사 통근 시간 15분 미만 22.0 %, 15~45분 57.0, 45~60분 5.7, 60~90분 11.2, 90분 이상 4.2
//   평균 36분(같은 통신 자료 36.5분, 총조사 30.8분). 사람마다 늘 같고, 일터가 먼 사람에게 긴 시간을 주는 일은 scripts/bake-work-hours.mjs가 한다
export const COMMUTE = [[1, 14], [2, 36], [3, 4], [5, 7], [7, 3]];
// 일터에 머무는 시간(15분 칸): 퇴근 17시대 25.5 %, 18시대 28.5, 19시대 19.0(같은 발표)에 맞춘 식. 일찍 나선 사람이 조금 더 오래 있다.
//   평균 9.6시간으로 발표의 9.1시간보다 길다(점심 외출도 여기에 든다): 몫 셋을 함께 맞추면 이보다 짧아지지 않았다
const SALT = 7;
const staySlots = (hour, v) => Math.round(39 - 1.5 * (hour - 7) + .8 * ((v >> 2) - 7.5));
const share = (table, rank) => { for (const [x, n] of table) if ((rank -= n) < 0) return x; return table.at(-1)[0]; };
const leaveHour = code => share(LEAVE_HOUR, (code * 37) & 63);
export const commuteSlots = code => share(COMMUTE, (code * 45 + 11) & 63);
// 이동의 앞 절반은 떠나는 곳, 뒤 절반은 닿는 곳에 있다. 15분짜리 이동은 떠나는 곳에만 있다
const travel = (from, slots, a, b) => slots > 1 ? [[from + ((slots + 1) >> 1), a], [from + slots, b]] : [[from + slots, a]];
// 역할 부호: 0 동네, 1 평일에 일함, 2 학생, 3 주말에도 일함. 3은 토요일마다 일하고 SUNDAY 몫은 일요일과 공휴일에도 일한다.
// 대신 평일에 하루(일요일에도 일하면 이틀)를 쉰다. 누가 3인지는 scripts/bake-work-hours.mjs가 정한다.
// 일요일이 토요일의 .4인 것은 2023년 근로환경조사(토 26.9 %, 일 10.7 %)
export const WEEKEND = 3, SUNDAY = .4;
export const sundayWorker = code => ((code * 23) & 63) < Math.round(SUNDAY * 64);
function works(code, weekend, dow) {
  const role = (code >> 6) & 3;
  if (role !== WEEKEND) return role === 1 && !weekend;
  const sunday = sundayWorker(code), off = (code & 255) % 5;
  if (weekend) return dow === 6 || sunday;
  return dow !== 1 + off && !(sunday && dow === 1 + (off + 2) % 5);
}
// 근무 시간대(code의 9번째 비트부터): 0 낮, 1 저녁까지, 2 밤새. 자정을 넘는 근무라 96을 넘는 칸까지 적고 schedule이 오늘과 어제에서 잘라 쓴다.
//   저녁조는 13:30~14:45에 시작해 22:15~23:00에, 야간조는 21:30~22:15에 시작해 이튿날 6:30~7:15에 끝난다 (시각은 추정)
export const LATE = 1, NIGHT = 2;
export const shiftOf = code => code >> 8;
// 역할 0(일하지 않음)에 적힌 저녁조 부호는 아침 산책을 하는 어르신이다. 누구인지는 scripts/bake-work-hours.mjs가 정한다.
//   WALK_DAYS 몫의 날에 6:00~7:00에 나가 45~75분 걷는다. 날의 몫과 시각은 추정이다: 나이별 운동 시간대의 공표값은 찾지 못했다
export const WALK_DAYS = .5;
const walker = code => shiftOf(code) === LATE && !((code >> 6) & 3);
const morningWalk = (code, v) => walker(code) && ((v * 27 + 5) & 63) < WALK_DAYS * 64 ? [[24 + v % 5, HOME], [27 + v % 5 + (v >> 2) % 3, WALK]] : [];
function shiftRows(code, day) {
  const v = (code + day * 13) & 63, trip = commuteSlots(code), late = shiftOf(code) === LATE;
  const start = late ? 54 + v % 6 : 86 + v % 4, end = late ? 89 + (v >> 4) : start + 36;
  const rows = [[start - trip, HOME], ...travel(start - trip, trip, LEAVE, ARRIVE)];
  if (late) rows.push([71 + v % 5, WORK], [73 + v % 5, LUNCH]);
  return [...rows, [end, WORK], ...travel(end, trip, RETURN, BACK)];
}
function shiftDay(code, day, weekend, dow) {
  const v = (code + day * 13) & 63, known = Number.isInteger(dow), before = known ? (dow + 6) % 7 : undefined;
  const today = works(code, weekend, dow) ? shiftRows(code, day) : [];
  // 어제가 평일인 공휴일이었는지는 모른다: 요일로만 본다
  const night = works(code, known ? before % 6 === 0 : weekend, before) ? shiftRows(code, day - 1).filter(([end]) => end > 96).map(([end, a]) => [end - 96, a]) : [];
  const rows = [...night], next = today[0]?.[0] ?? 96, out = shiftOf(code) === LATE ? 40 + v % 6 : 64 + v % 6;
  if (v % 3 === 0 && out + 3 < next && out > (rows.at(-1)?.[0] ?? 0)) rows.push([out, HOME], [out + 3, OUT]);
  for (const [end, a] of today) { rows.push([Math.min(end, 96), a]); if (end >= 96) break; }
  if (!rows.length || rows.at(-1)[0] < 96) rows.push([96, HOME]);
  return rows;
}
// 쉬는 날의 외출. 서울 모형이 주말 생활인구에 맞춘 값(citizen-sim.js WEEKEND)과 같은 분포를 쓴다: 나가는 몫, 나가는 시각의 평균과 흩어짐, 머무는 시간의 최소와 폭(h).
//   예전엔 모두가 아침 8:30~14:45에 75분, 17:00~20:45에 한 시간씩 나가 오후 4시 거리가 비었다. 가족은 부호가 같아 함께 나간다
//   시작 화면이 이 파일을 받으므로 큰 citizen-sim.js를 불러오지 않고 값을 적어 둔다(같은 값인지는 tests/population-stream.mjs가 본다)
export const WEEKEND_OUT = { o1: [.768, 12.158, 2.664, 1.896, 3.566], o2: [.364, 18.743, .896, 1.854, 1.648] };
// 평일에 일하지 않는 사람의 외출. 나가는 몫은 서울 모형(citizen-sim.js daySchedule)의 은퇴와 가사 시민의 가운데 값이고, 시각을 더 넓게 흩었다 (모두 추정).
//   예전엔 모두가 날마다 꼭 두 번씩(8:30~14:45에 75분, 17:00~20:45에 한 시간) 나가, 오후 4시 반에는 아무도 없고 하루 종일 집에 있는 사람도 없었다
export const WEEKDAY_OUT = [[.62, 10.6, 1.1, .8, 1.2], [.3, 15, 1, .6, .8], [.37, 18.2, 1.3, .6, 1.2]];
// 외출마다 [나가는지, 시각, 길이]를 가르는 해시의 곱과 더하기
const OUT_HASH = [[37, 11, 23, 7, 13, 29], [45, 3, 29, 17, 51, 41], [19, 37, 53, 23, 11, 5]];
function homeDay(v, walk, outs, from) {
  const u = (k, c) => (((v * k + c) & 63) + .5) / 64, spread = x => Math.log(x / (1 - x)) / 1.702, q = h => Math.round(h * 4), rows = [...walk];
  let last = walk.at(-1)?.[0] ?? from;
  outs.forEach(([p, m, s, d, w], i) => {
    const [a1, b1, a2, b2, a3, b3] = OUT_HASH[i];
    if (u(a1, b1) >= p) return;
    const a = Math.max(last + 1, q(m + s * spread(u(a2, b2)))), b = Math.min(94, a + Math.max(3, q(d + w * u(a3, b3))));
    if (b - a >= 3) { rows.push([a, HOME], [b, OUT]); last = b; }
  });
  return [...rows, [96, HOME]];
}
// dow: 0 일요일 ~ 6 토요일. 없으면 평일은 일하는 날, 쉬는 날은 일요일로 본다
export function schedule(code, day, weekend, vacation, dow) {
  if (shiftOf(code) && !walker(code)) return shiftDay(code, day, weekend, dow);
  const work = works(code, weekend, dow), role = work ? 1 : (code >> 6) & 3, v = (code + day * 13) & 63;
  // w: 날마다 다른 0~63. v는 부호를 따라 고르게 늘어나 나서는 시(時)와 맞물리므로 따로 섞는다
  const w = Math.imul((code & 63) + day * 64 + SALT, 0x9e3779b1) >>> 26, trip = role === 2 ? 2 : commuteSlots(code), shift = v % 5;
  const start = role === 2 ? 32 + shift % 3 : leaveHour(code) * 4 + w % 4 + trip;
  const end = start + (role === 2 ? 24 + (v % 4) * 3 : staySlots(leaveHour(code), w));
  const lunch = 47 + shift, home = end + trip;
  if (work || role === 2 && !weekend && !vacation) {
    const rows = [[start - trip, HOME], ...travel(start - trip, trip, LEAVE, ARRIVE)];
    if (work && lunch > start + 3) rows.push([lunch, WORK], [lunch + 2, LUNCH]);
    rows.push([end, work ? WORK : SCHOOL], ...travel(end, trip, RETURN, BACK));
    if (v % 3 === 0 && home < 86) {
      // 집에 들렀다가 1~3시간 뒤에 45분~1시간 45분 나간다 (추정). 예전엔 모두 20:45~21:30이라 그 앞뒤로는 아무도 없었다
      const out = Math.min(88, home + 4 + (v * 11 >> 2) % 9);
      rows.push([out, HOME], [Math.min(94, out + 3 + (v * 7 >> 3) % 5), OUT]);
    }
    return [...rows, [96, HOME]];
  }
  const walk = morningWalk(code, v);
  return weekend ? homeDay(v, walk, [WEEKEND_OUT.o1, WEEKEND_OUT.o2], 28) : homeDay(v, walk, WEEKDAY_OUT, 32);
}

// One resident's day as routine rows: [from h, to h, activity, place, crowd, indoors, activity]
// 두 시간 넘는 외출은 한 가지 일이 아니다: 장보기, 카페, 공원으로 나눈다 (순서와 길이는 추정)
const LONG_OUT = ['errand_shop','cafe_break','park_leisure'];
export function dayRows(steps) {
  let start = 0;
  return steps.flatMap(([end,a]) => {
    if (a === OUT && end - start*4 > 8) {
      const from = start*4, n = Math.min(3, Math.round((end-from)/6)), cut = i => (from + Math.round((end-from)*i/n))/4;
      start = end/4;
      return Array.from({length:n}, (_,i) => [cut(i), cut(i+1), LONG_OUT[i], 'home', 1, 0, LONG_OUT[i]]);
    }
    const moving = a >= LEAVE && a <= BACK;
    const row = [start, end/4, actions[a], (moving ? a <= ARRIVE : atDestination[a]) ? 'work' : 'home', moving ? 1.3 : 1, +!visible[a], actions[a]];
    start = end/4;
    return [row];
  });
}

// clock.bin: 40만 명의 평일 부호, 쉬는 날 부호, 근무 시간대. 셋째 줄이 없는 예전 파일은 모두 낮 근무로 읽는다
// The built game reads only the head: how many people have each code (two rows of 768 u32, scripts/pack-chunks-v2.mjs). The codes of
// the people near the player then come with their home tiles (put, codeBlock).
export function clock(bytes) {
  const total = 400000, CODES = 768, head = bytes.length === CODES * 8;
  if (!head && bytes.length !== 2 * total && bytes.length !== 3 * total) throw Error('Invalid census length');
  // A daily timeline is a pure function of its code. Precount once, then
  // advance exactly the same population in one operation per code.
  const shift = bytes.subarray(2 * total);
  const sets = head ? [new Uint16Array(total), new Uint16Array(total)] : [bytes.subarray(0,total), bytes.subarray(total,2*total)].map(set => Uint16Array.from(set, (code,i) => code + 256 * (shift[i] || 0)));
  const sizes = sets.map((set, k) => {
    if (head) return new Uint32Array(bytes.slice(k * CODES * 4, (k + 1) * CODES * 4).buffer);
    const n = new Uint32Array(CODES);
    for (const code of set) n[code]++;
    return n;
  });
  // rows: weekday, day off and shift bytes of the people of one tile, in the order of the tile
  function put(index, rows) {
    const n = index.length;
    if (rows?.length !== 3 * n) throw Error('Invalid census codes');
    for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) sets[k][index[i]] = rows[k * n + i] + 256 * rows[2 * n + i];
  }
  const lookup = new Uint8Array(CODES);
  let prev, stats, plans, codes;
  function advance({ day, slot, weekend, vacation, dow }) {
    const key = [day,+weekend,+vacation,dow].join('/');
    if (key === prev && stats.slot === slot) return stats;
    const index = weekend ? 1 : 0;
    if (key !== prev) {
      codes = sets[index];
      plans = Array.from({ length: CODES }, (_, c) => schedule(c, day, weekend, vacation, dow));
    }
    const counts = new Uint32Array(actions.length);
    for (let c = 0; c < plans.length; c++) {
      const a = plans[c].find(([end]) => slot < end)[1];
      lookup[c] = a;
      counts[a] += sizes[index][c];
    }
    prev = key;
    stats = { total, day, slot, weekend, vacation, home: counts[HOME], school: counts[SCHOOL],
      work: counts[WORK], outside: counts[OUT]+counts[LUNCH]+counts[WALK], transit: counts[4]+counts[5]+counts[6]+counts[7] };
    return stats;
  }
  const plan = index => dayRows(plans[codes[index]]);
  return { head, put, stateAt: index => lookup[codes[index]], advance, plan, codesOf: index => sets.map(set => set[index]), get stats() { return stats; } };
}

// Codes of the people of 2 x 2 tiles in one file: u32 number of tiles, for each i32 x, z and u32 people, then the rows of put()
export const codeBlock = key => 'c' + key.split('_').map(v => Math.floor(v / 2)).join('_');
export function decodeCodes(buf) {
  const h = new Int32Array(buf, 0, 1 + 3 * new Int32Array(buf, 0, 1)[0]), out = new Map();
  let at = h.byteLength;
  for (let i = 1; i < h.length; i += 3) { out.set(h[i] + '_' + h[i+1], new Uint8Array(buf, at, 3 * h[i+2])); at += 3 * h[i+2]; }
  if (at !== buf.byteLength) throw Error('Invalid census codes');
  return out;
}

// 나이와 성별에 맞춘 일자리. 표본은 20대가 모두 같은 비율로 일하고(20 ~ 24세 57.6 %, 조사 42.3), 60세가 되면 취업자가 뚝 줄었다(남 82.7 -> 49.8 %).
//   조사: 경제활동인구조사 2025년 11월 고용동향(20 ~ 50대)과 고령층 부가조사 2026년 5월(55 ~ 79세). 조사에 맞게 [나이 미만, 남, 여]의 몫만
//   일하지 않는 사람에게 일을 주거나(+) 일하는 사람을 쉬게 한다(-). 20대와 60 ~ 74세를 5세 묶음의 남녀로 나눈 몫은 추정이다.
//   일과 일터는 같은 4 km 타일에서 일하는 같은 성별, 비슷한 나이의 사람에게서 빌린다. 집과 일터가 한 타일이라 표본 파일을 다시 굽지 않는다.
export const JOB_FIT = [[20, 0, 0], [25, -.43, -.05], [30, .25, .48], [40, .25, -.015], [50, .48, -.061], [60, .29, -.029], [65, .53, .342], [70, .31, .215], [75, .19, .13], [200, 0, 0]];
// 일을 찾는 사람. 표본은 60대의 실업률이 6 %를 넘는다(조사는 60세 이상 1.2 %). 조사의 실업률(2025년 11월: 20 ~ 24세 4.8 %, 25 ~ 29세 5.8, 30대 2.9, 40대 1.8, 50대 1.4)에
//   맞게 [나이 미만, 계속 찾는 몫]만 남기고, 나머지는 일을 찾지 않는 사람이 된다(대학생, 가사, 은퇴는 idleJob이 정한다)
export const SEEK_FIT = [[20, 1], [25, .46], [30, 1], [40, .85], [50, .92], [60, .76], [200, .225]];
const roll = (n, k) => { let h = Math.imul(n ^ k, 0x85ebca6b); h = Math.imul(h ^ h >>> 13, 0xc2b2ae35); return (h ^ h >>> 16) >>> 0; };
const peers = age => age < 35 ? 0 : age < 60 ? 1 : 2; // 일을 빌리는 나이 묶음
let jobList, borrow, seek, idle;
function fitJobs(t, jobs) {
  // 구직자의 예전 일과 군 복무는 빌려주지 않고, 병사는 쉬게 하지 않는다
  if (jobs !== jobList) { jobList = jobs; seek = jobs.map(j => SEEKING.test(j)); borrow = jobs.map((j, n) => !seek[n] && !/병사$/.test(j)); idle = jobs.indexOf('무직'); }
  const cell = v => Math.floor(v / 4000), lend = Array.from({ length: 6 }, () => []), wait = [];
  for (let i = 0; i < t.id.length; i++) {
    const age = t.sexage[i] & 127, f = t.sexage[i] >> 7;
    if (idle >= 0 && seek[t.job[i]] && roll(t.id[i], 0x51ed270b) / 4294967296 >= SEEK_FIT.find(r => age < r[0])[1]) { t.work[i] = 0; t.job[i] = idle; continue; }
    if (age < 20 || age > 79) continue;
    const share = JOB_FIT.find(r => age < r[0])[1 + f], picked = roll(t.id[i], 0x2c1b3c6d) / 4294967296 < Math.abs(share);
    if (!t.work[i]) { if (share > 0 && picked && !t.school[i]) wait.push(i); continue; }
    if (!borrow[t.job[i]]) continue;
    // 집 타일과 일터 타일에 모두 적힌 사람도 같은 번호로 정하므로 두 곳의 답이 같다. 옛 일터의 좌표는 어느 타일의 줄인지 알려 주므로 남긴다
    if (share < 0 && picked && idle >= 0) { t.work[i] = 0; t.job[i] = idle; }
    else lend[2 * peers(age) + f].push(i);
  }
  for (const i of wait) {
    const x = cell(t.x[i]), z = cell(t.z[i]), pool = lend[2 * peers(t.sexage[i] & 127) + (t.sexage[i] >> 7)];
    let best = -1, near = Infinity;
    // 몇 사람 가운데 일터가 집에서 가장 가까운 사람의 일을 빌린다
    for (let k = 0, hit = 0; k < 12 && hit < 4 && pool.length; k++) {
      const j = pool[roll(t.id[i], 0x9e37 + k) % pool.length];
      if (cell(t.dx[j]) !== x || cell(t.dz[j]) !== z) continue;
      hit++;
      const d = Math.hypot(t.dx[j] - t.x[i], t.dz[j] - t.z[i]);
      if (d < near) { near = d; best = j; }
    }
    if (best >= 0) { t.work[i] = t.work[best]; t.job[i] = t.job[best]; t.dx[i] = t.dx[best]; t.dz[i] = t.dz[best]; }
  }
  return t;
}
// jobs: 표본 색인의 직업 이름(meta.job). 주지 않으면 파일에 적힌 그대로다
export function decodeTile(buf, jobs) {
  const n = buf.byteLength / 65;
  if (!Number.isInteger(n)) throw Error('Invalid census tile');
  let offset = 0;
  const get = T => {
    const a = new T(buf,offset,n);
    offset += a.byteLength;
    return a;
  };
  const [index,id,x,z,dx,dz,household,spouse,mother,father,home,work] = Array.from({length:12}, () => get(Int32Array));
  const [job,dong,school,unit,...chars] = Array.from({length:8}, () => get(Uint16Array));
  const tile = { index,id,x,z,dx,dz,household,spouse,mother,father,home,work,job,dong,school,unit,chars,sexage:get(Uint8Array) };
  return jobs ? fitJobs(tile, jobs) : tile;
}

export const tileKey = (x,z) => Math.floor(x/8)+'_'+Math.floor(z/8);
// Geometry in the census uses integer metres. Round before dividing so
// projection error at exactly -4000 or 4000 m cannot select a neighbour.
export function homeCell(p,toX,toZ) {
  return tileKey(Math.round(toX(p.lon))/500, Math.round(toZ(p.lat))/500);
}
export function localRows(tile, meta, sim, requested, result) {
  const t = tile;
  for (let i=0; i<t.id.length; i++) {
    const a = sim.stateAt(t.index[i]);
    if (!visible[a] || (t.sexage[i]&127)<7) continue;
    const away = atDestination[a];
    const x = Math.floor((away?t.dx:t.x)[i]/500), z = Math.floor((away?t.dz:t.z)[i]/500);
    const key = x+','+z;
    if (!requested.has(key)) continue;
    const list = result[key] ||= [];
    if (list.length >= 128) continue;
    list.push(censusRow(t,meta,sim,i,a));
  }
}

// The player can be away, asleep or outside the street visibility cap.
export function censusRow(t,meta,sim,i,a = sim.stateAt(t.index[i])) {
  const O = meta.origin, id = t.id[i];
  const point = (x,z,label) => ({ lat: O.lat-z/O.kz, lon: O.lon+x/O.kx, label });
  const dong = meta.dong[t.dong[i]], school = meta.school[t.school[i]], job = meta.job[t.job[i]];
  // 표본은 '전직 ..., 현재 구직중'인 사람에게도 직장을 적어 둔다. 다니는 직장이 아니므로 비운다(출근 부호는 clock.bin에서 뺐다)
  const work = SEEKING.test(job) ? 0 : t.work[i], [dx,dz] = !work && !t.school[i] ? [t.x[i],t.z[i]] : [t.dx[i],t.dz[i]];
  return { id, age:t.sexage[i]&127, female:t.sexage[i]>127, job, school,
    name:String.fromCharCode(...t.chars.map(c => c[i]).filter(Boolean)), household:t.household[i],
    spouse:t.spouse[i], mother:t.mother[i], father:t.father[i], home:t.home[i], work,
    unit:t.unit[i]>>3, members:t.unit[i]&7, act:actions[a], plan:sim.plan(t.index[i]), day:sim.stats?.day, rest:sim.stats?.weekend,
    anchors:{ home:point(t.x[i],t.z[i],dong), work:point(dx,dz,meta.schoolName[t.school[i]] || (work?job:dong)) } };
}
