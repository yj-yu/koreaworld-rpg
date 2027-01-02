import { cup } from './cup.js';
import { button, element, select } from '../../directory-controls.js';
import { school } from './school.js';
import { match, decode } from './record.js';
import { labels } from './labels.js';
import { portrait, shelf } from './porcelain.js';
import { exhibits, preview, points } from './rules.js';
import { seats } from './match.js';
import { advice } from './strategy.js';
import { playback, standings } from './analysis.js';

function rules(root, t) {
  const book = element('details', root);
  element('summary', book, t('번호표와 진열 규칙', 'Tickets and scoring'));
  for (const line of [
    ['한 기기에서 아홉 차례 겨룹니다. 번호표 1~9를 한 번씩 내세요. 큰 수부터 그릇을 고릅니다. 같으면 이번 차례의 선두부터 돌아가며 앞섭니다.',
      'Play nine rounds on one device. Use tickets 1 to 9 once each. Higher bids pick first. Ties follow seat order from the rotating leader.'],
    ['한 명씩 그릇 하나를 고르고 빈칸에 놓습니다. 남은 그릇은 다음 차례에 다시 나옵니다. 같은 배치 번호와 인원수로 시작하면 같은 순서로 그릇이 나옵니다.',
      'Take one piece each and fill an empty cell. The leftover stays for next round. The same deal and player count give the same draw order.'],
    ['상하좌우 이웃과 형태가 같으면 1점, 무늬가 같으면 1점입니다. 별칸에 전시 주제와 맞는 그릇을 두면 4점을 더 받습니다.',
      'Each orthogonal pair scores one per matching form and one per matching pattern. A matching piece on a star adds four.'],
    ['가로나 세로 세 칸의 형태가 모두 같거나 모두 다르면 3점입니다. 무늬도 따로 계산하므로 한 줄에 최대 6점입니다. 동점은 공동 우승입니다.',
      'Complete a row or column with all identical or all distinct forms for three. Patterns score separately, up to six per line. Tied players share the win.'],
    ['혼자 두거나 기기를 넘겨 가며 함께 두세요. 탭을 옮겨도 대국은 이어집니다. 공방을 닫으면 사라집니다.',
      'Play solo or pass the device. Switching studio tabs keeps this game. Closing the studio clears it.'],
  ]) element('p', book, t(...line));
}

export function room(root, t) {
  const words = labels(t);
  rules(root, t);
  const lobby = element('div', root, null, 'kc-draft-lobby');
  element('strong', lobby, t('도공과 함께 진열장을 채우세요', 'Build a shelf with fellow potters'));
  const count = select(lobby, [2, 3, 4].map(n => [String(n), n + t('인 대국', ' players')]));
  const roles = seats.map((_, i) => {
    const label = element('label', lobby, words.player(i));
    const control = select(label, seats.map(role => [role, words.roles[role]]));
    control.setAttribute('aria-label', words.player(i));
    control.value = seats[i];
    return control;
  });
  count.onchange = () => roles.forEach((role, i) => { role.parentElement.hidden = i >= Number(count.value); });
  count.onchange();
  const theme = select(lobby, exhibits.map((item, i) => [String(i), words.theme(item)]));
  theme.setAttribute('aria-label', t('진열 주제', 'Shelf theme'));
  const seed = element('input', element('label', lobby, t('배치 번호 0~9999', 'Deal number 0 to 9999')));
  seed.type = 'number';
  seed.min = '0';
  seed.max = '9999';
  seed.value = '24';
  const info = element('output', lobby);
  const start = button(lobby, t('아홉 차례 시작', 'Start nine rounds'), () => {
    const players = roles.slice(0, Number(count.value)).map(role => role.value);
    const fresh = match({ players, seed: seed.valueAsNumber, theme: theme.selectedIndex });
    if (!fresh) {
      info.textContent = t('배치 번호를 0부터 9999 사이 정수로 적어 주세요.', 'Enter a whole deal number from 0 to 9999.');
      return;
    }
    open(fresh);
  });
  start.className = 'kc-draft-start';
  school(lobby, t, words, open);
  const championship = cup(lobby, t, words, (session, gameInfo) => open(session, null, gameInfo), exit);
  const load = element('details', lobby, null, 'kc-match-load');
  element('summary', load, t('대국 기록 열기', 'Open a match'));
  const input = element('textarea', load);
  input.maxLength = 128;
  input.setAttribute('aria-label', t('대국 코드 입력', 'Enter match code'));
  button(load, t('복기 시작', 'Start replay'), () => {
    const data = decode(input.value.trim());
    if (!data) {
      info.textContent = t('완주한 대국 코드인지 확인하세요.', 'Check the completed match code.');
      return;
    }
    open(match(data.config, data.moves));
  });
  const arena = element('div', root, null, 'kc-draft-arena');
  const leave = element('details', root, null, 'kc-leave-match');
  element('summary', leave, t('대국 설정으로', 'Match setup'));
  const close = button(leave, t('현재 대국을 닫고 설정하기', 'Close game and return to setup'), exit);
  function exit() {
    leave.open = false;
    arena.replaceChildren();
    arena.hidden = leave.hidden = true;
    lobby.hidden = false;
    if (fixture) championship.refresh();
    else start.focus();
    game = challenge = fixture = null;
  }
  leave.hidden = arena.hidden = true;
  let game, multiple, previous, challenge, fixture;
  function open(session, exercise = null, contest = null) {
    fixture = contest;
    close.textContent = fixture ? t('대회 화면으로 돌아가기', 'Return to championship') :
      t('현재 대국을 닫고 설정하기', 'Close game and return to setup');
    challenge = exercise;
    game = session;
    info.textContent = '';
    previous = null;
    multiple = game.config.players.filter(role => role === 'local').length > 1;
    lobby.hidden = true;
    arena.hidden = leave.hidden = false;
    draw();
  }
  function draw() {
    arena.replaceChildren();
    const table = game.table;
    const { actor, round, count, exhibit, phase, hands, lots, boards } = table;
    const captions = fixture ? { ...words, player: i => championship.identity(fixture.row, i) } : words;
    const done = phase === 'done';
    const heading = element('strong', arena, (round + 1) + '/9 / ' + words.theme(exhibit));
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: 'nearest' });
    if (challenge) challenge.banner(arena, () => {
      game = challenge.session.game;
      draw();
    });
    if (fixture) {
      element('small', arena, championship.description(fixture.row));
      const tools = element('div', arena, null, 'kc-tools kc-cup-actions');
      if (done && fixture.finish) button(tools, t('결과 확정하고 대회로', 'Register result'), fixture.finish);
      else button(tools, done ? t('대회로 돌아가기', 'Back to championship') :
        t('잠시 멈추고 대회로', 'Pause fixture'), fixture.back);
    }
    if (done) {
      playback(arena, game, captions, t, fixture ? null : open);
      return;
    }
    element('strong', arena, captions.player(actor) + ' / ' + (phase === 'bid' ?
      t('번호표 내기', 'Submit ticket') : t('진열할 그릇 고르기', 'Pick a piece')));
    if (multiple && phase === 'bid' && previous !== actor) {
      button(arena, t('기기를 받았습니다', 'I have the device'), () => {
        previous = actor;
        draw();
      });
      return;
    }
    const bid = phase === 'bid';
    const order = bid ? Array.from({ length: count }, (_, i) => (round + i) % count) : table.order;
    const priority = order.map(i => captions.player(i) + (bid ? '' : ' [' + table.bids[i] + ']'));
    element('small', arena, (bid ? t('동점 우선순위 ', 'Tie order ') : t('선택 순서 ', 'Pick order ')) + priority.join(' → '));
    const pool = element('div', arena, null, 'kc-draft-pool');
    const picks = lots.map((piece, i) => {
      const pick = bid ? element('div', pool) : button(pool, '', () => { lot = i; update(); });
      portrait(pick, piece, words.piece(piece));
      element('small', pick, words.piece(piece));
      return pick;
    });
    let token, lot, cell;
    const controls = element('div', arena, null, 'kc-tools kc-bids');
    const tokens = bid ? hands[actor].map(n => button(controls, String(n), () => {
      token = n;
      update();
    })) : [];
    const display = element('div', arena, null, 'kc-draft-display');
    const detail = element('output', arena);
    const tools = element('div', arena, null, 'kc-tools');
    button(tools, t('추천 선택 미리보기', 'Preview a suggestion'), () => {
      const move = challenge ? challenge.session.hint() : advice(table);
      ({ token, lot, cell } = move);
      update();
    });
    const confirm = button(tools, bid ? t('번호표 확정', 'Seal ticket') : t('진열 확정', 'Place on shelf'), () => {
      const turn = bid ? { type: 'bid', token } : { type: 'place', lot, cell };
      if (!confirm.isConnected || !(challenge ? challenge.session : game).play(turn)) return;
      previous = actor;
      draw();
    });
    confirm.className = 'kc-draft-confirm';
    const score = points(boards[actor], exhibit);
    element('small', arena, words.breakdown(score));
    standings(arena, table, captions, t);
    function update() {
      const piece = lots[lot];
      const change = preview(boards[actor], exhibit, cell, piece);
      if (!bid) picks.forEach((pick, i) => pick.setAttribute('aria-pressed', String(i === lot)));
      tokens.forEach((pick, i) => pick.setAttribute('aria-pressed', String(hands[actor][i] === token)));
      display.replaceChildren();
      const choose = n => {
        cell = n;
        update();
        display.querySelectorAll('button')[n].focus({ preventScroll: true });
      };
      shelf(display, boards[actor], exhibit, words, bid ? null : choose, cell === undefined ? [] : [cell], { cell, piece });
      if (bid) detail.textContent = token ? t('선택한 번호표 ', 'Selected ticket ') + token :
        t('이번에 낼 번호표를 고르세요.', 'Choose a ticket for this round.');
      else detail.textContent = change ? '+' + change.gain + ' / ' + words.breakdown(change) :
        t('그릇 하나와 빈칸 하나를 고르세요.', 'Select one piece and one vacant cell.');
      confirm.disabled = bid ? !token : !change;
    }
    update();
  }
  return () => {};
}
