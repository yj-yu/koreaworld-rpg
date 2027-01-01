import { floorEditor } from './floor-editor.js';
import { element, button, checkbox, select } from '../directory-controls.js';
import { exhibits, invitations } from './gallery-calls.js';
import { galleryEntry } from './gallery-ticket.js';
import { arrows, barrier, compass, galleryAdvice, guide, retrace } from './exhibition.js';
import { floorDrawing } from './gallery-floor.js';
import { lookup, days } from './venues.js';
import { orders } from './paper-orders.js';
import { beadPlays } from './bead-plays.js';

const explanations = {
  arrow: ['화살표 방향으로만 갈 수 있습니다.', 'Leave in the direction of the arrow.'],
  wall: ['벽이 있습니다.', 'There is a wall here.'],
  again: ['이미 지난 칸입니다.', 'Already visited.'],
  order: ['작품 번호를 순서대로 따라가세요.', 'Visit the numbered works in order.'],
  door: ['먼저 같은 소문자를 밟아 문을 여세요.', 'Step on the matching lowercase switch first.'],
  early: ['모든 칸을 밝히고 출구로 가세요.', 'Light every tile before reaching the exit.'],
  done: ['동선을 완성했습니다.', 'Route complete.'],
};

export function galleryRoom(parent, t, supplies, action) {
  const { notebook, beads, prints, visit } = supplies;
  const root = element('details', parent, null, 'st-exhibit');
  const heading = element('summary', root);
  const picker = select(root, invitations.map(call => [call.house, t(...lookup.get(call.house).city) + ' / ' + t(...call.title)]));
  picker.setAttribute('aria-label', t('전시장 선택', 'Gallery'));
  const here = button(root, t('현재 도시로', 'Current city'), () => choose(state.at));
  const brief = element('strong', root);
  const guideText = element('small', root);
  guideText.textContent = t('모든 칸을 한 번씩 지나 깃발에서 끝내세요. 숫자는 작은 순서대로, 화살표에서는 표시된 방향으로 출발합니다. a와 b는 A와 B를 여닫습니다.',
    'Visit every tile once and finish at the flag. Follow numbers in order and arrows on departure. Switches a and b toggle A and B.');
  const canvas = element('canvas', root);
  canvas.width = 800;
  canvas.height = 450;
  canvas.tabIndex = 0;
  const status = element('output', root);
  const row = element('div', root, null, 'st-tools st-compass');
  const keys = compass.map(dir => button(row, arrows[dir], () => step(dir)));
  const operations = element('div', root, null, 'st-tools');
  const undo = button(operations, t('한 칸 뒤로', 'Step back'), () => restore(walk.path.slice(0, -1)));
  button(operations, t('처음부터', 'Restart'), () => restore(''));
  const hint = button(operations, t('길 찾기', 'Suggest route'), () => {
    tip = galleryAdvice(call.plan, walk);
    if (tip.type === 'limit') message.textContent = t('경로 탐색 한도에 도달했습니다.', 'Route search reached its limit.');
    if (tip.type === 'step') message.textContent = t('다음 칸 ', 'Next square ') + arrows[tip.direction];
    if (tip.type === 'back') message.textContent = t('되돌릴 칸 수 ', 'Steps to rewind ') + (walk.path.length - tip.path.length);
    render();
  });
  const apply = button(operations, t('제안 적용', 'Follow suggestion'), () => {
    if (tip?.type === 'step') step(tip.direction);
    else if (tip?.type === 'back') restore(tip.path);
  });
  const message = element('output', root);
  const stock = element('div', root, null, 'st-deck');
  const caseA = element('div', stock, null, 'st-record');
  const addBeads = checkbox(caseA, t('구슬 작품 전시', 'Show bead sculpture'));
  const makeBeads = button(caseA, '', () => visit('bead', call.bead));
  const caseB = element('div', stock, null, 'st-record');
  const addScreen = checkbox(caseB, t('한지 작품 전시', 'Show paper screen'));
  const makePaper = button(caseB, '', () => visit('screen', call.screen));
  element('small', root, t('작품 없이도 열 수 있습니다. 작품마다 손님이 7명씩 늘며 두 점을 함께 걸면 장비 마모가 1 늘어납니다. 좌석 수를 넘길 수 없습니다.',
    'Optional works attract seven visitors each, up to capacity. Showing both adds one wear.'));
  const result = element('div', root, null, 'st-record st-admission');
  const honours = element('details', root);
  element('summary', honours, t('도시별 관객 후기', 'Visitor notes'));
  const reviews = element('div', honours, null, 'st-record');
  let state, walk, call, hit, tip;
  floorEditor(root, t, () => call, supplies.album);
  function choose(id) {
    picker.value = id;
    call = exhibits.get(id);
    walk = notebook.open(id);
    tip = null;
    message.textContent = '';
    addBeads.checked = Boolean(beads.exhibit(call.bead));
    addScreen.checked = Boolean(prints.best(call.screen));
    render();
  }
  function restore(path) {
    const next = retrace(call.plan, path);
    if (!next) return;
    walk = next;
    notebook.save(call.house, path);
    message.textContent = '';
    tip = null;
    render();
  }
  function step(direction) {
    const reason = barrier(call.plan, walk, direction);
    if (reason) {
      message.textContent = t(...explanations[reason]);
      return;
    }
    restore(guide(call.plan, walk, direction).path);
  }
  picker.onchange = () => choose(picker.value);
  addBeads.onchange = addScreen.onchange = showEntry;
  canvas.onclick = event => {
    const rect = canvas.getBoundingClientRect();
    const direction = hit((event.clientX - rect.left) * 800 / rect.width, (event.clientY - rect.top) * 450 / rect.height);
    if (direction) step(direction);
  };
  canvas.onkeydown = event => {
    const dir = { ArrowUp: 'N', ArrowDown: 'S', ArrowLeft: 'W', ArrowRight: 'E' }[event.key];
    if (!dir) return;
    event.preventDefault();
    event.stopPropagation();
    step(dir);
  };
  function showEntry() {
    result.replaceChildren();
    if (call.house !== state.at) {
      element('small', result, t('다른 도시의 연습입니다. 현지에서만 전시를 열 수 있습니다.', 'Practice only. Visit this city to open the show.'));
      return;
    }
    if (state.log.some(row => row.gallery?.house === call.house)) {
      element('strong', result, t(...call.closing));
      return;
    }
    if (!walk.complete || state.day > days) return;
    const text = galleryEntry(call.house, walk.path,
      addBeads.checked && beads.exhibit(call.bead), addScreen.checked && prints.best(call.screen));
    action(result, t('하루 전시 열기', 'Host for one day'), 'exhibit:' + text);
  }
  function render() {
    const { plan } = call;
    here.hidden = call.house === state.at;
    brief.textContent = t(...call.brief);
    hit = floorDrawing(canvas, plan, walk, tip);
    const opened = t('열림', 'Open'), closed = t('닫힘', 'Closed');
    const gates = ['a', 'b'].filter(c => plan.map.includes(c)).map(c => c.toUpperCase() + ' ' + (walk[c] ? opened : closed));
    status.textContent = [
      walk.complete ? t('동선 완성', 'Complete') : walk.visited.size + '/' + plan.tiles.length,
      t('방향 전환 ', 'Turns ') + walk.turns + '/' + call.par,
      ...gates,
      ...(notebook.locked ? [t('이번 방문만 저장', 'Session only')] : []),
    ].join(' / ');
    canvas.setAttribute('aria-label', brief.textContent + ' ' + status.textContent);
    keys.forEach((key, i) => {
      const reason = barrier(plan, walk, compass[i]);
      key.disabled = reason === 'wall' || reason === 'done';
      key.title = reason ? t(...explanations[reason]) : arrows[compass[i]];
    });
    apply.hidden = !tip || tip.type === 'limit';
    undo.disabled = !walk.path;
    hint.disabled = walk.complete;
    addBeads.disabled = !beads.exhibit(call.bead);
    addScreen.disabled = !prints.best(call.screen);
    makeBeads.textContent = t(...beadPlays[call.bead].name);
    makePaper.textContent = t(...orders[call.screen].title);
    showEntry();
  }
  root.ontoggle = () => {
    if (root.open && state) {
      if (!call) choose(state.at);
      else render();
    }
  };
  return current => {
    const changed = state?.at !== current.at;
    state = current;
    reviews.replaceChildren();
    const events = state.log.filter(row => row.gallery);
    heading.textContent = t('마을 전시 안내 ', 'Gallery walks ') + events.length + '/' + invitations.length;
    for (const row of events) {
      const item = exhibits.get(row.gallery.house);
      element('strong', reviews, t(...item.title) + ' ' + '★'.repeat(row.gallery.stars));
      element('p', reviews, t(...item.closing));
    }
    honours.hidden = events.length === 0;
    if (changed) call = null;
    if (root.open) choose(call?.house ?? state.at);
  };
}
