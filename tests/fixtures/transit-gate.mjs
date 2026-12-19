import assert from 'node:assert/strict';

// Minimal DOM used by the Seoul and regional transit fare simulations.
export const element = () => ({
  ownerDocument: globalThis.document, children: [], classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
  style: {}, dataset: {}, clientWidth: 360, clientHeight: 480, getContext: () => null,
  appendChild(el) { el.remove(); this.children.push(el); el.parentNode = this; },
  append(...nodes) { for (const el of nodes) this.appendChild(el); }, prepend() {},
  remove() { if (this.parentNode) this.parentNode.children = this.parentNode.children.filter(e => e !== this); this.parentNode = null; },
  set innerHTML(v) { for (const el of [...this.children]) el.remove(); },
  get firstChild() { return this.children[0]; }, addEventListener() {},
  attrs: new Map(),
  setAttribute(name, value) { this.attrs.set(name, String(value)); },
  querySelectorAll(selector) {
    assert.equal(selector, '[aria-pressed]');
    return this.children.filter(row => row.attrs.has('aria-pressed'));
  },
});

// Positive fares require confirmation. A free transfer enters directly.
export async function tapGate(all, balance) {
  const row = all('ci-row')[0], confirm = all('ci-confirm')[0], before = balance();
  assert.equal(confirm.hidden, true);
  const priced = row.attrs.has('aria-pressed');
  await row.onclick();
  if (!priced) return;
  assert.equal(balance(), before, 'selecting a gate must not charge the card');
  assert.equal(row.attrs.get('aria-pressed'), 'true');
  assert.equal(confirm.hidden, false);
  assert.match(confirm.textContent, /결제하기/);
  await confirm.onclick();
}
