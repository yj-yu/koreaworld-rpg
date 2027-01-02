import { button, element, navigation, select } from '../../directory-controls.js';
import { notice } from '../journal/archive.js';
import { near, range } from '../trail/survey.js';
import { print, editions } from './plates.js';
import { advice, length, matches } from './itinerary.js';
import { cells, ink, map } from './paper.js';
import { register } from './register.js';

export function press(root, t, name, rows, province, storage, options, dialog, parent, cabinet, visitGuest) {
  const ledger = register(rows, province, storage);
  let home, chosen = 0, turn = 0;
  element('p', root, t('게임 지도에서 네 곳의 목판을 한 번씩 찍고 출발지로 돌아오세요. 나중에 찍은 색이 앞의 색을 가립니다. 각 장소 90m 안에서 작업하고 이동 후 박물관 목록에서 판화 유람을 다시 여세요.',
    'Visit four blocks on the game map and return home. Print each once. Later inks cover earlier ones. Work within 90 m of a stop and reopen Print journey in the museum studio after travel.'));
  const editionsMenu = select(root, editions.map((e, i) => [String(i), t(...e.name)]));
  editionsMenu.setAttribute('aria-label', t('판화 도안', 'Print design'));
  const start = button(root, '', () => activate(home, Number(editionsMenu.value)));
  const records = element('details', root);
  const heading = element('summary', records);
  const saved = element('div', records, null, 'kc-tools');
  const warning = element('small', root);
  const screen = element('details', root, null, 'kc-screen');
  element('summary', screen, t('완성작으로 병풍 만들기', 'Make a folding screen from this print'));
  const stage = element('div', screen);
  let loadScreen, request = 0, mounted;
  screen.ontoggle = async () => {
    const ticket = ++request;
    const page = ledger.current;
    if (!screen.open || screen.hidden || !page?.entry.best) return;
    try {
      if (!loadScreen) {
        stage.textContent = t('병풍을 펼치는 중', 'Unfolding the screen');
        const { workshop } = await import('../folding/workshop.js');
        if (request !== ticket || !screen.open || !dialog.open || ledger.current !== page) return;
        stage.replaceChildren();
        loadScreen = workshop(stage, t, storage, cabinet, visitGuest);
      }
      loadScreen(page.trip);
    } catch {
      if (request === ticket) {
        loadScreen = null;
        stage.textContent = t('접었다 다시 열어 주세요.', 'Close and reopen to retry.');
      }
    }
  };
  const work = element('div', root);
  const title = element('strong', work);
  const progress = element('p', work);
  progress.setAttribute('role', 'status');
  const sheets = element('div', work, null, 'kc-prints');
  const labels = [
    t('목표 판화', 'Target print'), t('지금 찍은 판화', 'Current print'), t('겹쳐 보기', 'Preview'),
  ];
  const images = labels.map(text => {
    const figure = element('div', sheets);
    element('small', figure, text);
    const canvas = element('canvas', figure);
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', text);
    return canvas;
  });
  const counts = element('small', work);
  const choices = element('div', work, null, 'kc-print-stops');
  const stops = Array.from({ length: 4 }, (_, i) => button(choices, '', () => {
    chosen = i;
    turn = 0;
    draw();
  }));
  const tools = element('div', work, null, 'kc-tools');
  function rotate(n) {
    turn = (turn + n + 4) % 4;
    draw();
  }
  const left = button(tools, '↶ 90°', () => rotate(-1));
  const angle = element('span', tools);
  const right = button(tools, '↷ 90°', () => rotate(1));
  const lift = button(tools, t('마지막 판 걷기', 'Lift last block'), () => play('lift'));
  const guide = button(tools, t('최단 동선 힌트', 'Route hint'), () => {
    const { trip, entry } = ledger.current;
    const plan = advice(trip, entry.moves);
    if (plan.undo) {
      hint.textContent = t('먼저 걷어낼 판 수 ', 'Lift this many blocks first ') + plan.undo;
      lift.focus();
      return;
    }
    if (plan.next === undefined) return;
    chosen = plan.next >> 2;
    turn = plan.next % 4;
    draw();
    hint.textContent = '#' + (chosen + 1) + ' / ' + turn * 90 + '° / ' +
      t('이 순서로 완성하면 ', 'Projected circuit ') + plan.meters + ' m';
  });
  const hint = element('p', work);
  hint.setAttribute('role', 'status');
  const destination = element('div', work, null, 'kc-print-destination');
  const route = element('canvas', work);
  route.setAttribute('role', 'img');
  const log = element('ol', work);
  element('small', work, t('기록은 출발지와 찍은 장소를 이은 지도 직선거리의 합입니다. 실제 이동 거리는 포함하지 않습니다.',
    'The record sums straight map distances between home and impressions. Detours do not count.'));
  const finish = element('div', work);
  work.insertBefore(finish, choices);
  const best = element('p', finish);
  const download = element('a', finish, t('완성 판화 저장', 'Save finished print'));
  download.download = 'moonware-print.png';
  download.style.color = '#ffe1a5';
  button(finish, t('인장 남기고 재도전', 'Keep best and retry'), () => play('again'));

  function suggest() {
    const page = ledger.current;
    if (ledger.planned !== null) {
      chosen = ledger.planned >> 2;
      turn = ledger.planned % 4;
      return;
    }
    const free = [0, 1, 2, 3].filter(i => !page?.entry.moves.some(id => (id >> 2) === i));
    chosen = free.find(i => page && near(page.trip.stops[i], options.position)) ?? free[0] ?? 0;
    turn = 0;
  }
  function activate(row, id) {
    if (ledger.start(row, id)) {
      editionsMenu.value = String(id);
      records.open = false;
      suggest();
    }
    draw();
  }
  function play(action) {
    if (ledger.play(action, options.position)) suggest();
    draw();
  }
  function visit(pin, action) {
    element('b', destination, name(pin));
    if (Number.isFinite(options.position?.x) && Number.isFinite(options.position?.z)) {
      element('span', destination, ' / ' + range(pin, options.position) + ' m');
    }
    if (near(pin, options.position)) {
      const key = button(destination, action === 'seal' ? t('귀환 인장 찍기', 'Seal at home') :
        t('여기서 한 판 찍기', 'Print here'), () => play(action));
      key.disabled = ledger.mode === 'stale';
      return;
    }
    if (ledger.mode !== 'saved') {
      element('p', destination, t('기록을 저장할 수 없어 이동을 보류합니다.', 'Travel paused because the route cannot be saved.'));
      return;
    }
    const wrap = go => go && ((...args) => {
      if (!parent.open) return;
      parent.close();
      go(...args);
    });
    navigation(dialog, destination, pin, name(pin), { mark: wrap(options.mark), travel: wrap(options.travel) });
    // Save the chosen block and orientation before navigation closes the
    // dialog. The directory will reorder by distance at the next visit.
    if (action !== 'seal') {
      for (const key of destination.querySelectorAll('.md-actions button')) {
        const navigate = key.onclick;
        key.onclick = () => {
          if (!dialog.open || !dialog.contains(key)) return;
          if (ledger.plan(action)) navigate();
          else draw();
        };
      }
    }
  }
  function draw() {
    start.textContent = name(home) + t('에서 판화 시작 또는 이어가기', ' / Start or resume print');
    start.disabled = ledger.mode === 'stale';
    notice(warning, t, ledger.mode);
    const all = ledger.works;
    records.hidden = !all.length;
    heading.textContent = t('판화첩 / 완성 ', 'Print album / Finished ') + all.filter(w => w.entry.best).length + '/' + all.length;
    saved.replaceChildren();
    for (const { trip, entry } of all) {
      const text = name(trip.home) + ' / ' + t(...trip.edition.name) + (entry.best ? ' ✓' : ' ' + entry.moves.length + '/4');
      button(saved, text, () => activate(trip.home, trip.index)).disabled = ledger.mode === 'stale';
    }
    work.hidden = screen.hidden = !ledger.current;
    if (!ledger.current) return;
    const { trip, entry } = ledger.current;
    if (mounted !== trip) {
      request++;
      screen.open = false;
      mounted = trip;
    }
    screen.hidden = !entry.best;
    const { moves, sealed } = entry;
    const full = moves.length === 4;
    const ready = matches(trip, moves);
    const move = chosen * 4 + turn;
    const current = print(trip.masks, moves);
    const preview = full ? current : print(trip.masks, moves.concat(move));
    title.textContent = t(...trip.edition.name) + ' / ⌂ ' + name(trip.home);
    progress.textContent = moves.length + '/4 / ' + length(trip, moves, sealed) + ' m / ' +
      t('가능한 최단 거리 ', 'Shortest circuit ') + trip.paths[0].meters + ' m';
    ink(images[0], trip, trip.goal);
    ink(images[1], trip, current, sealed);
    ink(images[2], trip, preview);
    images[2].parentElement.hidden = full;
    const target = cells(trip.goal);
    const misses = layers => cells(layers).filter((cell, i) => cell !== target[i]).length;
    counts.textContent = t('목표와 다른 칸 ', 'Different cells ') + misses(current) +
      (full ? '' : ' → ' + misses(preview));
    choices.hidden = full;
    stops.forEach((key, i) => {
      key.disabled = moves.some(id => (id >> 2) === i);
      key.setAttribute('aria-pressed', String(i === chosen));
      key.textContent = '#' + (i + 1) + ' ' + t(...trip.blocks[i]) + ' / ' + name(trip.stops[i]);
      key.style.borderLeft = '7px solid ' + trip.colors[i];
    });
    angle.textContent = turn * 90 + '°';
    angle.hidden = left.hidden = right.hidden = full;
    lift.disabled = !moves.length || sealed || ledger.mode === 'stale';
    guide.disabled = ready;
    tools.hidden = sealed;
    hint.textContent = '';
    destination.replaceChildren();
    if (!full) visit(trip.stops[chosen], move);
    else if (!ready) destination.textContent = t('색이 다릅니다. 판을 걷고 순서나 각도를 바꾸세요.',
      'The colors differ. Lift a block and change the order or angle.');
    else if (!sealed) visit(trip.home, 'seal');
    const next = sealed || (full && !ready) ? null : ready ? 0 : chosen + 1;
    map(route, trip, moves, next, sealed);
    route.setAttribute('aria-label', t('목판 순서 ', 'Block order ') + moves.map(id => (id >> 2) + 1).join(' → '));
    log.replaceChildren();
    for (const id of moves) element('li', log, name(trip.stops[id >> 2]) + ' / ' +
      t(...trip.blocks[id >> 2]) + ' / ' + (id % 4) * 90 + '°');
    finish.hidden = !sealed;
    if (sealed) {
      best.textContent = t('귀환 인장 / 내 최단 거리 ', 'Home seal / Personal best ') + length(trip, entry.best, true) + ' m';
      download.href = images[1].toDataURL('image/png');
    }
  }
  return row => {
    home = row;
    if (ledger.current) editionsMenu.value = String(ledger.current.trip.index);
    suggest();
    draw();
  };
}
