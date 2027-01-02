import { dispatch } from '../bojagi/dispatch.js';
import { notice } from '../journal/archive.js';
import { garage, truck, checkpoint, steer } from './garage.js';
import { lesson } from './lesson.js';
import { element, button } from '../../directory-controls.js';
import { courses, course, drives, advance, navigator, travel } from './road.js';
import { landscape } from './landscape.js';

export function ride(root, t, signal, shelf) {
  let book, archive;
  const stories = new Map();
  let index = 0, order, road, engine, run, frame, step;
  const tabs = element('div', root, null, 'kc-tools kc-courses');
  const buttons = courses.map(({ name }, id) => button(tabs, t(...name), () => {
    enter(book, id);
  }));
  const freight = dispatch(root, t, shelf, mode => enter(book, mode));
  const brief = element('p', root, null, 'kc-brief');
  const canvas = element('canvas', root);
  canvas.setAttribute('role', 'img');
  const summary = element('strong', root, null, 'kc-status');
  summary.setAttribute('role', 'status');
  const terrain = element('div', root, null, 'kc-horizon');
  const forecast = Array.from({ length: 3 }, () => element('div', terrain, null, 'kc-card'));
  const controls = element('div', root, null, 'kc-options kc-drives');
  const moves = drives.map(({ name }, id) => {
    const key = button(controls, t(...name), () => go(id));
    const info = element('small', key);
    return { key, info };
  });
  const result = element('strong', root, null, 'kc-arrival');
  const actions = element('div', root, null, 'kc-tools kc-road-tools');
  const undo = button(actions, t('한 구간 전', 'Go back'), () => {
    checkpoint(run, run.moves.length - 1);
    update();
  });
  const hint = button(actions, t('다음 조작 힌트', 'Driving hint'), () => {
    const plan = engine.solve(step.state);
    if (!plan) {
      advice.textContent = t('이 상태로는 도착할 수 없습니다. 한 구간 전으로 돌아가세요.',
        'No safe finish from here. Go back one checkpoint.');
      undo.focus();
      return;
    }
    const next = plan.moves[0];
    advice.textContent = t(...drives[next].name) + t(' / 도착 예상 ', ' / Arrival at ') + (step.state.ticks + plan.ticks);
    moves[next].key.classList.add('kc-guide');
    moves[next].key.focus();
  });
  const redo = button(actions, t('다시 진행', 'Redo'), () => go(run.later.at(-1), true));
  const reset = button(actions, t('처음부터', 'Restart'), () => {
    checkpoint(run, 0);
    update();
  });
  const advice = element('p', root);
  advice.setAttribute('role', 'status');
  const stats = element('p', root);
  const saved = element('small', root, null, 'kc-cart-save');
  const compare = lesson(root, t, i => {
    if (!checkpoint(run, i)) return;
    update();
    moves[0].key.focus();
  });
  const details = element('details', root);
  element('summary', details, t('운반 규칙', 'Cart rules'));
  element('p', details, t('현재 주문의 모형을 옮깁니다. 실패해도 실제 최고작은 남습니다. 지역 주문은 그릇별로 세 길의 기록이 따로 남습니다.',
    'Carry a replica of this order. Your actual best piece stays safe. Local orders keep separate records for each piece and each road.'));
  element('p', details, t('한 구간의 시간은 속도 1, 2, 3에서 각각 6, 3, 2입니다. 오르막은 감속하고 내리막은 가속합니다. 밀기는 기력 1, 오르막에서는 2가 듭니다.',
    'Speeds 1, 2 and 3 cost 6, 3 and 2 ticks per segment. Uphill slows you down, downhill speeds you up. Push costs one energy, two uphill.'));
  element('p', details, t('고속일수록 바람과 돌에 크게 흔들립니다. 키가 크거나 굽이 좁으면 급격한 속도 변화에도 취약합니다. 속도 1에서는 충격 2, 완충재를 쓰면 6이 줄어듭니다.',
    'Wind and stones hit harder at speed. Tall or narrow-footed pieces suffer on sudden speed changes. Speed 1 relieves 2 stress. Padding relieves 6 instead.'));
  const log = element('div', root, null, 'kc-tools kc-checkpoints');

  const alley = element('details', root, null, 'kc-alley');
  root.insertBefore(alley, actions);
  const door = element('summary', alley);
  const yard = element('div', alley, null, 'kc-yard');
  const guests = new Map();
  let request = 0;
  alley.ontoggle = async () => {
    const ticket = ++request;
    if (!alley.open || !run.record.length) return;
    yard.textContent = t('골목 지도를 펴는 중', 'Unfolding the alley map');
    try {
      const { delivery } = await import('../yard/delivery.js');
      if (ticket !== request || !alley.open || signal.aborted) return;
      yard.replaceChildren();
      delivery(yard, t, book, index, shelf, guests);
    } catch {
      if (ticket === request) yard.textContent = t('접었다 다시 열어 주세요.', 'Close and reopen to retry.');
    }
  };

  function stop() {
    cancelAnimationFrame(frame);
    frame = undefined;
  }
  signal.addEventListener('abort', stop, { once: true });
  function go(id, replay = false) {
    const before = step.state;
    if (!steer(road, run, id, replay)) return;
    update();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const duration = 210 + (step.state.ticks - before.ticks) * 32;
    const start = performance.now();
    function paint(time) {
      if (root.hidden || signal.aborted) return;
      const fraction = Math.max(0, Math.min(1, (time - start) / duration));
      landscape(canvas, road, before.at + fraction, fraction < 1 ? before.stress : step.state.stress, !!drives[id].pad);
      if (fraction < 1) frame = requestAnimationFrame(paint);
    }
    paint(start);
  }
  function update() {
    stop();
    step = travel(road, run.moves);
    const { state, status } = step;
    freight.update(step);
    const broken = status === 'broken';
    alley.hidden = !run.record.length;
    door.textContent = t('골목 배달 / ', 'Alley delivery / ') + t(...road.setting.name);
    if (archive) notice(saved, t, archive.commit());
    else saved.textContent = t('받은 도전은 공방을 닫기 전까지 연습할 수 있습니다.',
      'Guest runs last until the studio closes.');
    compare(road, engine, run);
    redo.disabled = !run.later.length;
    const { setting, stops } = road;
    const piece = t(...order.form.title);
    brief.textContent = piece + ' / ' + t('취약도 ', 'Fragility ') + road.fragility + ' / ' + t(...setting.text);
    const location = state.at + '/' + stops.length;
    landscape(canvas, road, state.at, state.stress, run.moves.at(-1) === 3);
    canvas.setAttribute('aria-label', piece + ' / ' + t(...setting.name) + ' / ' + location);
    summary.textContent = location + t(' 구간 / 시간 ', ' stops / Time ') + state.ticks +
      t(' / 속도 ', ' / Speed ') + state.speed + t(' / 충격 ', ' / Stress ') + state.stress + '/' + setting.limit +
      t(' / 기력 ', ' / Energy ') + state.energy + t(' / 완충재 ', ' / Pads ') + state.pads;
    forecast.forEach((card, i) => {
      const stop = stops[state.at + i];
      card.hidden = !stop || broken;
      if (card.hidden) return;
      card.replaceChildren();
      const label = [t('내리막', 'Down'), t('평지', 'Flat'), t('오르막', 'Up')][stop.grade + 1];
      element('strong', card, (state.at + i + 1) + ' ' + label);
      element('small', card, t('돌 ', 'Stones ') + stop.bump + t(' / 바람 ', ' / Wind ') + ['←','0','→'][stop.wind + 1]);
    });
    moves.forEach(({ key, info }, id) => {
      const next = advance(road, state, id);
      key.disabled = !next;
      key.classList.remove('kc-guide');
      info.textContent = next ? '+' + (next.ticks - state.ticks) + t('시간 / 충격 ', ' ticks / Stress ') + next.stress +
        (next.stress > setting.limit ? t(' / 파손', ' / Break') : '') : '-';
    });
    result.hidden = status === 'travel';
    result.textContent = broken ? t('모형이 깨졌습니다. 구간을 되돌려 다시 시도하세요.',
      'The replica broke. Rewind to a checkpoint and try again.') :
      t(...setting.message) + (state.ticks === engine.best.ticks ? t(' 최단 기록!', ' Fastest possible!') : '');
    hint.disabled = status !== 'travel';
    undo.disabled = reset.disabled = !run.moves.length;
    stats.textContent = t('이론 최단 ', 'Fastest possible ') + engine.best.ticks +
      t(' / 내 기록 ', ' / Personal best ') + (Number.isFinite(run.best) ? run.best : '-');
    advice.textContent = '';
    log.replaceChildren();
    run.moves.forEach((move, i) => {
      const frameStart = step.frames[i];
      button(log, (i + 1) + ' ' + t(...drives[move].name) + ' / ' + frameStart.ticks, () => {
        checkpoint(run, i);
        update();
        hint.focus();
      });
    });
  }
  function enter(current, mode) {
    request++;
    alley.open = false;
    yard.replaceChildren();
    book = current;
    order = book.order;
    const parcel = freight.open(book, mode);
    if (parcel) {
      ({ road, run, archive } = parcel);
      index = road.index;
    } else if (book.row) {
      archive = shelf(book, 'cart', garage);
      const page = archive.data;
      const slot = book.state.selected;
      index = Number.isInteger(mode) ? mode : page.selected[slot];
      page.selected[slot] = index;
      run = page.routes[slot][index];
    } else {
      archive = null;
      index = Number.isInteger(mode) ? mode : 0;
      const key = order.key + '/' + index;
      if (!stories.has(key)) stories.set(key, truck());
      run = stories.get(key);
    }
    if (!parcel) road = course(order, index);
    engine = navigator(road);
    buttons.forEach((key, i) => key.setAttribute('aria-pressed', String(!parcel && i === index)));
    update();
  }
  return enter;
}
