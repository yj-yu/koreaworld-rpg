import { el, group, action, announce, selected, repaint } from '../elements.js';
import { households } from '../households.js';
import { prints } from './prints.js';
import { design, play, inspect, advice } from './runs.js';

export function mount({root, english, level, save, data, finish}) {
  const t = pair => pair[Number(english)];
  const print = prints[level];
  const house = households[level];
  const spec = design(print.rows);
  let game = play(spec,data);
  let tool = 1;
  let tip = null;
  const status = announce(el('p','md-feedback'));
  const coord = i => (Math.floor(i/spec.width)+1) + ', ' + (i%spec.width+1);
  const tools = [
    [1,['칠하기', 'Ink']],
    [-1,['빈칸 표시', 'Mark blank']],
    [0,['지우기', 'Erase']]
  ];
  const toolLabel = n => t(tools.find(([id])=>id===n)[1]);
  const tokens = {'1':'■','-1':'×','0':''};

  function changed(text) {
    tip = null;
    save(game.snapshot());
    render(text);
  }

  function mark(i,value) {
    if (!game.mark(i,value)) return;
    changed(coord(i) + ' / ' + toolLabel(value));
  }

  function hint() {
    tip = advice(spec,game.cells);
    if (!tip) return;
    const {line, count, index, reason, value} = tip;
    const explanation = reason === 'mistake'
      ? t(['다른 단서와 맞지 않는 표시입니다.', 'This mark conflicts with other clues.'])
      : (line.axis === 'row' ? t(['가로줄', 'Row']) : t(['세로줄', 'Column'])) +
        ' ' + (line.ordinal+1) + ' / ' + t(['가능한 배치 수', 'Possible patterns']) + ' ' + count +
        ' / ' + t(['어떤 배치에서도 이 칸은 같아요.', 'This square agrees in every pattern.']);
    render(explanation + ' ' + coord(index) + ' / ' + toolLabel(value));
  }

  function clue(line) {
    const {status} = inspect(line,game.cells);
    const label = line.groups.join(line.axis === 'row' ? ' ' : '\n') || '0';
    const node = el('span','md-clue md-' + status,label);
    if (line === tip?.line) node.classList.add('md-outline');
    return node;
  }

  function puzzle() {
    const board = el('div','md-print');
    board.style.setProperty('--cols',spec.width);
    board.append(el('span','md-clue','↘'),...spec.down.map(clue));
    spec.across.forEach((line,r) => {
      board.append(clue(line));
      for (const i of line.indices) {
        const value = game.cells[i];
        const cell = action('cell'+i,tokens[value],() => mark(i,value === tool ? 0 : tool),
          'md-pixel' + (value === 1 ? ' md-ink' : '') + (tip?.index === i ? ' md-outline' : ''));
        const label = coord(i) + ' / ' + (value ? toolLabel(value) : t(['미정', 'Unknown'])) +
          ' / ' + line.groups.join(' ') + ' + ' + spec.down[i%spec.width].groups.join(' ');
        cell.setAttribute('aria-label',label);
        cell.addEventListener('keydown', e => {
          const x = i%spec.width;
          const offset = {
            ArrowLeft:x ? -1 : 0, ArrowRight:x+1<spec.width ? 1 : 0,
            ArrowUp:r ? -spec.width : 0, ArrowDown:r+1<spec.height ? spec.width : 0
          }[e.key];
          if (offset == null) return;
          e.preventDefault();
          root.querySelector('[data-move-id=cell'+(i+offset)+']')?.focus();
        });
        board.append(cell);
      }
    });
    return board;
  }

  function controls() {
    const panel = el('div','md-side');
    const result = game.result;
    if (result) {
      panel.append(el('strong','md-number',t(print.name)),el('p','md-copy',t(print.story)),
        el('strong','',t(house.box)),el('p','md-copy',t(house.memory)),
        action('finish',t(['기억 간직하기', 'Keep memory']) + ' / ' + result.score,
          ()=>finish(result),'md-primary'));
    } else {
      panel.append(el('p','md-copy',t([
        '숫자는 이어진 색칠 칸의 수입니다. 묶음 사이는 한 칸 이상 비워요. 빈칸 표시는 선택입니다.',
        'Clues count consecutive ink squares. Leave a gap between runs. Blank marks are optional.'])));
      panel.append(group('md-row',...tools.map(([id,label]) =>
        selected(action('pen'+id,t(label),()=>{
          tool = id;
          render(t(label));
        }),tool===id))));
      panel.append(group('md-row',
        action('undo',t(['방금 표시 취소', 'Undo mark']),()=>{
          game.undo();
          changed(t(['한 칸을 되돌렸어요.', 'Undid one square.']));
        },'',!game.canUndo),
        action('hint',t(['단서 풀이', 'Explain clue']),hint),
        tip && action('apply',t(['표시 적용', 'Apply mark']),()=>mark(tip.index,tip.value),'md-primary')));
      if (spec.lines.some(line => inspect(line,game.cells).status === 'error')) {
        panel.append(el('strong','md-error',t(['붉은 단서의 줄을 확인하세요.', 'Check the lines with red clues.'])));
      }
      panel.append(status);
    }
    return panel;
  }

  function render(text) {
    status.textContent = text;
    const stats = t(['표시 횟수', 'Marks']) + ' ' + game.moves + ' / ' + spec.answer.length;
    repaint(root,group('md-row',el('h3','',t(['상자에 남은 인쇄 자국', 'A faded print on the box'])),
      el('span','md-small',stats)),group('md-split',puzzle(),controls()));
  }
  render(t(['숫자가 칸 수와 같은 줄부터 시작해 보세요.', 'Try a clue that fills its entire line.']));
}
