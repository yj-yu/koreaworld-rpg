import { conducting } from './conducting.js';
import { button, element, select } from '../directory-controls.js';
import { lookup, forecasts, nextOpening, days } from './venues.js';
import { people, workers, tradeName, trades, specialty } from './roster.js';
import { roster, maxTeam, maxFatigue, storyUnlocked, recommend, audition, partners } from './ensemble.js';
import { revues, bills, revueCommand } from './revues.js';

function names(t, ids) {
  return ids.map(id => t(...workers.get(id).name)).join(' + ');
}

export function staffLabel(t, event) {
  if (event.kind === 'revue') return t(...bills.get(event.id).title) + ' ★' + event.stars;
  const person = workers.get(event.id);
  const title = t(...person.name) + ' / ';
  if (event.kind === 'lesson') return title + tradeName(t, event.skill);
  if (event.kind === 'talk') return title + t(...person.answers[event.choice]);
  if (event.kind === 'release') return title + t('작별', 'Farewell');
  return title + t('합류', 'Joined');
}

function skills(node, t, values) {
  const list = element('div', node, null, 'st-talents');
  for (const [i, value] of values.entries()) {
    const row = element('div', list);
    element('small', row, tradeName(t, i) + ' ' + value);
    const bar = element('meter', row);
    bar.max = 5;
    bar.value = value;
    bar.setAttribute('aria-label', tradeName(t, i));
  }
}

function applicant(node, person, t) {
  const card = element('div', node, null, 'st-record st-portrait');
  const heading = element('strong', card, t(...person.name) + ' / ' + t(...person.trade));
  heading.style.color = person.color;
  element('small', card, t(...lookup.get(person.home).city) + ' / ' + t('짝꿍 ', 'Partner ') + names(t, [person.partner]));
  return card;
}

export function greenRoom(parent, t, action) {
  const root = element('details', parent, null, 'st-green');
  const heading = element('summary', root);
  const guide = element('details', root);
  element('summary', guide, t('단원 운영 안내', 'Managing performers'));
  for (const pair of [
    ['한 순회에 동시에 네 명까지 함께합니다. 합류와 연습, 대화와 작별은 각각 하루가 걸립니다. 고향에서는 합류와 연습 비용이 줄어듭니다.',
      'Travel with up to four at once. Signing, lessons, conversations and farewells each take a day. Hometown rates are lower.'],
    ['배역 능력이 3 이상이면 공연 피로가 1, 그 아래면 2 늘어납니다. 연습은 능력과 피로를 각각 1 올립니다. 피로 5를 넘기면 쉬어야 합니다.',
      'A role costs one fatigue at skill three or above, otherwise two. A lesson adds one skill and one fatigue. You cannot exceed five fatigue.'],
    ['휴식과 수선으로 모두 피로가 3 줄고, 이틀 이상 이동하면 1 줄어듭니다. 피로 3부터 실력이 일시적으로 낮아집니다.',
      'Mending removes three fatigue for everyone. A trip of two days or more removes one. Performance suffers at fatigue three.'],
    ['연습 한 번과 공연 한 번을 마친 단원과 이야기할 수 있습니다. 첫 답변은 원래 특기, 두 번째는 다른 분야에서 실력을 2 올립니다.',
      'After one lesson and one show, talk to a performer. The first answer boosts their original specialty by two. The second boosts other roles by two.'],
    ['짝꿍과 함께 출연하면 합계에 2가 더해집니다. 단원 고향과 초청 지역, 날씨가 맞으면 추가 점수를 얻습니다.',
      'Each partner pair adds two. Hometowns, host cities and preferred weather add bonuses.'],
  ]) element('p', guide, t(...pair));
  const hiring = element('details', root, null, 'st-sign');
  element('summary', hiring, t('단원 모집', 'Recruit'));
  const candidates = element('div', hiring, null, 'st-deck');
  const active = element('div', root, null, 'st-deck st-members');
  const friends = element('p', root);
  const stage = element('div', root, null, 'st-record st-revue');
  const bill = select(stage, revues.map(item => [item.id, t(...item.title)]));
  bill.setAttribute('aria-label', t('합동 공연', 'Ensemble show'));
  const story = element('p', stage);
  const demand = element('small', stage);
  const roles = element('div', stage, null, 'st-deck');
  const trio = element('div', stage, null, 'st-tools');
  const best = button(trio, t('최고 평점 배역', 'Best rating'), () => changeCast(options[0].cast));
  const light = button(trio, t('피로 최소 배역', 'Least fatigue'), () => {
    const low = Math.min(...options.map(item => item.cost));
    changeCast(options.find(item => item.cost === low).cast);
  });
  const estimate = element('div', stage, null, 'st-record st-audition');
  const conduct = conducting(stage, t, action);
  const history = element('details', root, null, 'st-stage-diary');
  const counter = element('summary', history);
  const notes = element('div', history, null, 'st-record');
  let state, group, call, cast = [], options;
  let inputs = [];
  const lessons = new Map();
  bill.onchange = () => { cast = []; casting(); };

  function changeCast(assignment) {
    cast = assignment.slice();
    inputs.forEach((input, i) => { input.value = cast[i]; });
    inspect();
  }
  function inspect() {
    estimate.replaceChildren();
    conduct(state, call, cast);
    const result = audition(state, group, call, cast);
    if (result.error) {
      const text = result.error === 'duplicate' ? t('배역마다 다른 단원을 골라 주세요.', 'Choose a different person for each role.')
        : result.error === 'tired' ? t('피로가 높습니다. 먼저 휴식과 수선을 선택하세요.', 'Too tired. Rest and mend first.')
          : t('단원을 더 모집하세요.', 'Recruit more performers.');
      element('p', estimate, text);
      return;
    }
    for (const part of result.parts) {
      const text = names(t, [part.id]) + ' / ' + tradeName(t, part.slot) + ' ' + part.rating +
        t(' / 피로 +', ' / Fatigue +') + part.cost;
      element('small', estimate, text);
    }
    element('strong', estimate, '★'.repeat(result.stars) + t(' 평점 ', ' Rating ') + result.rating +
      t(' / 관객 ', ' / Guests ') + result.guests + t(' / 인건비 ', ' / Wages ') + result.wages);
    element('small', estimate, t('역량 ', 'Skill ') + result.skill + t(' / 호흡 ', ' / Partners ') + result.harmony +
      t(' / 초청 ', ' / Host ') + result.local + t(' / 날씨 ', ' / Weather ') + result.weatherBonus);
    if (state.day <= days) action(estimate, t('합동 공연 올리기', 'Stage this show'), revueCommand(call, cast));
  }
  function casting() {
    call = bills.get(bill.value);
    story.textContent = t(...call.setup);
    const towns = call.towns.map(id => t(...lookup.get(id).city)).join(', ');
    const night = nextOpening(lookup.get(state.at), state.day);
    demand.textContent = towns + ' / ' + t(...forecasts[call.sky]) + ' / ★★ ' + call.target +
      ' / ★★★ ' + (call.target + 3) + (night ? t(' / 공연일 ', ' / Show day ') + night : t(' / 휴관', ' / Closed'));
    roles.replaceChildren();
    options = recommend(state, group, call);
    if (cast.length !== call.slots.length || cast.some(id => !group.members.some(person => person.id === id))) {
      cast = options[0]?.cast.slice() ?? group.members.slice(0, call.slots.length).map(person => person.id);
    }
    inputs = [];
    for (const [i, slot] of call.slots.entries()) {
      const label = element('label', roles, null, 'st-record');
      element('small', label, tradeName(t, slot));
      if (!group.members.length) continue;
      const input = select(label, group.members.map(person =>
        [person.id, names(t, [person.id]) + ' / ' + person.skills[slot]]));
      input.setAttribute('aria-label', tradeName(t, slot));
      input.value = cast[i] ?? '';
      input.onchange = () => { cast[i] = input.value; inspect(); };
      inputs.push(input);
    }
    best.disabled = light.disabled = !options.length;
    inspect();
  }
  function members() {
    active.replaceChildren();
    for (const member of group.members) {
      const person = workers.get(member.id);
      const card = applicant(active, person, t);
      skills(card, t, member.skills);
      element('small', card, t('피로 ', 'Fatigue ') + member.fatigue + '/' + maxFatigue +
        t(' / 출연 ', ' / Shows ') + member.shows + t(' / 연습 ', ' / Lessons ') + member.lessons);
      if (state.day > days) continue;
      const subject = select(card, trades.map((_, i) => [i, tradeName(t, i)]));
      subject.value = String(lessons.get(person.id) ?? specialty(person));
      subject.setAttribute('aria-label', t(...person.name) + t(' 연습 분야', ' lesson'));
      const fee = element('div', card, null, 'st-tools st-lesson');
      function quote() {
        lessons.set(person.id, Number(subject.value));
        fee.replaceChildren();
        action(fee, t('하루 연습', 'Take a lesson'), 'crew:lesson.' + person.id + '.' + subject.value);
      }
      subject.onchange = quote;
      quote();
      if (storyUnlocked(member)) {
        element('p', card, t(...person.chance));
        for (const [i, answer] of person.answers.entries()) {
          action(card, t(...answer), 'crew:talk.' + person.id + '.' + i);
        }
      } else if (member.memory !== null) element('p', card, t(...person.memories[member.memory]));
      const exit = element('details', card);
      element('summary', exit, t('작별 안내', 'Farewell'));
      action(exit, t('이번 순회에서 다시 합류할 수 없습니다. 작별하기', 'Leave for the rest of this tour'), 'crew:release.' + member.id);
    }
    friends.textContent = partners(group).map(pair => names(t, pair.map(person => person.id))).join(' / ');
  }
  function refresh() {
    candidates.replaceChildren();
    for (const person of people) {
      if (group.signed.has(person.id)) continue;
      const card = applicant(candidates, person, t);
      element('p', card, t(...person.arrival));
      skills(card, t, person.skills);
      action(card, t('단원으로 맞이하기', 'Sign performer'), 'crew:join.' + person.id);
    }
    hiring.hidden = state.day > days || group.signed.size === people.length;
    members();
    casting();
    notes.replaceChildren();
    counter.textContent = t('분장실 일지 ', 'Green room diary ') + group.history.length + ' / ★★★ ' +
      Array.from(group.scores.values()).filter(n => n === 3).length;
    for (const event of group.history) {
      const item = bills.get(event.id);
      element('strong', notes, event.day + ' / ' + t(...lookup.get(event.at).city) + ' / ' + staffLabel(t, event));
      element('small', notes, names(t, event.cast));
      element('p', notes, t(...item.finish));
      if (event.concert) {
        const { hits, total, points } = event.concert;
        element('small', notes, t('직접 지휘 ', 'Conducted ') + hits + '/' + total + ' / ' + points);
      }
    }
    for (const event of group.memories) {
      const person = workers.get(event.id);
      element('strong', notes, t(...person.name));
      element('p', notes, t(...person.memories[event.choice]));
    }
    history.hidden = !group.history.length;
  }
  root.ontoggle = () => { if (root.open) refresh(); };
  return current => {
    state = current;
    group = roster(state);
    heading.textContent = t('극단원과 합동 공연 ', 'Company and ensemble shows ') + group.members.length + '/' + maxTeam;
    if (root.open) refresh();
  };
}
