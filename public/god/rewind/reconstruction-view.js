import { put, block, field, action, heading, stat, detail } from './paper.js';

function citations(parent, ui, list) {
  const { label, s, word } = ui;
  for (const clue of list) {
    const index = s.clues.indexOf(clue);
    const source = index < 0 ? word('claim') : '#' + (index + 1);
    put(parent, 'p', source + '   ' + label.clue(clue));
  }
}

function outcome(parent, ui, result) {
  const { word, label, game, go, s } = ui;
  heading(parent, word(result.status));
  switch (result.status) {
    case 'clash':
      citations(parent, ui, result.core);
      break;
    case 'alternative':
      result.example.forEach(({ person, place }, t) => {
        const different = person !== game.board.locate(0, t) || place !== game.board.locate(1, t);
        put(parent, 'p', label.hour(t) + '   ' + label.people[person] + ' → ' +
          label.places[place], different ? 'rw-tip' : '');
      });
      break;
    case 'unfinished':
      stat(parent, word('match'), result.count);
      break;
    case 'verified':
      action(parent, word('report'), () => {
        ui.pair = { person: game.board.locate(0, s.slot), place: game.board.locate(1, s.slot) };
        go('report');
      }, 'rw-main');
      return;
  }
  if (game.histories() > 1) action(parent, word('replay'), () => go('replay'));
}

export function reconstruct(parent, ui) {
  const { s, word, game, label } = ui;
  const board = game.board;
  heading(parent, word('whole'), word('swap'));
  const layout = block(parent, 'rw-study');
  const desk = block(layout, 'rw-desk');
  const inputs = [];
  for (let t = 0; t < s.n; t++) {
    const pair = block(desk, 'rw-pair');
    put(pair, 'strong', label.hour(t), t === s.slot ? 'rw-incident' : '');
    [label.people, label.places].forEach((options, track) => {
      const title = label.hour(t) + ' ' + word(track ? 'where' : 'who');
      const select = field(pair, '', word('pick'), options, board.locate(track, t), value => {
        board.assign(track, t, value);
        refresh();
      });
      select.setAttribute('aria-label', title);
      inputs.push({ select, track, t });
    });
  }
  const edit = block(desk, 'rw-row');
  const undo = action(edit, word('takeBack'), () => { board.undo(); refresh(); });
  const redo = action(edit, word('redo'), () => { board.redo(); refresh(); });
  action(edit, word('erase'), () => { board.clear(); refresh(); });
  const compare = block(desk, 'rw-row');
  action(compare, word('saveGuess'), () => {
    board.save();
    refresh();
    put(output, 'p', word('savedGuess'));
  });
  const recall = action(compare, word('recall'), () => { board.recall(); refresh(); });
  const tools = block(desk, 'rw-row');
  action(tools, word('deduce'), () => {
    output.replaceChildren();
    const hint = game.explainBoard();
    if (hint) {
      heading(output, label.clue(hint.point), word('because'));
      citations(output, ui, hint.reasons);
    } else put(output, 'p', word('noInference'));
    output.scrollIntoView({ block: 'nearest' });
  });
  action(tools, word('checkAll'), () => {
    output.replaceChildren();
    outcome(output, ui, game.checkBoard());
    output.scrollIntoView({ block: 'nearest' });
  }, 'rw-main');
  const output = block(desk, 'rw-output');
  output.setAttribute('role', 'status');
  const statements = block(layout, 'rw-testimony');
  heading(statements, word('evidence'));
  if (!s.found.size) put(statements, 'p', word('none'));
  citations(statements, ui, [...s.found].map(i => s.clues[i]));
  if (s.notes.size) detail(statements, word('pencil'), [...s.notes.values()].map(label.clue));
  function refresh() {
    for (const { select, track, t } of inputs) {
      select.value = String(board.locate(track, t) ?? '');
    }
    undo.disabled = !board.canUndo();
    redo.disabled = !board.canRedo();
    recall.disabled = !board.saved();
    output.replaceChildren();
  }
  refresh();
}
