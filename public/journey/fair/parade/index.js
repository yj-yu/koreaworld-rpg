import {element, button} from '../../directory-controls.js';
import {commission, curtain, complete, apply, judgement, suggestion} from './procession.js';
import {decor, names as lanternNames} from './paper.js';
import {repairPage, repairGuide, fleetPage, fleetGuide} from './workshop.js';
import {walkPage, walkGuide} from './walk.js';
import {neighbours} from './streets.js';

function guide(view, show, run) {
  const {root, t, names, press} = view;
  const move = suggestion(show, run);
  let hint;
  if (run.act === 1) hint = repairGuide(t, move, show.design);
  if (run.act === 2) hint = fleetGuide(t, move, names);
  if (run.act === 3) hint = walkGuide(t, move, show.map, run.current, names);
  element('p', root, hint, 'lp-status').setAttribute('role', 'status');
  const bar = element('div', root, null, 'lp-tools');
  press(bar, t('이 한 수 적용', 'Take this move'), {type:'take'}, 'take').className = 'lp-guide';
}

export function mount({root, seed, level, t, signal, done, month = 1}) {
  if (signal?.aborted) return;
  const show = commission(seed, level, month);
  const titles = [
    t('한지등의 봉인', 'The lantern seal'),
    t('등불 출발대', 'Assemble the lanterns'),
    t('골목 점등 행렬', 'Light the lanes'),
  ];
  const names = lanternNames(t);
  const panel = element('section', root, null, 'lp-night');
  decor(panel);
  const content = element('div', panel);
  let run = curtain(show);
  let closed = false;
  const isActive = () => !closed && !signal?.aborted && root.contains(panel);

  function publish() {
    const result = judgement(show, run);
    if (!result || !isActive()) return;
    closed = true;
    const summary = [
      names[show.design.mark],
      show.map.stops.length + ' ' + t('곳 점등', 'stops lit'),
      run.current.time + ' ' + t('분', 'min'),
    ].join(' / ');
    done({stars:result.stars, summary});
  }

  function update(action, key) {
    if (!isActive()) return;
    if (action.type === 'next' && run.act === 3) return publish();
    const next = apply(show, run, action);
    if (run === next) return;
    const transition = run.act !== next.act;
    run = next;
    paint(transition ? 'title' : key);
  }

  function press(parent, label, action, key) {
    const control = button(parent, label, () => {
      if (control.disabled || !content.contains(control)) return;
      update(action, key);
    });
    control.dataset.parade = key;
    return control;
  }

  const view = {root:content, names, t, press};
  function paint(focus) {
    content.replaceChildren();
    const act = run.act;
    const solved = complete(show, run);
    const title = element('h3', content, act + '/3 ' + titles[act - 1]);
    title.dataset.act = String(act);
    title.tabIndex = -1;
    if (act === 1) repairPage(view, show.design, run.current);
    if (act === 2) fleetPage(view, show.train, run.current);
    if (act === 3) walkPage(view, show, run);
    if (run.help) guide(view, show, run);
    const actions = element('div', content, null, 'lp-tools');
    if (solved) {
      let text = t('행렬 정하기', 'Arrange the line');
      if (act === 2) text = t('행렬 출발', 'Start walking');
      if (act === 3) text = t('행렬 기록하기', 'Record parade') + ' / ' + '★'.repeat(judgement(show, run).stars);
      press(actions, text, {type:'next'}, 'next').className = 'lp-next';
    }
    const undo = press(actions, t('한 수 취소', 'Undo'), {type:'rewind'}, 'undo');
    undo.disabled = !run.past.length;
    press(actions, t('이번 장 다시', 'Retry this act'), {type:'restart'}, 'restart');
    if (!solved && !run.help) press(actions, t('한 수 힌트', 'One hint'), {type:'hint'}, 'hint');
    const explanation = t('힌트 한 번과 지각은 각각 별 하나씩 줄여요. 최저 별 하나이며 다시 해도 힌트 수는 남아요.',
      'Lose one star per hint and one for arriving late. Keep at least one. Retry keeps your hint count.');
    element('p', content, t('사용한 힌트', 'Hints used') + ' ' + run.hints + ' / ' + explanation);
    if (!focus) return;
    const active = key => content.querySelector('[data-parade="' + key + '"]:not(:disabled)');
    let node;
    if (focus === 'title' || focus === 'restart') node = title;
    else if (solved) node = active('next');
    else if (run.help) node = active('take');
    else if (focus === 'take') node = active('hint');
    else node = active(focus);
    if (!node && act === 2) node = content.querySelector('.lp-tokens button:not(:disabled)');
    if (!node && act === 3) node = content.querySelector('.lp-road button:not(:disabled)');
    (node || title).focus({preventScroll:true});
    if (node === title || solved) (node || title).scrollIntoView({block:'nearest'});
  }

  panel.addEventListener('keydown', event => {
    if (!isActive() || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    if (run.act !== 3 || complete(show, run)) return;
    const jump = new Map([['ArrowUp', -show.map.size], ['ArrowDown', show.map.size],
      ['ArrowLeft', -1], ['ArrowRight', 1]]).get(event.key);
    if (!jump) return;
    event.preventDefault();
    if (event.repeat) return;
    const tile = run.current.tile + jump;
    if (neighbours(show.map.size, run.current.tile).includes(tile)) update({type:'step', tile}, 'block-' + tile);
  }, {signal});
  paint();
}
