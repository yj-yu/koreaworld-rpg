import { directory, search, matching } from './lookup.js';
import { facilities } from './details.js';
import { englishSite } from '../heritage-directory-core.js';

const control = 'box-sizing:border-box;min-width:0;min-height:44px;width:100%;padding:10px;' +
  'border:none;border-radius:10px;color:#f0fcff;background:#234854;font:inherit;overflow-wrap:anywhere';
const stack = 'display:grid;gap:7px;grid-template-columns:minmax(0,1fr)';
const pageSize = 5;

function el(parent, tag, text, css) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (css) node.style.cssText = css;
  parent.append(node);
  return node;
}

export function openDirectory({ metro, x, z, en, map, signal, done }) {
  if (signal.aborted) return;
  const t = (ko, english) => en ? english : ko;
  const translate = name => en ? englishSite(name, globalThis.__i18n) : name;
  const lineName = line => {
    if (!en) return line.name;
    const [city, number] = line.id.split('-');
    return city[0].toUpperCase() + city.slice(1) + ' Line ' + number;
  };
  const rows = directory(metro, x, z, translate);
  const filters = { query:'', line:'', unvisited:false, inside:false, outside:false, tactile:false };
  const dialog = document.createElement('dialog');
  const heading = t('도시철도역 편의시설', 'Metro station facilities');
  dialog.setAttribute('aria-label', heading);
  dialog.style.cssText = 'box-sizing:border-box;width:min(94vw,440px);max-height:85dvh;overflow:auto;' +
    'overscroll-behavior:contain;pointer-events:auto;background:#102d32;color:#f0fcff;border:1px solid #42717a;' +
    'padding:15px;border-radius:16px;font:15px/1.5 system-ui;word-break:keep-all;overflow-wrap:anywhere';
  const top = el(dialog, 'div', '', 'display:flex;align-items:center;justify-content:space-between;gap:8px');
  el(top, 'strong', heading, 'font-size:18px');
  const pane = el(dialog, 'div', '', 'margin-top:10px');
  const live = node => dialog.open && !signal.aborted && dialog.contains(node);
  function button(parent, name, click) {
    const b = el(parent, 'button', name, control + ';cursor:pointer;text-align:left');
    b.type = 'button';
    b.onclick = () => { if (!b.disabled && live(b)) click(); };
    return b;
  }
  const close = () => { if (dialog.open) dialog.close(); };
  button(top, t('닫기', 'Close'), close).style.width = 'auto';
  const distance = n => n < 1000 ? Math.round(n) + ' m' : (n / 1000).toFixed(1) + ' km';
  const list = el(pane, 'div', '', stack);
  const input = el(list, 'input', '', control + ';font-size:16px');
  input.placeholder = t('역 이름 검색', 'Search stations');
  input.setAttribute('aria-label', input.placeholder);
  input.type = 'search';
  input.maxLength = 48;
  input.oninput = input.oncompositionend = event => {
    if (event.isComposing || !live(input)) return;
    filters.query = input.value;
    draw(0);
  };
  const lines = el(list, 'select', '', control + ';font-size:16px');
  lines.setAttribute('aria-label', t('도시철도 노선', 'Metro line'));
  el(lines, 'option', t('모든 노선', 'All lines')).value = '';
  for (const line of metro.lines) el(lines, 'option', lineName(line)).value = line.id;
  lines.onchange = () => {
    if (!live(lines)) return;
    filters.line = lines.value;
    draw(0);
  };
  function toggle(parent, name, key) {
    const b = button(parent, name, () => {
      filters[key] = !filters[key];
      b.setAttribute('aria-pressed', String(filters[key]));
      b.style.background = filters[key] ? '#99ecd2' : '#234854';
      b.style.color = filters[key] ? '#102d32' : '#f0fcff';
      draw(0);
    });
    b.setAttribute('aria-pressed', 'false');
  }
  el(list, 'span', t('교통약자용 화장실', 'Accessible restrooms'), 'color:#bddbd9');
  const grid = el(list, 'div', '', 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px');
  toggle(grid, t('개찰구 밖', 'Outside gates'), 'outside');
  toggle(grid, t('개찰구 안', 'Inside gates'), 'inside');
  toggle(grid, t('점자설비', 'Tactile aids'), 'tactile');
  toggle(grid, t('미수집 역', 'Uncollected'), 'unvisited');
  el(list, 'span', t('한 노선에서 선택한 조건을 모두 만족하는 역을 찾습니다. 거리는 게임 출입구까지의 직선거리입니다.',
    'All filters must match one line. Distances are straight to game entrances.'), 'color:#bddbd9;font-size:14px');
  const count = el(list, 'strong', '');
  count.setAttribute('aria-live','polite');
  const results = el(list, 'div', '', stack);
  let start = 0;
  function draw(first) {
    const hits = search(rows, metro.saved, filters);
    start = first;
    count.textContent = hits.length ? t('검색 결과 ', 'Results ') + hits.length : t('검색 결과가 없어요.', 'No results.');
    results.replaceChildren();
    for (const row of hits.slice(start, start + pageSize)) {
      const b = button(results, row.label + ' / ' + distance(row.entry.metres), () => show(row, b));
      el(b, 'span', matching(row.reports, filters).map(r => lineName(r.line)).join(', '),
        'display:block;color:#bddbd9;margin-top:4px');
    }
    if (hits.length <= pageSize) return;
    const nav = el(results, 'div', '', 'display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:6px');
    const turn = next => { draw(next); dialog.scrollTop = 0; input.focus({ preventScroll:true }); };
    const previous = button(nav, t('이전', 'Prev'), () => turn(start - pageSize));
    previous.disabled = !start;
    el(nav, 'span', (1 + start / pageSize) + '/' + Math.ceil(hits.length / pageSize));
    const next = button(nav, t('다음', 'Next'), () => turn(start + pageSize));
    next.disabled = start + pageSize >= hits.length;
  }
  function show(row, opener) {
    const before = dialog.scrollTop;
    pane.replaceChildren();
    const back = button(pane, t('‹ 목록으로', '‹ Back to results'), () => {
      pane.replaceChildren(list);
      dialog.scrollTop = before;
      opener.focus({ preventScroll:true });
    });
    el(pane, 'h3', row.label + ' / ' + distance(row.entry.metres), 'margin:12px 0');
    el(pane, 'p', t('게임 속 가까운 출입구를 표시합니다. 시설 자체의 위치는 아닙니다.',
      'The marker indicates the nearest game entrance. Equipment locations may differ.'));
    const marker = button(pane, t('출입구 지도에 표시', 'Mark entrance'), () => {
      const target = map();
      if (!target) {
        marker.textContent = t('지도 표시 다시 시도', 'Retry map marker');
        return;
      }
      target.dest = { x:row.entry.x, z:row.entry.z, label:row.label };
      close();
    });
    marker.style.background = '#99ecd2';
    marker.style.color = '#102d32';
    facilities(pane, row, { el, t, lineName });
    dialog.scrollTop = 0;
    back.focus({ preventScroll:true });
  }
  draw(0);
  for (const event of ['keydown','keyup','pointerdown','pointerup','touchstart','wheel','click']) {
    dialog.addEventListener(event, e => e.stopPropagation());
  }
  document.body.append(dialog);
  dialog.addEventListener('close', () => {
    signal.removeEventListener('abort', close);
    dialog.remove();
    done();
    globalThis.__i18n?.releaseDetached?.();
  }, {once:true});
  signal.addEventListener('abort', close, {once:true});
  dialog.showModal();
}
