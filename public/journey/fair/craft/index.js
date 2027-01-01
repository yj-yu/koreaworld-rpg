import {button, element} from '../../directory-controls.js';
import {order, begin, craft, solved, help} from './studio.js';
import {commissions} from './wheel.js';
import {style} from './vessel.js';
import {throwing} from './throwing.js';
import {colouring, motifs, paints} from './colours.js';
import {firing, knobs} from './firing.js';
import {actions} from './kiln.js';

function instruction(t, move) {
  if (move.type === 'borrow') {
    return t('흙 한 칸 옮기기', 'Transfer one unit') + ' / ' + (move.from + 1) + ' → ' + (move.to + 1);
  }
  if (move.type === 'add') return t('한 숟가락 넣기', 'Add one spoon') + ' / ' + paints(t)[move.id];
  if (move.type === 'fire') return knobs(t)[actions.indexOf(move.action)];
  return t('이 상태에서 완성할 수 없어요. 한 수 되돌리세요.',
    'No solution from here. Undo one move.');
}

export function mount({root, seed, level, month = 1, t, signal, done}) {
  if (signal?.aborted) return;
  const job = order(seed, level, month);
  const [name, brief] = commissions(t)[job.shape.type];
  const titles = [t('물레 성형', 'Throw the clay'), t('유약 조색', 'Mix the glaze'), t('가마 돌보기', 'Tend the kiln')];
  const labels = [t('초벌 마치기', 'Finish first firing'), t('가마에 넣기', 'Load kiln'), t('그릇 건네기', 'Deliver vessel')];
  const shop = element('section', root, null, 'clay-shop');
  style(shop);
  const content = element('div', shop);
  let state = begin(job);
  let selected = -1;
  let closed = false;
  const stars = () => Math.max(1, 3 - state.hints);
  function dispatch(command, key) {
    if (closed || signal?.aborted || !root.contains(shop)) return;
    if (command.type === 'next' && state.act === 3 && solved(job, state)) {
      closed = true;
      done({stars:stars(), summary:name + ' / ' + motifs(t)[state.motif]});
      return;
    }
    if (command.type === 'choose') {
      if (selected < 0 || selected === command.id) {
        selected = selected < 0 && state.clay[command.id] > 2 ? command.id : -1;
        render(key);
        return;
      }
      command = {type:'borrow', from:selected, to:command.id};
    }
    const next = craft(job, state, command);
    if (next === state) return;
    state = next;
    selected = -1;
    render(key);
  }
  function press(parent, label, command, key) {
    const control = button(parent, label, () => {
      if (!control.disabled && content.contains(control)) dispatch(command, key);
    });
    control.dataset.craft = key;
    return control;
  }
  const view = {root:content, t, press, dispatch};
  function render(focus) {
    content.replaceChildren();
    const {act} = state;
    const ready = solved(job, state);
    const title = element('h3', content, act + '/3 ' + titles[act - 1] + ' / ' + name);
    title.tabIndex = -1;
    title.dataset.act = String(act);
    if (act === 1) {
      element('p', content, brief, 'clay-summary');
      throwing(view, job, state, selected, name);
    } else if (act === 2) colouring(view, job, state, name);
    else firing(view, job, state, name);
    if (state.guided) {
      const text = instruction(t, help(job, state));
      element('p', content, text, 'clay-message').setAttribute('role','status');
    }
    const row = element('div', content, null, 'clay-controls');
    if (ready) {
      const label = labels[act - 1] + (act === 3 ? ' / ' + '★'.repeat(stars()) : '');
      press(row, label, {type:'next'}, 'next').className = 'clay-main';
    } else if (state.guided) {
      press(row, t('이 한 수 적용', 'Take this move'), {type:'take'}, 'take').className = 'clay-main';
    } else {
      press(row, t('한 수 힌트', 'One hint'), {type:'hint'}, 'hint');
    }
    const undo = press(row, t('한 수 취소', 'Undo'), {type:'undo'}, 'undo');
    undo.disabled = state.act === 1 ? !state.undo.length : state.act === 2 ? !state.cups.length : state.fires.length <= 1;
    press(row, t('이 단계 다시', 'Retry this stage'), {type:'reset'}, 'reset');
    const rule = t('게임용 수치입니다. 힌트마다 별 하나가 줄고 최저 하나가 남아요. 다시 해도 힌트 수는 유지됩니다.',
      'Game units only. Each hint costs one star down to one. Retry keeps the hint count.');
    element('p', content, '★'.repeat(stars()) + ' / ' + rule);
    if (!focus) return;
    const lookup = key => content.querySelector('[data-craft="' + key + '"]:not(:disabled)');
    let target;
    if (focus === 'next' || focus === 'reset') target = title;
    else if (ready) target = lookup('next');
    else if (state.guided) target = lookup('take');
    else target = lookup(focus) || lookup('hint');
    target.focus({preventScroll:true});
    if (ready || target === title) target.scrollIntoView({block:'nearest'});
  }
  render();
}
