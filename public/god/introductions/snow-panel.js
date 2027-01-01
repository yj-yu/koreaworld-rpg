import {
  createAlley, lanes, names, at, cell, width, cover, ticks, tick, finish,
} from './snow-alley.js';
import { recorder, replayControls } from './snow-replay.js';
import { plan, suggest, sweepBoard, sweepFrame, snowFigure } from './snow-sweep.js';
import { heightCm } from '../../journey/snow-core.js';
import { paintWinter, pick, winterLayer, w, h } from './snow-paint.js';

const clock = n => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
const records = new Map();
let level = 0;

export function snowPanel({ main, add, tr, signal }) {
  const root = add(main, 'div');
  const name = i => tr(...names[i]);
  let s, ui, tape, layer, canvas, stats, note, tools, message, detail, timer;
  let paused, history, chosen, animating, previous, lag, lastEvent;
  const say = text => { if (note.textContent !== text) note.textContent = text; };
  const team = i => i ? tr('주황', 'Orange') : tr('파랑', 'Blue');
  function button(parent, key, text, run, disabled = false) {
    const b = add(parent, 'button', text);
    b.dataset.key = 'snow' + key;
    b.type = 'button';
    b.disabled = disabled;
    b.onclick = run;
    return b;
  }
  function cancel() {
    cancelAnimationFrame(timer);
    timer = 0;
  }
  signal.addEventListener('abort', cancel, { once: true });
  function menu() {
    cancel();
    s = null;
    root.replaceChildren();
    add(root, 'h2', tr('골목 눈싸움', 'Snowball alley'));
    add(root, 'p', tr('나는 노란 모자의 1번입니다. 네 친구가 눈을 던져 서로 편을 바꿉니다. 모두 같은 편이 되면 자리를 다시 잡습니다.',
      'You wear the yellow band, number 1. Four friends change sides when tagged. Once everyone joins the same side, they regroup.'));
    const row = add(root, 'nav');
    lanes.forEach((lane, i) => {
      button(row, 'Lane' + i, tr(...lane.name), () => { level = i; menu(); })
        .setAttribute('aria-pressed', String(i === level));
    });
    const card = add(root, 'article');
    add(card, 'p', tr('빈 바닥을 눌러 이동하고, 눈을 뭉친 뒤 다른 편 친구의 번호를 눌러 던지세요. 차 뒤에 숨거나 높은 공으로 넘겨 보세요.',
      'Tap the ground to move. Pack snow, then tap an opponent’s number to throw. Hide behind a car or try a high arc.'));
    add(card, 'small', tr('화살표로 한 칸 이동, P로 뭉치기, 2~4로 던지기, H로 높이 바꾸기, 스페이스로 멈춤.',
      'Arrow keys move one tile. P packs, 2 to 4 throw, H changes arc, Space pauses on the board.'));
    add(card, 'p', tr('가운데 통행로에 어르신이 오면 잠시 기다려 주세요. 끝나면 다 같이 여덟 곳을 치우고 눈사람을 만들어요.',
      'Watch the central walkway for an older neighbour. Afterwards clear eight spots together and build a snowman.'));
    const start = add(root, 'nav');
    button(start, 'Play', tr('3분 경기', 'Play 3 min'), () => begin(false)).className = 'go';
    button(start, 'Short', tr('45초 연습', 'Practise 45 s'), () => begin(true));
    button(start, 'Clean', tr('제설만 하기', 'Cleanup only'), () => { begin(false); finish(s); cleanup(); });
    if (records.has(level)) add(root, 'p', tr('이 탭의 최단 제설 기록 ', 'Best cleanup in this tab ') + records.get(level) + ' m');
    add(root, 'small', tr('가상의 겨울 골목입니다. 월드 날씨나 저장 기록에는 영향을 주지 않습니다.',
      'A fictional winter lane. World weather and saves stay unchanged.'));
  }

  function begin(short) {
    s = createAlley(level, short);
    tape = recorder(s);
    ui = { high: false, target: -1 };
    paused = false;
    previous = performance.now();
    lag = 0;
    lastEvent = null;
    root.replaceChildren();
    stats = add(root, 'strong');
    canvas = add(root, 'canvas');
    canvas.width = 2 * w;
    canvas.height = 2 * h;
    canvas.dataset.key = 'snowBoard';
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', tr('눈싸움 골목. 방향키로 이동합니다.', 'Snowball alley. Use arrows to move.'));
    canvas.style.cssText = 'display:block;width:min(100%,520px);height:auto;margin:6px auto;border-radius:12px;touch-action:pan-y';
    layer = winterLayer(document, s.map);
    note = add(root, 'p');
    note.setAttribute('role', 'status');
    tools = add(root, 'div');
    message = add(root, 'small');
    detail = add(root, 'div');
    canvas.onclick = e => {
      const r = canvas.getBoundingClientRect();
      const i = pick((e.clientX - r.left) * w / r.width, (e.clientY - r.top) * h / r.height);
      if (i < 0 || ui.replaying) return;
      if (s.stage === 'clear') {
        const j = ui.board.piles.indexOf(i);
        if (j >= 0 && !animating && !ui.man) assign(j);
      } else if (!paused && s.stage === 'play') {
        const kid = s.kids.find(p => p.id && cell(p) === i && p.side !== s.kids[0].side);
        if (kid && s.kids[0].ready) aim(kid.id);
        else tape.act({ action: 'walk', cell: i });
      }
    };
    canvas.onkeydown = e => {
      if (s.stage !== 'play') return;
      const here = cell(s.kids[0]);
      const keys = { ArrowDown: width, ArrowUp: -width, ArrowLeft: -1, ArrowRight: 1 };
      if (Object.hasOwn(keys, e.key)) {
        const next = here + keys[e.key];
        if (!paused && !cover(s.map, next) && Math.abs(here % width - next % width) <= 1) tape.act({ action: 'walk', cell: next });
      } else if (e.key === ' ') toggle();
      else if (e.code === 'KeyP' && !paused) tape.act({ action: 'pack' });
      else if (e.code === 'KeyH') ui.high = !ui.high;
      else if (!paused && /^[234]$/.test(e.key)) aim(Number(e.key) - 1);
      else return;
      e.preventDefault();
    };
    playControls();
    render();
    canvas.focus({ preventScroll: true });
    canvas.scrollIntoView({ block: 'center' });
    timer = requestAnimationFrame(run);
  }

  function aim(id) {
    const other = s.kids[id];
    if (other.side !== s.kids[0].side) tape.act({ action: 'throw', id, high: ui.high });
  }
  function toggle() {
    paused = !paused;
    if (paused) cancel();
    else timer = requestAnimationFrame(run);
    previous = performance.now();
    render();
  }
  function playControls() {
    tools.replaceChildren();
    const bar = add(tools, 'nav');
    const make = button(bar, 'Pack', '', () => tape.act({ action: 'pack' }));
    const arc = button(bar, 'Arc', '', () => { ui.high = !ui.high; render(); });
    const stop = button(bar, 'Pause', '', toggle);
    const row = add(tools, 'nav');
    const targets = [1, 2, 3].map(i => {
      const b = button(row, 'Throw' + i, '', () => aim(i));
      b.onpointerenter = b.onfocus = () => { ui.target = cell(s.kids[i]); };
      b.onpointerleave = b.onblur = () => { ui.target = -1; };
      return b;
    });
    const end = add(tools, 'nav');
    button(end, 'Finish', tr('경기 끝내고 제설', 'End and clean up'), () => {
      if (finish(s)) cleanup();
    });
    const update = (b, text, disabled) => {
      if (b.textContent !== text) b.textContent = text;
      if (b.disabled !== disabled) b.disabled = disabled;
    };
    ui.status = () => {
      const p = s.kids[0], wait = paused || !!s.regroup;
      update(make, p.ready ? tr('준비 완료', 'Ready') : p.pack ? tr('뭉치는 중', 'Packing') : tr('눈 뭉치기', 'Pack snow'),
        wait || !!p.pack || p.ready);
      update(arc, ui.high ? tr('높은 공', 'High arc') : tr('낮은 공', 'Low arc'), false);
      update(stop, paused ? tr('계속', 'Resume') : tr('멈춤', 'Pause'), false);
      targets.forEach((b, i) => {
        const k = s.kids[i + 1];
        update(b, (k.id + 1) + ' ' + name(k.id) + ' / ' + team(k.side),
          wait || !p.ready || k.side === p.side || !!k.shield);
      });
    };
  }
  function report() {
    const e = s.event;
    if (!e || e === lastEvent) return;
    lastEvent = e;
    if (e.kind === 'switch') say(name(e.target) + tr(' 친구가 웃으며 편을 바꿉니다.', ' laughs and switches sides.'));
    if (e.kind === 'cover') say(tr('눈뭉치가 가림막에서 흩어졌어요.', 'The snow scattered against cover.'));
    if (e.kind === 'together') say(tr('모두 한편! 다시 자리를 잡아요.', 'All together! Regrouping.'));
    if (e.kind === 'again') say(tr('새로운 편으로 시작합니다.', 'A new round begins.'));
    if (e.kind === 'thanks') say(tr('괜찮아요. 길을 비켜 줘서 고마워요.', 'I’m fine. Thanks for making room.'));
  }
  function sorry() {
    tools.replaceChildren();
    say(tr('어르신에게 눈이 튀어 모두 멈췄습니다.', 'Snow splashed a passer-by. Everybody stops.'));
    button(tools, 'Sorry', tr('죄송합니다. 길을 비켜 드릴게요.', 'Sorry! We will make room for you.'), () => {
      tape.act({ action: 'sorry' });
      if (s.stage === 'clear') return cleanup();
      previous = performance.now();
      lag = 0;
      playControls();
      render();
      timer = requestAnimationFrame(run);
    }).focus({ preventScroll: true });
  }

  function cleanup() {
    cancel();
    history = [];
    chosen = 0;
    animating = false;
    ui = { board: sweepBoard(s), step: 0 };
    canvas.setAttribute('aria-label', tr('제설 지도. 아래에서 담당자와 장소를 정합니다.',
      'Cleanup map. Assign people and stops below.'));
    const p = s.kids[0];
    stats.textContent = tr('제설 작전', 'Clear the lane');
    message.textContent = clock(Math.floor(s.frame / ticks)) + tr(' 경기 / 던짐 ', ' played / Throws ') +
      p.thrown + tr(' / 편 바꿈 ', ' / Tags ') + p.hits + tr(' / 사과 ', ' / Apologies ') + s.apologies;
    drawPlan();
  }
  function assign(i) {
    const next = [...history, [chosen, i]];
    const work = plan(ui.board, next);
    if (!work) return;
    history = next;
    if (work.routes[chosen].stops.length === 2 && history.length < 8) chosen = work.routes.findIndex(r => r.stops.length < 2);
    drawPlan();
  }
  function drawPlan() {
    tools.replaceChildren();
    detail.replaceChildren();
    ui.work = plan(ui.board, history);
    ui.frame = sweepFrame(ui.board, ui.work, 0);
    say(tr('한 명당 두 곳을 정하세요. 모두 광장으로 돌아옵니다.', 'Assign two spots each. Everyone returns to the square.'));
    if (s.frame > 0) button(tools, 'Replay', tr('경기 다시 보기', 'Watch the match'), () => {
      ui.replaying = true;
      tools.replaceChildren();
      detail.replaceChildren();
      say(tr('장면 단추로 편이 바뀌거나 사과한 순간을 찾아보세요.',
        'Jump between team changes and apologies with the moment buttons.'));
      stats.textContent = tr('경기 다시 보기', 'Match replay');
      replayControls({ add, parent: tools, button, tr, name, signal }, tape.finish(),
        view => paintWinter(canvas, layer, view, { target: -1 }), () => {
          ui.replaying = false;
          stats.textContent = tr('제설 작전', 'Clear the lane');
          drawPlan();
        });
    });
    const kids = add(tools, 'nav');
    ui.work.routes.forEach((r, i) => {
      button(kids, 'Kid' + i, name(i) + ' ' + r.stops.length + '/2', () => { chosen = i; drawPlan(); })
        .setAttribute('aria-pressed', String(chosen === i));
      add(detail, 'small', name(i) + ' / ' + r.stops.map(j => 'ABCDEFGH'[j]).join(' → ') + ' / ' + r.metres + ' m');
    });
    const row = add(tools, 'nav');
    ui.board.piles.forEach((p, j) => button(row, 'Spot' + j, 'ABCDEFGH'[j], () => assign(j),
      ui.work.routes[chosen].stops.length === 2 || history.some(h => h[1] === j)));
    const bar = add(tools, 'nav');
    button(bar, 'Undo', tr('되돌리기', 'Undo'), () => { chosen = history.pop()[0]; drawPlan(); }, !history.length);
    button(bar, 'Suggest', tr('남은 곳 추천', 'Fill remaining'), () => {
      history = suggest(ui.board, history).history;
      drawPlan();
    }, history.length === 8);
    button(bar, 'Sweep', tr('함께 치우기', 'Start clearing'), () => {
      tools.replaceChildren();
      animating = true;
      previous = performance.now();
      timer = requestAnimationFrame(run);
    }, history.length !== 8);
    add(detail, 'p', tr('가장 긴 동선 ', 'Longest route ') + ui.work.slowest + ' m / ' +
      tr('합계 ', 'Total ') + ui.work.total + ' m');
    render();
  }
  function done() {
    animating = false;
    ui.man = snowFigure(ui.board, ui.work);
    const best = suggest(ui.board, []);
    const score = ui.work.slowest;
    records.set(level, Math.min(records.get(level) ?? Infinity, score));
    say(tr('길을 모두 치웠습니다. 눈사람 높이 ', 'All clear! Snowman height ') + heightCm(ui.man.r1, ui.man.r2) + ' cm');
    add(detail, 'small', tr('이 배치에서 가능한 최단 동선 ', 'Best possible longest route ') + best.slowest + ' m', 'ok');
    button(tools, 'Again', tr('배치 다시 해 보기', 'Replan'), cleanup);
    button(tools, 'Home', tr('다른 골목', 'Other alleys'), menu);
  }
  function render() {
    if (s.stage === 'play') {
      const text = clock(Math.ceil((s.limit - s.frame) / ticks)) + ' / ' + tr('내 편 ', 'My side ') +
        team(s.kids[0].side) + ' / ' + tr('라운드 ', 'Round ') + s.round;
      if (stats.textContent !== text) stats.textContent = text;
      const hint = s.visitor ? tr('어르신 통행 중. 가운데 길을 비워 주세요.', 'Neighbour crossing. Keep the centre clear.') :
        tr('1번은 나 / 빈 바닥을 눌러 이동', 'You are 1 / Tap the ground to move');
      if (message.textContent !== hint) message.textContent = hint;
      report();
      ui.status();
    }
    paintWinter(canvas, layer, s, ui);
  }
  function run(now) {
    timer = 0;
    if (signal.aborted || !s) return;
    const elapsed = Math.min(.2, Math.max(0, (now - previous) / 1000));
    previous = now;
    if (animating) {
      ui.step += elapsed * 5;
      ui.frame = sweepFrame(ui.board, ui.work, ui.step);
      say(tr('함께 치운 곳 ', 'Cleared ') + ui.frame.cleaned.size + '/8');
      if (ui.frame.done) done();
      render();
      if (!animating) return;
    } else if (!paused) {
      lag += elapsed * ticks;
      if (lag < 1) {
        timer = requestAnimationFrame(run);
        return;
      }
      while (lag >= 1 && s.stage === 'play') { tick(s); lag--; }
      if (s.stage === 'clear') return cleanup();
      render();
      if (s.stage === 'sorry') return sorry();
    }
    timer = requestAnimationFrame(run);
  }
  main.closest('dialog')?.addEventListener('si-directory', () => {
    if (s?.stage === 'play' && !paused) toggle();
  }, { signal });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && s?.stage === 'play' && !paused) toggle();
  }, { signal });
  menu();
}
