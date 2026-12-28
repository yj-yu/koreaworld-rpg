import { distance, bearing } from './line.js';
import { recovery, rest, suggestions } from './guidance.js';
import { element, button, muted, metres } from './widgets.js';

const types = { bench: '벤치', drinking_water: '음수대', shelter: '쉼터', guidepost: '이정표', viewpoint: '전망대' };
export const direction = (degrees, t) => t(['북', '북동', '동', '남동', '남', '남서', '서', '북서'][Math.round(degrees / 45) % 8]);
export function waypointPanel(ctx, line, getTrip) {
  const { t } = ctx;
  const box = element('div'), recoveryPanel = element('div'), facilities = element('div');
  box.append(recoveryPanel, facilities);
  let previous = '', previousReturn = '';
  const steer = (p, name) => {
    if (!ctx.navigate(p.lat, p.lon, name)) ctx.notify(t('길 안내를 시작할 수 없어요.'));
  };
  function update(state) {
    const pos = ctx.position();
    const at = state.reason === 'retrace' ? state.backAt : state.at;
    const key = [Math.floor(at / 10), state.reason, state.seen.length, !!getTrip(),
      pos && Math.round(pos.lat * 1e4), pos && Math.round(pos.lon * 1e4)].join('/');
    if (key === previous) return;
    previous = key;
    const lost = !state.last && state.day === null && state.at > 0 && !!pos;
    const returnKey = lost ? key : 'hidden';
    if (previousReturn !== returnKey) {
      previousReturn = returnKey;
      recoveryPanel.replaceChildren();
      if (lost) {
        const plan = recovery(line, state.at, pos);
        if (plan?.retrace > 20 && plan.gap + 8 < plan.direct) {
          recoveryPanel.append(button(t('가까운 경로로 복귀') + ' / ' + metres(plan.gap), () => {
            steer(plan.nearest, t('가까운 경로로 복귀'));
          }));
          recoveryPanel.append(muted(t('이전 경로를 따라 기록 지점까지') + ' ' + metres(plan.retrace)));
        }
        if (plan?.direct > 12) recoveryPanel.append(button(t('기록 지점 길 안내') + ' / ' +
          metres(plan.direct), () => steer(plan.checkpoint, t('기록 지점 길 안내'))));
      }
    }
    facilities.replaceChildren();
    if (line.row.views) facilities.append(muted(t('발견한 전망대') + ' ' + state.seen.length + ' / ' + line.row.views));
    const spots = suggestions(line, state);
    if (!spots.length) return;
    facilities.append(muted(t('경로 주변 시설까지 직선거리')));
    for (const m of spots) {
      const d = pos ? distance(pos, m) : null;
      const guide = d == null ? '' : ' / ' + direction(bearing(pos, m), t) + ' ' + metres(d);
      const b = button(t(types[m.kind]) + guide, () => steer(m, t(types[m.kind])));
      const diff = m.at - at;
      b.append(muted((diff < 0 ? t('경로 뒤쪽') : t('경로 앞쪽')) + ' ' + metres(Math.abs(diff)) +
        ' / ' + t('길 안내')));
      facilities.append(b);
      if (getTrip() && rest(m) && d != null && d <= 16) {
        facilities.append(button(t('여기서 쉬기'), () => {
          const here = ctx.position(), trip = getTrip();
          if (!here || !trip?.current() || distance(here, m) > 16) return;
          trip.stop();
          ctx.notify(t('걷기를 멈췄어요. 이어 걷기로 돌아오세요.'));
        }, true));
      }
    }
  }
  return { box, update };
}
