import { full, glasses, trace } from './filters.js';
import { channels, equals, ink, paint, report } from './spectra.js';
import { box, button, drawing, el, labelled, readout, selected, svg, swatch } from './ui.js';

const windows = 'ABCD';

function fraction(glass) {
  return glass.pass.map((n, i) => channels[i] + ['0','½','1'][n]).join(' ');
}

// Every leaf gets an equal height lane. Parents sit at the midpoint
// of their children, so the rack can stretch without hiding a pane.
export function layout(stage) {
  const points = [];
  const depth = [];
  stage.parents.forEach((parent, i) => {
    depth[i] = parent < 0 ? 0 : depth[parent] + 1;
  });
  const pitch = 72 / (Math.max(...depth) + 1);
  for (let i = stage.parents.length - 1; i >= 0; i--) {
    const leaf = stage.leaves.indexOf(i);
    const rows = points.filter((_, j) => stage.parents[j] === i).map(p => p.y);
    const y = leaf >= 0 ? (leaf + .5) * 100 / stage.leaves.length :
      (Math.min(...rows) + Math.max(...rows)) / 2;
    points[i] = { x:16 + depth[i] * pitch, y };
  }
  return points;
}

function cable(scene, a, b, rgb) {
  const turn = (a.x + b.x) / 2;
  const d = 'M' + a.x + ' ' + a.y + ' C' + turn + ' ' + a.y + ' ' +
    turn + ' ' + b.y + ' ' + b.x + ' ' + b.y;
  for (const [width, colour] of [[10,'#3a4d66'], [6, paint(rgb, full)]]) {
    svg(scene,'path',{ d, stroke:colour, fill:'none', 'stroke-width':width,
      'vector-effect':'non-scaling-stroke' });
  }
}

export function filterView({ t, game, state, chosen, hint }) {
  const { stage } = game;
  const points = layout(stage);
  const rgb = trace(stage, state);
  const scene = drawing('circuit', 100, 100);
  scene.setAttribute('preserveAspectRatio','none');
  const board = box('board', scene);
  board.style.height = (stage.leaves.length * 76 + 12) + 'px';
  const tray = box('action', el('b', 'quiet', t(['보관함','Tray'])));
  const pass = box('key');
  const matrix = box('matrix', el('span'), el('b','mint',t(['현재','Now'])), el('b','gold',t(['목표','Goal'])));
  stage.leaves.forEach((node, i) => {
    const done = equals(rgb[node],stage.goal[i]);
    const pane = el('div', 'window', windows[i]);
    const { y } = points[node];
    pane.style.left = '91%';
    pane.style.top = y + '%';
    pane.style.color = ink(rgb[node],full);
    pane.style.background = paint(rgb[node],full);
    cable(scene, points[node], {x:91, y}, rgb[node]);
    board.append(pane);
    matrix.append(el('b', done ? 'mint' : '', windows[i]),
      readout(rgb[node],full), readout(stage.goal[i],full, done ? '✓' : ''));
  });
  state.forEach((id,i) => {
    const glass = glasses[id];
    const p = points[i];
    const slot = selected(button('slot-' + i, '', 'slot'), chosen === i);
    slot.append(el('b','', (i+1)), swatch(glass.pass,2,glass.mark));
    if (hint && hint.includes(String(i))) slot.classList.add('co-highlight');
    const info = [i+1,glass.mark,t(glass.name),fraction(glass)];
    if (p) {
      const parent = stage.parents[i];
      const source = parent < 0 ? {x:0,y:p.y} : points[parent];
      const beam = parent < 0 ? [full,full,full] : rgb[parent];
      cable(scene, source, p, beam);
      slot.style.top = p.y + '%';
      slot.style.left = p.x + '%';
      info.push(t(['입력','Input']), report(beam), t(['출력','Output']), report(rgb[i]));
      board.append(slot);
    } else {
      tray.append(slot);
      info.push(t(['보관함','Tray']));
    }
    labelled(slot, info.join(' '));
  });
  for (const id of stage.initial.slice().sort((a,b) => a-b)) {
    const glass = glasses[id];
    pass.append(box('tile', box('mid',swatch(glass.pass,2),el('b','',glass.mark+' '+t(glass.name))),
      el('span','', fraction(glass))));
  }
  const focus = chosen == null ? t(['번호를 두 개 누르면 필터가 서로 자리를 바꿔요.',
    'Pick two numbers to swap their filters.']) :
    (chosen+1) + ' ' + t(glasses[state[chosen]].name) + ' ' + fraction(glasses[state[chosen]]) +
    (rgb[chosen] ? ' → ' + report(rgb[chosen]) : '') + ' / ' +
    t(['바꿀 곳을 누르세요.', 'Pick its partner.']);
  return box('duet',
    box('panel', el('b','mint',t(['흰빛 R8 G8 B8 → 창', 'White R8 G8 B8 → windows'])),
      board, tray, el('span','gold',focus),matrix),
    box('panel', el('b','',t(['필터 통과율', 'Transmission'])),
      el('span','quiet',t(['각 창의 흰빛은 8에서 시작해요. 길을 따라 성분마다 통과율을 곱해요. 0은 차단, ½은 절반, 1은 전부 통과예요.',
        'Each window starts at 8 per component. Multiply along the path. 0 blocks, ½ halves and 1 passes all.'])),
      pass,el('span','quiet',t(['갈림길 앞의 필터는 연결된 창 모두에 영향을 줘요. 보관함은 빛이 지나지 않아요.',
        'A shared filter affects every window beyond it. No light travels through the tray.']))));
}
