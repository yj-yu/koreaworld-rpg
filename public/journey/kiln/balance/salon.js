import { element, button } from '../../directory-controls.js';
import { pigments } from '../ornament.js';
import { heights } from '../blueprint.js';
import { collection, curator, halls, measure, exchange } from './frame.js';
import { mobile } from './mobile.js';

export function salon(root, t) {
  let draft, items, day = 0, offset = 0;
  let match, works, render, positions, plan, weights, selected, suggested;
  const past = [], future = [];
  const hallsBar = element('div', root, null, 'kc-tools kc-beams');
  const labels = [
    ['바람 넷', 'Four winds'], ['여섯 처마', 'Six eaves'], ['여덟 별', 'Eight stars'],
  ];
  const tabs = labels.map((label, i) => button(hallsBar, t(...label), () => {
    if (day !== i) {
      day = i;
      setup();
    }
  }));
  element('p', root, t('그릇 두 개를 골라 자리를 바꾸세요. 가벼운 쪽에 붙는 금색 추의 합을 줄이면 됩니다. 번호 뒤 숫자는 그릇 무게입니다.',
    'Pick two vessels to swap. Minimize the gold weights added to the lighter sides. Each number is followed by the vessel weight.'));
  const loans = element('small', root);
  const choose = button(root, t('작품장 순서 넘기기', 'Cycle shelf selection'), () => {
    offset = (offset + 1) % items.length;
    setup();
  });
  const stage = element('div', root, null, 'kc-mobile-frame');
  const canvas = element('canvas', stage);
  canvas.setAttribute('role', 'img');
  const status = element('strong', root, null, 'kc-status');
  status.setAttribute('role', 'status');
  const buttons = element('div', root, null, 'kc-tools kc-hooks');
  const hooks = Array.from({ length: 8 }, (_, i) => button(buttons, '', () => pick(i)));
  const explanation = element('p', root);
  explanation.setAttribute('role', 'status');
  const tools = element('div', root, null, 'kc-tools kc-balance-tools');
  const undo = button(tools, t('무르기', 'Undo'), () => {
    future.push(positions);
    positions = past.pop();
    clear();
  });
  const redo = button(tools, t('다시 하기', 'Redo'), () => {
    past.push(positions);
    positions = future.pop();
    clear();
  });
  const hint = button(tools, t('다음 교환', 'Suggest swap'), () => {
    selected = null;
    suggested = match.hint(positions);
    update();
    hooks[suggested[0]].focus();
  });
  const reset = button(tools, t('처음 배치', 'Initial layout'), () => {
    past.length = future.length = 0;
    positions = match.opening;
    clear();
  });
  const summary = element('details', root);
  element('summary', summary, t('저울별 무게 계산', 'Beam calculations'));
  element('p', summary, t('축에서 한 칸 떨어진 곳에 두 쪽의 차이만큼 추를 붙입니다. 아래 저울의 그릇과 추를 모두 합쳐 위 저울로 올립니다. 무게는 게임 단위입니다.',
    'A clip one unit from the pivot cancels the difference in moments. The parent carries both the vessels and all clips below. Weights are game units.'));
  const list = element('div', summary);
  const manifest = element('details', root);
  element('summary', manifest, t('전시 출품 목록', 'Exhibition list'));
  const labelsBox = element('div', manifest);
  const card = element('div', root, null, 'kc-card kc-balance-win');
  element('strong', card, t('최소 추로 전시를 마쳤습니다!', 'Exhibition balanced with minimum ballast!'));
  button(card, t('전시 그림 저장', 'Save exhibition image'), () => {
    try {
      const a = document.createElement('a');
      a.download = 'moonware-exhibition-' + positions.length + '.png';
      a.href = canvas.toDataURL('image/png');
      a.click();
    } catch {
      explanation.textContent = t('전시 화면을 캡처하세요.', 'Take a screenshot of the exhibition.');
    }
  });

  function source(work) {
    return work.source === null ? t('대여작', 'Loan') :
      work.source === -1 ? t('내 도안', 'My draft') : t('작품장 ', 'Shelf ') + (1 + work.source);
  }

  function clear() {
    selected = suggested = null;
    update();
  }

  function pick(i) {
    if (i === selected) return clear();
    if (selected === null) {
      selected = i;
      if (!suggested?.includes(i)) suggested = null;
      return update();
    }
    const next = exchange(positions, i, selected);
    if (!next) return;
    past.push(positions);
    if (past.length > 80) past.shift();
    positions = next;
    future.length = 0;
    clear();
  }

  canvas.onclick = event => {
    const rect = canvas.getBoundingClientRect();
    if ((event.clientY - rect.top) / rect.height < .56) return;
    const i = Math.floor((event.clientX - rect.left) / rect.width * positions.length);
    if (i >= 0 && i < positions.length) pick(i);
  };

  function update() {
    const report = measure(plan, weights, positions);
    const won = match.minimum === report.cost;
    render(positions, report, selected, suggested);
    card.hidden = !won;
    hint.disabled = won;
    undo.disabled = !past.length;
    redo.disabled = !future.length;
    reset.disabled = !past.length && !future.length;
    status.textContent = t('추 합계 ', 'Total ballast ') + report.cost + t(' / 최솟값 ', ' / Minimum ') + match.minimum;
    canvas.setAttribute('aria-label', status.textContent + ' / ' + positions.map(id => weights[id]).join(', '));
    list.replaceChildren();
    report.joints.forEach(({ left, right, moment, total }, i) => {
      const [, , a, b] = plan[i];
      const line = element('div', list, null, 'kc-card');
      element('strong', line, String.fromCharCode(65 + i) + ' / ' + left + ' × ' + a +
        (moment ? moment > 0 ? ' > ' : ' < ' : ' = ') + right + ' × ' + b);
      element('div', line, (moment > 0 ? t('오른쪽 추 ', 'Right clip ') : moment < 0 ?
        t('왼쪽 추 ', 'Left clip ') : t('균형 ', 'Balanced ')) + Math.abs(moment) + t(' / 전체 무게 ', ' / Load ') + total);
    });
    labelsBox.replaceChildren();
    hooks.forEach((key, i) => {
      key.hidden = i >= positions.length;
      if (key.hidden) return;
      const w = works[positions[i]];
      const label = (i + 1) + ' / ' + w.mass;
      key.textContent = label;
      key.setAttribute('aria-label', label + ' / ' + source(w));
      key.setAttribute('aria-pressed', String(i === selected));
      key.classList.toggle('kc-guide', suggested?.includes(i) === true);
      const line = element('div', labelsBox, null, 'kc-card');
      element('strong', line, label + ' / ' + source(w) + ' / ' + t(...pigments[w.model.paint].name) + ' / ' + heights[w.model.size]);
      element('small', line, w.code);
    });
    explanation.textContent = suggested ? t('교환 추천 ', 'Swap ') + (suggested[0] + 1) + ' ↔ ' + (suggested[1] + 1) :
      selected === null ? t('아래 버튼이나 그림 속 그릇을 고르세요.', 'Pick a button or vessel in the picture.') :
        (selected + 1) + ' / ' + source(works[positions[selected]]) + t(' / 한 번 더 누르면 취소', ' / Pick again to cancel');
  }

  function setup() {
    plan = halls[day];
    const next = collection(draft, items, plan.length + 1, offset);
    const same = works && works.length === next.length && next.every((work, i) => work.code === works[i].code);
    works = next;
    tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', String(i === day)));
    choose.hidden = items.length < 2;
    loans.textContent = t('부족한 자리는 내 도안의 대여작으로 채웁니다. 배치와 교환은 이번 전시에서만 유지됩니다. 대여작 ',
      'Loans based on your draft fill empty hooks. Swaps last for this exhibition only. Loans ') +
      works.filter(w => w.source === null).length;
    if (same) return update();
    weights = works.map(w => w.mass);
    match = curator(plan, weights);
    positions = match.opening;
    past.length = future.length = 0;
    render = mobile(canvas, plan, works);
    clear();
  }

  return (model, shelf) => {
    if (items !== shelf) offset = 0;
    draft = model;
    items = shelf;
    setup();
  };
}
