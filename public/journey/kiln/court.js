import { shelves } from './journal/archive.js';
import { designer } from './designer.js';
import { album } from './album.js';
import { button, element, openDirectory, select } from '../directory-controls.js';
import { wheel, pattern, furnace, review } from './benches.js';
import { hearth } from './firing.js';
import { guild } from './ledger.js';
import { grade, inspect } from './pottery.js';
import { vessel } from './vessel.js';

export function openCourt({ parent, rows, en, province, trigger, options = {} }) {
  const view = openDirectory('kiln-court', '박물관과 미술관', '');
  if (!view) return;
  const { dialog, status, controller } = view;
  const t = (ko, english) => en ? english : ko;
  const name = row => (en ? row.en : row.name) || row.name;
  dialog.translate = false;
  parent.addEventListener('close', () => dialog.close(), { signal: controller.signal });
  dialog.addEventListener('close', () => {
    if (parent.open && trigger.isConnected) trigger.focus();
  }, { once: true });
  const title = t('달그릇 공방', 'Moonware studio');
  dialog.querySelector('.md-header strong').textContent = title;
  dialog.setAttribute('aria-label', title);
  const style = element('link', dialog);
  style.rel = 'stylesheet';
  style.href = new URL('./court.css', import.meta.url).href;
  status.hidden = true;
  let storage;
  try { storage = window.localStorage; } catch { /* Practice still works. */ }
  const shelf = shelves(storage);
  const guilds = guild(rows, storage);
  let book = guilds.visit(0);
  let angle = 0, cached, engine;
  const navigation = element('div', dialog, null, 'kc-nav');
  const commissions = button(navigation, t('지역 주문', 'Orders'), () => show('orders'));
  const create = button(navigation, t('도안 교환', 'Design exchange'), () => show('create'));
  const mend = button(navigation, t('무늬 복원', 'Repair'), () => show('repair'));
  const gifts = button(navigation, t('선물 세트', 'Gift sets'), () => show('gift'));
  const cart = button(navigation, t('수레 운반', 'Handcart'), () => show('cart'));
  const tea = button(navigation, t('찻상', 'Tea table'), () => show('tea'));
  const exhibit = button(navigation, t('빛 전시실', 'Light gallery'), () => show('gallery'));
  const mural = button(navigation, t('벽화 공방', 'Tile mural'), () => show('mural'));
  const diary = button(navigation, t('공방 수첩', 'Studio journal'), () => show('journal'));
  const relay = button(navigation, t('공동 배차', 'Dispatch'), () => show('relay'));
  const regional = button(navigation, t('기획전', 'Show planner'), () => show('regional'));
  const village = button(navigation, t('가마 마을', 'Kiln village'), () => show('village'));
  const draft = button(navigation, t('가마 품앗이', 'Kiln draft'), () => show('draft'));
  const shipping = button(navigation, t('출고 창고', 'Shipping depot'), () => show('depot'));
  const race = button(navigation, t('오늘의 출고', 'Daily shipment'), () => show('daily'));
  const sale = button(navigation, t('도자기 경매전', 'Pottery auctions'), () => show('auction'));
  const shared = button(navigation, t('함께 경매', 'Shared auction'), () => show('shared'));
  const dig = button(navigation, t('가마터 발굴', 'Kiln excavation'), () => show('dig'));
  const guest = button(navigation, t('받은 도전', 'Guest order'), () => show('guest'));
  guest.hidden = true;
  const root = element('div', dialog, null, 'kiln-studio');
  const workshop = element('div', dialog, null, 'kiln-studio kc-maker');
  workshop.hidden = true;
  let drawEditor, guestBook, activeTab, cabinet;
  function visitGuest(session) {
    if (!session) return;
    guestBook = session;
    guest.hidden = false;
    show('guest');
    guest.focus();
  }
  const sections = {
    dig: section(dig, 'kc-dig', async () => (await import('./excavation/camp.js')).camp,
      factory => factory(t, storage), () => undefined),
    shared: section(shared, 'kc-auction kc-shared', async () => (await import('./auction/shared.js')).shared,
      factory => factory(t, storage, controller.signal), () => undefined),
    auction: section(sale, 'kc-auction kc-solo-auction', async () => (await import('./auction/hall.js')).hall,
      factory => factory(t, storage, controller.signal), () => undefined),
    daily: section(race, 'kc-daily', async () => (await import('./depot/daily.js')).daily,
      factory => factory(t, storage, controller.signal), () => undefined),
    depot: section(shipping, 'kc-depot', async () => (await import('./depot/depot.js')).depot,
      factory => factory(t, storage, controller.signal), () => undefined),
    draft: section(draft, 'kc-draft-room', async () => (await import('./draft/room.js')).room,
      factory => factory(t), () => undefined),
    village: section(village, 'kc-village', async () => (await import('./village/square.js')).square,
      factory => factory(t, name, storage)),
    relay: section(relay, 'kc-relay', async () => (await import('./relay/office.js')).office),
    repair: section(mend, 'kc-repair', async () => (await import('./repair/bench.js')).repairBench,
      factory => factory(t), () => book.order),
    gift: section(gifts, 'kc-gifts', async () => (await import('./gift/packing.js')).packing,
      factory => factory(t, rows, name, guilds, visitOrder), () => Number(picker.value)),
    regional: section(regional, 'kc-regional', async () => (await import('./province/room.js')).showroom,
      factory => factory(t, rows, name, guilds, visitOrder, storage), () => undefined),
    cart: section(cart, 'kc-roads', async () => (await import('./carriage/ride.js')).ride,
      factory => factory(t, controller.signal, shelf), () => book),
    tea: section(tea, 'kc-tea', async () => (await import('./tea/table.js')).table),
    gallery: section(exhibit, 'kc-gallery', async () => (await import('./gallery/show.js')).gallery),
    journal: section(diary, 'kc-journal', async () => (await import('./journal/desk.js')).desk,
      factory => factory(t, name, shelf, (tab, mode) => {
        if (tab === 'cart') book = guilds.visit(Number(picker.value));
        show(tab, mode);
        (sections[tab]?.key ?? commissions).focus();
      })),
    mural: section(mural, 'kc-mural', async () => (await import('./mural/bench.js')).studio),
  };

  function visitOrder(index, tier) {
    picker.value = String(index);
    show('orders');
    if (book.state.selected !== tier) act('select', { id: tier });
    orders[book.state.selected].focus();
  }

  // Initialise each bench at most once per visit. A slow download must
  // never steal focus from a later selection, even if that download fails.
  function section(key, css, load, make = factory => factory(t, name, shelf),
    get = () => guilds.visit(Number(picker.value))) {
    const pane = element('div', dialog, null, 'kiln-studio ' + css);
    const label = key.textContent;
    let draw;
    async function activate(tab, mode) {
      if (draw) return draw(get(), mode);
      key.disabled = true;
      try {
        const factory = await load();
        if (activeTab !== tab || !dialog.open) return;
        draw = make((...args) => factory(pane, ...args));
        draw(get(), mode);
        key.textContent = label;
      } catch {
        if (activeTab !== tab || !dialog.open) return;
        pane.replaceChildren();
        draw = null;
        show('orders');
        key.textContent = label + t(' 재시도', ' retry');
      } finally {
        key.disabled = false;
      }
    }
    return { key, pane, activate };
  }
  function show(tab, mode) {
    const editing = tab === 'create';
    activeTab = tab;
    root.hidden = tab !== 'orders' && tab !== 'guest';
    for (const [id, part] of Object.entries(sections)) {
      part.pane.hidden = id !== tab;
      part.key.setAttribute('aria-pressed', String(id === tab));
    }
    workshop.hidden = !editing;
    commissions.setAttribute('aria-pressed', String(tab === 'orders'));
    create.setAttribute('aria-pressed', String(editing));
    guest.setAttribute('aria-pressed', String(tab === 'guest'));
    if (sections[tab]) {
      sections[tab].activate(tab, mode);
    } else if (editing) {
      if (!drawEditor) {
        cabinet ??= album(storage);
        drawEditor = designer(workshop, t, cabinet, visitGuest, () => {
          if (guestBook && !cabinet.find(guestBook.order.key)) {
            if (book === guestBook) book = guilds.visit(Number(picker.value));
            guestBook = null;
            guest.hidden = true;
          }
        }, { storage, name, local: () => guilds.visit(Number(picker.value)) });
      }
      drawEditor();
    } else {
      survey.hidden = rows.length < 5 || tab === 'guest';
      printing.hidden = survey.hidden;
      if (printing.open && !printing.hidden) showPrint?.(rows[Number(picker.value)]);
      if (survey.open && !survey.hidden) displayTrail?.(rows[Number(picker.value)]);
      picker.hidden = tabs.hidden = setting.hidden = tab === 'guest';
      book = tab === 'guest' ? guestBook : guilds.visit(Number(picker.value));
      angle = 0;
      render();
    }
    dialog.scrollTop = 0;
  }
  const picker = select(root, rows.map((row, i) => [String(i), name(row)]));
  picker.setAttribute('aria-label', t('배경 장소', 'Setting'));
  const setting = element('small', root, t(province + ' 등록 장소를 배경으로 한 가상 공방입니다. 실제 소장품이나 행사 정보와 무관합니다.',
    'Fictional orders inspired by the regional directory. These are not venue events or collection records.'));
  const survey = element('details', root, null, 'kc-survey');
  survey.hidden = rows.length < 5;
  element('summary', survey, t('도공의 길 / 지도 탐방', 'Potter trail / Map quest'));
  const passport = element('div', survey, null, 'kc-passport');
  let displayTrail, loadingTrail = false;
  survey.ontoggle = async () => {
    if (!survey.open || survey.hidden || loadingTrail) return;
    if (!displayTrail) {
      loadingTrail = true;
      passport.textContent = t('탐방 지도 준비 중', 'Preparing route');
      try {
        const { guide } = await import('./trail/guide.js');
        if (!dialog.open || !survey.open || survey.hidden) return;
        passport.replaceChildren();
        displayTrail = guide(passport, t, name, rows, province, storage, options, dialog, parent,
          () => cabinet ??= album(storage), visitGuest);
      } catch {
        passport.textContent = t('접었다 다시 열어 주세요.', 'Close and reopen to retry.');
        return;
      } finally {
        loadingTrail = false;
      }
    }
    displayTrail(rows[Number(picker.value)]);
  };
  const printing = element('details', root, null, 'kc-woodcut');
  element('summary', printing, t('판화 유람 / 네 곳의 목판', 'Print journey / Four woodblocks'));
  const counter = element('div', printing, null, 'kc-print-counter');
  let showPrint, loadingPrint = false;
  printing.ontoggle = async () => {
    if (!printing.open || printing.hidden || loadingPrint) return;
    if (!showPrint) {
      loadingPrint = true;
      counter.textContent = t('판화첩을 여는 중', 'Opening the print album');
      try {
        const { press } = await import('./woodcut/press.js');
        if (!dialog.open || !printing.open || printing.hidden) return;
        counter.replaceChildren();
        showPrint = press(counter, t, name, rows, province, storage, options, dialog, parent,
          () => cabinet ??= album(storage), visitGuest);
      } catch {
        counter.textContent = t('접었다 다시 열어 주세요.', 'Close and reopen to retry.');
        return;
      } finally {
        loadingPrint = false;
      }
    }
    showPrint(rows[Number(picker.value)]);
  };
  const tabs = element('div', root, null, 'kc-tools kc-orders');
  const orders = book.orders.map((_, id) => button(tabs, '', () => act('select', { id })));
  const brief = element('p', root, null, 'kc-brief');
  const canvas = element('canvas', root);
  canvas.setAttribute('role', 'img');
  const spin = element('div', root, null, 'kc-tools kc-spin');
  button(spin, t('↶ 돌리기', '↶ Rotate'), () => rotate(-1));
  const side = element('output', spin);
  button(spin, t('돌리기 ↷', 'Rotate ↷'), () => rotate(1));
  const progress = element('strong', root, null, 'kc-status');
  progress.setAttribute('role', 'status');
  const warning = element('p', root, null, 'kc-warning');
  const tools = element('div', root, null, 'kc-tools kc-draft');
  const undo = button(tools, t('무르기', 'Undo'), () => act('undo'));
  const recall = button(tools, t('최고작 복원', 'Recall best'), () => act('recall'));
  const reset = button(tools, t('다시 빚기', 'New draft'), () => {
    confirm.hidden = !confirm.hidden;
    reset.setAttribute('aria-expanded', String(!confirm.hidden));
  });
  const confirm = element('div', root, null, 'kc-tools');
  element('span', confirm, t('현재 초안을 지웁니다. 최고작은 남습니다.', 'Clear this draft and keep the best piece.'));
  button(confirm, t('초안 지우기', 'Clear draft'), () => act('fresh'));
  const drawReview = review(root, t, (order, parcel) => {
    if (book.order !== order || !inspect(order, book.page.draft)?.done) return;
    cart.focus();
    show('cart', parcel);
  });
  const drawClay = wheel(root, t, act);
  const drawPattern = pattern(root, t, act);
  const drawFire = furnace(root, t, act);
  picker.onchange = () => {
    if (survey.open) displayTrail?.(rows[Number(picker.value)]);
    if (printing.open) showPrint?.(rows[Number(picker.value)]);
    book = guilds.visit(Number(picker.value));
    angle = 0;
    render();
  };

  function act(type, fields = {}) {
    const before = inspect(book.order, book.page.draft).phase;
    const changed = book.play({ type, order: book.order.key, ...fields });
    if (type === 'select') angle = 0;
    const phase = render();
    if (changed && before !== phase) {
      progress.tabIndex = -1;
      progress.focus({ preventScroll: true });
      progress.scrollIntoView({ block: 'center' });
    }
  }
  function rotate(delta) {
    angle = (angle + delta + 8) % 8;
    drawPot(inspect(book.order, book.page.draft));
  }
  function drawPot(state) {
    side.textContent = angle * 45 + '°';
    vessel(canvas, book.order, state.shape, state.bands, book.page.draft.paint, angle * Math.PI / 4, state.kiln.state.heat);
    canvas.setAttribute('aria-label', t(...book.order.form.title) + ' / ' +
      t('아래부터 ', 'Base to rim ') + state.shape.join(', ') + ' / ' + side.textContent);
  }
  function render() {
    const { order, page, state } = book;
    const draft = page.draft;
    const now = inspect(order, draft);
    if (cached !== order) {
      cached = order;
      engine = hearth(order);
    }
    if (!tabs.hidden) orders.forEach((key, i) => {
      const item = book.orders[i];
      const best = state.pages[i].best;
      key.textContent = (i + 1) + ' ' + t(...item.form.title) +
        (best ? ' ' + '★'.repeat(grade(item, best, item === order ? engine : undefined).stars) : '');
      key.setAttribute('aria-pressed', String(i === state.selected));
    });
    brief.textContent = t(...order.form.request);
    drawPot(now);
    progress.textContent = {
      wheel: t('1 / 물레, 최소 ', '1 / Wheel, at least ') + now.size + t('수 남음', ' strokes left'),
      pattern: t('2 / 유약과 무늬', '2 / Glaze and pattern'),
      heat: t('3 / 가마 ', '3 / Kiln ') + (draft.stokes.length + 1) + '/7',
      finish: t('완성 / ', 'Finished / ') + state.pages.filter(p => p.best).length + '/' + book.orders.length,
    }[now.phase];
    warning.textContent = {
      stale: t('다른 창에 새 기록이 있습니다. 공방을 다시 여세요.', 'Saved elsewhere. Reopen the studio.'),
      protected: t('기존 기록을 보존하는 연습 모드입니다.', 'Practice only. Existing data preserved.'),
      temporary: t('공방을 닫으면 이번 연습은 사라집니다.', 'Practice ends when the studio closes.'),
      saved: '',
    }[book.mode];
    warning.hidden = !warning.textContent;
    confirm.hidden = true;
    reset.setAttribute('aria-expanded', 'false');
    undo.disabled = reset.disabled = !draft.clay.length && draft.paint === null;
    recall.disabled = !page.best || JSON.stringify(draft) === JSON.stringify(page.best);
    for (const draw of [drawClay, drawPattern, drawFire, drawReview]) draw(order, draft, now, engine);
    return now.phase;
  }
  show('orders');
  picker.focus();
}
