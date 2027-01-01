import { element, button, select } from '../directory-controls.js';
import { lookup } from './venues.js';
import { parades } from './parade-calls.js';
import { paradeDesk, checkMarch } from './parade-log.js';
import { signal, callerAdvice, banners, bannerColours } from './procession.js';
import { paradeDrawing } from './parade-art.js';
import { maskLabel, cueStrip, describeSignal, readRoads, paradeExchange } from './parade-notation.js';

export function paradeRoom(parent, t, log, changed) {
  const root = element('details', parent, null, 'st-march');
  const heading = element('summary', root);
  const selectTown = select(root, parades.map((scene, i) =>
    [i, t(...lookup.get(scene.town).city) + ' / ' + t(...scene.title)]));
  selectTown.setAttribute('aria-label', t('행렬 연습 장소', 'Parade rehearsal town'));
  selectTown.onchange = () => choose(Number(selectTown.value));
  const brief = element('p', root);
  element('small', root, t('보낼 깃발을 고르고 한 박자씩 이동하세요. 점선이 각자 갈 길입니다. 같은 칸에 들어가거나 마주 보고 엇갈릴 수 없습니다.',
    'Choose flags to advance one beat along dotted routes. Do not share a tile or exchange places.'));
  const rulebook = element('details', root);
  element('summary', rulebook, t('경로와 특수 기호', 'Routes and symbols'));
  element('p', rulebook, t('○ 열린 문 / × 닫힌 문 / Ⅱ 한 박자 휴식 / 같은 숫자는 동시 도착. 문은 첫 박자부터 표시 순서로 반복합니다.',
    '○ open, × closed, Ⅱ rest one beat, identical numbers arrive together. Gate cycles repeat from beat one.'));
  const roads = element('div', rulebook, null, 'st-record');
  const canvas = element('canvas', root);
  canvas.width = 760;
  canvas.height = 562;
  const clock = element('strong', root);
  const flags = element('div', root, null, 'st-tools st-flags');
  const flagButtons = banners.map((letter, i) => {
    const key = button(flags, letter, () => {
      mask ^= 1 << i;
      focus = i;
      render();
    });
    key.style.borderBottom = '4px solid ' + bannerColours[i];
    return key;
  });
  const presets = element('div', root, null, 'st-tools');
  button(presets, t('이동 가능한 인형 모두', 'Select all available'), () => {
    mask = available();
    focus = -1;
    render();
  });
  button(presets, t('깃발 선택 해제', 'Clear flags'), () => {
    mask = 0;
    focus = -1;
    render();
  });
  const send = button(root, '', () => update(desk.set(mask, strip.mode)));
  const report = element('output', root);
  const controls = element('div', root, null, 'st-tools');
  const undo = button(controls, t('지휘 취소', 'Undo call'), () => { desk.undo(); update(); });
  const redo = button(controls, t('지휘 복원', 'Redo call'), () => { desk.redo(); update(); });
  const restart = button(controls, t('처음부터 연습', 'Rehearse from start'), () => update(desk.load('')));
  const record = button(controls, t('최고 기록 불러오기', 'Load best sequence'), () => {
    const best = checkMarch(log.best(index));
    if (best) update(desk.load(best.state.code));
  });
  const help = element('div', root, null, 'st-tools st-march-help');
  const advice = button(help, t('지휘 도움', 'Calling hint'), suggest);
  const follow = button(help, t('제안대로 움직이기', 'Follow suggestion'), () => {
    if (tip?.type === 'send') update(desk.set(tip.mask));
    else if (tip?.type === 'back') update(desk.load(tip.code));
  });
  const explanation = element('output', root);
  const strip = cueStrip(root, t, update, () => desk);
  const share = paradeExchange(root, t, choose);
  const final = element('div', root, null, 'st-record st-march-result');
  const prize = element('strong', final);
  const finish = element('p', final);
  const lock = element('small', root);
  const desks = new Map();
  let index, desk, scene, mask, tip, focus;
  function available() {
    const state = desk.current;
    let bits = 0;
    state.steps.forEach((n, i) => {
      if (n < scene.map.routes[i] && !(state.rest & 1 << i)) bits |= 1 << i;
    });
    return bits;
  }
  function choose(i, code) {
    index = i;
    selectTown.value = i;
    scene = parades[i];
    if (!desks.has(i)) desks.set(i, paradeDesk(i, log));
    desk = desks.get(i);
    if (code !== undefined) desk.load(code);
    brief.textContent = t(...scene.lead);
    readRoads(roads, scene, t);
    strip.reset();
    update();
  }
  function update(change) {
    if (change?.error) {
      report.textContent = describeSignal(t, change);
      return;
    }
    mask = available();
    focus = -1;
    render();
    if (desk.full.complete) changed(index);
  }
  function suggest() {
    const result = callerAdvice(scene.map, desk.current, scene.limit);
    if (!result) return;
    if (result.type === 'limit') {
      explanation.textContent = t('탐색을 마치지 못했습니다.', 'Search incomplete.');
      return;
    }
    if (result.type === 'send') {
      mask = result.mask;
      focus = -1;
      render();
      explanation.textContent = maskLabel(t, mask) + t(' / 예상 종료 박자 ', ' / Expected last beat ') + result.finish;
    } else {
      explanation.textContent = t('이 박자 이후를 다시 지휘하세요. ', 'Restart after beat ') + result.code.length;
    }
    if (desk.cursor < desk.full.beat || result.type === 'back') {
      explanation.textContent += t(' / 적용하면 이후 박자를 지웁니다.', ' / Applying erases later beats.');
    }
    tip = result;
    follow.disabled = false;
  }
  function headingText() {
    heading.textContent = t('깃발 행렬 연습 ', 'Banner procession ') + log.count + '/' + parades.length;
  }
  function render() {
    headingText();
    const current = desk.current;
    const map = scene.map;
    const preview = current.beat >= scene.limit && !current.complete ?
      { error: 'late' } : signal(map, current, mask);
    paradeDrawing(canvas, map, current, mask, preview, focus);
    const free = available();
    clock.textContent = t('현재 박자 ', 'Beat now ') + current.beat + '/' + scene.limit +
      t(' / 목표 ', ' / Target ') + scene.par + t(' / 동시 이동 ', ' / Capacity ') + map.capacity;
    const positions = [];
    flagButtons.forEach((key, i) => {
      key.hidden = i >= map.count;
      if (key.hidden) return;
      const at = current.at[i];
      const label = banners[i] + ' ' + current.steps[i] + '/' + map.routes[i] +
        (current.rest & 1 << i ? ' Ⅱ' : '');
      positions.push(label + ' (' + (at % map.width + 1) + ', ' + (Math.floor(at / map.width) + 1) + ')');
      key.textContent = label;
      key.disabled = !(free & 1 << i);
      key.setAttribute('aria-pressed', String(Boolean(mask & 1 << i)));
    });
    canvas.setAttribute('aria-label', positions.join(' / '));
    send.textContent = t('한 박자 보내기 ', 'Call one beat ') + maskLabel(t, mask);
    send.disabled = Boolean(preview.error);
    report.textContent = describeSignal(t, preview);
    undo.disabled = !desk.canUndo;
    redo.disabled = !desk.canRedo;
    restart.disabled = !desk.full.beat;
    record.disabled = !log.best(index);
    advice.disabled = current.complete;
    tip = null;
    follow.disabled = true;
    explanation.textContent = '';
    strip.render();
    share(desk.slip);
    final.hidden = !desk.full.complete;
    if (!final.hidden) {
      prize.textContent = t(...scene.title) + ' ' + '★'.repeat(checkMarch(desk.slip).stars);
      finish.textContent = t(...scene.finale);
    }
    lock.textContent = log.local ? t('기록은 이 창에 남습니다. 필요하면 박자표를 복사하세요.',
      'Records stay in this window. Copy a sequence to keep it.') : '';
  }
  headingText();
  root.ontoggle = () => { if (root.open && !desk) choose(0); };
  return {
    select(i) { if (root.open && index !== i) choose(i); },
    show(i) {
      root.open = true;
      choose(i);
      root.scrollIntoView({ block: 'start' });
    },
  };
}
