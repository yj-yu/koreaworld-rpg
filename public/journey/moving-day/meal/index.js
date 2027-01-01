import { action, el, selected, group, announce, repaint } from '../elements.js';
import { dishes, tables } from './guests.js';
import { check, supper } from './logic.js';

function describe(t,[rule,a,b]) {
  const name = i => t(dishes[i]);
  const mark = t({
    seat:['자리 번호', 'Seat number'],
    not:['피할 자리', 'Avoid seat'],
    gap:['한 사람 사이', 'One seat between'],
    before:['왼쪽에 놓기', 'Left of'],
    beside:['바로 옆', 'Next to']
  }[rule]);
  return name(a) + ' / ' + mark + ' / ' +
    (rule === 'seat' || rule === 'not' ? String(b) : name(b));
}

export function mount({root,english,level,data,save,finish}) {
  const t = pair => pair[Number(english)];
  const table = tables[level];
  const game = supper(table,data);
  const status = announce(el('p','md-feedback'));
  const names = table.guests.map(t);
  const menu = dishes.slice(0,names.length).map(t);
  let dish = menu.findIndex((_,i) => !game.seats.includes(i));
  if (dish < 0) dish = 0;
  let suggestion = null;
  const openSeat = t(['빈자리', 'Empty place']);

  function update(note) {
    suggestion = null;
    save(game.snapshot());
    const next = menu.findIndex((_,i) => !game.seats.includes(i));
    if (next >= 0) dish = next;
    render(note);
  }

  function serve(i) {
    const value = game.seats[i] === dish ? null : dish;
    if (game.serve(i,value)) update(names[i] + ' / ' + (menu[value] ?? openSeat));
  }

  function hints() {
    suggestion = game.hint();
    if (!suggestion) return;
    dish = suggestion.dish;
    render(t(['추천 자리', 'Suggested seat']) + ' / ' +
      names[suggestion.index] + ' / ' + menu[dish]);
  }

  function dinner() {
    const board = el('div','md-side');
    board.append(el('strong','',t(['왼쪽부터 순서대로', 'In order from the left'])));
    names.forEach((name,i) => {
      const value = game.seats[i];
      const seat = action('seat'+i,'',()=>serve(i),
        'md-seat' + (suggestion?.index === i ? ' md-outline' : ''));
      seat.append(el('span','md-small',(i+1) + ' ' + name),
        el('strong','',menu[value] ?? openSeat));
      board.append(seat);
    });
    const tray = el('div','md-row');
    menu.forEach((label,i) => {
      const used = game.seats.indexOf(i);
      const text = (used === -1 ? '' : (used+1)+' / ') + label;
      tray.append(selected(action('dish'+i,text,()=>{
        suggestion = null;
        dish = i;
        render(label + ' / ' + t(['받을 사람을 선택하세요.', 'Choose who gets this.']));
      }),dish===i));
    });
    if (!game.result) board.append(tray);
    return board;
  }

  function render(note) {
    status.textContent = note;
    const result = game.result;
    const receipt = el('div','md-side md-receipt');
    receipt.append(el('strong','md-number',t(['접힌 주문서', 'Folded receipt']) + ' / ' + game.moves));
    for (const clue of table.clues) {
      const valid = check(clue,game.seats);
      receipt.append(el('span',valid === null ? 'md-small' : valid ? 'md-good' : 'md-error',
        (valid === null ? '○ ' : valid ? '✓ ' : '× ') + describe(t,clue)));
    }
    if (result) {
      receipt.append(el('p','md-copy',t(table.toast)),
        action('finish',t(['바닥에 앉아 짜장면 먹기', 'Sit on the floor for jajangmyeon']) +
          ' / ' + result.score,()=>finish(result),'md-primary'));
    } else {
      receipt.append(group('md-row',
        action('undo',t(['한 그릇 전', 'Undo serving']),()=>{
          game.undo();
          update(t(['방금 놓은 그릇을 치웠어요.', 'Last serving undone.']));
        },'',!game.canUndo),
        action('hint',t(['자리 힌트', 'Seat hint']),hints),
        suggestion && action('apply',t(['그릇 놓기', 'Serve dish']),()=>serve(suggestion.index),'md-primary')),
        status);
    }
    repaint(root,el('h3','',t(['첫 저녁 배달', 'First dinner delivery'])),
      el('p','md-copy',t(['음식을 골라 자리를 누르세요. 놓인 음식을 옮기면 두 그릇이 바뀝니다.',
        'Select a dish, then tap a seat. Moving a served dish swaps the two bowls.'])),
      group('md-split',dinner(),receipt));
  }
  render(t(['모든 주문을 맞추면 함께 먹을 수 있어요.',
    'Get every order right to share the meal.']));
}
