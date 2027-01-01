import { districtContext } from '../ui/district-context.js';
// 인구 시뮬레이션 대시보드 (서울 자치구 상세와 전국 17개 시도): 폰 앱(👪 인구)과 큰 창. Vite 번들 밖 모듈이라 부팅 JS에 들어가지 않는다.
// 데이터는 public/data/demography.json (npm run sim:demography, research/seoulsim/demography.mjs) 와
// public/data/korea-demography.json (npm run sim:korea, research/seoulsim/korea.mjs, 전국 탭을 처음 열 때 받는다).
// 2024년 통계로 첫 해만 보정하고 이후는 모형의 추정치다. 화면에도 추정치라고 밝힌다.
// API: createPopulation({ G, toast }) -> { open(tab), close, toggle, on(type, fn), at(year), yearNow(), guNow(), app }
//      app 은 폰 앱 등록 정의(window.__game.phoneApps), 'event' 는 { id, t, text, guName, e } 로 뉴스 모듈이 구독한다.
const D = globalThis.document, $ = id => D?.getElementById(id), U = p => new URL(p, D.baseURI).href;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const R = Math.round, F = Math.floor, X = Math.max, N = Math.min;
const fmtN = n => R(n).toLocaleString('ko-KR');
const man = n => { const a = Math.abs(n); return (n < 0 ? '-' : '') + (a >= 1e4 ? (a / 1e4).toFixed(a >= 1e6 ? 0 : 1).replace(/\.0$/, '') + '만' : fmtN(a)); };
const pct = (v, d = 1) => (v * 100).toFixed(d) + '%';
const sgn = (v, f = man) => (v > 0 ? '+' : '') + f(v);
const KEY = 'seoulworld-rpg.population.v1';
// 받침에 따라 로/으로 (ㄹ 받침은 로)
const ro = w => { const c = w.charCodeAt(w.length - 1) - 44032, j = c >= 0 && c < 11172 ? c % 28 : 0; return w + (j && j !== 8 ? '으로' : '로'); };
const ld = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };

const PROV_RULES = [
  [/서울/, '서울'], [/부산|해운대|광안리|서면|자갈치|센텀/, '부산'], [/대구|동성로|수성구|동대구/, '대구'],
  [/인천|송도|부평|영종|강화/, '인천'], [/광주광역시|광주\s|광주송정|상무지구/, '광주'], [/대전|유성|둔산/, '대전'],
  [/울산|태화강/, '울산'], [/세종/, '세종'],
  [/경기|수원|성남|판교|분당|고양|일산|용인|부천|안양|화성|동탄|평택|의정부|파주|김포|구리|남양주|하남|과천|광명|양평|가평/, '경기'],
  [/강원|강릉|속초|춘천|원주|평창|양양|인제|동해|삼척/, '강원'],
  [/충북|충청북|청주|충주|제천|단양|오송/, '충북'],
  [/충남|충청남|천안|아산|공주|보령|서산|당진|논산/, '충남'],
  [/전북|전라북|전주|군산|익산|남원|정읍/, '전북'],
  [/전남|전라남|여수|순천|목포|나주|광양|담양|해남/, '전남'],
  [/경북|경상북|경주|포항|안동|구미|김천|영주|울릉|독도/, '경북'],
  [/경남|경상남|창원|마산|진주|김해|양산|거제|통영/, '경남'],
  [/제주|서귀포|한라산|성산/, '제주'],
];

/** 지명 텍스트 또는 [lat, lon] 좌표에서 전국 17개 시도 인덱스를 찾는다 */
export function detectProvinceIndex(whereText, latLon, provinces = [], centroids = []) {
  if (!provinces?.length) return -1;
  const w = String(whereText || '').trim();
  if (w) {
    for (let i = 0; i < provinces.length; i++) if (w.includes(provinces[i])) return i;
    for (const [re, name] of PROV_RULES) if (re.test(w)) { const idx = provinces.indexOf(name); if (idx >= 0) return idx; }
  }
  if (Array.isArray(latLon) && Number.isFinite(latLon[0]) && Number.isFinite(latLon[1]) && centroids?.length) {
    let best = -1, bd = Infinity;
    for (let i = 0; i < centroids.length; i++) {
      const d = Math.hypot((latLon[0] - centroids[i][0]) * 111, (latLon[1] - centroids[i][1]) * 88);
      if (d < bd) { bd = d; best = i; }
    }
    if (bd <= 180) return best;
  }
  return -1;
}

/** 전국 17개 시도 시뮬레이션 특정 연도의 수도권, 비수도권 비중 및 고령화 요약 (모형 추정) */
export function summarizeKoreaYear(K, scenarioKey = 'official', yearIdx = 0) {
  const s = K?.scenarios?.[scenarioKey] || K?.scenarios?.baseline;
  if (!s || !s.years?.length || !s.prov?.length) return null;
  const i = N(X(0, F(Number.isFinite(+yearIdx) ? +yearIdx : 0)), s.years.length - 1);
  const pop = X(1, s.pop[i] || 0);
  const cap = [0, 3, 8].reduce((a, k) => a + (s.prov[k]?.pop?.[i] || 0), 0);
  const capitalShare = N(1, X(0, cap / pop));
  const old = s.prov.map(p => p.share65?.[i] || 0);
  const oK = old.indexOf(X(...old)), yK = old.indexOf(Math.min(...old));
  const gain = s.prov.map(p => (p.pop?.[0] > 0 ? p.pop[i] / p.pop[0] - 1 : 0));
  const gK = gain.indexOf(X(...gain));
  return {
    year: s.years[i], pop: s.pop[i], share65: s.share65[i],
    capitalShare, nonCapitalShare: 1 - capitalShare,
    oldest: { idx: oK, name: K.provinces[oK], share65: old[oK] },
    youngest: { idx: yK, name: K.provinces[yK], share65: old[yK] },
    bestKept: { idx: gK, name: K.provinces[gK], gain: gain[gK] },
  };
}

const T = {
  title: '인구 시뮬레이션', tabs: [['now', '지금'], ['future', '서울 미래'], ['gu', '자치구'], ['korea', '전국'], ['lives', '시민의 삶'], ['about', '방법']],
  kMetrics: [['chg', '인구 변화 (2025년 대비)'], ['s65', '65세 이상 비율'], ['net', '시도간 순이동'], ['off', '공식 추계와 차이']], kOff: '공식 추계 (2022년 기준 중위)',
  kNote: '시도마다 2024년 출생, 사망, 이동 통계로 첫 해를 맞추고 이후는 모형 결과입니다. 공식 추계와의 차이와 한계는 docs/research/KOREA-DEMOGRAPHY.md 에 있습니다.',
  est: '모형 추정', open: '대시보드 크게 보기', close: '닫기', play: '재생', pause: '멈춤', loading: '인구 자료를 불러오는 중',
  todayH: '오늘 서울에서 (자정부터 지금까지 추정)', yearH: '올해 서울 (모형 추정)',
  births: '출생', deaths: '사망', marriages: '혼인', divorces: '이혼', moves: '서울 안 이사', inM: '서울로 전입', outM: '서울 밖 전출',
  pop: '인구', hh: '가구', one: '1인 가구', s65: '65세 이상', s014: '0~14세', age: '평균 나이', tfr: '합계출산율', emp: '고용률(15~64세)',
  here: '지금 있는 곳', noGu: '서울 밖이거나 위치를 아직 모릅니다', rankOf: '서울 25개 구 중', scen: '시나리오', pyr: '인구 피라미드',
  male: '남', female: '여', metric: '기준', guMetrics: [['chg', '인구 변화율 (2025년 대비)'], ['s65', '65세 이상 비율'], ['births', '한 해 출생'], ['net', '순이동 (구 사이 포함)']],
  reroll: '다른 시민 보기', lifeNote: '실제 사람이 아닌, 시뮬레이션 속 가상의 서울 시민입니다.',
  aboutBody: '연 단위 개인 기반 모형(미시 시뮬레이션)입니다. 시민마다 나이, 성별, 혼인 상태, 배우자, 부모, 가구, 사는 곳, 학업과 일자리가 있고, 해마다 사망, 출생, 혼인, 이혼, 부모 집에서 독립, 노부모 합가, 이사, 서울 전출입, 진학, 취업, 은퇴가 일어납니다. 첫 해만 2024년 통계(합계출산율 0.58, 조사망률 5.7, 혼인 4.2만 건, 이동률 12.3%, 순유출 4.5만 명)에 맞추고, 그 뒤의 고령화와 인구 감소, 가구 변화는 모형이 만든 결과입니다.',
  valH: '검증', valCols: ['지표', '모형', '목표'], kinds: { calibrated: '보정', emergent: '결과', fitted: '적합' },
  srcH: '자료', diff: '모형 결과와 공식 추계의 차이는 문서 docs/research/DEMOGRAPHY.md 에 있습니다.',
  ev: {
    died: a => `${a}세에 세상을 떠남`, widowed: () => '배우자와 사별', child: s => (s ? '딸' : '아들') + ' 출생', married: a => `${a}세 배우자와 결혼`, divorced: () => '이혼',
    moved: g => g ? `${ro(g)} 이사` : '같은 구 안에서 이사', leftHome: g => `부모 집에서 독립, ${g}`, leftSeoul: () => '서울을 떠나 이사', joinedChild: g => `자녀 집으로 합가, ${g}`,
    university: () => '대학 입학', graduated: () => '대학 졸업', job: () => '취업', leftJob: () => '일을 쉼', retired: () => '은퇴',
  },
  ms: ['미혼', '기혼', '이혼', '사별'],
  news: {
    births: (g, n) => [`${g} 오늘 아기 약 ${n}명 태어날 듯`, `인구 모형 추정으로 ${g}에서는 하루 평균 ${n}명이 태어납니다.`],
    weds: (g, n) => [`${g} 오늘 약 ${n}쌍 결혼`, `인구 모형 추정으로 ${g}의 하루 평균 혼인은 ${n}쌍입니다.`],
    moves: (g, n) => [`${g} 오늘 약 ${fmtN(n)}명 이사`, `서울 안에서 집을 옮기는 사람이 하루 평균 ${fmtN(n)}명입니다 (${g}).`],
    aging: (g, s) => [`${g} 주민 ${s}`, `인구 모형 추정으로 ${g} 주민 ${s}입니다.`],
    peak: y => [`서울 가구 수 ${y}년 무렵 정점 (모형 추정)`, `인구 모형은 서울 가구 수가 ${y}년 무렵 가장 많고 이후 줄어든다고 봅니다.`],
  },
};

export async function createPopulation({ G = window.__game, toast = () => {} } = {}) {
  if (!$('pop-css')) D.head.appendChild(Object.assign(D.createElement('link'), { id: 'pop-css', rel: 'stylesheet', href: U('population/population.css') }));
  const J = await fetch(new URL('data/demography.json', D.baseURI)).then(r => r.json());
  const Y = J.years, NY = Y.length, S = J.seoul, GU = J.gu.names, sv = ld(), save = () => { try { localStorage.setItem(KEY, JSON.stringify(sv)); } catch {} };
  const subs = {}, on = (t, fn) => ((subs[t] ||= []).push(fn), () => { subs[t] = subs[t].filter(f => f !== fn); }), emit = (t, e) => (subs[t] || []).forEach(f => { try { f(e); } catch {} });

  // 시간: 실제 한국 시각의 연도와 연중 진행률로 모형 연도 사이를 보간한다 (2025년 1월 = 첫 해 시작).
  const kstNow = () => new Date(Date.now() + 9 * 36e5);
  const yearNow = () => { const d = kstNow(), y = d.getUTCFullYear(), s = Date.UTC(y, 0, 1), e = Date.UTC(y + 1, 0, 1); return y + (d - s) / (e - s); };
  const dayFrac = () => { const d = kstNow(); return (d.getUTCHours() * 3600 + d.getUTCMinutes() * 60 + d.getUTCSeconds()) / 86400; };
  const yi = y => N(NY - 1, X(0, F(y) - J.base));
  // 인구, 가구 같은 저량은 연말 값 사이를 보간, 출생 같은 유량은 그 해 값
  const stock = (k, y) => { const t = y - J.base - 1, i = F(t); if (i < 0) { const a = S[k][0]; return a; } if (i >= NY - 1) return S[k][NY - 1]; return S[k][i] + (S[k][i + 1] - S[k][i]) * (t - i); };
  const flow = (k, y) => S[k][yi(y)];
  const guNow = () => {
    try { const L = globalThis.__koopLib?.Dist, ll = G?.toLL?.(G.st.pos.x, G.st.pos.z); const d = L && ll && L.detectSeoulDistrictStrict(...ll); if (d?.name && GU.includes(d.name)) return d.name; } catch {}
    const w = $('where')?.textContent || ''; return GU.find(g => w.includes(g)) || null;
  };

  // 공통 그림: 피라미드, 선 그래프, 작은 막대
  const pyramid = (i, w = 280, h = 190) => {
    const [m, f] = J.pyramid[i], mx = X(1, ...m, ...f), bh = h / 21, cx = w / 2, sc = (cx - 22) / mx;
    let s = `<svg class=pp-pyr viewBox="0 0 ${w} ${h + 14}" width=100%>`;
    for (let b = 0; b < 21; b++) {
      const y = h - (b + 1) * bh, lm = m[b] * sc, lf = f[b] * sc, old = b >= 13;
      s += `<rect x=${(cx - 12 - lm).toFixed(1)} y=${y.toFixed(1)} width=${lm.toFixed(1)} height=${(bh - 1).toFixed(1)} rx=1.5 fill=${old ? '#60a5fa' : '#3b82f6'} opacity=${old ? .75 : 1} />`;
      s += `<rect x=${cx + 12} y=${y.toFixed(1)} width=${lf.toFixed(1)} height=${(bh - 1).toFixed(1)} rx=1.5 fill=${old ? '#f9a8d4' : '#ec4899'} opacity=${old ? .75 : 1} />`;
      if (b % 2 === 0) s += `<text x=${cx} y=${(y + bh - 2).toFixed(1)} text-anchor=middle>${b === 20 ? '100+' : b * 5}</text>`;
    }
    return s + `<text x=4 y=${h + 12} class=lg>${T.male} ${man(m.reduce((a, b) => a + b, 0))}</text><text x=${w - 4} y=${h + 12} text-anchor=end class=lg>${T.female} ${man(f.reduce((a, b) => a + b, 0))}</text></svg>`;
  };
  const lines = (series, mark, w = 300, h = 110, fmt = man) => {
    const all = series.flatMap(s => s.v), lo = Math.min(...all), hi = Math.max(...all), px = i => 26 + (i / (X(1, NY - 1))) * (w - 34), py = v => 8 + (h - 24) * (1 - (v - lo) / (hi - lo || 1));
    let s = `<svg class=pp-ln viewBox="0 0 ${w} ${h}" width=100%><text x=2 y=12>${fmt(hi)}</text><text x=2 y=${h - 14}>${fmt(lo)}</text>`;
    for (const k of [0, F((NY - 1) / 2), NY - 1]) s += `<text x=${px(k)} y=${h - 2} text-anchor=middle>${Y[k]}</text>`;
    if (mark != null) s += `<line x1=${px(mark)} x2=${px(mark)} y1=6 y2=${h - 16} class=mk />`;
    for (const sr of series) s += `<polyline fill=none stroke=${sr.c} stroke-width=${sr.w || 2} points="${sr.v.map((v, i) => px(i).toFixed(1) + ',' + py(v).toFixed(1)).join(' ')}" ${sr.d ? 'stroke-dasharray=4,3' : ''}/>`;
    return s + '</svg>';
  };
  const spark = (v, c = '#38bdf8', w = 90, h = 26) => { const lo = Math.min(...v), hi = Math.max(...v); return `<svg viewBox="0 0 ${w} ${h}" width=${w} height=${h}><polyline fill=none stroke=${c} stroke-width=1.6 points="${v.map((x, i) => (i / (X(1, v.length - 1)) * w).toFixed(1) + ',' + (2 + (h - 4) * (1 - (x - lo) / (hi - lo || 1))).toFixed(1)).join(' ')}"/></svg>`; };
  const tile = (l, v, d, cls = '') => `<div class="pp-t ${cls}"><small>${l}</small><b>${v}</b>${d ? `<em>${d}</em>` : ''}</div>`;

  // 똑똑한 요약: 고른 해의 숫자에서 문장을 만든다
  const insights = i => {
    const o = [], s65 = S.share65[i], k = s65 > 0 ? R(1 / s65) : 0, bd = S.deaths[i] / X(1, S.births[i]);
    if (k) o.push(`${Y[i]}년 서울은 약 ${k}명 중 1명이 65세 이상입니다 (${pct(s65)}).`);
    o.push(bd > 1 ? `사망이 출생보다 ${bd.toFixed(1)}배 많아 자연감소가 ${man(S.deaths[i] - S.births[i])}명입니다.` : `출생이 사망보다 많습니다.`);
    const g65 = J.gu.share65[i], old = g65.indexOf(X(...g65)), young = g65.indexOf(Math.min(...g65));
    o.push(`가장 나이 든 구는 ${GU[old]} (${pct(g65[old])}), 가장 젊은 구는 ${GU[young]} (${pct(g65[young])}).`);
    const pk = S.households.indexOf(X(...S.households));
    o.push(i < pk ? `가구 수는 모형 추정으로 ${Y[pk]}년 무렵 정점에 이릅니다. 인구는 줄어도 1인 가구가 늘기 때문입니다.` : `가구 수는 ${Y[pk]}년 정점을 지나 줄고 있습니다. 1인 가구는 ${pct(S.onePersonShare[i])}입니다.`);
    const ch = S.pop[0] > 0 ? S.pop[i] / S.pop[0] - 1 : 0; if (i > 0) o.push(`${Y[0]}년보다 인구가 ${pct(Math.abs(ch))} ${ch < 0 ? '줄었습니다' : '늘었습니다'} (${sgn(S.pop[i] - S.pop[0])}명).`);
    return o;
  };

  // 화면 상태
  let tab = sv.tab || 'now', sel = yi(yearNow()), scen = 'baseline', metric = 'chg', story = sv.story ?? 0, playT = 0, liveT = 0, el = null, A = [];
  const act = fn => (A.push(fn), A.length - 1);
  const B = (l, fn, c = '') => `<button class="pp-b ${c}" data-k=${act(fn)}>${l}</button>`;

  const vNow = () => {
    const y = yearNow(), i = yi(y), df = dayFrac(), d = k => flow(k, y) / 365, g = guNow();
    let h = `<div class=pp-h3>${T.todayH}</div><div class=pp-tiles>`
      + tile('👶 ' + T.births, fmtN(d('births') * df), `하루 약 ${fmtN(d('births'))}명`) + tile('🕯️ ' + T.deaths, fmtN(d('deaths') * df), `하루 약 ${fmtN(d('deaths'))}명`)
      + tile('💍 ' + T.marriages, fmtN(d('marriages') * df) + '쌍', `하루 약 ${fmtN(d('marriages'))}쌍`) + tile('📦 ' + T.moves, fmtN(d('movesWithinSeoul') * df), `하루 약 ${fmtN(d('movesWithinSeoul'))}명`)
      + tile('🚚 ' + T.inM, fmtN(d('inMigrants') * df)) + tile('🏃 ' + T.outM, fmtN(d('outMigrants') * df)) + '</div>';
    h += `<div class=pp-h3>${T.yearH} ${F(y)}</div><div class=pp-tiles>`
      + tile(T.pop, man(stock('pop', y)) + '명', sgn(stock('pop', y) - stock('pop', J.base + 1)) + '명 (2025년 말 대비)') + tile(T.hh, man(stock('households', y)), T.one + ' ' + pct(stock('onePersonShare', y)))
      + tile(T.s65, pct(stock('share65', y)), T.s014 + ' ' + pct(stock('share0to14', y))) + tile(T.tfr, flow('tfr', y).toFixed(2), T.age + ' ' + stock('meanAge', y).toFixed(1) + '세') + '</div>';
    if (g) {
      const k = GU.indexOf(g), p = J.gu.pop[i][k], r65 = [...J.gu.share65[i]].sort((a, b) => b - a).indexOf(J.gu.share65[i][k]) + 1;
      h += `<div class=pp-card><div class=pp-h3>📍 ${T.here}: ${esc(g)}</div><div class=pp-row><span>${T.pop} ${man(p)}명</span>${spark(J.gu.pop.map(r => r[k]))}</div>`
        + `<div class=pp-m>${T.s65} ${pct(J.gu.share65[i][k])} (${T.rankOf} ${r65}번째로 높음), 올해 출생 약 ${fmtN(J.gu.births[i][k])}명, 순이동 ${sgn(J.gu.netMove[i][k])}명</div>`
        + `<div class=pp-m>${Y.at(-1)}년 ${esc(g)} 인구 ${man(J.gu.pop[NY - 1][k])}명 (${sgn(J.gu.pop[NY - 1][k] / X(1, J.gu.pop[0][k]) - 1, v => pct(v))})</div></div>`;
    } else h += `<div class=pp-m>${T.noGu}</div>`;
    return h;
  };
  const vFuture = () => {
    const i = sel, sc = J.scenarios[scen], P0 = X(1, S.pop[0]);
    let h = `<div class=pp-yr><b>${Y[i]}</b><input type=range min=0 max=${NY - 1} value=${i} id=pp-y>${B(playT ? '⏸ ' + T.pause : '▶ ' + T.play, () => (playT ? stop() : play()), 'k')}</div>`;
    h += '<div class=pp-tiles>' + tile(T.pop, man(S.pop[i]) + '명', sgn(S.pop[i] / P0 - 1, v => pct(v)))
      + tile(T.s65, pct(S.share65[i]), T.age + ' ' + S.meanAge[i].toFixed(1)) + tile(T.births + ' / ' + T.deaths, man(S.births[i]) + ' / ' + man(S.deaths[i]), T.tfr + ' ' + S.tfr[i].toFixed(2))
      + tile(T.hh, man(S.households[i]), T.one + ' ' + pct(S.onePersonShare[i])) + '</div>';
    h += `<div class=pp-card><div class=pp-h3>💡 ${Y[i]}년 요약 (${T.est})</div>${insights(i).map(s => `<div class=pp-ins>${esc(s)}</div>`).join('')}</div>`;
    h += `<div class=pp-card><div class=pp-h3>${T.pyr} ${Y[i]}</div>${pyramid(i)}</div>`;
    h += `<div class=pp-card><div class=pp-h3>${T.scen}</div><div class=pp-chips>${Object.entries(J.scenarios).map(([k, s]) => `<button class="pp-chip${k === scen ? ' on' : ''}" data-k=${act(() => { scen = k; draw(); })}>${esc(s.label.split(':')[0])}</button>`).join('')}</div>`
      + `<div class=pp-m>${esc(sc?.label || '')}</div>`
      + (sc ? lines(Object.entries(J.scenarios).map(([k, s]) => ({ v: s.pop, c: k === scen ? '#38bdf8' : '#475569', w: k === scen ? 2.6 : 1.2 })), i) : '')
      + (sc ? `<div class=pp-m>${Y.at(-1)}년: ${T.pop} ${man(sc.pop.at(-1))}명, ${T.births} ${man(sc.births.at(-1))}명, ${T.tfr} ${sc.tfr.at(-1).toFixed(2)}, ${T.s65} ${pct(sc.share65.at(-1))}</div>` : '') + '</div>';
    return h;
  };
  const vGu = () => {
    const i = sel, P = J.gu.pop, val = k => metric === 'chg' ? P[i][k] / X(1, P[0][k]) - 1 : metric === 's65' ? J.gu.share65[i][k] : metric === 'births' ? J.gu.births[i][k] : J.gu.netMove[i][k];
    const show = v => metric === 'chg' ? sgn(v, x => pct(x)) : metric === 's65' ? pct(v) : metric === 'births' ? fmtN(v) + '명' : sgn(v) + '명';
    const ord = GU.map((_, k) => k).sort((a, b) => val(b) - val(a)), mx = X(...ord.map(k => Math.abs(val(k)))) || 1, here = guNow();
    return `<div class=pp-yr><b>${Y[i]}</b><input type=range min=0 max=${NY - 1} value=${i} id=pp-y></div><div class=pp-chips>${T.guMetrics.map(([k, l]) => `<button class="pp-chip${k === metric ? ' on' : ''}" data-k=${act(() => { metric = k; draw(); })}>${l}</button>`).join('')}</div>`
      + ord.map((k, r) => { const v = val(k), w = Math.abs(v) / mx * 100; return `<div class="pp-bar${GU[k] === here ? ' me' : ''}"><span class=n>${r + 1}. ${esc(GU[k])}</span><span class=t><i style="width:${w.toFixed(1)}%;background:${v < 0 ? '#f87171' : '#34d399'}"></i></span><span class=v>${show(v)}</span></div>`; }).join('')
      + `<div class=pp-m>${T.est}. 구별 차이는 시작 인구 구성과 주거 용량에 따른 이사에서 나옵니다.</div>`;
  };
  const lifeText = s => {
    const [sex, a0, g0, ms0, ev] = s, by = J.base - a0; let cur = g0;
    const line = ([y, c, x]) => { let t; if (c === 'moved' || c === 'leftHome' || c === 'joinedChild') { const same = x === cur; cur = x; t = c === 'moved' ? T.ev.moved(same ? '' : GU[x]) : T.ev[c](GU[x]); } else t = (T.ev[c] || (() => c))(x); return `<li><b>${y}</b> ${y - by}세, ${esc(t)}</li>`; };
    return `<div class=pp-card><div class=pp-h3>🧑 ${by}년생 ${sex ? '여성' : '남성'}, ${esc(GU[g0] || '')} (${J.base}년 ${a0}세, ${T.ms[ms0]})</div><ol class=pp-life>` + ev.map(line).join('') + '</ol></div>';
  };
  const vLives = () => { const st = J.stories, k = ((story % st.length) + st.length) % st.length; return lifeText(st[k]) + lifeText(st[(k + 1) % st.length]) + B('🔀 ' + T.reroll, () => { story = (story + 2) % st.length; sv.story = story; save(); draw(); }) + `<div class=pp-m>${T.lifeNote}</div>`; };
  const vAbout = () => `<div class=pp-card><div class=pp-m>${esc(T.aboutBody)}</div></div><div class=pp-card><div class=pp-h3>${T.valH}</div><table class=pp-val><tr>${T.valCols.map(c => `<th>${c}</th>`).join('')}<th></th></tr>`
    + J.validation.map(([n, s, t, k]) => `<tr><td>${esc(n)}</td><td>${typeof s === 'number' ? (Math.abs(s) >= 100 ? fmtN(s) : s.toFixed(3)) : s}</td><td>${typeof t === 'number' ? (Math.abs(t) >= 100 ? fmtN(t) : t) : t}</td><td><small>${T.kinds[k] || k}</small></td></tr>`).join('') + `</table><div class=pp-m>${T.diff}</div></div>`
    + `<div class=pp-card><div class=pp-h3>${T.srcH}</div>${J.sources.map(s => `<div class=pp-m>${esc(s)}</div>`).join('')}<div class=pp-m>${esc(J.note)}</div></div>`;
  // 전국 17개 시도: 처음 열 때 korea-demography.json 을 받는다
  let K = null, kLoad = null, ksel = -1, kscen = 'official', kmet = 'chg';
  const kGet = () => kLoad ||= fetch(new URL('data/korea-demography.json', D.baseURI)).then(r => r.json()).then(j => { K = j; ksel = j.scenarios.baseline.years.length - 1; draw(); }).catch(() => { kLoad = null; });
  const provNow = () => {
    if (guNow()) return 0;
    const w = $('where')?.textContent || '';
    let ll = null;
    try { ll = G?.st?.pos ? G.toLL?.(G.st.pos.x, G.st.pos.z) : null; } catch {}
    return detectProvinceIndex(w, ll, K?.provinces, K?.centroids);
  };
  const kMap = (vals, col, me) => {
    const c = K.centroids, la = c.map(v => v[0]), lo = c.map(v => v[1]), x0 = Math.min(...lo) - .4, x1 = X(...lo) + .4, y0 = Math.min(...la) - .5, y1 = X(...la) + .4, w = 250, h = 250 * (y1 - y0) / ((x1 - x0) * .82);
    const px = l => ((l - x0) / (x1 - x0) * w).toFixed(1), py = l => ((y1 - l) / (y1 - y0) * h).toFixed(1), mx = X(1, ...K.scenarios[kscen].prov.map(p => p.pop[0]));
    // 수도권처럼 가까운 원이 겹치지 않게 반지름은 인구 제곱근, 이름은 원 아래
    const rad = k => 7 + 17 * Math.sqrt(X(0, K.scenarios[kscen].prov[k].pop[0]) / mx), ord = c.map((_, k) => k).sort((a, b) => rad(b) - rad(a));
    // 큰 원부터 그려 작은 원(서울 옆 경기 등)이 가려지지 않게 하고, 이름은 원을 다 그린 뒤 위에 쓴다
    return `<svg class=pp-ln viewBox="0 0 ${w} ${h.toFixed(0)}" width=100% style="max-height:420px">` + ord.map(k => `<circle cx=${px(c[k][1])} cy=${py(c[k][0])} r=${rad(k).toFixed(1)} fill=${col(vals[k])} opacity=.88 stroke=${k === me ? '#fbbf24' : '#0b101c'} stroke-width=${k === me ? 3 : 1}><title>${K.provinces[k]}</title></circle>`).join('')
      + ord.map(k => `<text x=${px(c[k][1])} y=${(+py(c[k][0]) + 3).toFixed(1)} text-anchor=middle style="font-size:11px;fill:#f8fafc;font-weight:700;paint-order:stroke;stroke:#0b101c;stroke-width:2px">${K.provinces[k]}</text>`).join('') + (me >= 0 ? `<text x=4 y=14 style="font-size:12px;fill:#fbbf24">📍 ${K.provinces[me]}</text>` : '') + '</svg>';
  };
  const vKorea = () => {
    if (!K) { kGet(); return `<div class=pp-m>${T.loading}</div>`; }
    const s = K.scenarios[kscen] || K.scenarios.baseline, KY = s.years, NK = KY.length, i = N(X(ksel, 0), NK - 1), P = s.prov, me = provNow(), off = K.official;
    const offAt = (k, y) => { const t = off.years, v = k < 0 ? off.national : off.pop[k]; if (y <= t[0]) return v[0]; for (let j = 1; j < t.length; j++) if (y <= t[j]) return v[j - 1] + (v[j] - v[j - 1]) * (y - t[j - 1]) / (t[j] - t[j - 1]); return v.at(-1); };
    const val = k => kmet === 'chg' ? P[k].pop[i] / X(1, P[k].pop[0]) - 1 : kmet === 's65' ? P[k].share65[i] : kmet === 'net' ? P[k].net[i] : P[k].pop[i] / X(1, offAt(k, KY[i])) - 1;
    const show = v => kmet === 's65' ? pct(v) : kmet === 'net' ? sgn(v) + '명' : sgn(v, x => pct(x));
    const vals = K.provinces.map((_, k) => val(k)), lo = Math.min(...vals), hi = X(...vals);
    const col = v => { if (kmet === 's65') { const t = (v - lo) / (hi - lo || 1); return `hsl(${(170 - 150 * t).toFixed(0)},70%,${(45 + 5 * t).toFixed(0)}%)`; } const t = N(1, Math.abs(v) / X(Math.abs(lo), Math.abs(hi), 1e-9)); return v < 0 ? `hsl(0,75%,${(70 - 25 * t).toFixed(0)}%)` : `hsl(160,60%,${(70 - 28 * t).toFixed(0)}%)`; };
    const ord = K.provinces.map((_, k) => k).sort((a, b) => vals[b] - vals[a]), mxv = X(...vals.map(Math.abs)) || 1;
    const sum = summarizeKoreaYear(K, kscen, i);
    const ins = [`${KY[i]}년 전국 인구 ${man(s.pop[i])}명, 10명 중 ${R(s.share65[i] * 10)}명이 65세 이상 (${pct(s.share65[i])}).`,
      `수도권(서울, 인천, 경기) ${pct(sum.capitalShare)}, 비수도권 ${pct(sum.nonCapitalShare)} 비중입니다.`,
      `가장 나이 든 시도는 ${sum.oldest.name} (${pct(sum.oldest.share65)}), 가장 젊은 곳은 ${sum.youngest.name} (${pct(sum.youngest.share65)}).`];
    if (i > 0) ins.push(`2025년보다 가장 잘 버틴 곳은 ${sum.bestKept.name} (${sgn(sum.bestKept.gain, x => pct(x))}).`);
    ins.push(`공식 추계와 비교하면 ${sgn(s.pop[i] / X(1, offAt(-1, KY[i])) - 1, x => pct(x))} 차이입니다 (${esc(s.label.split(':')[0])}).`);
    if (K.od) ins.push(`서울을 떠나는 사람의 ${pct(K.od[0][8], 0)}는 경기로 갑니다 (2024년 통계에 맞춤).`);
    let h = `<div class=pp-yr><b>${KY[i]}</b><input type=range min=0 max=${NK - 1} value=${i} id=pp-ky></div>`;
    h += '<div class=pp-tiles>' + tile('🇰🇷 ' + T.pop, man(s.pop[i]) + '명', sgn(s.pop[i] / X(1, s.pop[0]) - 1, v => pct(v))) + tile(T.s65, pct(s.share65[i]), '중위연령 ' + s.medianAge[i] + '세')
      + tile(T.births + ' / ' + T.deaths, man(s.births[i]) + ' / ' + man(s.deaths[i]), T.tfr + ' ' + s.tfr[i].toFixed(2)) + tile('🚚 시도간 이동', man(s.movers[i]) + '명', '한 해') + '</div>';
    h += `<div class=pp-card><div class=pp-h3>💡 ${KY[i]}년 전국 (${T.est})</div>${ins.map(t => `<div class=pp-ins>${esc(t)}</div>`).join('')}</div>`;
    h += `<div class=pp-chips>${Object.entries(K.scenarios).map(([k, v]) => `<button class="pp-chip${k === kscen ? ' on' : ''}" data-k=${act(() => { kscen = k; draw(); })}>${esc(v.label.split(':')[0])}</button>`).join('')}</div><div class=pp-m>${esc(s.label)}</div>`;
    const W = 300, H = 110, all = [...Object.values(K.scenarios).flatMap(v => v.pop), ...off.national], vlo = Math.min(...all), vhi = X(...all), qx = y => 26 + (y - KY[0]) / X(1, KY.at(-1) - KY[0]) * (W - 34), qy = v => 8 + (H - 24) * (1 - (v - vlo) / (vhi - vlo || 1));
    h += `<div class=pp-card><svg class=pp-ln viewBox="0 0 ${W} ${H}" width=100%><text x=2 y=12>${man(vhi)}</text><text x=2 y=${H - 14}>${man(vlo)}</text>${[KY[0], KY.at(-1)].map(y => `<text x=${qx(y)} y=${H - 2} text-anchor=middle>${y}</text>`).join('')}<line x1=${qx(KY[i])} x2=${qx(KY[i])} y1=6 y2=${H - 16} class=mk />`
      + Object.entries(K.scenarios).map(([k, v]) => `<polyline fill=none stroke=${k === kscen ? '#38bdf8' : '#475569'} stroke-width=${k === kscen ? 2.6 : 1.2} points="${v.pop.map((p, j) => qx(KY[j]).toFixed(1) + ',' + qy(p).toFixed(1)).join(' ')}"/>`).join('')
      + `<polyline fill=none stroke=#fbbf24 stroke-width=1.6 stroke-dasharray=4,3 points="${[KY[0], ...off.years.filter(y => y > KY[0])].map(y => qx(y).toFixed(1) + ',' + qy(offAt(-1, y)).toFixed(1)).join(' ')}"/>` + `</svg><div class=pp-m><span style="color:#fbbf24">┄</span> ${T.kOff}</div></div>`;
    h += `<div class=pp-chips>${T.kMetrics.map(([k, l]) => `<button class="pp-chip${k === kmet ? ' on' : ''}" data-k=${act(() => { kmet = k; draw(); })}>${l}</button>`).join('')}</div>`;
    h += `<div class=pp-card>${kMap(vals, col, me)}</div>`;
    h += ord.map((k, r) => `<div class="pp-bar${k === me ? ' me' : ''}"><span class=n>${r + 1}. ${esc(K.provinces[k])}</span><span class=t><i style="width:${(Math.abs(vals[k]) / mxv * 100).toFixed(1)}%;background:${kmet === 's65' ? col(vals[k]) : vals[k] < 0 ? '#f87171' : '#34d399'}"></i></span><span class=v>${show(vals[k])}</span></div>`).join('');
    return h + `<div class=pp-m>${T.est}. ${esc(T.kNote)}</div>`;
  };
  const views = { now: vNow, future: vFuture, gu: vGu, korea: vKorea, lives: vLives, about: vAbout };

  function draw() {
    if (!el) return; A = [];
    const body = el.querySelector('.pp-body'), y0 = body.scrollTop;
    el.querySelector('.pp-tabs').innerHTML = T.tabs.map(([k, l]) => `<button class="${k === tab ? 'on' : ''}" data-k=${act(() => { tab = k; sv.tab = k; save(); stop(); draw(); el.querySelector('.pp-body').scrollTop = 0; })}>${l}</button>`).join('');
    body.innerHTML = views[tab]();
    body.scrollTop = y0;
    const r = body.querySelector('#pp-y'); if (r) r.oninput = () => { sel = +r.value; stop(); draw(); };
    const rk = body.querySelector('#pp-ky'); if (rk) rk.oninput = () => { ksel = +rk.value; draw(); };
  }
  function build() {
    el = D.createElement('div'); el.id = 'pp-win';
    el.innerHTML = `<div class=pp-hd><b>👪 ${T.title}</b><span class=pp-est>${T.est}</span><button class=pp-x>✕</button></div><div class=pp-tabs></div><div class=pp-body></div>`;
    D.body.appendChild(el); G?.ui?.addBusy?.(() => isOpen());
    el.onclick = e => { const b = e.target.closest('[data-k]'); if (b) A[+b.dataset.k]?.(); };
    el.querySelector('.pp-x').onclick = () => close();
    el.addEventListener('keydown', e => e.stopPropagation()); el.addEventListener('wheel', e => e.stopPropagation(), { passive: true });
  }
  const play = () => { stop(); if (sel >= NY - 1) sel = 0; playT = setInterval(() => { sel++; if (sel >= NY - 1) { sel = NY - 1; stop(); } draw(); }, 650); draw(); };
  function stop() { if (playT) { clearInterval(playT); playT = 0; } }
  function open(t) {
    if (!el) build(); if (t) tab = t; districtContext(el, G); el.classList.add('on'); D.exitPointerLock?.();
    clearInterval(liveT); liveT = setInterval(() => tab === 'now' && draw(), 1000); draw();
  }
  function close() { stop(); clearInterval(liveT); el?.classList.remove('on'); }
  const isOpen = () => !!el?.classList.contains('on');
  const toggle = t => (isOpen() && (!t || t === tab) ? close() : open(t));
  D.addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen()) { close(); e.stopPropagation(); } }, true);

  // 폰 앱: 작은 화면용 요약과 큰 창 열기
  const app = {
    id: 'pop', e: '👪', l: '인구', c: '#0f766e', live: 1,
    render(ui) {
      const y = yearNow(), i = yi(y), df = dayFrac(), d = k => flow(k, y) / 365, g = guNow(), k = g ? GU.indexOf(g) : -1;
      return ui.card(`👪 ${T.yearH} ${F(y)}`, ui.m(`${T.pop} <b>${man(stock('pop', y))}</b>명, ${T.s65} <b>${pct(stock('share65', y))}</b>, ${T.tfr} <b>${flow('tfr', y).toFixed(2)}</b>`))
        + ui.card(T.todayH, `<div class=pp-mini>👶 ${fmtN(d('births') * df)}  🕯️ ${fmtN(d('deaths') * df)}  💍 ${fmtN(d('marriages') * df)}  📦 ${fmtN(d('movesWithinSeoul') * df)}</div>`)
        + (k >= 0 ? ui.card('📍 ' + esc(g), ui.m(`${T.pop} ${man(J.gu.pop[i][k])}명, ${T.s65} ${pct(J.gu.share65[i][k])}, ${Y.at(-1)}년 ${man(J.gu.pop[NY - 1][k])}명`)) : '')
        + ui.card('💡', ui.m(esc(insights(N(NY - 1, i + 5))[0]))) + `<div style="padding:4px 2px">${pyramid(i, 260, 150)}</div>`
        + ui.btn('📊 ' + T.open, () => open('future')) + ui.btn('🇰🇷 전국 17개 시도', () => open('korea'), 'k') + ui.btn('🧑 ' + T.tabs[4][1], () => open('lives'), 'k') + ui.note(T.est + '. ' + T.aboutBody.slice(0, 64) + '...');
    },
  };

  // 생활 사건 알림: 지금 있는 구의 하루 추정치로 몇 분마다 한 건. 뉴스 모듈이 있으면 티커에도 올린다.
  let evN = 0;
  const lifeEvent = () => {
    const y = yearNow(), i = yi(y), g = guNow() || GU[F(Math.random() * GU.length)], k = GU.indexOf(g), kind = evN++ % 4;
    let pair;
    if (kind === 0) pair = T.news.births(g, X(1, R(J.gu.births[i][k] / 365)));
    else if (kind === 1) pair = T.news.weds(g, X(1, R(S.marriages[i] / 365 * J.gu.pop[i][k] / S.pop[i])));
    else if (kind === 2) pair = T.news.moves(g, R(S.movesWithinSeoul[i] / 365 * J.gu.pop[i][k] / S.pop[i]));
    else { const s = J.gu.share65[i][k]; pair = T.news.aging(g, s > 0 ? `${R(1 / s)}명 중 1명은 65세 이상` : ''); }
    const e = { id: 'pop-' + Date.now(), t: Date.now(), text: pair[0], body: pair[1], guName: g, e: ['👶', '💍', '📦', '🧓'][kind] };
    emit('event', e);                                         // 뉴스 모듈(public/news)이 __game.population 을 구독해 띠와 폰 뉴스에 올린다
  };
  // 출생, 혼인 수 같은 숫자 소식은 뉴스에서 뺐다(재미가 덜함). lifeEvent 는 남겨 두지만 저절로 돌리지 않는다
  void lifeEvent;

  const api = { data: J, open, close, toggle, on, app, yearNow, guNow, get isOpen() { return isOpen(); }, at: y => ({ pop: stock('pop', y), share65: stock('share65', y), households: stock('households', y), births: flow('births', y), deaths: flow('deaths', y) }) };
  if (G) {
    (G.phoneApps ||= []); if (!G.phoneApps.some(a => a.id === app.id)) G.phoneApps.push(app); G.population = api;
    // 폰이 이미 만들어졌으면(#ph 있음) 바로 붙이고, 아니면 폰이 만들어질 때 phoneApps 에서 읽는다
    const hook = setInterval(() => { if ($('ph')) { clearInterval(hook); G.phone?.().then(p => p.addApp?.(app)); } }, 2000); setTimeout(() => clearInterval(hook), 6e5);
  }
  return api;
}
