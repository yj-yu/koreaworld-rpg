import { button, element, select } from '../directory-controls.js';
import { festival, galas, restoreGala } from './gala.js';
import { lanterns } from './lanterns.js';
import { plotGrid, describe } from './beams.js';
import { hues, location } from './optics.js';
import { lookup } from './venues.js';

const key = 'koop.shadow.gala.v1';
export function libraryOfLights(storage) {
  const current = new Map(), best = new Map();
  let raw, locked = false;
  try {
    raw = storage.getItem(key);
    if (raw !== null) {
      if (typeof raw !== 'string' || raw.length > 5000) locked = true;
      else {
        const seen = raw.split('|');
        if (seen.length > galas.length * 2) locked = true;
        else for (const entry of seen) {
          const valid = restoreGala(entry.slice(1));
          const shelf = entry[0] === 'P' ? current : best;
          if (!valid || (entry[0] !== 'P' && (entry[0] !== 'B' || !valid.stats.complete)) ||
              shelf.has(valid.call.id)) {
            locked = true;
            break;
          }
          shelf.set(valid.call.id, valid);
        }
      }
    }
  } catch {
    locked = true;
  }
  if (locked) {
    current.clear();
    best.clear();
  }
  function save(run) {
    const id = run.call.id;
    current.set(id, run);
    const prior = best.get(id);
    if (run.stats.complete && (!prior || prior.stats.turns > run.stats.turns)) {
      best.set(id, restoreGala(run.code));
    }
    if (locked) return;
    try {
      if (storage.getItem(key) !== raw) {
        locked = true;
        return;
      }
      const text = [...Array.from(current.values(), item => 'P' + item.code),
        ...Array.from(best.values(), item => 'B' + item.code)].join('|');
      storage.setItem(key, text);
      raw = text;
    } catch {
      locked = true;
    }
  }
  return {
    save,
    get locked() { return locked; },
    get winners() { return Array.from(best.values(), run => ({ call: run.call, code: run.code, stars: run.stats.stars })); },
    resume(id) { return current.get(id) || festival(id); },
  };
}

export function festivals(parent, t, records) {
  const panel = element('details', parent, null, 'st-festival');
  const summary = element('summary', panel);
  const choose = select(panel, galas.map(call => [call.id, t(...lookup.get(call.home).city) + ' / ' + t(...call.title)]));
  choose.setAttribute('aria-label', t('연속 조명 공연', 'Lighting festival'));
  const story = element('p', panel);
  element('small', panel, t('각 무대의 모든 창을 맞춘 뒤 확정하세요. 남은 조작 횟수로 다음 막을 이어갑니다. 완주하면 순회 일정에서 공연할 수 있습니다.',
    'Match every window and confirm each act. Spare turns carry over. Complete the festival to put it on tour.'));
  const title = element('strong', panel);
  const progress = element('output', panel);
  const hint = element('span', panel, null, 'st-audience');
  const work = element('div', panel, null, 'st-record');
  const paint = plotGrid(work, t, at => {
    if (!run.game?.rotate(at)) return;
    render(describe(t, run.game.plan.board[at], run.game.state), at);
  });
  const meters = element('div', work);
  const tools = element('div', work, null, 'st-tools');
  const undo = button(tools, t('한 수 전', 'Undo turn'), () => {
    run.game.seek(run.game.report.turns - 1);
    render();
  });
  const suggest = button(tools, t('빛길 힌트', 'Ray hint'), () => {
    const at = run.game.hint();
    if (at == null) return;
    render(describe(t, run.game.plan.board[at], run.game.state), at);
  });
  button(tools, t('이 막 다시', 'Reset act'), () => {
    run.restart();
    render();
  });
  const take = button(work, t('이 막 확정', 'Confirm act'), () => {
    if (run.take()) render();
  });
  const previous = button(panel, t('앞 막으로 돌아가기', 'Reopen previous act'), () => {
    if (run.rewind()) render();
  });
  const ledger = element('div', panel, null, 'st-deck');
  const share = element('details', panel);
  element('summary', share, t('공연표 내보내기와 이어하기', 'Export and resume festival'));
  const output = element('textarea', share);
  output.readOnly = true;
  output.onfocus = () => output.select();
  output.setAttribute('aria-label', t('현재 공연표', 'Current festival'));
  const input = element('textarea', share);
  input.maxLength = 500;
  input.setAttribute('aria-label', t('이어 할 공연표', 'Resume code'));
  const status = element('output', share);
  button(share, t('공연표 확인', 'Check festival'), () => {
    const candidate = restoreGala(input.value.trim());
    pending = candidate;
    apply.hidden = !candidate;
    status.textContent = candidate ? t(...candidate.call.title) + ' / ' + candidate.index +
      t('막 완료. 이 공연의 진행을 교체합니다.', ' acts done. Replaces this festival’s current progress.') :
      t('잘못된 공연표입니다.', 'Invalid festival code.');
  });
  const apply = button(share, t('불러오기', 'Load'), () => {
    if (!pending) return;
    run = pending;
    choose.value = run.call.id;
    render();
  });
  const warning = element('small', panel);
  let run, pending;
  const cancel = () => {
    pending = null;
    apply.hidden = true;
    status.textContent = '';
  };
  input.oninput = cancel;
  function count() {
    summary.textContent = t('연속 조명 공연 ', 'Lighting festivals ') + records.winners.length + ' / ' + galas.length;
  }
  function render(message = '', focus = -1, save = true) {
    cancel();
    if (save) records.save(run);
    count();
    const { call, stats, game } = run;
    story.textContent = t(...call.note);
    title.textContent = stats.complete ? '★'.repeat(stats.stars) + ' ' + t(...call.title) :
      (run.index + 1) + ' / ' + call.order.length + '   ' + t(...lanterns[call.order[run.index]].title);
    progress.textContent = t('조작 ', 'Turns ') + stats.turns + ' / ' + run.limit +
      t(' / 남은 최소 조작 ', ' / Minimum left ') + stats.remaining +
      t(' / 여유 ', ' / Spare ') + stats.slack;
    hint.textContent = stats.slack < 0 ? t('남은 횟수가 부족합니다. 되돌리거나 앞 막을 다시 해 보세요.',
      'Not enough turns. Undo a move or revisit a previous act.') : message;
    work.hidden = !game;
    if (game) {
      const beam = game.report;
      paint(game, beam, Infinity, focus);
      take.disabled = !beam.complete || stats.slack < 0;
      undo.disabled = !beam.turns;
      suggest.disabled = game.hint() == null;
      meters.replaceChildren();
      for (const at of [...game.plan.windows, ...game.plan.guarded]) {
        const actual = beam.masks[at], target = game.plan.board[at].mask;
        element('small', meters, (actual === target ? '✓ ' : '○ ') +
          location(at) + ' ' + t(...hues[actual]) + ' → ' + t(...hues[target]) + '  ');
      }
    }
    previous.disabled = !run.index;
    output.value = run.code;
    ledger.replaceChildren();
    run.receipts.forEach((row, i) => {
      const name = t(...lanterns[call.order[i]].title);
      element('span', ledger, name + ' / ' + row.moves.length + '   ' + '★'.repeat(row.stars));
    });
    warning.textContent = records.locked ? t('기록을 직접 복사해 주세요. 이 창에서는 자동 저장이 중단되었습니다.',
      'Copy your code. Autosave has stopped in this window.') : '';
  }
  function open() {
    if (!panel.open) return;
    run = records.resume(choose.value);
    render('', -1, false);
  }
  choose.onchange = panel.ontoggle = open;
  count();
}
