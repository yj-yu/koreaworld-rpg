import { combineCup, packCup, standings, teams, unpackCup } from './street-cup.js';

export function confirmReplacement(host, apply, ui) {
  const { append, button, t } = ui;
  append(host, 'p', t('cupReplace'));
  button(host, t('cupCancel'), 'cup-cancel', () => host.replaceChildren());
  button(host, t('cupReplaceYes'), 'cup-confirm', apply);
}

export function exchange(parent, cup, replace, ui) {
  const { t, append, button, section } = ui;
  if (cup) {
    const send = append(parent, 'details', '', 'ac-cup-panel');
    append(send, 'summary', t('cupSchedule')).dataset.cat = 'cup-export';
    append(send, 'p', t('cupTeamGuide'));
    const field = append(send, 'textarea');
    field.readOnly = true;
    field.rows = 5;
    field.dataset.cat = 'cup-text';
    field.setAttribute('aria-label', t('cupClipboard'));
    const commands = section(send, 'row');
    const note = append(send, 'p');
    note.setAttribute('role', 'status');
    let version = 0;
    send.ontoggle = () => {
      if (send.open) {
        field.value = packCup(cup);
        note.textContent = '';
        version++;
      }
    };
    for (const empty of [false, true]) {
      const id = empty ? 'cupBlank' : 'cupFull';
      button(commands, t(id), id, async () => {
        const request = ++version;
        field.value = packCup(cup, empty);
        try {
          await navigator.clipboard.writeText(field.value);
          if (request === version) note.textContent = t('copySuccess');
        } catch {
          if (request !== version || !field.isConnected || !send.open) return;
          field.select();
          note.textContent = t('copyManually');
        }
      });
    }
  }
  const take = append(parent, 'details', '', 'ac-cup-panel');
  append(take, 'summary', t('cupPaste')).dataset.cat = 'cup-import';
  append(take, 'p', t('cupTeamGuide'));
  const field = append(take, 'textarea');
  field.dataset.cat = 'cup-input';
  field.setAttribute('aria-label', t('cupClipboard'));
  field.rows = 4;
  field.maxLength = 4096;
  field.spellcheck = false;
  const commands = section(take, 'row');
  const preview = section(take, 'cup-preview');
  preview.setAttribute('role', 'status');
  field.oninput = () => preview.replaceChildren();
  button(commands, t('cupPreview'), 'cupPreview', () => {
    preview.replaceChildren();
    const imported = unpackCup(field.value);
    if (!imported) {
      append(preview, 'strong', t('cupBad'));
      return;
    }
    const tally = standings(imported);
    append(preview, 'strong', t('cupTeams') + ' ' + imported.count + ' / ' + t('cupRecordedRuns') + ' ' + tally.submitted);
    for (const [i, row] of imported.rounds.entries()) {
      append(preview, 'div', (i + 1) + '. ' + ui.tr(row.block.title) + ' / ' + t(row.goal));
    }
    const combined = cup && combineCup(cup, imported);
    if (combined) {
      if (!combined.changes.length) {
        append(preview, 'p', t('cupNoChanges'));
        return;
      }
      const list = append(preview, 'ul');
      for (const item of combined.changes) {
        const before = item.before ?? '-';
        append(list, 'li', t(teams[item.team]) + ' / ' + (item.round + 1) + ' / ' + before + ' → ' + item.after);
      }
      button(preview, t('cupApply'), 'cupApply', () => replace(combined.cup, true));
    } else if (cup) confirmReplacement(preview, () => replace(imported), ui);
    else button(preview, t('cupCreate'), 'cup-restore', () => replace(imported));
  });
}
