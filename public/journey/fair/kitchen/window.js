import {handover} from './counter.js';
import {el,trace} from './view.js';

export function serviceBoard(ui,rush,optimum,assignments) {
  const {shell,t,name,press,action,route,advance}=ui;
  const {stock,tips,receipts,stuck,next}=handover(rush,assignments);
  el(shell,'p',t('손님마다 원하는 한 접시를 건네세요. 앞에 적힌 음식일수록 만족도가 높아요. 뒤 손님 몫도 생각하세요.',
    'Serve one plate per guest. Earlier choices earn more smiles. Look ahead before giving away the last plate.'));
  const board=el(shell,'div','','fk-note');
  el(board,'strong',t('배식 완료','Served')+' '+assignments.length+'/'+rush.queue.length);
  el(board,'p',t('만족도','Smiles')+' '+tips+' / '+t('최고 기록','Best possible')+' '+optimum.best,'fk-tally');
  const stockLine=el(board,'div','','fk-row');
  for (const [i,qty] of stock.entries()) {
    if (qty) el(stockLine,'span',name(rush.menu[i].name)+' × '+qty,'fk-chip');
  }
  if (stuck) el(board,'p',t('원하는 음식이 다 나갔어요. 직전 선택을 취소해 음식을 남겨 보세요.',
    'All their choices sold out. Undo a sale to save them a plate.'),'fk-warn');
  route(optimum.paths,assignments,id=>[
    'serve-'+id,
    t('이 선택이면 모든 손님을 대접하면서 최고 만족도에 도전할 수 있어요.',
      'This keeps the best score possible while serving everyone.')+' / '+name(rush.menu[id].name)
  ]);

  if (next) {
    const ticket=el(shell,'div','','fk-ticket');
    el(ticket,'strong',t('주문 손님','Now serving')+' / '+name(next.name));
    el(ticket,'p',next.options.map(id=>name(rush.menu[id].name)).join(' › '));
    const pair=el(shell,'div','','fk-pair');
    for (const [position,id] of next.options.entries()) {
      const btn=press(pair,'serve-'+id,'',()=>action(id),'fk-card');
      btn.disabled=!stock[id];
      el(btn,'strong',name(rush.menu[id].name));
      el(btn,'span',stock[id] ? t('만족도','Smiles')+' +'+(next.options.length-position) : t('매진','Sold out'),
        stock[id]?'fk-fine':'fk-warn');
    }
    const waiting=rush.queue.slice(assignments.length+1);
    if (waiting.length) {
      const line=el(shell,'div','','fk-note');
      el(line,'strong',t('다음 손님들','Still in line'));
      for (const guest of waiting) {
        const row=el(line,'p','','fk-muted');
        el(row,'strong',name(guest.name)+' / ');
        for (const [j,id] of guest.options.entries()) {
          if (j) el(row,'span',' › ');
          el(row,stock[id]?'span':'s',name(rush.menu[id].name));
        }
      }
    }
  }
  trace(shell,t('배식 기록','Plates served'),receipts.map(({guest,dish,value})=>
    name(guest.name)+' / '+name(dish.name)+' +'+value));
  advance(!next,tips===optimum.best,t('여분 재료 회수','Collect spare supplies'));
}
