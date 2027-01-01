import {advice,analyse,clock,evaluate,planOpening,readSchedule,visitor} from './attendance.js';

export function mount({root, items, level, en, t, seed, save, saved, done, button, el, signal}) {
  const job = planOpening(seed, level);
  const state = readSchedule(job, saved);
  const {order} = state;
  const best = analyse(job).best;
  const name = i => visitor(job[i].id,en).name;
  const minute = slots => slots * 5 + t('분', ' min');
  const works = group => group.works.map(w => items[w]).join(' → ');
  const message = el('p', root, '', 'ex-note');
  message.textContent = t('모의 개관은 14:00부터 15:30까지예요. 해설사 한 명이 도착한 팀을 한 팀씩 맡아요. 모든 팀을 약속한 시각까지 안내하세요.',
    'Opening simulation from 14:00 to 15:30. One guide serves arriving parties one at a time. Finish each tour by its deadline.');
  const info = el('details', root);
  el('summary', info, t('이동과 대기 규칙', 'Transfers and waiting')).style.cssText = 'cursor:pointer;padding:10px 0';
  el('p', info, t('앞 팀의 마지막 작품과 다음 팀의 첫 작품이 다르면 이동에 5분이 걸려요. 첫 팀은 이동 시간이 없어요. 먼저 이동한 뒤 팀이 아직 오지 않았으면 기다려요. 한 팀 안의 이동은 안내 시간에 포함돼요.',
    'Allow 5 minutes when the next tour starts at a different work from the last stop. No transfer before the first group. Move first, then wait for arrivals. Walking within a tour is included.'));
  el('p', info, t('모두 제시간에 마치면 별 하나, 가장 일찍 마치면 하나, 힌트를 쓰지 않으면 하나를 더 받아요.',
    'Earn a star for an on-time opening, another for finishing as early as possible and another for using no hints.'));
  const report = el('p', root);
  report.setAttribute('role','status');
  const timeline = el('div', root);
  const actions = el('div', root, '', 'ex-row');
  const hint = el('p', root, '', 'ex-alert');
  hint.setAttribute('role','status');
  const choices = el('div', root, '', 'ex-stack');
  let revision = 0;
  function redraw() {
    const version = ++revision;
    const act = (parent, title, fn) => button(parent, title, () => {
      if (version === revision && !signal.aborted) fn();
    });
    for (const part of [timeline, actions, choices]) part.replaceChildren();
    hint.textContent = '';
    const run = evaluate(job, order);
    report.textContent = t('안내 순서', 'Tour order') + ' ' + order.length + '/' + job.length +
      ' / ' + t('종료', 'Finish') + ' ' + clock(run.time) + ' / ' + t('최단', 'Earliest') + ' ' + clock(best);
    for (const part of run.trace) {
      const entry = el('div', timeline);
      const time = clock(part.start) + ' ~ ' + clock(part.end);
      el('strong', entry, time + '  ' + name(part.index));
      const costs = [];
      if (part.change) costs.push(t('작품 간 이동 ', 'Between works ') + minute(part.change));
      if (part.idle) costs.push(t('대기 ', 'Waiting ') + minute(part.idle));
      if (part.late) costs.push(t('지각 ', 'Late by ') + minute(part.late));
      el('p',entry,works(job[part.index]) + (costs.length ? ' / ' + costs.join(', ') : ''),part.late ? 'ex-alert' : 'ex-note');
    }
    function changed() {
      save({order:order.slice(),help:state.help});
      redraw();
    }
    if (order.length) {
      act(actions, t('한 팀 취소', 'Undo last'), () => { order.pop(); changed(); });
      act(actions, t('다시 배치', 'Clear order'), () => { order.length = 0; changed(); });
    }
    if (!run.complete || run.missed) {
      act(actions, t('힌트 보기', 'Show hint'), () => {
        state.help = true;
        save({order:order.slice(),help:true});
        const tip = advice(job, order);
        hint.textContent = tip.undo
          ? t('뒤에서 취소할 팀 수', 'Undo this many groups') + ' / ' + tip.undo
          : t('다음 추천', 'Try next') + ' / ' + name(tip.next);
      });
    }
    if (run.missed) {
      hint.textContent = t('약속을 넘긴 팀이 있어요. 순서를 바꿔 보세요.', 'A tour ends late. Try a different order.');
    } else if (run.complete) {
      const stars = 1 + Number(run.time === best) + Number(!state.help);
      act(choices,t('개관 확정', 'Open the show') + ' / ' + '★'.repeat(stars),
        () => done({stars})).className = 'ex-primary';
    }
    for (const [i, group] of job.entries()) {
      if (order.includes(i)) continue;
      const guest = visitor(group.id,en);
      const card = el('article', choices);
      el('strong', card, guest.name);
      el('p', card, guest.purpose, 'ex-note');
      el('p', card, works(group));
      el('p', card, t('도착 ', 'Arrival ') + clock(group.arrival) + ' / ' +
        t('마감 ', 'Deadline ') + clock(group.deadline) + ' / ' + minute(group.duration));
      act(card,t('다음 팀으로', 'Guide next') + ' / ' + guest.name, () => { order.push(i); changed(); });
    }
  }
  redraw();
}
