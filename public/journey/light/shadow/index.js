import { descriptions } from './meta.js';
import { experiment, move } from './mechanism.js';
import { theatre, cast, distances, levels } from './theatre.js';
import { lantern as stencil } from './stencil.js';
import { penumbra } from './penumbra.js';
import { stage, lantern, beams } from './gallery.js';
import { make, key, instructions } from './ui.js';
import { code } from './draw.js';
import { css } from './style.js';

export const models = [theatre, stencil, penumbra];

const science = [
  [
    ['인형은 높이 20cm, 등불에서 막까지는 120cm예요. 인형과 막은 평행하고 작은 점에서 빛이 퍼져요.',
      'Each puppet is 20 cm tall and the screen is 120 cm from a point lamp. Puppet and screen are parallel.'],
    ['120을 등불에서 인형까지의 거리로 나누면 확대율이 나와요. 인형 높이에 이 값을 곱하면 그림자 높이예요.',
      'Divide 120 by the distance from lamp to puppet to get magnification. Multiply the puppet height by it for shadow height.'],
    ['그림자 중심은 등불 높이에 인형과 등불의 높이 차이를 확대해 더한 값이에요. 가운데 선을 기준으로 아래는 음수예요.',
      'Add the magnified height difference between puppet and lamp to the lamp height. Negative readings are below the center line.'],
    ['인형마다 막이 따로 있고 모든 등불은 하나의 막대에 달려 있어요. 옆면도는 세로 폭을 줄여 그렸어요. 인형 이름을 눌러 옆면도를 바꿔요.',
      'Each bay has a separate screen. All lamps share one bar. Select a puppet to inspect its side view, compressed vertically.']
  ],
  [
    ['종이를 나란히 겹치고 뒤에서 평행한 빛을 비춘 모형이에요. 모든 층에서 뚫린 칸만 밝아요.',
      'Parallel rays pass through a stack of flat sheets. A cell is lit only if every layer has an opening.'],
    ['반짝이는 꽃은 빛을 받은 칸이에요. 마름모와 엑스를 모두 없애면 완성돼요.',
      'Glowing flowers are illuminated cells. Remove every diamond and cross to finish.'],
    ['아래 작은 도안에서 노란 칸은 구멍, 검은 칸은 종이예요. 위쪽 삼각형이 가리키던 변과 작은 점의 위치로 방향을 구분해요.',
      'On the smaller sheets gold cells are holes and dark cells are paper. The triangle marks the original top edge and a dot marks one side.'],
    ['숫자 각도는 손잡이 값이에요. 연결된 종이는 앞 종이의 실제 각도까지 더하거나 빼서 돌아가요. 도안 아래쪽에서 가림 상태를 확인하세요.',
      'The dial angle is relative. A linked sheet adds or subtracts the actual angle of the preceding sheet. Check the readout under each sheet.']
  ],
  [
    ['두 점광원에서 뻗은 빛을 17개 칸의 중심에서 검사해요. 광선이 가림판 끝에 걸려도 막힌 것으로 봐요.',
      'The two point lights are sampled at 17 cell centers. A ray grazing an edge counts as blocked.'],
    ['빨강과 청록이 모두 통과하면 밝고 둘 다 막히면 본그림자예요. 한 색만 남은 칸이 반그림자예요.',
      'Both rays give a bright patch. Blocking both creates a full shadow. One remaining color gives a partial shadow.'],
    ['점선은 막힌 뒤 빛이 갔을 경로예요. 흰 점이 아닌 색 점이 막힌 위치를 표시해요. 아래쪽 가는 색 띠는 각 빛이 닿는 범위예요.',
      'Dashes show where a blocked ray would have gone. Colored dots mark the stops. Thin strips show each light’s actual coverage.'],
    ['두 빛은 밝기가 일정하다고 가정해요. 거리 감쇠와 반사, 회절은 생략했어요. 가로축은 위치, 세로축은 등에서 잰 거리예요.',
      'The model treats brightness as constant and omits falloff, reflections and diffraction. Horizontal is position and vertical is depth from the lamps.']
  ]
];

function name(control, t) {
  const label = t(control.name);
  if (control.owner < 0) return label;
  return control.type === 'flip' || control.type === 'turn' ?
    code(control.owner) + ' / ' + label : label;
}

function reading(control, value, t) {
  if (control.type === 'rail') return distances[value] + ' cm';
  if (control.type === 'lift' || control.type === 'lamp') return levels[value] + ' cm';
  if (control.type === 'turn') return value * 90 + '°';
  if (control.type === 'flip') return value ? t(['뒷면', 'Back']) : t(['앞면', 'Front']);
  return String(value + control.min);
}

function dialText(model, control, t) {
  if (control.type === 'rail' || control.type === 'lift') {
    let label = t(cast[model.actors[control.owner].shape]);
    if (control.linked >= 0) label += ' ⇄ ' + t(cast[model.actors[control.linked].shape]);
    return label + ' / ' + name(control, t);
  }
  if (control.type === 'turn' && model.layers[control.owner].gear) {
    const gear = model.layers[control.owner].gear;
    const other = code(control.owner - 1);
    return name(control, t) + ' ' + (gear > 0 ? '+' : '-') + other;
  }
  return name(control, t);
}

function rationale(control, direction, t) {
  switch (control.type) {
    case 'rail':
      return direction < 0 ? t(['등불에 가까울수록 그림자가 커져요.', 'Nearer the lamp gives a larger shadow.']) :
        t(['등불에서 멀어질수록 그림자가 작아져요.', 'Farther from the lamp gives a smaller shadow.']);
    case 'lamp':
      return t(['등불을 움직이면 그림자는 반대로 움직여요.', 'The shadow moves opposite to the lamp.']);
    case 'lift':
      return t(['인형을 움직인 만큼보다 그림자가 더 멀리 움직여요.', 'The shadow travels farther than the puppet.']);
    case 'turn':
      return t(['회전하면 모서리 구멍이 어디로 가는지 보세요.', 'Follow a corner opening as it turns.']);
    case 'flip':
      return t(['종이 앞뒷면을 바꾸면 구멍의 순서가 뒤집혀요.', 'Flipping reverses the pattern of openings.']);
    case 'red':
    case 'cyan':
      return t(['한 등을 옮기면 그 색의 그림자만 반대로 움직여요.', 'Only that lamp’s shadow moves the other way.']);
    case 'depth':
      return t(['등과 판의 간격이 두 그림자의 폭을 정해요.', 'The lamp-to-shutter gap controls both shadow widths.']);
    default:
      return t(['판을 옮기면 두 그림자가 나란히 움직여요.', 'Both shadows shift along with the shutter.']);
  }
}

export function mount({ root, level, mode, t, restore, save, finish, notify, tools }) {
  const model = models[mode](level);
  const game = experiment(model, mode, level, restore, save, finish);
  const page = make(root, 'section', 'room');
  make(page, 'style', '', css);
  const header = make(page, 'div', 'heading');
  make(header, 'h3', '', t(model.title));
  const count = make(header, 'strong');
  make(page, 'p', 'goal', t(descriptions[mode]));
  const columns = make(page, 'div', 'columns');
  const left = make(columns, 'div', 'gallery');
  const right = make(columns, 'div', 'bench');
  const renderArt = [stage, lantern, beams][mode](left, game, t);
  make(right, 'p', 'lesson', t(model.lesson));
  const dials = make(right, 'div', 'dials');
  let hint = null, closed = false;
  const inputs = model.controls.map((control, index) => {
    const holder = make(dials, 'div', 'dial');
    const title = dialText(model, control, t);
    make(holder, 'span', '', title);
    const bar = make(holder, 'div', 'bar');
    const flip = control.type === 'flip', turn = control.type === 'turn';
    const low = flip ? null : key(bar, turn ? '↶' : '−', () => adjust(index, -1), 'minus');
    const output = make(bar, 'strong');
    const high = key(bar, flip ? '↔' : turn ? '↷' : '+', () => adjust(index, 1), 'plus');
    if (flip) bar.classList.add('single');
    return { holder, low, high, output, title };
  });
  const actions = make(right, 'div', 'history');
  const undo = key(actions, t(['무르기', 'Undo']), () => review('undo'));
  const redo = key(actions, t(['다시 실행', 'Redo']), () => review('redo'));
  const restart = key(actions, t(['처음부터', 'Restart']), () => review('restart'));
  const guidance = make(right, 'div', 'choices');
  const ask = key(guidance, t(['한 걸음 힌트', 'One hint']), showHint, 'hint');
  const follow = key(guidance, t(['힌트 실행', 'Try hint']), () => step(hint), 'follow');
  const message = make(right, 'p', 'message');
  message.setAttribute('role', 'status');
  instructions(page, ['빛의 원리와 조작법', 'How the light works'], science[mode], t);
  if (game.readOnly) notify(t(['이전 기록을 읽지 못해 저장 없이 실험해요.',
    'Could not restore the earlier record. This run is practice only.']));

  function adjust(index, direction) {
    if (closed || !game.turn(index, direction)) return;
    hint = null;
    if (!closed) render(model.controls[index]);
  }
  function review(action) {
    if (closed || !game[action]()) return;
    hint = null;
    render();
  }
  function showHint() {
    if (closed) return;
    hint = game.hint();
    render();
  }
  function step(next) {
    if (closed || !next || game.finished) return false;
    const { low, high } = inputs[next.index];
    const button = next.direction < 0 && low ? low : high;
    if (button.disabled) return false;
    button.click();
    return true;
  }
  function render(control) {
    const { view, state } = game;
    renderArt(view, control);
    count.textContent = t(['일치', 'Matched']) + ' ' + view.count + '/' + view.total + ' / ' +
      t(['조작', 'Moves']) + ' ' + game.moves;
    inputs.forEach(({ holder, low, high, output, title }, i) => {
      const dial = model.controls[i];
      const current = reading(dial, state[i], t);
      output.textContent = current;
      holder.classList.toggle('tip', hint?.index === i);
      for (const [button, dir] of [[low, -1], [high, 1]]) {
        if (!button) continue;
        const next = move(model.controls, state, i, dir);
        const value = next ? reading(dial, next[i], t) : current;
        button.setAttribute('aria-label', title + ' / ' + current + ' → ' + value);
        button.disabled = game.finished || !next;
      }
    });
    undo.disabled = !game.undoable;
    redo.disabled = !game.redoable;
    restart.disabled = game.finished || (!game.moves && !game.redoable);
    ask.disabled = game.finished;
    follow.disabled = !hint;
    if (game.finished) {
      message.textContent = game.readOnly ? t(['연습을 마쳤어요.', 'Practice complete.']) :
        t(['목표와 정확히 맞았어요!', 'An exact match!']);
    } else if (hint) {
      const dial = model.controls[hint.index];
      const next = move(model.controls, state, hint.index, hint.direction);
      message.textContent = inputs[hint.index].title + ' → ' + reading(dial, next[hint.index], t) + ' / ' +
        rationale(dial, hint.direction, t);
    } else {
      message.textContent = t(['최소 남은 조작', 'Fewest turns left']) + ' ' + game.hint().distance;
    }
  }
  render();
  tools.step = () => step(game.hint());
  return () => {
    closed = true;
    game.close();
    delete tools.step;
    page.remove();
  };
}
