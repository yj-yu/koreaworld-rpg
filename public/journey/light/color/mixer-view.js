import {
  el, box, button, labelled, drawing, gradient, svg, rect, circle, path, text, channelKey, readout, swatch
} from './ui.js';
import { channels, ink, paint, primary, report, sum } from './spectra.js';

function theatre(t, stage, state, output) {
  const scene = drawing('hero', 480, 235,
    t(['조명 무대', 'Lighting stage']) + ' ' + report(output));
  const dusk = gradient(scene, 'co-dusk', [[0,'#261c42'], [.68,'#091328'], [1,'#475069']]);
  rect(scene, 0, 0, 480, 235, dusk, 14);
  // Theatre curtains, brass suspension rod and the apron.
  for (const flip of [false, true]) {
    const side = svg(scene, 'g', {transform:flip ? 'translate(480 0) scale(-1 1)' : ''});
    for (let i = 0; i < 5; i++) {
      path(side, 'M0 0 H' + (96 - i * 16) + ' Q80 70 24 119 L44 232 H0 Z',
        ['#704067','#462650','#652d4e','#4e2443','#321a37'][i]);
    }
    rect(side, 0, 117, 28, 8, '#e4b373', 4);
  }
  rect(scene, 0, 212, 480, 8, '#64536a');
  rect(scene, 0, 220, 480, 15, '#171935');
  rect(scene, 12, 10, 456, 4, '#d4b990', 2);
  stage.bank.forEach(({ id, rgb }, i) => {
    const x = 54 + 372 * i / (stage.bank.length - 1);
    const colour = paint(rgb, Math.max(...rgb));
    const intensity = state[i] / stage.limit;
    const cone = gradient(scene, 'co-beam-' + i, [
      [0, colour, .8 * intensity], [1, colour, .04 * intensity]
    ]);
    path(scene, 'M' + (x-16) + ' 54 h32 L172 175 H68 Z', cone);
    rect(scene, x-5, 10, 10, 13, '#9eacc6', 3);
    rect(scene, x-23, 20, 46, 37, '#050814', 8);
    rect(scene, x-19, 23, 38, 24, '#293452', 6);
    text(scene, x, 35, id, '#f8f4e8', 20);
    rect(scene, x-18, 49, 36, 6, state[i] ? colour : '#485065', 3);
  });

  [output, stage.goal].forEach((rgb, index) => {
    const x = index ? 360 : 120;
    const colour = paint(rgb, stage.full);
    const halo = gradient(scene, 'co-halo-' + index, [[.48,colour,.62],[1,colour,0]], true);
    circle(scene, x, 144, 91, halo);
    const rim = circle(scene, x, 144, 57, '#070b18');
    rim.setAttribute('stroke', index ? '#ffcd7e' : '#83f0dc');
    rim.setAttribute('stroke-width', '3');
    circle(scene, x, 144, 51, colour);
    text(scene, x, 145, t(index ? ['목표', 'Goal'] : ['현재', 'Now']), ink(rgb, stage.full), 21);
  });
  return scene;
}

function meter(c, now, goal, full) {
  const bar = el('span');
  bar.style.width = now * 100 / full + '%';
  bar.style.background = primary[c];
  const tick = el('i');
  tick.style.left = 'calc(' + (goal * 100 / full) + '% - 1px)';
  return box('meter', channelKey(c), box('track', bar, tick),
    el('b', now === goal ? 'mint' : '', now + ' / ' + goal));
}

export function mixerView({ t, game, state, hint }) {
  const { stage } = game;
  const rgb = game.output(state);
  const free = stage.budget - sum(state);
  const desk = box('bank');
  stage.bank.forEach(({ id, rgb: weight }, i) => {
    const knob = (sign, caption) => {
      const key = i + sign;
      const b = button('move-' + key, sign === '+' ? '+' : '−', 'knob', !game.move(state,key));
      if (hint === key) b.classList.add('co-highlight');
      return labelled(b, id + ' ' + caption + ' (' + report(weight) + ')');
    };
    const lamp = box('lens', swatch(weight, Math.max(...weight), id), el('b', '', report(weight)));
    desk.append(box('tile', box('fader', lamp, knob('-', t(['낮추기', 'Lower'])),
      el('b', 'gold', state[i]), knob('+', t(['올리기', 'Raise']))),
      meterTrack(state[i], stage.limit, paint(weight,Math.max(...weight)))));
  });
  return box('duet',
    box('panel', theatre(t, stage, state, rgb),
      box('pair', readout(rgb, stage.full, t(['현재', 'Now'])),
        readout(stage.goal, stage.full, t(['목표', 'Goal']))),
      ...channels.map((_, c) => meter(c, rgb[c], stage.goal[c], stage.full)),
      el('span', 'quiet', t(['흰 눈금이 목표예요. 빛을 더하면 세 성분이 각각 더해져요.',
        'White marks show the goal. Adding light adds the values of each component.']))),
    box('panel',
      box('caption', el('b','',t(['남은 전력', 'Power left'])), el('b','gold',free + ' / ' + stage.budget)),
      meterTrack(free, stage.budget, '#ffcd7e'),
      el('span', 'quiet', free ? t(['조명 옆 숫자는 전력 한 칸당 빛의 양이에요. 밝기는 0부터 4까지예요.',
        'Each label shows the light per power step. Set brightness from 0 to 4.']) :
        t(['전력을 다 썼어요. 다른 조명을 낮추면 다시 올릴 수 있어요.',
          'All power is in use. Lower a lamp to free up a step.'])), desk));
}

function meterTrack(n, limit, colour) {
  const fill = el('span');
  fill.style.width = n * 100 / limit + '%';
  fill.style.background = colour;
  return box('track', fill);
}
