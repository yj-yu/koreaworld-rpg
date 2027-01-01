import { company, propName } from './company.js';

const letter = i => String.fromCharCode(i+65);
const tilt = dir => dir ? '\\' : '/';

function grid({el,frame,view}, title) {
  const size = view.plan.size;
  const box = el('div',frame,'','show-board');
  box.style.gridTemplateColumns = 'repeat(' + size + ',minmax(0,1fr))';
  box.setAttribute('role','group');
  box.setAttribute('aria-label',title);
  return Array.from({length:size*size}, (_,n) => {
    const square = el('div',box,'','show-square');
    square.setAttribute('role','img');
    square.setAttribute('aria-label',(Math.floor(n/size)+1) + ', ' + (n%size+1));
    return square;
  });
}

function mark(el, cell, style, label, description) {
  cell.setAttribute('data-hall',style);
  cell.setAttribute('aria-label',cell.getAttribute('aria-label') + ' / ' + description);
  if (label) el('span',cell,label);
}

export function rain(ui) {
  const {frame, el, t, name, action, move, view} = ui;
  const {plan, data, status} = view;
  el('div',frame,t('소나기 예보예요. 가림막을 밀어 소품 상자(◆)를 전부 덮으세요. 환기구(×)는 열어 두고 가림막은 겹치지 않게 해요.',
    'Rain is coming. Slide the awnings to cover every prop case (◆). Keep vents (×) open. Do not overlap awnings.'),'df-note');
  const squares = grid(ui,t('소품 보관소', 'Prop store'));
  for (const [at,cell] of squares.entries()) {
    const cover = status.cells[at];
    const bay = plan.bays.find(b => b.cell === at);
    const vent = plan.vents.includes(at);
    const overlap = cover.length > 1;
    const key = cover.map(letter).join('');
    const symbol = overlap ? '!' : vent ? '×' : bay ? '◆' : '';
    const error = overlap || (vent && cover.length) || (bay && !cover.length);
    const words = bay ? name(bay.id) : vent ? t('환기구', 'Vent') : t('빈 자리', 'Space');
    const state = overlap ? t('겹침', 'Overlap') : cover.length ? t('덮임', 'Covered') : t('열림', 'Open');
    mark(el,cell,error ? 'miss' : cover.length ? 'roof' : '',symbol + key,
      [words,state,key].join(' '));
  }
  const ready = plan.bays.length - status.wet.length;
  const info = el('div',frame,'','show-script');
  const flags = [
    t('덮인 상자', 'Sheltered') + ' ' + ready + '/' + plan.bays.length,
    t('겹침', 'Overlap') + ' ' + status.collisions,
    t('막힌 환기구','Blocked vents') + ' ' + status.blocked.length,
  ];
  el('strong',info,flags.join(' / '));
  if (status.wet.length) {
    const wet = status.wet.map(({id}) => name(id) + ' (' + propName(company[id].prop,t) + ')');
    el('div',info,t('비에 노출', 'Exposed') + '  ' + wet.join(', '));
  }
  el('div',frame,t('각 가림막의 첫 칸을 고르세요. 가로는 왼쪽부터, 세로는 위부터 세요.',
    'Pick a starting square for each awning. Count across from the left or down from the top.'),'df-note');
  for (const [i,lane] of plan.lanes.entries()) {
    const track = lane.vertical ? t('세로줄', 'Column') : t('가로줄', 'Row');
    const title = letter(i) + '  ' + track + ' ' + (lane.line + 1) +
      ' / ' + lane.span + t('칸', ' squares');
    el('strong',frame,title);
    const options = el('div',frame,'','show-clicks');
    for (let j = 0; j <= plan.size-lane.span; j++) {
      const btn = action(options,'awning-'+i+'-'+j,(j+1) + ' ~ ' + (j+lane.span),() => move(i,j));
      btn.setAttribute('aria-pressed',String(data[i] === j));
      btn.setAttribute('aria-label',title + ' / ' + btn.textContent);
    }
  }
}

export function lights(ui) {
  const {frame, el, t, name, action, move, view, message} = ui;
  const {plan, data, status} = view;
  el('div',frame,t('빛이 왼쪽에서 들어와 공연 순서대로 번호등을 한 번씩 지나고 아래쪽 출구로 나가야 해요. 아래 단추로 거울을 돌리세요.',
    'Send light in from the left through every numbered lamp once, in show order, then out through the bottom port. Turn the mirrors below.'),'df-note');
  el('div',frame,t('왼쪽 입구 줄', 'Entry row on left') + ' ' + (plan.start+1) +
    ' / ' + t('아래 출구 칸', 'Exit column below') + ' ' + (plan.goal+1),'show-plan');
  const squares = grid(ui,t('조명판','Light board'));
  for (const step of status.route) {
    for (const direction of [(step.incoming + 2) % 4, step.direction]) {
      el('i',squares[step.at]).setAttribute('data-ray',String(direction));
    }
  }
  for (const [i,at] of plan.mirrors.entries()) {
    const description = letter(i) + ' ' + (data[i] ? t('왼쪽 위에서 오른쪽 아래', 'Top left to bottom right') :
      t('왼쪽 아래에서 오른쪽 위', 'Bottom left to top right'));
    mark(el,squares[at],'mirror',letter(i)+tilt(data[i]),description);
  }
  for (const [i,flag] of plan.flags.entries()) {
    const lit = i < status.right;
    mark(el,squares[flag.cell],lit ? 'lamp-on' : 'lamp',String(i+1),
      (i+1) + ' ' + name(flag.id) + ' ' + (lit ? t('점등', 'Lit') : t('대기', 'Waiting')));
  }
  const entry = plan.start*plan.size;
  const exit = (plan.size - 1)*plan.size + plan.goal;
  // The first and last cells can be occupied by lights. Keep the number
  // visible and mark the corresponding edge even in that case.
  squares[entry].style.borderLeft = '4px solid #ffda87';
  squares[exit].style.borderBottom = '4px solid #9ff1da';
  const switches = el('div',frame,'','show-clicks');
  for (const [i,dir] of data.entries()) {
    const at = plan.mirrors[i];
    const b = action(switches,'mirror-'+i,letter(i)+' '+tilt(dir),() => move(i));
    b.setAttribute('aria-label',t('거울 돌리기','Turn mirror') + ' ' +
      squares[at].getAttribute('aria-label'));
  }
  const route = status.lit.map(index => index+1).join(' → ') || t('없음','None');
  el('div',frame,t('빛이 지난 순서', 'Beam order') + '  ' + route,'show-script');
  if (status.right < plan.flags.length) {
    const flag = plan.flags[status.right];
    message(t('다음 차례', 'Next in line') + '  ' + (status.right+1) + '. ' + name(flag.id));
  } else if (!status.clear) {
    message(t('출구까지 빛을 이어 주세요.', 'Guide the light to the exit.'));
  }
}

export function tipFor(ui,tip) {
  const {t,name,view} = ui;
  if (view.scene === 'cast') return (tip.remove ? t('섭외 취소', 'Release') :
    t('섭외하기','Book')) + '  ' + name(tip.id);
  if (view.scene === 'rain') return letter(tip.lane) + '  ' + t('시작 칸', 'Start at') + ' ' + (tip.offset+1);
  if (view.scene === 'cues') return (tip.undo ? t('순서에서 빼기','Remove from order') :
    t('다음 팀','Next act')) + '  ' + name(tip.id);
  return t('거울 돌리기','Turn mirror') + '  ' + letter(tip.index) + ' → ' + tilt(tip.direction);
}
