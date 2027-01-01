import { subjects } from '../../journey/local-quiz/expedition/itinerary.js';
import { loadSources } from './report-desk.js';
import { assignment, editions, filed, run as ride } from './report-route.js';
import { library } from './report-library.js';
import { fresh } from './report-backup.js';
import { guide, newsroom } from './report-run.js';

const sessions = new Map();
const pageSize = 5;

export async function reportPanel(root, ui, db, helpers, leave) {
  const { tr, add, signal } = ui;
  const { button, select, time, money, city } = helpers;
  const en = tr(false, true);
  const key = db.hash + '/' + en;
  const control = new AbortController();
  const stop = () => control.abort();
  signal.addEventListener('abort', stop, { once: true });
  root.replaceChildren();
  const nav = add(root, 'nav');
  button(nav, 'NewsBack', tr('분실물 센터', 'Lost property'), () => {
    stop();
    signal.removeEventListener('abort', stop);
    leave();
  });
  add(nav, 'strong', tr('막차 특파원', 'Last coach reporter'));
  const panel = add(root, 'div');
  const notice = add(panel, 'p', tr('취재 자료를 여는 중', 'Opening the archives'));
  notice.setAttribute('role', 'status');
  let source;
  try { source = await loadSources(control.signal); }
  catch {
    if (!control.signal.aborted) notice.textContent = tr('자료를 불러오지 못했습니다. 센터에서 다시 열어 주세요.',
      'Records unavailable. Return to the desk and try again.');
    return;
  }
  if (control.signal.aborted) return;
  if (!sessions.has(key)) sessions.set(key, fresh());
  let memory = sessions.get(key);
  const archiveButton = button(nav, 'NewsArchive', tr('신문 보관함', 'Archive'), archive);
  function archive() {
    archiveButton.disabled = true;
    library(panel, { ...ui, signal: control.signal }, db, source, memory, helpers, updated => {
      memory = updated;
      sessions.set(key, memory);
      archiveButton.disabled = false;
      open(memory.current);
    }, (edition, run, rows, mistakes) => {
      panel.replaceChildren();
      const back = button(panel, 'NewsList', tr('목록으로', 'Back to list'), archive);
      newspaper({ run }, edition, mistakes);
      const summary = add(panel, 'details');
      add(summary, 'summary', tr('송고와 환승 시각', 'Story and transfer times'));
      route(summary, rows.map(row => row[0]), run.states[0]);
      focus(back);
    });
  }
  let job, game, page, target;
  const minutes = n => n + tr('분', ' min');
  const line = state => time(state.minute) + ' / ' + money(state.spent) + tr(' / 승차 ', ' / Rides ') + state.rides;
  const score = result => result.correct + '/' + (result.total ?? result.questions);
  function open(index) {
    job = assignment(source, index, en);
    if (!job) {
      panel.replaceChildren();
      add(panel, 'p', tr('이 호의 자료를 찾지 못했습니다.', 'This edition is unavailable.'));
      return;
    }
    memory.current = index;
    game = newsroom(db, job, memory.slots[index]);
    move();
  }
  function focus(el) {
    el.tabIndex = -1;
    el.style.scrollMarginTop = '86px';
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'nearest' });
  }
  function move() {
    page = 0;
    target = '';
    draw();
  }
  function choose(action) {
    if (game.select(action)) move();
  }
  function question(item) {
    const { story, quiz } = item;
    const card = add(panel, 'article');
    card.dataset.key = 'deskNewsQuestion';
    add(card, 'strong', city(story.town) + ' / ' + story.name);
    add(card, 'p', story.note);
    add(card, 'small', tr('자료 번호 ', 'Source ') + story.source + ' / ' + minutes(story.minutes));
    const current = quiz.current();
    if (current) {
      const { selected, card: prompt, index, total, phase } = current;
      add(card, 'p', (phase === 'review' ? tr('복습 ', 'Review ') : '') + (index + 1) + '/' + total);
      add(card, 'strong', prompt.question);
      const options = add(card, 'div');
      options.style.cssText = 'display:grid;grid-template-columns:minmax(0,1fr);gap:6px;margin:10px 0';
      for (const [i, label] of prompt.options.entries()) {
        const mark = selected == null ? '' : i === prompt.answer ? '✓ ' : i === selected ? '× ' : '';
        button(options, 'NewsAnswer' + i, mark + label, () => { quiz.answer(i); draw(); }, selected != null);
      }
      if (selected != null) {
        add(card, 'p', prompt.why, selected === prompt.answer ? 'ok' : 'warn');
        button(card, 'NewsContinue', tr('다음', 'Continue'), () => { quiz.advance(); draw(); }).className = 'go';
      }
    } else {
      const result = quiz.summary();
      add(card, 'p', tr('첫 답안 ', 'First answers ') + score(result));
      if (result.missed) button(card, 'NewsReview', tr('오답 다시 풀기', 'Review mistakes'), () => {
        quiz.review();
        draw();
      });
      add(card, 'small', tr('복습해도 첫 답안 점수는 유지됩니다.', 'Review keeps your original score.'));
      button(card, 'NewsFile', tr('기사 송고', 'File story'), () => { if (game.submit()) move(); }).className = 'go';
    }
    button(card, 'NewsCancel', tr('취재 취소', 'Discard draft'), () => { game.cancel(); move(); });
    focus(card);
  }
  function route(parent, actions, initial) {
    let at = initial.at;
    for (const action of actions) {
      if (typeof action === 'string') {
        const leg = db.byId.get(action);
        add(parent, 'p', time(leg.depart) + ' ' + city(at) + ' → ' + time(leg.arrive) + ' ' + city(leg.to));
        add(parent, 'small', money(leg.fare));
        at = leg.to;
      } else {
        const story = job.stories[action[0]][action[1]];
        add(parent, 'p', tr('취재 / ', 'Report / ') + story.name + ' / ' + minutes(story.minutes));
      }
    }
  }
  function hints(snap) {
    const wrap = add(panel, 'article');
    const report = add(wrap, 'div');
    button(wrap, 'NewsPlan', tr('귀환 경로 비교', 'Compare return plans'), () => {
      const result = guide(db, job, snap.run);
      report.replaceChildren();
      if (!result) {
        add(report, 'p', tr('이 시간표에서 완주할 수 없습니다.', 'No viable route on this schedule.'));
        return;
      }
      const { cursor, choices } = result;
      if (cursor < snap.cursor) {
        add(report, 'p', tr('마감 전 복귀하려면 되돌릴 단계 ', 'Undo to make the deadline / ') + (snap.cursor - cursor), 'warn');
        button(report, 'NewsRescue', tr('가능한 마지막 지점으로', 'Last viable stop'), () => { game.seek(cursor); move(); });
        return;
      }
      for (const [i, plan] of choices.entries()) {
        const next = plan.moves[0];
        const label = typeof next === 'string' ? city(db.byId.get(next).to) : job.stories[next[0]][next[1]].name;
        add(report, 'strong', line(plan.state));
        const summary = add(report, 'details');
        add(summary, 'summary', tr('취재 일정', 'Itinerary'));
        route(summary, plan.moves, snap.run.current);
        button(report, 'NewsFollow' + i, tr('다음 / ', 'Next / ') + label, () => choose(next));
      }
    });
  }
  function departures(s) {
    const eligible = db.outgoing.get(s.at).filter(leg => ride(job, s, leg));
    const towns = [...new Set(eligible.map(l => l.to))];
    const display = target ? eligible.filter(l => l.to === target) : eligible;
    const pageCount = Math.max(1, Math.ceil(display.length / pageSize));
    const bar = add(panel, 'nav');
    select(bar, 'NewsTo', tr('행선지', 'Destination'),
      [['', tr('전체', 'All')], ...towns.map(k => [k, city(k)])], target, value => {
        target = value;
        page = 0;
        draw(true);
      });
    button(bar, 'NewsPrev', tr('이전', 'Prev'), () => { page--; draw(true); }, page === 0);
    add(bar, 'strong', (page + 1) + '/' + pageCount);
    button(bar, 'NewsMore', tr('다음', 'Next'), () => { page++; draw(true); }, page + 1 === pageCount);
    if (!display.length) add(panel, 'small', tr('탈 수 있는 차가 없습니다. 귀환 경로를 확인하세요.',
      'No departures available. Check return plans.'));
    for (const [i, leg] of display.slice(page * pageSize, (page + 1) * pageSize).entries()) {
      const row = add(panel, 'article');
      button(row, 'NewsRide' + i, time(leg.depart) + ' → ' + city(leg.to), () => choose(leg.id));
      add(row, 'small', tr('도착 ', 'Arrival ') + time(leg.arrive) + ' / ' + money(leg.fare));
    }
    return bar;
  }
  function newspaper(snap, archived = null, mistakes = false) {
    const page = add(panel, 'article');
    page.dataset.key = 'deskNewsResult';
    page.style.cssText = 'background:#f4ead0;color:#193333;border-radius:6px;padding:16px';
    add(page, 'strong', tr('마감 성공 / ', 'In print / ') + tr(...(archived ?? job).title));
    add(page, 'p', line(snap.run.current) + ' / ' + score(snap.run));
    for (const { story, answers, score: result, minute } of snap.run.reports) {
      if (mistakes && result.correct === result.total) continue;
      add(page, 'hr');
      add(page, 'strong', city(story.town) + ' / ' + story.name);
      add(page, 'p', story.note);
      add(page, 'p', time(minute) + ' / ' + score(result) + ' / ' + story.source);
      const details = add(page, 'details');
      add(details, 'summary', tr('답안과 해설', 'Answers and notes'));
      details.open = mistakes;
      for (const [i, card] of story.cards.entries()) {
        if (mistakes && answers[i] === card.answer) continue;
        add(details, 'p', card.question);
        add(details, 'p', tr('내 답 ', 'You chose ') + card.options[answers[i]]);
        add(details, 'p', '✓ ' + card.options[card.answer] + ' / ' + card.why);
      }
    }
    if (!archived) button(panel, 'NewsNext', tr('다음 호', 'Next edition'), () => open((job.index + 1) % editions.length));
  }
  function draw(paging = false) {
    panel.replaceChildren();
    const snap = game.snapshot();
    if (snap.pending) return question(snap.pending);
    const s = snap.run.current;
    const header = add(panel, 'nav');
    select(header, 'NewsJob', tr('취재 특집', 'Assignment'), editions.map((row, i) =>
      [i, (memory.slots[i].best ? '✓ ' : '') + (i + 1) + '. ' + tr(...row.title)]), job.index, v => open(Number(v)));
    add(header, 'strong', memory.slots.filter(slot => slot.best).length + '/' + editions.length);
    const intro = add(panel, 'details');
    add(intro, 'summary', tr('목표와 자료', 'Goal and sources'));
    add(intro, 'p', tr('터미널에서 지역 자료를 보고 답한 뒤 기사를 송고하고 출발지로 돌아오세요. 작성 시간은 가상이며 실제 장소까지 이동하지 않습니다.',
      'Answer questions from local records at the terminal, file each story and return home. Writing time is fictional. No site visit is simulated.'));
    add(intro, 'small', tr('중간 도착 후 12분을 더합니다. 신문 보관함에서 진행 기록을 복사하세요.',
      'Allow 12 minutes after intermediate arrivals. Use the archive to transfer progress.'));
    add(intro, 'small', 'MOLIT TAGO / ' + db.sample + ' / KOGL Type 1 / iseohyun/transit / OpenStreetMap contributors (ODbL) / data.go.kr / KHS');
    const status = add(panel, 'article');
    status.dataset.key = 'deskNewsStatus';
    add(status, 'strong', city(s.at) + ' / ' + time(s.minute) + ' / ' + money(job.budget - s.spent));
    add(status, 'p', tr('복귀 ', 'Return to ') + city(job.home) + ' / ' + time(job.deadline) +
      tr(' / 승차 ', ' / Rides ') + s.rides + '/' + job.legs);
    if (snap.best) add(status, 'small', tr('최고 기록 ', 'Best ') + score(snap.best) + ' / ' + line(snap.best.current));
    const tools = add(status, 'nav');
    button(tools, 'NewsUndo', tr('되돌리기', 'Undo'), () => { game.seek(snap.cursor - 1); move(); }, !snap.cursor);
    button(tools, 'NewsRedo', tr('다시', 'Redo'), () => { game.seek(snap.cursor + 1); move(); }, !snap.redo);
    button(tools, 'NewsReset', tr('처음부터', 'Restart'), () => { game.seek(0); move(); }, !snap.cursor);
    if (snap.run.complete) {
      newspaper(snap);
      focus(status);
      return;
    }
    for (const [i, [town, kind]] of job.tasks.entries()) {
      const row = add(status, 'p', (filed(s, i) ? '✓ ' : '') + city(town) + ' / ' + tr(...subjects[kind]));
      if (s.at !== town || filed(s, i)) continue;
      for (const [v, story] of job.stories[i].entries()) {
        button(row, 'NewsStory' + i + '-' + v, story.name + ' / ' + minutes(story.minutes),
          () => choose([i, v]), s.minute + story.minutes > job.deadline);
      }
    }
    hints(snap);
    const pages = departures(s);
    focus(paging ? pages : status);
  }
  open(memory.current);
}
