// 해돋이, 해넘이 도장 (DOM 없음, node 테스트 가능). 자리는 이미 있는 데이터에서 이름으로 찾음(city-data 명소와 역, photo-data, view-top 정상):
// 동해,남해 바다 쪽 해돋이 6곳, 서해 쪽 해넘이 2곳(바라보는 쪽은 바닷가 방향으로 정한 추정). 게임 시간대(T 키, world-static todPresets)가
// 해돋이 자리면 'morning', 해넘이 자리면 'sunset' 이고 카메라가 그쪽(동 +x, 서 -x)을 60° 안으로 HOLD 번(0.5 s 폴) 이어 바라보면 도장.
// 카드에는 그 자리의 실제 오늘 해 뜨는,지는 시각(KST)을 NOAA 일출 공식으로 계산해 보여 줌(대기 굴절 0.833°, 높이 보정 없음)
export const SUN_R = { rise: 300, set: 300, peak: 400 }, HOLD = 3, FACE_COS = 0.5;
// [이름, 'rise' 또는 'set', 자료(city 도시 명소, photo 사진 명소, view 정상 자리, at 좌표), 찾을 이름]
export const SUN_SPOTS = [
  ['정동진', 'rise', 'city', '강릉 정동진역'],
  ['경포대', 'rise', 'city', '강릉 경포대'],
  ['대왕암공원', 'rise', 'photo', '대왕암공원'],
  ['이기대', 'rise', 'photo', '이기대'],
  ['성산일출봉', 'rise', 'view', '성산일출봉'],
  ['해동용궁사', 'rise', 'at', [35.188419, 129.2230983]],
  ['월미공원', 'set', 'photo', '월미공원'],
  ['강화 마니산', 'set', 'view', '강화 마니산'],
];

// NOAA 일출,일몰(분, KST 0시부터). y, m(1~12), d 는 KST 날짜. 해가 안 뜨거나 안 지면 null
export function sunTimes(lat, lon, y, m, d) {
  const rad = Math.PI / 180, N = Math.floor(Date.UTC(y, m - 1, d) / 864e5) - Math.floor(Date.UTC(y, 0, 1) / 864e5) + 1;
  const g = 2 * Math.PI / 365 * (N - 1 + 0.5);
  const eot = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const c = (Math.cos(90.833 * rad) - Math.sin(lat * rad) * Math.sin(dec)) / (Math.cos(lat * rad) * Math.cos(dec));
  if (c < -1 || c > 1) return null;
  const ha = Math.acos(c) / rad, noon = 720 - 4 * lon - eot + 540;
  return { rise: noon - 4 * ha, set: noon + 4 * ha, noon };
}
// 분을 먼저 반올림(419.6 분은 07:00, 06:00 아님)
export const hhmm = m => { const r = Math.round(m); return `${String(Math.floor(r / 60) % 24).padStart(2, '0')}:${String(r % 60).padStart(2, '0')}`; };
export const kstDate = (now = Date.now()) => { const d = new Date(now + 9 * 36e5); return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()]; };

// src: { cities(CITY_DATA.cities), photo(PHOTO_DATA.cities), views(VIEW_DATA.views), tops(VIEW_TOP) }
export function createSunSpots(src, toXZ, saved, list = SUN_SPOTS) {
  if (!saved.sun || typeof saved.sun !== 'object' || Array.isArray(saved.sun)) saved.sun = {};
  const S = saved.sun;
  const find = (from, nm) => {
    if (from === 'at') return nm;
    if (from === 'city') { for (const c of src.cities) for (const s of c.spots) if (s[0] === nm) return [s[2], s[3]]; }
    if (from === 'photo') { for (const c of src.photo) for (const s of c.spots) if (s[0] === nm) return [s[2], s[3]]; }
    if (from === 'view') { const t = src.tops?.[nm]; if (t) return [t[0], t[1]]; const v = src.views.find(w => w[0] === nm); if (v) return [v[2], v[3]]; }
    return null;
  };
  const spots = list.map(([name, kind, from, nm]) => { const ll = find(from, nm); if (!ll) return null; const [x, z] = toXZ(ll[0], ll[1]); return { id: name, name, kind, lat: ll[0], lon: ll[1], x, z, r: from === 'view' ? SUN_R.peak : SUN_R[kind] }; }).filter(Boolean);
  const near = (x, z) => { let b = null, bd = Infinity; for (const s of spots) { const d = Math.hypot(s.x - x, s.z - z); if (d < s.r && d < bd) { bd = d; b = s; } } return b; };
  const todFor = s => (s.kind === 'rise' ? 'morning' : 'sunset');
  // 카메라 앞 (-sin yaw, -cos yaw): 동쪽(+x)과의 cos 은 -sin yaw, 서쪽은 sin yaw
  const facing = (s, yaw) => (s.kind === 'rise' ? -Math.sin(yaw) : Math.sin(yaw)) >= FACE_COS;
  let cur = null, held = 0;
  // p: { x, z, ok(나는 중이 아님), camYaw, tod }. 돌려줌 { at, ready(시간대 맞음), facing, held, stamped, complete }
  function step(p, now = Date.now()) {
    const s = p.ok ? near(p.x, p.z) : null;
    if (!s) { cur = null; held = 0; return { at: null }; }
    if (cur !== s) { cur = s; held = 0; }
    const ready = p.tod === todFor(s), face = facing(s, p.camYaw ?? 0);
    if (S[s.id] || !ready || !face) { held = 0; return { at: s, ready, facing: face, held: 0, done: !!S[s.id] }; }
    if (++held < HOLD) return { at: s, ready, facing: face, held };
    S[s.id] = now; held = 0;
    return { at: s, ready, facing: face, held: HOLD, stamped: s, complete: spots.every(t => S[t.id]) };
  }
  // 오늘(KST) 그 자리의 실제 시각
  const todayTime = (s, now = Date.now()) => { const t = sunTimes(s.lat, s.lon, ...kstDate(now)); return t ? hhmm(s.kind === 'rise' ? t.rise : t.set) : null; };
  const progress = () => ({ got: spots.filter(s => S[s.id]).length, n: spots.length });
  const next = (x, z) => { let b = null, bd = Infinity; for (const s of spots) { if (S[s.id]) continue; const d = Math.hypot(s.x - x, s.z - z); if (d < bd) { bd = d; b = s; } } return b && { spot: b, d: bd }; };
  return { spots, near, step, todFor, todayTime, progress, next, get saved() { return S; } };
}
