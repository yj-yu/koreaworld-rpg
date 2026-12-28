// Count each route once per district. Linked routes contribute a stamp
// to both ends but still earn only one stamp in the province total.
export function districtStamps(routes,done) {
  const towns = new Map();
  for (const route of routes) {
    const visited = done.has(route.id);
    // Each route has just one or two districts.
    for (let i=0;i<route.towns.length;i++) {
      const key = route.towns[i];
      if (route.towns.indexOf(key)!==i) continue;
      if (!towns.has(key)) {
        towns.set(key,{key,en:route.townsEn[i],count:0,done:0});
      }
      const town = towns.get(key);
      town.count++;
      if (visited) town.done++;
    }
  }
  return [...towns.values()];
}

const perPage = 6;
export function stampBook({towns,en,body,el,action,note,reset,button,back,select,current,province}) {
  const text = (ko,english) => en ? english : ko;
  const name = town => en ? town.en : town.key;
  const sorted = towns.slice().sort((a,b)=>name(a).localeCompare(name(b),en?'en':'ko'));
  const pages = Math.ceil(sorted.length/perPage);
  const index = sorted.findIndex(t=>t.key===current);
  function page(n) {
    reset();
    action(text('‹ 코스로 돌아가기','‹ Back to routes'),back);
    el('strong',province+' / '+text('시군별 도장','District stamps'),
      'display:block;overflow-wrap:anywhere',body);
    note(text('시군을 고르면 해당 코스만 보여요. 이웃 코스는 지나는 시군마다 집계해요.',
      'Choose a district to see its routes. Shared routes count in each district they visit.'));
    action(text('모든 시군','All districts'),()=>select(''));
    const list = el('div','','display:grid;grid-template-columns:minmax(0,1fr);gap:6px',body);
    for (const town of sorted.slice(n*perPage,(n+1)*perPage)) {
      const percent = Math.round(town.done*100/town.count);
      const badge = town.done===town.count ? '✓ ' : '';
      const b = button(list,badge+name(town)+'  '+town.done+'/'+town.count+'  '+percent+'%',()=>select(town.key));
      b.style.textAlign = 'left';
      b.setAttribute('aria-pressed',String(town.key===current));
      if (town.key===current) b.style.background = '#26685f';
      const track = el('span','','display:block;margin-top:5px;height:4px;border-radius:3px;background:#102d32',b);
      el('span','','display:block;height:100%;border-radius:3px;background:#a2edc8;width:'+percent+'%',track);
    }
    if (pages>1) {
      const nav = el('div','','display:flex;align-items:center;gap:6px;margin-top:7px',body);
      const prev = button(nav,text('‹ 이전','‹ Previous'),()=>page(n-1));
      el('span',(n+1)+'/'+pages,'white-space:nowrap',nav);
      const next = button(nav,text('다음 ›','Next ›'),()=>page(n+1));
      prev.disabled = n===0;
      next.disabled = n+1===pages;
      if (prev.disabled) prev.style.opacity = '0.5';
      if (next.disabled) next.style.opacity = '0.5';
    }
  }
  page(Math.max(0,Math.floor(index/perPage)));
}
