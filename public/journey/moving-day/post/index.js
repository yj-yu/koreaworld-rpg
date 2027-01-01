import { el, group, action, selected } from '../elements.js';
import { stamp } from '../art.js';
import { households } from '../households.js';
import { bagLimit, district, itinerary, residents } from './ledger.js';

const legend = {
  all:['모든 편지', 'All mail'],
  bag:['배달 가방', 'In the bag'],
  here:['이 동네', 'In this district'],
  done:['받은 기념품', 'Keepsakes']
};

function here(ui) {
  const code = ui.options.current?.();
  return code == null ? null : String(code);
}

function card(ui,item,filter) {
  const {t} = ui;
  const trigger = action('parcel-'+item.id,'',()=>ui.parcel(item.id,filter),'md-house');
  const {route,from,done,available,carried,location,count} = item;
  const state = carried && !available ? t(['수령 취소', 'Return parcel']) : !available ? t(['일감 먼저', 'Job first']) :
    done ? t(['배달 완료', 'Delivered']) : carried ? t(['전달', 'Deliver']) : t(['수령', 'Collect']);
  const destination = done ? t(item.item) : t(location.area) + ' / ' + state;
  trigger.append(stamp(from),group('md-side',
    el('span','md-kicker',t(from.area)+'  '+count+' / '+route.stages.length),
    el('strong','',t(route.title)),el('span','md-small',destination)),
    el('span','md-arrow','›'));
  return trigger;
}

function tip(ui) {
  return el('p','md-small',ui.t([
    '실제 게임 속 구역을 방문해 이 수첩을 다시 여세요. 가방에는 세 꾸러미까지 들어갑니다. 지도에는 구의 대표 지점이 표시됩니다.',
    'Visit the district in the game and reopen this book. Carry up to three parcels. Map pins show district landmarks.']));
}

export function postOffice(ui,filter='all') {
  const {t,post} = ui;
  const items = post.list();
  const code = here(ui);
  const lists = {
    all:items,
    bag:items.filter(item=>item.carried),
    here:items.filter(item=>!item.done && (item.available || item.carried) &&
      (item.location.district===code || (item.carried && item.hand.district===code))),
    done:items.filter(item=>item.done)
  };
  const tabs = Object.keys(legend).map(id=>selected(action('filter-'+id,
    t(legend[id])+' '+lists[id].length,()=>ui.office(id)),filter===id));
  const total = items.reduce((sum,item)=>sum+item.route.stages.length,0);
  const nodes = [
    group('md-row',el('h2','',t(['이웃 우편함', 'Neighbour mail'])),
      el('span','md-number',post.count+' / '+total)),
    tip(ui), group('md-row',...tabs)
  ];
  if (lists.bag.length) nodes.push(action('itinerary',t(['가방 속 배달 순서', 'Plan deliveries']),()=>ui.plan(filter)));
  if (!lists[filter].length) {
    const message = {
      here:['지금 이 구역에서 주고받을 꾸러미가 없습니다.', 'No pickups or handovers here right now.'],
      bag:['가방이 비었습니다. 일감을 마친 이웃의 동네에서 첫 꾸러미를 받으세요.',
        'Your bag is empty. Collect a parcel in the district of a neighbour you helped.'],
      done:['세 번 전달을 마친 편지의 기념품이 여기 남습니다.', 'Complete three deliveries for a keepsake.']
    };
    nodes.push(el('p','md-copy',t(message[filter])));
  } else {
    nodes.push(group('md-houses',...lists[filter].map(item=>card(ui,item,filter))));
  }
  return nodes;
}

function pin(ui,house) {
  const {options,t} = ui;
  const point = district(options,house);
  if (!point || !options.mark) return null;
  const text = t(['지도에 표시', 'Pin on map']) + ' / ' + t(house.area);
  return action('pin-'+house.id,text,()=>{
    ui.close();
    options.mark(point.x,point.z,t(house.area));
  });
}

export function plan(ui,filter) {
  const {t,options,post} = ui;
  const list = post.list();
  const best = itinerary(options,list);
  const nodes = [
    el('h2','',t(['가방 속 배달 순서', 'Plan deliveries'])),
    el('p','md-copy',t([
      '현재 위치부터 구의 대표 지점을 모두 지나는 가장 짧은 직선 순서입니다. 실제 도로나 소요 시간과는 다릅니다.',
      'Shortest sequence by straight-line distance to each district landmark from here. Road distances and times vary.']))
  ];
  if (!best) {
    nodes.push(el('p','md-small',t(['현재 위치 또는 대표 지점을 확인할 수 없습니다.',
      'Position or district landmark unavailable.'])));
    return nodes;
  }
  nodes.push(el('strong','md-number',t(['직선 합계', 'Total distance'])+' '+best.distance+' m'));
  best.order.forEach((stop,i)=>{
    const boxes = stop.ids.map(id=>{
      const item = post.describe(id);
      return action('trip-'+id,t(item.item),()=>ui.parcel(id,filter));
    });
    nodes.push(group('md-letter',
      el('strong','',(i+1)+' / '+t(stop.house.area)+' / '+stop.leg+' m'),
      group('md-row',...boxes,pin(ui,stop.house))));
  });
  return nodes;
}

function handoff(ui,item,filter,notice) {
  const {t,post} = ui;
  const {id,location,carried,hand} = item;
  const code = here(ui);
  const ready = location.district===code;
  const full = !carried && post.bag.length>=bagLimit;
  const controls = group('md-row');
  function process(kind) {
    const messages = {
      give:['전달했습니다. 아래에서 답장을 읽어 보세요.', 'Delivered. Read the reply below.'],
      take:['가방에 넣었습니다. 목적지를 확인하세요.', 'Packed. Check your destination.'],
      leave:['맡겼던 곳에 돌려놓았습니다.', 'Returned to the pickup point.']
    };
    const ok = post.act(kind,id,here(ui));
    ui.parcel(id,filter,t(ok ? messages[kind] :
      ['구역이나 가방 상태가 달라졌어요. 다시 확인하세요.', 'Location or bag changed. Check again.']));
  }
  if (ready && !full && item.available) {
    const label = carried ? t(['꾸러미 전달', 'Deliver parcel']) : t(['가방에 넣기', 'Pack parcel']);
    controls.append(action('handover',label,()=>process(carried?'give':'take'),'md-primary'));
  } else if (!ready) {
    const marker = pin(ui,location);
    if (marker) controls.append(marker);
  }
  if (carried && hand.district===code) {
    controls.append(action('leave',t(['수령 취소', 'Return parcel']),()=>process('leave')));
  }
  controls.append(action('bag',t(legend.bag)+' '+post.bag.length+' / '+bagLimit,()=>ui.office('bag')));
  const where = (!item.available ? t(['수령 취소', 'Return parcel']) : carried ? t(['전달할 동네', 'Deliver in']) : t(['받을 동네', 'Collect in'])) +
    ' / '+t(location.area)+' / '+t(location.name);
  return group('md-letter',
    el('strong','md-number',where),
    item.available && el('p','md-copy',t(item.stage.task)),
    el('span','md-small',t(['현재 물건', 'Current parcel'])+' / '+t(item.item)),
    full && el('span','md-error',t(['가방이 가득 찼어요. 한 건을 먼저 전달하세요.', 'Bag full. Deliver another parcel first.'])),
    notice && el('p','md-good',notice),
    controls);
}

export function parcelPage(ui,id,filter,notice) {
  const {t,post} = ui;
  const item = post.describe(id);
  const {from,route,count,done,available} = item;
  const nodes = [
    group('md-profile',stamp(from),group('md-side',
      el('span','md-kicker',t(from.area)+' / '+t(from.name)),
      el('h2','',t(route.title)))),
    el('p','md-copy',t(route.request))
  ];
  if (!available) {
    if (item.carried) nodes.push(handoff(ui,item,filter,notice));
    else if (notice) nodes.push(el('p','md-good',notice));
    nodes.push(el('p','md-small',t(['이 이웃의 일감 중 한 가지를 마치면 배달이 시작됩니다.',
      'Finish any local job for the sender to unlock this route.'])),
      action('move',t(['동네 일감 고르기', 'Choose a local job']),()=>ui.visit(households.indexOf(from)),'md-primary'));
    return nodes;
  }
  nodes.push(action('stamp-book',t(['우편 도장 공방', 'Postage workshop']),
    ()=>ui.play(households.indexOf(from),'stamps',()=>ui.parcel(id,filter))));
  if (!done) nodes.push(handoff(ui,item,filter,notice));
  else nodes.push(group('md-letter',el('strong','md-good',t(['기념품 도착', 'Keepsake received'])),
    el('strong','md-number',t(item.item)),action('keepsakes',t(legend.done),()=>ui.office('done'))));
  for (const [i,stop] of route.stages.entries()) {
    const house = residents.get(stop.to);
    const text = (i<count?'✓ ':String(i+1)+' / ')+t(house.area)+' / '+t(house.name);
    nodes.push(group('md-letter',el('strong','',text),
      i<count ? el('p','md-copy',t(stop.reply)) : el('span','md-small',t(stop.task))));
  }
  nodes.push(tip(ui));
  return nodes;
}
