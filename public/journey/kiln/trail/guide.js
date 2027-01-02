import { element, button, navigation } from '../../directory-controls.js';
import { notice } from '../journal/archive.js';
import { passport } from './passport.js';
import { near, range, count } from './survey.js';
import { plot } from './plot.js';

export function guide(root, t, name, rows, province, storage, options, dialog, parent, cabinet, visitGuest) {
  const atlas = passport(rows, province, storage);
  let home, selected = 0;
  const heading = element('strong', root);
  element('p', root, t(
    '거리 단서로 다음 장소를 하나로 좁힌 뒤 게임에서 90m 안으로 이동하세요. 박물관 목록에서 공방을 다시 열면 이어집니다. 거리는 게임 지도 직선거리로, 1m 단위로 올립니다.',
    'Narrow the clues to one stop. Approach within 90 m in the game and reopen the studio from the museum guide. Ranges are straight map distances rounded up to meters.'), 'kc-brief');
  const warning = element('small', root);
  const start = button(root, '', () => {
    if (atlas.open(home)) {
      selected = 0;
      draw();
    }
  });
  start.className = 'kc-trail-start';
  const bookmarks = element('details', root, null, 'kc-trips');
  element('summary', bookmarks, t('다른 출발지와 기록', 'Other departures and records'));
  const trips = element('div', bookmarks, null, 'kc-tools');
  const route = element('div', root, null, 'kc-route');
  const status = element('strong', route, null, 'kc-status');
  status.setAttribute('role', 'status');
  const badges = element('div', route, null, 'kc-triptych');
  const rewards = element('details', route, null, 'kc-rewards');
  const title = element('summary', rewards);
  element('small', rewards, t('퍼즐 진행은 공방을 닫으면 초기화됩니다. 완성 도안은 작품장에 저장하세요.',
    'Puzzles reset when the studio closes. Save finished designs to the shelf.'));
  const desk = element('div', rewards, null, 'kc-loom');
  let display, readingPrizes = false;
  rewards.ontoggle = async () => {
    if (!rewards.open || !atlas.page?.seals || readingPrizes) return;
    if (!display) {
      readingPrizes = true;
      try {
        const { prizes } = await import('./prize.js');
        if (!dialog.open || !rewards.open || !atlas.page?.seals) return;
        desk.replaceChildren();
        display = prizes(desk, t, name, cabinet(), visitGuest);
      } catch {
        desk.textContent = t('접었다 다시 열어 주세요.', 'Close and reopen to retry.');
        return;
      } finally {
        readingPrizes = false;
      }
    }
    display(atlas.route, atlas.page.seals);
  };
  const puzzle = element('div', route, null, 'kc-probes');
  const canvas = element('canvas', puzzle);
  canvas.setAttribute('role', 'img');
  const rule = element('p', puzzle, t('밝은 번호가 후보입니다. 금색 테두리의 기준점에서 원 안에 목적지가 있는지 물어보세요.',
    'Bright numbers are candidates. Ask whether the destination lies within the circle around the gold beacon.'));
  const label = element('label', puzzle, t('측정할 원', 'Range circle'));
  const menu = element('select', label);
  menu.onchange = () => {
    selected = Number(menu.value);
    preview();
  };
  const actions = element('div', puzzle, null, 'kc-tools kc-measure');
  const ask = button(actions, t('질문하기', 'Ask'), () => play(selected));
  const hint = button(actions, t('추천 원', 'Suggest circle'), () => {
    selected = current().reading.hint.index;
    menu.value = String(selected);
    preview();
    menu.focus();
  });
  const undo = button(actions, t('질문 취소', 'Undo'), () => play('undo'));
  const response = element('strong', puzzle, null, 'kc-status');
  response.setAttribute('aria-live', 'polite');
  const target = element('div', route, null, 'kc-destination kc-card');
  const details = element('details', puzzle);
  element('summary', details, t('거리표와 응답 기록', 'Distances and answers'));
  const table = element('div', details);
  const log = element('ol', details);
  const finish = element('p', route, null, 'kc-finale kc-brief');

  function play(action) {
    if (!atlas.play(action, options.position)) {
      draw();
      return;
    }
    selected = 0;
    draw();
    if (action === 'stamp' || !target.hidden) {
      status.tabIndex = -1;
      status.focus();
    }
  }

  function current() {
    const { page, route } = atlas;
    const leg = route.legs[page.seals];
    const reading = leg?.read(page.logs[page.seals]);
    return { leg, reading };
  }

  function preview() {
    const { leg, reading } = current();
    const ring = leg.rings[selected];
    const inside = reading.mask & ring.mask;
    ask.disabled = !inside || inside === reading.mask || atlas.mode === 'stale';
    hint.disabled = reading.solved;
    undo.disabled = !reading.log.length || atlas.mode === 'stale';
    rule.hidden = reading.solved;
    plot(canvas, leg, reading, selected, t);
    table.replaceChildren();
    leg.pins.forEach((pin, i) => {
      const item = element('div', table, null, 'kc-entry');
      const available = reading.mask & (1 << i);
      element('span', item, (available ? '○ ' : '× ') + (i + 1) + ' ' + name(pin));
      element('strong', item, ring.distances[i] + ' m');
    });
    const feedback = [];
    const last = reading.log.at(-1);
    if (last) feedback.push(answer(leg, last));
    if (!reading.solved) feedback.push(ask.disabled ? t('이 원은 후보를 나누지 못합니다.', 'This circle cannot split the candidates.') :
      t('안 ', 'Inside ') + count(inside) + t(' / 밖 ', ' / Outside ') + count(reading.mask & ~ring.mask));
    response.textContent = feedback.join(' / ');
  }

  function answer(leg, item) {
    const ring = leg.rings[item.id];
    return '#' + (leg.pins.indexOf(ring.row) + 1) + ' / ' + ring.radius + ' m ' +
      (item.inside ? t('안', 'inside') : t('밖', 'outside')) + ' / ' + count(item.before) + ' → ' + count(item.after);
  }

  function arrival(leg) {
    const pin = leg.pins[leg.target];
    target.replaceChildren();
    element('strong', target, '#' + (leg.target + 1) + ' ' + name(pin));
    if (Number.isFinite(options.position?.x) && Number.isFinite(options.position?.z)) {
      element('p', target, t('현재 거리 ', 'Current distance ') + range(pin, options.position) + ' m');
    }
    if (near(pin, options.position)) {
      const stamp = button(target, t('현장 도장 받기', 'Collect stamp'), () => play('stamp'));
      stamp.disabled = atlas.mode === 'stale';
      return;
    }
    if (atlas.mode !== 'saved') {
      element('p', target, t('공방을 닫으면 기록을 잃을 수 있어 이동이 잠겨 있습니다.',
        'Travel is paused because closing the studio could lose this trip.'));
      return;
    }
    const wrap = go => go && ((...args) => {
      if (!parent.open) return;
      parent.close();
      go(...args);
    });
    navigation(dialog, target, pin, name(pin), { mark: wrap(options.mark), travel: wrap(options.travel) });
  }

  function draw() {
    heading.textContent = t('도공의 길 / ', 'Potter trail / ') + name(atlas.route?.home ?? home);
    start.hidden = home === atlas.route?.home;
    start.disabled = atlas.mode === 'stale';
    start.textContent = name(home) + t('에서 시작 또는 이어가기', ' / Start or resume here');
    notice(warning, t, atlas.mode);
    bookmarks.hidden = atlas.visits.length < 2;
    trips.replaceChildren();
    for (const entry of atlas.visits) {
      const key = button(trips, name(entry.row) + ' ' + entry.seals + '/3', () => {
        atlas.open(entry.row);
        selected = 0;
        bookmarks.open = false;
        draw();
      });
      key.disabled = entry.row === atlas.route.home || atlas.mode === 'stale';
    }
    route.hidden = !atlas.route;
    if (!atlas.route) return;
    const { leg, reading } = current();
    const { seals, logs } = atlas.page;
    rewards.hidden = !seals;
    if (!seals) rewards.open = false;
    title.textContent = t('도장 보상 / 상감 잇기 ', 'Seal rewards / Thread the inlay ') + seals + '/3';
    if (seals && rewards.open) display?.(atlas.route, seals);
    const questions = logs.flat().length;
    status.textContent = t('답사 도장 ', 'Trail stamps ') + seals + '/3 / ' + t('질문 ', 'Questions ') + questions;
    badges.replaceChildren();
    for (const [id, stage] of atlas.route.legs.entries()) {
      const card = element('div', badges, null, 'kc-card');
      element('strong', card, id < seals ? '✓ ' + name(stage.pins[stage.target]) : (id + 1) + ' / ?');
    }
    finish.hidden = !!leg;
    puzzle.hidden = !leg;
    target.hidden = !reading?.solved;
    if (!leg) {
      const length = atlas.route.legs.reduce((sum, step) => sum + range(step.origin, step.pins[step.target]), 0);
      finish.textContent = t('세 도장이 모였습니다. 구간별 직선거리 합계 ', 'Three stamps collected. Combined direct distance ') +
        (length / 1000).toFixed(2) + ' km';
      return;
    }
    status.textContent += t(' / 최악의 경우 남은 추천 질문 ', ' / At most this many suggested questions left ') + reading.hint.steps;
    menu.replaceChildren();
    leg.rings.forEach((ring, i) => {
      element('option', menu, '#' + (leg.pins.indexOf(ring.row) + 1) + ' ' + name(ring.row) +
        ' / ' + ring.radius + ' m').value = String(i);
    });
    if (!leg.rings[selected]) selected = 0;
    menu.value = String(selected);
    log.replaceChildren();
    for (const item of reading.log) element('li', log, answer(leg, item));
    preview();
    if (reading.solved) arrival(leg);
    else target.replaceChildren();
  }

  return selectedRow => {
    home = selectedRow;
    draw();
  };
}
