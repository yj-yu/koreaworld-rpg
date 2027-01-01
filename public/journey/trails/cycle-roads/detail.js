import { element, metres, muted, title } from '../widgets.js';
import { distance } from './catalog.js';
import { current, check, clear, mark, save, select } from './visits.js';
import { types, place } from './controls.js';

export function inspection(root, ctx, { action, replace }, home) {
  const { t } = ctx;
  function preview(road, resume) {
    const state = current(ctx);
    if (state && state.road.area === road.area && state.road.name === road.name &&
        !distance(state.road.start, road.start) && !distance(state.road.end, road.end)) {
      return details(state, resume);
    }
    replace(action(t('목록으로'), resume), title(place(road.name)), summary(road));
    if (state) root.append(muted(t('새 구간을 고르면 이전 두 지점의 진행 상태가 사라집니다.')));
    root.append(action(t('이 구간 선택'), () => details(select(ctx, road), resume), true));
  }
  function summary(road) {
    return muted(place(road.area) + ' / ' + t(types[road.type]) + ' / ' + metres(road.length) + ' / ' + road.day);
  }
  function details(state, resume) {
    const { road } = state;
    const again = () => details(state, resume);
    replace(action(t('목록으로'), resume), title(place(road.name)), summary(road),
      muted(t('거리 80 m 안에서 도보나 자전거로 두 지점을 확인하세요. 방문 순서는 자유예요.')));
    for (const key of ['start', 'end']) {
      const label = t(key === 'start' ? '기점' : '종점');
      root.append(element('strong', label + ' / ' + metres(distance(ctx.game.st.pos, road[key]))));
      root.append(action(label + ' / ' + t('지도에 표시'), () => mark(ctx, road, key)));
      if (state[key]) root.append(muted(t('방문 확인됨')));
      else root.append(action(label + ' / ' + t('도착 확인'), () => {
        if (!check(ctx, state, key)) ctx.notify(t('거리와 이동 상태를 확인하세요.'));
        again();
      }, true));
    }
    if (state.start && state.end) {
      if (state.saved) root.append(muted(t('두 지점 방문을 발자취에 기록했어요.')));
      else root.append(action(t('기록 다시 저장'), () => { save(ctx, state); again(); }));
    }
    root.append(action(t('구간 선택 해제'), () => { clear(ctx, state); home(); }));
  }
  return { preview, details };
}
