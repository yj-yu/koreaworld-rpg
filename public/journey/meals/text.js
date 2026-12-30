import { element } from '../directory-controls.js';

export const amount = value => '₩'+value.toLocaleString('en-US');
export const districtName = name => window.__i18n?.place(name) || name;

// The source business and dish names can include portion size and conditions.
// Retain them verbatim when interface strings are translated.
export function original(parent,tag,value) {
  const node = element(tag,parent);
  node.translate = false;
  node.lang = 'ko';
  node.textContent = value;
}
