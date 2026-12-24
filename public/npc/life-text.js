// 18차 비평: 영어 화면에서 이미 합친 한국어 문장(틀 + 일과 이름 + 장소)이 사전 키와 맞지 않아 마지막 수단이 'Ilgwa', 'Swineun Jung'으로 읽었다.
//   틀과 칸을 따로 옮긴 뒤 채운다 (trTpl). 출퇴근 칸의 목표 역도 여기서 고른다 (commuteAnchor). 둘 다 DOM 없이 node 시험이 가능하다.
const fillT = (s, v) => String(s || '').replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
const ko = x => typeof x === 'string' && /[가-힣]/.test(x);
// t: 한국어 틀 (en.json 키), a: 칸 값, pl: 장소 이름인 칸 번호 (place로 읽음). 나머지 한국어 칸은 tr.
//   숫자, 시각 칸은 먼저 채운다 ('+{2}원'처럼 숫자 자리 키는 숫자가 들어 있어야 맞는다). i18n이 꺼져 있으면 그대로 채운다
//   a는 배열({0}, {1}) 또는 이름 칸 객체({hl}, {hb}): pl에는 번호나 이름
export function trTpl(t, a, pl = [], I = globalThis.__i18n) {
  if (!I?.on) return fillT(t, a);
  const e = I.tr(String(t).replace(/\{(\w+)\}/g, (m, k) => ko(a[k]) ? m : String(a[k] ?? '')));
  return String(e).replace(/\{(\w+)\}/g, (_, k) => { const x = a[k]; return !ko(x) ? x ?? '' : pl.includes(k) || pl.includes(+k) ? I.place(x) : I.tr(x); });
}
// Census rows store an occupation in the absence of a named work site.
// Label that destination once at possession. Leave the person, position,
// named workplaces and school anchors intact.
export function censusWorkplace(n, detectDistrict) {
  const w = n?.anchors?.work, sim = n?.sim;
  if (!w || sim?.pop !== 'census' || !sim.workplace_id || sim.school_id || w.label !== n.occupation) return null;
  const district = detectDistrict?.(w.lat, w.lon)?.name;
  return { ...w, label: district ? `${district} 근무지` : '일터', est:true };
}

const mll = (a, b) => Math.hypot((a.lat - b.lat) * 111e3, (a.lon - b.lon) * 88.4e3);
// 18차 비평: 출퇴근 칸의 목표 역(자료의 shelter 역)이 집에서 멀고 일터 쪽도 아니거나(62명 중 12명), 퇴근길에도 집 쪽 역이었다.
//   출근길은 집에서, 퇴근길은 일터에서 가까운 역 가운데 가는 쪽(도착지까지가 출발지에서보다 300 m 넘게 멀어지지 않는 역)을 고른다.
//   자료 역이 출발지 1.5 km 안이고 가는 쪽이면 그대로. stations: [{lat, lon, label}], 없으면 자료 역 그대로
export function commuteAnchor(n, b, stations) {
  const a = n?.anchors?.[b?.[3]], hm = n?.anchors?.home, wk = n?.anchors?.work;
  if (b?.[2] !== 'commute_transit' || !a || !hm || !wk || b[3] === 'home' || b[3] === 'work') return a;
  const toWork = !(n.plan || []).some(r => r[2] === 'work_focus' && r[1] <= b[0] + 1e-6), from = toWork ? hm : wk, to = toWork ? wk : hm, ft = mll(from, to);
  if (mll(a, from) <= 1500 && (ft < 1000 || mll(a, to) <= ft + 300)) return a;
  if (!stations) return a;
  let best = null, bd = 3000;
  for (const s of stations) { const d = mll(s, from); if (d < bd && (ft < 1000 || mll(s, to) <= ft + 300)) { bd = d; best = s; } } // 집과 일터가 1 km 안이면 가장 가까운 역
  return best ? { lat: best.lat, lon: best.lon, label: best.label } : a;
}
