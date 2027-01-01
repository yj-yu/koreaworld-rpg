import { button, element, select, checkbox } from '../directory-controls.js';
import { coordinates, beadName, cabinetPuzzle, inspectBox, views } from './box-rays.js';
import { beadPlays } from './bead-plays.js';
import { deduction, recover, search } from './deductions.js';
import { drawBeads, pickBead } from './bead-stage.js';
import { beadGrid, rayPanel, explain } from './ray-panel.js';
import {
  beadSession, printStudy, parseStudy, parsePuzzle, printPuzzle, castPuzzle,
} from './bead-book.js';

export function beadRoom(parent, t, book) {
  const root = element('section', parent, null, 'st-record st-bead');
  const list = select(root, beadPlays.map((play, i) => [i, t(...play.name)]));
  list.setAttribute('aria-label', t('구슬 극목', 'Bead plays'));
  const tools = element('div', root, null, 'st-tools');
  const official = button(tools, t('극목 열기', 'Open play'), choose);
  const size = select(tools, [2, 3, 4, 5].map(n => [n, n + ' × ' + n + ' × ' + n]));
  size.setAttribute('aria-label', t('상자 크기', 'Box size'));
  button(tools, t('새 문제 만들기', 'New design'), design);
  const score = element('small', root);
  const arena = element('div', root, null, 'st-record');
  const exchange = element('details', root);
  element('summary', exchange, t('구슬 상자 공유와 불러오기', 'Share or open a cabinet'));
  element('small', exchange, t('창작 중에는 문제만, 풀이 중에는 현재 배치까지 공유합니다.', 'Designs share clues only. Studies include your current position.'));
  const out = element('textarea', exchange);
  out.readOnly = true;
  out.setAttribute('aria-label', t('구슬 상자 코드', 'Cabinet code'));
  out.onfocus = () => out.select();
  const input = element('textarea', exchange);
  input.maxLength = 350;
  input.setAttribute('aria-label', t('친구의 구슬 상자', 'Guest cabinet'));
  const feedback = element('output', exchange);
  button(exchange, t('별도 상자에서 열기', 'Open as guest'), () => {
    const text = input.value.trim();
    const study = parseStudy(text);
    const box = study?.box ?? parsePuzzle(text);
    if (!box) {
      feedback.textContent = t('단서나 배치를 확인할 수 없습니다.', 'Cannot verify clues or position.');
      return;
    }
    feedback.textContent = '';
    mount(beadSession(box, study?.state), -1);
    arena.scrollIntoView({ block: 'start' });
  });
  let started = false;
  list.onchange = choose;
  function choose() {
    const i = Number(list.value);
    mount(book.open(i), i);
  }
  function design() {
    const n = Number(size.value);
    mount(beadSession(cabinetPuzzle(n, '?'.repeat(3 * n * n), 1)), -2);
  }

  function mount(run, index, saved) {
    arena.replaceChildren();
    const maker = index === -2;
    const local = index >= 0;
    official.setAttribute('aria-pressed', String(local));
    const { box } = run;
    const n = box.width;
    let focus = 0, turn = 0, ray = null, points = [], value = 'o';
    let tip = null, snapshot = null, pins = [], drafted;
    const note = local ? t(...beadPlays[index].note) : maker
      ? t('놓은 구슬을 단서로 바꿉니다. 빈자리는 자동으로 비웁니다.', 'Cast your beads into clues. Unmarked spaces count as empty.')
      : t('손님 상자는 극목 기록과 별도로 풉니다.', 'Guest studies are separate from your collection.');
    element('strong', arena, note);
    const progress = element('output', arena, null, 'st-bead-progress');
    const row = element('div', arena, null, 'st-cabinet');
    const left = element('div', row, null, 'st-record');
    const canvas = element('canvas', left);
    canvas.width = 800;
    canvas.height = 450;
    canvas.setAttribute('aria-label', t('입체 구슬 모형', 'Bead sculpture'));
    const camera = element('div', left, null, 'st-tools');
    button(camera, '↶ ' + t('회전', 'Rotate'), () => { turn = (turn + 1) % 4; render(); });
    const cut = checkbox(camera, t('한 층만', 'Isolate layer'));
    cut.onchange = render;
    const right = element('div', row, null, 'st-record');
    const levels = element('div', right, null, 'st-tools st-levels');
    const tabs = Array.from({ length: n }, (_, i) => button(levels, (i + 1) + t('층', 'F'), () => {
      move(i * n * n + focus % (n * n));
    }));
    const grid = beadGrid(right, box, t, change, move);
    const position = element('strong', right);
    const brushes = element('div', arena, null, 'st-tools st-brushes');
    const modes = [['o', t('구슬 놓기', 'Place')], ['x', t('비움 표시', 'Exclude')], ['.', t('지우기', 'Erase')]];
    const buttons = modes.map(([token, name]) => button(brushes, name, () => { value = token; render(); }));
    const actions = element('div', arena, null, 'st-tools');
    const undo = button(actions, t('한 수 취소', 'Undo'), () => jump(run.cursor - 1));
    const redo = button(actions, t('다시 적용', 'Redo'), () => jump(run.cursor + 1));
    button(actions, t('처음부터', 'Restart'), () => {
      if (local) {
        book.reset(index);
        choose();
      } else mount(beadSession(box), index);
    });
    const message = element('output', arena);
    const options = element('div', arena, null, 'st-tools');
    const style = select(options, [['number', t('숫자', 'Counts')], ['shape', t('윤곽', 'Silhouette')]]);
    const blind = select(options, [[-1, t('세 방향', 'All views')], ...views.map((v, i) => [i, t(...v.title) + t(' 숨김', ' hidden')])]);
    const pin = button(options, t('선택 칸 고정', 'Fix selection'), () => {
      pins = pins.includes(focus) ? pins.filter(i => i !== focus) : [...pins, focus];
      render();
    });
    const test = button(options, t('시험 풀이', 'Test solve'), () => {
      if (!drafted) return;
      const copy = drafted;
      mount(beadSession(copy), -1);
      button(arena, t('원본 편집으로 돌아가기', 'Back to design'), () => {
        mount(run, -2, { pins, style: style.value, blind: blind.value });
      });
    });
    if (saved) {
      pins = saved.pins;
      style.value = saved.style;
      blind.value = saved.blind;
    }
    style.onchange = blind.onchange = render;
    options.hidden = !maker;
    const help = element('div', arena, null, 'st-tools');
    help.hidden = maker;
    const suggest = button(help, t('힌트 보기', 'Hint'), () => {
      tip = deduction(box, run.state);
      if (tip?.at != null) focus = tip.at;
      ray = tip?.id >= 0 ? tip.id : null;
      if (['conflict', 'inconsistent'].includes(tip?.type)) snapshot = recover(box, run.states, run.cursor);
      message.textContent = explain(t, box, tip);
      render();
    });
    const apply = button(help, t('힌트 적용', 'Apply hint'), () => {
      if (tip?.at != null && run.put(tip.at, tip.value)) changed();
    });
    const back = button(help, t('풀 수 있는 지점으로', 'Recover'), () => {
      if (snapshot !== null && (snapshot > 0 || search(box, run.states[0], 1, 400).answers.length)) jump(snapshot);
      else if (local) { book.reset(index); choose(); }
      else mount(beadSession(box), index);
    });
    const exhibit = button(help, t('보관한 완성작', 'Saved exhibit'), () => {
      mount(beadSession(box, book.exhibit(index)), -1);
    });
    const next = button(help, t('다음 극목', 'Next play'), () => {
      list.value = String((index + 1) % beadPlays.length);
      choose();
    });
    element('small', arena, t('현재 수 / 목표 수. *는 하나 이상, ?는 자유, ◆는 고정입니다. 단서를 누르면 해당 줄을 따라갑니다.',
      'Current / target. * needs at least one, ? is free, ◆ is fixed. Select a clue to follow its ray.'));
    const targets = element('div', arena);
    let panel;
    if (!maker) panel = rayPanel(targets, box, t, look);
    function look(line) {
      const i = ray === line.id ? line.cells.indexOf(focus) + 1 : 0;
      ray = line.id;
      focus = line.cells[i % n];
      render();
    }
    function move(at) {
      focus = at;
      ray = null;
      render();
    }
    function change(at) {
      focus = at;
      if (box.base[at] !== '.' || pins.includes(at)) {
        message.textContent = t('고정된 칸입니다.', 'Fixed position.');
        render();
        return;
      }
      if (run.put(at, run.state[at] === value ? '.' : value)) changed();
      else move(at);
    }
    canvas.onclick = event => {
      const rect = canvas.getBoundingClientRect();
      const at = pickBead(points, (event.clientX - rect.left) * 800 / rect.width,
        (event.clientY - rect.top) * 450 / rect.height, n);
      if (at !== null) change(at);
    };
    function jump(cursor) {
      if (run.go(cursor)) changed();
    }
    function changed() {
      ray = tip = snapshot = null;
      message.textContent = '';
      if (local) book.save(index);
      render();
    }
    function render() {
      const { state, report } = run;
      const layer = coordinates(n, focus).z;
      score.textContent = t('완성작 ', 'Exhibits ') + book.total + '/' + beadPlays.length +
        (book.readonly ? t(' / 이번 방문만 저장', ' / Session only') : '');
      tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', String(i === layer)));
      buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(modes[i][0] === value)));
      points = drawBeads(canvas, box, state, layer, turn, focus, cut.checked, ray);
      position.textContent = beadName(n, focus);
      grid(state, focus, pins);
      undo.disabled = run.cursor === 0;
      redo.disabled = run.cursor === run.states.length - 1;
      exhibit.hidden = !local || !book.exhibit(index);
      next.hidden = !local || !report.complete;
      suggest.disabled = report.complete;
      apply.hidden = tip?.at == null;
      back.hidden = !['conflict', 'inconsistent'].includes(tip?.type);
      if (maker) {
        pin.setAttribute('aria-pressed', String(pins.includes(focus)));
        drafted = castPuzzle(n, state, style.value, Number(blind.value), pins);
        targets.replaceChildren();
        out.value = '';
        test.disabled = true;
        progress.textContent = t('고정하지 않은 구슬을 하나 이상 놓으세요.', 'Add at least one movable bead.');
        if (!drafted) return;
        rayPanel(targets, drafted, t, look)(inspectBox(drafted, state.replaceAll('.', 'x')), focus, ray);
        const result = search(drafted, drafted.base, 2, 400);
        if (!result.answers.length) {
          progress.textContent = t('검증 한도 초과. 칸을 더 고정하세요.', 'Search limit. Fix more positions.');
          return;
        }
        out.value = printPuzzle(drafted);
        test.disabled = false;
        progress.textContent = report.filled + ' / ' + (result.answers.length > 1 ? t('여러 정답', 'Multiple answers')
          : result.exhausted ? t('유일한 정답', 'Unique solution') : t('풀이 가능', 'Solvable'));
        return;
      }
      out.value = printStudy(box, state);
      panel(report, focus, ray);
      progress.textContent = t('구슬 ', 'Beads ') + report.filled + '/' + box.count +
        t(' / 단서 ', ' / Clues ') + report.matched + '/' + report.known +
        (report.complete ? t(' / 완성!', ' / Complete!') : report.excess || report.shortage || report.errors.length
          ? t(' / 충돌', ' / Conflict') : '');
    }
    render();
  }
  return {
    open() {
      root.hidden = false;
      if (!started) choose();
      started = true;
    },
    select(index) {
      list.value = String(index);
      choose();
      root.scrollIntoView({ block: 'start' });
    },
    hide() { root.hidden = true; },
  };
}
