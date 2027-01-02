import { button, element, select } from '../../directory-controls.js';
import { notice } from '../journal/archive.js';
import { arrows, width, count, x, y, limit } from './course.js';
import { code, review, readCode, copyCourse } from './pattern.js';
import { locate, square, blueprint } from './tray.js';
import { workshop } from './workshop.js';

export function editor(root, t, storage, active, start) {
  const books = new WeakMap();
  let desk, phase = 0, cell = 0, guide = false;
  const exchange = element('div', root, null, 'kc-bead-exchange');
  const inbox = element('textarea', exchange);
  inbox.maxLength = 160;
  inbox.placeholder = t('받은 코스 번호 BG1-…', 'Received course BG1-…');
  inbox.setAttribute('aria-label', inbox.placeholder);
  inbox.spellcheck = false;
  button(exchange, t('코스 불러오기', 'Load course'), () => load(inbox.value));
  const report = element('output', exchange);
  const recent = select(exchange, [['', t('최근 도전 코스', 'Recent challenges')]]);
  recent.onchange = () => { if (recent.value) load(recent.value); };
  const copy = button(exchange, t('지금 플레이 중인 판 복사', 'Copy current tray'), () => {
    if (desk.copy(active())) reset();
  });
  element('p', root, t('판을 누르거나 좌표를 골라 난간을 바꾸세요. 점은 멈출 수 있는 칸, ×는 목표로 갈 수 없는 정지점입니다. 구간의 끝은 다음 구간의 출발점입니다.',
    'Tap the tray or pick a square to change its rails. Dots are stops. A cross means no path from that stop to the well. Each finish starts the next leg.'));
  const legs = element('div', root, null, 'kc-tools kc-plan-legs');
  const legKeys = Array.from({ length: 4 }, (_, i) => button(legs, '', () => {
    phase = i;
    cell = desk.draft.pins[i];
    draw();
  }));
  const canvas = element('canvas', root);
  canvas.setAttribute('role', 'img');
  const description = element('output', root);
  const picker = select(root, Array.from({ length: count }, (_, i) => [String(i), square(i)]));
  picker.setAttribute('aria-label', t('편집할 칸', 'Square to edit'));
  picker.onchange = () => { cell = Number(picker.value); draw(); };
  canvas.onclick = event => {
    const index = locate(canvas, event);
    if (index === null) return;
    cell = index;
    draw();
  };
  const rails = element('div', root, null, 'kc-tools kc-plan-rails');
  const walls = arrows.map((text, i) => button(rails, text, () => edit(i)));
  const pins = element('div', root, null, 'kc-tools kc-plan-pins');
  const home = button(pins, t('출발점 옮기기', 'Move start'), () => edit('start'));
  const target = button(pins, t('도착점 옮기기', 'Move finish'), () => edit('target'));
  const tools = element('div', root, null, 'kc-tools kc-plan-tools');
  const undo = button(tools, t('무르기', 'Undo'), () => travel(false));
  const redo = button(tools, t('다시 진행', 'Redo'), () => travel(true));
  button(tools, t('난간 비우기', 'Clear rails'), () => edit('blank'));
  button(tools, t('앞 구간 난간 복사', 'Copy previous rails'), () => edit('previous'));
  const line = button(tools, t('최단 경로 표시', 'Show shortest route'), () => { guide = !guide; draw(); });
  const verdict = element('strong', root);
  verdict.setAttribute('role', 'status');
  const saved = element('small', root);
  const delivery = element('div', root, null, 'kc-plan-delivery');
  const field = element('textarea', delivery);
  field.readOnly = true;
  field.setAttribute('aria-label', t('내 코스 번호', 'My course code'));
  field.onfocus = () => field.select();
  button(delivery, t('번호 선택', 'Select code'), () => { field.focus(); field.select(); });
  button(delivery, t('이 코스 플레이', 'Play this course'), () => {
    const round = desk.launch();
    if (round) start(round);
  });
  element('small', root, t('초안 하나와 최근 플레이한 코스 여덟 개를 이 장소에 보관합니다. 번호에는 판과 무늬만 담깁니다.',
    'Keep one draft and eight recent challenges per venue. Codes share the board and colors only.'));

  function reset() {
    phase = 0;
    guide = false;
    cell = desk.draft.pins[0];
    draw();
  }
  function load(id) {
    if (!desk.load(id)) {
      report.textContent = t('코스 번호가 잘못되었거나 완주할 수 없는 판입니다.', 'Invalid code or no playable route.');
      return;
    }
    inbox.value = '';
    reset();
  }
  function travel(forward) {
    if (!desk.back(forward)) return;
    phase = Math.min(phase, desk.draft.boards.length - 1);
    draw();
  }
  function edit(op) {
    if (desk.edit(phase, cell, op)) draw();
  }
  function draw() {
    const draft = desk.draft;
    const result = review(draft);
    const current = result.legs[phase];
    report.textContent = '';
    picker.value = String(cell);
    legKeys.forEach((key, i) => {
      const leg = result.legs[i];
      key.hidden = !leg;
      if (!leg) return;
      key.textContent = (i + 1) + ' / ' + (leg.par < 0 ? '×' : leg.par);
      key.setAttribute('aria-pressed', String(i === phase));
    });
    const ends = current.stops[cell].map((end, i) => arrows[i] + square(end)).join(' ');
    const title = square(current.start) + ' → ' + square(current.target);
    description.textContent = title + ' / ' + square(cell) + ' / ' + ends;
    canvas.setAttribute('aria-label', description.textContent);
    blueprint(canvas, draft, result.legs, phase, cell, guide);
    const rim = [!y(cell), x(cell) === width - 1, cell >= count - width, !x(cell)];
    walls.forEach((key, i) => {
      key.disabled = rim[i];
      const on = !!(current.walls[cell] & (1 << i));
      key.setAttribute('aria-pressed', String(on));
      key.textContent = arrows[i] + (on ? ' ▰' : ' +');
      key.setAttribute('aria-label', square(cell) + ' ' + arrows[i] +
        (on ? t(' 난간 제거', ' Remove rail') : t(' 난간 추가', ' Add rail')));
    });
    home.disabled = target.disabled = draft.pins.includes(cell);
    line.disabled = current.par < 0;
    line.setAttribute('aria-pressed', String(guide && !line.disabled));
    undo.disabled = !desk.undoable;
    redo.disabled = !desk.redoable;
    copy.disabled = code(draft) === code(copyCourse(active()));
    verdict.textContent = result.broken.length ?
      t('막힌 구간 ', 'Blocked legs ') + result.broken.map(i => i + 1).join(', ') :
      t('완주 최단 수 ', 'Course par ') + result.total + '/' + limit +
      (result.game ? '' : t(' / 경로를 줄이세요.', ' / Shorten the route.'));
    notice(saved, t, desk.mode);
    delivery.hidden = !result.game;
    field.value = result.game ? code(draft) : '';
  }
  return book => {
    if (!books.has(book)) books.set(book, workshop(book, storage, active()));
    desk = books.get(book);
    recent.replaceChildren();
    element('option', recent, t('최근 도전 코스', 'Recent challenges')).value = '';
    desk.saved.forEach(({ id, best, moves }, i) => {
      const data = review(readCode(id));
      const name = (i + 1) + ' / ' + data.legs.length + t('구간 ', ' legs ') +
        (best ? '✓ ' + best.length : moves.length) + ' / ' + data.total;
      element('option', recent, name).value = id;
    });
    recent.hidden = !desk.saved.length;
    reset();
  };
}
