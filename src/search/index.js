import './search.css';

const R = 6378137, P = Math.PI, D = P / 180, RD = R * D, CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
export const SEOUL_BOUNDS = { latMin: 37.41, latMax: 37.71, lonMin: 126.75, lonMax: 127.2 };
export const inSeoul = (a, o) => a >= 37.41 && a <= 37.71 && o >= 126.75 && o <= 127.2;
export const mercToWgs = (x, y) => ({ lon: x / RD, lat: (2 * Math.atan(Math.exp(y / R)) - P / 2) / D });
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
  const ok = inSeoul(a, o);
  return a + o ? { ok, outOfBounds: !ok, lat: a, lon: o, label: lb || src, source: src } : null;
}

export function createSearchManager({ manifest, st, teleport, onToast, bridges, map }) {
  const { lat, lon, kx, kz } = manifest.origin, pos = st.pos;
  const xz = (a, o) => [(o - lon) * kx, -(a - lat) * kz], ll = (x, z) => [lat - z / kz, lon + x / kx];
  const fx = (a, o) => `${a.toFixed(4)},${o.toFixed(4)}`, fj = u => fetch(u).then(r => r.json()).catch(() => 0);
  const [rt, inp, ls, ce, nv, kk, t0, wh] = 'sw-srch,sw-inp,sw-list,sw-cur,sw-nv,sw-kk,sw-t0,where'.split(',').map(id => document.getElementById(id));
  const { k: RK, oob, nom: nomUrl, f: files } = rt.dataset;
  let db = [], ex = 0, op = false, tab = 'a', tb = t0, ai = 0, vw = [], nt = 0, rid = 0, nom = [];
  const dist = i => Math.hypot(i[3] - pos.x, i[4] - pos.z) / 1e3, esc = s => (s || '').replace(/</g, '&lt;');
  const add = (n, s, c, a, o) => !db.some(d => d[0] === n) && db.push([n, s, c, ...xz(a, o)]);
  const stg = v => { try { return v ? (localStorage[RK] = JSON.stringify(v)) : JSON.parse(localStorage[RK] || 0) || []; } catch { return []; } };

  const init = () => {
    if (ex++) return;
    db = map.pool.map(p => [p.n, p.s, p.c, p.x, p.z]);
    manifest.zones.map(z => add(z.name, '', 'u', z.origin[1], z.origin[0]));
    bridges.map(b => add(b[0], '', 'p', (b[1] + b[3]) / 2, (b[2] + b[4]) / 2));
    files.split(',').map(u => fj(`data/${u}.json`).then(d => d && (
      (d.stations || d.circuits || d).map(x => x.c ? add(x.name, '', 'p', ...x.c) : x.grid ? db.push([x.nameKo, '', 'l', x.grid.x, x.grid.z]) : add((x.name + '역').replace('역역', '역'), x.lines.join('·'), 's', x.lat, x.lon)),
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
    ls.innerHTML = e && !e.ok ? `<div><b>${oob}</b></div>`
      : vw.map((i, k) => `<button${k === ai ? ' class=a' : ''} data-c=${i[2]} data-i=${k}><b>${esc(i[0])}<small>${esc(i[1])}</small></b><em><span>${i[5] || ''}</span>${dist(i).toFixed(1)}km</em></button>`).join('');
    return e;
  };

  const upd = () => {
    ai = 0; nom = []; clearTimeout(nt);
    const q = inp.value.trim(), id = ++rid;
    !draw(q) && q[1] && (q[0] < 'ㄱ' || q[0] > 'ㅎ') && (nt = setTimeout(() => fj(nomUrl + encodeURIComponent(q)).then(d => d && id === rid && (
      nom = d.filter(x => inSeoul(+x.lat, +x.lon)).map(x => [...x.display_name.split(',').slice(0, 2), 'o', ...xz(+x.lat, +x.lon), 'OSM']),
      op && draw()
    )), 320));
  };

  const set = (on, q) => {
    op = !!on; rt.className = op ? 'open' : '';
    if (!op) return;
    init(); document.exitPointerLock();
    const [a, o] = ll(pos.x, pos.z), w = wh.textContent;
    ce.textContent = `${w} (${fx(a, o)})`;
    [nv.href, kk.href] = map.ext(a, o, w);
    q && (inp.value = q); upd(); inp.focus();
  };

  const teleportByInput = async txt => {
    const e = parseExternalMapInput(txt), i = e ? e.ok && [e.label, e.source, 'a', ...xz(e.lat, e.lon)] : find(txt, 'a')[0];
    return i ? go(i, e?.source || 'offline') : (e && onToast(oob), e || { ok: false });
  };

  rt.onclick = e => {
    const b = e.target.closest('button'), d = b?.dataset;
    if (e.target === rt || (b && !(d.t || d.i))) set(0);
    else if (d?.t) tab = d.t, ai = 0, tb.className = '', (tb = b).className = 'on', draw(), inp.focus();
    else if (d?.i) go(vw[d.i]);
  };
  inp.oninput = upd;
  inp.onkeydown = e => {
    const k = e.key, n = vw.length, d = (k === 'ArrowDown') - (k === 'ArrowUp');
    if (d || k === 'Enter') e.preventDefault(), d ? n && (ai = (ai + d + n) % n, draw()) : vw[ai] ? go(vw[ai]) : teleportByInput(inp.value);
  };

  return { get open() { return op; }, openModal: q => set(1, q), close: () => set(0), teleportByInput };
}
