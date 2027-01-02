import { button, element, select } from '../directory-controls.js';
import { workers, tradeName } from './roster.js';
import { beatPreview, techniques } from './baton.js';
import { batonOptions, prepareConcert, rehearsal } from './prompt-book.js';
import { orchestra } from './orchestra.js';

export function conducting(parent, t, action) {
  const root = element('details', parent, null, 'st-conduct');
  element('summary', root, t('장면별 직접 지휘', 'Conduct each cue'));
  const instructions = element('details', root);
  element('summary', instructions, t('지휘 안내', 'Conducting guide'));
  for (const pair of [
    ['연습은 무료입니다. 커튼콜 뒤에 공연을 확정하면 하루가 지납니다. 날짜나 배역을 바꾸면 연습은 처음부터 시작합니다.',
      'Rehearsal is free. Booking the finished show costs one day. Changing date or cast starts a fresh rehearsal.'],
    ['목표와 같으면 5점, 초과하면 3점입니다. 연속 성공으로 최대 2점을 더 얻습니다. 세 번 연속 성공할 때마다 응원이 생깁니다.',
      'Exact power earns five, extra power earns three. A streak adds up to two. Each third success earns a cheer.'],
    ['힘이 1 부족하면 응원 하나로 성공하며 2점을 얻습니다. 보조는 기력 1을 쓰고, 쉬는 단원은 1을 회복합니다.',
      'A cheer covers a shortfall of one for two points. Assistants use one energy. Resting performers recover one.'],
    ['모두 성공하고 절반 이상 정확하면 별 셋입니다. 70% 이상 성공하면 별 둘입니다. 4점마다 관객이 1명 늘고 실패마다 3명 줄어듭니다.',
      'Hit every cue with half exact for three stars, or hit 70% for two. Every four points brings one guest. Each miss costs three.'],
  ]) element('p', instructions, t(...pair));
  const canvas = element('canvas', root);
  canvas.width = 800;
  canvas.height = 450;
  const progress = element('output', root);
  const track = element('div', root, null, 'st-cue-track');
  const scene = element('div', root, null, 'st-record st-current-beat');
  const need = element('strong', scene);
  const incident = element('p', scene);
  const energy = element('div', scene, null, 'st-deck');
  const jobs = element('div', scene, null, 'st-deck');
  function input(name, options) {
    const field = element('label', jobs, null, 'st-record');
    element('span', field, name);
    const node = select(field, options);
    node.setAttribute('aria-label', name);
    node.onchange = refresh;
    return node;
  }
  const lead = input(t('주역', 'Lead'), [[0, '1']]);
  const helper = input(t('보조', 'Assistant'), [[-1, t('없음', 'None')]]);
  const style = input(t('지휘 방식', 'Technique'), techniques.map((row, i) => [i, t(...row.title)]));
  const explanation = element('small', scene);
  const estimate = element('output', scene);
  const submit = button(scene, t('장면 확정', 'Commit scene'), () => {
    if (run.play(choice())) reset();
  });
  const coaching = element('div', scene, null, 'st-tools st-coach');
  for (const [id, name] of [
    ['exact', t('정확도 우선', 'Precision')],
    ['reserve', t('기력 우선', 'Energy')],
    ['chain', t('연속 성공 우선', 'Streak')],
  ]) button(coaching, name, () => {
    const pick = batonOptions(run.show, run.current, id)[0];
    if (pick) propose(pick.move);
  });
  element('small', scene, t('추천은 현재와 다음 장면까지만 비교합니다.', 'Suggestions compare this cue and the next.'));
  const finish = element('div', root, null, 'st-record st-concert-end');
  const controls = element('div', root, null, 'st-tools st-conductor');
  const back = button(controls, t('이전 장면', 'Previous cue'), () => seek(run.index - 1));
  const forward = button(controls, t('다음 장면', 'Next cue'), () => seek(run.index + 1));
  button(controls, t('처음으로', 'Start over'), () => seek(0));
  const report = element('details', root);
  element('summary', report, t('장면표와 연습 기록', 'Cue sheet and notes'));
  const rows = element('div', report, null, 'st-record');
  const out = element('textarea', report);
  out.readOnly = true;
  out.setAttribute('aria-label', t('현재 지휘 기록', 'Current conducting record'));
  out.onfocus = () => out.select();
  const code = element('input', report);
  code.maxLength = 27;
  code.setAttribute('aria-label', t('같은 배역의 지휘 기록', 'Record for this cast'));
  const feedback = element('output', report);
  button(report, t('이 배역으로 다시 연습', 'Rehearse with this cast'), () => {
    const copy = rehearsal(run.show, code.value.trim());
    if (!copy) {
      feedback.textContent = t('기력과 배역을 확인하세요.', 'Check energy and casting.');
      return;
    }
    run = copy;
    reset();
  });
  let run, identity, token;
  function seek(i) {
    if (run.seek(i)) reset();
  }
  function choice() {
    return { lead: Number(lead.value), helper: Number(helper.value), style: Number(style.value) };
  }
  function propose(move) {
    lead.value = String(move.lead);
    helper.value = String(move.helper);
    style.value = String(move.style);
    refresh();
  }
  function reset() {
    feedback.textContent = '';
    const next = run.current.barred === 0 ? 1 : 0;
    propose({ lead: next, helper: -1, style: 0 });
  }
  function person(i) {
    return t(...workers.get(run.show.castList[i].id).name);
  }
  function refresh() {
    if (!run || !root.open) return;
    const { current, index, show } = run;
    const { notes, castList } = show;
    const note = notes[index];
    const move = choice();
    orchestra(canvas, t, show, current, move);
    progress.textContent = index + '/' + notes.length + t(' / 누적 ', ' / Score ') + current.points +
      t(' / 연속 ', ' / Streak ') + current.chain + t(' / 응원 ', ' / Cheers ') + current.cheers;
    out.value = run.tape;
    track.replaceChildren();
    rows.replaceChildren();
    for (const [i, cue] of notes.entries()) {
      const step = current.history[i];
      const mark = step ? step.result.perfect ? '★' : step.result.hit ? '✓' : '×' : i === index ? '▸' : '';
      const key = button(track, (i + 1) + mark, () => seek(i));
      key.disabled = i >= run.length;
      key.setAttribute('aria-pressed', String(index === i));
      key.title = t(...cue.text);
      const row = element('div', rows, null, 'st-record');
      element('strong', row, (i + 1) + ' ' + t(...cue.text));
      element('small', row, tradeName(t, cue.trade) + ' + ' + tradeName(t, cue.support) +
        ' / ' + cue.threshold + ' / ' + t(...cue.event.title));
      if (step) {
        const role = person(step.lead) + (step.helper >= 0 ? ' + ' + person(step.helper) : '');
        element('span', row, role + ' / ' + t(...techniques[step.style].title) +
          ' / ' + step.result.power + ' ' + mark + ' +' + step.result.points);
      }
    }
    back.disabled = !index;
    forward.disabled = index + 1 >= run.length;
    scene.hidden = run.report.complete;
    finish.hidden = !run.report.complete;
    finish.replaceChildren();
    if (!note) {
      const { stars, total, hits, perfect } = run.report;
      element('strong', finish, '★'.repeat(stars) + t(' / 성공 ', ' / Hits ') + hits + '/' + total +
        t(' / 정확 ', ' / Exact ') + perfect);
      action(finish, t('지휘한 공연 확정', 'Book the conducted show'), 'concert:' + token + '~' + run.tape);
      return;
    }
    need.textContent = t(...note.text) + t(' / 목표 ', ' / Target ') + note.threshold;
    incident.textContent = t(...note.event.title) + ' / ' + t(...note.event.note);
    energy.replaceChildren();
    for (const [i, actor] of castList.entries()) {
      const card = element('div', energy, null, 'st-record');
      const star = Number(actor.assigned === note.trade);
      element('strong', card, person(i) + t(' / 기력 ', ' / Energy ') + current.energy[i] + '/' + actor.stamina);
      element('small', card, tradeName(t, note.trade) + ' ' + (actor.strength[note.trade] + star) +
        ' / ' + tradeName(t, note.support) + ' ' + Math.ceil(actor.strength[note.support] / 2));
    }
    explanation.textContent = t(...techniques[move.style].note);
    const test = beatPreview(show, current, move);
    submit.disabled = Boolean(test.error);
    if (test.error) {
      estimate.textContent = test.error === 'invalid' ? t('주역과 보조를 다르게 골라 주세요.', 'Choose a different assistant.')
        : test.error === 'barred' ? t('강조 후에는 주역을 바꿔 주세요.', 'Change leads after an accent.')
          : t('기력이 부족합니다.', 'Not enough energy.');
    } else {
      estimate.textContent = t('예상 힘 ', 'Power ') + test.power + '/' + note.threshold +
        (test.cheer ? t(' / 응원 사용', ' / Use cheer') : '') +
        t(' / 예상 점수 +', ' / Points +') + test.points;
    }
  }
  root.ontoggle = refresh;
  return (state, call, cast) => {
    const prepared = prepareConcert(state, call, cast);
    root.hidden = Boolean(prepared.error);
    if (prepared.error) {
      identity = null;
      run = null;
      return;
    }
    const context = JSON.stringify([state.origin, state.month, state.log.map(row => row.action), prepared.token]);
    if (identity === context) return;
    identity = context;
    token = prepared.token;
    run = rehearsal(prepared.show);
    lead.replaceChildren();
    helper.replaceChildren();
    element('option', helper, t('없음', 'None')).value = -1;
    for (const i of run.show.castList.keys()) {
      element('option', lead, person(i)).value = i;
      element('option', helper, person(i)).value = i;
    }
    reset();
  };
}
