// Weekday and family-day codes per resident, shared activity lookup. A quarter hour
// is one tick. Trips occupy the origin and destination halves of the trip.
export const HOME = 0, WORK = 1, SCHOOL = 2, OUT = 3, LEAVE = 4, ARRIVE = 5, RETURN = 6, BACK = 7, LUNCH = 8;
const actions = ['home_rest', 'work_focus', 'work_focus', 'errand_shop', 'commute_transit', 'commute_transit', 'commute_transit', 'commute_transit', 'lunch_local'];
const atDestination = [false,true,true,false,false,true,true,false,true];
const visible = [false,false,false,true,true,true,true,true,true];

export const EARLY = .315, STAY = [34, 36, 38, 40];
export function schedule(code, day, weekend, vacation) {
  const role = code >> 6, v = (code + day * 13) & 63;
  const trip = role === 2 ? 1 : 1 + ((v >> 2) % 3);
  // 일하는 사람이 집을 나서는 시각(start - 2 trip): 통계청 통근 근로자 이동 특성 2024(통신 3사 기지국 이동, 약 1,220만 명; 2024-12-20 보도)
  //   아침 7시 이전 출근 31.5 %. 사람마다(code) EARLY 몫은 6:00~6:45, 나머지는 7:00~8:45에 나선다(15분 칸 고르게, 추정).
  //   예전엔 도착이 8~10시 고르게라 7시 전에 나서는 사람이 7 %뿐이었다. 직장에 머무는 시간 STAY는 8.5~10시간(평균 9.25, 같은 자료 평균 9.3시간; 고르게, 추정):
  //   64개 코드 7일 기준으로 일터를 나서는 시각은 5시 전 27 %, 5~6시 31, 6~7시 28, 7시 넘어 14 %(같은 자료 6~7시 28.3 %가 가장 많고 5~6시 26.1 %)
  const early = role === 1 && ((code * 37) & 63) < Math.round(EARLY * 64);
  const shift = v % 5, start = role === 2 ? 32 + shift % 3 : (early ? 24 + v % 4 : 28 + v % 8) + 2 * trip;
  const end = start + (role === 2 ? 24 + (v % 4) * 3 : STAY[(v >> 4) % STAY.length]);
  const lunch = 47 + shift;
  if (role === 1 && !weekend || role === 2 && !weekend && !vacation) {
    const rows = [[start - 2*trip, HOME], [start - trip, LEAVE], [start, ARRIVE]];
    if (role === 1) rows.push([lunch, WORK], [lunch + 2, LUNCH]);
    rows.push([end, role === 1 ? WORK : SCHOOL], [end + trip, RETURN], [end + 2*trip, BACK]);
    if (v % 3 === 0 && end + 2*trip < 86) {
      // A return at 20:45 goes straight into the evening errand.
      if (end + 2*trip < 83) rows.push([83, HOME]);
      rows.push([86, OUT]);
    }
    return [...rows, [96, HOME]];
  }
  const t = 34 + v % 26, evening = 68 + (v >> 2);
  return [[t, HOME], [t + 5, OUT], [evening, HOME], [evening + 4, OUT], [96, HOME]];
}

// One resident's day as routine rows: [from h, to h, activity, place, crowd, indoors, activity]
export function dayRows(steps) {
  let start = 0;
  return steps.map(([end,a]) => {
    const moving = a >= LEAVE && a <= BACK;
    const row = [start, end/4, actions[a], (moving ? a <= ARRIVE : atDestination[a]) ? 'work' : 'home', moving ? 1.3 : 1, +!visible[a], actions[a]];
    start = end/4;
    return row;
  });
}

export function clock(bytes) {
  const total = 400000;
  if (bytes.length !== 2 * total) throw Error('Invalid census length');
  // A daily timeline is a pure function of its code. Precount once, then
  // advance exactly the same population in 256 operations per time step.
  const sets = [bytes.subarray(0,total), bytes.subarray(total)];
  const sizes = sets.map(set => {
    const n = new Uint32Array(256);
    for (const code of set) n[code]++;
    return n;
  });
  const lookup = new Uint8Array(256);
  let prev, stats, plans, codes;
  function advance({ day, slot, weekend, vacation }) {
    const key = [day,+weekend,+vacation].join('/');
    if (key === prev && stats.slot === slot) return stats;
    const index = weekend ? 1 : 0;
    if (key !== prev) {
      codes = sets[index];
      plans = Array.from({ length: 256 }, (_, c) => schedule(c, day, weekend, vacation));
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
  return { stateAt: index => lookup[codes[index]], advance, plan };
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
  return { id, age:t.sexage[i]&127, female:t.sexage[i]>127, job, school,
    name:String.fromCharCode(...t.chars.map(c => c[i]).filter(Boolean)), household:t.household[i],
    spouse:t.spouse[i], mother:t.mother[i], father:t.father[i], home:t.home[i], work:t.work[i],
    unit:t.unit[i]>>3, members:t.unit[i]&7, act:actions[a], plan:sim.plan(t.index[i]),
    anchors:{ home:point(t.x[i],t.z[i],dong), work:point(t.dx[i],t.dz[i],meta.schoolName[t.school[i]] || (t.work[i]?job:dong)) } };
}
