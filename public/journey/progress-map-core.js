// 여정 수집 지도: 시도마다 모은 것(도시 도장, 명소, 사진 명소, 맛보기)을 세고 map-data.js 도식 지도(SVG)에 칠함. 외부 그림 없음
// 칸 지도는 scripts/bake-progress-map.mjs 가 korea-atlas regions 에서 구움(놀이용 도식, 실제 경계 아님)
// 시도 이름은 도시 id 첫 낱말(city-data.js "강원 강릉시", food-data.js "부산")
export const CATS = [
  { key: 'stamps', icon: '🏅', name: '도시 도장' },
  { key: 'spots', icon: '📍', name: '명소' },
  { key: 'photos', icon: '🖼️', name: '사진 명소' },
  { key: 'tastes', icon: '😋', name: '맛보기' },
];
// 단계: -1 모을 것 없음, 0 아직 없음, 1~3 일부(셋으로 나눔), 4 모두
export const LEVEL_FILL = { '-1': '#2b323b', 0: '#45515e', 1: '#2f6b5a', 2: '#3f8f73', 3: '#5cb68e', 4: '#a3e6bd' };
export const SEL_STROKE = '#ffd36b';
export const provOf = id => String(id || '').split(' ')[0];
export const level = (got, n) => (!n ? -1 : !got ? 0 : got >= n ? 4 : Math.min(3, 1 + Math.floor(3 * got / n)));

// cities: city-core cities [{id, name, spots:[{id, name}]}], saved: {cities, spots}, scenic: [{id, city, name}], albumHas(id),
// taste: [{id, city, name, dish}], tasteSaved: {id: 시각}. 돌려줌: { [시도]: { stamps:[{name, got}], spots, photos, tastes, got, n } }
export function collect(provs, { cities = [], saved = {}, scenic = [], albumHas = () => false, taste = [], tasteSaved = {} } = {}) {
  const out = {};
  for (const p of provs) out[p] = { stamps: [], spots: [], photos: [], tastes: [], got: 0, n: 0 };
  const add = (p, cat, name, got) => { const o = out[p]; if (!o) return; o[cat].push({ name, got: !!got }); o.n++; if (got) o.got++; };
  for (const c of cities) {
    const p = provOf(c.id);
    add(p, 'stamps', c.name, saved.cities?.[c.id]);
    for (const s of c.spots || []) add(p, 'spots', s.name, saved.spots?.[s.id]);
  }
  for (const s of scenic) add(provOf(s.city), 'photos', s.name, albumHas('s:' + s.id));
  for (const t of taste) add(provOf(t.city), 'tastes', t.dish, tasteSaved?.[t.id]);
  return out;
}

// 칸 지도 -> 시도별 줄(run) 경로, 시도 경계와 해안 선. 칸 하나 = 1 단위(viewBox 0 0 nx ny)
export function mapPaths(MAP) {
  const { nx, ny } = MAP.grid, R = MAP.rows, P = MAP.provs.length;
  const v = (i, j) => (i < 0 || j < 0 || i >= nx || j >= ny ? -1 : R[j].charCodeAt(i) === 46 ? -1 : R[j].charCodeAt(i) - 97);
  const fill = Array.from({ length: P }, () => '');
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx;) {
    const k = v(i, j); let e = i + 1; while (e < nx && v(e, j) === k) e++;
    if (k >= 0) fill[k] += `M${i} ${j}h${e - i}v1h${i - e}z`;
    i = e;
  }
  // 칸 사이 변: 둘 다 땅이고 시도가 다르면 경계, 한쪽만 땅이면 해안. edge(k) 는 시도 k 둘레(고른 시도 테두리)
  let border = '', coast = '';
  const edge = Array.from({ length: P }, () => '');
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    for (const [a, b, seg] of [[v(i - 1, j), v(i, j), `M${i} ${j}v1`], [v(i, j - 1), v(i, j), `M${i} ${j}h1`]]) {
      if (a === b || (seg[seg.length - 2] === 'v' ? j >= ny : i >= nx)) continue;
      if (a >= 0 && b >= 0) border += seg; else coast += seg;
      if (a >= 0) edge[a] += seg; if (b >= 0) edge[b] += seg;
    }
  }
  return { fill, border, coast, edge };
}

// 이름 글자 자리(shots-1212-n: 인천,경기 이름이 붙어 'IncheonGyeonggi', 광역시 이름 없음): 17 시도 모두 이름.
// 기준점: 그 시도 칸 가운데 다른 시도,바다에서 가장 먼 칸(경기처럼 서울을 둘러싼 고리도 고리 안쪽 깊은 곳), 같으면 무게중심에 가까운 칸.
// 크기: 칸 MIN_LABEL 이상은 LABEL_BIG, 작은 시도(광역시, 서울, 세종)는 LABEL_SMALL 과 기준점 점. 글자 상자 폭은 한글과 영어(i18n 이 바꾼 뒤) 중 넓은 쪽 어림.
// 작은 시도부터 기준점 둘레를 가까운 차례로 훑어 다른 글자 상자와 점에 겹치지 않는 첫 자리. 큰 시도는 글자 가운데가 자기 칸 위, 작은 시도는 자기 점 옆(점을 가리지 않음), 떨어지면 지시선
export const MIN_LABEL = 70, LABEL_BIG = 3, LABEL_SMALL = 2.3, LABEL_GAP = 0.3, LEADER_MIN = 2.2, LABEL_R = 14;
export const PROV_EN = { 서울: 'Seoul', 경기: 'Gyeonggi', 인천: 'Incheon', 강원: 'Gangwon', 대전: 'Daejeon', 세종: 'Sejong', 충남: 'Chungnam', 충북: 'Chungbuk', 광주: 'Gwangju', 전북: 'Jeonbuk', 전남: 'Jeonnam', 대구: 'Daegu', 경북: 'Gyeongbuk', 울산: 'Ulsan', 부산: 'Busan', 경남: 'Gyeongnam', 제주: 'Jeju' };
export const labelSize = (p, fs) => ({ w: Math.max([...p].length * fs, (PROV_EN[p] || p).length * fs * 0.66) + 0.8, h: fs * 1.25 });
const overlap = (a, b, g = 0) => a.x0 < b.x1 + g && b.x0 < a.x1 + g && a.y0 < b.y1 + g && b.y0 < a.y1 + g;
const placedC = new WeakMap();
export function placeLabels(MAP) {
  if (placedC.has(MAP)) return placedC.get(MAP);
  const { nx, ny } = MAP.grid, R = MAP.rows, P = MAP.provs.length;
  const v = (i, j) => (i < 0 || j < 0 || i >= nx || j >= ny || R[j][i] === '.' ? -1 : R[j].charCodeAt(i) - 97);
  // 칸마다 다른 값(시도,바다)까지 거리(8 이웃 걸음): 경계 칸 0 에서 넓혀 감
  const D = new Float32Array(nx * ny).fill(Infinity), q = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = v(i, j); if (k >= 0 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => v(i + a, j + b) !== k)) { D[j * nx + i] = 0; q.push(j * nx + i); } }
  for (let h = 0; h < q.length; h++) {
    const c = q[h], i = c % nx, j = (c - i) / nx, k = v(i, j);
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const x = i + a, y = j + b, e = y * nx + x; if ((a || b) && v(x, y) === k && D[e] > D[c] + 1) { D[e] = D[c] + 1; q.push(e); } }
  }
  const anchor = MAP.provs.map((p, k) => {
    let sx = 0, sy = 0, n = 0; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (v(i, j) === k) { sx += i; sy += j; n++; }
    const mx = sx / n, my = sy / n; let best = null;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (v(i, j) === k) {
      const d = D[j * nx + i], c = Math.hypot(i - mx, j - my);
      if (!best || d > best.d || (d === best.d && c < best.c)) best = { i, j, d, c };
    }
    return { k, ax: best.i + 0.5, ay: best.j + 0.5, n };
  });
  const offs = [];
  for (let r = 0; r <= LABEL_R; r += 0.5) for (let t = 0; t < 24; t++) { const a = t / 24 * Math.PI * 2, dx = Math.round(Math.cos(a) * r * 2) / 2, dy = Math.round(Math.sin(a) * r * 2) / 2; if (!offs.some(o => o[0] === dx && o[1] === dy)) offs.push([dx, dy]); }
  offs.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));
  const dots = anchor.filter(a => a.n < MIN_LABEL).map(a => ({ k: a.k, x0: a.ax - 0.7, x1: a.ax + 0.7, y0: a.ay - 0.7, y1: a.ay + 0.7 }));
  const boxes = [], out = new Array(P);
  for (const a of anchor.slice().sort((p, q2) => p.n - q2.n)) {
    const small = a.n < MIN_LABEL, fs = small ? LABEL_SMALL : LABEL_BIG, { w, h } = labelSize(MAP.provs[a.k], fs);
    let pick = null;
    for (const [dx, dy] of offs) {
      const cx = a.ax + dx, cy = a.ay + dy, b = { x0: cx - w / 2, x1: cx + w / 2, y0: cy - h / 2, y1: cy + h / 2 };
      if (b.x0 < 0.3 || b.y0 < 0.3 || b.x1 > nx - 0.3 || b.y1 > ny - 0.3) continue;
      if (!small && v(Math.floor(cx), Math.floor(cy)) !== a.k) continue;
      if (boxes.some(o => overlap(o, b, LABEL_GAP)) || dots.some(o => (small || o.k !== a.k) && overlap(o, b, small ? 0.2 : 0))) continue;
      pick = { cx, cy, b }; break;
    }
    if (!pick) pick = { cx: a.ax, cy: a.ay, b: { x0: a.ax - w / 2, x1: a.ax + w / 2, y0: a.ay - h / 2, y1: a.ay + h / 2 }, forced: true };
    boxes.push(pick.b);
    out[a.k] = { k: a.k, name: MAP.provs[a.k], x: pick.cx, y: pick.cy, w, h, fs, small, ax: a.ax, ay: a.ay, box: pick.b, forced: !!pick.forced, leader: small && Math.hypot(pick.cx - a.ax, pick.cy - a.ay) > LEADER_MIN };
  }
  placedC.set(MAP, out);
  return out;
}
const labelSvg = L => {
  // 지시선: 기준점에서 글자 상자 가장 가까운 점까지
  const px = Math.min(L.box.x1, Math.max(L.box.x0, L.ax)), py = Math.min(L.box.y1, Math.max(L.box.y0, L.ay));
  return (L.leader ? `<path d="M${L.ax} ${L.ay}L${+px.toFixed(2)} ${+py.toFixed(2)}" stroke="#e2e8f0" stroke-width="0.25" pointer-events="none"/>` : '')
    + (L.small ? `<circle cx="${L.ax}" cy="${L.ay}" r="0.6" fill="#e2e8f0" stroke="#0b0f16" stroke-width="0.25" pointer-events="none"/>` : '')
    + `<text x="${+L.x.toFixed(2)}" y="${+(L.y + L.fs * 0.36).toFixed(2)}" text-anchor="middle" font-size="${L.fs}" font-weight="700" fill="#0b0f16" stroke="#e2e8f0" stroke-width="${L.small ? 0.5 : 0.6}" paint-order="stroke" pointer-events="none">${L.name}</text>`;
};
// SVG 문자열: 시도마다 path(data-prov 차례, 단계 색), 경계,해안, 고른 시도 테두리, 17 시도 이름(placeLabels)
export function mapSvg(MAP, stats, sel = -1, paths = mapPaths(MAP), summary = '') {
  const { nx, ny } = MAP.grid;
  const parts = MAP.provs.map((p, k) => {
    const s = stats[p] || { got: 0, n: 0 }, L = level(s.got, s.n);
    return `<path data-prov="${k}" d="${paths.fill[k]}" fill="${LEVEL_FILL[L]}" style="cursor:pointer"><title>🗺️ ${p} ${s.got}/${s.n}</title></path>`;
  }).join('');
  const labels = placeLabels(MAP).map(labelSvg).join('');
  const selP = sel >= 0 && paths.edge[sel] ? `<path d="${paths.edge[sel]}" fill="none" stroke="${SEL_STROKE}" stroke-width="0.9" stroke-linecap="round" pointer-events="none"/>` : '';
  return `<svg class="jmap" viewBox="0 0 ${nx} ${ny}" width="100%" style="max-width:340px;display:block;margin:4px auto" role="img" aria-label="${summary}">`
    + parts
    + `<path d="${paths.border}" fill="none" stroke="#0b0f16" stroke-width="0.35" pointer-events="none"/>`
    + `<path d="${paths.coast}" fill="none" stroke="#93c5fd" stroke-width="0.4" pointer-events="none"/>`
    + selP + labels + '</svg>';
}
