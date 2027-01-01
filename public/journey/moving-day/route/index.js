import { el, action, group, repaint, announce } from '../elements.js';
import { streets, signs, badges } from './streets.js';
import { board, collected, complete, grade, limit, opensIn, restore, solve, step } from './planner.js';

const labels = {
  '>':['오른쪽', 'Right'],
  '<':['왼쪽', 'Left'],
  '^':['위쪽', 'Up'],
  v:['아래쪽', 'Down'],
  wait:['대기', 'Wait']
};
const errors = {
  oneway:['화살표를 따라 나가세요.', 'Leave in the direction of the arrow.'],
  wall:['길이 막혔어요.', 'That way is blocked.'],
  closed:['도착할 때 차단기가 닫혀요. 대기로 시간을 맞추세요.',
    'The gate will be closed when you arrive. Wait to line up the time.'],
  fragile:['완충재가 없어요. 포장점을 찾거나 턱을 피하세요.',
    'No pads left. Find the packing shop or avoid the bump.'],
  late:['마감이 지났어요. 몇 수 되돌려 먼저 수령하세요.',
    'The shop is closing. Undo a few steps and pick up earlier.'],
  limit:['운행 한도입니다. 되돌리거나 처음부터 다시 계획하세요.',
    'Route limit reached. Undo or plan again.']
};
const arrows = {'>':'→','<':'←','^':'↑',v:'↓',wait:'◷'};
const keys = {ArrowUp:'^', ArrowLeft:'<', ArrowRight:'>', ArrowDown:'v'};

export function mount({root, english, level, data, save, finish}) {
  const t = pair => pair[Number(english)];
  const b = board(streets[level]);
  const optimum = solve(b).length;
  const {log,states} = restore(b,data);
  const message = announce(el('p','md-feedback'));
  let hint = null;
  const info = () => t(['트럭을 옮겨 필수 장소를 모두 들른 뒤 새집으로 가세요.',
    'Visit every required stop, then drive to the new home.']);

  function drive(command) {
    const next = step(b,states.at(-1),command);
    const error = log.length >= limit ? 'limit' : next.error;
    if (error) {
      if (errors[error]) message.textContent = t(errors[error]);
      return;
    }
    log.push(command);
    states.push(next.state);
    const sign = b.cells[next.state.at];
    let text = t(labels[command]) + ' / ' + t(signs[sign]);
    if (sign === 'H' && !complete(b,next.state)) text = t([
      '아직 들를 곳이 있어요. 표시된 목록을 확인하세요.',
      'Check the list for stops you still need to visit.']);
    update(text);
  }

  function update(text) {
    hint = null;
    save({log});
    render(text);
  }

  function rewind(n) {
    log.splice(n);
    states.splice(n+1);
    update(t(['경로를 되돌렸습니다.', 'Route rewound.']));
  }

  function suggest() {
    const plan = solve(b,states.at(-1));
    if (!plan || plan.length + log.length > limit) {
      render(t(['여기서 완주할 수 없어요. 되돌리기로 갈림길을 바꿔요.',
        'No finish from here. Undo to try a different junction.']));
      return;
    }
    hint = plan[0];
    render(t(['추천 방향', 'Suggested move']) + ' / ' + t(labels[hint]) +
      ' / ' + t(['남은 거리', 'Steps left']) + ' ' + plan.length);
  }

  function map(state) {
    const grid = el('div','md-grid md-streets');
    grid.style.setProperty('--cols', b.width);
    const visited = new Set(states.map(s=>s.at));
    for (let i=0;i<b.cells.length;i++) {
      const sign = b.cells[i];
      const here = state.at === i;
      const symbol = here ? '▣' : collected(state,sign) ? '✓' : badges[sign];
      const cell = el('div','md-road',symbol);
      if (here) cell.classList.add('md-here');
      else if (sign === '#') cell.classList.add('md-wall');
      else if (sign === 'G' && opensIn(b,state.minute+1)) cell.classList.add('md-shut');
      else if (visited.has(i)) cell.classList.add('md-trail');
      else if (sign !== '.') cell.classList.add('md-point');
      const description = (here ? t(['현재 위치', 'Current location']) + ' / ' : '') + t(signs[sign]);
      cell.title = description;
      cell.setAttribute('role','img');
      cell.setAttribute('aria-label', description);
      grid.append(cell);
    }
    return grid;
  }

  function render(text) {
    const state = states.at(-1);
    const won = complete(b,state);
    const box = el('div','md-side');
    const metric = t(['이동 시간', 'Minutes']) + ' ' + state.minute + ' / ' +
      t(['최단', 'Best possible']) + ' ' + optimum;
    box.append(el('strong','md-number',metric));
    const checklist = el('div','md-row');
    for (const sign of [...b.required,'H']) {
      const done = sign === 'H' ? won : collected(state,sign);
      checklist.append(el('span','md-tag' + (done?' md-good':''), (done?'✓ ':badges[sign]+' ') + t(signs[sign])));
    }
    box.append(checklist);
    if (b.deadline && !collected(state,'T')) box.append(el('span','md-small',
      t(['수령까지 남은 시간', 'Time left to pick up']) + ' ' + (b.deadline-state.minute)));
    if (b.cells.includes('B')) box.append(el('span','md-small',
      t(['완충재', 'Pads']) + ' ' + state.pads + ' / ' +
      t(['∿ 한 개 소모, +2 한 번 보충', '∿ uses one, +2 refills once'])));
    if (b.period > 1) box.append(el('span','md-small',
      t(['Ⅱ 진입 전 필요한 대기', 'Ⅱ Wait before entering']) + ' ' + opensIn(b,state.minute+1) +
      ' / ' + t(['주기', 'Period']) + ' ' + b.period));
    if (won) {
      const score = grade(state.minute,optimum);
      box.append(action('finish',t(['도착 확인', 'Confirm arrival']) + ' / ' + score,
        () => finish({score,moves:log.length}),'md-primary'));
    } else {
      const pad = el('div','md-pad');
      for (const cmd of ['^','<','wait','>','v']) {
        const move = action(cmd,cmd === 'wait' ? t(labels.wait) : arrows[cmd],()=>drive(cmd),
          cmd === hint ? 'md-primary' : '');
        move.setAttribute('aria-label',t(labels[cmd]));
        pad.append(move);
      }
      box.append(pad);
    }
    box.append(group('md-row',
      action('undo',t(['한 칸 전', 'Undo step']),()=>rewind(log.length-1),'',!log.length),
      action('reset',t(['출발지로', 'Restart']),()=>rewind(0),'',!log.length),
      !won && action('hint',t(['길 힌트', 'Route hint']),suggest)));
    message.textContent = won ? t(['모든 짐이 도착했습니다.', 'Everything arrived.']) : text;
    box.append(message);
    const title = group('md-row',el('h3','',t(b.title)),
      el('span','md-small',t(['가상 도로', 'Fictional streets'])));
    repaint(root,title,el('p','md-copy',t(b.brief)),group('md-split',map(state),box));
  }

  function keydown(e) {
    if (e.altKey || e.ctrlKey || e.metaKey || !keys[e.key] || complete(b, states.at(-1))) return;
    e.preventDefault();
    if (!e.repeat) drive(keys[e.key]);
  }
  root.addEventListener('keydown',keydown);
  render(info());
  return () => root.removeEventListener('keydown',keydown);
}
