import { tourMap } from './band-map.js';
import { streets, players, nights, paths, ready, has, roster, trace, step, plan, clock } from './band-walk.js';
import { arrange } from './band-score.js';
import { player } from './band-audio.js';
import { screen, map } from './band-scene.js';
import { archive } from './band-archive.js';
import { transferControls } from './transfer-controls.js';

const saves = nights.map(() => ({ ids: [], cursor: 0, concerts: 0, record: 0 }));
let index = 0;
export function bandPanel({ add, main, signal, tr, concerts, closeBook }) {
  const root = add(main, 'div');
  const { button } = transferControls(add, '');
  const name = i => tr(...players[i].name);
  const part = i => tr(...players[i].part);
  const place = i => tr(...streets[i].slice(0, 2));
  const mins = n => n + tr('분', ' min');
  let preview, frame, hint;
  function silence() {
    cancelAnimationFrame(frame);
    preview?.close();
    preview = null;
  }
  signal.addEventListener('abort', silence, { once: true });
  function heading(text) {
    silence();
    root.replaceChildren();
    const title = add(root, 'h2', text);
    title.tabIndex = -1;
    title.style.scrollMarginTop = '86px';
    title.focus({ preventScroll: true });
    title.scrollIntoView({ block: 'nearest' });
  }
  const guide = concerts && (() => {
    heading(tr('오늘의 거리 공연', 'Street shows today'));
    tourMap(root, { add, button, tr, closeBook, signal, heading, guide }, concerts, walk);
  });
  const records = archive(root, { add, button, tr, signal, guide }, heading, walk);
  function walk() {
    const save = saves[index], night = nights[index];
    const states = trace(night, save.ids.slice(0, save.cursor));
    const state = states.at(-1);
    const i = players.findIndex(p => p.at === state.at);
    const here = ready(night, state);
    heading(tr('하나씩 늘어나는 합주', 'A band that gathers'));
    const lineup = add(root, 'nav');
    for (const [k, item] of nights.entries()) {
      const b = button(lineup, 'bandNight' + k, (saves[k].concerts ? '✓ ' : '') + tr(...item.title), () => {
        index = k;
        hint = undefined;
        walk();
      });
      b.setAttribute('aria-pressed', String(k === index));
    }
    button(lineup, 'bandArchive', tr('공연 보관함', 'Concert archive'), records.library);
    if (guide) button(lineup, 'bandGuide', tr('오늘의 거리 공연', 'Street shows today'), guide);
    const brief = add(root, 'article');
    const status = add(brief, 'strong', clock(state.minute) + ' / ' + place(state.at));
    status.dataset.key = 'bandStatus';
    add(brief, 'p', '★ ' + place(night.stage) + ' ' + clock(night.doors) + ' / ' +
      night.goal.map(k => (has(state, k) ? '✓ ' : '') + part(k)).join(', '));
    add(brief, 'small', tr('가상 골목에서 연주자를 초대하세요. 대화는 6분이고 일찍 가면 기다립니다. 선 위 숫자는 걸리는 시간입니다.',
      'Invite musicians in this fictional neighbourhood. Each chat takes six minutes. Arrive early to wait. Paths show walking minutes.'));
    if (save.concerts) add(brief, 'small', tr('공연 ', 'Shows ') + save.concerts + tr(' / 최다 관객 ', ' / Record crowd ') + save.record);
    const tools = add(root, 'nav');
    function seek(n) {
      hint = undefined;
      save.cursor = n;
      walk();
    }
    button(tools, 'bandUndo', tr('한 걸음 전', 'Undo'), () => seek(save.cursor - 1)).disabled = !save.cursor;
    button(tools, 'bandRedo', tr('다시 진행', 'Redo'), () => seek(save.cursor + 1)).disabled = save.cursor === save.ids.length;
    button(tools, 'bandReset', tr('처음으로', 'Restart'), () => seek(0)).disabled = !save.cursor;
    function advance(id) {
      if (!step(night, state, id)) return;
      if (hint?.ids[0] === id) hint.ids.shift();
      else hint = undefined;
      save.ids.splice(save.cursor, Infinity, id);
      save.cursor++;
      walk();
    }
    if (here) {
      button(root, 'bandStage', tr('무대에 오르기', 'Take the stage'), () => {
        records.perform(index, save.ids.slice(0, save.cursor), state, null, stats => {
          save.concerts++;
          save.record = Math.max(save.record, stats.listeners);
        });
      }).className = 'go';
    }
    const nav = add(root, 'nav');
    for (const full of [false, true]) {
      button(nav, full ? 'bandFull' : 'bandPlan', full ? tr('더 많은 멤버', 'Largest band') : tr('빠른 길', 'Quick route'), () => {
        hint = plan(night, state, full);
        walk();
      });
    }
    const describe = id => id === 'invite' ? tr('초대', 'Invite') :
      id === 'practice' ? tr('연습', 'Practice') : place(id);
    if (hint === null) {
      let n = save.cursor - 1;
      while (n > 0 && !plan(night, states[n])) n--;
      add(root, 'p', tr('지금은 공연에 늦습니다.', 'Too late to make the show.'), 'warn');
      button(root, 'bandRecover', tr('돌아가기 / ', 'Return to ') + place(states[n].at) + ' ' + clock(states[n].minute), () => seek(n));
    } else if (hint?.ids.length) {
      const next = hint.ids[0];
      button(root, 'bandFollow', tr('다음 / ', 'Next / ') + describe(next), () => advance(next)).className = 'go';
      add(root, 'small', hint.ids.map(describe).join(' → ') + ' / ' + clock(hint.s.minute));
    }
    const g = screen(root, add, tr('골목길 지도', 'Neighbourhood paths'));
    map(g, night, state, tr, hint?.ids[0]);
    const band = add(root, 'article');
    const list = add(band, 'strong', roster(state).map(part).join(' + '));
    list.dataset.key = 'bandRoster';
    if (save.ids[save.cursor - 1] === 'invite') add(band, 'p', name(i) + ' / ' + tr(...players[i].line));
    if (state.practiced) add(band, 'small', tr('연습 완료', 'Rehearsed'), 'ok');
    const listen = tr('두 마디 듣기', 'Hear two bars');
    const play = button(band, 'bandPreview', listen, () => {
      if (preview) {
        silence();
        play.textContent = listen;
        return;
      }
      preview = player(arrange(index, state));
      if (!preview.start(true, 8)) {
        silence();
        play.textContent = tr('소리 사용 불가', 'Sound unavailable');
        return;
      }
      play.textContent = tr('듣기 중지', 'Stop preview');
      function poll() {
        if (preview.tick() >= 8) {
          silence();
          play.textContent = listen;
        } else frame = requestAnimationFrame(poll);
      }
      poll();
    });
    if (i > 0 && !has(state, i)) {
      const next = step(night, state, 'invite');
      const msg = next ? tr('초대 / ', 'Invite / ') + name(i) + ' → ' + clock(next.minute) : tr('이미 떠났어요', 'Already gone');
      button(band, 'bandInvite', msg, () => advance('invite')).disabled = !next;
    }
    if (state.at === 4 && !state.practiced) {
      add(band, 'small', tr('둘 이상 함께 연습하면 더 많은 관객이 머뭅니다.', 'Rehearse with a partner to keep more listeners.'));
      button(band, 'bandPractice', tr('연습 / ', 'Practice / ') + mins(15), () => advance('practice')).disabled = !step(night, state, 'practice');
    }
    const choices = add(root, 'nav');
    for (const { to, cost } of paths(state.at)) {
      button(choices, 'bandWalk' + to, place(to) + ' / ' + mins(cost), () => advance(to)).disabled = !step(night, state, to);
    }
    for (const [k, p] of players.entries()) {
      if (!k) continue;
      const row = add(root, 'article');
      const [open, close] = night.windows[k];
      add(row, 'strong', (night.goal.includes(k) ? '★ ' : '') + name(k) + ' / ' + part(k));
      add(row, 'small', place(p.at) + ' / ' + clock(open) + ' ~ ' + clock(close));
      if (has(state, k)) add(row, 'small', tr('참가 확정', 'Confirmed'), 'ok');
      else if (state.minute + 6 > close) add(row, 'small', tr('초대 마감', 'Closed'), 'warn');
    }
  }
  walk();
}
