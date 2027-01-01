import { inspect, maxPower } from './engine.js';
import { cost, describe, donorLabel, failure, items, verb } from './labels.js';
import { itemName, materials, quantity } from './workshop.js';

export function el(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

export function button(action, text, className = '') {
  const node = el('button', className, text);
  node.dataset.action = action;
  node.type = 'button';
  return node;
}

function meter(label, value, max, theme) {
  const row = el('div', 'rc-meter rc-' + theme);
  row.append(el('span', '', label), el('strong', '', value + '/' + max));
  const track = el('div', 'rc-track');
  const fill = el('div', 'rc-fill');
  fill.style.width = (100 * value / max) + '%';
  track.append(fill);
  row.append(track);
  return row;
}

export function dashboard(state, t) {
  const box = el('div', 'rc-meters');
  box.append(
    meter(t(['시간', 'Time']), state.time, state.shift.limit, 'time'),
    meter(t(['전력', 'Power']), state.power, maxPower, 'power'),
    meter(t(['창고', 'Storage']), quantity(state.stock), state.shift.capacity, 'storage')
  );
  return box;
}

export function inventory(stock, t) {
  const bar = el('div', 'rc-bins');
  for (const [id, n] of Object.entries(stock)) {
    const chip = el('span', 'rc-tag rc-' + id);
    chip.append(el('span', 'rc-swatch'), el('span', '', t(itemName(id))), el('b', '', n));
    bar.append(chip);
  }
  if (!bar.childElementCount) bar.append(el('span', 'rc-muted', t(['창고가 비었어요.', 'Storage empty.'])));
  return bar;
}

// Keep blocked choices readable and focusable. Activating a blocked
// choice explains exactly which resources or slots are missing.
export function jobButton(state, job, advised, t) {
  const preview = inspect(state, job);
  const btn = button('job-' + job.key, null, preview.state ? 'rc-job rc-legal' : 'rc-job rc-blocked');
  const detail = describe(state.shift, job, t) + ', ' + cost(job, t);
  const message = preview.state ? '' : failure(preview, t);
  btn.setAttribute('aria-label', message ? detail + ', ' + message : detail);
  btn.append(el('strong', '', verb(job, t)), el('small', '', cost(job, t)));
  if (advised === job.key) btn.classList.add('rc-focus');
  return btn;
}

export function deliveries(state, jobs, advised, t) {
  const list = el('div', 'rc-orders');
  state.shift.orders.forEach((order, index) => {
    const at = state.delivered[index];
    const card = el('article', at ? 'rc-order rc-done' : 'rc-order');
    const late = (at || state.time + 1) > order.due;
    card.append(el('strong', '', t(order.destination)));
    const timing = el('small', late ? 'rc-late' : 'rc-muted',
      (at ? '✓ ' + at + ' / ' : '') + t(['약속', 'Due']) + ' ' + order.due);
    card.append(timing);
    for (const [id, n] of Object.entries(order.items)) {
      const have = at ? n : Math.min(n, state.stock[id] || 0);
      const label = t(itemName(id)) + ' ' + have + '/' + n;
      card.append(el('span', have === n ? 'rc-met' : '', label));
    }
    if (!at) card.append(jobButton(state, jobs.get('give' + index), advised, t));
    else card.append(el('strong', late ? 'rc-late' : 'rc-met', late ? t(['늦게 전달', 'Late']) : t(['전달 완료', 'Delivered'])));
    list.append(card);
  });
  return list;
}

function donorChoice(state, job, advised, t) {
  const row = el('div', 'rc-choice');
  const dismantle = job.kind === 'take';
  const description = dismantle ? '+ ' + items(job.output, t) : items(job.input, t) + ' → ' + t(itemName(job.id));
  row.append(el('span', '', description), jobButton(state, job, advised, t));
  return row;
}

export function inbox(state, jobs, advised, t) {
  const grid = el('div', 'rc-grid');
  state.shift.donors.forEach((id, index) => {
    if (state.sorted[index]) return;
    const card = el('article', 'rc-card');
    card.append(el('h4', '', donorLabel(id, index, t)));
    const fix = jobs.get('fix' + index);
    if (fix) card.append(donorChoice(state, fix, advised, t));
    card.append(donorChoice(state, jobs.get('take' + index), advised, t));
    grid.append(card);
  });
  if (!grid.childElementCount) grid.append(el('p', 'rc-met', t(['기증품 분류 완료', 'All donations sorted'])));
  return grid;
}

export function bench(state, jobs, advised, t) {
  const grid = el('div', 'rc-grid');
  for (const id of state.shift.book) {
    const job = jobs.get('make-' + id);
    if (!job) continue;
    const card = el('article', 'rc-card');
    card.append(el('h4', '', t(itemName(id))));
    const row = el('div', 'rc-choice');
    const stack = el('div', 'rc-parts');
    for (const [part, amount] of Object.entries(job.input)) {
      const available = state.stock[part] || 0;
      const text = t(itemName(part)) + ' ' + available + '/' + amount;
      stack.append(el('span', available >= amount ? 'rc-met' : 'rc-muted', text));
    }
    row.append(stack, jobButton(state, job, advised, t));
    card.append(row);
    grid.append(card);
  }
  if (!grid.childElementCount) grid.append(el('p', 'rc-met', t(['주문에 필요한 물건을 모두 만들었어요.', 'All requested goods are ready.'])));
  return grid;
}

export function warehouse(state, jobs, advised, t) {
  const panel = el('div', 'rc-warehouse');
  panel.append(el('p', 'rc-muted', t(['나눔 한 번에 재료 하나를 보내고 창고 한 칸을 비워요.',
    'Sharing gives away one part and frees one storage slot.'])));
  const grid = el('div', 'rc-grid');
  for (const id of Object.keys(materials)) {
    const job = jobs.get('share-' + id);
    if (!job) continue;
    const card = el('article', 'rc-choice rc-card');
    card.append(inventory({ [id]: state.stock[id] }, t), jobButton(state, job, advised, t));
    grid.append(card);
  }
  if (!grid.childElementCount) grid.append(el('p', 'rc-muted', t(['나눌 재료가 없어요.', 'No spare parts.'])));
  panel.append(grid);
  return panel;
}
