import { SEEKING } from '../lib/kr-occupation.js';
// Weekday and family-day codes per resident, shared activity lookup. A quarter hour
// is one tick. Trips occupy the origin and destination halves of the trip.
export const HOME = 0, WORK = 1, SCHOOL = 2, OUT = 3, LEAVE = 4, ARRIVE = 5, RETURN = 6, BACK = 7, LUNCH = 8;
const actions = ['home_rest', 'work_focus', 'work_focus', 'errand_shop', 'commute_transit', 'commute_transit', 'commute_transit', 'commute_transit', 'lunch_local'];
const atDestination = [false,true,true,false,false,true,true,false,true];
const visible = [false,false,false,true,true,true,true,true,true];

export const EARLY = .315, STAY = [34, 36, 38, 40];
// 역할 부호: 0 동네, 1 평일에 일함, 2 학생, 3 주말에도 일함. 3은 토요일마다 일하고 SUNDAY 몫은 일요일과 공휴일에도 일한다.
// 대신 평일에 하루(일요일에도 일하면 이틀)를 쉰다. 누가 3인지는 scripts/bake-work-hours.mjs가 정한다.
// 일요일이 토요일의 .4인 것은 2023년 근로환경조사(토 26.9 %, 일 10.7 %)
export const WEEKEND = 3, SUNDAY = .4;
export const sundayWorker = code => ((code * 23) & 63) < Math.round(SUNDAY * 64);
export const earlyWorker = code => ((code * 37) & 63) < Math.round(EARLY * 64);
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
function shiftRows(code, day) {
  const v = (code + day * 13) & 63, trip = 1 + ((v >> 2) % 3), late = shiftOf(code) === LATE;
  const start = late ? 54 + v % 6 : 86 + v % 4, end = late ? 89 + (v >> 4) : start + 36;
  const rows = [[start - 2*trip, HOME], [start - trip, LEAVE], [start, ARRIVE]];
  if (late) rows.push([71 + v % 5, WORK], [73 + v % 5, LUNCH]);
  return [...rows, [end, WORK], [end + trip, RETURN], [end + 2*trip, BACK]];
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
function restDay(v) {
  const [p1, m1, s1, d1, w1] = WEEKEND_OUT.o1, [p2, m2, s2, d2, w2] = WEEKEND_OUT.o2;
  const u = (k, c) => (((v * k + c) & 63) + .5) / 64, spread = x => Math.log(x / (1 - x)) / 1.702, q = h => Math.round(h * 4);
  const rows = [];
  let last = 28;
  const go = (from, hours) => { const a = Math.max(last + 1, from), b = Math.min(94, a + Math.max(3, q(hours))); if (b - a < 3) return; rows.push([a, HOME], [b, OUT]); last = b; };
  if (u(37, 11) < p1) go(q(m1 + s1 * spread(u(23, 7))), d1 + w1 * u(13, 29));
  if (u(45, 3) < p2) go(q(m2 + s2 * spread(u(29, 17))), d2 + w2 * u(51, 41));
  return [...rows, [96, HOME]];
}
// dow: 0 일요일 ~ 6 토요일. 없으면 평일은 일하는 날, 쉬는 날은 일요일로 본다
export function schedule(code, day, weekend, vacation, dow) {
  if (shiftOf(code)) return shiftDay(code, day, weekend, dow);
  const work = works(code, weekend, dow), role = work ? 1 : code >> 6, v = (code + day * 13) & 63;
  const trip = role === 2 ? 1 : 1 + ((v >> 2) % 3);
  // 일하는 사람이 집을 나서는 시각(start - 2 trip): 통계청 통근 근로자 이동 특성 2024(통신 3사 기지국 이동, 약 1,220만 명; 2024-12-20 보도)
  //   아침 7시 이전 출근 31.5 %. 사람마다(code) EARLY 몫은 6:00~6:45, 나머지는 7:00~8:45에 나선다(15분 칸 고르게, 추정).
  //   예전엔 도착이 8~10시 고르게라 7시 전에 나서는 사람이 7 %뿐이었다. 직장에 머무는 시간 STAY는 8.5~10시간(평균 9.25, 같은 자료 평균 9.3시간; 고르게, 추정):
  //   64개 코드 7일 기준으로 일터를 나서는 시각은 5시 전 27 %, 5~6시 31, 6~7시 28, 7시 넘어 14 %(같은 자료 6~7시 28.3 %가 가장 많고 5~6시 26.1 %)
  const early = work && earlyWorker(code);
  const shift = v % 5, start = role === 2 ? 32 + shift % 3 : (early ? 24 + v % 4 : 28 + v % 8) + 2 * trip;
  const end = start + (role === 2 ? 24 + (v % 4) * 3 : STAY[(v >> 4) % STAY.length]);
  const lunch = 47 + shift;
  if (work || role === 2 && !weekend && !vacation) {
    const rows = [[start - 2*trip, HOME], [start - trip, LEAVE], [start, ARRIVE]];
    if (work) rows.push([lunch, WORK], [lunch + 2, LUNCH]);
    rows.push([end, work ? WORK : SCHOOL], [end + trip, RETURN], [end + 2*trip, BACK]);
    if (v % 3 === 0 && end + 2*trip < 86) {
      // A return at 20:45 goes straight into the evening errand.
      if (end + 2*trip < 83) rows.push([83, HOME]);
      rows.push([86, OUT]);
    }
    return [...rows, [96, HOME]];
  }
  if (weekend) return restDay(v);
  const t = 34 + v % 26, evening = 68 + (v >> 2);
  return [[t, HOME], [t + 5, OUT], [evening, HOME], [evening + 4, OUT], [96, HOME]];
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
      work: counts[WORK], outside: counts[OUT]+counts[LUNCH], transit: counts[4]+counts[5]+counts[6]+counts[7] };
    return stats;
  }
  const plan = index => dayRows(plans[codes[index]]);
  return { head, put, stateAt: index => lookup[codes[index]], advance, plan, codesOf: index => sets.map(set => set[index]) };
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

export function decodeTile(buf) {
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
  return { index,id,x,z,dx,dz,household,spouse,mother,father,home,work,job,dong,school,unit,chars,sexage:get(Uint8Array) };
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
  const work = SEEKING.test(job) ? 0 : t.work[i], [dx,dz] = t.work[i] && !work ? [t.x[i],t.z[i]] : [t.dx[i],t.dz[i]];
  return { id, age:t.sexage[i]&127, female:t.sexage[i]>127, job, school,
    name:String.fromCharCode(...t.chars.map(c => c[i]).filter(Boolean)), household:t.household[i],
    spouse:t.spouse[i], mother:t.mother[i], father:t.father[i], home:t.home[i], work,
    unit:t.unit[i]>>3, members:t.unit[i]&7, act:actions[a], plan:sim.plan(t.index[i]),
    anchors:{ home:point(t.x[i],t.z[i],dong), work:point(dx,dz,meta.schoolName[t.school[i]] || (work?job:dong)) } };
}
