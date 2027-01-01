import { blockLink } from '../../online/block-room.js';
import { tables, match, openSeats } from './block-match.js';
import { crowd, hidden, outcome, chances, beat, duration, errands, signal, shops, storeNames } from './block-game.js';
import { backdrop, hit, paint, size } from './block-map.js';

const clock = t => Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
const ids = list => list.map(i => i + 1).join(', ') || '-';
const randomSeed = () => Math.floor(Math.random() * 1024);
const states = {
  walk: ['걷는 중', 'Walking'], wait: ['신호 대기', 'Waiting at light'],
  shop: ['가게 구경', 'Browsing'], look: ['둘러보기', 'Looking around'],
};

export function blockPanel(ui) {
  const { main, add, tr, signal: lifetime } = ui;
  const root = add(main, 'div');
  let game, timer, room;
  function button(parent, key, title, run) {
    const b = add(parent, 'button', title);
    b.type = 'button';
    b.dataset.key = key;
    b.onclick = run;
    return b;
  }
  function close() {
    clearInterval(timer);
    game?.close();
    game = room = null;
  }
  lifetime.addEventListener('abort', close, { once: true });
  function start(link, table, slot = -1) {
    if (lifetime.aborted) return;
    if (link && blockLink() !== link) return lobby(true);
    const next = match({ link, table, slot, seed: randomSeed(), now: performance.now() });
    if (!next) return lobby(true);
    game = next;
    room = link;
    play();
  }
  function lobby(lost = false) {
    close();
    root.replaceChildren();
    add(root, 'h2', tr('시민인 척', 'Blend into the block'));
    if (lost) add(root, 'p', tr('연결이나 자리가 바뀌었습니다. 방을 다시 확인하세요.',
      'Connection or seat changed. Check the room again.'), 'warn');
    add(root, 'p', tr('5분 동안 16명 중 숨은 세 명을 찾아보세요. 술래는 다섯 번 지목할 수 있어요. 신호를 기다리는 모습과 가게에 머무는 시간을 살펴보세요.',
      'Find three hiders among 16 walkers in five minutes. You get five guesses. Watch the lights and how long people stay at shops.'));
    const how = add(root, 'details');
    add(how, 'summary', tr('술래와 숨는 사람의 단서', 'Clues and controls'));
    add(how, 'p', tr('번호를 누르면 최근 걸어온 길이 보입니다. 가게 앞에서 보통 3초, 처음 물건을 받을 때는 5초 정도 멈춥니다. 되돌아가는 모습도 단서예요.',
      'Pick a number to trace recent steps. Browsing takes about three seconds. Collecting a new parcel takes five. Look out for reversals.'));
    add(how, 'p', tr('숨는 사람은 서로 다른 가게 두 곳에서 물건을 받아 보세요. 30초마다 다음 움직임을 정합니다. 술래가 세 명을 모두 찾거나 지목 기회를 다 쓰면 끝납니다.',
      'Try to collect from two shops while hiding. Choose a new movement every 30 seconds. Finding all three or using all guesses ends the round.'));
    add(how, 'p', tr('숫자를 고르면 이웃을 따라봅니다. 주황은 선택, 민트색은 내 번호나 잡힌 사람, 회색은 빗나간 지목입니다.',
      'Pick a number to follow a walker. Orange means selected, mint means you or a caught hider, grey means an incorrect guess.'));
    button(root, 'blockPractice', tr('혼자 술래 연습', 'Practise as seeker'), () => start(null));
    const card = add(root, 'article');
    add(card, 'strong', tr('함께하기', 'Together'));
    const link = blockLink();
    if (!link) {
      add(card, 'p', tr('같은 함께하기 채널에 들어온 뒤 수첩을 다시 열면 친구와 플레이할 수 있습니다.',
        'Join the same Together channel, then reopen the notebook to play with friends.'));
      return;
    }
    add(card, 'small', tr('술래가 열면 30초 뒤 시작합니다. 빈자리는 자동으로 움직입니다. 게임을 나가면 연결이 끝납니다.',
      'Starts 30 seconds after hosting. Empty seats run automatically. Leaving this page disconnects you.'));
    const bar = add(card, 'nav');
    button(bar, 'blockHost', tr('술래로 열기', 'Host as seeker'), () => start(link));
    button(bar, 'blockRefresh', tr('방 새로고침', 'Refresh rooms'), () => lobby());
    for (const table of tables(link)) {
      const team = add(card, 'article');
      add(team, 'p', '#' + table.frame.seed + ' / ' + clock(duration - Math.max(0, table.frame.time)));
      const seats = openSeats(link, table);
      if (!seats.length) add(team, 'small', tr('모두 참여 중', 'Full'));
      for (const i of seats) button(team, 'blockJoin' + i, tr('숨기 ', 'Hide ') + 'ABC'[i], () => start(link, table, i));
    }
  }
  function play() {
    root.replaceChildren();
    const top = add(root, 'nav');
    const mine = game.slot < 0 ? -1 : hidden(game.frame.seed)[game.slot];
    const role = mine < 0 ? tr('술래', 'Seeker') : tr('내 번호 ', 'You are ') + (mine + 1);
    add(top, 'strong', '#' + game.frame.seed + ' / ' + role);
    button(top, 'blockLeave', tr('나가기', 'Leave'), () => lobby());
    const status = add(root, 'p');
    status.dataset.key = 'blockTime';
    const connection = add(root, 'small', '', 'warn');
    const board = add(root, 'canvas');
    board.dataset.key = 'blockBoard';
    board.width = board.height = size * 2;
    board.style.cssText = 'width:min(100%,486px);display:block;margin:6px auto;border-radius:12px;touch-action:pan-y';
    board.setAttribute('role', 'img');
    board.setAttribute('aria-label', tr('상점 네 곳과 시민 열여섯 명. 아래 번호로 한 명씩 살펴보세요.',
      'Four shops and sixteen walkers. Inspect each with the number buttons below.'));
    const layer = backdrop(document, tr);
    const detail = add(root, 'p');
    const row = add(root, 'nav');
    const message = add(root, 'small', '', 'ok');
    message.setAttribute('role', 'status');
    const grid = add(root, 'nav');
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:3px';
    const summary = add(root, 'article');
    summary.hidden = true;
    const practice = add(root, 'nav');
    let selected = mine, points = [], lastTime = -100, changedAt = 0, finished = false;
    let previous = '', replay = null;
    function choose(i) {
      if (i < 0) return;
      selected = i;
      refresh();
    }
    board.onclick = e => {
      const r = board.getBoundingClientRect();
      choose(hit(points, (e.clientX - r.left) * size / r.width, (e.clientY - r.top) * size / r.height));
    };
    const buttons = Array.from({ length: 16 }, (_, i) => {
      const b = button(grid, 'blockPerson' + i, i + 1, () => choose(i));
      b.style.padding = '2px';
      return b;
    });
    const actions = [];
    if (mine < 0) {
      const b = button(row, 'blockPoint', tr('선택한 사람 지목', 'Accuse selected walker'), () => {
        game.tick(performance.now());
        if (!game.point(selected)) return;
        message.textContent = outcome(game.frame).caught.includes(selected) ?
          tr('찾았습니다! ', 'Found! ') + (selected + 1) : tr('평범한 시민입니다. ', 'Regular walker. ') + (selected + 1);
        refresh();
      });
      actions.push(b);
    } else {
      const choices = [tr('산책', 'Stroll'), tr('다음 가게', 'Next shop'), tr('잠시 멈추고 돌아가기', 'Pause and turn back')];
      choices.forEach((name, i) => actions.push(button(row, 'blockOrder' + i, name, () => {
        game.tick(performance.now());
        game.choose(i);
        refresh();
      })));
    }
    if (!room) {
      for (const seconds of [10, 30, 300]) button(practice, 'blockSkip' + seconds,
        seconds === 300 ? tr('결과 보기', 'See result') : '+' + seconds + ' s', () => {
          game.tick(performance.now());
          game.skip(seconds);
          refresh();
        });
    }
    function finish(result) {
      finished = true;
      clearInterval(timer);
      summary.hidden = false;
      summary.setAttribute('role', 'status');
      practice.replaceChildren();
      add(summary, 'strong', result.won ? tr('세 명을 모두 찾았습니다', 'All three found') :
        tr('숨어 있는 이웃이 남았습니다', 'Some neighbours stayed hidden'));
      const walkers = crowd(game.frame);
      for (const id of hidden(game.frame.seed)) {
        const sites = shops.flatMap((_, j) => walkers[id].stops & (1 << j) ? [tr(...storeNames[j])] : []);
        add(summary, 'p', (id + 1) + ' / ' + (result.caught.includes(id) ? tr('발견', 'Caught') : tr('숨기 성공', 'Hidden')) +
          ' / ' + (sites.join(', ') || tr('방문 없음', 'No stops')));
      }
      const scrub = add(summary, 'input');
      scrub.type = 'range';
      scrub.min = '0';
      scrub.max = String(game.frame.time);
      scrub.value = scrub.max;
      scrub.style.width = '100%';
      scrub.dataset.key = 'blockReplay';
      scrub.setAttribute('aria-label', tr('이동 되감기', 'Replay movement'));
      scrub.oninput = () => { replay = Number(scrub.value); refresh(); };
      button(summary, 'blockReturn', tr('대기실로', 'Back to lobby'), () => lobby());
    }
    function refresh() {
      if (!game || lifetime.aborted) return;
      if (room && room !== blockLink()) return lobby(true);
      const now = performance.now();
      if (!finished) game.tick(now);
      const frame = game.frame;
      if (lastTime !== frame.time) { lastTime = frame.time; changedAt = now; }
      const result = outcome(frame);
      if (result.over && !finished) finish(result);
      const time = replay ?? Math.max(0, frame.time);
      const t = replay ?? (finished || frame.time < 0 ? time : time + Math.min(.999, (now - changedAt) / 1000));
      const walkers = crowd(frame, t);
      points = paint(board, layer, walkers, t, selected, mine, result, finished ? hidden(frame.seed) : []);
      const stamp = [frame.time, time, frame.mask, selected, game.status, game.seats, game.intent, replay != null].join('/');
      if (previous === stamp) return;
      previous = stamp;
      const phase = signal(t);
      const light = phase === 'east' ? tr('가로 녹색', 'East-west green') :
        phase === 'south' ? tr('세로 녹색', 'North-south green') : tr('모두 대기', 'All red');
      connection.textContent = game.status === 'taken' ? tr('같은 자리에 먼저 연결된 사람이 있습니다. 다른 자리를 골라 주세요.',
        'Seat taken. Leave and choose another seat.') : game.status === 'stale' ?
        tr('술래의 화면을 기다립니다. 연결이 끝났으면 나가세요.', 'Waiting for the seeker. Leave if disconnected.') : '';
      status.textContent = (frame.time < 0 ? tr('시작까지 ', 'Starts in ') + -frame.time :
        replay != null ? tr('다시 보기 ', 'Replay ') + clock(time) : clock(duration - time)) +
        ' / ' + light + ' / ' + tr('발견 ', 'Found ') + result.caught.length + '/3' +
        (room ? tr(' / 접속 ', ' / Joined ') + game.seats + '/3' : '');
      const p = walkers[selected];
      detail.textContent = p ? (selected + 1) + ' / ' + tr(...states[p.state]) +
        (selected === mine ? tr(' / 가게 ', ' / Shops ') + Math.min(2, errands(p)) + '/2' : '') :
        tr('지도나 아래 번호를 눌러 한 사람을 따라보세요.', 'Select a number below or on the map to track a walker.');
      for (const [i, b] of buttons.entries()) {
        b.setAttribute('aria-pressed', String(i === selected));
        b.setAttribute('aria-label', (i + 1) + ' / ' + tr(...states[walkers[i].state]));
        b.style.opacity = result.accused.includes(i) ? '.6' : '1';
      }
      if (mine < 0) {
        actions[0].disabled = result.over || frame.time < 0 || selected < 0 || result.accused.includes(selected);
        actions[0].textContent = tr('지목 ', 'Accuse ') + (selected < 0 ? '?' : selected + 1) +
          ' (' + (chances - result.accused.length) + tr('회 남음)', ' left)');
      } else {
        actions.forEach((b, i) => {
          b.disabled = result.over || frame.time < 0 || time >= duration - beat ||
            result.caught.includes(mine) || game.status !== 'ready';
          b.setAttribute('aria-pressed', String(game.intent === i));
        });
        if (result.caught.includes(mine)) message.textContent = tr('발견되었습니다. 남은 거리 관전 중', 'Caught. Watching the remaining round.');
        else if (frame.time >= 0 && !result.over) message.textContent = time >= duration - beat ?
          tr('마지막 구간입니다.', 'Final leg.') : tr('다음 구간까지 ', 'Next leg in ') + (beat - time % beat) + ' s';
      }
    }
    timer = setInterval(refresh, 100);
    refresh();
  }
  lobby();
}
