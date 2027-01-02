import { element, button } from '../../directory-controls.js';
import { review, legAt } from './coach.js';
import { chart } from './chart.js';
import { drives } from './road.js';

export function lesson(parent, t, retry) {
  const root = element('details', parent, null, 'kc-coach');
  element('summary', root, t('구간 비교와 재도전', 'Compare splits and retry'));
  const sources = element('div', root, null, 'kc-tools kc-compare');
  let useRecord = false;
  const reference = [t('최단 경로', 'Optimal route'), t('내 최고 기록', 'Personal best')].map((title, i) =>
    button(sources, title, () => {
      useRecord = !!i;
      draw(index);
    }));
  const line = element('small', root);
  const canvas = element('canvas', root);
  canvas.width = 640;
  canvas.height = 372;
  canvas.setAttribute('role', 'img');
  const keys = element('div', root, null, 'kc-tools kc-split-nav');
  const prev = button(keys, t('이전', 'Previous'), () => seek(index - 1));
  const jump = button(keys, t('가장 큰 손실', 'Largest loss'), () => seek(data.largest.index));
  const next = button(keys, t('다음', 'Next'), () => seek(index + 1));
  const bar = element('input', root);
  bar.type = 'range';
  bar.min = '0';
  bar.setAttribute('aria-label', t('비교할 구간', 'Checkpoint to inspect'));
  bar.oninput = () => seek(Number(bar.value));
  const summary = element('strong', root);
  summary.setAttribute('role', 'status');
  const split = element('div', root, null, 'kc-brief');
  const table = element('div', root, null, 'kc-decisions');
  const note = element('p', root);
  const back = button(root, t('여기서부터 다시 운반', 'Retry from here'), () => retry(index));
  let road, engine, run, index, data;
  function seek(at) {
    if (!data || at < 0 || at >= data.analysis.length) return;
    index = at;
    bar.value = String(index);
    prev.disabled = !index;
    next.disabled = index === run.moves.length;
    jump.disabled = !data.largest;
    back.disabled = index === run.moves.length;
    const { row, options, best, selected } = legAt(road, engine, run, data.analysis, index);
    const { frame, gap, finish } = row;
    const delta = gap < 0 ? t(-gap + ' 빠름', -gap + ' ahead') :
      gap > 0 ? t(gap + ' 늦음', gap + ' behind') : t('동일', 'Even');
    summary.textContent = index + '/' + road.stops.length + t(' 구간 / 시간 ', ' stops / Time ') +
      frame.ticks + ' / ' + delta;
    split.textContent = t('충격 ', 'Stress ') + frame.stress + '/' + road.setting.limit +
      t(' / 기력 ', ' / Energy ') + frame.energy + t(' / 완충재 ', ' / Pads ') + frame.pads +
      (finish === null ? t(' / 완주 불가', ' / No safe finish') :
        t(' / 가장 빠른 도착 ', ' / Earliest arrival ') + finish);
    chart(canvas, road, data, index);
    canvas.setAttribute('aria-label', line.textContent + ' / ' + summary.textContent + ' / ' + split.textContent);
    table.replaceChildren();
    const terminal = index === road.stops.length || frame.stress > road.setting.limit;
    note.textContent = '';
    if (terminal) {
      note.textContent = t('앞 구간을 선택해 조작을 비교하세요.', 'Go back a checkpoint to compare moves.');
      return;
    }
    for (const option of options) {
      const card = element('div', table, null, 'kc-card');
      const name = t(...drives[option.id].name);
      element('strong', card, (selected === option.id ? t('내 선택 / ', 'Chosen / ') : '') + name);
      const reason = {
        empty: t('자원 부족', 'Insufficient supplies'),
        break: t('즉시 파손', 'Immediate break'),
        trap: t('뒤 구간에서 파손', 'Breaks later'),
      }[option.reason];
      const verdict = reason ?? (t('도착 ', 'Finish ') + option.finish +
        (option.cost ? ' (+' + option.cost + ')' : t(' / 최단', ' / Fastest')));
      element('small', card, verdict);
      if (option.after) element('small', card, t('다음 충격 ', 'Next stress ') + option.after.stress +
        t(' / 속도 ', ' / Speed ') + option.after.speed);
    }
    if (best) {
      note.textContent = t('여기서부터 가장 빠른 완주 순서', 'Fastest remaining sequence') +
        ' / ' + best.route.map(i => t(...drives[i].name)).join(' → ');
    } else {
      note.textContent = t('이미 안전한 경로를 벗어났습니다. 더 앞에서 다시 시작하세요.',
        'No safe route remains. Try an earlier split.');
    }
  }
  function draw(at) {
    data = review(road, engine, run, useRecord);
    reference[1].disabled = !run.record.length;
    reference.forEach((key, i) => key.setAttribute('aria-pressed', String(!!i === data.personal)));
    bar.max = String(run.moves.length);
    line.textContent = t('금색 실선은 내 시간, 아래 막대는 충격입니다. 파란 점선은 ',
      'Gold line shows elapsed time. Bars show stress. Blue dashes show ') +
      (data.personal ? t('내 최고 기록입니다.', 'your best run.') : t('최단 기록입니다.', 'the fastest route.'));
    seek(at ?? data.largest?.index ?? run.moves.length);
  }
  root.ontoggle = () => { if (root.open) draw(); };
  return (route, planner, story) => {
    road = route;
    engine = planner;
    run = story;
    if (root.open) draw();
  };
}
