// All text from the live game is inserted as text, including citizen names.
import { words } from './words.js';

export function print(en) {
  const tr = value => en ? globalThis.__i18n?.tr?.(value) ?? value : value;
  const word = key => tr(words[key]);
  const person = (actor, i) => {
    const name = actor.name
      ? en ? globalThis.__i18n?.person?.(actor.name) ?? tr(actor.name) : actor.name
      : word('actor') + ' ' + (i + 1);
    return String.fromCharCode(65 + i) + ' / ' + name;
  };
  return { tr, word, person };
}

export function labels(s, lang) {
  const { tr, word, person } = lang;
  const people = s.people.map(person);
  const places = s.sites.map(([name]) => tr(name));
  const names = [...people, ...places];
  const hour = slot => String(s.file.start + slot).padStart(2, '0') + ':00';
  function clue({ op, a, b, witness, activity, times }) {
    if (op === 'during') {
      const values = [names[a], people[witness], word(activity), times.map(hour).join(' / ')];
      return word(op).replace(/\{([0-3])\}/g, (_, i) => values[i]);
    }
    return word(op).replace(/\{([01])\}/g, (_, i) =>
      i === '0' ? names[a] : (op === 'absent' || op === 'at') ? hour(b) : names[b]);
  }
  return { people, places, names, hour, clue };
}

export function put(parent, tag, text = '', cls = '') {
  const node = document.createElement(tag);
  node.className = cls;
  node.textContent = text;
  parent.append(node);
  return node;
}

export const block = (parent, cls) => put(parent, 'div', '', cls);

export function action(parent, text, run, cls = '') {
  const button = put(parent, 'button', text, cls);
  button.type = 'button';
  button.addEventListener('click', run);
  return button;
}

export function choice(parent, text, checked, run) {
  const button = action(parent, text, run);
  button.setAttribute('aria-pressed', String(checked));
  return button;
}

export function heading(parent, label, description) {
  put(parent, 'h3', label);
  if (description) put(parent, 'p', description, 'rw-muted');
}

export function stat(parent, label, number) {
  const area = block(parent, 'rw-stat');
  put(area, 'span', label);
  put(area, 'strong', String(number));
}

export function detail(parent, title, paragraphs) {
  const node = put(parent, 'details');
  put(node, 'summary', title);
  for (const text of paragraphs) put(node, 'p', text);
}

export function field(parent, label, prompt, entries, current, changed) {
  const container = put(parent, 'label', label);
  const select = put(container, 'select');
  put(select, 'option', prompt).value = '';
  entries.forEach((name, i) => {
    put(select, 'option', name).value = String(i);
  });
  select.value = current == null ? '' : String(current);
  select.onchange = () => changed(select.value === '' ? null : Number(select.value));
  return select;
}
