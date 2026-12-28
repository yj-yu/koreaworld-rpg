// 고속버스, 시외버스, 공항버스 정류장의 행선지 목록 (번들 밖 모듈). bus-boarding.js가 정류장 막대의 '행선지 고르기'에서 연다.
// 목록: 갈 수 있는 곳, 버스 종류, 거리와 운임(어림). 이름으로 찾을 수 있고(words: 실제 터미널 이름과 시군, bus-terminals-core.js), 다시 누르면 고른 것을 지운다.
// The list of places a coach goes to from this stop, with a search box.
import { shortStop } from './bus-net.js';
const KIND = { highway: '고속버스', intercity: '시외버스', airport: '공항버스' };
// 실제 시각표가 있는 행선지(p.real, coach-real-core.js summary): 등급과 어른 요금, 다음 출발, 하루 횟수는 국토교통부 TAGO 자료 그대로다
const GRADE = { 일반: '일반', 우등: '우등', 프리미엄: '프리미엄', 고속: '고속', 심야일반: '심야일반', 심야우등: '심야우등', 심야프리미엄: '심야프리미엄', 심야고속: '심야고속' };
const cost = (p, tr) => (!p.real ? tr('약 {n}원').replace('{n}', p.fare.toLocaleString())
  : `${tr(GRADE[p.real.grade] || p.real.grade)} ${tr('{n}원').replace('{n}', p.fare.toLocaleString())}${p.real.next ? `, ${tr('다음 {t}').replace('{t}', p.real.next)}, ${tr('하루 {n}회').replace('{n}', p.real.n)}` : ''}`);
const CSS = `#coach-to{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:46;display:flex;flex-direction:column;gap:8px;width:min(380px,calc(100vw - 24px));max-height:min(520px,calc(100dvh - 48px));box-sizing:border-box;padding:12px;border:1px solid #b2def64d;border-radius:14px;font:600 14px/1.35 system-ui,sans-serif;color:#f5fbff;background:#0b1d30f5;box-shadow:0 8px 28px #0007}
#coach-to header{display:flex;align-items:center;gap:8px}#coach-to header b{flex:1}#coach-to small{font-weight:500;font-size:12px;opacity:.8}
#coach-to input{width:100%;box-sizing:border-box;min-height:42px;padding:6px 12px;border:1px solid #ffffff3d;border-radius:9px;font:inherit;font-size:16px;color:#fff;background:#0003}
#coach-to ul{list-style:none;margin:0;padding:0;overflow:auto;display:grid;gap:4px}#coach-to li button{display:flex;align-items:center;gap:8px;width:100%;text-align:left}#coach-to li span{flex:1;overflow-wrap:anywhere}
#coach-to button{min-height:42px;padding:4px 12px;border:0;color:#fff;background:#24384f;border-radius:9px;font:inherit;cursor:pointer}#coach-to button.on{background:#1b715d}#coach-to button:active{filter:brightness(1.25)}`;

/** tr: 번역, place: 이름을 화면 말로, pick(이름 또는 ''): 골랐을 때 */
export function createPicker({ tr, place, pick }) {
  let box = null, off = null, update = null;
  function close() { if (!box) return; off?.(); box.remove(); box = off = update = null; }
  function open(list, now) {
    const D = document, make = (tag, text) => { const e = D.createElement(tag); if (text != null) e.textContent = text; return e; };
    if (!D.getElementById('coach-to-css')) { const s = make('style', CSS); s.id = 'coach-to-css'; D.head.append(s); }
    box = make('div'); box.id = 'coach-to'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', tr('행선지 고르기'));
    const head = make('header'), x = make('button', '✕'); x.type = 'button'; x.setAttribute('aria-label', tr('닫기')); x.onclick = close; head.append(make('b', tr('어디로 갈까요?')), x);
    const find = make('input'); find.type = 'search'; find.placeholder = tr('행선지 이름으로 찾기'); find.setAttribute('aria-label', find.placeholder);
    const names = new Map(); for (const p of list) { const s = shortStop(p.name); names.set(s, (names.get(s) || 0) + 1); } // 한 도시에 터미널이 둘이면 이름을 줄이지 않는다
    const searchable = (base, words) => words ? base + ' ' + (words + ' ' + place(words)).toLowerCase() : base;
    const estimate = tr('거리와 운임은 어림값이에요');
    const source = tr('거리는 어림값이고, 등급이 적힌 운임과 시각은 국토교통부 TAGO 자료예요');
    const note = make('small', list.some(p => p.real) ? source : estimate);
    const describe = p => `${tr(KIND[p.kind])}, ${p.km} km, ${cost(p, tr)}${p.across ? ', ' + tr('길 건너 정류장') : ''}`;
    const ul = make('ul'), rows = list.map(p => {
      const li = make('li'), b = make('button'), s = shortStop(p.name), name = place(names.get(s) > 1 ? p.name : s); b.type = 'button'; b.className = p.name === now ? 'on' : ''; b.setAttribute('aria-pressed', p.name === now);
      const more = make('small', describe(p)); const label = make('span', name); label.setAttribute('translate', 'no'); b.append(label, more);
      b.onclick = () => { close(); pick(p.name === now ? '' : p.name); }; li.append(b);
      const base = (p.name + ' ' + name).toLowerCase();
      return { li, more, real: !!p.real, base, words: p.words, text: searchable(base, p.words) };
    });
    const show = () => { const q = find.value.trim().toLowerCase(); let n = 0;
      for (const { li, text } of rows) {
        const hide = !text.includes(q);
        if (li.hidden !== hide) li.hidden = hide;
        if (!hide) n++;
      }
      none.hidden = !!n;
    };
    const none = make('small', tr('그 이름으로 가는 버스가 없어요')); none.hidden = true; find.oninput = show; ul.append(...rows.map(r => r.li));
    // Terminal aliases can arrive after the player starts typing. Keep the
    // input, selected button, keyboard focus and quoted fares intact.
    update = next => {
      if (next.length !== list.length || next.some((p, i) => {
        const old = list[i];
        return p.name !== old.name || p.kind !== old.kind || p.x !== old.x || p.z !== old.z;
      })) return;
      let changed = false;
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i], words = next[i].words;
        if (!row.real && next[i].real) {
          row.real = true;
          row.more.textContent = describe(next[i]);
          note.textContent = source;
        }
        if (row.words === words) continue;
        row.words = words;
        row.text = searchable(row.base, words);
        changed = true;
      }
      if (changed && find.value.trim()) show();
    };
    box.append(head, find, none, ul, note); D.body.append(box);
    const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } else if (box?.contains(e.target)) e.stopPropagation(); };
    const out = e => { if (!box?.contains(e.target)) close(); }; addEventListener('keydown', key, true); const timer = setTimeout(() => addEventListener('pointerdown', out, true));
    off = () => { clearTimeout(timer); removeEventListener('keydown', key, true); removeEventListener('pointerdown', out, true); };
  }
  return { close, refresh(list) { update?.(list); }, toggle(list, now) { box ? close() : open(list, now); }, get open() { return !!box; } };
}
