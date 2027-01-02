import { point, position, seams, workshop } from './seams.js';
import { button, element } from '../../directory-controls.js';

const colors = ['#355d61', '#3b566e', '#583f58', '#3e5242', '#633a43', '#593d35', '#224450', '#4e4463'];
const xOf = id => 32 + point(id).x * 62;
const yOf = id => 32 + point(id).y * 62;

function render(canvas, mounts, state, highlighted) {
  const ctx = canvas.getContext('2d');
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.fillStyle = '#11212c';
  ctx.fillRect(0, 0, 560, 250);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const { id, cells } of mounts) {
    for (const { index, mark } of cells) {
      const x = 32 + index % 8 * 62, y = 32 + Math.floor(index / 8) * 62;
      ctx.fillStyle = colors[id];
      ctx.fillRect(x, y, 62, 62);
      ctx.fillStyle = '#ffffff75';
      ctx.font = '22px sans-serif';
      ctx.fillText(['○', '✿', '◆', '∿'][mark], x + 31, y + 31);
    }
  }
  ctx.lineCap = ctx.lineJoin = 'round';
  function trace(path, width, color) {
    ctx.beginPath();
    for (const p of path) ctx.lineTo(xOf(p), yOf(p));
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  for (const edge of state.remaining) {
    trace(edge, 7, '#142331');
    ctx.setLineDash([5, 7]);
    trace(edge, 2, '#b2d0dd');
    ctx.setLineDash([]);
  }
  for (const path of state.strokes) {
    trace(path, 8, '#8d5725');
    trace(path, 5, '#e7ad44');
    trace(path, 2, '#fff6b2');
  }
  if (state.done) return;
  for (const id of state.choices) {
    ctx.beginPath();
    ctx.arc(xOf(id), yOf(id), 21, 0, 2 * Math.PI);
    ctx.fillStyle = highlighted === id ? '#ffe29a' : '#f5f8eb';
    ctx.fill();
    ctx.fillStyle = '#153043';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(position(id), xOf(id), yOf(id));
  }
  if (!state.fresh) {
    ctx.beginPath();
    ctx.arc(xOf(state.tip), yOf(state.tip), 10, 0, 2 * Math.PI);
    ctx.fillStyle = '#ff705e';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fff';
    ctx.stroke();
  }
}

export function gild(root, t) {
  const panel = element('details', root, null, 'kc-gild');
  element('summary', panel, t('금선 공방 / 복원한 조각에 금 입히기', 'Gold workshop / Gild your joins'));
  element('p', panel, t('점선마다 금을 한 번씩 입히세요. 첫 점을 고르고, 붉은 붓끝에서 이어지는 점으로 움직이세요. 막히면 새로 시작합니다. 붓을 적게 들수록 좋습니다.',
    'Cover each dashed join once. Pick a starting point, then move from the red tip to a neighbour. Start another stroke when stuck. Use as few strokes as possible.'));
  const canvas = element('canvas', panel);
  canvas.width = 1120;
  canvas.height = 500;
  canvas.setAttribute('role', 'img');
  const stats = element('p', panel, null, 'kc-status');
  stats.setAttribute('role', 'status');
  const choices = element('div', panel, null, 'kc-tools kc-points');
  const tools = element('div', panel, null, 'kc-tools kc-gold-tools');
  const note = element('p', panel);
  note.setAttribute('role', 'status');
  const undo = button(tools, t('무르기', 'Undo'), () => { game.undo(); draw(); });
  const redo = button(tools, t('다시 하기', 'Redo'), () => { game.redo(); draw(); });
  const suggest = button(tools, t('붓길 힌트', 'Brush hint'), () => {
    const { hint } = game.inspect();
    draw(hint);
    choices.querySelector('.kc-guide')?.focus();
  });
  const restart = button(tools, t('금선 다시 긋기', 'Regild'), () => {
    game.reset();
    draw();
  });
  const records = new Map();
  let game, mounts;
  function draw(highlight = null, focus = false) {
    if (!panel.open || !game) return;
    const state = game.inspect();
    render(canvas, mounts, state, highlight);
    stats.textContent = t('남은 이음선 ', 'Joins left ') + state.remaining.length +
      t(' / 붓질 ', ' / Strokes ') + state.strokes.length +
      t(' / 최소 붓질 ', ' / Minimum strokes ') + state.par;
    const prompt = state.done ? (state.strokes.length === state.par ?
      t('한 획도 낭비하지 않았습니다!', 'Every stroke counts. Perfect!') :
      t('모든 이음선에 금을 입혔습니다.', 'All joins are gilded.')) :
      state.fresh ? t('붓을 댈 점을 고르세요.', 'Choose a starting point.') :
      t('현재 붓끝 ', 'Brush tip ') + position(state.tip);
    note.textContent = prompt + (highlight === null ? '' : ' → ' + position(highlight));
    canvas.setAttribute('aria-label', stats.textContent + ' / ' + prompt);
    choices.replaceChildren();
    for (const id of state.choices) {
      const key = button(choices, position(id), () => {
        if (game.play(id)) draw(null, true);
      });
      if (id === highlight) key.className = 'kc-guide';
    }
    suggest.disabled = state.done;
    undo.disabled = restart.disabled = !state.undo;
    redo.disabled = !state.redo;
    if (focus) (choices.firstElementChild ?? undo).focus();
  }
  canvas.onclick = event => {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * 560 / rect.width;
    const y = (event.clientY - rect.top) * 250 / rect.height;
    const hit = game.inspect().choices.find(id => Math.hypot(x - xOf(id), y - yOf(id)) <= 29);
    if (hit != null && game.play(hit)) draw();
  };
  panel.ontoggle = () => draw();
  return (order, pieces) => {
    mounts = pieces;
    const lines = seams(mounts);
    const key = order.key + '/' + lines.join('/');
    if (!records.has(key)) records.set(key, workshop(lines));
    game = records.get(key);
    draw();
  };
}
