import { element, button } from '../../directory-controls.js';
import { capacity } from './catalogue.js';
import { arrange, display } from './exhibit.js';
import { ledger, receipt } from './ledger.js';
import { accounts } from './envelope.js';

export function breakdown(parent, words, score) {
  const { t } = words;
  parent.replaceChildren();
  element('strong', parent, words.total(score.total));
  element('small', parent, t('작품점 ', 'Value ') + score.base + t(' / 주제 ', ' / Theme ') + score.theme +
    t(' / 이웃 ', ' / Links ') + score.links);
  element('small', parent, t('가운데 세 점 ', 'Middle trio ') + score.middle +
    t(' / 양끝 대칭 ', ' / Framing ') + score.frame);
}

export function preview(parent, words, book, ids, select) {
  parent.replaceChildren();
  for (let i = 0; i < capacity; i++) {
    const item = select ? button(parent, '', () => select(i)) : element('div', parent);
    const id = ids[i];
    const tag = (i + 1) + (i === 2 ? ' ★' : '');
    element('small', item, tag);
    if (id !== undefined) {
      words.tile(item, book, id);
      item.setAttribute('aria-label', tag + ' / ' + words.name(book, id));
    } else if (select) item.disabled = true;
  }
}

export function hang(root, words, state, finish, signal) {
  const { t } = words;
  const { book } = state;
  const stock = state.accounts[words.seat ?? 0].stock;
  const bench = display(book, stock, stock.slice(0, capacity));
  element('strong', root, t('개막 전 진열', 'Arrange before opening'));
  element('p', root, t('전시대에서 옮길 작품을 누른 다음 새 자리를 누르세요. 아래 소장품으로 빼거나 다시 넣을 수 있습니다.',
    'Select a displayed work, then its new position. Use the inventory below to remove or add works.'));
  const gallery = element('div', root, null, 'kc-auction-line');
  const summary = element('div', root, null, 'kc-sale-header');
  const note = element('output', root);
  const commands = element('div', root, null, 'kc-tools');
  const undo = button(commands, t('배치 무르기', 'Undo layout'), () => { bench.undo(); refresh(); });
  const redo = button(commands, t('배치 되살리기', 'Redo layout'), () => { bench.redo(); refresh(); });
  const auto = button(commands, t('최고점 배열 찾기', 'Find best layout'), () => optimise([]));
  const pin = button(commands, t('첫 작품 고정하고 찾기', 'Optimise with first fixed'), () => optimise(bench.ids.slice(0, 1)));
  auto.hidden = pin.hidden = !!words.manual;
  const open = button(root, t('전시 확정과 심사', 'Open for judging'), () => {
    if (!open.isConnected || !bench.full) return;
    stop();
    finish(bench.ids);
  });
  open.className = 'kc-auction-open';
  const inventory = element('div', root, null, 'kc-sale-stock');
  if (!stock.length) element('p', root, t('낙찰품이 없습니다. 빈 전시로 마치고 입찰 내역을 살펴보세요.',
    'No lots won. Finish with an empty exhibition to review the bids.'));
  receipt(root, words, book, state.history.at(-1), state.round - 1);
  accounts(root, words, state);
  ledger(root, words, state);
  let selected = -1, task;
  function stop() {
    if (task) cancelAnimationFrame(task.id);
    task = null;
  }
  function optimise(prefix) {
    stop();
    const worker = arrange(book, stock, prefix);
    const token = {};
    task = token;
    function run() {
      if (task !== token || signal.aborted || !root.isConnected) return;
      const time = performance.now();
      let step;
      do step = worker.next(); while (!step.done && performance.now() - time < 6);
      if (!step.done) {
        note.textContent = t('살펴본 배열 ', 'Layouts checked ') + step.value;
        token.id = requestAnimationFrame(run);
        return;
      }
      bench.change(step.value.ids);
      refresh();
      note.textContent = t('살펴본 배열 ', 'Layouts checked ') + step.value.tested +
        t(' / 최고점 배열 수 ', ' / Best layouts ') + step.value.ties;
    }
    token.id = requestAnimationFrame(run);
  }
  function pick(i) {
    stop();
    if (selected >= 0) {
      bench.move(selected, i);
      refresh();
    } else {
      selected = i;
      gallery.children[i].setAttribute('aria-pressed', 'true');
      note.textContent = t('옮길 자리를 고르세요.', 'Select a destination.');
    }
  }
  function refresh() {
    stop();
    selected = -1;
    preview(gallery, words, book, bench.ids, pick);
    breakdown(summary, words, bench.score);
    note.textContent = bench.full ? '' : t('남은 칸을 채워 주세요.', 'Fill the remaining places.');
    undo.disabled = !bench.canUndo;
    redo.disabled = !bench.canRedo;
    open.disabled = !bench.full;
    auto.disabled = !stock.length;
    pin.disabled = !bench.ids.length;
    inventory.replaceChildren();
    for (const id of stock) {
      const present = bench.ids.includes(id);
      const key = button(inventory, (present ? '− ' : '+ ') + words.name(book, id), () => {
        bench.toggle(id);
        refresh();
      });
      key.disabled = !present && bench.full;
    }
  }
  signal.addEventListener('abort', stop, { once: true });
  refresh();
  return () => { stop(); signal.removeEventListener('abort', stop); };
}
