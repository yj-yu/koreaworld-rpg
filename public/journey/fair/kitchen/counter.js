import {draw, shuffle} from './pantry.js';

// Customers have ranked choices. Some orders are interchangeable, but a
// quick sale of the last popular plate can leave a later guest with nothing.
export const guests = [
  ['개막식 사회자', 'Opening host'],
  ['매표소 이웃', 'Ticket clerk'],
  ['풍선 장수', 'Balloon seller'],
  ['탈춤 연희자', 'Mask dancer'],
  ['야학 선생님', 'Evening teacher'],
  ['천막 설치 기사', 'Tent builder'],
  ['수화 통역사', 'Sign language interpreter'],
  ['조명 기사', 'Lighting operator'],
  ['사진 동아리 회장', 'Photo club leader'],
  ['안내소 자원봉사자', 'Volunteer guide'],
  ['장터 소식지 기자', 'Market reporter'],
  ['종이접기 강사', 'Paper craft instructor'],
  ['분수대 청소원', 'Fountain cleaner'],
  ['꽃집 주인', 'Florist'],
  ['악기 조율사', 'Instrument tuner'],
  ['분장사', 'Makeup artist'],
];

export function requests(seed,level,menu,cooked) {
  const rand=draw(seed ^ 0xa712cd);
  const people=shuffle(guests,rand);
  const inventory=menu.map(card=>cooked.filter(dish=>dish.id===card.id).length);
  const witnesses=shuffle(cooked,rand);
  const queue=witnesses.map((dish,i)=>{
    const index=menu.findIndex(card=>card.id===dish.id);
    const others=shuffle(menu.map((_,j)=>j).filter(j=>j!==index),rand);
    const count=level===1 ? 2 : 2+rand(2);
    const options=shuffle([index,...others.slice(0,count-1)],rand);
    return {name:people[i],options};
  });
  // All guests have at least one valid handover. Encourage looking ahead
  // even in a lucky draw where every first choice would be available.
  const favourite=queue[0].options[0];
  const last=queue.at(-1);
  if (!last.options.includes(favourite)) last.options.unshift(favourite);
  else last.options=[favourite,...last.options.filter(d=>d!==favourite)];
  return {inventory,queue,menu};
}

export function handover(rush, assignments) {
  const stock=rush.inventory.slice();
  let tips=0;
  const receipts=[];
  for (const [index,id] of assignments.entries()) {
    const guest=rush.queue[index];
    const rank=guest?.options.indexOf(id) ?? -1;
    if (rank<0 || !stock[id]) throw Error('Order unavailable');
    stock[id]--;
    const value=guest.options.length-rank;
    tips+=value;
    receipts.push({guest,dish:rush.menu[id],value});
  }
  const next=rush.queue[assignments.length];
  const stuck=!!next && !next.options.some(id=>stock[id]);
  return {stock,tips,receipts,stuck,next};
}

export function bestService(rush) {
  let best=-1;
  const paths=[], path=[], stock=rush.inventory.slice();
  function sell(tips) {
    const guest=rush.queue[path.length];
    if (!guest) {
      if (tips<best) return;
      if (tips>best) paths.length=0;
      best=tips;
      paths.push(path.slice());
      return;
    }
    for (const [rank,id] of guest.options.entries()) {
      if (!stock[id]) continue;
      stock[id]--;
      path.push(id);
      sell(tips+guest.options.length-rank);
      path.pop();
      stock[id]++;
    }
  }
  sell(0);
  return {paths,best};
}
