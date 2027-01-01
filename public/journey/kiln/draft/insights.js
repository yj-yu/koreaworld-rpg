import { element, button } from '../../directory-controls.js';
import { shelf } from './porcelain.js';
import { milestones } from './practice.js';

export const signed = n => n > 0 ? '+' + n : String(n);

function range(parent, result, baseline, t) {
  const chart = element('div', parent, null, 'kc-layout-distribution');
  const counts = result.histogram;
  const peak = Math.max(...counts);
  const low = counts.findIndex(Boolean);
  const high = result.all.total;
  const better = counts.slice(baseline + 1).reduce((a, b) => a + b, 0);
  element('small', chart, t('원래 기록을 넘는 배치 ', 'Layouts beating the original ') + better + '/' + result.all.count);
  const bars = element('div', chart);
  bars.setAttribute('role', 'img');
  bars.setAttribute('aria-label', t('점수별 배치 수 ', 'Layout counts by score ') + low + ' ~ ' + high);
  for (let i = low; i <= high; i++) {
    const bar = element('span', bars);
    bar.style.height = (counts[i] * 100 / peak) + '%';
    if (counts[i]) bar.style.minHeight = '2px';
    if (i === baseline) bar.className = 'kc-layout-base';
    bar.title = i + ' / ' + counts[i];
  }
  const caption = element('div', chart, null, 'kc-layout-axis');
  element('span', caption, String(low));
  element('span', caption, t('금빛은 원래 기록 ', 'Gold marks original ') + baseline);
  element('span', caption, String(high));
  const exact = element('details', chart);
  element('summary', exact, t('배치 수 전체 보기', 'View exact counts'));
  const listing = element('ol', exact);
  for (let i = low; i <= high; i++) if (counts[i]) {
    element('li', listing, i + t('점', ' pts') + ' / ' + counts[i]);
  }
}

export function insights(parent, study, result, words, t, retry) {
  const initial = study.totals[study.seat];
  const { costly, changes, lastWin, lastTie } = milestones(study, result);
  const panel = element('div', parent, null, 'kc-layout-notes');
  const best = result.all.total;
  element('strong', panel, t('원래 점수 ', 'Original score ') + initial + t(' / 가능한 최고점 ', ' / Maximum ') + best);
  element('p', panel, t('상대 최고점 ', 'Best opponent ') + study.leader + ' / ' +
    (best > study.leader ? t('단독 우승 가능', 'Outright win possible') :
      best === study.leader ? t('공동 우승 가능', 'Shared win possible') :
        t('진열만 바꿔서는 우승할 수 없습니다.', 'No winning layout for this collection.')));
  range(panel, result, initial, t);
  const turning = element('div', panel, null, 'kc-layout-turns');
  element('small', turning, t('원래 수를 차례로 고정했을 때 남은 최고점입니다. 한 줄을 눌러 그 직전부터 다시 두세요.',
    'Each row shows the ceiling after locking that original move. Select it to retry just before the move.'));
  if (!costly.length) element('strong', turning, t('이미 최고점으로 진열했습니다.', 'Your original layout is optimal.'));
  for (const row of changes) {
    const i = row.round;
    const line = button(turning, '', () => retry(i));
    const left = element('span', line);
    element('strong', left, (i + 1) + ' / ' + words.cell(study.cells[i]));
    element('small', left, words.piece(study.pieces[i]));
    const right = element('span', line);
    element('strong', right, row.before + ' → ' + row.after);
    if (row.cost) element('small', right, '−' + row.cost, 'kc-lost');
    if (row === lastWin || row === lastTie) {
      element('small', left, row === lastWin && row === lastTie ?
        t('우승 기회를 놓친 수', 'Lost the title here') :
        row === lastWin ? t('단독 우승 마지막 기회', 'Last chance to win outright') :
          t('공동 우승 마지막 기회', 'Last chance to tie'));
    }
    if (row === costly[0]) line.className = 'kc-largest-loss';
  }
  const reveal = element('details', panel);
  element('summary', reveal, t('최고점 진열 한 가지 보기', 'Reveal an optimal shelf'));
  const picture = element('div', reveal);
  reveal.ontoggle = () => {
    if (!reveal.open || picture.childElementCount) return;
    const changed = study.cells.filter((cell, i) => result.all.best[cell] !== study.pieces[i]);
    shelf(picture, result.all.best, study.exhibit, words, null, changed);
    element('small', picture, t('같은 최고점 배치 수 ', 'Layouts tied for best ') + result.all.ways);
  };
}
