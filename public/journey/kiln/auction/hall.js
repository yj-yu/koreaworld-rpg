import { sponsors } from './sponsors.js';
import { school } from './school.js';
import { practice } from './rehearsal.js';
import { button, element, select } from '../../directory-controls.js';
import { halls, rounds } from './catalogue.js';
import { auctionWords, instructions } from './words.js';
import { passport, tour } from './passport.js';
import { envelope } from './envelope.js';
import { breakdown, hang, preview } from './hang.js';
import { ledger, catalogueList } from './ledger.js';

function verdict(root, words, game, start, signal) {
  const { t } = words;
  const { book } = game.state;
  const { player, stars, rows } = game.result;
  const header = element('div', root, null, 'kc-sale-header kc-auction-verdict');
  element('strong', header, '★'.repeat(stars) + '☆'.repeat(3) + t(' / 내 순위 ', ' / My rank ') + player.rank);
  element('span', header, words.total(player.total) + t(' / 목표 ', ' / Target ') + book.rules.goal);
  const lab = practice(root, words, game, signal);
  for (const row of rows) {
    const block = element('details', root, null, 'kc-sale-result');
    block.open = !row.seat;
    element('summary', block, '#' + row.rank + ' ' + words.curator(book, row.seat) + ' / ' + words.total(row.total));
    preview(element('div', block, null, 'kc-auction-line'), words, book, row.ids);
    breakdown(element('div', block, null, 'kc-sale-header'), words, row.score);
    element('small', block, words.balance(row.balance));
    for (const item of row.score.details) {
      element('p', block, words.name(book, item.id) + '  +' + (item.value + item.theme + item.link));
    }
  }
  const commands = element('div', root, null, 'kc-tools');
  button(commands, t('같은 목록 다시 도전', 'Retry catalogue'), () => start(book.hall, book.seed));
  button(commands, t('다음 정규 전시', 'Next tour hall'), () => start((book.hall + 1) % halls.length));
  ledger(root, words, game.state);
  catalogueList(root, words, game.state);
  return lab;
}

export function hall(root, t, storage, signal) {
  const words = auctionWords(t);
  const pass = passport(storage);
  const total = element('strong', root, null, 'kc-auction-total');
  const resumeSchool = school(root, words, storage, signal, () => pass.game?.result ? pass.game.code : null);
  const resumeSponsors = sponsors(root, words, storage, signal);
  const lobby = element('details', root, null, 'kc-sale-lobby');
  element('summary', lobby, t('전시 순회와 경매 설정', 'Tour and auction setup'));
  element('p', lobby, t('새 경매를 열면 진행 중인 입찰이 교체됩니다. 정규 전시의 최고 기록은 남습니다.',
    'Opening an auction replaces the active sale. Tour bests are kept.'));
  const list = element('div', lobby, null, 'kc-sale-tours');
  const custom = element('details', lobby);
  element('summary', custom, t('자유 경매 열기', 'Custom auction'));
  const hallChoice = select(custom, halls.map((item, i) => [i, t(...item.title)]));
  hallChoice.setAttribute('aria-label', t('전시 주제 선택', 'Select exhibit theme'));
  const seed = element('input', element('label', custom, t('출품 번호 0~9999', 'Catalogue number 0 to 9999')));
  seed.type = 'number';
  seed.min = '0';
  seed.max = '9999';
  seed.value = '33';
  button(custom, t('번호로 경매 열기', 'Open by number'), () => {
    if (!start(hallChoice.selectedIndex, seed.valueAsNumber)) {
      error.textContent = t('0부터 9999 사이 정수를 선택하세요.', 'Choose an integer from 0 to 9999.');
    }
  });
  const input = element('textarea', lobby);
  input.setAttribute('aria-label', t('받은 경매 기록', 'Incoming auction record'));
  input.maxLength = 102;
  button(lobby, t('경매 코드 불러오기', 'Load auction code'), () => {
    if (!pass.restore(input.value.trim())) {
      error.textContent = t('경매 코드와 입찰액을 확인하세요.', 'Check the auction code and bids.');
      return;
    }
    input.value = '';
    enter();
  });
  const error = element('output', lobby);
  instructions(root, t);
  const stage = element('div', root, null, 'kc-sale-stage');
  const transfer = element('details', root, null, 'kc-shipping kc-sale-transfer');
  element('summary', transfer, t('현재 경매 기록 복사', 'Copy current auction record'));
  const code = element('textarea', transfer);
  code.readOnly = true;
  code.setAttribute('aria-label', t('경매 진행 코드', 'Auction progress code'));
  element('small', transfer, t('확정된 입찰과 심사 결과가 저장됩니다. 진열 도중의 임시 배치는 제외됩니다.',
    'Saves submitted bids and the judged exhibition. Unconfirmed arrangements are temporary.'));
  const save = element('small', root);
  let stop, shown, lab;
  function start(hall, number) {
    if (!pass.start(hall, number)) return false;
    enter();
    return true;
  }
  function enter() {
    lobby.open = false;
    error.textContent = '';
    render();
    stage.scrollIntoView({ block: 'nearest' });
  }
  function tours() {
    total.textContent = t('정규 전시 수첩 ', 'Tour passport ') + '★ ' + pass.stars + ' / ' + halls.length * 3;
    list.replaceChildren();
    const records = pass.records;
    halls.forEach((item, i) => {
      const line = element('div', list);
      const record = records[i];
      const name = (i + 1) + '. ' + t(...item.title);
      const play = button(line, name, () => start(i));
      play.className = 'kc-sale-start';
      element('small', line, t('예산 ', 'Budget ') + item.budget + t(' / 목표 ', ' / Target ') + item.goal);
      if (record) {
        button(line, '★ ' + record.result.stars + ' / ' + words.total(record.result.player.total), () => {
          pass.restore(record.code);
          enter();
        });
      }
    });
  }
  function render() {
    if (stop) stop();
    stop = null;
    lab = null;
    const game = pass.game;
    shown = game?.code;
    stage.replaceChildren();
    tours();
    transfer.hidden = !game;
    if (!game) {
      lobby.open = true;
      save.textContent = t('첫 번째 정규 전시를 선택해 시작하세요.', 'Choose the first tour hall to start.');
      return;
    }
    const state = game.state;
    const book = state.book;
    const name = element('strong', stage, null, 'kc-sale-title');
    name.tabIndex = -1;
    name.textContent = t(...book.rules.title) + ' #' + book.seed +
      (book.seed === tour[book.hall] ? t(' / 정규 전시', ' / Tour') : t(' / 자유 경매', ' / Custom'));
    element('small', stage, t(...book.rules.brief));
    if (game.result) {
      lab = verdict(stage, words, game, start, signal);
      stop = lab.cancel;
    }
    else if (state.round < rounds) {
      envelope(stage, words, state, bids => {
        if (pass.submit(bids)) {
          render();
          stage.querySelector('.kc-sale-title').focus();
        }
      });
    } else {
      stop = hang(stage, words, state, ids => {
        if (pass.show(ids)) {
          render();
          stage.querySelector('.kc-sale-title').focus();
        }
      }, signal);
    }
    code.value = game.code;
    save.textContent = pass.saved ? t('확정한 입찰을 이 기기에 저장했습니다.', 'Submitted bids saved on this device.') :
      t('경매 코드를 보관하면 다른 기기에서도 이어 할 수 있습니다.', 'Keep the code to resume on another device.');
  }
  render();
  return () => {
    if (shown !== pass.game?.code) render();
    else lab?.resume();
    resumeSchool();
    resumeSponsors();
  };
}
