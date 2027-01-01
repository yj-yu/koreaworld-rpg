import {catalogue, marks, materials} from './collection-artifacts.js';
import {deal, deductions, inspect, measure} from './collection-puzzle.js';
export {artifacts, validItems} from './collection-artifacts.js';

export function brief(theme, level, seed) {
  const items = catalogue(theme);
  if (!items.length || ![1,2,3].includes(level) || !Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) return null;
  let n = seed;
  const random = () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n / 4294967296;
  };
  const puzzle = deal(items, level - 1, random);
  const key = JSON.stringify([theme, level, seed, puzzle.cards.map(c => [c.code, c.space]),
    puzzle.clues.map(r => [r.kind, r.key, r.value])]);
  return {...puzzle, key};
}

export function resume(puzzle, saved) {
  const fresh = {key: puzzle.key, ids: [], hints: 0, misses: 0, checked: false};
  if (!saved || saved.key !== puzzle.key || !Array.isArray(saved.ids) || saved.ids.length > 3 ||
      new Set(saved.ids).size !== saved.ids.length || ![...saved.ids].every(id => puzzle.cards.some(c => c.id === id)) ||
      !Number.isInteger(saved.hints) || saved.hints < 0 || saved.hints > puzzle.clues.length ||
      !Number.isInteger(saved.misses) || saved.misses < 0 || saved.misses > 99 ||
      typeof saved.checked !== 'boolean' || (saved.checked && saved.ids.length !== 3)) return fresh;
  if (saved.checked && !saved.misses && !inspect(puzzle, saved.ids).correct) return fresh;
  return {...fresh, ids: [...saved.ids], hints: saved.hints, misses: saved.misses, checked: saved.checked};
}

function describe({kind, key, value}, t) {
  switch (kind) {
    case 'include': return t(`${key} 필수`, `Include ${key}`);
    case 'either': return t(`${key}, ${value} 중 딱 한 점`, `Exactly one of ${key} and ${value}`);
    case 'linked': return t(`${key}, ${value} 둘 다 또는 둘 다 제외`, `Both ${key} and ${value}, or neither`);
    case 'needs': return t(`${key} 선택 시 ${value} 필수`, `If you take ${key}, take ${value} too`);
    case 'separate': return t(`${key}, ${value} 동시 선택 금지`, `Never take ${key} and ${value} together`);
    case 'space': return t(`합계 정확히 ${value}칸`, `Exactly ${value} spaces in total`);
    case 'variety': return t(`재료는 정확히 ${value}종류`, `Distinct materials required = ${value}`);
    case 'mark': return t(`${t(...marks[key])} 표식은 정확히 ${value}점`, `${t(...marks[key])} marks required = ${value}`);
    case 'material': return t(`${t(...materials[key])} 재료는 정확히 ${value}점`, `${t(...materials[key])} items required = ${value}`);
  }
}

export function mount(ui) {
  const {root, theme, seed, level, el, button, t, done, signal, save, saved} = ui;
  if (signal.aborted) return;
  const puzzle = brief(theme, level, seed);
  root.replaceChildren();
  if (!puzzle) {
    el('p', root, t('전시 의뢰를 읽지 못했어요.', 'The exhibition brief could not be read.'));
    return;
  }
  const state = resume(puzzle, saved);
  const {cards, clues} = puzzle;
  const path = deductions(puzzle);
  let finished = false;
  const act = (parent, label, fn) => button(parent, label, () => {
    if (!signal.aborted && !finished) fn();
  });
  const note = (parent, text) => el('p', parent, text, 'ex-note');
  const selected = () => cards.filter(c => state.ids.includes(c.id));
  const title = card => card.id + '  ' + t(...card.title);
  const stars = () => state.hints ? 1 : state.misses ? 2 : 3;
  const persist = () => save({...state, ids: [...state.ids]});
  const verdict = () => state.checked && inspect(puzzle, state.ids);

  el('h3', root, t('전시품 세 점을 골라요', 'Select three exhibits'));
  note(root, t('창작 전시품입니다. 모든 조건을 동시에 만족하는 조합은 하나예요. 순서는 자유입니다.',
    'These exhibits are fictional. Only one trio meets every rule. Order does not matter.'));
  const rules = el('ol', root);
  const lines = clues.map(rule => el('li', rules, describe(rule, t)));
  const status = el('p', root);
  status.setAttribute('role', 'status');
  const grid = el('div', root);
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(156px,100%),1fr));gap:8px';
  const controls = [];
  for (const c of cards) {
    const panel = el('div', grid);
    const label = title(c) + '\n' + t(...materials[c.material]) + ' / ' + t(...marks[c.mark]) +
      ' / ' + t(`${c.space}칸`, `Space ${c.space}`);
    const choice = act(panel, label, () => {
      if (verdict()?.correct) return;
      if (state.ids.includes(c.id)) state.ids = state.ids.filter(id => id !== c.id);
      else if (state.ids.length < 3) state.ids.push(c.id);
      else return;
      state.checked = false;
      refresh();
      persist();
    });
    choice.style.cssText += ';white-space:pre-line;width:100%;height:auto;min-height:72px;line-height:1.5';
    const story = el('details', panel);
    const summary = el('summary', story, t(`${c.id} 이야기`, `Story ${c.id}`));
    summary.style.cssText = 'cursor:pointer;line-height:44px';
    note(story, t(...c.story));
    controls.push({choice, c, label});
  }
  const actions = el('div', root, '', 'ex-row');
  const check = act(actions, t('선정안 검토', 'Check selection'), () => {
    if (state.checked) return;
    const result = inspect(puzzle, state.ids);
    if (!result) return;
    state.checked = true;
    if (!result.correct) state.misses = Math.min(99, state.misses + 1);
    refresh();
    persist();
    feedback.focus();
  });
  check.classList.add('ex-primary');
  const clear = act(actions, t('선택 해제', 'Clear selection'), () => {
    if (verdict()?.correct) return;
    state.ids = [];
    state.checked = false;
    refresh();
    persist();
  });
  const hint = act(actions, t('단서 풀이', 'Show deduction'), () => {
    if (verdict()?.correct || state.hints >= clues.length) return;
    state.hints++;
    refresh();
    persist();
    feedback.focus();
  });
  note(root, t('첫 검토 통과는 별 3개, 수정 후 통과는 2개, 단서 풀이를 보면 1개예요.',
    'Earn 3 stars on the first check, 2 after corrections or 1 with deductions.'));
  const feedback = el('div', root, '', 'ex-stack');
  feedback.tabIndex = -1;
  function refresh() {
    const result = verdict();
    const won = !!result?.correct;
    const chosen = selected();
    const size = measure(chosen, 'space');
    const list = state.ids.join(', ') || '…';
    status.textContent = t(`선택 ${list} (${chosen.length}/3), 총 ${size}칸`, `Selected ${list} (${chosen.length}/3), space used = ${size}`);
    for (const {choice, c, label} of controls) {
      const pressed = state.ids.includes(c.id);
      choice.setAttribute('aria-pressed', String(pressed));
      choice.disabled = won || (!pressed && state.ids.length === 3);
      choice.textContent = (pressed ? '✓ ' : '') + label;
      choice.style.outline = pressed ? '2px solid #8ce6cb' : '';
    }
    check.disabled = chosen.length !== 3 || state.checked;
    clear.disabled = !chosen.length || won;
    hint.disabled = won || state.hints >= clues.length;
    feedback.replaceChildren();
    lines.forEach((line, i) => {
      line.textContent = (result ? result.matches[i] ? '✓ ' : '✕ ' : '') + describe(clues[i], t);
    });
    if (result) {
      el('strong', feedback, won ? '★'.repeat(stars()) + ' ' + t('선정 완료', 'Selection approved')
        : t('맞지 않는 조건을 확인하고 선택을 바꾸세요.', 'Review the unmet rules and change your selection.'));
      for (const [i, rule] of clues.entries()) {
        if (!won && result.matches[i]) continue;
        const actual = ['linked','either','needs','separate','include'].includes(rule.kind)
          ? chosen.filter(c => c.id === rule.key || c.id === rule.value).map(title).join(', ') || t('없음', 'None')
          : measure(chosen, rule.kind, rule.key);
        note(feedback, (i + 1) + '. ' + describe(rule, t) + ' / ' + t(`선택 결과 ${actual}`, `Your result ${actual}`));
      }
    }
    if (won) {
      for (const item of chosen) note(feedback, title(item) + ' / ' + t(...item.story));
      const finish = act(feedback, t('전시품 확정', 'Confirm exhibits'), () => {
        finished = true;
        done({stars: stars(), items: chosen.map(c => c.code)});
      });
      finish.classList.add('ex-primary');
    }
    for (let i = 0; i < state.hints; i++) {
      const {before, remaining, common, out, rejected} = path[i];
      const n = i + 1;
      const row = el('div', feedback);
      el('strong', row, t(`조건 ${n} 적용 전후 조합 수 ${before} → ${remaining}`,
        `Possible trios before and after rule ${n} = ${before} → ${remaining}`));
      note(row, describe(clues[i], t));
      const example = rejected.map(c => c.id).join(', ');
      note(row, t(`예를 들어 ${example} 조합은 이 조건에서 탈락해요.`,
        `For example, this rule eliminates ${example}.`));
      if (common.length) note(row, t('반드시 포함', 'Must include') + ' ' + common.join(', '));
      if (out.length) note(row, t('반드시 제외', 'Must exclude') + ' ' + out.join(', '));
    }
  }
  refresh();
}
