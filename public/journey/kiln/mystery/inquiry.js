import { element, button } from '../../directory-controls.js';
import { notice } from '../journal/archive.js';
import { cases } from './cases.js';
import { investigate, reason, recommend } from './deduce.js';
import { folder, notebook, revise, verdict } from './notes.js';
import { theatre } from './theatre.js';

export function inquiry(root, t, shelf, book) {
  const archive = shelf(book, 'cases', notebook);
  const data = archive.data;
  const tabs = element('div', root, null, 'kc-tools kc-files');
  const keys = cases.map((story, id) => button(tabs, t(...story.title), () => {
    data.mode = id;
    open();
  }));
  const intro = element('p', root, null, 'kc-brief');
  const stage = element('canvas', root);
  stage.setAttribute('role', 'img');
  const summary = element('strong', root, null, 'kc-status');
  summary.setAttribute('role', 'status');
  const instructions = element('p', root, t(
    '증언으로 가능한 배치를 하나로 좁히고, 각 색과 무늬를 한 번씩 배정하세요. 이미 쓴 항목을 고르면 서로 바뀝니다.',
    'Interview witnesses until one arrangement remains. Assign each color and motif once. Picking a used item swaps the two.'));
  const stand = element('div', root, null, 'kc-tools kc-interview');
  const people = [0, 1, 2].map(id => button(stand, '', () => {
    const selected = unread(id)[0];
    if (selected !== undefined) act({ type: 'hear', value: selected });
  }));
  const testimony = element('div', root, null, 'kc-card kc-quote');
  testimony.setAttribute('aria-live', 'polite');
  const review = element('details', root, null, 'kc-evidence');
  element('summary', review, t('지금까지 들은 증언', 'Witness log'));
  const log = element('div', review);
  const table = element('div', root, null, 'kc-attribution');
  const actions = element('div', root, null, 'kc-tools kc-inquiry');
  const submit = button(actions, t('결론 제출', 'Submit findings'), conclude);
  const suggest = button(actions, t('다음 질문 추천', 'Suggest a question'), hint);
  const ending = element('div', root, null, 'kc-ending kc-brief');
  const result = element('div', root, null, 'kc-proof');
  result.setAttribute('role', 'status');
  const restart = element('details', root);
  element('summary', restart, t('이 사건을 처음부터', 'Restart this case'));
  button(restart, t('이 사건의 메모와 결론 지우기', 'Erase this case and its ending'), () => {
    act({ type: 'restart' });
    restart.open = false;
    keys[data.mode].focus();
  });
  const storage = element('small', root);
  let file, page, grid;

  function statement(clue) {
    if (clue.type === 'either') {
      return t('다음 중 하나만 맞아요. ', 'Exactly one is true. ') +
        '① ' + statement(clue.a) + ' ② ' + statement(clue.b);
    }
    const name = ([col, i]) => t(...file.labels[col][i]);
    return name(clue.a) + ' / ' + name(clue.b) + (clue.type === 'pair' ?
      t(' / 한 그릇입니다.', ' / same piece.') : t(' / 다른 그릇입니다.', ' / different pieces.'));
  }

  function unread(person) {
    return file.leads.map((_, i) => i).filter(i => i % 3 === person && !page.heard.includes(i));
  }

  function hint() {
    const id = recommend(file, page.heard);
    if (id === null) return;
    const key = people[id % 3];
    const questions = unread(id % 3).indexOf(id) + 1;
    result.textContent = key.textContent + t(' / 앞으로 들을 증언 중 ', ' / Upcoming lead ') +
      questions + t('번째가 후보를 줄입니다.', ' narrows the possibilities.');
    key.focus();
  }

  function explain(column, person) {
    const forced = reason(file, page.heard, column, person);
    if (!forced) {
      result.textContent = t('아직 여러 답이 가능합니다. 증언을 더 들어 보세요.',
        'Several answers still fit. Ask for more evidence.');
      return;
    }
    const lines = forced.proof.map(id => '#' + (page.heard.indexOf(id) + 1));
    result.textContent = t(...file.story.names[person]) + ' / ' + t(...file.labels[column + 1][forced.value]) +
      t(' 근거 ', ' follows from ') + lines.join(', ');
    for (const id of forced.proof) element('p', result, statement(file.leads[id]));
  }

  function conclude() {
    const { status, conflict } = verdict(file, page);
    if (status === 'solved') {
      act({ type: 'file' });
      ending.tabIndex = -1;
      ending.focus();
    } else if (status === 'conflict') {
      result.textContent = t('다음 증언과 맞지 않습니다. ', 'Contradicts testimony ') +
        '#' + (page.heard.indexOf(conflict) + 1) + ' ' + statement(file.leads[conflict]);
    } else {
      result.textContent = status === 'missing' ? t('빈칸을 채워 주세요.', 'Fill in the missing fields.') :
        t('모순은 없지만 다른 배치도 가능합니다.', 'This fits, but so do other arrangements.');
    }
  }

  function act(action) {
    const next = revise(file, page, action);
    if (!next) return;
    page = data.pages[data.mode] = next;
    draw();
    if (action.type === 'hear' && people[action.value % 3].disabled) {
      (people.find(key => !key.disabled) ?? grid[0][0].picker).focus();
    }
  }

  function draw() {
    const { remaining, trail } = investigate(file, page.heard);
    const solved = page.closed;
    keys.forEach((key, i) => {
      key.textContent = (data.pages[i].closed ? '✓ ' : '') + t(...cases[i].title);
      key.setAttribute('aria-pressed', String(i === data.mode));
    });
    summary.textContent = t('후보 ', 'Possibilities ') + remaining.length + t(' / 증언 ', ' / Leads ') +
      trail.length + '/' + file.leads.length;
    instructions.hidden = stand.hidden = actions.hidden = solved;
    submit.disabled = solved;
    suggest.disabled = remaining.length === 1;
    people.forEach((key, i) => {
      const count = unread(i).length;
      key.textContent = t(...file.story.witnesses[i].slice(0, 2)) + ' (' + count + ')';
      key.disabled = !count;
    });
    testimony.hidden = !trail.length || solved;
    log.replaceChildren();
    review.hidden = !trail.length;
    trail.forEach(({ id, before, after }, i) => {
      const witness = file.story.witnesses[id % 3];
      const header = '#' + (i + 1) + ' ' + t(witness[0], witness[1]) + ' / ' + before + ' → ' + after;
      const line = statement(file.leads[id]);
      element('strong', log, header);
      element('p', log, line);
      if (i === trail.length - 1) {
        testimony.textContent = header;
        element('p', testimony, t(witness[2], witness[3]));
        element('strong', testimony, line);
      }
    });
    grid.forEach((row, person) => row.forEach(({ picker, why }, column) => {
      picker.value = String(page.marks[column][person]);
      picker.disabled = solved;
      why.disabled = !trail.length;
    }));
    theatre(stage, file, page, data.mode, t);
    result.textContent = '';
    ending.hidden = !solved;
    ending.textContent = solved ? t(...file.story.ending) : '';
    notice(storage, t, archive.commit());
  }

  function open() {
    file = folder(book, data.mode);
    page = data.pages[data.mode];
    review.open = restart.open = false;
    intro.textContent = t(...file.story.opening);
    table.replaceChildren();
    grid = file.story.names.map((personName, person) => {
      const row = element('div', table, null, 'kc-card');
      const name = t(...personName);
      element('strong', row, name);
      return [t('색', 'Color'), t('무늬', 'Motif')].map((label, column) => {
        const cell = element('div', row);
        const picker = element('select', cell);
        picker.setAttribute('aria-label', name + ' / ' + label);
        element('option', picker, label + ' ?').value = '-1';
        file.labels[column + 1].forEach((entry, i) => element('option', picker, t(...entry)).value = String(i));
        picker.onchange = () => act({ type: 'mark', column, person, value: Number(picker.value) });
        const why = button(cell, t('근거', 'Why'), () => explain(column, person));
        why.setAttribute('aria-label', name + ' / ' + label + ' / ' + why.textContent);
        return { picker, why };
      });
    });
    draw();
  }
  open();
}
