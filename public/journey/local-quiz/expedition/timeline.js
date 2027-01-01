import {sequence} from './itinerary.js';

// Rebuild the player's actual trip, including the questions that were
// originally missed. Reviews must never change the order or the sample.
export function fieldNotes(visits, answers, label) {
  let position = 0;
  const notes = visits.flatMap(({stop}, visit) => stop.cards.map((card, task) => ({
    visit, task, place: label(stop), question: card.question,
    answer: card.options[card.answer], why: card.why,
    missed: card.answer !== answers[position++],
  })));
  if (position !== answers.length) return [];
  // Two indistinguishable slips would make their relative order unknowable.
  const distinct = new Map();
  for (const item of notes) {
    const key = JSON.stringify([item.place, item.question, item.answer].map(value =>
      value.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim()));
    distinct.set(key, distinct.has(key) ? null : item);
  }
  return [...distinct.values()].filter(Boolean);
}

export function bindNotes(notes, seed) {
  if (notes.length < 3) return null;
  const random = sequence(seed + '/timeline');
  // Sample a little of each visit, drawing from errors first. Keep the
  // number of insertion points manageable even on a fifteen-task trip.
  const groups = new Map();
  for (const note of notes) {
    if (!groups.has(note.visit)) groups.set(note.visit, []);
    groups.get(note.visit).push(note);
  }
  const queue = [];
  const quota = Math.ceil(6 / groups.size);
  for (const group of groups.values()) {
    shuffle(group);
    group.sort((a,b) => Number(b.missed) - Number(a.missed));
    queue.push(...group.slice(0, quota));
  }
  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
  }
  shuffle(queue);
  const placed = [queue.shift()];
  const rounds = queue.length;
  let low = 0, high = 1, helped = false, clean = 0;
  function read() {
    return {placed: placed.slice(), current: queue[0], low, high, helped, clean, rounds};
  }
  function hint() {
    if (!queue.length || helped) return false;
    helped = true;
    return true;
  }
  function insert(slot) {
    if (!queue.length || !Number.isInteger(slot) || slot < low || slot > high) return null;
    const current = queue[0];
    const correct = placed.filter(n => n.visit < current.visit ||
      (n.visit === current.visit && n.task < current.task)).length;
    if (slot < correct) {
      low = slot + 1;
      return {after: placed[slot]};
    }
    if (slot > correct) {
      high = slot - 1;
      return {before: placed[slot - 1]};
    }
    if (!helped && low === 0 && high === placed.length) clean++;
    placed.splice(slot, 0, queue.shift());
    low = 0;
    high = placed.length;
    helped = false;
    return {added: current};
  }
  return {read, hint, insert};
}

export function showTimeline({game, screen, ui, results, retry}) {
  const {en, el, note} = ui;
  const t = (ko, english) => en ? english : ko;
  const title = t('흩어진 탐방 일지', 'Scattered field notes');
  const number = n => t('방문 ' + (n.visit + 1) + ', 과제 ' + (n.task + 1),
    'Stop ' + (n.visit + 1) + ', task ' + (n.task + 1));
  function draw(feedback) {
    const {placed, current, low, high, helped, clean, rounds} = game.read();
    const {act} = screen(current ? title + ' / ' + placed.length + ' / ' + rounds :
      t('일지 복원 완료', 'Journal restored'));
    act(t('‹ 탐방 결과', '‹ Trip results'), results);
    if (current) {
      if (feedback) note(feedback).setAttribute('role', 'status');
      note(t('첫 탐방 때 문제를 푼 순서대로 아래 쪽지를 끼워 넣으세요.',
        'File this note in the order you answered the tasks on the original trip.'));
      el('strong', current.place, 'display:block;color:#a2edc8');
      el('p', current.question, 'white-space:pre-line');
      note('✓ ' + current.answer);
      if (helped) note(number(current));
      else act(t('방문 순서 단서', 'Reveal stop and task numbers'), () => {
        if (game.hint()) draw(feedback);
      });
    } else {
      note(t('단서 없이 한 번에 맞힌 쪽지', 'First try without a hint') + '  ' + clean + ' / ' + rounds);
      note(t('첫 탐방에서 틀린 과제에는 별표를 붙였어요. 탐방 기록은 바뀌지 않아요.',
        'A star marks an original mistake. This exercise leaves your trip record unchanged.'));
      act(t('다시 섞기', 'Shuffle again'), retry);
    }
    function slot(i) {
      if (!current || i < low || i > high) return;
      const label = i === 0 ? t('맨 앞에', 'At the start') : i === placed.length
        ? t('맨 뒤에', 'At the end') : t(i + '번과 ' + (i+1) + '번 사이', 'Between ' + i + ' and ' + (i+1));
      act(label, () => {
        const move = game.insert(i);
        if (!move) return;
        if (move.after) draw(t(i+1 + '번 쪽지보다 나중이에요.', 'It comes after note ' + (i+1) + '.'));
        if (move.before) draw(t(i + '번 쪽지보다 먼저예요.', 'It comes before note ' + i + '.'));
        if (move.added) draw(t('맞아요. ', 'Correct. ') + number(move.added));
      }, true);
    }
    slot(0);
    for (const [i, item] of placed.entries()) {
      const box = el('details', '', 'border-left:3px solid #78dabb;padding-left:8px;margin:6px 0');
      const mark = !current && item.missed ? '★ ' : '';
      el('summary', mark + (i+1) + '. ' + item.place + ' / ' + item.answer,
        'cursor:pointer;min-height:44px;line-height:1.5', box);
      el('p', item.question, 'white-space:pre-line', box);
      el('p', item.why, '', box);
      if (!current || helped) el('strong', number(item), '', box);
      slot(i+1);
    }
  }
  draw();
}
