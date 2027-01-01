import {
  activities, railMode, itinerary, directory, search, extend, routeCode, readRoute, capacity,
} from './directory.js';

const shelf = itinerary();
const labels = new Map(activities.map(([id, ko, en]) => [id, [ko, en]]));
const itemsPerPage = 8;
let previous;
export function noteMission(mode, index) {
  shelf.visit(mode + '/' + index);
}

export function activityRail({ main, header, add, tr, mode, ports, signal, go, dialog }) {
  const active = railMode(mode);
  if (active !== previous) shelf.visit(active);
  previous = active;
  const tabName = key => tr(...labels.get(key));
  const more = add(header, 'button', tr('찾기', 'Find'));
  more.type = 'button';
  more.dataset.key = 'findActivity';
  more.setAttribute('aria-haspopup', 'dialog');
  more.setAttribute('aria-label', tr('활동과 임무 찾기', 'Find activities and missions'));
  const strip = add(main, 'nav', null, 'si-rail');
  strip.setAttribute('aria-label', tr('활동 전환', 'Switch activity'));
  const buttons = [];
  let sheet;
  function center(b) {
    if (!b?.isConnected) return;
    const rect = b.getBoundingClientRect(), rail = strip.getBoundingClientRect();
    strip.scrollLeft += rect.left - rail.left - (rail.width - rect.width) / 2;
  }
  for (const [id] of activities) {
    const b = add(strip, 'button', tabName(id));
    b.type = 'button';
    b.dataset.key = id;
    b.setAttribute('aria-pressed', String(id === active));
    b.tabIndex = id === active ? 0 : -1;
    b.onclick = () => {
      if (id !== mode) go(id);
      else center(b);
    };
    b.onkeydown = e => {
      const i = buttons.indexOf(b);
      const target = { ArrowRight: (i + 1) % buttons.length, ArrowLeft: (i + buttons.length - 1) % buttons.length,
        Home: 0, End: buttons.length - 1 }[e.key];
      if (!Number.isInteger(target)) return;
      e.preventDefault();
      const next = buttons[target];
      buttons.forEach(k => { k.tabIndex = k === next ? 0 : -1; });
      next.focus({ preventScroll: true });
      center(next);
    };
    buttons.push(b);
  }
  const align = () => center(buttons.find(b => b.tabIndex === 0));
  if (dialog.open) align();
  else requestAnimationFrame(align);
  if (typeof ResizeObserver !== 'undefined') {
    const observer = new ResizeObserver(align);
    observer.observe(strip);
    signal.addEventListener('abort', () => observer.disconnect(), { once: true });
  }
  const open = () => {
    if (sheet?.open || signal.aborted) return;
    dialog.dispatchEvent(new Event("si-directory"));
    sheet = chooser({ add, tr, ports, tabName, mode, go, more });
  };
  more.onclick = open;
  dialog.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !e.isComposing) {
      e.preventDefault();
      open();
    }
  }, { signal });
  signal.addEventListener('abort', () => { sheet?.close(); sheet?.remove(); }, { once: true });
}

function chooser({ add, tr, ports, tabName, mode, go, more }) {
  const rows = directory(ports);
  const sheet = add(document.body, 'dialog', null, 'si-notebook si-chooser');
  sheet.setAttribute('aria-label', tr('수첩 목차', 'Notebook directory'));
  sheet.addEventListener('keydown', e => e.stopPropagation());
  sheet.addEventListener('close', () => {
    sheet.remove();
    if (more.isConnected) more.focus({ preventScroll: true });
    globalThis.__i18n?.releaseDetached?.();
  }, { once: true });
  const body = add(sheet, 'main');
  const head = add(body, 'header');
  add(head, 'h2', tr('수첩 목차', 'Notebook directory'));
  let section = 'all', page = 0, pending = null;
  const control = (el, key, label, run, disabled = false) => {
    const b = add(el, 'button', label);
    b.dataset.key = 'find-' + key;
    b.type = 'button';
    b.disabled = disabled;
    b.onclick = run;
    return b;
  };
  const pressed = (b, on) => b.setAttribute('aria-pressed', String(on));
  control(head, 'close', tr('돌아가기', 'Back'), () => sheet.close());
  if (mode === 'block') add(body, 'p', tr('온라인 숨바꼭질 시간은 목차를 보는 동안에도 흐릅니다.', 'Online hide-and-seek continues while you browse.'));
  const field = add(body, 'input');
  field.type = 'search';
  field.maxLength = 80;
  field.dataset.key = 'find-query';
  field.placeholder = tr('활동, 임무, 초성, 장 번호 (#3)', 'Activity, mission or chapter (#3)');
  field.setAttribute('aria-label', tr('수첩 검색', 'Search notebook'));
  const filter = add(body, 'nav');
  const options = [
    ['all', '전체', 'All'], ['activities', '활동', 'Activities'], ['missions', '임무', 'Missions'],
    ['active', '진행 중', 'In progress'], ['done', '완료', 'Done'], ['recent', '최근', 'Recent'],
    ['starred', '즐겨찾기', 'Starred'], ['route', '내 코스', 'My route'],
  ];
  const filters = options.map(([id, ko, en]) => control(filter, id, tr(ko, en), () => {
    section = id;
    field.value = '';
    pending = null;
    page = 0;
    draw();
  }));
  const route = add(body, 'div');
  const status = add(body, 'small');
  status.dataset.key = 'find-status';
  status.setAttribute('role', 'status');
  const results = add(body, 'div');
  const paging = add(body, 'nav');
  const stateNames = { new: tr('미시작', 'New'), started: tr('진행 중', 'Started'), done: tr('완료', 'Done') };
  const keyOf = e => e.key.replace('/', '-');
  const open = e => {
    sheet.close();
    if (e.state || e.mode !== mode) go(e.mode, e.index);
  };
  function manage() {
    route.replaceChildren();
    const progress = shelf.progress(rows);
    if (section !== 'route' && section !== 'all') return;
    if (section !== 'route' && !progress.items.length) return;
    const box = add(route, 'article');
    add(box, 'strong', tr('내 코스 ', 'My route ') + progress.done + '/' + progress.items.length);
    if (progress.next) control(box, 'continue', tr('다음 임무  ', 'Continue  ') + tr(...progress.next.title),
      () => open(progress.next)).className = 'go';
    if (section !== 'route') return;
    add(box, 'small', tr('기본 임무 8개까지 담습니다. 추천은 기존 순서를 유지하고 남은 자리를 채웁니다.',
      'Up to eight missions. Suggestions keep your order and fill free spaces.'));
    const bar = add(box, 'nav');
    control(bar, 'fill', tr('추천 채우기', 'Fill route'), () => {
      shelf.replace(extend(rows, shelf.route));
      page = 0;
      draw('fill');
    }, shelf.route.length === capacity || !rows.some(e => e.state && e.state !== 'done' && !shelf.route.includes(e.key)));
    control(bar, 'undo', tr('되돌리기', 'Undo'), () => { shelf.undo(); draw('undo'); }, !shelf.canUndo);
    control(bar, 'clear', tr('비우기', 'Clear'), () => { shelf.replace([]); draw('clear'); }, !shelf.route.length);
    const details = add(box, 'details');
    add(details, 'summary', tr('코스 순서 내보내기와 불러오기', 'Export or import route order'));
    add(details, 'small', tr('코드에는 임무 순서만 담깁니다. 진행 기록을 보관하려면 기록 옮기기를 이용하세요.',
      'Codes contain only the order. Use Transfer for progress.'));
    const input = add(details, 'input');
    input.dataset.key = 'find-code';
    input.value = routeCode(shelf.route) || '';
    input.placeholder = 'WALK1-';
    input.maxLength = 128;
    input.spellcheck = false;
    input.setAttribute('aria-label', tr('코스 코드', 'Route code'));
    const preview = add(details, 'div');
    control(details, 'preview', tr('미리 보기', 'Preview'), () => {
      preview.replaceChildren();
      const next = readRoute(input.value.trim());
      if (!next) {
        add(preview, 'p', tr('코드를 확인하세요.', 'Check the code.'), 'warn');
        return;
      }
      next.forEach((id, i) => {
        const e = rows.find(row => row.key === id);
        add(preview, 'small', (i + 1) + '. ' + tabName(e.mode) + ' / ' + tr(...e.title));
      });
      control(preview, 'apply', tr('내 코스 교체', 'Replace my route'), () => {
        shelf.replace(next);
        field.value = '';
        page = 0;
        draw();
      });
    });
    input.oninput = () => preview.replaceChildren();
  }
  function draw(focusKey) {
    filters.forEach((b, i) => pressed(b, options[i][0] === section));
    manage();
    results.replaceChildren();
    paging.replaceChildren();
    const matches = search(rows, section, field.value, shelf);
    const pages = Math.max(1, Math.ceil(matches.length / itemsPerPage));
    page = Math.min(page, pages - 1);
    status.textContent = matches.length + tr('개 결과', ' results') + ' / ' + (page + 1) + ' / ' + pages;
    const list = matches.slice(page * itemsPerPage, (page + 1) * itemsPerPage);
    pending = list[0];
    if (!matches.length) {
      add(results, 'p', !field.value && section === 'route' ?
        tr('임무에서 + 단추로 코스를 시작하세요.', 'Start a route with + under Missions.') :
        tr('일치하는 항목이 없습니다.', 'No matches.'));
    }
    for (const e of list) {
      const key = keyOf(e);
      const box = add(results, 'section', null, 'si-choice');
      const name = tr(...e.title);
      const launch = control(box, 'open-' + key, name, () => open(e));
      launch.className = 'si-launch';
      const pos = shelf.route.indexOf(e.key);
      const subtitle = e.state ? tabName(e.mode) + ' / #' + (e.chapter + 1) + ' / ' + stateNames[e.state] :
        tr(...e.tags);
      add(launch, 'small', (pos < 0 ? '' : (pos + 1) + '. ') + subtitle);
      const fav = shelf.starred.includes(e.key);
      const star = control(box, 'star-' + key, fav ? '★' : '☆', () => {
        shelf.star(e.key);
        draw('star-' + key);
      });
      pressed(star, fav);
      star.setAttribute('aria-label', tr('즐겨찾기 ', 'Star ') + name);
      if (e.state) {
        const toggle = control(box, 'pick-' + key, pos < 0 ? '+' : '−', () => {
          shelf.toggle(e.key);
          draw('pick-' + key);
        }, pos < 0 && shelf.route.length === capacity);
        toggle.setAttribute('aria-label', (pos < 0 ? tr('코스 추가 ', 'Add to route ') : tr('코스 제외 ', 'Remove from route ')) + name);
      }
      if (section === 'route') {
        for (const [delta, id, glyph] of [[-1, 'up', '↑'], [1, 'down', '↓']]) {
          const move = control(box, id + '-' + key, glyph, () => {
            shelf.shift(e.key, delta);
            draw(id + '-' + key);
          }, pos + delta < 0 || pos + delta >= shelf.route.length || !!field.value);
          move.setAttribute('aria-label', (delta < 0 ? tr('위로 ', 'Up ') : tr('아래로 ', 'Down ')) + name);
        }
      }
    }
    if (pages > 1) {
      for (const [delta, key, text] of [[-1, 'prev', tr('이전', 'Previous')], [1, 'next', tr('다음', 'Next')]]) {
        control(paging, key, text, () => {
          page += delta;
          draw();
          results.querySelector('button')?.focus();
        }, page + delta < 0 || page + delta >= pages);
      }
    }
    if (focusKey) {
      const target = body.querySelector('[data-key="find-' + focusKey + '"]:enabled');
      (target || results.querySelector('button') || field).focus({ preventScroll: true });
    }
  }
  field.oninput = () => { page = 0; draw(); };
  field.onkeydown = e => {
    if (e.isComposing) return;
    if (e.key === 'Enter' && pending) {
      e.preventDefault();
      open(pending);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      results.querySelector('button')?.focus();
    }
  };
  add(body, 'small', tr('최근 활동, 즐겨찾기와 코스는 이 탭에서만 유지됩니다.',
    'Recent activities, stars and routes stay in this tab.'));
  draw();
  sheet.showModal();
  field.focus();
  return sheet;
}
