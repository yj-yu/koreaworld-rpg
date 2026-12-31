import { exportCard, importCard, maxLength } from './transfer.js';
import { put, block, action, heading } from './paper.js';

function panel(parent, title, hint) {
  const box = put(parent, 'details', '', 'rw-transfer');
  put(box, 'summary', title);
  put(box, 'p', hint, 'rw-muted');
  return box;
}

function codeArea(box, word) {
  const text = put(box, 'textarea');
  text.rows = 3;
  text.maxLength = maxLength;
  text.autocomplete = 'off';
  text.spellcheck = false;
  text.setAttribute('aria-label', word('caseCode'));
  text.setAttribute('autocapitalize', 'off');
  return text;
}

export function sendCard(parent, ui) {
  const { word, game } = ui;
  const box = panel(parent, word('takeCase'), word('codeHelp'));
  const row = block(box, 'rw-row');
  const text = codeArea(box, word);
  text.readOnly = true;
  text.hidden = true;
  const status = put(box, 'p');
  status.setAttribute('role', 'status');
  function show(fresh) {
    text.value = exportCard(game, fresh);
    text.hidden = false;
    text.focus();
    text.select();
    status.textContent = word(fresh ? 'blankReady' : 'backupReady');
  }
  action(row, word('saveCase'), () => show(false));
  action(row, word('shareCase'), () => show(true));
  text.addEventListener('click', () => text.select());
}

export function receiveCard(parent, ui) {
  const { word, tr, folder } = ui;
  const box = panel(parent, word('importCase'), word('importHelp'));
  const input = codeArea(box, word);
  const status = block(box, 'rw-output');
  status.setAttribute('role', 'status');
  input.addEventListener('input', () => status.replaceChildren());
  action(box, word('previewCase'), () => {
    status.replaceChildren();
    let candidate;
    try {
      candidate = importCard(input.value);
    } catch {
      put(status, 'p', word('badCode'), 'rw-tip');
      return;
    }
    const s = candidate.state;
    heading(status, tr(s.file.title), word('level') + ' ' + s.n + ' / ' +
      word('found') + ' ' + s.found.size + ' / ' + s.clues.length);
    if (folder.guest) put(status, 'p', word('replaceGuest'));
    action(status, word('acceptCase'), () => {
      folder.guest = candidate;
      ui.resumeGuest();
    }, 'rw-main');
  });
  if (folder.guest) {
    const { file } = folder.guest.state;
    action(parent, word('resumeCase') + ' / ' + tr(file.title), ui.resumeGuest, 'rw-imported').dataset.key = 'guest';
  }
}
