import { paradeRoom } from './parade-room.js';
import { checkMarch } from './parade-log.js';
import { element, button, select } from '../directory-controls.js';
import { showTextile, methods, orderAt, textiles, inspectTextile } from './textile-tour.js';
import { clothOrders } from './cloth-orders.js';
import { weaveOrders } from './weave-orders.js';
import { lookup } from './venues.js';
import { clothGrid } from './cloth-art.js';
import { fabricSample } from './loom-view.js';
import { readSampler } from './loom-register.js';
import { curtainOf } from './cloth-book.js';

function samples(parent, t, a, b) {
  const strip = readSampler(a), curtain = curtainOf(b);
  if (!strip && !curtain) return;
  const canvas = element('canvas', parent);
  canvas.width = 760;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#322333';
  ctx.fillRect(0, 0, 760, 360);
  const captions = [];
  if (strip) {
    const { spec, title } = strip.order;
    const side = 300 / Math.max(spec.rows.length, spec.warp.length);
    const x = curtain ? 190 : 380;
    fabricSample(ctx, x - side * spec.warp.length / 2, 180 - side * spec.rows.length / 2, side, spec, strip.state);
    captions.push(t(...title));
  }
  if (curtain) {
    const { pattern, name } = curtain.order;
    const side = 300 / Math.max(pattern.width, pattern.height);
    const x = strip ? 570 : 380;
    ctx.save();
    ctx.translate(x - pattern.width * side / 2, 180 - pattern.height * side / 2);
    clothGrid(ctx, pattern, curtain.state, side, false);
    ctx.restore();
    captions.push(t(...name));
  }
  canvas.setAttribute('aria-label', captions.join(' / '));
}

export function textileCounter(parent, t, supplies, action) {
  const root = element('details', parent, null, 'st-fabrics');
  const heading = element('summary', root);
  element('small', root, t('현재 도시에서 하루에 한 행사를 열 수 있습니다. 도시마다 한 번만 열리며 다른 도시에서는 다른 방식을 시도해 보세요.',
    'Each town hosts one event lasting one day. Change the event at the next town for a bonus.'));
  const towns = [...lookup.values()];
  const picker = select(root, towns.map(h => [h.id, t(...h.city)]));
  picker.setAttribute('aria-label', t('공방 방문지', 'Workshop town'));
  const back = button(root, t('지금 있는 도시 선택', 'Select current location'), () => show(state.at));
  const work = element('div', root, null, 'st-record');
  const history = element('details', root);
  const label = element('summary', history);
  const pages = element('div', history, null, 'st-deck');
  const stage = paradeRoom(root, t, supplies.parades, i => {
    if (state && orderAt(town) === i) show(town);
  });
  let state, town;
  function show(id) {
    town = id;
    picker.value = id;
    back.disabled = state.at === id;
    work.replaceChildren();
    const index = orderAt(id);
    const a = supplies.looms.finished(index);
    const b = supplies.cloth.completed(index);
    const old = textiles(state).find(row => row.town === id);
    const tools = element('div', work, null, 'st-tools');
    button(tools, (a ? '✓ ' : '') + t(...weaveOrders[index].title), () => supplies.weave(index));
    button(tools, (b ? '✓ ' : '') + t(...clothOrders[index].name), () => supplies.sew(index));
    const slip = supplies.parades.best(index);
    button(tools, (slip ? '★'.repeat(checkMarch(slip).stars) + ' ' : '') +
      t('이 도시 행렬 연습', 'Rehearse local parade'), () => stage.show(index));
    samples(work, t, a, b);
    if (old) {
      element('strong', work, t('이미 행사를 마친 도시입니다.', 'Event completed here.'));
      return;
    }
    if (id !== state.at) {
      element('p', work, t('행사를 열려면 이 도시로 이동하세요.', 'Travel to this town to hold the event.'));
      return;
    }
    const cards = element('div', work, null, 'st-deck');
    for (const method of methods) {
      const card = element('div', cards, null, 'st-record');
      element('strong', card, t(...method.name));
      element('small', card, t(...method.brief));
      const command = showTextile(method.id, a, b, method.id === 'parade' ? slip : null);
      const report = inspectTextile(state, command.split(':')[1]);
      if (!report.error) {
        const f = report.factors;
        element('span', card, t('예상 관객 ', 'Expected guests ') + report.guests +
          t(' / 평판 +', ' / Reputation +') + report.fame);
        const list = element('details', card);
        element('summary', list, t('관객 수 계산', 'Audience breakdown'));
        for (const [name, value] of [
          [t('기본 인원', 'Base turnout'), f.opening],
          [t('행렬 연습 효과', 'Rehearsal bonus'), f.flags],
          [t('두 작품', 'Both textiles'), f.double],
          [t('동네 단골', 'Returning guests'), f.local],
          [t('행사 변경', 'Event variety'), f.variety],
          [t('입소문 효과', 'Word of mouth'), f.word],
          [t('날씨 효과', 'Weather effect'), f.weather],
          [t('객석 한도', 'Seat limit'), lookup.get(id).seats],
        ]) element('p', list, name + ' ' + value);
      }
      action(card, t('행사 열기', 'Hold event'), command);
    }
  }
  function refresh(next, id) {
    const moved = state?.at !== next.at;
    state = next;
    const acts = textiles(state);
    heading.textContent = t('순회 주문대 ', 'Touring textile counter ') + acts.length + '/' + towns.length;
    history.hidden = acts.length === 0;
    label.textContent = t('이번 순회의 직물 기록 ', 'Textiles from this tour ') + acts.length;
    pages.replaceChildren();
    if (history.open) for (const row of acts) {
      const card = element('div', pages, null, 'st-record');
      element('strong', card, t(...lookup.get(row.town).city) + ' / ' +
        t(...methods.find(m => m.id === row.type).name));
      samples(card, t, row.weave, row.quilt);
      if (row.slip) element('span', card, '★'.repeat(row.stars) + ' / ' + row.slip);
      element('small', card, t('개최일 ', 'Event day ') + row.day + t(' / 방문객 ', ' / Visitors ') + row.guests);
    }
    town = id || (moved ? state.at : town || state.at);
    if (root.open) show(town);
  }
  picker.onchange = () => show(picker.value);
  history.ontoggle = () => { if (state) refresh(state); };
  root.ontoggle = () => { if (root.open && state) show(town); };
  return {
    refresh,
    open(i) {
      root.open = true;
      refresh(state, weaveOrders[i].town);
      root.scrollIntoView({ block: 'start' });
    },
  };
}
