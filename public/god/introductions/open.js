import { activityRail, noteMission } from './directory-panel.js';
import { cityPanel, openArchive, introducedCitizens } from './city-panel.js';
import { workshopRecords, visitWorkshop } from './relay-workshop.js';
import { programmePanel } from './festival-panel.js';
import { relayPanel, relayPort, visitRelay, leaveReview } from './relay-panel.js';
import { bulletinPanel, bulletinPort, visitBulletin } from './bulletin-panel.js';
import { crew, people, shows } from './crews.js';
import { assignmentBoard } from './allocation.js';
import { soloPanel, visitSolo, soloPort } from './solo.js';
import { pairPanel, visitPair, pairPort } from './pair-panel.js';
import { casePanel, releaseCase, visitCase, casePort } from './case-panel.js';
import { studioPanel, releaseStudio, visitStudio, receivedCases, draftPort } from './studio.js';
import { postPanel, finishPanel, personalRecords, receivedCards, visitChallenge } from './post-panel.js';

import { transferPanel } from './transfer-panel.js';

let mode = 'crew';

const boards = new Map();
const completed = new Map();
const extras = { workshop: workshopRecords, inbox: receivedCards, shelf: receivedCases, draft: draftPort };
const ports = {
  relay: relayPort, alerts: bulletinPort, solo: soloPort, pair: pairPort, cases: casePort,
  crew: {
    read(i) {
      const board = boards.get(i)?.board;
      if (!board) return null;
      const resume = board.save();
      if (resume[0].length === 1 && !completed.has(i)) return null;
      return [resume, completed.get(i)?.slice() ?? null];
    },
    install(i, { stage, board, proof }) {
      boards.set(i, { stage, board });
      if (proof) completed.set(i, proof);
    },
  },
};
let current = 0;
let active;
let wedding;
const activities = {
  band: () => import('./band-panel.js'),
  south: () => import('./south-panel.js'),
  dawn: () => import('./dawn-panel.js'),
  block: () => import('./block-panel.js'),
  snow: () => import('./snow-panel.js'),
  street: () => import('./street-panel.js'),
  swap: () => import('./swap-panel.js'),
};
const loaded = new Map();

function openActivity(id, ui) {
  const { tr, action, add, main, signal } = ui;
  if (loaded.has(id)) return loaded.get(id)(ui);
  const notice = add(main, 'p', tr('놀이 여는 중', 'Opening activity'));
  notice.setAttribute('role', 'status');
  activities[id]().then(module => {
    if (signal.aborted) return;
    notice.remove();
    const launch = module[id + 'Panel'];
    launch(ui);
    loaded.set(id, launch);
  }).catch(() => {
    if (signal.aborted) return;
    notice.remove();
    action(main, id + 'Retry', tr('다시 열기', 'Retry'), () => {});
  });
}
const minute = t => Math.floor((960 + t) / 60) + ':' + String(t % 60).padStart(2, '0');
const letter = i => String.fromCharCode(65 + i);

export function showNotebook(concerts) {
  if (active?.isConnected) return;
  const en = !!globalThis.__i18n?.on;
  const tr = (ko, english) => en ? english : ko;
  const name = i => en ? people[i].en : people[i].displayName;
  const dialog = document.createElement('dialog');
  active = dialog;
  dialog.setAttribute('aria-label', tr('소개 수첩', 'Introduction book'));
  dialog.className = 'si-notebook';
  const style = document.createElement('style');
  style.textContent = `
    .si-notebook{width:min(680px,95vw);max-width:95vw;max-height:91dvh;box-sizing:border-box;
      border:1px solid #668d89;background:#102126;color:#f1f8fa;border-radius:17px;
      padding:0;font:15px/1.5 system-ui,sans-serif;overscroll-behavior:contain;overflow:auto}
    .si-notebook::backdrop{background:#06111bd1}
    .si-notebook *{box-sizing:border-box;min-width:0;overflow-wrap:anywhere}
    .si-notebook main{padding:0 14px 16px}
    .si-notebook header,.si-notebook nav,.si-notebook section{display:flex;align-items:center;flex-wrap:wrap;gap:6px}
    .si-notebook header{position:sticky;top:0;background:#102126;padding:10px 0;z-index:1;justify-content:space-between}
    .si-notebook h2{font-size:18px;margin:0}
    .si-notebook article{background:#1a343c;border-radius:10px;padding:10px;margin:8px 0}
    .si-notebook button,.si-notebook select{max-width:100%;min-height:42px;
      background:#23434b;border:1px solid #5f858b;color:inherit;border-radius:9px;
      padding:6px 10px;font:inherit;cursor:pointer}
    .si-notebook select{flex:1 1 180px;width:100%}
    .si-notebook button:disabled{opacity:.52;cursor:default}
    .si-notebook button[aria-pressed=true],.si-notebook .go{background:#a6efd0;color:#092924}
    .si-notebook :focus-visible{outline:3px solid #ffd47e;outline-offset:1px}
    .si-notebook p{margin:6px 0}
    .si-notebook small{display:block;color:#c0dcdf;font-size:13px}
    .si-notebook .warn{color:#ffce96}
    .si-notebook .ok{color:#a6efd0}
    .si-notebook nav.si-rail{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:thin;
      overscroll-behavior-inline:contain;padding:3px 1px 6px;margin-bottom:7px;scroll-padding:4px}
    .si-rail button{flex:none;white-space:nowrap}
    .si-notebook header h2{flex:1;font-size:clamp(14px,4vw,18px)}
    .si-chooser input{display:block;width:100%;min-height:44px;padding:8px;border-radius:8px;
      font:16px system-ui;color:inherit;background:#162f39;border:1px solid #62908a;margin:6px 0}
    .si-chooser .si-choice{padding:6px 0;border-bottom:1px solid #315059}
    .si-choice .si-launch{flex:1 1 140px;text-align:left}
    .si-choice button:not(.si-launch){min-width:40px;padding:4px;font-size:20px}
    .si-chooser small{margin:4px 0}
    .si-chooser article .go{display:block;margin:6px 0}
    .si-chooser button{scroll-margin-top:76px}
    .si-notebook summary{padding:6px 0;cursor:pointer}
  `;
  const main = document.createElement('main');
  dialog.append(style, main);
  document.body.append(dialog);
  dialog.addEventListener('keydown', e => e.stopPropagation());
  let controller;
  dialog.addEventListener('close', () => {
    controller?.abort();
    if (active === dialog) {
      leaveReview();
      releaseStudio();
      active = null;
      releaseCase();
    }
    dialog.remove();
    globalThis.__i18n?.releaseDetached?.();
  }, { once: true });

  function add(parent, type, text, className) {
    const el = document.createElement(type);
    if (text != null) el.textContent = text;
    if (className) el.className = className;
    parent.append(el);
    return el;
  }
  let plans, index = 0;
  function action(parent, key, text, fn, disabled = false) {
    const button = add(parent, 'button', text);
    button.type = 'button';
    button.dataset.key = key;
    button.disabled = disabled;
    button.onclick = () => { fn(); if (dialog.open) draw(key); };
    return button;
  }
  function select(parent, key, label, values, value, change) {
    const picker = add(parent, 'select');
    picker.setAttribute('aria-label', label);
    picker.dataset.key = key;
    values.forEach((v, i) => {
      const option = add(picker, 'option', v);
      option.value = String(i);
    });
    picker.value = String(value);
    picker.onchange = () => { change(Number(picker.value)); draw(key); };
    return picker;
  }
  const line = route => route.visits.map(v => (v.ride ? '🚲 ' : '') + name(v.id)).join(' → ');
  const total = plan => minute(plan.finish) + ' / 🚲 ' + plan.tickets + ' / ' + plan.metres + ' m';
  function details(parent, route) {
    const el = add(parent, 'details');
    add(el, 'summary', total(route));
    for (const visit of route.visits) {
      const wait = visit.start - visit.arrival;
      const travel = visit.ride ? tr('자전거', 'Bike') : tr('도보', 'Walk');
      add(el, 'small', travel + ' ' + visit.metres + ' m' +
        (wait ? tr(' / 대기 ', ' / Wait ') + wait + tr('분', ' min') : ''));
      add(el, 'div', minute(visit.start) + ' ~ ' + minute(visit.end) + ' ' + name(visit.id));
    }
  }
  function navigate(next, index) {
    noteMission(next, index);
    if (next === 'inbox') {
      visitChallenge(index);
      next = 'post';
    }
    if (next === 'guest') {
      index = receivedCases.read(index);
      next = 'cases';
    }
    if (next === 'draft') next = 'studio';
    if (next === 'studio') visitStudio(index);
    if (next === 'cases') visitCase(index);
    if (next === 'solo') visitSolo(index);
    if (next === 'relay') visitRelay(index);
    if (next === 'alerts') visitBulletin(index);
    if (next === 'pair') visitPair(index);
    if (next === 'crew') {
      current = index;
      plans = null;
    }
    if (next === 'team' || next === 'design') {
      visitWorkshop(next, index);
      next = 'relay';
    }
    if (next === 'cityArchive') {
      openArchive();
      next = 'city';
    }
    mode = next;
  }
  function draw(key) {
    controller?.abort();
    controller = new AbortController();
    if (mode !== 'relay') leaveReview();
    if (mode !== 'studio') releaseStudio();
    if (mode !== 'cases') releaseCase();
    const scroll = dialog.scrollTop;
    main.replaceChildren();
    const header = add(main, 'header');
    add(header, 'h2', tr('연남동 소개 수첩', 'Yeonnam introductions'));
    activityRail({ main, header, add, tr, mode, ports, dialog, signal: controller.signal,
      go(id, task) {
        if (task == null) mode = id;
        else navigate(id, task);
        draw(id);
      },
    });
    action(header, 'exit', tr('닫기', 'Close'), () => dialog.close());
    const ui = { concerts, closeBook: () => dialog.close(), introduced: introducedCitizens, main, tr, action, select, add, minute, signal: controller.signal, navigate, finishPanel };
    if (mode === 'journal') programmePanel(ui, ports);
    else if (mode === 'city') cityPanel(ui);
    else if (Object.hasOwn(activities, mode)) openActivity(mode, ui);
    else if (mode === 'wedding' && wedding) {
      wedding.weddingPanel(ui, introducedCitizens).catch(() => {
        if (!ui.signal.aborted) action(main, 'weddingRetry', tr('청첩장 다시 열기', 'Retry invitation'), () => {});
      });
    }
    else if (mode === 'wedding') {
      const notice = add(main, 'p', tr('청첩장을 펼치는 중', 'Opening invitation'));
      notice.setAttribute('role', 'status');
      import('./wedding-panel.js').then(async module => {
        if (ui.signal.aborted) return;
        notice.remove();
        wedding = module;
        await module.weddingPanel(ui, introducedCitizens);
      }).catch(() => {
        if (ui.signal.aborted) return;
        notice.remove();
        action(main, 'weddingRetry', tr('청첩장 다시 열기', 'Retry invitation'), () => {});
      });
    }
    else if (mode === 'solo') soloPanel(ui);
    else if (mode === 'relay') relayPanel(ui);
    else if (mode === 'alerts') bulletinPanel(ui);
    else if (mode === 'pair') pairPanel(ui);
    else if (mode === 'studio') studioPanel(ui);
    else if (mode === 'cases') casePanel(ui);
    else if (mode === 'transfer') transferPanel(ui, ports, personalRecords, extras);
    else if (mode === 'post') postPanel(ui);
    else crewPanel(ui);
    const newPage = (key?.startsWith('south') && key !== 'southVia') || key === 'dawn' || key === 'snow' || key === 'block' || (key?.startsWith('street') && key !== 'streetStart') || (key?.startsWith('swap') && key !== 'swapHint' && key !== 'swapStreet' && !key.startsWith('swapGreet')) || ['wedding', 'wedDispatch', 'wedCeremony', 'wedReplace'].includes(key) || key?.startsWith('wedGift') || key?.startsWith('wedToast') || key?.startsWith('outingPick') || key?.startsWith('cityResume') || key?.startsWith('pickContract') || ['outingSearch', 'inviteExit', 'inviteResume', 'inviteStart', 'meetBoard', 'returnBoard', 'contractNext', 'clearContract', 'cityTeam', 'meetNext', 'meetSelect', 'meetDay', 'meetHost', 'cityArchive', 'openArchive', 'weekToggle', 'toWeek', 'weekStart0', 'weekStart1', 'cityDay', 'citySimple', 'dayNext', 'dayTarget', 'dayKind', 'dayFollow', 'city', 'cityNext', 'cityTask', 'cityLevel', 'openWorkshop', 'returnWorkshop', 'tryShift', 'standardRelay', 'journal', 'suggestMission', 'episode', 'nextChapter', 'prevChapter', 'film', 'leaveFilm', 'checkRun', 'editFilm', 'relay', 'shift', 'nextShift', 'advanceShift', 'alerts', 'bulletin', 'nextDesk', 'transfer', 'continueTrip', 'press', 'makeCase', 'builtIn', 'exitStudio', 'testCase', 'resumeShared', 'firstRun', 'cases', 'case', 'caseNext', 'judge', 'post', 'reviewCard', 'playCard', 'crew', 'solo', 'pair', 'duet', 'nextPair', 'resetPair', 'show', 'request', 'next', 'restart', 'rewind'].includes(key) ||
      key?.startsWith('dayVisit') || key?.startsWith('introduce') || key?.startsWith('guestShift') || key?.startsWith('chapter') || key?.startsWith('match') || key?.startsWith('deskMove') || key?.startsWith('openShared') || key?.startsWith('pairVisit') || key?.startsWith('visit') || key?.startsWith('back');
    dialog.scrollTop = newPage ? 0 : scroll;
    if (key) {
      const control = main.querySelector('[data-key="' + key + '"]');
      const fallback = main.querySelector('[data-key="' + ({ south: 'south', dawn: 'dawn', snow: 'snow', block: 'block', street: 'street', swap: 'swap', wedding: 'wedding', city: 'city', journal: 'episode', relay: main.querySelector('[data-key="leaveFilm"],[data-key="returnWorkshop"],[data-key="standardRelay"],[data-key="shift"]')?.dataset.key, alerts: 'bulletin', transfer: 'transfer', studio: 'library', cases: 'press', post: 'inbox', solo: 'request', crew: 'compare', pair: 'duet' })[mode] + '"]');
      (control && !control.disabled ? control : fallback)?.focus({ preventScroll: true });
    }
  }
  function crewPanel(ui) {
    const bar = add(main, 'nav');
    select(bar, 'show', tr('공연 준비', 'Rehearsals'), shows.map((s, i) =>
      (completed.has(i) ? '✓ ' : '') + (i + 1) + '. ' + (en ? s.en : s.ko)), current,
    i => { current = i; plans = null; });
    add(bar, 'strong', completed.size + ' / ' + shows.length);
    if (!boards.has(current)) {
      const stage = crew(shows[current]);
      boards.set(current, { stage, board: assignmentBoard(stage) });
    }
    const { stage, board } = boards.get(current);
    const state = board.snapshot();
    const edit = fn => () => { fn(); plans = null; };
    add(main, 'p', tr('서점에서 출발해 공연팀을 만나세요. 한 사람은 한 번에 한 팀원만 만납니다. 자전거 표 한 장으로 가장 긴 구간을 달립니다.',
      'Start at the bookshop and reach the stage crew. Each contact sees one volunteer at a time. One bike pass covers the longest leg.'));
    if (stage.closed) {
      const [id, a, b] = stage.closed;
      add(main, 'small', name(id) + tr(' 휴식 ', ' on break ') + minute(a) + ' ~ ' + minute(b));
    }
    const report = add(main, 'article');
    report.setAttribute('role', 'status');
    add(report, 'strong', tr('마감 ', 'Deadline ') + minute(stage.deadline) + ' / 🚲 ' + stage.budget);
    add(report, 'div', tr('현재 ', 'Now ') + total(state), state.ok ? 'ok' : 'warn');
    for (const c of state.clashes) {
      add(report, 'div', letter(c.left) + ' + ' + letter(c.right) + ' / ' + name(c.id) +
        tr(' 약속 겹침 ', ' double booked ') + minute(c.start) + ' ~ ' + minute(c.end), 'warn');
    }
    if (state.short) add(report, 'div', tr('부족한 자전거 표 ', 'Missing bike passes ') + state.short, 'warn');
    if (state.late) add(report, 'div', tr('마감 초과 ', 'Over deadline ') + state.late + tr('분', ' min'), 'warn');
    if (state.ok) {
      if (completed.has(current)) add(report, 'strong', tr('공연 준비 완료', 'Rehearsal ready'), 'ok');
      else action(report, 'confirm', tr('배차 확정', 'Confirm crew'), () => completed.set(current, [...state.picks])).className = 'go';
    }
    finishPanel(ui, main, 'crew', current, state.ok && completed.has(current) ? state.picks : null);
    const tools = add(main, 'nav');
    action(tools, 'undo', tr('되돌리기', 'Undo'), edit(board.undo), !state.undo);
    action(tools, 'redo', tr('다시 실행', 'Redo'), edit(board.redo), !state.redo);
    action(tools, 'reset', tr('초기 배차', 'Reset'), edit(board.reset));
    action(tools, 'compare', plans ? tr('비교 닫기', 'Hide options') : tr('배차 비교', 'Compare routes'), () => {
      plans = plans ? null : board.preview();
      index = 0;
    });
    if (plans?.length) {
      const card = add(main, 'article');
      const plan = plans[index];
      select(card, 'plan', tr('배차 후보', 'Proposal'), plans.map((p, i) =>
        (i + 1) + '. ' + total(p) + tr(' / 변경 ', ' / Changes ') + p.edits), index, i => { index = i; });
      if (plan.removed.length) add(card, 'p', tr('이 후보는 고정 해제가 필요합니다. ', 'This option needs these locks released. ') +
        plan.removed.map(letter).join(', '), 'warn');
      for (const { i, from, to } of plan.changes) {
        const menu = stage.jobs[i].menu;
        add(card, 'small', letter(i) + ' / ' + line(menu[from]));
        add(card, 'strong', '↳ ' + line(menu[to]), 'ok');
        details(card, menu[to]);
      }
      if (plan.edits) action(card, 'apply', plan.removed.length ? tr('고정 해제 후 적용', 'Release and apply') :
        tr('함께 변경', 'Apply together'), edit(plan.apply)).className = 'go';
      else add(card, 'p', tr('지금 배차를 유지합니다.', 'Keep the current routes.'));
    }
    stage.jobs.forEach((job, i) => {
      const row = add(main, 'article');
      const label = letter(i) + ' / ' + minute(job.start) + ' → ' + name(job.target);
      add(row, 'strong', label);
      const fields = add(row, 'section');
      const locked = state.fixed.includes(i);
      select(fields, 'route' + i, label, job.menu.map(line), state.picks[i],
        j => { board.select(i, j); plans = null; }).disabled = locked;
      const pin = action(fields, 'pin' + i, tr('고정', 'Lock') + ' ' + letter(i), edit(() => board.pin(i)));
      pin.setAttribute('aria-pressed', String(locked));
      details(row, job.menu[state.picks[i]]);
    });
    add(main, 'small', tr('가상의 공연 일정입니다. 기록은 이 탭에서만 유지됩니다.',
      'Fictional rehearsal. Progress stays in this tab.'));
  }
  draw();
  dialog.showModal();
}
