// Walking recommendations use map pins. Ride distances are separate.
// Resolve once per visible contact, never in the pedestrian update loop.
const cache = new WeakMap();
const noPins = [];
const usable = a => a && Number.isFinite(a.lat) && Number.isFinite(a.lon) &&
  a.lat > 32 && a.lat < 40 && a.lon > 124 && a.lon < 133;
const key = a => Math.round(a.lat * 1e5) * 1e8 + Math.round(a.lon * 1e5);
const stationEntrance = {lat:37.55481,lon:126.9714608};
const venues = new WeakMap();
// Both the daily schedule and the player's walk use the east entrance.
// Keep the original venue for saved outings and nearby recommendations.
export function placeStationGuide(n) {
  const p = n.anchors?.leisure;
  if (p?.label !== '서울역' || venues.has(p)) return;
  n.anchors.leisure = {...p,...stationEntrance};
  venues.set(n.anchors.leisure,p);
}
function pin(p,kind) {
  const stop = {lat:p.lat,lon:p.lon,label:p.label || p.name,kind,key:key(p)};
  if (p.label === '서울역') stop.arrival = stationEntrance;
  if (p.id === 'seoul-station-street') stop.arrival = {lat:37.5558826,lon:126.9719935};
  return stop;
}
const green = /숲길|숲 전망대|거울연못|공원|해수욕장|산책로|수목원|해변$/;
const street = /시장|먹자골목|카페 골목|한옥마을|광장$/;
// About twenty minutes at 4.8 km/h before detours. These are bearings,
// not routed trips. A close pin across the river may need a long detour.
const radius = 1600;
// A second local has a different habit. The pair only becomes available
// when both ends are loaded public places and the player told a friend.
const detours = new Map([
  ['yeonnam-street', ['yeonnamdong-street',
    '전 숲길을 걷다가 연남동 카페 골목으로 빠져요. 창가에 앉아 지나가는 강아지들 구경하는 맛이 있거든요.',
    '카페 골목까지 걸으셨군요. 전 거기서 창밖을 보면 방금 걷던 숲길이 영화처럼 느껴져요.',
    '또 그 골목에 가셨네요! 이젠 창가 자리를 보면 누가 먼저 떠오를지 알겠어요.']],
  ['hongdae-street', ['sinchon-street',
    '전 홍대에서 한 곡 듣고 나면 신촌 연세로까지 걸어요. 걸을 때마다 같은 노래도 박자가 달라져요.',
    '연세로까지 가셨군요! 전 신촌에 닿을 때쯤이면 홍대에서 듣던 곡을 꼭 흥얼거리고 있더라고요.',
    '연세로에 또 가셨네요. 이젠 그 길을 떠올리면 무슨 노래가 들리세요?']],
  ['ddp-street', ['palace-gate-gwanghuimun',
    'DDP 광장이 좋으셨다면 광희문도 보세요. 전 매끈한 곡선을 보고 나서 성돌 모양을 하나씩 살펴봐요.',
    '광희문에 다녀오셨네요. 돌마다 모양이 달라서 저는 매번 다른 돌에 눈이 가요.',
    '광희문에 다시 가셨군요. 이젠 DDP와 성문이 한 동네라는 게 좀 더 실감 나죠?']],
  ['seochon-street', ['national-palace-museum',
    '서촌 골목 구경을 마치면 전 국립고궁박물관 쪽으로 걸어요. 집집마다 달랐던 처마를 궁궐과 견줘 보면서요.',
    '고궁박물관 쪽까지 가셨네요! 서촌에서 본 지붕이 궁궐 옆에선 어떻게 떠오르던가요?',
    '그쪽에 다시 가셨네요. 오늘은 지붕보다 먼저 눈에 들어온 게 있었어요?']],
  ['peace-gate', ['kspo-dome',
    '전 세계평화의문을 지나 올림픽체조경기장 쪽으로 더 걸어요. 공연 날이면 들뜬 표정이 멀리서도 보이거든요.',
    '체조경기장까지 걸으셨네요! 전 그 앞을 지날 때면 첫 공연을 보러 가던 날이 생각나요.',
    '체조경기장에 또 가셨군요. 같은 길도 공연이 있는 날과 없는 날이 참 다르죠?']]
]);
// What the original guide remembers after the player chooses to tell them.
const returns = {
  'yeonnamdong-street': {
    name:'카페 골목',
    reply:'창가에서 숲길을 바라보는 것도 좋겠네요. 다음엔 카페 골목에서 시작해 보실래요?',
    back:'창밖으로 보이던 길을 직접 걸어 볼까요? 옛 기찻길 쪽으로 길안내를 바꿨어요.',
    finish:'아까는 창가에서 길을 보셨잖아요. 지금은 누군가의 창밖 풍경이 되셨겠네요.',
    hello:'오늘은 창가에서 시작해 볼까요, 옛 기찻길에서 시작해 볼까요?'
  },
  'sinchon-street': {
    name:'연세로',
    reply:'전 늘 홍대에서 마지막 곡까지 듣고 집에 갔어요. 신촌에서 출발하면 첫 곡을 들을 수도 있겠네요.',
    back:'연세로에서 흥얼거리던 곡을 홍대에서도 들을 수 있을까요? 기타 소리 나던 거리로 안내할게요.',
    finish:'신촌에서 여기까지 한 곡으로는 모자라죠? 전 이제 기타 소리가 나면 그 길부터 생각날 것 같아요.',
    hello:'오늘은 연세로에서 흥얼거리던 그 노래 들으러 가세요?'
  },
  'palace-gate-gwanghuimun': {
    name:'광희문',
    reply:'성돌을 먼저 보고 나면 DDP의 은빛 조각들이 달리 보이겠어요. 광희문에서 시작해 볼까요?',
    back:'성돌 사이 이음새를 기억해 두세요. 이제 DDP 광장으로 가서 비교해 봐요.',
    finish:'광희문 돌 사이로 난 선이 여기선 은빛으로 이어지죠. 두 곳을 한 번에 보길 잘했네요.'
  },
  'national-palace-museum': {
    name:'고궁박물관',
    reply:'궁궐 지붕을 눈에 담고 서촌으로 돌아오는 길도 좋겠어요. 박물관에서 출발해 볼까요?',
    back:'이번엔 작은 집들의 처마를 찾아볼 차례네요. 서촌 골목으로 안내할게요.',
    finish:'궁궐을 보고 나니 서촌의 처마는 손에 닿을 듯 가깝죠? 제일 좋아하는 차이예요.'
  },
  'kspo-dome': {
    name:'체조경기장',
    reply:'공연이 끝나고도 한참 노래가 맴돌던 기억이 나요. 다음엔 경기장에서부터 걸어 볼까요?',
    back:'공연이 끝나면 제가 걷던 길이에요. 세계평화의문 쪽으로 안내할게요.',
    finish:'경기장에서 여기까지 걷고 나면 꼭 앙코르 한 곡 더 들은 기분이었어요.'
  }
};
// Follow the northern pavement down the stairs and under the arch.
// Distances are game tolerances. Heights and corners are fitted to the model.
// x, z, foot height, reach, label on the existing walking compass.
const bank = [
  [0,-300,39.7,6,'광장'],
  [28,-305.85,39.85,1.15,'광장'],
  [54,-305.75,39.8,1.2,'북쪽 계단'],
  [65.8,-306.18,39.96,.7,'북쪽 계단'],
  [65.8,-302.6,40.12,.45,'북쪽 계단'],
  [79.87,-302.25,35.3,.45,'북쪽 계단'],
  [81,-300.81,35.3,1,'물가'],
  [100,-299.8,35.4,1.4,'물가'],
  [114.2,-299.06,35.4,1.4,'다리 밑'],
  [136.2,-297.75,35.4,1.45,'물가']
];
function waterway(plaza,bridge) {
  if (!usable(plaza) || !usable(bridge)) return;
  return [
    {...pin(bridge,'detour'), label:'모전교 물가', via:bank,
      ask:'청계광장에서 걸어 볼래요',
      start:'청계광장 북쪽 계단으로 내려가세요. 모전교를 지나서 뒤돌아보면 돌 아치가 보여요.',
      finish:'뒤돌아보셨어요? 전 저녁에 모전교 아치에 불이 들어올 때가 좋아요.'},
    {...pin(plaza,'detour'), via:bank.slice().reverse(),
      ask:'모전교에서 돌아갈래요',
      start:'이번엔 다리 밑에서 물을 거슬러 걸어 보세요. 북쪽 계단을 올라가면 청계광장이에요.',
      finish:'물가를 걷다 올라오니 같은 광장도 훨씬 넓어 보이죠?'}
  ];
}

// Use the unobstructed mouth of the bridge and the paved reach from
// gen_mojeongyo.py. Both side pavements extend well beyond the road.
const onBridge = p => p && p.x >= 99.65 && p.x <= 128.8 && Math.abs(p.y-40.2) <= .8 &&
  p.z > bank[3][1]+1.65 && p.z < -280;

// The bridge deck is nearly five metres higher. The opposite bank has
// the same height, but is well outside this strip around the lower path.
function northWalk(p) {
  const a = bank[6], b = bank.at(-1);
  if (!p || p.x < 56 || p.x > 164) return false;
  const t = (p.x-a[0])/(b[0]-a[0]);
  return Math.abs(p.z-a[1]-t*(b[1]-a[1])) <= 3.4 &&
    Math.abs(p.y-a[2]-Math.max(0,Math.min(1,t))*(b[2]-a[2])) <= .16;
}

// Start at the next turn in the chosen direction, never at the opposite
// end of the path. Only a launch or a change of location needs this scan.
export function entryCorner(via,p) {
  const back = via[0] === bank.at(-1);
  const ix = i => back ? via.length-1-i : i;
  if (!p) return 0;
  // The landing between the two stair flights is level for 1.2 m.
  const a = bank[4], b = bank[5], t = (p.x-a[0])/(b[0]-a[0]);
  if (t >= -.12 && t <= 1 && Math.abs(p.z-a[1]-t*(b[1]-a[1])) < .96 &&
      Math.abs(p.y-a[2]-t*(b[2]-a[2])) < .6) return ix(back ? 4 : 5);
  if (northWalk(p)) {
    const x = Math.max(bank[6][0],Math.min(bank.at(-1)[0],p.x));
    return via.findIndex(g => back ? g[0] <= x : g[0] >= x);
  }
  if (onBridge(p)) return ix(3);
  if (p.x >= bank[1][0] && p.x <= 164 && Math.abs(p.y-bank[3][2]) <= .85 &&
      Math.abs(p.z-bank[3][1]) <= 2) {
    const i = p.x < bank[2][0] ? 2 : 3;
    return ix(back && p.x < bank[i][0] ? i-1 : i);
  }
  return ix(0);
}

// The south pavement has no verified crossing to the north steps here.
// Keep the chosen guide and destination without pointing through the river.
export function waterHint(p) {
  if (onBridge(p)) return '모전교 북쪽 끝으로';
  if (p && p.y < 36 && p.x >= 56 && p.x <= 164 &&
      p.z > bank.at(-1)[1]+4 && p.z < -276) return '청계광장 지상에서 출발';
}

// A private suggestion from this guide. Keep their regular walk available.
export function nextWaterway(route,o,pos) {
  if (!route.water || o?.origin !== route.first.key || o.favorite !== 'street' ||
      o.street !== route.street.key || o.sent || o.returning || o.detour?.ref) return;
  const p = continuation(route,o);
  if (o.detour && !p?.via) return;
  if (o.next !== 'street' && !(o.next === 'detour' && p && o.streetEnd === p.key)) return;
  const [out,back] = route.water;
  const path = p && o.streetEnd !== p.key ? p : p === out ? back : out;
  // Without a position callers are inspecting the saved route only.
  return path === back && pos !== undefined && !northWalk(pos) ? out : path;
}

// Keep the foot of the stairs separate from street level above it.
// The water sits 20 to 30 cm below the lower pavement.
export function atCorner(distance, p, gate, ride) {
  if (!(Math.abs(p.y-gate[2]) <= (gate[2] < 36 ? .16 : .85))) return false;
  if (distance <= gate[3]) return true;
  // Let people round a corner slightly wide if they are already past
  // the turn. Keep the start and destination fixed on their own level.
  if (!ride || distance > 1.2) return false;
  const i = ride.corner, a = ride.via[i-1], b = ride.via[i+1];
  if (!a || !b) return false;
  const x = p.x-gate[0], z = p.z-gate[1], dx = b[0]-gate[0], dz = b[1]-gate[1];
  return x*(gate[0]-a[0])+z*(gate[1]-a[1]) >= 0 || x*dx+z*dz > .4*Math.hypot(dx,dz);
}

// Store the remaining length when passing each corner.
// A local path has only ten points and is shared between guides.
export function nextCorner(ride, i) {
  const gate = ride.via[i];
  if (!gate) return false;
  ride.gate = gate;
  ride.corner = i;
  ride.x = gate[0];
  ride.z = gate[1];
  ride.left = 0;
  for (let j=i+1; j<ride.via.length; j++) {
    const a = ride.via[j-1], b = ride.via[j];
    ride.left += Math.hypot(a[0]-b[0],a[1]-b[1]);
  }
  return true;
}

function crossesHan(a,b) {
  const spine = globalThis.__game?.hanRiver?.spine, o = globalThis.__game?.manifest?.origin;
  if (!spine || !o) return false;
  const x = (a.lon-o.lon)*o.kx, z = (o.lat-a.lat)*o.kz;
  const dx = (b.lon-a.lon)*o.kx, dz = (a.lat-b.lat)*o.kz;
  for (let i=1;i<spine.length;i++) {
    const [u,v] = spine[i-1], [r,s] = spine[i];
    const det = dx*(s-v) - dz*(r-u);
    if (!det) continue;
    const t = ((u-x)*(s-v) - (v-z)*(r-u)) / det;
    const w = ((u-x)*dz - (v-z)*dx) / det;
    if (t >= 0 && t <= 1 && w >= 0 && w <= 1) return true;
  }
  return false;
}
function closest(origin,pins,skip) {
  const stops = {}, dist = {};
  const kx = Math.cos(origin.lat * Math.PI / 180) * 111320;
  for (const p of pins) {
    if (!usable(p) || !p.name || Math.abs(p.lat-origin.lat)*110950 > radius) continue;
    const d = ((origin.lat-p.lat)*110950)**2 + ((origin.lon-p.lon)*kx)**2;
    if (d > radius**2 || d < 100**2 || p.name === skip) continue;
    const kind = green.test(p.name) ? 'walk' : p.id?.endsWith('-street') || street.test(p.name) ? 'street' : null;
    if (kind && !(dist[kind] <= d) && !crossesHan(origin,p)) { stops[kind] = p; dist[kind] = d; }
  }
  return stops;
}

export function destinations(n, pins = globalThis.__koopLib?.Dist?.SEOUL_HERO_LANDMARKS || noPins) {
  const old = cache.get(n), spine = globalThis.__game?.hanRiver?.spine;
  const landmarks = globalThis.__game?.landmarks;
  if (old?.pins === pins && old.anchors === n.anchors && old.spine === spine && old.landmarks === landmarks) return old.route;
  const {leisure:activity,home} = n.anchors || {};
  const leisure = venues.get(activity) || activity;
  // Some census residents reuse the home point. Never publish a home, or
  // a generated neighbourhood placeholder, as a place to visit.
  let first = usable(leisure) && leisure.label && !/ 동네 공원$/.test(leisure.label) &&
    (!usable(home) || key(leisure) !== key(home)) ? leisure : null;
  if (!first && usable(home)) {
    const local = closest(home,pins);
    first = local.walk || local.street;
  }
  const route = {};
  if (first) {
    route.first = pin(first,'first');
    const choices = closest(first,pins,route.first.label);
    for (const k of Object.keys(choices)) {
      const start = choices[k];
      route[k] = pin(start,k);
      const story = detours.get(start.id);
      if (!story) continue;
      const end = pins.find(p => p.id === story[0]);
      const close = a => {
        const d = Math.hypot((a.lat-end.lat)*110950,(a.lon-end.lon)*111320*Math.cos(a.lat*Math.PI/180));
        return d >= 100 && d <= radius && !crossesHan(a,end);
      };
      if (!usable(end) || !end.name || !close(first) || !close(start) ||
          Object.values(choices).some(a => key(a) === key(end)) || (usable(home) && key(end) === key(home))) continue;
      (route.later ||= {})[k] = {...pin(end,'detour'),story,
        reverse:{...pin(end,'reverse'),...returns[end.id]}};
    }
    if (choices.street?.id === 'seoul-plaza' || choices.street?.id === 'gwanghwamun-square')
      route.water = waterway(pins.find(p => p.id === 'cheonggye-plaza'),landmarks?.get?.('mojeongyo'));
  }
  cache.set(n,{pins,anchors:n.anchors,spine,landmarks,route});
  return route;
}

function continuation(route,o) {
  const d = o?.detour, p = route.later?.[d?.kind] ||
    (!d?.ref && d?.kind === 'street' && route.water?.find(q => q.key === d.pin));
  if (p && o.origin === route.first.key && route[d.kind].key === d.start && p.key === d.pin) return p;
}
export function reverseStart(route,o) {
  const k = o?.favorite, p = route.later?.[k]?.reverse;
  if (p && o[k+'Shared'] === p.key && favorite(route,o)) return p;
}
export const walkingPoint = pin => pin?.arrival || pin;
export function selectedStop(route,o) {
  if (!o || o.origin !== route.first?.key) return route.first;
  if (o.next === 'reverse') return reverseStart(route,o) || route.first;
  return (o.next === 'detour' ? continuation(route,o) : route[o.next]) || route.first;
}

// Only the sender sees the friend's name. Choosing the button explicitly
// brings up the other chat. Never infer a friendship from two nearby pins.
export function friendWalk(n,journal,find,outgoing = false) {
  if (!n.rel || !destinations(n).later) return;
  for (const [id,tie] of n.rel) {
    if (tie !== 'f' || id === n.uuid) continue;
    const peer = find(id);
    if (!peer?.rel?.some(([u,k]) => u === n.uuid && k === 'f')) continue;
    const sender = outgoing ? n : peer, friend = outgoing ? peer : n;
    const o = journal.recall(sender.uuid)?.outing, kind = o?.favorite;
    if (!kind) continue;
    const r = destinations(friend), end = r.later?.[kind];
    const prior = journal.recall(friend.uuid)?.outing;
    if (!end || o[kind+'Shared'] === end.key || prior?.fresh ||
        o.origin !== r.first.key || o[kind] !== r[kind].key ||
        favorite(destinations(sender),o)?.key !== o[kind] || prior?.detour?.pin === end.key ||
        journal.pendingStop(o,kind,o[kind],end.key)) continue;
    return {friend,sender,kind,start:o[kind],end,question:kind === 'walk' ? '산책 다음엔요?' : '거리 구경 다음엔요?',
      request:`${r[kind].label} 쪽이 좋았어요. 그다음엔 어디로 가세요?`};
  }
}

// Never guess the guide from distance or a matching favorite. The same
// person may have several friends who like exactly the same place.
export function walkStory(n,journal,find) {
  const mine = journal.recall(n.uuid)?.outing;
  if (!mine || (!mine.sent && !mine.detour?.reached)) return;
  for (const [id,tie] of n.rel || []) {
    if (tie !== 'f' || id === n.uuid) continue;
    const peer = find(id);
    if (!peer?.rel?.some(([u,k]) => u === n.uuid && k === 'f')) continue;
    const theirs = journal.recall(id)?.outing;
    if (!theirs || mine.origin !== theirs.origin) continue;
    const here = mine.sent && mine.sent === theirs.detour?.ref;
    const [guide,source,a,b] = here ? [n,peer,mine,theirs] : [peer,n,theirs,mine];
    const d = b.detour;
    if (!d?.reached || a.sent !== d.ref || a.fresh || a.favorite !== d.kind ||
        b[d.kind+'End'] !== d.pin || a[d.kind+'Shared'] === d.pin) continue;
    const route = destinations(guide), end = route.later?.[d.kind]?.reverse;
    if (!end || end.key !== d.pin || favorite(route,a)?.key !== d.start ||
        !continuation(destinations(source),b)) continue;
    return {friend:guide,sender:source,kind:d.kind,start:d.start,end,ref:d.ref,
      label:here ? `${end.name} 얘기하기` : `${guide.displayName} 씨에게 전하기`,
      request:`${source.displayName} 씨가 알려 준 ${end.label}까지 걸어 봤어요.`};
  }
}

export function askFriend(text,offer) {
  if (!offer) return;
  const {sender,kind,start,end} = offer;
  if (offer.ref) return text === offer.request ?
    {line:end.reply,action:'share',kind,start,to:sender.uuid,pin:end.key,ref:offer.ref} : undefined;
  if (text !== offer.request && text !== offer.question && !liked[kind].test(text.trim().replace(/[.!?~。！？]+$/u,''))) return;
  return {line:end.story[1],action:'askFriend',kind,start,to:sender.uuid,pin:end.key};
}

const choices = {
  walk: '산책할래요',
  street: '거리 구경할래요',
  first: '처음 추천한 곳으로'
};
const accepts = {
  walk: /^(산책할래요|let['’]s take a walk)$/i,
  street: /^(거리 구경할래요|let['’]s explore the streets)$/i,
  first: /^(처음 추천한 곳으로|back to the first spot)$/i
};
const kinds = Object.keys(choices);
const likes = {walk:'산책이 좋았어요',street:'거리가 좋았어요'};
const liked = {
  walk:/^(산책이 좋았어요|i loved the walk)$/i,
  street:/^(거리가 좋았어요|i loved the street)$/i
};
const visited = (r,o,k) => !!r[k] && r[k].key === o[k];
const favorite = (r,o) => o?.origin === r.first?.key && o?.favorite &&
  visited(r,o,o.favorite) && r[o.favorite];
// A nearby public place can set the bearing of a short post-meal walk.
// This is not a trip to the pin. Only try connected, loaded pavement on
// this level. The ordinary walker still decides the path and crossings.
export function familiarStep(route, o, p, coll, toX, toZ) {
  const pin = favorite(route,o);
  if (!pin || selectedStop(route,o) !== pin || !coll?.sidewalkAt || !toX || !toZ) return;
  const goal = walkingPoint(pin), start = walkingPoint(route.first);
  const dx = toX(goal.lon)-p.x, dz = toZ(goal.lat)-p.z, d = Math.hypot(dx,dz);
  if (!(d > 25 && d <= 1000) || d > 160 &&
      Math.hypot(toX(start.lon)-p.x,toZ(start.lat)-p.z) > 160) return;
  if (coll.roadReady?.(p.x,p.z,57) === false) return;
  const y = coll.sidewalkAt(p.x,p.z);
  if (!Number.isFinite(y) || !(Math.abs(y-p.y) < .5)) return;
  const bearing = Math.atan2(dx,dz);
  let best, gain = 4;
  for (const offset of [0,1,-1,2,-2,3,-3,1.5,-1.5]) {
    const a = bearing + offset * Math.PI/8, ux = Math.sin(a), uz = Math.cos(a);
    let prev = y;
    for (let i = 2; i <= 16; i += 2) {
      const x = p.x + i*ux, z = p.z + i*uz, h = coll.sidewalkAt(x,z);
      if (!Number.isFinite(h) || Math.abs(h-prev) > .5) break;
      const closer = d - Math.hypot(dx-i*ux,dz-i*uz);
      if (i >= 8 && closer > gain) { best = {x,z,y:h,pin}; gain = closer; }
      prev = h;
    }
    if (gain >= 12) break;
  }
  return best;
}

// After an introduction the first place named by the second person is
// different from the first person's. Show the actual destinations instead.
export function directionLabel(route,o,text) {
  if (!o?.detour) return;
  const k = kinds.find(k => choices[k] === text);
  const p = k ? route[k] : text === '친구가 알려 준 곳으로' && continuation(route,o);
  if (p) return `${p.label} 쪽으로`;
}
// Reuse only the guide's current map pins. Do not look up landmarks in a frame.
export function outingWelcome(route,o,distance) {
  const place = route?.first?.label;
  const plaza = place === '서울역' && route.street?.arrival;
  if (!plaza && place !== '홍대입구') return;
  if (!(distance <= (plaza ? 65 : 120))) return;
  const stop = favorite(route,o);
  if (!stop || selectedStop(route,o) !== stop) return;
  if (plaza && stop !== route.street) return;
  const line = plaza ? '광장 좋으셨죠? 옛 서울역 시계 앞 어때요?' : reverseStart(route,o)?.hello ||
    (stop.label === '연남동 경의선숲길' ? '오늘도 연남동 옛 기찻길 따라 걸으실래요?' :
    stop.label === '홍대 걷고싶은거리' ? '오늘도 걷고싶은거리로 기타 소리 들으러 가세요?' : '');
  if (line) return {line,event:{type:'outing',action:'welcome',origin:o.origin,kind:stop.kind,pin:stop.key}};
}

export function outingReplies(route,o) {
  if (!o || route.first?.key !== o.origin) return [];
  const current = selectedStop(route,o);
  const here = current?.label === o.visited && current.kind !== 'first';
  const fav = favorite(route,o);
  const reactions = here ? Object.keys(likes).filter(k => visited(route,o,k) &&
    (!fav || (current.kind === k && current !== fav))) : [];
  const extra = continuation(route,o);
  return [...reactions.map(k => likes[k]), ...(extra && !extra.via && extra !== current ? ['친구가 알려 준 곳으로'] : []),
    ...kinds.filter(k => route[k] && current?.kind !== k).map(k => choices[k])];
}
export function reverseWalk(route,o,alreadyHere) {
  const p = reverseStart(route,o);
  if (!p || o.returning || o.next === 'reverse') return;
  const kind = o.favorite;
  return {line:alreadyHere ? p.back :
    `${p.label}에서 출발해 ${route[kind].label} 쪽으로 걸어 봐요. 먼저 출발지로 안내할게요.`,
    action:'reverse',kind,start:route[kind].key,pin:p.key,here:alreadyHere};
}

// '근처에 자주 가는 맛집이나 산책길' 대답 (25차 비평). near: { eat, park: { label, d (m, 지금 자리에서) }, stopD: 좋아하는 곳(stop)까지 m }.
//   1 km 안 식당이 있으면 식당(공원도 있으면 덧붙임), 없으면 공원, 그다음 1 km 안의 좋아하는 곳, 다 멀면 '근처엔 없다'와 좋아하는 곳의 거리.
//   식당과 공원은 실제 자료(가게: 상가정보 청크 간판과 목록, 공원: OpenStreetMap 공원 면)에서 지금 문을 연 곳. 그 시민의 단골인지는 모른다 (추정)
export const NEAR_M = 1000;
const nearM = d => d < 1000 ? `${Math.max(50, Math.round(d / 50) * 50)}m` : `${(d / 1000).toFixed(1)}km`;
// 26차 비평: 영어 화면에서 가게 이름이 로마자로만('Beogeoking') 나왔다. 영어일 때는 목록 이름 규칙(__i18n.name: 'Burger King', 'Yeokjeon Sundae Guk (역전순대국)')으로
const nameOf = (l, k) => (globalThis.__i18n?.on && globalThis.__i18n.name ? globalThis.__i18n.name(l, k) : l);
export function nearbyAnswer(stop, { eat: e0, park: p0, stopD } = {}) {
  const ok = p => p?.label && Number.isFinite(p.d) && p.d <= NEAR_M;
  const eat = e0?.label ? { ...e0, label: nameOf(e0.label, 'shop') } : e0, park = p0?.label ? { ...p0, label: nameOf(p0.label, 'place') } : p0;
  if (ok(eat)) return ok(park) && park.label !== eat.label ? `밥은 ${eat.label}에서 자주 먹어요. 여기서 ${nearM(eat.d)}쯤이에요. 산책은 ${park.label} 쪽을 걸어요.` : `밥은 ${eat.label}에서 자주 먹어요. 여기서 ${nearM(eat.d)}쯤이에요.`;
  if (ok(park)) return `산책은 ${park.label} 쪽을 자주 걸어요. 여기서 ${nearM(park.d)}쯤이에요.`;
  if (stop?.label && Number.isFinite(stopD) && stopD <= NEAR_M) return `${stop.label} 쪽에 자주 가요. 여기서 ${nearM(stopD)}쯤이에요.`;
  return stop?.label && Number.isFinite(stopD) ? `이 근처 1km 안에는 자주 가는 데가 딱히 없어요. ${stop.label} 쪽을 좋아하는데 여기서 ${(stopD / 1000).toFixed(1)}km라 조금 멀어요.` : '이 근처 1km 안에는 자주 가는 데가 딱히 없어요.';
}
export function outingTurn(text, greeting, route, o, question, atStop = false, pos, near) {
  const t = text.trim().replace(/[.!?~。！？]+$/u,'').trim();
  const stop = selectedStop(route,o);
  const fav = favorite(route,o);
  const path = !greeting && nextWaterway(route,o,pos);
  if (path && t === path.ask) {
    const again = path === route.water[0] && route.water.some(p => p.key === o.streetEnd);
    const line = again ? '지난번 모전교 아치 기억나세요? 청계광장 북쪽 계단으로 내려가면 그 길이에요.' : path.start;
    if (stop === path) return {line};
    return {line,action:'waterway',start:o.street,pin:path.key,ref:o.at};
  }
  if (!greeting && (text === question || /^Any restaurants or walking paths you often go to nearby$/i.test(t))) {
    if (atStop && stop) {
      const other = stop === route.walk ? route.street : route.walk || route.street;
      return {line:other ? `바로 여기예요! 더 둘러보고 싶으시면 ${other.label} 쪽은 어때요?` :
        '바로 여기예요! 제가 추천한 곳에 벌써 와 계시네요.'};
    }
    if (fav && stop === fav) return {line:`전에 ${fav.label} 쪽이 좋다고 하셨죠? 오늘도 그쪽으로 안내할게요.`};
    // 25차 비평: 6/6이 1.3 ~ 3 km 명소였고 'Tap Directions above'(대화 창에 없는 단추)를 말했다. 지금 자리 1 km 안의 실제 식당, 공원을 먼저
    if (near) return {line:nearbyAnswer(stop,near),near:1};
    // 24차 비평: '맛집이나 산책길'을 물었는데 대학 이름만 ('I'd try Seoul National University'). 학교는 교정 산책길로 말한다
    if (stop && /대학교|대학|캠퍼스|학교$/.test(stop.label)) return {line:`저는 ${stop.label} 교정을 자주 걸어요.`};
    return {line:stop ? `저는 ${stop.label} 쪽을 추천해요.` :
      '이 근처는 아직 추천할 만한 곳을 잘 몰라요.'};
  }
  if (!o || o.origin !== route.first?.key) return;
  const extra = continuation(route,o);
  if (greeting ? o.fresh : /^(?:갔다|다녀)\s*왔어요$|^i(?: went there|['’]ve been there)$/i.test(t)) {
    if (!o.visited) return;
    const options = outingReplies(route,o);
    if (!o.fresh) return {line:`${o.visited} 얘기죠? 다음에 그쪽을 지나면 오늘 대화가 생각날 것 같아요.`};
    if (extra && stop === extra && extra.label === o.visited)
      return {line:extra.finish || extra.story[o.repeat ? 3 : 2],action:'notice'};
    if (stop?.kind === 'reverse' && o.visited === stop.label && fav)
      return {line:stop.back,action:'notice',kind:fav.kind,pin:fav.key};
    const back = o.returning && reverseStart(route,o);
    if (back && stop === fav && o.visited === fav.label) return {line:back.finish,action:'notice'};
    let line;
    if (o.next === 'first' && fav)
      return {line:`${o.visited}에 다시 오셨네요. 전에 좋다고 하신 ${fav.label} 쪽으로 걸어 볼까요?`,
        action:'notice',kind:fav.kind,pin:fav.key};
    if (o.repeat && o.visited === '연남동 경의선숲길')
      line = fav === route.walk ? '좋아하시는 숲길에 또 가셨네요. 이젠 기차 얘기를 할 때마다 그 길을 걷는 모습이 떠올라요.' :
        '숲길에 또 가셨네요! 이번엔 기차 소리 대신 어떤 소리가 들렸어요?';
    else if (o.repeat && o.visited === '홍대 걷고싶은거리')
      line = fav === route.street ? '좋아하시는 거리로 돌아가셨네요. 오늘은 어떤 곡에 발걸음을 멈추셨어요?' :
        '그 거리에 또 가셨군요. 이번에도 기타 소리에 걸음을 멈추셨어요?';
    else if (o.repeat && o.next === 'first' && options.length)
      line = `${o.visited}에 다시 오셨네요! 오늘은 어느 쪽으로 가 볼까요?`;
    else if (o.repeat && o.next !== 'first')
      line = fav === stop ? `좋아하시는 ${o.visited} 쪽에 또 다녀오셨네요. 오늘은 뭐가 눈에 들어왔어요?` :
        `${o.visited}에 또 가셨네요! 처음 가셨을 때랑 뭐가 달라 보였어요?`;
    else if (o.visited === '연남동 경의선숲길')
      line = '연남동 경의선숲길에 다녀오셨군요! 전 그 길을 걸을 때마다 예전에 기차가 다니던 소리를 상상해요.';
    else if (o.visited === '홍대 걷고싶은거리')
      line = '홍대 걷고싶은거리까지 가셨네요! 전 거기서 기타 소리가 들리면 꼭 한 곡 더 듣고 가게 돼요.';
    else if (o.next === 'first' && route.walk && route.street)
      line = `${o.visited}에 다녀오셨군요! 산책은 ${route.walk.label}, 거리 구경은 ${route.street.label} 쪽이 어때요?`;
    else if (o.next === 'first' && options.length)
      line = `${o.visited}에 다녀오셨군요! 다음엔 ${(route.walk || route.street).label} 쪽도 가 보실래요?`;
    else if (o.next === 'walk') line = `${o.visited}에 다녀오셨네요! 저는 머리가 복잡할 때면 그쪽으로 걸어요.`;
    else if (o.next === 'street') line = `${o.visited}까지 가셨네요! 저는 거기서 사람 구경하다 보면 시간 가는 줄 몰라요.`;
    else line = `${o.visited}에 다녀오셨군요! 제가 아는 길을 같이 아는 분이 생겼네요.`;
    if (!fav && !o.repeat && o.next !== 'first' && visited(route,o,'walk') && visited(route,o,'street'))
      line = route.street.label === '홍대 걷고싶은거리' && route.walk.label === '연남동 경의선숲길'
        ? '두 곳 다 가 보셨네요! 옛 기찻길을 걷던 순간과 거리의 기타 소리, 어느 쪽이 더 마음에 남아요?'
        : '두 곳 다 가 보셨네요! 느긋한 산책과 거리 구경, 어느 쪽이 더 마음에 남아요?';
    return {line,action:'notice'};
  }
  if (greeting) return;
  if (extra && !extra.via && /^(친구가 알려 준 곳으로|back to the friend['’]s pick)$/i.test(t))
    return {line:`${extra.label} 쪽으로 다시 안내할게요.`,action:'detour',pin:extra.key};
  const kind = Object.keys(likes).find(k => liked[k].test(t));
  if (kind && visited(route,o,kind)) {
    const p = route[kind];
    const line = kind === 'street' && route.water && !o.detour ?
      '저도 광장을 좋아해요. 청계광장에서 물가로 내려가는 길도 아세요?' : p.label === o.visited ?
      `다음에 ${route.first.label}에 오시면 제가 먼저 ${p.label} 쪽을 추천할게요.` :
      `${p.label} 쪽이 더 좋으셨군요. 다음에도 기억할게요. 그쪽으로 길안내를 바꿨어요.`;
    return {line,action:'prefer',kind,pin:p.key};
  }
  const next = kinds.find(k => accepts[k].test(t));
  if (!next || !route[next]) return;
  const name = route[next].label;
  const line = next === 'walk' ? `그럼 ${name} 쪽으로 걸어 볼래요? 길안내를 바꿔 뒀어요.` :
    next === 'street' ? `그럼 ${name} 쪽은 어때요? 길안내를 바꿔 뒀어요.` :
    extra ? `${name} 쪽으로 다시 안내할게요.` : `처음 얘기했던 ${name} 쪽으로 다시 안내할게요.`;
  return {line,action:next};
}
