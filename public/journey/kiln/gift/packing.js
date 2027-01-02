import { button, element } from '../../directory-controls.js';
import { patterns, pigments } from '../ornament.js';
import { assignment, briefs } from './sets.js';
import { vessel } from '../vessel.js';

function plot(canvas, task, plan) {
  const ctx = canvas.getContext('2d');
  canvas.width = 640;
  canvas.height = 360;
  ctx.scale(2, 2);
  const pins = [task.home, ...task.stops.map(s => s.row)];
  const xs = pins.map(r => r.x), zs = pins.map(r => r.z);
  const left = Math.min(...xs), right = Math.max(...xs);
  const top = Math.min(...zs), bottom = Math.max(...zs);
  const scale = Math.min(260 / Math.max(right - left, 1), 116 / Math.max(bottom - top, 1));
  const xy = row => [160 + (row.x - (left + right) / 2) * scale, 90 + (row.z - (top + bottom) / 2) * scale];
  ctx.fillStyle = '#10242e';
  ctx.fillRect(0, 0, 320, 180);
  ctx.strokeStyle = '#25414b';
  ctx.beginPath();
  for (let x = 10; x < 320; x += 20) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 180);
  }
  for (let y = 10; y < 180; y += 20) {
    ctx.moveTo(0, y);
    ctx.lineTo(320, y);
  }
  ctx.stroke();
  ctx.strokeStyle = '#f5cb83';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const stop of plan.route) ctx.lineTo(...xy(stop));
  ctx.stroke();
  const placed = [];
  ctx.font = 'bold 13px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  pins.forEach((pin, id) => {
    const [x, y] = xy(pin);
    const chosen = plan.route.includes(pin);
    const color = chosen ? '#ffe5aa' : '#96dcd3';
    let u = x, v = y;
    // Move only the letter disks when neighbours nearly coincide.
    // A leader connects every displaced label back to its true pin.
    for (let step = 0; step < 180; step++) {
      if (u >= 12 && v >= 12 && u <= 308 && v <= 168 &&
          placed.every(([a, b]) => Math.hypot(a - u, b - v) > 23)) break;
      const radius = 23 + Math.floor(step / 16) * 10;
      u = x + radius * Math.cos(step * Math.PI / 8);
      v = y + radius * Math.sin(step * Math.PI / 8);
    }
    placed.push([u, v]);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fillRect(x - 2, y - 2, 4, 4);
    ctx.beginPath();
    ctx.arc(u, v, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#182f37';
    ctx.fillText(id ? String(id) : '★', u, v);
  });
}

export function packing(root, t, rows, name, guilds, openOrder) {
  const state = new Map();
  let home, kind = 0, selected = null;
  const headline = element('strong', root);
  const base = button(root, '', () => {
    home = selected;
    render();
  });
  const tabs = element('div', root, null, 'kc-tools kc-briefs');
  const buttons = briefs.map((brief, index) => button(tabs, t(...brief.name), () => {
    kind = index;
    render();
  }));
  const story = element('p', root, null, 'kc-brief');
  element('small', root, t('세 곳에서 난이도 1, 2, 3을 하나씩 고르세요. 가까운 여섯 곳까지 표시합니다. 거리는 지도 직선 길이의 합이며 실제 이동 경로와 다릅니다.',
    'Choose one of each difficulty from three venues. Up to six nearby stops are shown. The lengths are straight lines on the map, not travel directions.'));
  element('small', root, t('공방을 닫으면 경로가 초기화됩니다. 최고작은 남습니다.',
    'Closing the studio clears your routes. Best works are kept.'));
  const map = element('canvas', root);
  map.setAttribute('role', 'img');
  const path = element('strong', root, null, 'kc-route');
  const feedback = element('p', root, null, 'kc-status');
  feedback.setAttribute('role', 'status');
  const tools = element('div', root, null, 'kc-tools kc-plan');
  const back = button(tools, t('마지막 빼기', 'Remove last'), () => {
    current().ids.pop();
    render();
  });
  const recommend = button(tools, t('다음 장소 힌트', 'Next stop hint'), () => {
    const { task, ids } = current();
    const move = task.hint(ids);
    if (move.type === 'choose') {
      const key = list.querySelector('[data-piece="' + move.id + '"]');
      key.classList.add('kc-guide');
      feedback.textContent = key.getAttribute('aria-label') + ' / ' + km(move.length);
      key.focus();
    } else {
      feedback.textContent = t('이 순서로는 완성할 수 없습니다. 마지막 선택을 빼세요.',
        'No complete set starts this way. Remove the last selection.');
      back.focus();
    }
  });
  const delivery = element('div', root, null, 'kc-delivery');
  const list = element('div', root, null, 'kc-offers');
  function current() {
    const id = home + '/' + kind;
    if (!state.has(id)) state.set(id, { task: assignment(rows, home, kind), ids: [] });
    return state.get(id);
  }
  const km = length => (length / 1000).toFixed(2) + ' km';
  const feature = item => [
    t(...pigments[item.order.glaze].name),
    t('높이 ', 'Height ') + item.order.form.height,
    t(...patterns[item.order.sign].name),
  ][kind];
  const has = (index, tier) => !!guilds.visit(index).state.pages[tier].best;
  function describe(item) {
    return (item.site + 1) + ' / ' + (item.tier + 1) + ' ' + t(...item.order.form.title) + ' / ' + feature(item);
  }
  function render() {
    const { task, ids } = current();
    const plan = task.assess(ids);
    headline.textContent = '★ ' + name(task.home);
    base.hidden = selected === home;
    base.textContent = t('출발지 변경 / ', 'Set origin / ') + name(rows[selected]);
    buttons.forEach((key, i) => key.setAttribute('aria-pressed', String(i === kind)));
    story.textContent = t(...task.brief.text);
    plot(map, task, plan);
    const sequence = ['★', ...plan.pieces.map(item => item.site + 1), '★'].join(' → ');
    path.textContent = sequence + ' / ' + km(plan.length);
    map.setAttribute('aria-label', plan.route.map(name).join(' → '));
    back.disabled = !ids.length;
    recommend.disabled = ids.length === 3;
    feedback.textContent = t('최단 왕복 ', 'Best loop ') + km(task.best) + ' / ' + ids.length + ' / 3';
    delivery.replaceChildren();
    const box = task.pack(ids, has);
    if (box) {
      feedback.textContent += box.shortest ? t(' / 최단 경로!', ' / Shortest!') : ' / +' + km(box.extra);
      if (box.completed) {
        element('strong', delivery, t(...task.brief.close));
        const shelf = element('div', delivery, null, 'kc-triptych');
        for (const { order } of plan.pieces) {
          const pot = element('canvas', shelf);
          pot.setAttribute('role', 'img');
          pot.setAttribute('aria-label', t(...order.form.title));
          vessel(pot, order, order.form.shape, [0, 0, 0], order.glaze, 0);
        }
      } else {
        element('p', delivery, t('선택한 작품을 빚은 뒤 선물 세트로 돌아오세요. 각 장소의 최고작을 사용합니다.',
          'Make the missing pieces, then return to Gift sets. The best works count automatically.'));
      }
    }
    plan.pieces.forEach((item, i) => {
      const line = element('div', delivery, null, 'kc-card');
      const ready = has(item.stop.index, item.tier);
      element('strong', line, (ready ? '✓ ' : '') + describe(item));
      element('small', line, name(item.stop.row) + ' / +' + km(plan.legs[i]));
      button(line, ready ? t('작품 보기', 'View piece') : t('빚으러 가기', 'Make piece'),
        () => openOrder(item.stop.index, item.tier));
    });
    list.replaceChildren();
    for (const [i, stop] of task.stops.entries()) {
      const group = element('div', list, null, 'kc-card');
      element('strong', group, (i + 1) + ' ' + name(stop.row));
      for (const item of task.catalogue.slice(i * 3, i * 3 + 3)) {
        const piece = t(...item.order.form.title);
        const picked = ids.includes(item.id);
        const candidate = task.assess([...ids, item.id]);
        const key = button(group, (item.tier + 1) + ' ' + piece + ' / ' + feature(item) +
          (has(stop.index, item.tier) ? ' ✓' : ''), () => {
          if (picked) ids.splice(ids.indexOf(item.id), 1);
          else if (candidate?.valid) ids.push(item.id);
          render();
          path.tabIndex = -1;
          path.focus();
        });
        key.dataset.piece = item.id;
        key.setAttribute('aria-label', describe(item));
        key.setAttribute('aria-pressed', String(picked));
        key.disabled = !picked && !candidate?.valid;
      }
    }
  }
  return index => {
    selected = index;
    home ??= index;
    render();
  };
}
