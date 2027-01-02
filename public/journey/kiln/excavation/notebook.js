import { element, button } from '../../directory-controls.js';
import { coordinate, count, footprint, mask } from './sites.js';
import { choices, evidence, hypothesis, distribution } from './deduction.js';

export function notebook(parent, t, labels, jump, unlock, refresh) {
  const box = element('details', parent, null, 'kc-dig-notes');
  element('summary', box, t('추론 수첩과 도움', 'Deduction notebook and help'));
  element('p', box, t('이 층에서 도움을 열면 이번 조사에서 별은 최대 두 개입니다. 후보 계산은 확인한 숫자와 발굴 결과만 사용합니다.',
    'Using help caps this expedition at two stars. Candidate layouts use only the recorded totals, scans and brush results.'));
  const show = button(box, t('이 층 도움 열기', 'Unlock help on this layer'), unlock);
  const body = element('div', box);
  const tools = element('div', body, null, 'kc-tools');
  const heat = button(tools, '', () => { overlay = !overlay; refresh(); });
  const useMarks = button(tools, '', () => { assume = !assume; refresh(); });
  const list = element('div', body, null, 'kc-dig-analysis');
  let cache, overlay = false, assume = false;
  box.ontoggle = refresh;
  function suggestion(layer, maps, keys, unknown, scans) {
    const cells = unknown.filter(i => maps.every(bits => bits & (1 << i)));
    if (cells.length) {
      element('strong', list, t('모든 후보에 있는 파편', 'Fragments in every candidate'));
      const line = element('div', list, null, 'kc-tools');
      cells.forEach(cell => button(line, coordinate(layer.size, cell), () => jump(cell, 'brush')));
      return;
    }
    const options = choices(layer.size, keys, maps, scans);
    if (!options.length) {
      element('p', list, t('탐색만으로는 더 좁히기 어렵습니다. 후보가 많은 칸을 솔로 확인하세요.',
        'No further scan distinguishes the maps. Brush a likely cell.'));
      return;
    }
    element('strong', list, t('어느 결과가 나와도 후보가 적게 남는 탐색', 'Scans with the smallest worst-case remainder'));
    for (const row of options.slice(0, 3)) {
      const label = labels(row.tool) + ' / ' + coordinate(layer.size, row.cell);
      button(list, label + t(' / 최대 후보 ', ' / At most ') + row.worst, () => jump(row.cell, row.tool));
    }
  }
  function selection(layer, track, cell, tool, maps) {
    const area = mask(footprint(layer.size, tool, cell));
    if (!area) {
      const matches = maps.filter(map => map & (1 << cell)).length;
      element('p', list, coordinate(layer.size, cell) + t('에 파편이 있는 후보 ', ' has a fragment in ') +
        matches + ' / ' + maps.length);
      return;
    }
    const info = distribution(maps, area);
    const taken = count(area & track.recovered);
    element('strong', list, t('선택한 범위의 남은 파편 수별 후보', 'Candidate counts by remaining fragments in scope'));
    for (const [i, total] of info.totals.entries()) {
      if (!total) continue;
      const bar = element('div', list, null, 'kc-dig-bar');
      element('small', bar, String(i - taken));
      const meter = element('meter', bar);
      meter.max = maps.length;
      meter.value = total;
      meter.setAttribute('aria-label', t('가능한 배치 수 ', 'Possible layouts ') + total);
      element('span', bar, String(total));
    }
  }
  function draw(layer, track, keys, selected, tool) {
    show.hidden = !!track.hints;
    body.hidden = !track.hints;
    if (!box.open || !track.hints) return {};
    if (cache?.layer !== layer || cache?.track !== track) {
      cache = { layer, track, ...evidence(layer, track) };
    }
    const { maps, cells } = cache;
    heat.textContent = overlay ? t('지도 비율 끄기', 'Hide ratios') : t('지도 비율 보기', 'Show ratios');
    useMarks.textContent = assume ? t('표시 가정 빼기', 'Ignore assumptions') : t('표시가 맞다고 가정', 'Assume my marks are true');
    useMarks.setAttribute('aria-pressed', String(assume));
    heat.setAttribute('aria-pressed', String(overlay));
    list.replaceChildren();
    const test = hypothesis(maps, track);
    const filtered = assume ? test.filtered : maps;
    element('p', list, t('가능한 배치 ', 'Possible layouts ') + maps.length +
      t(' / 표시와 일치 ', ' / Matching marks ') + test.filtered.length);
    if (test.conflict.length) {
      element('strong', list, t('함께 성립할 수 없는 표시', 'These marks cannot all be true'));
      const line = element('div', list, null, 'kc-tools');
      for (const i of test.conflict) button(line, coordinate(layer.size, i), () => jump(i, 'mark'));
    }
    if (filtered.length) {
      if (assume) element('p', list, t('아래 추천은 표시가 모두 맞을 때만 유효합니다.', 'Suggestions assume every mark is correct.'));
      selection(layer, track, selected, tool, filtered);
      suggestion(layer, filtered, keys, cells.filter(c => !c.visible).map(c => c.i), track.scans);
    }
    if (!overlay || !filtered.length) return { conflict: test.conflict };
    element('p', list, t('비율은 남은 배치 중 해당 칸에 파편이 있는 비중입니다. ◆?는 전부, 0은 없음을 뜻합니다.',
      'Ratios show the share of layouts with a fragment here. ◆? means all, 0 means none.'));
    const visible = cells.map(cell => {
      const matches = filtered.filter(bits => bits & (1 << cell.i)).length;
      return { ...cell, matches, certain: matches === filtered.length, empty: !matches };
    });
    return { maps: filtered, cells: visible, conflict: test.conflict };
  }
  return {
    draw,
    reset() { overlay = assume = false; cache = null; box.open = false; },
  };
}
