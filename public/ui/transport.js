
const el = (tag, cls='', text='') => Object.assign(document.createElement(tag), {className:cls,textContent:text});
const button = (cls,label,onclick) => Object.assign(el('button',cls,label),{type:'button',onclick});
const image = id => Object.assign(el('img'), {src:new URL(`vehicles/${id}.webp`,import.meta.url).href,alt:''});
const stats = pairs => {
  const bar = el('div','tr-stats');
  for (const [k,v] of pairs) {
    const div = el('div');
    div.append(el('small','',k),el('strong','',v));
    bar.append(div);
  }
  return bar;
};
function mark(list,item) {
  for (const b of list.children) b.setAttribute('aria-pressed',String(b===item));
  item.scrollIntoView({block:'nearest',inline:'nearest'});
}

function garagePicker(panel,list,specs,apply,load,dispose) {
  const tabs=el('div','tr-tabs'), stage=el('div','tr-stage'), info=el('div','tr-info');
  const canvas=el('canvas'), preview=el('img'), logo=el('div','tr-logo');
  const body=el('div','tr-garage'), foot=el('div','tr-foot');
  const cards=[...list.querySelectorAll('[data-veh]')], labels=['자동차','이륜차','항공기'];
  const group=id=>['plane','heli'].includes(specs[id].kind)?2:specs[id].kind==='moto'?1:0;
  let current, chosen, clear, revision=0;
  const confirm=button('tr-btn tr-primary','차량 선택',()=>apply(chosen));
  canvas.tabIndex=0;
  canvas.setAttribute('aria-label','차량 회전, 드래그 또는 좌우 방향키');
  stage.append(logo,preview,canvas,el('small','','드래그해서 회전'));
  foot.append(button('tr-btn','현재 차량',()=>pick(current)),confirm);
  body.append(stage,info);
  panel.append(tabs,body,list,foot);
  panel.querySelector('.ghdr span').textContent='차고';
  panel.querySelector('#garage-close').textContent='닫기';
  function hide() {
    revision++;
    clear?.();
    clear=null;
    canvas.hidden=true;
  }
  function pick(id) {
    hide();
    chosen=id;
    const s=specs[id], i=group(id), version=revision;
    for (const card of cards) card.hidden=group(card.dataset.veh)!==i;
    mark(tabs,tabs.children[i]);
    mark(list,cards.find(b=>b.dataset.veh===id));
    logo.textContent=['DRIVE','RIDE','FLIGHT'][i];
    preview.src=image(id).src;
    preview.alt=s.name;
    confirm.textContent=i===2?'항공기 선택':'차량 선택';
    info.replaceChildren(el('small','tr-gold',id===current?'현재 차량':labels[i]),el('h2','',s.name),el('p','',s.desc),
      stats([['최고 속도',Math.round(s.maxSpeed*3.6)+' km/h'],['정원',s.seats+'인'],['전장',s.length+' m']]));
    Promise.all([load(id),import('./turntable.js')]).then(([,mod])=>{
      if (version===revision) clear=mod.turntable(canvas,id,dispose);
    }).catch(()=>{}); // Keep the still if the full vehicle pack is unavailable.
  }
  labels.forEach((label,i)=>tabs.append(button('',label,()=>pick(cards.find(c=>group(c.dataset.veh)===i).dataset.veh))));
  for (const card of cards) {
    const id=card.dataset.veh;
    card.title=specs[id].desc;
    card.replaceChildren(image(id),el('span','',specs[id].name));
    card.onclick=()=>pick(id);
  }
  list.onwheel=e=>{
    if (list.scrollWidth>list.clientWidth && Math.abs(e.deltaY)>Math.abs(e.deltaX)) {
      list.scrollLeft+=e.deltaY;
      e.preventDefault();
    }
  };
  return {show(id){current=id;pick(id);},hide};
}

// Fit actual checkpoints to the viewport without distorting the course.
function courseMap(pts) {
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 640 280');
  svg.setAttribute('aria-label','체크포인트 경로');
  const xs=pts.map(p=>p.x), zs=pts.map(p=>p.z);
  const x=Math.min(...xs), z=Math.min(...zs), w=Math.max(...xs)-x, h=Math.max(...zs)-z;
  const scale=Math.min(544/(w||1),200/(h||1));
  const xy=pts.map(p=>[320+(p.x-x-w/2)*scale,140+(p.z-z-h/2)*scale]);
  function shape(tag,attrs,text) {
    const n=document.createElementNS(svg.namespaceURI,tag);
    for (const [key,v] of Object.entries(attrs)) n.setAttribute(key,v);
    if (text) n.textContent=text;
    svg.append(n);
  }
  for (const [stroke,width] of [['#081426',15],['#ffda79',6]]) shape('polyline',{points:xy.join(' '),stroke,'stroke-width':width,fill:'none','stroke-linejoin':'round'});
  xy.forEach(([cx,cy],i)=>{
    const finish=i===pts.length-1;
    shape('circle',{cx,cy,r:!i||finish?11:6,fill:finish?'white':'#ffda79',stroke:'#132333','stroke-width':3});
    if (!i||finish) shape('text',{x:cx,y:cy+(finish?31:-19),fill:'white','font-size':18,'text-anchor':'middle'},finish?'도착':'출발');
  });
  return svg;
}
function racePicker(modal,list,circuits,times,pbs,fmtT,start) {
  const card=modal.querySelector('.rc-card'), opt=card.querySelector('.rc-opt');
  const detail=el('div','tr-course'),foot=el('div','tr-foot'),body=el('div','tr-races');
  let selected;
  card.querySelector('h2').textContent='스트리트 레이싱';
  card.querySelector('#rc-close').textContent='닫기';
  opt.querySelector('span').textContent='추천 시간대 적용';
  foot.append(opt,button('tr-btn tr-primary','레이싱 시작',()=>start(selected.id)));
  body.append(list,detail);
  card.querySelector('.tr-races')?.remove();
  card.querySelector('.tr-foot')?.remove();
  card.append(body,foot);
  for (const c of circuits) {
    const km=(c.lengthM/1000).toFixed(2)+' km', time=(times[c.recTod] || '').replace(/^[^가-힣A-Za-z]+/u,'');
    const level=['하','중','상'][c.difficulty.split('★').length-2], pb=pbs[c.id];
    const en=document.documentElement.lang==='en', name=en?c.nameEn:c.nameKo;
    const b=button('rc-item','',()=>{
      selected=c;
      mark(list,b);
      const car=el('div','tr-car'),about=el('div');
      about.append(el('small','','지정 차량'),el('b','',c.vehicle==='roadster_open'?'전기 로드스터 오픈':'전기 로드스터'));
      car.append(image(c.vehicle),about,el('span','tr-gold',time+'　난이도 '+level));
      detail.replaceChildren(el('h2','',name),el('p','',en?c.descEn:c.descKo),courseMap(c.checkpoints),
        stats([['거리',km],['목표 시간',fmtT(c.parSec).slice(0,5)],['체크포인트',c.checkpoints.length-1+'개'],['개인 기록',pb!=null?fmtT(pb):'없음']]),car);
      detail.scrollTop=0;
    });
    b.append(el('b','',name),el('small','',`${km}　${time}　난이도 ${level}`));
    list.append(b);
  }
  list.firstElementChild?.click();
}

export { garagePicker, racePicker };
