import { button, element, select } from '../../directory-controls.js';
import { clock, closing } from './district.js';
import { dispatch, rounds } from './convoy.js';
import { chart } from './chart.js';

export function signal(root, t) {
  const panel = element('details', root, null, 'kc-convoy');
  const title = element('summary', panel);
  const name = t('두 수레의 약속', 'Two carts, four promises');
  title.textContent = name;
  panel.ontoggle = () => {
    if (!panel.open) return;
    panel.ontoggle = null;
    play(panel, title, name, t);
  };
}

function play(panel, title, name, t) {
  const best = rounds.map(() => 0);
  const plans = rounds.map(() => [[0, 0], [0, 0]]);
  const weather = {
    sun: t('맑음', 'Clear'), wind: t('바람', 'Wind'),
    rain: t('비', 'Rain'), snow: t('눈', 'Snow'),
  };
  const box = element('div', panel, null, 'kc-signal');
  element('p', box, t('두 수레가 같은 시간에 같은 길이나 배를 쓰지 않도록 조율하세요. 장터에서는 함께 머물 수 있어요. 별은 공방을 닫을 때까지 남고 마을 일손은 들지 않아요.',
    'Keep carts off the same road or ferry at the same time. Sharing a square is fine. Stars last until the studio closes. Practice costs no shifts.'));
  const picker = select(box, rounds.map(([sky], i) => [String(i), (i + 1) + ' / ' + weather[sky]]));
  picker.setAttribute('aria-label', t('수레 배차 문제', 'Cart puzzle'));
  const target = element('strong', box);
  const labels = [t('쪽빛 수레', 'Indigo cart'), t('단풍 수레', 'Maple cart')];
  const fields = [t('수레 경로', 'Cart route'), t('출발 시각', 'Departure')];
  const controls = element('div', box, null, 'kc-carts');
  const verdict = element('output', box);
  const tools = element('div', box, null, 'kc-tools');
  const tip = element('output', box);
  let game, index, rows, attempt;
  const current = () => plans[index];
  button(tools, t('한 곳 힌트', 'Hint for one setting'), () => {
    const change = game.suggest(current());
    if (!change) return;
    const { i, j, value } = change;
    tip.textContent = labels[i] + ' / ' + fields[j] + ' → ' + rows[i].inputs[j].options[value].text;
    rows[i].inputs[j].focus();
  });
  button(tools, t('두 수레 초기화', 'Reset both carts'), () => {
    plans[index] = [[0, 0], [0, 0]];
    start();
  });
  const next = button(tools, t('다음 배차', 'Next dispatch'), () => {
    picker.selectedIndex = (index + 1) % rounds.length;
    start();
  });
  const review = element('div', box, null, 'kc-signal');
  const tick = element('strong', review);
  const slider = element('input', review);
  slider.type = 'range';
  slider.min = '0';
  slider.max = String(closing - 1);
  slider.setAttribute('aria-label', t('두 수레 시간 비교', 'Compare carts by time'));
  slider.oninput = inspect;
  const events = element('div', review);
  const conflict = button(review, t('다음 충돌 시각', 'Next conflict'), () => {
    const hits = attempt.collisions;
    slider.value = String(hits.find(time => time > Number(slider.value)) ?? hits[0]);
    inspect();
  });
  const key = t('화살표는 이동, 별표는 납품, 괄호는 대기입니다. 붉은 줄에서 두 수레가 길을 함께 씁니다.',
    'Arrows show travel, stars mark deliveries, brackets mean waiting. Red rows mark shared roads.');
  element('small', review, key);
  const table = element('table', review);
  const header = element('tr', element('thead', table));
  for (const label of [t('시간', 'Time'), ...labels]) element('th', header, label);
  const body = element('tbody', table);
  function describe(slot) {
    if (!slot) return '0';
    if (slot.wait) return '(' + slot.at + ')';
    if (slot.sell) return '★ ' + slot.at;
    return slot.at + ' → ' + slot.to;
  }
  function inspect() {
    const time = Number(slider.value);
    tick.textContent = clock(time) + ' - ' + clock(time + 1) +
      (attempt.collisions.includes(time) ? t(' / 길이 겹칩니다', ' / Road conflict') : '');
    events.replaceChildren();
    attempt.carts.forEach((cart, i) => {
      const slot = cart.slots[time];
      const frames = cart.trip.frames.filter(frame => frame.time <= time);
      chart(rows[i].canvas, game.map, frames, slot?.to ?? frames.at(-1).at, {
        route: cart.trip.frames, color: i ? '#ffba76' : '#92baff', conflict: attempt.collisions.includes(time),
      });
      element('div', events, labels[i] + ' / ' + describe(slot));
    });
    Array.from(body.rows).forEach((row, i) => row.classList.toggle('kc-tick', i === time));
  }
  function update() {
    tip.textContent = '';
    attempt = game.check(current());
    const stars = game.stars(attempt);
    best[index] = Math.max(best[index], stars);
    title.textContent = name + ' / ★ ' + best.reduce((sum, n) => sum + n, 0) + '/' + rounds.length * 3;
    picker.options[index].text = (index + 1) + ' / ' + weather[game.map.weather] + ' ' + '★'.repeat(best[index]);
    next.disabled = !stars;
    review.hidden = !attempt;
    rows.forEach(({ inputs, canvas, end }, i) => {
      const [route, delay] = current()[i];
      const options = game.choices[i][route];
      const cart = options[delay];
      end.textContent = cart ? t('귀환 ', 'Return ') + clock(cart.finish) :
        t('마감 전에 닿지 못합니다.', 'Missed a deadline.');
      canvas.hidden = !attempt;
      Array.from(inputs[1].options).forEach((opt, j) => {
        opt.text = clock(j) + (options[j] ? '' : ' ×');
      });
    });
    if (!attempt) {
      verdict.textContent = t('× 표시가 없는 시각이나 다른 경로를 고르세요.', 'Pick a time without × or another route.');
      return;
    }
    const hits = attempt.collisions;
    conflict.disabled = !hits.length;
    verdict.textContent = hits.length ?
      t('길이 겹치는 시간 ', 'Conflict duration ') + hits.length * 30 + t('분', ' min') :
      '★'.repeat(stars) + ' / ' + clock(attempt.finish) + ' / +' + attempt.delay * 30 + t('분', ' min');
    slider.max = String(attempt.finish - 1);
    slider.value = String(hits[0] ?? 0);
    body.replaceChildren();
    for (let time = 0; time < attempt.finish; time++) {
      const row = element('tr', body);
      const hit = hits.includes(time);
      row.classList.toggle('kc-clash', hit);
      const cell = element('td', row);
      button(cell, (hit ? '! ' : '') + clock(time), () => {
        slider.value = String(time);
        inspect();
      });
      for (const cart of attempt.carts) element('td', row, describe(cart.slots[time]));
    }
    inspect();
  }
  function start() {
    index = picker.selectedIndex;
    game = dispatch(index);
    target.textContent = t('★ 안전 귀환 / ★★ 마지막 귀환 ', '★ Safe / ★★ Last return ') +
      clock(game.target.finish) + t(' / ★★★ 두 출발 지연 합계 ', ' / ★★★ Total departure delay ') +
      game.target.delay * 30 + t('분', ' min');
    controls.replaceChildren();
    rows = game.choices.map((options, i) => {
      const card = element('div', controls, null, 'kc-signal');
      element('strong', card, labels[i] + ' / ' + options[0][0].stops.map(n => '★' + n).join(' → '));
      const route = select(card, options.map(([first], j) => [String(j), '0-' + first.route.replaceAll('x', '').split('').join('-')]));
      const delay = select(card, options[0].map((_, j) => [String(j), clock(j)]));
      const inputs = [route, delay];
      inputs.forEach((control, j) => {
        control.setAttribute('aria-label', labels[i] + ' / ' + fields[j]);
        control.selectedIndex = current()[i][j];
        control.onchange = () => {
          current()[i][j] = control.selectedIndex;
          update();
        };
      });
      const end = element('small', card);
      const canvas = element('canvas', card);
      canvas.setAttribute('aria-label', labels[i]);
      canvas.setAttribute('role', 'img');
      return { inputs, canvas, end };
    });
    update();
  }
  picker.onchange = start;
  start();
}
