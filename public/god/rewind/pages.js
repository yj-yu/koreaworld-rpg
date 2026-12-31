import { alley } from './alley.js';
import { put, block, action, choice, heading, stat, detail, field } from './paper.js';

export function casebook(parent, ui) {
  const { word, tr, folder, files, render, open } = ui;
  put(parent, 'p', word('intro'), 'rw-intro');
  const size = block(parent, 'rw-row');
  size.setAttribute('role', 'group');
  size.setAttribute('aria-label', word('level'));
  ['easy', 'normal', 'expert'].forEach((key, i) => {
    choice(size, word(key), i + 3 === folder.size, () => {
      folder.size = i + 3;
      render(key);
    }).dataset.key = key;
  });
  const complete = files.filter(file => folder.get(file)?.state.solved).length;
  heading(parent, word('cases') + '   ' + complete + ' / ' + files.length);
  const list = block(parent, 'rw-files');
  files.forEach((file, i) => {
    const game = folder.get(file);
    const solved = game?.state.solved;
    const button = action(list, '', () => open(file), solved ? 'rw-complete' : '');
    button.dataset.key = file.id;
    put(button, 'span', String(i + 1).padStart(2, '0'), 'rw-number');
    const inner = block(button, 'rw-blurb');
    put(inner, 'strong', tr(file.title));
    put(inner, 'span', tr(file.opening));
    put(button, 'span', word(solved ? 'done' : game ? 'current' : 'new'), 'rw-tag');
  });
  put(parent, 'p', word('memory'), 'rw-muted');
  put(parent, 'p', word('fiction'), 'rw-muted');
}

function testimony(parent, ui, id) {
  const { s, label } = ui;
  const { slot, person } = s.sources[id];
  const item = block(parent, 'rw-proof');
  put(item, 'small', '#' + (id + 1) + '   ' + label.hour(slot) + '   ' + label.people[person]);
  put(item, 'p', label.clue(s.clues[id]));
}

function clock(parent, ui) {
  const { s, label, word, changeHour, game } = ui;
  const controls = block(parent, 'rw-clock');
  const prev = action(controls, '−1 h', () => changeHour(s.time - 1, 'prev'));
  prev.setAttribute('aria-label', word('earlier'));
  prev.dataset.key = 'prev';
  prev.disabled = s.time === 0;
  const center = block(controls, 'rw-time');
  put(center, 'strong', label.hour(s.time));
  if (s.time === s.slot) put(center, 'span', word('scene'));
  const next = action(controls, '+1 h', () => changeHour(s.time + 1, 'next'));
  next.setAttribute('aria-label', word('later'));
  next.dataset.key = 'next';
  next.disabled = s.time === s.n - 1;
  const strip = block(parent, 'rw-row rw-strip');
  strip.setAttribute('role', 'group');
  strip.setAttribute('aria-label', word('clock'));
  for (let i = 0; i < s.n; i++) {
    const key = 'slot-' + i;
    const button = choice(strip, label.hour(i), i === s.time, () => changeHour(i, key));
    button.dataset.key = key;
    const station = game.unread(i, ui.follow);
    if (station) {
      const mark = put(button, 'span', '', 'rw-light');
      mark.setAttribute('aria-hidden', 'true');
      button.setAttribute('aria-label', label.hour(i) + ' ' + word('lead'));
    }
  }
}

export function replay(parent, ui) {
  const { s, game, word, label, render, go, follow, setFollow, advise } = ui;
  const main = block(parent, 'rw-two');
  const scene = block(main, 'rw-scene');
  alley(scene, s.file.start + s.time, s.file.id === 'bicycle' && s.time < s.slot);
  clock(scene, ui);
  const cue = block(scene, 'rw-guide');
  put(cue, 'span', '●  ' + word('lead'), 'rw-muted');
  action(cue, word('hint'), advise).disabled = game.options().length === 1;
  if (game.options().length === 1) {
    action(scene, word('ready') + ' →', () => go('report'), 'rw-main');
  }
  const list = block(main, 'rw-witnesses');
  if (follow != null) {
    action(list, '← ' + word('all'), () => setFollow(null));
  }
  for (let i = 0; i < s.n; i++) {
    if (follow != null && i !== follow) continue;
    const person = s.people[i];
    const ids = game.interviewsAt(s.time, i);
    const known = s.inspected.has(s.time * s.n + i);
    const row = block(list, 'rw-actor');
    const at = s.file.start + s.time;
    put(row, 'strong', label.people[i]);
    if (person.name || person.day[at]) {
      put(row, 'small', word('activity') + ' / ' + word(person.day[at] || 'unknown'));
    }
    if (ui.suggestion?.person === i && ui.suggestion.slot === s.time && !known) {
      put(row, 'p', word('suggested'), 'rw-tip');
    }
    const tools = block(row, 'rw-row');
    const key = 'hear-' + i;
    const listen = action(tools, word(known ? 'read' : 'listen'), () => {
      game.inspect(i);
      render(key);
    }, ids.length && !known ? 'rw-main' : '');
    listen.dataset.key = key;
    if (!ids.length) {
      listen.disabled = true;
      listen.textContent = word('empty');
    } else if (known) {
      listen.remove();
      for (const id of ids) testimony(row, ui, id);
      row.tabIndex = -1;
      row.dataset.key = key;
    }
    if (follow == null) action(tools, word('follow'), () => setFollow(i));
    else {
      heading(row, word('follow'));
      for (let t = 0; t < s.n; t++) {
        const available = game.unread(t, i);
        const knownIds = game.interviewsAt(t, i).filter(id => s.found.has(id));
        const button = action(row, label.hour(t) + '   ' +
          (person.name || person.day[s.file.start + t] ? word(person.day[s.file.start + t] || 'unknown') : word('actor')) +
          (available ? '   ●' : ''), () => ui.changeHour(t, 'hear-' + i), 'rw-track');
        button.disabled = t === s.time;
        if (t !== s.time) for (const id of knownIds) testimony(row, ui, id);
      }
    }
  }
  if (!s.scene.imported && s.people.some(p => !p.name)) put(parent, 'p', word('actorInfo'), 'rw-muted');
  detail(parent, word('how'), [word('rules'), word('rule2'), word('rule3')]);
}

export function evidence(parent, ui) {
  const { word, game, s, go } = ui;
  if (!s.found.size) put(parent, 'p', word('none'));
  for (const id of s.found) testimony(parent, ui, id);
  if (game.options().length === 1) action(parent, word('report'), () => go('report'), 'rw-main');
  else action(parent, word('replay'), () => go('replay'), 'rw-main');
}

export function notes(parent, ui) {
  const { word, game, s, label, render } = ui;
  put(parent, 'p', word('gridHelp'), 'rw-muted');
  const board = block(parent, 'rw-board');
  const table = put(board, 'table');
  const head = put(table, 'thead');
  const row = put(head, 'tr');
  put(row, 'th', word('clock')).scope = 'col';
  for (let i = 0; i < s.n; i++) {
    const h = put(row, 'th', label.hour(i).slice(0, 2), i === s.slot ? 'rw-incident' : '');
    h.scope = 'col';
  }
  const body = put(table, 'tbody');
  label.names.forEach((text, a) => {
    const r = put(body, 'tr', '', a === s.n ? 'rw-break' : '');
    put(r, 'th', text).scope = 'row';
    for (let i = 0; i < s.n; i++) {
      const col = put(r, 'td');
      const index = a * s.n + i;
      const key = 'mark-' + index;
      const cross = s.notes.has(index);
      const button = choice(col, cross ? '×' : '○', cross, () => {
        game.toggleNote(a, i);
        render(key);
      });
      button.dataset.key = key;
      button.setAttribute('aria-label', text + ' ' + label.hour(i));
    }
  });
  const tools = block(parent, 'rw-row');
  action(tools, word('undo'), () => {
    game.undo();
    render('undo');
  }).disabled = !s.edits.length;
  tools.firstChild.dataset.key = 'undo';
  action(tools, word('audit'), () => {
    const { remaining, conflict } = game.audit();
    output.replaceChildren();
    if (remaining) stat(output, word('match'), remaining);
    else {
      heading(output, word('clash'));
      for (const clue of conflict) {
        const id = s.clues.indexOf(clue);
        if (id < 0) put(output, 'p', word('pencil') + ' / ' + label.clue(clue));
        else testimony(output, ui, id);
      }
    }
    output.scrollIntoView({ block: 'nearest' });
  }, 'rw-main');
  const output = block(parent, 'rw-output');
  output.setAttribute('role', 'status');
  if (s.found.size) detail(parent, word('evidence'), [...s.found].map(id => label.clue(s.clues[id])));
}

export function report(parent, ui) {
  const { word, game, s, label, render, tr } = ui;
  if (s.solved) {
    const answer = s.timeline[s.slot];
    const tag = block(parent, 'rw-card');
    put(tag, 'small', word('solved'));
    put(tag, 'h3', label.people[answer.person] + ' → ' + label.places[answer.place]);
    put(tag, 'p', tr(s.sites[answer.place][1]));
    action(parent, word('route'), () => ui.go('route'), 'rw-main rw-trace');
    // A chapter may finish loading after the player has switched cases.
    // Only its original, still-mounted button can activate it.
    function chapter(key, loading, load) {
      const button = action(parent, word(key), async () => {
        button.disabled = true;
        button.textContent = word(loading);
        try {
          const show = await load();
          if (game === ui.game && button.closest('dialog')?.open) show(parent, ui);
        } catch {
          button.disabled = false;
          button.textContent = word('network');
        }
      }, 'rw-jump');
      button.dataset.key = key;
    }
    chapter('hearing', 'openingHearing', async () => (await import('./hearing-view.js')).crossExamine);
    chapter('clocks', 'openingClocks', async () => (await import('./clock-view.js')).syncClocks);
    chapter('sweep', 'openingSweep', async () => (await import('./sweep-view.js')).collectEvidence);
    const stats = block(parent, 'rw-row');
    stat(stats, word('hints'), s.hints.size);
    stat(stats, word('errors'), s.errors);
    stat(stats, word('deduce'), s.assisted?.size || 0);
    if (s.reconstructed) put(parent, 'p', word('verified'), 'rw-tip');
    heading(parent, word('why'), word('explain'));
    for (const id of s.reason) testimony(parent, ui, id);
    heading(parent, word('timeline'));
    s.timeline.forEach(({ person, place }, i) => {
      put(parent, 'p', label.hour(i) + '   ' + label.people[person] + ' → ' +
        label.places[place], i === s.slot ? 'rw-tip' : '');
    });
    if (!s.scene.imported) action(parent, word('restart'), () => ui.open(s.file, true), 'rw-main');
    return;
  }
  const pair = ui.pair;
  const content = block(parent, 'rw-report');
  field(content, word('who'), word('pick'), label.people, pair.person, value => {
    pair.person = value;
    status.textContent = '';
  });
  field(content, word('where'), word('pick'), label.places, pair.place, value => {
    pair.place = value;
    status.textContent = '';
  });
  const status = put(content, 'p', '', 'rw-tip');
  status.setAttribute('role', 'status');
  action(content, word('submit'), () => {
    const result = game.report(pair.person, pair.place);
    if (result.status === 'solved') render();
    else status.textContent = word(result.status);
  }, 'rw-main');
  if (s.found.size) detail(parent, word('evidence'), [...s.found].map(id => label.clue(s.clues[id])));
}
