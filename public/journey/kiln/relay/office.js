import { button, element } from '../../directory-controls.js';
import { notice } from '../journal/archive.js';
import { courses, drives, travel } from '../carriage/road.js';
import { landscape } from '../carriage/landscape.js';
import { shifts } from './dispatch.js';
import { schedule, codec, dispatch } from './shift.js';

export function office(root, t, name, shelf) {
  let book, archive, engine, day, run, offers, quote, preview;
  const title = element('strong', root);
  const tabs = element('div', root, null, 'kc-tools kc-shifts');
  const keys = shifts.map((shift, i) => button(tabs, t(...shift.name), () => {
    archive.data.mode = i;
    refresh();
  }));
  element('p', root, t('세 길에 그릇을 하나씩 보내세요. 기력과 완충재는 교대가 끝날 때까지 함께 씁니다. 도착 시간의 합을 줄여 보세요.',
    'Send one vessel down each road. All three crews share energy and padding. Minimize total delivery time.'), 'kc-brief');
  const stats = element('strong', root, null, 'kc-status');
  stats.setAttribute('role', 'status');
  stats.tabIndex = -1;
  const board = element('div', root, null, 'kc-triptych');
  const desk = element('div', root, null, 'kc-dispatch');
  const cargo = element('div', desk, null, 'kc-tools');
  const cargoKeys = shifts.map((_, i) => button(cargo, '', () => select(i)));
  const label = element('label', desk, t('운행 계획 / 시간순', 'Run plan by duration'));
  const list = element('select', label);
  list.onchange = () => show(offers[list.selectedIndex]);
  const balance = element('p', desk);
  const canvas = element('canvas', desk);
  canvas.setAttribute('role', 'img');
  const slider = element('input', desk);
  slider.type = 'range';
  slider.min = '0';
  slider.setAttribute('aria-label', t('운행 미리 보기', 'Preview checkpoint'));
  slider.oninput = drawFrame;
  const meter = element('small', desk);
  const tools = element('div', desk, null, 'kc-tools');
  button(tools, t('이대로 출발', 'Dispatch'), () => {
    if (dispatch(day, engine, quote.id)) {
      refresh();
      stats.focus();
    }
  });
  button(tools, t('남은 최단 계획', 'Best continuation'), () => {
    const pick = run.choices.find(q => engine.inspect([...day.plan, q.id]).earliest === run.earliest);
    select(pick.vessel, pick.id);
    advice.textContent = t('이 배차 후 가능한 최단 합계 ', 'Best total after this dispatch ') + run.earliest;
    list.focus();
  });
  const advice = element('p', desk, null, 'kc-status');
  advice.setAttribute('role', 'status');
  const report = element('div', root, null, 'kc-report');
  const actions = element('div', root, null, 'kc-tools kc-revise');
  const undo = button(actions, t('마지막 배차 취소', 'Undo dispatch'), () => rewind(day.plan.length - 1));
  const reset = button(actions, t('새 교대', 'Start over'), () => rewind(0));
  const record = element('small', root);
  const saved = element('small', root);

  function rewind(at) {
    day.plan = day.plan.slice(0, at);
    refresh();
    stats.focus();
  }

  function supplies(data) {
    return t('기력 ', 'Energy ') + data.energy + t(' / 완충재 ', ' / Pads ') + data.pads;
  }

  function drawFrame() {
    const i = Number(slider.value);
    const { ticks, speed, stress } = preview.frames[i];
    const move = Number(quote.script[i - 1]);
    landscape(canvas, quote.road, i, stress, move === 3);
    meter.textContent = i + '/' + slider.max + ' ' + (i ? t(...drives[move].name) : t('출발', 'Start')) +
      t(' / 시간 ', ' / Time ') + ticks + t(' / 속도 ', ' / Speed ') + speed +
      t(' / 충격 ', ' / Stress ') + stress + '/' + quote.road.setting.limit;
    canvas.setAttribute('aria-label', t(...quote.road.setting.name) + ' ' + meter.textContent);
  }

  function show(pick) {
    quote = pick;
    preview = travel(pick.road, [...pick.script].map(Number));
    slider.max = String(pick.script.length);
    slider.value = '0';
    balance.textContent = t('배송 후 남는 자원 / ', 'Remaining after delivery / ') + supplies(pick.next);
    advice.textContent = '';
    drawFrame();
  }

  function select(vessel, id) {
    offers = run.choices.filter(q => q.vessel === vessel);
    cargoKeys.forEach((key, i) => key.setAttribute('aria-pressed', String(i === vessel)));
    list.replaceChildren();
    for (const q of offers) {
      const option = element('option', list, q.ticks + t('시간 / ', ' ticks / ') + supplies(q));
      option.selected = q.id === id;
    }
    show(offers[list.selectedIndex]);
  }

  function refresh() {
    const { mode, days } = archive.data;
    day = days[mode];
    engine = schedule(book, mode);
    run = engine.inspect(day.plan);
    const { state, legs, done } = run;
    keys.forEach((key, i) => key.setAttribute('aria-pressed', String(mode === i)));
    stats.textContent = state.stage + '/3 ' + supplies(state) + t(' / 누적 ', ' / Total ') + state.ticks;
    board.replaceChildren();
    shifts[mode].order.forEach((index, i) => {
      const card = element('div', board, null, 'kc-card');
      element('strong', card, t(...courses[index].name));
      const leg = legs[i];
      element('div', card, leg ? t(...leg.road.order.form.title) + ' / ' + leg.ticks :
        i === state.stage ? t('배차 중', 'Choose now') : t('대기', 'Waiting'));
    });
    report.hidden = !done;
    desk.hidden = done;
    report.replaceChildren();
    if (done) {
      element('strong', report, state.ticks === engine.best ? t('최단 배송 성공!', 'Perfect shift!') :
        t('전체 최단보다 늦은 시간 ', 'Behind optimum by ') + (state.ticks - engine.best));
      element('p', report, t('각 선택으로 늘어난 최단 시간입니다. 원하는 배차부터 다시 시작할 수 있습니다.',
        'Each delay shows time lost by that decision. Pick a dispatch to retry from there.'));
      legs.forEach((leg, i) => button(report, t(...leg.road.setting.name) + ' +' + leg.loss, () => rewind(i)));
    } else {
      cargoKeys.forEach((key, i) => {
        key.textContent = t(...book.orders[i].form.title);
        key.disabled = !!(state.used & (1 << i));
      });
      select(run.choices[0].vessel);
    }
    undo.disabled = reset.disabled = !state.stage;
    record.textContent = t('이론 최단 ', 'Optimal total ') + engine.best + t(' / 내 기록 ', ' / My best ') +
      (day.best.length ? engine.inspect(day.best).state.ticks : '-');
    notice(saved, t, archive.commit());
  }

  return visit => {
    book = visit;
    title.textContent = name(book.row);
    archive = shelf(book, 'relay', codec);
    refresh();
  };
}
