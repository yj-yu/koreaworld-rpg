import { inspectFarm } from '../ledger.js';
import { regions } from '../places.js';

const labels = {
  till: '밭 갈기', sow: '씨 뿌리기', water: '물 주기', weed: '잡초 뽑기', pick: '수확하기',
  clean: '축사 청소', feed: '횡성 옥수수 한 상자 급여', check: '건강 점검', process: '조합에 정육 가공 의뢰',
  rent: '농기계 하루 임대', release: '농기계 반납', tractor: '트랙터로 갈기', combine: '콤바인 수확',
};
const reasons = {
  feed: '횡성에서 옥수수를 먼저 수확하세요.', energy: '다음 게임 날에 일손이 회복돼요.',
  space: '창고에 자리가 부족해요. 먼저 출하하세요.',
};

export function showFarm(ui, parent, t, state, env, choice, near, lot, action) {
  const { region, crop } = choice;
  const f = inspectFarm(state.farm, env.day, region, crop);
  if (!f) return;
  const { box, line, row, button } = ui;
  const pane = box(parent, t(crop === 'beef' ? '한우 사육' : '농작물 경작'));
  line(pane, t('작업 단계') + ' ' + (f.stage + 1) + '/5 / ' + t('오늘 일손') + ' ' + f.energy + '/20');
  line(pane, t('내 창고') + ' ' + f.crates + '/12 / ' + t('납품한 상자') + ' ' + f.delivered);
  if (crop === 'beef') line(pane, t('사료용 옥수수') + ' ' + f.feed);
  if (f.lease) line(pane, t(regions[f.lease].name) + ' / ' + t('농기계 잔여 사용 횟수') + ' ' + f.fuel);
  line(pane, t('게임용 모의 농장입니다. 임대는 당일 해당 지역에서만 유효해요.'));
  const names = crop === 'rice' ? { till: '논 갈기', sow: '모내기', water: '논물 관리' } :
    crop === 'beef' ? { water: '급수통 채우기' } : {};
  const shown = new Set();
  for (const a of f.actions) {
    const title = t(names[a.id] || labels[a.id]) + (a.cost ? ' / ' + t('일손') + ' −' + a.cost : '') +
      (a.gain ? ' / ' + t('상자') + ' +' + a.gain : '');
    button(row(pane), title, () => action('farm', { crop, work: a.id }), false, !near || !!a.blocked);
    if (a.blocked && !shown.has(a.blocked)) {
      line(pane, t(reasons[a.blocked]));
      shown.add(a.blocked);
    }
  }
  if (!near) line(pane, t('집하장에 접근하면 작업할 수 있어요.'));
  if (f.crates && lot) {
    line(pane, t('일반 출하와 같은 배정량을 사용해요. 반납하면 창고에 돌아와요.'));
    button(row(pane), t('내 창고에서 출하') + ' × ' + lot.quantity,
      () => action('take', { ...lot, fromFarm: true }), true, !near || f.crates < lot.quantity);
  }
}
