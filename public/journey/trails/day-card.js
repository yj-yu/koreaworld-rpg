import { element, button, metres, muted, title } from './widgets.js';

const colors = { complete: '#269a80', current: '#e0a844', pending: 'var(--field)' };
const types = { bench: '벤치', shelter: '쉼터', viewpoint: '전망대' };

// The bars share a zero and a time scale. The selected day's number and
// progress also appear as text for users who cannot distinguish the colours.
export function timeline(days, progress, selected, t) {
  const frame = element('div', '', 'display:flex;align-items:end;gap:2px;height:46px;margin:8px 0');
  frame.setAttribute('role', 'img');
  frame.setAttribute('aria-label', t('날짜별 예상 시간') + ' / ' + t('여행일') + ' ' + (selected + 1));
  const longest = Math.max(...days.map(day => day.duration));
  for (const [i, day] of days.entries()) {
    const state = i === selected ? 'current' : progress[i].complete ? 'complete' : 'pending';
    const height = Math.max(4, Math.round(day.duration / longest * 44));
    frame.append(element('div', '', 'border-radius:3px 3px 0 0;flex:1;min-width:0;' +
      'height:' + height + 'px;background:' + colors[state] +
      (i === selected ? ';outline:1px solid var(--ink)' : '')));
  }
  return frame;
}

export function duration(n, t) {
  const hours = Math.floor(n / 60), minutes = n % 60;
  const parts = [];
  if (hours) parts.push(hours + ' ' + t('시간'));
  if (minutes || !hours) parts.push(minutes + ' ' + t('분'));
  return parts.join(' ');
}

export function dayCard(day, progress, pause, t, open) {
  const box = element('div', '', 'border-radius:12px;background:var(--surface);padding:10px;margin:8px 0;line-height:1.5');
  const meter = element('progress', '', 'width:100%;accent-color:#269a80');
  meter.max = day.length;
  meter.value = progress.walked;
  meter.setAttribute('aria-label', t('걸은 거리'));
  box.append(title(duration(day.duration, t) + ', ' + metres(day.length)),
    element('div', t('오르막') + ' ' + day.up + ' m / ' + t('내리막') + ' ' + day.down + ' m'),
    muted(t('이동 예상') + ' ' + duration(day.travel, t) +
      (pause ? ' + ' + t('휴식') + ' ' + duration(pause, t) : '')),
    meter, muted(t('걸은 거리') + ' ' + metres(progress.walked) + ' / ' + metres(day.length)));
  if (day.over) box.append(muted(t('가장 짧게 나눠도 시간이나 오르막 한도를 넘어요.')));
  for (const leg of day.legs) {
    const { row, offset, target } = leg;
    const start = offset ? metres(offset) : t('출발점');
    const end = target === null ? t('도착점') : metres(target);
    const b = button(row.run + '-' + row.part + ', ' + start + ' → ' + end, () => open(row));
    b.style.background = 'var(--field)';
    b.append(muted(t('구간 지도 보기')));
    box.append(b);
  }
  function facility(label, spot) {
    const at = Math.max(0, spot.at - day.from);
    box.append(element('div', label + ', ' + t(types[spot.kind])),
      muted(t('하루 출발 지점에서') + ' ' + metres(at) + ' / ' + t('경로에서 직선') + ' ' + metres(spot.gap)));
  }
  if (day.breakAt) facility(t('쉬어 가기 좋은 지점'), day.breakAt);
  else if (pause) box.append(muted(t('이 구간에는 등록된 벤치나 쉼터가 없어요.')));
  if (day.lookout) facility(t('가까운 전망대'), day.lookout);
  if (day.rests || day.views) box.append(muted(t('벤치와 쉼터') + ' ' + day.rests +
    ' / ' + t('전망대') + ' ' + day.views));
  if (day.end.stop) box.append(muted(t('오늘 목표 부근') + ', ' + t(types[day.end.stop.kind])));
  return box;
}
