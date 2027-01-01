import { createCup, fixtures, maxRounds, sampleSchedule, scheduleOf, teams, venues } from './street-cup.js';
import { objectives } from './challenge.js';
import { confirmReplacement } from './cup-exchange.js';

export function picker(parent, label, id, options, selected, change, ui) {
  const wrap = ui.append(parent, 'label', label);
  const field = ui.append(wrap, 'select');
  field.dataset.cat = id;
  for (const [value, text] of options) ui.append(field, 'option', text).value = String(value);
  field.value = String(selected);
  field.onchange = () => change(field.value);
  return field;
}

export function setup(parent, current, replace, ui) {
  const { append, button, section, t, tr } = ui;
  let count = current?.count ?? 2;
  let schedule = current ? scheduleOf(current) : sampleSchedule(0);
  const panel = append(parent, 'details', '', 'ac-cup-panel');
  panel.open = !current;
  append(panel, 'summary', t(current ? 'cupNew' : 'cupConfigure')).dataset.cat = 'cup-setup';
  const top = section(panel, 'row');
  const options = teams.slice(1).map((_, i) => [i + 2, i + 2]);
  picker(top, t('cupTeams'), 'cup-count', options, count, value => {
    count = Number(value);
    alert.replaceChildren();
  }, ui);
  for (const [i, preset] of fixtures.entries()) {
    button(top, t(preset.title), 'fixture-' + i, () => {
      schedule = sampleSchedule(i);
      render();
    });
  }
  append(panel, 'h3', t('cupEvents'));
  const layout = section(panel, 'cup-setup');
  const controls = section(panel, 'row');
  const alert = section(panel, 'cup-preview');
  alert.setAttribute('role', 'status');
  const add = button(controls, t('cupAdd'), 'cupAdd', () => {
    const free = venues.find(b => !schedule.some(r => r.id === b.id));
    schedule.push({ id: free.id, goal: objectives[schedule.length % objectives.length] });
    render('venue-' + (schedule.length - 1));
  });
  button(controls, t('cupCreate'), 'cupCreate', () => {
    alert.replaceChildren();
    const cup = createCup(count, schedule);
    if (!cup) append(alert, 'strong', t('cupInvalid'));
    else if (current) confirmReplacement(alert, () => replace(cup), ui);
    else replace(cup);
  }).className = 'ac-primary';

  function render(focus) {
    layout.replaceChildren();
    alert.replaceChildren();
    for (const [i, event] of schedule.entries()) {
      const row = section(layout, 'cup-edit');
      const n = i + 1;
      const available = venues.filter(b => !schedule.some(r => r !== event && r.id === b.id));
      picker(row, n + '. ' + t('cupVenue'), 'venue-' + i,
        available.map(b => [b.id, tr(b.title)]), event.id, value => {
          event.id = value;
          render('venue-' + i);
        }, ui);
      picker(row, t('raceGoal'), 'objective-' + i, objectives.map(k => [k, t(k)]), event.goal, value => {
        event.goal = value;
        alert.replaceChildren();
      }, ui);
      const tools = section(row, 'row');
      for (const d of [-1, 1]) {
        const j = i + d;
        const move = button(tools, d < 0 ? '↑' : '↓', 'shift-' + i + '-' + d, () => {
          [schedule[i], schedule[j]] = [schedule[j], schedule[i]];
          render('venue-' + j);
        });
        move.disabled = j < 0 || j >= schedule.length;
        move.setAttribute('aria-label', n + ' / ' + t(d < 0 ? 'cupEarlier' : 'cupLater'));
      }
      button(tools, t('cupRemove'), 'remove-' + i, () => {
        schedule.splice(i, 1);
        render('venue-' + Math.min(i, schedule.length - 1));
      }).disabled = schedule.length === 1;
    }
    add.disabled = schedule.length === maxRounds;
    if (focus) layout.querySelector('[data-cat="' + focus + '"]')?.focus();
  }
  render();
}
