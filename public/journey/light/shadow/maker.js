import { make, key, cells, pressed, heading } from './ui.js';
import { code, cellName } from './draw.js';
import { miniature, lanternArt, swatches } from './lantern-art.js';
import { open } from './stencil.js';
import { templates, pattern, edit, full, lightMask, pack, unpack, rotate, stamp } from './craft.js';
import { journal } from './journal.js';
import { css } from './style.js';

const studio = `
#kw-light .kw-sh-sheet { position:relative; width:min(100%,355px); align-self:center; }
#kw-light .kw-sh-sheet .kw-sh-glass { inset:9.82%; }
#kw-light .kw-sh-chips { display:flex; gap:6px; }
#kw-light .kw-sh-chips button { min-width:0; padding:4px; flex:1; font-size:.9em; }
#kw-light .kw-sh-chip { display:block; margin:auto; width:21px; height:21px; border-radius:50%; }
#kw-light .kw-sh-share { display:grid; gap:6px; grid-template-columns:minmax(0,1fr) auto; }
#kw-light .kw-sh-share input {
  width:100%; min-width:0; border:1px solid #516483; border-radius:8px;
  background:#101828; color:#fff; padding:6px; font:16px monospace; box-sizing:border-box;
}
#kw-light .kw-sh-preview { width:min(100%,390px); align-self:center; }
`;
const tones = [['꿀빛', 'Honey'], ['옥빛', 'Jade'], ['제비꽃', 'Violet'], ['새벽', 'Dawn'], ['장미', 'Rose']];
const forms = [['꽃', 'Flower'], ['달', 'Moon'], ['보석', 'Gem']];
const lights = [['끔', 'Off'], ['은은함', 'Low'], ['보통', 'Mid'], ['밝음', 'High']];
const mirrors = [['한 칸', 'Single'], ['좌우', 'Mirror'], ['네 방향', 'Four-way']];

export function mount({ root, t, save, restore, notify, tools }) {
  const book = journal({ pack, unpack, initial: pattern(0), save, restore });
  let active = 0, symmetry = 0, selected = 24, closed = false;
  const page = make(root, 'section', 'room');
  make(page, 'style', '', css + studio);
  make(page, 'p', 'goal', t(['종이를 고르고 칸을 눌러 구멍을 뚫거나 메우세요. 끼운 종이가 모두 뚫린 곳에서만 빛이 나요.',
    'Pick a sheet. Tap to cut or patch a hole. Light passes only through openings shared by every inserted sheet.']));
  if (book.readOnly) make(page, 'p', 'lesson', t(['원본을 보존하려고 자동 저장은 쉬어요. 새 도안은 코드로 보관하세요.',
    'Autosave is paused to protect an unreadable original. Keep your new design with a code.']));
  const columns = make(page, 'div', 'columns');
  const left = make(columns, 'div', 'gallery');
  const right = make(columns, 'div', 'bench');
  const label = heading(left, t(['재단대', 'Cutting table']));
  const tabs = make(left, 'div', 'chips');
  const sheets = [0, 1, 2].map(i => {
    const b = key(tabs, '', () => { active = i; render(); });
    return { b, image: make(b, 'span'), caption: make(b, 'span') };
  });
  const paper = make(left, 'div', 'sheet');
  const drawing = make(paper, 'div');
  const updateGrid = cells(paper, 7, t(['도안 편집', 'Edit stencil']), i => {
    selected = i;
    change(mask => stamp(mask, i, symmetry));
  });
  const info = make(left, 'small');
  info.setAttribute('role', 'status');
  const mirrorKeys = options(left, mirrors, i => { symmetry = i; render(); });
  const row = make(left, 'div', 'choices');
  key(row, t(['오른쪽 회전', 'Turn right']), () => change(mask => rotate(mask)));
  key(row, t(['좌우 반전', 'Reflect']), () => change(mask => rotate(mask, true)));
  const toggle = key(row, '', () => set({ enabled: book.state.enabled ^ (1 << active) }));
  const fill = make(left, 'div', 'choices');
  key(fill, t(['모두 뚫기', 'Cut all']), () => change(() => full));
  key(fill, t(['모두 메우기', 'Patch all']), () => change(() => 0n));
  key(fill, t(['반대로', 'Invert']), () => change(mask => full ^ mask));
  const actions = make(left, 'div', 'history');
  const undo = key(actions, t(['무르기', 'Undo']), () => { book.undo(); render(); }, 'undo');
  const redo = key(actions, t(['다시 실행', 'Redo']), () => { book.redo(); render(); });
  const tally = heading(right, t(['종이등 미리 보기', 'Lantern preview']));
  const preview = make(right, 'div', 'preview');
  const notice = make(right, 'p', 'lesson');
  notice.setAttribute('role', 'status');
  const toneKeys = options(right, tones, tint => set({ tint }));
  toneKeys.forEach((button, i) => {
    const chip = make(button, 'span', 'chip');
    chip.style.background = swatches[i][0];
    button.prepend(chip);
  });
  const formKeys = options(right, forms, form => set({ form }));
  const lightKeys = options(right, lights, light => set({ light }));
  make(right, 'small', '', t(['새 밑그림으로 세 장 바꾸기', 'Replace all sheets with a starter']));
  options(right, templates.map(p => p.name), i => { active = 0; set(pattern(i)); });
  make(page, 'p', 'goal', t(['코드에 종이 세 장과 등 설정만 담아요. 코드를 복사해 보관하고 아래 칸에 붙여 넣어 열어요.',
    'Only the sheets and lamp settings go in this code. Copy it to keep your work. Paste a code below to open it.']));
  const share = make(page, 'div', 'share');
  const output = make(share, 'input', 'code');
  output.readOnly = true;
  output.setAttribute('aria-label', t(['현재 도안 코드', 'Current design code']));
  key(share, t(['코드 선택', 'Select code']), () => { output.focus(); output.select(); });
  const input = make(share, 'input', 'import');
  input.placeholder = 'L1-…';
  input.maxLength = 80;
  input.setAttribute('aria-label', t(['다른 도안 코드', 'Another design code']));
  key(share, t(['열기', 'Open']), () => {
    if (closed) return;
    const other = unpack(input.value);
    if (!other) {
      notify(t(['코드를 다시 확인해 주세요. 도안은 그대로예요.', 'Check the code. Your drawing is unchanged.']));
      return;
    }
    active = 0;
    set(other);
    input.value = '';
    notify(t(['도안을 열었어요.', 'Opened design.']));
  }, 'open');
  function options(parent, items, onSelect) {
    const tray = make(parent, 'div', 'chips');
    return items.map((item, i) => key(tray, t(item), () => onSelect(i)));
  }
  function set(fields) {
    if (closed) return;
    book.add({ ...book.state, ...fields });
    render();
  }
  function change(fn) {
    const state = book.state;
    set(edit(state, active, fn(state.masks[active])));
  }
  function render() {
    if (closed) return;
    const state = book.state;
    const { masks, tint, light, form, enabled } = state;
    const lit = lightMask(state);
    const mask = masks[active];
    const present = i => (enabled & (1 << i)) !== 0;
    const plate = mask => ({ mask, mirrored: false, angle: 0 });
    const sheetLabel = i => code(i) + ' / ' + (present(i) ? t(['끼움', 'In']) : t(['뺌', 'Out']));
    sheets.forEach(({ b, caption, image }, i) => {
      pressed(b, active === i);
      caption.textContent = sheetLabel(i);
      image.replaceChildren();
      miniature(image, 7, plate(masks[i]), code(i), null, swatches[tint][0]);
    });
    label.textContent = sheetLabel(active);
    toggle.textContent = present(active) ? t(['빼기', 'Remove']) : t(['끼우기', 'Insert']);
    drawing.replaceChildren();
    miniature(drawing, 7, plate(mask), label.textContent, selected, swatches[tint][0]);
    const describe = i => open(mask, i) ? t(['구멍', 'Open']) : t(['종이', 'Paper']);
    updateGrid(describe, i => open(mask, i));
    const blocked = masks.map((m, i) => present(i) && !open(m, selected) ? code(i) : '').filter(Boolean);
    info.textContent = cellName(7, selected) + ' / ' + describe(selected) + ' / ' +
      (blocked.length ? t(['막은 종이', 'Blocked by']) + ' ' + blocked.join(', ') : t(['통과 가능', 'Clear path']));
    const count = lit.toString(2).replace(/0/g, '').length;
    tally.textContent = t(['빛나는 칸', 'Lit']) + ' ' + (light ? count : 0) + '/49';
    preview.replaceChildren();
    lanternArt(preview, { n: 7, lit, tint, form, on: light > 0, brightness: light / 3,
      description: tally.textContent + ' / ' + t(tones[tint]) + ' / ' + t(forms[form]) });
    notice.textContent = !light ? t(['등을 껐어요.', 'The lamp is off.']) :
      !present(active) ? t(['지금 고친 종이는 빠져 있어요.', 'The sheet you are editing is out.']) :
      !count ? t(['빛길이 없어요. 다른 종이를 빼 보세요.', 'No light gets through. Try removing a sheet.']) :
      t(['구멍이 겹친 자리를 살펴보세요.', 'Look for overlapping openings.']);
    for (const [buttons, value] of [[mirrorKeys, symmetry], [toneKeys, tint], [formKeys, form], [lightKeys, light]]) {
      buttons.forEach((button, i) => pressed(button, i === value));
    }
    undo.disabled = !book.undoable;
    redo.disabled = !book.redoable;
    output.value = pack(state);
  }
  render();
  tools.step = () => {
    if (closed) return false;
    paper.querySelectorAll('button')[24].click();
    return true;
  };
  return () => {
    closed = true;
    book.close();
    delete tools.step;
    page.remove();
  };
}
