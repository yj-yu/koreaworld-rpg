import { button, element, select } from '../directory-controls.js';
import { floor } from './floor.js';
import { cellName, rehearse } from './blocking.js';
import { plays, localPlay } from './repertoire.js';
import { programme, performance, restorePerformance } from './season.js';
import { projectionist } from './walk.js';

const shelfKey = 'koop.shadow.programme.v1';

function player(parent, t, signal) {
  const box = element('details', parent, null, 'st-projection');
  const title = element('summary', box);
  const canvas = element('canvas', box);
  canvas.width = 1600;
  canvas.height = 900;
  const readout = element('span', box);
  const time = element('input', box);
  time.type = 'range';
  time.min = 0;
  time.step = 1;
  time.setAttribute('aria-label', t('공연 시간 위치', 'Performance position'));
  const controls = element('div', box, null, 'st-tools');
  const replay = button(controls, '', () => projector.toggle());
  button(controls, t('첫 동작으로', 'To the beginning'), () => projector.seek(0));
  const rate = select(controls, [.5, 1, 2, 4].map(n => [n, n + '×']));
  rate.value = '1';
  rate.setAttribute('aria-label', t('관람 속도', 'Playback speed'));
  rate.onchange = () => projector.setSpeed(Number(rate.value));
  const projector = projectionist(canvas, signal, event => {
    time.max = event.duration;
    time.value = Math.round(event.time);
    const text = event.playing ? t('잠시 멈춤', 'Pause show') : t('장면 재생', 'Play scene');
    if (replay.textContent !== text) replay.textContent = text;
    const label = cellName(event.at) + ' / ' + t('무대 동작 ', 'Stage move ') + event.move;
    if (readout.textContent !== label) readout.textContent = label;
  });
  time.oninput = () => projector.seek(time.valueAsNumber);
  box.ontoggle = () => { if (!box.open) projector.pause(); };
  function load(scene, game, show = false) {
    title.textContent = t('그림자 상영 / ', 'Projection / ') + t(...scene.title);
    canvas.setAttribute('aria-label', t(...scene.model.name) + ' / ' + t(...scene.title));
    projector.load(scene, game.changes, !show);
    if (show) {
      box.open = true;
      box.scrollIntoView({ block: 'nearest' });
      projector.play();
    }
  }
  return { box, load, pause: projector.pause };
}

function exchange(parent, t, accept) {
  const box = element('details', parent, null, 'st-scripts');
  element('summary', box, t('공연 진행 코드', 'Production codes'));
  element('p', box, t('다른 기기에서 이어 가거나 친구와 동선을 나눕니다. 불러오면 같은 작품의 진행 상황을 바꾸지만 기존 결말 기록은 남습니다.',
    'Continue on another device or share your route. Loading replaces the same production’s current run but keeps previous endings.'));
  const code = element('textarea', box);
  code.readOnly = true;
  code.setAttribute('aria-label', t('현재 공연 코드', 'Current production code'));
  code.onfocus = () => code.select();
  const input = element('textarea', box);
  input.maxLength = 514;
  input.setAttribute('aria-label', t('불러올 공연 코드', 'Production code to load'));
  const preview = element('output', box);
  const apply = button(box, t('이 동선으로 이어 가기', 'Continue with this route'), () => {
    if (!accept(input.value.trim())) return;
    input.value = '';
    inspect();
    box.open = false;
  });
  function inspect() {
    const record = restorePerformance(input.value.trim());
    apply.disabled = !record;
    preview.textContent = record ? t(...record.play.title) + ' / ' + record.receipts.length + ' / 4' :
      input.value ? t('다시 재생할 수 없는 기록입니다.', 'This record cannot be replayed.') : '';
  }
  inspect();
  input.oninput = inspect;
  return run => { code.value = run.code; };
}

export function playhouse(parent, t, signal, district) {
  const root = element('section', parent, null, 'st-playhouse');
  root.hidden = true;
  const heading = element('div', root, null, 'st-head');
  element('strong', heading, t('창작 순회 공연', 'Original touring plays'));
  const total = element('span', heading);
  const pick = select(root, plays.map((play, i) => [String(i), t(...play.title)]));
  pick.setAttribute('aria-label', t('공연할 극본', 'Choose production'));
  const context = element('small', root);
  const summary = element('p', root);
  const sceneName = element('strong', root);
  const story = element('p', root);
  const choice = element('div', root, null, 'st-deck st-forks');
  const stage = floor(root, t, render);
  const commit = button(root, '', () => {
    if (!run.submit()) return;
    if (run.report.complete) book.archive.remember(run);
    render();
    sceneName.scrollIntoView({ block: 'nearest' });
  });
  commit.className = 'st-curtain';
  const viewer = player(root, t, signal);
  const history = element('div', root, null, 'st-tools st-previous');
  const actions = element('div', root, null, 'st-tools');
  const back = button(actions, t('앞 장면으로', 'Previous scene'), () => {
    if (run.rewind()) render();
  });
  const reset = button(actions, t('다시 공연', 'New performance'), () => {
    if (run.game?.status.moves || run.receipts.length) {
      warning.hidden = false;
      return;
    }
    fresh();
  });
  const warning = element('div', root, null, 'st-tools st-warning');
  element('span', warning, t('이 작품의 진행 중인 동선을 지울까요?', 'Clear this production’s current route?'));
  button(warning, t('동선 초기화', 'Clear route'), fresh);
  button(warning, t('계속 진행', 'Keep playing'), () => { warning.hidden = true; });
  const status = element('small', root);
  const code = exchange(root, t, text => {
    const next = book.replace(text);
    if (!next) return false;
    run = next;
    render();
    return true;
  });
  const cabinet = element('details', root, null, 'st-endings');
  const legend = element('summary', cabinet);
  const cards = element('div', cabinet, null, 'st-deck');
  let storage, snapshot;
  try {
    storage = window.localStorage;
    snapshot = storage.getItem(shelfKey);
  } catch { /* The programme is still playable with codes. */ }
  const book = programme(snapshot);
  let run = book.resume(localPlay(district));
  function fresh() {
    run = book.replace(performance(run.index).code);
    render();
  }
  function save() {
    const text = book.snapshot;
    try {
      if (storage && text !== snapshot) {
        if (storage.getItem(shelfKey) !== snapshot) {
          status.textContent = t('다른 탭에서 공연을 바꿨습니다. 진행 코드를 보관한 뒤 다시 여세요.',
            'Another tab changed the programme. Save your code and reopen.');
          return;
        }
        storage.setItem(shelfKey, text);
        snapshot = text;
      }
    } catch { storage = null; }
    status.textContent = storage ? t('이 기기에 공연 동선을 보관합니다.', 'Routes kept on this device.') :
      t('기기에 저장할 수 없습니다. 진행 코드를 복사해 두세요.', 'Device storage unavailable. Copy your production code.');
  }
  function archive() {
    legend.textContent = t('결말 수첩 ', 'Endings ') + book.archive.size + ' / ' + plays.length * 3;
    cards.replaceChildren();
    const entries = book.archive.entries;
    for (const [i, play] of plays.entries()) {
      const card = element('div', cards, null, 'st-record');
      element('strong', card, t(...play.title));
      for (const [end, prose] of play.endings.entries()) {
        const best = entries.find(entry => entry.index === i && entry.ending === end);
        const tag = [t('별 세 개', 'Three stars'), t('별 두 개', 'Two stars'), t('별 한 개 이하', 'At most one star')][end];
        if (!best) {
          element('small', card, '◇ ' + tag);
          continue;
        }
        element('span', card, '◆ ' + tag + ' / ' + best.stars + ' / 12');
        element('p', card, t(...prose));
        const exportCode = element('input', card);
        exportCode.readOnly = true;
        exportCode.setAttribute('aria-label', t(...play.title) + ' / ' + tag);
        exportCode.value = best.code;
        exportCode.onfocus = () => exportCode.select();
      }
    }
  }
  function render() {
    const { report, play, scene, receipts } = run;
    warning.hidden = true;
    pick.value = String(run.index);
    total.textContent = receipts.length + ' / 4   ★ ' + report.requests + '   ' + report.stars + ' / 12';
    context.textContent = t(...play.district) + (run.index === localPlay(district) ?
      t(' / 이 지역 추천작', ' / Local pick') : '');
    summary.textContent = t(...play.call);
    summary.hidden = !!receipts.length;
    choice.replaceChildren();
    viewer.pause();
    if (scene) {
      sceneName.textContent = (receipts.length + 1) + ' / ' + t(...scene.title) + ' / ' + t(...scene.model.name);
      story.textContent = t(...scene.story);
      viewer.load(scene, run.game);
    } else if (report.complete) {
      sceneName.textContent = (report.encore ? t('기립 박수', 'Standing ovation') : t('막을 내립니다', 'Curtain call')) +
        ' / ' + report.steps + t('회 이동', ' moves');
      story.textContent = t(...play.endings[report.ending]);
    } else {
      sceneName.textContent = t('두 번째 장면을 고르세요.', 'Choose the second scene.');
      story.textContent = t('선택한 길에 따라 주인공과 무대가 달라집니다.', 'Each path has a different player and stage.');
      for (const [i, fork] of play.choices.entries()) {
        button(choice, t(...fork), () => { if (run.choose(i)) render(); });
      }
    }
    stage.present(run);
    commit.hidden = !run.game?.status.complete;
    commit.textContent = receipts.length === 3 ? t('공연 마치기', 'Finish production') : t('장면 확정', 'Commit scene');
    back.disabled = !receipts.length;
    reset.disabled = !receipts.length && !run.game?.status.moves;
    history.replaceChildren();
    for (const row of receipts) {
      const act = play.scenes[row.scene];
      button(history, '▷ ' + t(...act.title), () => viewer.load(act, rehearse(act.board, row.code), true));
    }
    if (!scene) {
      const last = receipts.at(-1);
      const act = play.scenes[last.scene];
      viewer.load(act, rehearse(act.board, last.code));
    }
    code(run);
    if (cabinet.open) archive();
    else legend.textContent = t('결말 수첩 ', 'Endings ') + book.archive.size + ' / ' + plays.length * 3;
    save();
  }
  cabinet.ontoggle = () => { if (cabinet.open) archive(); };
  pick.onchange = () => { run = book.resume(Number(pick.value)); render(); };
  return {
    root,
    open() { root.hidden = false; render(); },
    hide() { viewer.pause(); root.hidden = true; },
    get current() { return run; },
    get archive() { return book.archive.entries; },
  };
}
