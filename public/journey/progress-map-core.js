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

// SVG 문자열: 시도마다 path(data-prov 차례, 단계 색), 경계,해안, 고른 시도 테두리. 큰 시도(칸 MIN_LABEL 이상)는 이름 글자
export const MIN_LABEL = 70;
export function mapSvg(MAP, stats, sel = -1, paths = mapPaths(MAP), summary = '') {
  const { nx, ny } = MAP.grid;
  const parts = MAP.provs.map((p, k) => {
    const s = stats[p] || { got: 0, n: 0 }, L = level(s.got, s.n);
    return `<path data-prov="${k}" d="${paths.fill[k]}" fill="${LEVEL_FILL[L]}" style="cursor:pointer"><title>🗺️ ${p} ${s.got}/${s.n}</title></path>`;
  }).join('');
  const labels = MAP.provs.map((p, k) => { const [x, y, n] = MAP.label[k]; return n >= MIN_LABEL ? `<text x="${x + 0.5}" y="${y + 1.2}" text-anchor="middle" font-size="3.4" font-weight="700" fill="#0b0f16" stroke="#e2e8f0" stroke-width="0.6" paint-order="stroke" pointer-events="none">${p}</text>` : ''; }).join('');
  const selP = sel >= 0 && paths.edge[sel] ? `<path d="${paths.edge[sel]}" fill="none" stroke="${SEL_STROKE}" stroke-width="0.9" stroke-linecap="round" pointer-events="none"/>` : '';
  return `<svg class="jmap" viewBox="0 0 ${nx} ${ny}" width="100%" style="max-width:300px;display:block;margin:4px auto" role="img" aria-label="${summary}">`
    + parts
    + `<path d="${paths.border}" fill="none" stroke="#0b0f16" stroke-width="0.35" pointer-events="none"/>`
    + `<path d="${paths.coast}" fill="none" stroke="#93c5fd" stroke-width="0.4" pointer-events="none"/>`
    + selP + labels + '</svg>';
}
