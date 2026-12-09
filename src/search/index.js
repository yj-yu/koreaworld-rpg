import './search.css';

const R = 6378137, P = Math.PI, D = P / 180, RD = R * D, CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
export const SEOUL_BOUNDS = { latMin: 37.41, latMax: 37.71, lonMin: 126.75, lonMax: 127.2 };
export const KOREA_BOUNDS = { latMin: 33.02, latMax: 38.68, lonMin: 124.48, lonMax: 131.97 };
export const inSeoul = (a, o) => a >= 37.41 && a <= 37.71 && o >= 126.75 && o <= 127.2;
export const inKorea = (a, o) => a >= 33.02 && a <= 38.68 && o >= 124.48 && o <= 131.97;
export const mercToWgs = (x, y) => ({ lon: x / 111319.4908, lat: (2 * Math.atan(Math.exp(y / 6378137)) - Math.PI / 2) * 57.2957795 });
export const wgsToMerc = (a, o) => ({ mx: o * RD, my: Math.log(Math.tan(P / 4 + a * D / 2)) * R });
export const buildNaverMapUrl = (a, o, z = 16) => { const m = wgsToMerc(a, o); return `https://map.naver.com/p/?c=${m.mx.toFixed(2)},${m.my.toFixed(2)},${z},0,0,0,dh`; };
export const buildKakaoMapUrl = (a, o, n = 'SeoulWorld') => `https://map.kakao.com/link/map/${encodeURIComponent(n)},${a.toFixed(6)},${o.toFixed(6)}`;
export const toChoseong = s => s.replace(/[가-힣]/g, c => CHO[(c.charCodeAt(0) - 44032) / 588 | 0]);
export const matchKorean = (t, q) => !(q = (q || '').toLowerCase().replace(/\s+/g, '')) || (t = (t || '').toLowerCase().replace(/\s+/g, '')).includes(q) || toChoseong(t).includes(q);

export function parseExternalMapInput(raw) {
  const t = (raw || '').trim();
  if (!t) return null;
  let a, o, lb, m;
  const M = r => (m = t.match(r));
  const src = M(/naver/i) ? 'Naver Map' : M(/kakao/i) ? 'KakaoMap' : M(/google/i) ? 'Google Maps' : '좌표';
  if (M(/\/link\/\w+\/(?:([^,/?#]+),)?([-\d.]+),([-\d.]+)/)) [, lb, a, o] = m;
  else if (M(/urlX=([-\d.]+).*urlY=([-\d.]+)/i)) o = 127 + (m[1] - 5e5) / 220594, a = 38 + (m[2] - 125e4) / 277475;
  else if (M(/(?:[?&/](?:c|q|ll)=|@|^)([-\d.]+)[,\s]+([-\d.]+)/i)) [, a, o] = m;
  else if (M(/[?&](?:lat|y)=([-\d.]+)/i) && (a = m[1], M(/[?&](?:lng|lon|x)=([-\d.]+)/i))) o = m[1];
  else return null;
  a = +a; o = +o;
  lb ||= M(/\/(?:search|place)\/([^/@?#]+)/)?.[1];
  if (a > 1e3) ({ lat: a, lon: o } = mercToWgs(a, o));
  else if (a > 120 && o < 42) [a, o] = [o, a];
  try { lb &&= decodeURIComponent(lb.replace(/\+/g, ' ')); } catch {}
  const ok = inKorea(a, o);
  return a + o ? { ok, outOfBounds: !ok, inSeoul: inSeoul(a, o), lat: a, lon: o, label: lb || src, source: src } : null;
}

export const QUICK_JUMPS = '광화문|강남 테헤란로|상암 DMC|노들섬|타워팰리스|창덕궁|북악스카이웨이|반포한강'.split('|').map((n, k) => [
  n, 37 + [572, 499, 581, 518, 487, 578, 597, 512][k] / 1e3, 126 + [977, 1031, 890, 958, 1053, 990, 971, 998][k] / 1e3,
]);
export const KOREA_QUICK_JUMPS = '과천 청사|판교역|수원 화성|인천 송도|강릉 경포대|대전 성심당|부산 해운대|제주 성산일출봉'.split('|').map((n, k) => [
  n, [37.4264, 37.3948, 37.2825, 37.3925, 37.7954, 36.3277, 35.1587, 33.4581][k], [126.9898, 127.1112, 127.0137, 126.6388, 128.9086, 127.4273, 129.1604, 126.9425][k],
]);
export const formatShareLocation = (n, a, o) => `${n || 'SeoulWorld'} (${a.toFixed(4)},${o.toFixed(4)}) ${buildNaverMapUrl(a, o)}`;

export function createSearchManager({ manifest, st, teleport, onToast, bridges, map, streamer }) {
  const { lat, lon, kx, kz } = manifest.origin, pos = st.pos, doc = document, L = localStorage;
  const xz = (a, o) => [(o - lon) * kx, -(a - lat) * kz], ll = (x, z) => [lat - z / kz, lon + x / kx];
  const fx = (...v) => v.map(x => x.toFixed(4)) + '', fj = u => fetch(u).then(r => r.json()).catch(() => 0);
  const [rt, inp, ls, ce, nv, kk, t0] = 'srch,inp,list,cur,nv,kk,t0'.split(',').map(s => doc.getElementById('sw-' + s)), wh = doc.getElementById('where'), ds = rt.dataset;
  let db = [], seen = new Set(), ex = 0, op = false, tab = 'a', tb = t0, ai = 0, vw = [], nt = 0, rid = 0, nom = [], ct = '';
  const dist = i => Math.hypot(i[3] - pos.x, i[4] - pos.z) / 1e3, esc = s => (s || '').replace(/</g, '&lt;');
  const pushDb = row => { if (!seen.has(row[0])) { seen.add(row[0]); db.push(row); } };
  const add = (n, s, c, a, o) => pushDb([n, s, c, ...xz(a, o)]);
  const stg = v => { try { return v ? (L[ds.k] = JSON.stringify(v)) : JSON.parse(L[ds.k] || '[]'); } catch { return []; } };
  const syncPool = () => { map.syncCommunity?.(); for (const p of map.pool) pushDb([p.n, p.s, p.c, p.x, p.z]); };

  const init = () => {
    if (ex++) return;
    syncPool();
    map.onExtend = () => { syncPool(); op && draw(); };
    streamer?.enableKorea?.().then(kr => { map.extendKorea?.(kr); syncPool(); op && draw(); });
    manifest.zones.map(z => add(z.name, '', 'u', z.origin[1], z.origin[0]));
    bridges.map(b => add(b[0], '', 'p', (b[1] + b[3]) / 2, (b[2] + b[4]) / 2));
    ds.f.split(',').filter(Boolean).map(u => fj(`data/${u}.json`).then(d => d && (
      (d.stations || d.circuits || d).map(x => x.c ? add(x.name, '', 'p', ...x.c) : x.grid ? pushDb([x.nameKo, '', 'l', x.grid.x, x.grid.z]) : add((x.name + '역').replace('역역', '역'), x.lines.join(', '), 's', x.lat, x.lon)),
      op && draw()
    )));
  };

  const go = async (i, src) => {
    set(0);
    const [a, o] = ll(i[3], i[4]);
    stg([[...i.slice(0, 5), '최근'], ...stg().filter(r => r[0] !== i[0])].slice(0, 6));
    await teleport(i[3], i[4], i[0], a, o);
    return { ok: true, lat: a, lon: o, label: i[0], source: src };
  };

  const find = (q, c = tab) => {
    init();
    const w = i => (i[0].slice(0, q.length) !== q) * 1e6 + dist(i);
    return db.filter(i => (c === 'a' || i[2] === c) && map.mk(i[0] + i[1], q)).sort((x, y) => w(x) - w(y)).slice(0, 14);
  };

  const draw = (q = inp.value.trim()) => {
    const e = parseExternalMapInput(q);
    vw = e ? (e.ok ? [[e.label, fx(e.lat, e.lon), 'e', ...xz(e.lat, e.lon), e.source]] : [])
      : [...(!q && tab === 'a' ? stg() : []), ...find(q, tab), ...(q[1] ? nom : [])];
    if (ai >= vw.length) ai = 0;
    ls.innerHTML = (q ? '' : `<nav>${QUICK_JUMPS.map((j, k) => `<button data-q=${k}>${j[0]}</button>`).join('')}</nav><nav class=kr>${KOREA_QUICK_JUMPS.map((j, k) => `<button data-k=${k}>${j[0]}</button>`).join('')}</nav>`)
      + (e && !e.ok ? `<div><b>${ds.oob}</b></div>`
        : vw.map((i, k) => `<button${k === ai ? ' class=a' : ''} data-c=${i[2]} data-i=${k}><b>${esc(i[0])}<small>${esc(i[1])}</small></b><em><span>${i[5] || ''}</span>${dist(i).toFixed(1)}km</em></button>`).join(''));
    return e;
  };

  const upd = () => {
    ai = 0; nom = []; clearTimeout(nt);
    const q = inp.value.trim(), id = ++rid;
    !draw(q) && q[1] && (q[0] < 'ㄱ' || q[0] > 'ㅎ') && (nt = setTimeout(() => fj(ds.nom + encodeURIComponent(q)).then(d => d && id === rid && (
      nom = d.filter(x => inKorea(+x.lat, +x.lon)).map(x => [...x.display_name.split(',').slice(0, 2), 'o', ...xz(+x.lat, +x.lon), 'OSM']),
      op && draw()
    )), 320));
  };

  const set = (on, q) => {
    op = !!on; rt.className = op ? 'open' : '';
    if (!op) return;
    init(); doc.exitPointerLock();
    const [a, o] = ll(pos.x, pos.z), w = wh.textContent;
    ce.innerHTML = `${ct = `${w} (${fx(a, o)})`}<button data-q=c></button>`;
    [nv.href, kk.href] = map.ext(a, o, w);
    q && (inp.value = q); upd(); inp.focus();
  };

  const teleportByInput = async txt => {
    if (streamer?.enableKorea && !streamer.korea) {
      const kr = await streamer.enableKorea();
      map.extendKorea?.(kr); syncPool();
    }
    const e = parseExternalMapInput(txt), i = e ? e.ok && [e.label, e.source, 'a', ...xz(e.lat, e.lon)] : find(txt, 'a')[0];
    return i ? go(i, e?.source || 'offline') : (e && onToast(ds.oob), e || { ok: false });
  };

  rt.onclick = e => {
    const b = e.target.closest('button'), d = b?.dataset;
    if (d?.t) tab = d.t, ai = 0, tb.className = '', (tb = b).className = 'on', draw(), inp.focus();
    else if (d?.i) go(vw[d.i]);
    else if (d?.k) {
      const q = KOREA_QUICK_JUMPS[d.k];
      if (q) go([q[0], '', 'l', ...xz(q[1], q[2])]);
    } else if (d?.q) {
      const q = QUICK_JUMPS[d.q];
      if (q) go([q[0], '', 'l', ...xz(q[1], q[2])]);
      else {
        const t = `${ct} ${nv.href}`, v = inp.value;
        const fb = () => { inp.value = t; inp.select(); doc.execCommand('copy'); inp.value = v; };
        navigator.clipboard?.writeText(t).catch(fb) || fb();
        onToast('📍 현재 위치 네이버 지도 링크 복사됨');
      }
    } else if (e.target === rt || b) set(0);
  };
  inp.oninput = upd;
  inp.onkeydown = e => {
    const k = e.key, n = vw.length, d = (k === 'ArrowDown') - (k === 'ArrowUp');
    if (d || k === 'Enter') e.preventDefault(), d ? n && (ai = (ai + d + n) % n, draw()) : vw[ai] ? go(vw[ai]) : teleportByInput(inp.value);
  };

  return { get open() { return op; }, openModal: q => set(1, q), close: () => set(0), teleportByInput };
}
