import { townName } from './core.js';

const gridCSS = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(116px,100%),1fr));column-gap:8px;align-items:stretch';
const compactCSS = 'margin:3px 0;min-height:44px;padding:8px 6px;text-align:center;overflow-wrap:anywhere;word-break:keep-all';

export function chooseDistrict({en,body,el,button,note,reset,valid,load,start,provinces,current,expedition,back}) {
  const text = (ko,english) => en ? english : ko;
  const label = province => en ? province.en : province.ko;
  const here = current && provinces.find(p=>current.startsWith(p.ko+' '));
  const home = text('‹ 권역 선택','‹ Regions');

  // A detached button may still receive a second tap. Consume its action
  // before starting a request, even when the next screen opens asynchronously.
  function screen() {
    const token = reset();
    let used = false;
    return (title,fn,parent=body,primary=false)=>button(title,()=>{
      if (used || !valid(token)) return;
      used = true;
      return fn();
    },parent,primary);
  }

  function grid(items,caption,select,action) {
    const list = el('div','',gridCSS,body);
    for (const item of items) {
      const b = action(caption(item),()=>select(item),list);
      b.style.cssText += ';'+compactCSS;
    }
  }

  function regions() {
    const action = screen();
    action(text('‹ 돌아가기','‹ Back'),back);
    if (here) {
      const name = townName(current,en);
      action(text('현재 위치 '+name+' 3문제','Practise in '+name+' (3 questions)'),
        ()=>open(here,current),body,true);
    }
    if (expedition) action(text('전국 탐방 수첩','Field expeditions'),expedition);
    note(text('연습할 권역을 고르세요.','Choose a region to practise.'));
    grid(provinces,label,p=>open(p,null),action);
  }

  async function open(province,quick) {
    const token = reset();
    const leave = button(home,()=>{if (valid(token)) regions();},body);
    const status = note(text(label(province)+' 문제를 불러오는 중','Loading questions for '+label(province)));
    status.setAttribute('role','status');
    let rows;
    try {
      rows = await load(province.id);
      if (!valid(token)) return;
      if (!Array.isArray(rows) || !rows.length) throw Error('Empty region');
    } catch {
      if (!valid(token)) return;
      status.textContent = text('문제를 불러오지 못했어요.','Could not load questions.');
      button(text('다시 시도','Retry'),()=>{
        if (valid(token)) return open(province,quick);
      },body,true);
      return;
    }
    leave.disabled = true;
    // Keep the full pack for distractors and checks for duplicate place names.
    if (quick && rows.some(r=>r[0]===quick)) return start(rows,quick,province);
    const action = screen();
    action(home,regions);
    if (quick) note(text('현재 시군의 문제가 없어요. 다른 지역을 골라 주세요.',
      'No questions for your district yet. Choose another district.'));
    action(text(label(province)+' 전체 5문제',label(province)+' (5 questions)'),
      ()=>start(rows,null,province),body,true);
    note(text('시군별로 3문제씩 풀기','3 questions per district'));
    const names = new Map();
    for (const [id] of rows) {
      if (!names.has(id)) names.set(id,townName(id,en));
    }
    const collator = new Intl.Collator(en?'en':'ko');
    const cities = [...names.keys()].sort((a,b)=>collator.compare(names.get(a),names.get(b)));
    grid(cities,id=>names.get(id),id=>start(rows,id,province),action);
  }
  regions();
}
