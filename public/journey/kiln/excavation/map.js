import { button, element } from '../../directory-controls.js';
import { coordinate, footprint, count } from './sites.js';
import { progress } from './deduction.js';

export function surface(parent, t, select) {
  const wrapper = element('div', parent, null, 'kc-dig-surface');
  const grid = element('div', wrapper, null, 'kc-dig-grid');
  grid.setAttribute('role', 'group');
  grid.setAttribute('aria-label', t('발굴 구역', 'Excavation area'));
  const legend = element('p', wrapper, t('숫자는 남은 파편 수입니다. ◆ 출토 / × 빈 흙 / ? 추정 / − 제외',
    'Numbers count remaining fragments. ◆ Found / × Soil / ? Suspected / − Excluded'));
  legend.className = 'kc-dig-legend';
  let edge, cards, horizontal, vertical, origin;
  function create(size) {
    edge = size;
    grid.style.setProperty('--cells', size);
    grid.replaceChildren();
    element('small', grid, t('남음', 'Left'));
    vertical = Array.from({ length: size }, () => element('strong', grid));
    cards = [];
    horizontal = [];
    for (let row = 0; row < size; row++) {
      horizontal.push(element('strong', grid));
      for (let x = 0; x < size; x++) {
        const i = cards.length;
        const key = button(grid, '', () => select(i));
        key.onkeydown = event => {
          const steps = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: size, ArrowUp: -size };
          if (!Object.hasOwn(steps, event.key)) return;
          event.preventDefault();
          const next = i + steps[event.key];
          if (!cards[next]) return;
          if (Math.abs(steps[event.key]) === 1 && Math.floor(next / size) !== row) return;
          select(next);
          cards[next].focus();
        };
        const tag = element('small', key, coordinate(size, i));
        tag.setAttribute('aria-hidden', 'true');
        element('span', key);
        cards.push(key);
      }
    }
  }
  function refresh(layer, track, selected, tool, view = {}) {
    if (edge !== layer.size) create(layer.size);
    origin = selected;
    const margins = progress(layer, track);
    function edgeLabel(key, info, label) {
      key.textContent = info.needed;
      key.classList.toggle('kc-dig-done', !info.needed);
      key.setAttribute('aria-label', label + ' / ' + info.needed + ' / ' + info.total);
    }
    margins.row.forEach((info, i) => edgeLabel(horizontal[i], info, t('행 ', 'Row ') + (i + 1)));
    margins.column.forEach((info, i) => edgeLabel(vertical[i], info, t('열 ', 'Column ') + String.fromCharCode(65 + i)));
    const area = view.area ?? footprint(edge, tool, selected);
    cards.forEach((key, i) => {
      const bit = 1 << i;
      const recovered = track.recovered & bit;
      const visible = track.exposed & bit;
      const yes = track.yes & bit;
      const no = track.no & bit;
      const heat = view.cells?.[i];
      const name = recovered ? t('파편 출토', 'Fragment found') : visible ? t('빈 흙', 'Soil') :
        yes ? t('파편 추정', 'Suspected fragment') : no ? t('제외 표시', 'Marked empty') :
          t('미조사', 'Unexplored');
      const status = heat && !visible ? ' / ' + heat.matches + ' / ' + view.maps.length : '';
      const highlight = area.includes(i);
      const conflict = view.conflict?.includes(i);
      key.setAttribute('aria-label', coordinate(edge, i) + ' / ' + name + status +
        (highlight ? t(' / 조사 범위', ' / In scope') : '') + (conflict ? t(' / 모순', ' / Conflict') : ''));
      key.setAttribute('aria-pressed', String(i === selected));
      key.tabIndex = i === selected ? 0 : -1;
      key.classList.toggle('kc-dig-area', highlight);
      key.classList.toggle('kc-dig-found', !!recovered);
      key.classList.toggle('kc-dig-soil', !!visible && !recovered);
      key.classList.toggle('kc-dig-conflict', !!conflict);
      const ratio = heat && view.maps.length ? Math.round(100 * heat.matches / view.maps.length) : null;
      const glyph = recovered ? '◆' : visible ? '×' : yes ? '?' : no ? '−' : '';
      key.lastElementChild.textContent = !visible && ratio !== null ?
        (heat.certain ? '◆?' : heat.empty ? '0' : Math.min(99, Math.max(1, ratio)) + '%') : glyph;
    });
  }
  return { refresh, focus() { cards?.[origin]?.focus(); } };
}

export function logScans(parent, t, labels, inspect) {
  const panel = element('details', parent, null, 'kc-dig-logs');
  const header = element('summary', panel);
  const list = element('div', panel, null, 'kc-scan-results');
  let state;
  function draw() {
    if (!panel.open || !state) return;
    list.replaceChildren();
    const { layer, track } = state;
    for (const scan of track.scans) {
      const remaining = scan.total - count(scan.area & track.recovered);
      const covered = footprint(layer.size, scan.tool, scan.cell).map(i => coordinate(layer.size, i)).join(' ');
      const key = button(list, labels(scan.tool) + ' / ' + coordinate(layer.size, scan.cell), () => inspect(scan));
      element('small', key, covered + t(' / 발견 당시 ', ' / At scan ') + scan.total +
        t(' / 남음 ', ' / Left ') + remaining);
    }
    if (!track.scans.length) element('small', list, t('저장된 탐색이 없습니다.', 'No scans recorded.'));
  }
  panel.ontoggle = draw;
  return (layer, track) => {
    state = { layer, track };
    header.textContent = t('이 층의 탐색 기록 ', 'Scans on this layer ') + track.scans.length;
    draw();
  };
}
