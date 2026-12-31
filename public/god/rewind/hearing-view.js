import { hearing } from './hearing.js';
import { answerOf } from './deduction.js';
import { action, block, choice, detail, heading, put, stat } from './paper.js';

const sessions = new WeakMap();

function record(ui, id) {
  const { s, label } = ui;
  const { slot, person } = s.sources[id];
  return '#' + (id + 1) + '   ' + label.hour(slot) + '   ' + label.people[person];
}

function ruling(root, ui, result) {
  const { label, word } = ui;
  const { citations, proof, attempts, assisted, support } = result;
  const lean = citations.length === proof.length;
  const card = block(root, 'rw-proof');
  put(card, 'strong', word(support ? 'support' : 'refute'));
  put(card, 'p', label.clue(result.claim));
  put(card, 'p', word('cited') + '   ' + citations.map(id => '#' + (id + 1)).join(', '));
  put(card, 'p', word('attempts') + '   ' + attempts + (assisted ? ' / ' + word('assisted') : ''));
  const best = lean ? citations : proof;
  detail(card, word(lean ? 'leanProof' : 'shorterProof') + '   ' + best.length,
    best.map(id => record(ui, id) + '   ' + label.clue(ui.s.clues[id])));
}

function example(root, ui, trial, update) {
  const { s, word, label } = ui;
  const { feedback, ids, selected } = trial.read();
  const { objection } = feedback;
  const card = block(root, 'rw-proof');
  put(card, 'strong', word(feedback.kind));
  for (let i = 0; i < s.n; i++) {
    const { person, place } = answerOf(feedback.path, i);
    const line = label.hour(i) + '   ' + label.people[person] + ' → ' + label.places[place];
    if (objection?.slots.includes(i)) put(card, 'p', '› ' + line, 'rw-tip');
    else put(card, 'p', line);
  }
  if (feedback.kind !== 'insufficient') return;
  heading(card, word('challenge'));
  const choices = block(card, 'rw-citations');
  for (const id of ids) {
    if (selected.includes(id)) continue;
    const button = choice(choices, '#' + (id + 1) + '   ' + label.clue(s.clues[id]),
      id === objection?.id, () => {
        if (trial.challenge(id)) update(true);
      });
    button.dataset.key = 'challenge-' + id;
  }
  if (!objection) return;
  const times = objection.slots.map(label.hour).join(' / ');
  put(card, 'p', times + '   ' + word(objection.contradicts ? 'rulesOut' : 'stillFits'), 'rw-tip');
  if (objection.contradicts) {
    action(card, word('addRecord') + ' #' + (objection.id + 1), () => {
      if (trial.toggle(objection.id)) update(true);
    }, 'rw-jump rw-main').dataset.key = 'add-objection';
  }
}

function review(root, ui, trial) {
  const { word } = ui;
  const { history, total } = trial.read();
  const first = history.filter(item => item.attempts === 1 && !item.assisted);
  const lean = history.filter(item => item.citations.length === item.proof.length);
  heading(root, word('hearingDone'));
  const row = block(root, 'rw-row');
  stat(row, word('unaided'), first.length + ' / ' + total);
  stat(row, word('fewest'), lean.length + ' / ' + total);
  action(root, word('retryHearing'), () => {
    sessions.delete(ui.game);
    crossExamine(root.parentElement, ui, trial.read().round + 1);
  }, 'rw-jump rw-main').dataset.key = 'retry-hearing';
  for (const result of history) ruling(root, ui, result);
}

export function crossExamine(sheet, ui, round = 0) {
  const { game, s, word, label } = ui;
  const trial = sessions.get(game) || hearing(s, round);
  if (!trial) throw Error('No admissible statement');
  sessions.set(game, trial);
  const state = trial.read();
  sheet.replaceChildren();
  sheet.scrollTop = 0;
  sheet.focus({ preventScroll: true });
  const root = block(sheet, 'rw-hearing');
  action(root, '← ' + word('report'), () => ui.go('report')).dataset.key = 'leave-hearing';
  if (state.done) return review(root, ui, trial);
  heading(root, word('hearing') + '   ' + (state.index + 1) + ' / ' + state.total,
    word('hearingHelp'));
  const card = block(root, 'rw-card');
  put(card, 'strong', word('hearingClaim'));
  put(card, 'p', label.clue(state.claim));
  detail(root, word('how'), [word('rules'), word('rule2'), word('hearingRules')]);
  const papers = block(root, 'rw-citations');
  const buttons = new Map();
  for (const id of state.ids) {
    const cite = choice(papers, '', state.selected.includes(id), () => {
      if (trial.toggle(id)) update();
    });
    cite.dataset.key = 'cite-' + id;
    put(cite, 'small', record(ui, id));
    put(cite, 'span', label.clue(s.clues[id]));
    buttons.set(id, cite);
  }
  const controls = block(root, 'rw-row');
  function check(support) {
    if (trial.verdict(support)) update(true);
  }
  const yes = action(controls, word('support'), () => check(true));
  yes.dataset.key = 'support';
  const no = action(controls, word('refute'), () => check(false));
  no.dataset.key = 'refute';
  const help = action(root, word('recallHint'), () => {
    if (trial.hint()) update(true);
  }, 'rw-jump');
  help.dataset.key = 'recall-hint';
  const output = block(root, 'rw-ruling');
  output.tabIndex = -1;
  output.setAttribute('role', 'status');
  function update(focus = false) {
    const { selected, feedback } = trial.read();
    const accepted = feedback?.kind === 'accepted';
    for (const [id, button] of buttons) {
      button.setAttribute('aria-pressed', String(selected.includes(id)));
      button.disabled = accepted;
    }
    yes.disabled = no.disabled = accepted || !selected.length;
    help.disabled = accepted;
    output.replaceChildren();
    if (accepted) {
      ruling(output, ui, feedback.result);
      const last = state.index + 1 === state.total;
      action(output, word(last ? 'hearingReview' : 'nextQuestion'), () => {
        if (trial.advance()) crossExamine(sheet, ui);
      }, 'rw-main rw-jump').dataset.key = 'next-question';
    } else if (feedback?.path) {
      example(output, ui, trial, update);
    } else if (feedback?.kind === 'recall') {
      put(output, 'p', word('recallThis') + '   ' + record(ui, feedback.id), 'rw-tip');
    } else if (feedback?.kind === 'direction') {
      put(output, 'p', word(feedback.support ? 'support' : 'refute'), 'rw-tip');
    } else {
      put(output, 'p', word('cited') + '   ' + selected.length);
    }
    if (focus) {
      output.focus({ preventScroll: true });
      output.scrollIntoView({ block: 'nearest' });
    }
  }
  update();
}
