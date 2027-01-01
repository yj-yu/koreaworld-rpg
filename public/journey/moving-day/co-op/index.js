import { el, action, group, selected } from '../elements.js';
import { chapters, extras } from '../campaign.js';
import { names } from '../chapters.js';
import { stamp } from '../art.js';
import { badges, report, resume, snapshot } from './progress.js';

function tabs(ui,current) {
  const {t} = ui;
  const links = {
    goals:['협동조합 목표', 'Co-op goals'],
    scores:['종목별 기록', 'By activity'],
    ongoing:['진행 중인 판', 'In progress']
  };
  return group('md-row',...Object.entries(links).map(([key,label])=>
    selected(action(key,t(label),()=>ui.club(key)),key===current)));
}

function residentCard(row,description,caption,handler) {
  const card = action('activity'+row.level,'',handler,'md-house');
  card.append(stamp(row.house),group('md-side',el('strong','',description),
    el('span','md-small',caption)),el('span','md-arrow','›'));
  return card;
}

function nextLabel(t,key) {
  if (key==='post') return t(['배달 부탁', 'Mail request']);
  if (key==='visit') return t(['새집 소식', 'Visit']);
  if (!key) return t(['목표 달성', 'Goal met']);
  return t(names[key]);
}

function launch(ui,row,key,back) {
  if (key==='post') ui.parcel(row.house.id,'all');
  else if (key==='visit') ui.visit(row.level);
  else if (!key) ui.open(row.level);
  else ui.play(row.level,key,back);
}

export function goals(ui) {
  const {t,book,post} = ui;
  const all = badges(snapshot(book,post));
  const count = all.filter(b=>b.earned).length;
  const grid = el('div','md-houses');
  for (const b of all) {
    const card = action('badge-'+b.id,'',()=>ui.goal(b.id),'md-house');
    card.append(el('span','md-number',b.earned?'✓':b.count+'/'+b.total),
      group('md-side',el('strong','',t(b.title)),el('span','md-small',t(b.goal))));
    grid.append(card);
  }
  return [
    tabs(ui,'goals'),
    el('h2','',t(['함께 한 일', 'What we built together'])+'  '+count+' / '+all.length),
    el('p','md-copy',t(['목표를 열면 이어서 할 수 있는 일을 찾을 수 있어요.',
      'Open a goal to find an activity that counts towards it.'])),
    grid
  ];
}

export function goal(ui,id) {
  const {t,book,post} = ui;
  const item = badges(snapshot(book,post)).find(b=>b.id===id);
  const back = ()=>ui.goal(id);
  const list = group('md-houses');
  for (const {row,action:key} of item.detail) {
    list.append(residentCard(row,t(row.house.area),nextLabel(t,key),()=>launch(ui,row,key,back)));
  }
  const nodes = [
    el('h2','',t(item.title)),
    el('strong','md-number',item.count+' / '+item.total),
    el('p','md-copy',t(item.goal))
  ];
  if (item.earned) {
    nodes.push(group('md-letter',el('strong','md-good',t(['목표 달성', 'Goal met'])),
      el('p','md-copy',t(item.note))));
  } else {
    const {row,action:key} = item.pending[0];
    const text = t(['다음 추천', 'Next up'])+' / '+t(row.house.area)+' / '+nextLabel(t,key);
    nodes.push(action('recommended',text,()=>launch(ui,row,key,back),'md-primary'));
  }
  nodes.push(list);
  return nodes;
}

export function ongoing(ui) {
  const {t,book,post} = ui;
  const rows = snapshot(book,post);
  const drafts = resume(rows);
  const cards = el('div','md-houses');
  for (const d of drafts) {
    const row = rows[d.level];
    const text = t(row.house.area)+' / '+t(names[d.key]);
    const status = d.replay ? t(['재도전 이어하기', 'Resume retry']) : t(['계속 진행', 'Continue playing']);
    const card = residentCard(row,text,status,()=>ui.play(row.level,d.key,()=>ui.club('ongoing')));
    card.dataset.moveId = 'draft-'+row.level+'-'+d.key;
    cards.append(card);
  }
  const nodes = [tabs(ui,'ongoing'),el('h2','',t(['진행 중인 판', 'In progress'])+' / '+drafts.length)];
  if (drafts.length) nodes.push(cards);
  else nodes.push(el('p','md-copy',t(['아직 진행 중인 퍼즐이 없습니다. 이웃 목록에서 시작하세요.',
    'No unfinished puzzles. Start from the neighbour list.'])),action('list',t(['이웃 목록', 'All neighbours']),ui.list));
  if (post.bag.length) {
    nodes.push(action('deliver',t(['배달 가방 확인', 'Check the mail bag'])+' / '+post.bag.length,
      ()=>ui.office('bag')));
  }
  return nodes;
}

export function scores(ui,key) {
  const {t,book,post} = ui;
  const result = report(snapshot(book,post),key);
  const back = ()=>ui.club('scores',key);
  const select = el('select','md-btn');
  select.setAttribute('aria-label',t(['기록을 볼 종목', 'Activity to inspect']));
  for (const k of [...chapters,...extras]) {
    const option = el('option','',t(names[k]));
    option.value = k;
    option.selected = k===key;
    select.append(option);
  }
  select.addEventListener('change',()=>{
    ui.club('scores',select.value);
    document.querySelector('#moving-day select')?.focus({preventScroll:true});
  });
  const cards = group('md-houses');
  for (const {row,result:best,unlocked} of result.scores) {
    const caption = best ? t(['조작 수', 'Moves'])+' '+best.moves :
      unlocked ? t(['도전하기', 'Try this']) :
      t(['먼저 완료', 'Complete first'])+' / '+t(names[row.next]);
    const heading = t(row.house.area)+' / '+(best ? best.score+' / 100' : t(['기록 없음', 'No record']));
    cards.append(residentCard(row,heading,caption,()=>launch(ui,row,unlocked?key:row.next,back)));
  }
  return [
    tabs(ui,'scores'),
    group('md-row',select,el('strong','md-number',result.played+' / '+result.scores.length)),
    el('p','md-copy',t(['완료한 판 평균', 'Completed average'])+' '+(result.average??'∅')+
      ' / '+t(['만점', 'Perfect'])+' '+result.perfect),
    cards
  ];
}
