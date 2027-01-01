import { element, button, select } from '../../directory-controls.js';
import { cases } from './comebacks.js';
import { album, nextCase } from './album.js';
import { position, solve, parseChallenge, challengeCode } from './puzzle.js';
import { runner } from './probes.js';
import { board } from './puzzle-board.js';

function maker(parent, words, open, current, error) {
  const { t, round } = words;
  const box = element('details', parent, null, 'kc-shipping kc-puzzle-maker');
  element('summary', box, t('문제 만들기와 불러오기', 'Create or load a puzzle'));
  element('p', box, t('완주한 경매에서 회차를 고르세요. 최적 전시로도 지던 판을 한 수로 뒤집을 수 있으면 문제 코드가 나옵니다.',
    'Pick a round from a completed sale. Get a code if one change can reverse a loss even after optimal arrangement.'));
  const sale = element('textarea', box);
  sale.maxLength = 102;
  sale.setAttribute('aria-label', t('출제할 경매 기록', 'Sale record to use'));
  button(box, t('방금 끝낸 경매 가져오기', 'Copy current completed sale'), () => {
    const code = current();
    if (!code) return error(t('먼저 본 경매를 완주하세요.', 'Complete the main auction first.'));
    sale.value = code;
    error('');
  });
  const turn = select(box, Array.from({ length: 6 }, (_, i) => [i, round(i)]));
  turn.setAttribute('aria-label', t('출제할 회차', 'Puzzle round'));
  button(box, t('역전 가능성 확인', 'Check for a comeback'), () => {
    const puzzle = position(sale.value.trim(), turn.selectedIndex);
    if (puzzle) open(puzzle);
    else error(t('완주 코드와 바꿀 수 있는 회차를 확인하세요.', 'Check the completed sale and editable round.'));
  });
  const input = element('textarea', box);
  input.maxLength = 109;
  input.setAttribute('aria-label', t('받은 역전 문제', 'Incoming puzzle'));
  button(box, t('공유 문제 풀기', 'Solve shared puzzle'), () => {
    const puzzle = parseChallenge(input.value.trim());
    if (puzzle) open(puzzle);
    else error(t('역전 문제 코드가 잘못되었습니다.', 'Invalid comeback puzzle code.'));
  });
}

export function school(root, words, storage, signal, current) {
  const { t } = words;
  const book = album(storage);
  const panel = element('details', root, null, 'kc-school');
  element('summary', panel, t('한 수 역전 교실', 'One-bid comeback school'));
  element('p', panel, t('지정 회차에서 작품 하나의 금액만 바꾸세요. 나머지는 고정입니다. 모든 전시는 자동 배치하며 상대보다 점수가 높아야 이깁니다.',
    'Change one price in the indicated round. All other offers stay fixed. Every display is optimized. Outscore both rivals to win.'));
  element('p', panel, t('역전하면 별 하나, 가장 큰 점수 차로 이기면 둘, 그중 잔액까지 가장 많이 남기면 셋입니다.',
    'Earn one star for a win, two for the largest lead and three for the most money left at that lead.'));
  const tally = element('strong', panel);
  const list = element('div', panel, null, 'kc-tools kc-puzzle-list');
  const keys = cases.map(item => button(list, '', () => start(item)));
  const job = runner(panel, signal);
  maker(panel, words, open, current, text => { message.textContent = text; });
  const message = element('output', panel);
  message.setAttribute('aria-live', 'polite');
  const stage = element('div', panel, null, 'kc-puzzle-stage');
  let waiting;
  function update() {
    tally.textContent = t('해결 ', 'Solved ') + book.cleared + ' / ' + cases.length +
      ' ★ ' + book.stars + ' / ' + cases.length * 3 +
      (book.saved ? '' : t(' / 이 창에서만 보관', ' / Session only'));
    cases.forEach((item, i) => {
      keys[i].textContent = (i + 1) + '. ' + t(...item.name) + ' ' + '★'.repeat(book.badge(item));
    });
  }
  function start(item) {
    open(position(item.record, item.turn));
  }
  function open(puzzle) {
    const item = cases.find(row => row.record === puzzle.original.code && row.turn === puzzle.turn);
    waiting = puzzle;
    stage.replaceChildren();
    message.textContent = t('가능한 입찰을 확인 중입니다.', 'Checking legal bids.');
    job.start(solve(puzzle), () => {}, solution => {
      waiting = null;
      if (!solution) {
        message.textContent = t('최적 배열에서 이미 선두이거나 한 수로 역전할 수 없습니다. 다른 회차를 골라 보세요.',
          'Already leading with an optimal display, or no single bid wins. Try another round.');
        return;
      }
      message.textContent = '';
      const title = element('strong', stage, item ? t(...item.name) : t('초대 문제', 'Guest puzzle'));
      title.tabIndex = -1;
      if (item) element('p', stage, t(...item.brief));
      const share = element('details', stage, null, 'kc-shipping kc-share-puzzle');
      element('summary', share, t('정답 없이 문제만 공유', 'Share puzzle without solution'));
      const code = element('textarea', share);
      code.readOnly = true;
      code.value = challengeCode(puzzle);
      code.setAttribute('aria-label', t('역전 문제 코드', 'Comeback puzzle code'));
      board(stage, words, solution, book, update);
      button(stage, t('다음 추천 문제', 'Next suggested puzzle'), () => start(nextCase(item, book)));
      title.focus();
    });
  }
  function resume() {
    if (panel.open && waiting) open(waiting);
  }
  panel.ontoggle = () => {
    if (panel.open) resume();
    else job.cancel();
  };
  update();
  return resume;
}
