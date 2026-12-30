export function deskFixture() {
  function node(localName, textContent) {
    return {
      localName, textContent, children: [], style: {},
      setAttribute(key, value) { this[key] = value; },
      contains(child) { return child === this || this.children.some(n => n.contains(child)); },
      remove() {
        const list = this.parentNode.children;
        list.splice(list.indexOf(this), 1);
        this.parentNode = null;
      },
      replaceChildren() { this.children.slice().forEach(child => child.remove()); },
      insertBefore(child, next) {
        child.remove();
        this.children.splice(this.children.indexOf(next), 0, child);
        child.parentNode = this;
      },
    };
  }
  const body = node('div', '');
  const d = { open: true, close() { this.open = false; } };
  const el = (tag, label, css, parent = body) => {
    const child = node(tag, label);
    child.parentNode = parent;
    parent.children.push(child);
    return child;
  };
  const button = (text, click, parent) => Object.assign(el('button', text, '', parent), { click });
  const ui = {
    en: false, t: ko => ko, el, body, button, d,
    note: text => el('p', text), action: (text, click) => button(text, click, body),
  };
  return { body, d, ui };
}
