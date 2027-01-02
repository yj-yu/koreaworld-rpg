import { element, button, select } from '../directory-controls.js';
import { lookup } from './venues.js';
import { festivals, roles, festivalById } from './festival-stories.js';
import { editFestival, carryCut } from './festival-archive.js';
import { nextShots, festivalTicket, openFestival } from './festival-cut.js';
import { festivalPlanner, shotTitle } from './festival-planner.js';
import { festivalViewer } from './festival-viewer.js';

export function screeningRoom(parent, t, archive, signal) {
  const root = element('details', parent, null, 'st-screenings');
  const header = element('summary', root);
  element('small', root, t('순회 장부에서 장면을 시간 순으로 고릅니다. 기간 안에 끝내고 특별 조건까지 맞추면 별 세 개입니다. 편집에는 순회일이 들지 않습니다.',
    'Cut scenes from your tour in chronological order. Meet the span and bonus goals for three stars. Editing spends no tour days.'));
  const picker = select(root, festivals.map(call => [call.id, t(...call.title)]));
  picker.setAttribute('aria-label', t('상영 초청작 선택', 'Choose an invitation'));
  picker.onchange = () => choose(picker.value);
  const note = element('p', root);
  const goals = element('div', root, null, 'st-deck');
  const list = element('div', root, null, 'st-record st-festival-steps');
  const status = element('output', root);
  const controls = element('div', root, null, 'st-tools');
  const undo = button(controls, t('편집 한 번 취소', 'Undo cut'), () => { doc.undo(); draw(); });
  const redo = button(controls, t('편집 다시 적용', 'Redo cut'), () => { doc.redo(); draw(); });
  const clear = button(controls, t('선택한 장면 비우기', 'Clear selected scenes'), () => { doc.set([]); draw(); });
  const choices = element('div', root, null, 'st-deck st-film-choices');
  const guide = festivalPlanner(root, t, () => doc, choose, draw);
  const premiere = button(root, t('완성작 상영과 기록', 'Screen and record this cut'), () => {
    const code = festivalTicket(state, doc.call.id, doc.chosen);
    if (!code) return;
    const added = archive.collect(state, doc.call.id, doc.chosen);
    result.textContent = added ? t('새 기록을 보관했습니다.', 'New record added.') :
      t('기존 최고 기록을 유지합니다.', 'Previous best retained.');
    library();
    play(code);
  });
  premiere.className = 'st-screen-now';
  const result = element('output', root);
  const shelf = element('details', root, null, 'st-festival-library');
  const shelfTitle = element('summary', shelf);
  element('small', shelf, t('별이 많고, 선택 장면의 관객 합계가 크고, 기간이 짧고, 시작이 빠른 순으로 보관합니다.',
    'Records favour more stars, more guests, a shorter span, then an earlier start.'));
  const records = element('div', shelf, null, 'st-deck');
  const lock = element('small', root);
  const exchange = element('details', root, null, 'st-festival-import');
  element('summary', exchange, t('다른 극단의 초청작 보기', 'Watch a visiting company'));
  const input = element('textarea', exchange);
  input.placeholder = t('초청작 관람 코드 입력', 'Enter a screening code');
  input.setAttribute('aria-label', input.placeholder);
  input.maxLength = 38100;
  const check = element('output', exchange);
  const preview = button(exchange, t('순회표 검증 후 관람', 'Verify tour and watch'), () => {
    const code = input.value.trim();
    check.textContent = play(code) ? t('관람 전용입니다.', 'Viewing only.') :
      t('순회표 또는 장면 순서가 맞지 않습니다.', 'Tour or scene order is invalid.');
  });
  preview.disabled = true;
  input.oninput = () => { preview.disabled = !input.value.trim(); check.textContent = ''; };
  const viewer = festivalViewer(root, t, signal);
  let state, doc;
  const edits = new Map();

  function play(code) {
    const entry = openFestival(code);
    if (!entry) return false;
    viewer.load(entry, code);
    return true;
  }
  function choose(id) {
    picker.value = id;
    const call = festivalById.get(id);
    if (!edits.has(id)) edits.set(id, editFestival(state, call));
    doc = edits.get(id);
    draw();
  }
  function library() {
    header.textContent = t('순회 초청 상영회 ', 'Tour film festival ') + archive.count + '/' + festivals.length;
    shelfTitle.textContent = t('보관한 초청작 ', 'Recorded screenings ') + archive.count;
    shelf.hidden = !archive.count;
    lock.textContent = archive.conflict ? t('기존 상영 기록을 보호했습니다. 새 작품의 관람 코드를 따로 보관하세요.',
      'Existing film archive protected. Keep a copy of your new screening code.') :
      archive.locked ? t('이번 상영작은 창을 닫으면 사라집니다.', 'New screenings stay in this window only.') : '';
    if (!shelf.open) return;
    records.replaceChildren();
    for (const call of festivals) {
      const code = archive.read(call.id);
      if (!code) continue;
      const film = openFestival(code);
      const card = element('div', records, null, 'st-record');
      element('strong', card, t(...call.title) + ' ' + '★'.repeat(film.review.stars));
      element('small', card, [...film.review.places].map(id => t(...lookup.get(id).city)).join(' / '));
      button(card, t('이 작품 다시 보기', 'Replay this film'), () => play(code));
    }
  }
  function draw() {
    const { call, clips, chosen, report } = doc;
    note.textContent = t(...call.note);
    result.textContent = '';
    undo.disabled = !doc.canUndo;
    redo.disabled = !doc.canRedo;
    clear.disabled = !chosen.length;
    premiere.disabled = !report.complete;
    goals.replaceChildren();
    function goal(met, text) {
      element('span', goals, (met ? '✓ ' : '○ ') + text);
    }
    goal(!report.missing, t('도시 수 ', 'Towns ') + report.places.size + '/' + call.cities);
    goal(report.complete && report.compact, t('첫 장면부터 마지막까지 ', 'First through last day ') + report.span + '/' + call.span);
    goal(report.award, t('특별 조건 ', 'Bonus ') + t(...roles[call.bonus]));
    list.replaceChildren();
    call.parts.forEach((part, i) => {
      const card = element('div', list, null, 'st-tools');
      const selected = clips[chosen[i]];
      element('strong', card, (i + 1) + '. ' + t(...roles[part]));
      if (selected) button(card, shotTitle(t, selected) + ' ×', () => {
        doc.trim(i);
        draw();
      }).title = t('이 장면부터 뒤를 비웁니다.', 'Clear this and subsequent scenes.');
    });
    choices.replaceChildren();
    const options = nextShots(call, clips, chosen);
    if (report.complete) {
      status.textContent = '★'.repeat(report.stars) + ' / ' + t(...call.endings[report.stars - 1]);
    } else if (report.full) {
      status.textContent = t('도시 수가 부족합니다. 장면을 바꾸세요.', 'Too few towns. Change a scene.');
    } else if (!options.length) {
      status.textContent = t('다음 장면이 없습니다. 순회를 이어 가거나 앞 장면을 바꾸세요.',
        'No matching shot yet. Continue the tour or change an earlier scene.');
    } else {
      status.textContent = t('추가할 장면을 고르세요.', 'Choose the next scene.');
      for (const clip of options) button(choices, shotTitle(t, clip), () => {
        doc.insert(clip.index);
        draw();
      });
    }
    guide();
  }
  shelf.ontoggle = library;
  root.ontoggle = () => {
    if (root.open && state) choose(picker.value);
    else viewer.stop();
  };
  library();
  return {
    stop: viewer.stop,
    refresh(next) {
      if (state !== next) {
        for (const [id, edit] of edits) {
          const replacement = editFestival(next, edit.call);
          replacement.set(carryCut(state, next, edit.chosen));
          edits.set(id, replacement);
        }
        state = next;
      }
      if (root.open) choose(picker.value);
    },
  };
}
