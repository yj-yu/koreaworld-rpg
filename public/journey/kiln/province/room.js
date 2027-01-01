import { button, element, select } from '../../directory-controls.js';
import { notice } from '../journal/archive.js';
import { exhibitionBook } from './book.js';
import { recent } from './catalogue.js';
import { vessel } from '../vessel.js';
import { catalogue, showPlan, themes } from './selection.js';

export function showroom(root, t, rows, name, guilds, visit, storage) {
  const items = catalogue(rows);
  const book = exhibitionBook(items, storage);
  const { lines } = book.data;
  const status = element('small', root, null, 'kc-show-status');
  let requestedLevel;
  const refresh = recent(root, t, name, items, book, round => {
    open(round.theme);
    requestedLevel = round.level;
    hall.open = true;
    hall.querySelector('summary').focus();
  });
  function saved() {
    notice(status, t, book.mode);
    refresh();
  }
  const themesBar = element('div', root, null, 'kc-tools');
  const switches = themes.map((label, i) => button(themesBar, t(...label), () => open(i)));
  element('p', root, t('모든 모양, 빛깔, 무늬를 최소 개수로 채우세요. 전시할 그릇을 골라 지역 주문에서 빚고 돌아오세요. 이미 완성한 작품도 쓸 수 있습니다.',
    'Cover all shapes, glazes and patterns with as few pieces as possible. Pick the pieces here, then fire their local orders. Finished work counts too.'));
  const tags = element('div', root, null, 'kc-tags');
  const meter = element('strong', root);
  meter.setAttribute('role', 'status');
  const tools = element('div', root, null, 'kc-tools');
  const undo = button(tools, t('마지막 그릇 빼기', 'Remove last piece'), () => {
    line.pop();
    draw();
  });
  const hint = button(tools, t('한 자리 힌트', 'One slot hint'), () => {
    const state = game.inspect(line);
    if (state.remove) {
      report.textContent = t('뒤에서 빼야 할 개수 ', 'Remove from the end ') + state.remove;
      return;
    }
    filter = -1;
    draw(state.hint.key);
    report.textContent = t('추천 작품을 골라 두었습니다.', 'Suggested piece selected.');
  });
  const restore = button(tools, t('완성작으로 전시', 'Exhibit finished work'), () => {
    lines[current] = line = game.best.plan.slice();
    draw();
  });
  const report = element('output', root);
  const choice = element('div', root, null, 'kc-candidate');
  const menu = select(choice, [['', t('전시 후보', 'Exhibition candidates')]]);
  const detail = element('p', choice);
  const add = button(choice, t('전시대에 놓기', 'Place on stand'), () => {
    const piece = available.find(p => p.key === menu.value);
    if (!piece || line.length >= game.par) return;
    line.push(piece);
    draw();
  });
  const hall = element('details', root, null, 'kc-hall');
  element('summary', hall, t('시야 퍼즐 / 네 방향의 전시장', 'Sightline puzzle / Four views'));
  const stage = element('div', hall, null, 'kc-sightlines');
  let display, request = 0;
  hall.ontoggle = async () => {
    const ticket = ++request;
    if (!hall.open || hall.hidden) return;
    try {
      if (!display) {
        stage.textContent = t('전시대를 준비하는 중', 'Preparing the stands');
        const { studio } = await import('../sightlines/studio.js');
        if (ticket !== request || !hall.open || !hall.isConnected) return;
        stage.replaceChildren();
        display = studio(stage, t, book, saved);
      }
      display(current, line, requestedLevel);
      requestedLevel = undefined;
    } catch {
      display = null;
      stage.textContent = t('접었다 다시 열어 주세요.', 'Close and reopen to retry.');
    }
  };
  const stands = element('div', root, null, 'kc-stands');
  const poster = element('a', root, t('전시 그림 저장', 'Save exhibition image'));
  poster.download = 'moonware-show.png';
  let current = book.data.theme, game, line, available, filter = -1;
  const describe = piece => piece.labels.map(tag => t(...tag)).join(' / ');
  function choose() {
    const item = available.find(p => p.key === menu.value);
    detail.textContent = item ? name(item.row) + ' / ' + describe(item) : t('이 조건에 맞는 다른 작품이 없습니다.', 'No other pieces match this label.');
    add.disabled = !item;
  }
  menu.onchange = choose;
  function draw(preferred) {
    const state = game.inspect(line);
    book.commit();
    saved();
    report.textContent = '';
    tags.replaceChildren();
    game.labels.forEach((tag, i) => {
      const key = button(tags, (state.bits & (1 << i) ? '✓ ' : '') + t(...tag), () => {
        filter = filter === i ? -1 : i;
        draw();
        tags.children[i].focus();
      });
      key.setAttribute('aria-pressed', String(filter === i));
    });
    meter.textContent = t('전시대 ', 'Stands ') + line.length + '/' + game.par +
      (state.ready ? t(' / 전시 개막', ' / Show open') : state.complete ?
        t(' / 남은 주문 ', ' / Still to fire ') + line.filter(p => !p.ready).length :
        state.extra ? t(' / 자리 부족 ', ' / Short by ') + state.extra :
        t(' / 조건을 눌러 후보 좁히기', ' / Tap a label to filter'));
    undo.disabled = !line.length;
    hint.disabled = state.complete;
    restore.hidden = !!game.best.missing || state.ready;
    choice.hidden = line.length === game.par;
    available = game.pieces.filter(p => !line.includes(p) && (filter < 0 || (p.mask & (1 << filter))));
    menu.replaceChildren();
    for (const item of available) {
      element('option', menu, (item.ready ? '✓ ' : '') + t(...item.order.form.title) + ' / ' + name(item.row)).value = item.key;
    }
    if (preferred) menu.value = preferred;
    choose();
    hall.hidden = !state.complete;
    hall.open = false;
    stands.replaceChildren();
    poster.hidden = !state.ready;
    poster.removeAttribute('href');
    const sheet = document.createElement('canvas');
    if (state.ready) {
      sheet.width = 640 * Math.min(2, line.length);
      sheet.height = 460 * Math.ceil(line.length / 2);
      const ctx = sheet.getContext('2d');
      ctx.fillStyle = '#142735';
      ctx.fillRect(0, 0, sheet.width, sheet.height);
      ctx.fillStyle = '#ffe2ac';
      ctx.font = 'bold 42px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(t(...themes[current]), 960, sheet.height - 230, 590);
    }
    line.forEach((piece, i) => {
      const card = element('div', stands, null, 'kc-card');
      const { order, index } = piece;
      const image = element('canvas', card);
      vessel(image, order, order.form.shape, [0, 0, 0], order.glaze, 0);
      element('p', card, (piece.ready ? '✓ ' : '') + name(piece.row) + ' / ' + describe(piece));
      if (!piece.ready) button(card, t('이 주문 빚기', 'Shape this order'), () => visit(index, order.shift));
      if (state.ready) sheet.getContext('2d').drawImage(image, i % 2 * 640, Math.floor(i / 2) * 460, 640, 460);
    });
    if (state.ready) poster.href = sheet.toDataURL('image/png');
  }
  function open(id = current) {
    book.data.theme = current = id;
    requestedLevel = undefined;
    filter = -1;
    const collection = guilds.collection();
    game = showPlan(items, current, item => collection[item.index][item.order.shift]);
    line = lines[current] = lines[current].map(old => game.pieces.find(p => p.key === old.key));
    switches.forEach((key, i) => key.setAttribute('aria-pressed', String(i === id)));
    draw();
  }
  return open;
}
