import { element, button, select } from '../../directory-controls.js';
import { halls, rounds } from './catalogue.js';
import { auctionWords, instructions } from './words.js';
import { envelope } from './envelope.js';
import { hang } from './hang.js';
import { receipt, catalogueList } from './ledger.js';
import { setup } from './table.js';
import { checkpoint } from './table-code.js';
import { accountsView, headToHead, seriesReport } from './reports.js';

function names(base, room, match, seat = -1) {
  const { t } = base;
  const botName = {
    collector: t('주제 수집가', 'Theme collector'),
    saver: t('절약가', 'Saver'),
    anchor: t('대칭 수집가', 'Symmetry collector'),
    match: t('짝 수집가', 'Pair collector'),
  };
  const person = i => i >= room.config.people ? 'AI ' + botName[room.config.role] :
    t('참가자 ', 'Player ') + (i + 1);
  const curator = (book, i) => i === null ? t('유찰', 'Unsold') : person(match.players[i]);
  const role = i => i === match.bot ? room.config.role : null;
  return { ...base, seat, curator, person, role, manual: room.config.rule === 'manual', botName };
}

function settings(parent, t, save, start) {
  const panel = element('details', parent, null, 'kc-table-setup kc-shipping');
  element('summary', panel, t('새 대결과 이어 하기', 'New match or resume'));
  element('p', panel, t('한 기기를 돌아가며 사용합니다. 새 대결을 열거나 코드를 불러오면 이 기기의 대결이 교체됩니다.',
    'Pass one device between players. Starting or loading replaces the shared match on this device.'));
  const people = select(panel, [
    [3, t('세 명 직접 조작', 'Three human players')],
    [2, t('두 명과 컴퓨터 한 명', 'Two players and a computer')],
  ]);
  const role = select(panel, [
    ['collector', t('컴퓨터 / 주제 수집가', 'CPU / Theme collector')],
    ['saver', t('컴퓨터 / 절약가', 'CPU / Saver')],
    ['match', t('컴퓨터 / 짝 수집가', 'CPU / Pair collector')],
    ['anchor', t('컴퓨터 / 대칭 수집가', 'CPU / Symmetry collector')],
  ]);
  people.onchange = () => { role.hidden = people.value === '3'; };
  people.onchange();
  const series = select(panel, [
    [1, t('전시 한 곳', 'Single exhibition')],
    [3, t('세 전시 순회전', 'Three-hall tour')],
  ]);
  const theme = select(panel, halls.map((item, i) => [i, t(...item.title)]));
  theme.setAttribute('aria-label', t('첫 전시 주제', 'Opening theme'));
  const assist = select(panel, [
    ['manual', t('직접 입찰과 진열', 'Manual bids and displays')],
    ['guided', t('입찰 추천과 배열 탐색 허용', 'Allow suggestions and layout search')],
  ]);
  const seed = element('input', element('label', panel, t('첫 출품 번호 0~9999', 'Starting catalogue 0 to 9999')));
  seed.type = 'number';
  seed.min = '0';
  seed.max = '9999';
  seed.value = '1';
  element('small', panel, t('순회전은 세 번의 전시 동안 좌석을 바꿔 앉습니다. 한 전시마다 주제와 예산이 바뀝니다.',
    'Over a tour each player takes every seat once. Each hall brings a new theme and budget.'));
  const begin = button(panel, t('함께 경매 시작', 'Start shared auction'), () => {
    const config = setup(theme.selectedIndex, seed.valueAsNumber, Number(people.value),
      Number(series.value), assist.value, role.value);
    if (config && save.start(config)) enter();
    else note.textContent = t('출품 번호를 확인하세요.', 'Check the catalogue number.');
  });
  begin.className = 'kc-table-begin';
  const input = element('textarea', panel);
  input.maxLength = 702;
  input.setAttribute('aria-label', t('함께한 경매 코드 입력', 'Shared match code'));
  button(panel, t('공개 기록으로 이어 하기', 'Resume public record'), () => {
    if (save.load(input.value.trim())) enter();
    else note.textContent = t('공개된 입찰과 진열 기록을 확인하세요.', 'Check the revealed bids and displays.');
  });
  const note = element('output', panel);
  function enter() {
    panel.open = false;
    note.textContent = input.value = '';
    start();
  }
  panel.open = !save.game;
  return panel;
}

function sharedRules(root, t) {
  const section = element('details', root);
  element('summary', section, t('기기 넘기기와 공개 시점', 'Handoffs and reveals'));
  element('p', section, t('다음 참가자에게 기기를 넘긴 뒤 본인이 화면을 엽니다. 확정하면 금액과 배치가 가려지고 모두 마쳐야 공개됩니다.',
    'Pass the device to the named player before opening. Confirming hides the choices until everyone is done.'));
  element('p', section, t('다른 탭으로 이동하면 확정 전의 입력은 지워집니다. 저장과 코드 복사는 공개된 회차까지만 가능합니다.',
    'Leaving this tab clears unsubmitted edits. Saves and codes contain only revealed rounds.'));
  element('p', section, t('직접 조작에서는 사람의 입찰과 진열을 도와주지 않습니다. 컴퓨터는 항상 자체 전략으로 입찰하고 최고점으로 진열합니다.',
    'Manual play gives no suggestions to humans. The computer always bids using its strategy and optimises its display.'));
  instructions(section, t);
}

export function shared(root, t, storage, signal) {
  const base = auctionWords(t);
  const save = checkpoint(storage);
  const setupPanel = settings(root, t, save, () => render(true));
  sharedRules(root, t);
  const stage = element('div', root, null, 'kc-sale-stage kc-table-stage');
  const transfer = element('details', root, null, 'kc-shipping kc-table-export');
  element('summary', transfer, t('공개 기록 보관', 'Keep public record'));
  const output = element('textarea', transfer);
  output.setAttribute('aria-label', t('공개된 회차 코드', 'Revealed round code'));
  output.readOnly = true;
  element('small', transfer, t('코드를 불러오면 공개하지 않은 회차의 모든 참가자가 다시 입력합니다.',
    'After loading, all players enter their choices again for any unrevealed round.'));
  const notice = element('small', root);
  let dispose, version = 0;
  function render(focus) {
    dispose?.();
    dispose = null;
    const ticket = ++version;
    stage.replaceChildren();
    const room = save.game;
    transfer.hidden = !room;
    if (!room) return;
    const { match, phase, state, seat, config } = room;
    const { book } = match;
    const words = names(base, room, match, seat ?? -1);
    const { person, curator } = words;
    const privateTurn = phase === 'arrange' || phase === 'bid';
    transfer.hidden = setupPanel.hidden = privateTurn;
    output.value = privateTurn ? '' : save.code;
    notice.textContent = save.saved ? t('공개된 회차까지 저장했습니다.', 'Revealed rounds saved.') :
      t('이 기기에서는 공개 기록 코드를 보관하세요.', 'Keep the public code on this device.');
    function action(change) {
      if (version !== ticket || room !== save.game || root.hidden || signal.aborted) return;
      if (change()) render(true);
    }
    const title = element('strong', stage, null, 'kc-sale-title');
    title.tabIndex = -1;
    title.textContent = (match.game + 1) + ' / ' + config.length + '  ' + t(...book.rules.title) + ' #' + book.seed;
    if (phase === 'cover') {
      const hand = element('div', stage, null, 'kc-table-hand');
      element('small', hand, state.round === rounds ? t('전시 배치 차례', 'Display turn') : words.round(state.round));
      const player = curator(book, seat);
      element('strong', hand, player);
      element('p', hand, t('이 참가자에게 기기를 넘겨주세요.', 'Hand the device to this player.'));
      const reveal = button(hand, t('내 화면 열기', 'Open my turn'), () => action(room.unlock));
      reveal.className = 'kc-table-unlock';
      element('small', hand, t('확정한 사람 ', 'Submitted ') + room.count + ' / ' + config.people);
      element('p', stage, t(...book.rules.brief));
      catalogueList(stage, words, state);
    } else if (privateTurn) {
      const banner = element('div', stage, null, 'kc-table-private');
      element('strong', banner, curator(book, seat));
      button(banner, t('가리고 다시 넘기기', 'Hide and hand back'), () => action(room.hide));
      const submit = values => action(() => room.seal(seat, values));
      if (phase === 'bid') envelope(stage, words, state, submit);
      else dispose = hang(stage, words, state, submit, signal);
    } else if (phase === 'sealed') {
      const hand = element('div', stage, null, 'kc-table-hand');
      element('strong', hand, t('모두 확정했습니다.', 'All players have confirmed.'));
      element('p', hand, t('함께 화면을 보며 결과를 여세요.', 'Gather everyone to reveal the results.'));
      const open = button(hand, state.round < rounds ? t('입찰 함께 공개', 'Reveal all bids') :
        t('전시 함께 공개', 'Reveal all displays'), () => action(save.reveal));
      open.className = 'kc-table-reveal';
    } else if (phase === 'receipt') {
      receipt(stage, words, book, state.history.at(-1), state.round - 1);
      const next = button(stage, state.round === rounds ? t('진열 시작', 'Start arranging') :
        t('다음 회차로', 'Next round'), () => action(room.advance));
      next.className = 'kc-table-next';
      accountsView(stage, words, state);
      headToHead(stage, words, state);
    } else {
      if (phase === 'intermission') {
        button(stage, t('좌석을 바꿔 다음 전시로', 'Change seats for next hall'), () => action(room.advance));
      } else {
        element('strong', stage, t('종합 1위 ', 'Overall first ') +
          room.standings.filter(row => row.rank === 1).map(row => person(row.person)).join(', '));
      }
      seriesReport(stage, room, entry => names(base, room, entry));
    }
    if (focus) {
      title.focus({ preventScroll: true });
      title.scrollIntoView({ block: 'start' });
    }
  }
  function conceal() {
    if (save.game?.hide()) render(false);
  }
  const observer = new MutationObserver(() => { if (root.hidden) conceal(); });
  observer.observe(root, { attributes: true, attributeFilter: ['hidden'] });
  document.addEventListener('visibilitychange', () => { if (document.hidden) conceal(); }, { signal });
  signal.addEventListener('abort', () => {
    observer.disconnect();
    dispose?.();
  }, { once: true });
  render(false);
  return conceal;
}
