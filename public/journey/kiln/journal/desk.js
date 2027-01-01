import { button, element } from '../../directory-controls.js';
import { chapters } from './pages.js';
import { playback } from './replay.js';

const titles = [
  ['첫 방문', 'First visit'], ['세 공방의 손님', 'Guest of three workshops'],
  ['전시 기획자', 'Curator'], ['달그릇 장인', 'Moonware master'],
];
const tasks = [
  ['찻상과 전시실, 벽화에서 하나씩 완성하세요.', 'Complete one tea, one exhibition and one tile.'],
  ['찻상 3종, 빛 전시실 3곳, 벽화 12개를 모두 완성하세요.',
    'Complete all three teas, three exhibitions and twelve tiles.'],
  ['찻상과 전시실에서 최단 기록 6개를 세우고 지역 주문 3개를 완성하세요.',
    'Match par on all six challenges and finish the three local orders.'],
  ['전시장 불을 끄고 남은 차를 따릅니다. 내일은 손님에게 물레 자리를 내어 줄 차례입니다.',
    'Lights out, one last pour. Tomorrow a new guest takes the wheel.'],
];
const sectionNames = [
  ['찻상', 'Tea table'], ['빛 전시실', 'Light gallery'], ['벽화 공방', 'Tile mural'],
];

export function desk(root, t, name, shelf, jump) {
  const heading = element('strong', root);
  const rank = element('div', root, null, 'kc-status');
  const description = element('p', root, null, 'kc-brief');
  const totals = element('div', root);
  const warning = element('div', root, null, 'kc-warning');
  const resume = button(root, '', () => {
    if (page.next) jump(page.next.group, page.next.index);
    else jump('orders');
  });
  resume.className = 'kc-resume';
  const viewer = element('div', root, null, 'kc-playback kc-card');
  const replay = playback(viewer, t);
  const list = element('div', root, null, 'kc-register');
  const files = element('details', root, null, 'kc-cases');
  root.insertBefore(files, viewer);
  element('summary', files, t('공방 사건 수첩 / 추리 3편', 'Studio casebook / Three mysteries'));
  const reader = element('div', files, null, 'kc-reader');
  const festival = element('details', root, null, 'kc-festival');
  root.insertBefore(festival, files);
  element('summary', festival, t('강가 등불 축제 / 수로 3곳', 'Lantern festival / Three canals'));
  const harbour = element('div', festival, null, 'kc-harbour');
  let bookAtDesk, page, revision = 0, season = 0;
  const market = element('details', root, null, 'kc-market');
  root.insertBefore(market, festival);
  element('summary', market, t('떡 장터 / 세 번의 장사', 'Rice cake market / Three shifts'));
  const stall = element('div', market, null, 'kc-stall');
  let shift = 0;
  market.ontoggle = async () => {
    const ticket = ++shift;
    if (!market.open) return;
    festival.open = files.open = false;
    stall.textContent = t('시루를 준비하는 중', 'Setting up the steamers');
    try {
      const { counter } = await import('../stall/counter.js');
      if (ticket !== shift || !stall.isConnected || !market.open) return;
      stall.replaceChildren();
      counter(stall, t, shelf, bookAtDesk, page, jump);
    } catch {
      if (ticket === shift) stall.textContent = t('접었다 다시 열어 주세요.', 'Close and reopen to retry.');
    }
  };
  function visit(group) {
    if (group !== 'cases') return jump(group);
    festival.open = false;
    files.open = true;
    files.querySelector('summary').focus();
  }
  festival.ontoggle = async () => {
    const ticket = ++season;
    if (!festival.open) return;
    market.open = false;
    files.open = false;
    harbour.textContent = t('등불을 다는 중', 'Hanging lanterns');
    try {
      const { night } = await import('../festival/night.js');
      if (ticket !== season || !harbour.isConnected || !festival.open) return;
      harbour.replaceChildren();
      night(harbour, t, bookAtDesk, shelf, visit);
    } catch {
      if (ticket === season) harbour.textContent = t('접었다 다시 열어 주세요.', 'Close and reopen to retry.');
    }
  };
  files.ontoggle = async () => {
    if (!files.open) return;
    market.open = false;
    festival.open = false;
    if (reader.childElementCount) return;
    const ticket = ++revision;
    reader.textContent = t('수첩을 여는 중', 'Opening casebook');
    try {
      const { inquiry } = await import('../mystery/inquiry.js');
      if (revision !== ticket || !reader.isConnected) return;
      reader.replaceChildren();
      inquiry(reader, t, shelf, bookAtDesk);
    } catch {
      if (ticket === revision) reader.textContent = t('접었다 다시 열어 주세요.', 'Close and reopen to retry.');
    }
  };

  return book => {
    shift++;
    market.open = false;
    stall.replaceChildren();
    season++;
    festival.open = false;
    harbour.replaceChildren();
    revision++;
    bookAtDesk = book;
    files.open = false;
    reader.replaceChildren();
    page = chapters(book, shelf);
    heading.textContent = name(book.row) + ' / ' + page.total + '/18';
    rank.textContent = t(...titles[page.level]);
    description.textContent = t(...tasks[page.level]);
    totals.textContent = t('기준 수 달성 기록 ', 'Par records ') + page.medals + '/6' +
      t(' / 내 작품 ', ' / My pieces ') + page.owned + '/3';
    warning.hidden = page.modes.every(mode => mode === 'saved');
    warning.textContent = t('저장되지 않는 연습 기록이 있습니다. 해당 공방에서 상태를 확인하세요.',
      'Some practice records cannot be saved. Check the individual workshops.');
    resume.textContent = page.next ? t('이어서 하기 / ', 'Continue / ') + t(...page.next.title) :
      t('지역 주문 열기', 'Open local orders');
    viewer.hidden = true;
    list.replaceChildren();
    ['tea', 'gallery', 'mural'].forEach((group, id) => {
      const block = element('details', list);
      block.open = group === (page.next?.group ?? 'tea');
      const items = page.tasks.filter(task => task.group === group);
      element('summary', block, t(...sectionNames[id]) + ' / ' + page.stamps[id] + '/' + items.length);
      for (const item of items) {
        const card = element('div', block, null, 'kc-entry');
        const badge = item.gold ? '★ ' : item.done ? '✓ ' : '';
        const caption = badge + (item.index + 1) + ' / ' + t(...item.title);
        element('strong', card, caption);
        const buttons = element('div', card, null, 'kc-tools');
        const play = button(buttons, item.done ? t('다시 도전', 'Revisit') :
          item.moves ? t('계속', 'Resume') : t('시작', 'Start'), () => jump(group, item.index));
        play.setAttribute('aria-label', caption + ' / ' + play.textContent);
        if (Number.isFinite(item.best)) {
          const view = button(buttons, t('복기 ', 'Replay ') + item.best, () => replay(book, item, view));
          view.setAttribute('aria-label', caption + ' / ' + view.textContent);
          view.className = 'kc-watch';
        } else if (!item.done && item.moves) {
          element('small', buttons, item.moves + (group === 'mural' ? t('칸', ' marks') : t('수', ' moves')));
        }
      }
    });
  };
}
