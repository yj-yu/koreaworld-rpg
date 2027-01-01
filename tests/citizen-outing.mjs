import { checkWaterway } from './helpers/citizen-waterway.mjs';
import { syncDay } from '../public/npc/daily-life.js';
import { autoContacts } from '../public/npc/npc-ui.js';
import { SocialEngine } from '../public/npc/core.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { canWelcome, citizenMemory, MAX_PEOPLE } from '../public/npc/citizen-memory.js';
import { destinations, walkingPoint, placeStationGuide, selectedStop, outingWelcome, outingReplies, outingTurn, friendWalk, askFriend,
  walkStory, reverseStart, reverseWalk } from '../public/npc/outing.js';

const load = name => JSON.parse(readFileSync('public/data/' + name + '.json','utf8'));
const { heroLandmarks:pins } = load('world-static');
// If a census resident borrows the island as a home anchor, the closest
// market is across the Han. Test the live world projection and late load.
const island = pins.find(p => p.id === 'nodeul-island');
const fallback = {anchors:{home:island,leisure:island}};
// The market itself stands 1.8 km away, past the 1.6 km limit, so its old plot stands in for a pin across the water.
const markets = pins.filter(p => p.id === 'noryangjin-fish-market').map(p => ({...p, lat:37.5152, lon:126.9407}));
assert.equal(destinations(fallback,markets).first.label,'노량진 수산시장');
const { origin:O } = JSON.parse(readFileSync('public/chunks/manifest.json','utf8'));
const spine = load('han-river').spine.map(([lat,lon])=>[(lon-O.lon)*O.kx,(O.lat-lat)*O.kz]);
globalThis.__game = {hanRiver:{spine},manifest:{origin:O}};
assert.equal(destinations(fallback,markets).first,undefined);
const { citizens } = load('npc/seoul-citizens');
const { ui } = load('npc/templates');
const en = JSON.parse(readFileSync('public/i18n/en.json','utf8'));
checkWaterway(citizens,pins,load('landmarks-meta').meta,ui,en);
const guides = citizens.filter(n => n.anchors.leisure.label === '홍대입구');
const route = destinations(guides[0],pins);
assert.equal(route.walk.label,'연남동 경의선숲길');
assert.equal(route.street.label,'홍대 걷고싶은거리');
const home = guides[0].anchors.home;
const local = {anchors:{home,leisure:{...home}}};
assert.equal(destinations(local,[]).first,undefined);
assert.equal(destinations(local,[{...home,name:'아파트'}]).first,undefined);
assert.equal(destinations({anchors:{leisure:{...home,label:'합정동 동네 공원'}}},pins).first,undefined);
const all = new Set();
let one = 0, both = 0;
for (const n of citizens) {
  const r = destinations(n,pins);
  const { first:a, walk, street } = r;
  assert.equal(a.label,n.anchors.leisure.label);
  all.add(a.key);
  if (walk || street) one++;
  if (walk && street) both++;
  if (/^서울숲/.test(a.label)) assert.doesNotMatch(street?.label || '',/압구정/);
  if (a.label === '여의도 IFC') assert.doesNotMatch(street?.label || '',/노량진/);
  for (const p of [walk,street].filter(Boolean)) {
    assert.ok(pins.some(k => k.lat === p.lat && k.lon === p.lon && k.name === p.label));
    const d = Math.hypot((a.lat-p.lat)*110950,(a.lon-p.lon)*111320*Math.cos(a.lat*Math.PI/180));
    assert.ok(d >= 100 && d <= 1600 && p.key !== a.key);
  }
}
// At Seoul Station the walk ends at the former station clock. Only the
// person told about this particular square should remember it on return.
const unchanged = guides[0].anchors.leisure;
placeStationGuide(guides[0]);
assert.equal(guides[0].anchors.leisure,unchanged);
const locals = citizens.filter(n => n.anchors.leisure.label === '서울역');
assert.ok(locals.length >= 2);
for (const n of locals) {
  const other = locals.find(p => p !== n).uuid;
  const r = destinations(n,pins), { first,street } = r;
  const scheduled = {...n,anchors:{...n.anchors}};
  placeStationGuide(scheduled);
  const gate = scheduled.anchors.leisure;
  assert.deepEqual(gate,{...walkingPoint(first),label:'서울역'});
  placeStationGuide(scheduled);
  assert.equal(scheduled.anchors.leisure,gate);
  assert.deepEqual(destinations(scheduled,pins),r);
  assert.equal(street.label,'서울역 광장');
  assert.equal(first.key,375553012697080);
  assert.equal(street.key,375561312697233);
  assert.deepEqual(walkingPoint(destinations(n,[]).first),walkingPoint(first));
  const local = {anchors:{home:n.anchors.leisure}};
  const square = destinations(local,pins.filter(p => p.id === 'seoul-station-street'));
  assert.deepEqual(walkingPoint(square.first),walkingPoint(street));
  assert.equal(walkingPoint(route.street),route.street);
  let journal = citizenMemory();
  const current = () => journal.recall(n.uuid).outing;
  const event = {type:'outing',id:n.uuid,at:100,origin:first.key};
  for (const stop of [first,street]) {
    assert.ok(journal.apply({...event,action:'arrive',kind:stop.kind,pin:stop.key,place:stop.label}));
    assert.equal(outingWelcome(r,current(),25),undefined);
  }
  const reply = text => journal.apply({...event,...outingTurn(text,false,r,current(),ui.rd.sAsk)});
  assert.equal(reply('거리가 좋았어요').next,'street');
  const saved = JSON.stringify(journal.snapshot());
  assert.equal(reply('처음 추천한 곳으로').next,'first');
  assert.equal(outingWelcome(r,current(),25),undefined);
  journal = citizenMemory(JSON.parse(saved));
  assert.equal(canWelcome(current(),60099),false);
  assert.equal(canWelcome(current(),60100),true);
  assert.equal(outingWelcome(r,current(),66),undefined);
  assert.equal(outingWelcome({...r,street:{...street,key:street.key+1}},current(),25),undefined);
  const {line,event:hello} = outingWelcome(r,current(),25);
  assert.match(line,/옛 서울역 시계/);
  assert.ok(en[line]);
  const seen = {...hello,id:n.uuid,at:60100};
  assert.equal(journal.apply({...seen,id:other}),null);
  assert.equal(journal.recall(other),undefined);
  assert.ok(journal.apply(seen).greeted);
  journal = citizenMemory(JSON.parse(JSON.stringify(journal.snapshot())));
  assert.equal(journal.apply(seen),null);
  assert.equal(canWelcome(current(),96100),false);
}
// Use a server visitor with just a home anchor. Visiting Seoul Station
// Square should unlock Namdaemun in the drawer but never in another world.
{
  const npc = {uuid:'nsim:44:1',sim:{nsim:true},anchors:{home:{lat:37.55,lon:126.98}}};
  const r = destinations(npc,pins), stop = r.first, id = npc.uuid;
  assert.equal(stop.label,'서울역 광장');
  const trip = {type:'outing',action:'arrive',kind:'first',origin:stop.key,pin:stop.key,place:stop.label,id,at:100};
  let writes = 0;
  const home = citizenMemory(null,()=>writes++), journal = home.forCitizen(npc);
  assert.equal(home.forCitizen(guides[0]),home);
  assert.equal(journal.apply(trip).first,true);
  assert.equal(writes,1);
  const social = new SocialEngine({journal:home});
  assert.ok(social.injectTopic(npc,'동네 산책',{now:101}));
  assert.ok(journal.heard(id,102));
  assert.equal(social.knownTopic(id,102),'동네 산책');
  assert.equal(social.topicAt(102),'동네 산책');
  const local = guides[0].uuid, other = guides[1].uuid;
  assert.equal(journal.apply({type:'share',id,to:local,name:'Kim',text:'동네 산책',at:102}), null);
  for (const [a,b] of [[id,local],[other,id],[other,local]]) {
    const key = [a,b].sort().join('|');
    social.edges.set(key,{a,b});
    social._cd.set(key,100);
    social.feed.push({speakerUuid:a,listenerUuid:b});
  }
  assert.equal(home.active(102),null);
  const history = () => home.forCitizen({...npc}).recall(id)?.outing;
  const greeting = outingTurn(ui.gr,true,r,history(),ui.rd.sAsk);
  assert.match(greeting.line,/남대문시장/);
  assert.equal(journal.apply({...trip,...greeting}).next,'first');
  assert.equal(journal.apply({...trip,action:'street'}).next,'street');
  assert.equal(selectedStop(r,history()),r.street);
  assert.equal(writes,1);
  const saved = home.snapshot();
  assert.deepEqual(saved,{version:1,people:[],arrivals:[stop.key]});
  social.leaveCommunity();
  assert.equal(social.knownTopic(id,102),undefined);
  assert.equal(social.topicAt(102),null);
  assert.deepEqual([...social.edges.values()],[{a:other,b:local}]);
  assert.equal(social._cd.size,1);
  assert.deepEqual(social.feed,[{speakerUuid:other,listenerUuid:local}]);
  assert.equal(history(),undefined);
  assert.equal(selectedStop(r,history()),stop);
  assert.equal(home.forCitizen(npc).apply(trip).first,false);
  assert.equal(journal.apply({...trip,origin:r.street.key}).first,false,'stale visit cannot claim a new pin');
  const loaded = citizenMemory({...saved,people:journal.snapshot().people});
  assert.equal(loaded.recall(id),undefined,'ignore unscoped rows left in an old save');
  assert.equal(loaded.forCitizen(npc).apply(trip).first,false);
  assert.equal(loaded.apply({...trip,id:guides[0].uuid}).first,false);
  assert.equal(loaded.recall(guides[0].uuid).outing.visited,stop.label);
  assert.equal(citizenMemory().forCitizen(npc).apply(trip).first,true,'a different body has its own stamps');
}
const id = guides[0].uuid, origin = route.first.key, place = route.first.label;
const arrival = {type:'outing',id,at:100,action:'arrive',kind:'first',origin,place};
const m = citizenMemory({version:1,people:[]});
const question = ui.rd.sAsk;
const turn = (text, o) => outingTurn(text,false,route,o,question);
for (const text of [question,en[question]]) assert.ok(turn(text).line.includes(place));
assert.deepEqual(outingReplies(route),[]);
assert.equal(turn('산책할래요'),undefined);
assert.equal(m.apply({...arrival,action:'walk'}),null);
assert.equal(m.apply(arrival).first,true);
assert.equal(m.recall(id).visits,0);
const o = m.recall(id).outing;
const options = outingReplies(route,o);
assert.equal(options.length,2);
assert.equal(outingTurn(ui.gr,true,route,o,question).action,'notice');
assert.equal(m.apply({...arrival,action:'notice'}).next,'first');
assert.equal(outingTurn(ui.gr,true,route,m.recall(id).outing,question),undefined);
assert.equal(turn('산책할래요 말고',o),undefined);
for (const text of options) assert.equal(turn(text,o).action,turn(en[text],o).action);
for (const bad of [{at:99},{at:NaN},{origin:origin+1},{action:'__proto__'},{id:''}])
  assert.equal(m.apply({...arrival,action:'walk',...bad}),null);
assert.equal(m.apply({...arrival,action:'walk'}).next,'walk');
const saved = JSON.parse(JSON.stringify(m.snapshot()));
// Another neighbor's greeting can reach the same resident between trips.
// Saving or spending that wave must not erase the route, or vice versa.
const shared = structuredClone(saved);
shared.people[0].cheer = {place:'마포구',at:100,tie:'friend'};
const bothMemories = citizenMemory(shared);
const wave = {type:'waveBack',id,place:'마포구',at:60100};
assert.equal(bothMemories.apply(wave).tie,'friend');
assert.equal(selectedStop(route,bothMemories.recall(id).outing).kind,'walk');
bothMemories.apply({...arrival,at:60200,kind:'walk',place:route.walk.label});
const resumed = citizenMemory(bothMemories.snapshot());
assert.equal(resumed.recall(id).outing.visited,route.walk.label);
assert.equal(resumed.recall(id).cheer.waved,true);
assert.equal(resumed.apply({...wave,at:60300}),null);
const again = citizenMemory(saved);
assert.equal(selectedStop(route,again.recall(id).outing).label,route.walk.label);
assert.equal(again.apply({...arrival,kind:'walk',place:route.walk.label}).first,false);
assert.equal(again.apply({...arrival,id:guides[1].uuid}).first,false);
assert.equal(again.recall(id).outing.visited,route.walk.label);
assert.equal(again.recall(guides[1].uuid).outing.visited,place);
// Picking a route does not mean we have been there. A resident learns a
// preference only from a reply about a real visit, even after reloading.
for (const favorite of ['walk','street']) {
  let journal = citizenMemory(saved);
  const current = () => journal.recall(id).outing;
  const arrive = kind => journal.apply({...arrival,kind,pin:route[kind].key,place:route[kind].label});
  const react = name => turn(name,current());
  const greeting = () => outingTurn(ui.gr,true,route,current(),question);
  const like = favorite === 'walk' ? '산책이 좋았어요' : '거리가 좋았어요';
  assert.equal(react(like),undefined);
  assert.equal(journal.apply({...arrival,action:'prefer',kind:favorite,pin:route[favorite].key}),null);
  assert.equal(arrive('walk').first,false);
  const firstStory = greeting().line;
  assert.match(outingTurn(question,false,route,current(),question,true).line,/바로 여기.*홍대 걷고싶은거리/);
  assert.equal(react('거리가 좋았어요'),undefined);
  assert.ok(react('산책이 좋았어요'));
  assert.equal(arrive('street').first,false);
  assert.match(greeting().line,/기타.*어느 쪽/);
  assert.deepEqual(outingReplies(route,current()).slice(0,2),['산책이 좋았어요','거리가 좋았어요']);
  assert.equal(react(like+'? 아니요'),undefined);
  assert.deepEqual(react(en[like]),react(like));
  assert.equal(journal.apply({...arrival,...react(like),pin:origin}),null);
  assert.equal(journal.apply({...arrival,...react(like)}).next,favorite);
  assert.equal(journal.apply({...arrival,...react('처음 추천한 곳으로')}).next,'first');
  journal = citizenMemory(JSON.parse(JSON.stringify(journal.snapshot())));
  assert.equal(arrive('first').first,false);
  const response = greeting();
  assert.ok(response.line.includes(route[favorite].label));
  assert.equal(journal.apply({...arrival,...response}).next,favorite);
  assert.equal(selectedStop(route,current()),route[favorite]);
  assert.ok(react(question).line.includes('전에'));
  // Returning near the original guide cannot teach an untouched neighbour.
  const welcome = outingWelcome(route,current(),80);
  assert.match(welcome.line,favorite === 'walk' ? /기찻길/ : /기타/);
  assert.ok(en[welcome.line]);
  assert.equal(outingWelcome(route,current(),121),undefined);
  const moved = {...route,[favorite]:{...route[favorite],key:route[favorite].key+1}};
  assert.equal(outingWelcome(moved,current(),80),undefined);
  const seen = {...welcome.event,id,at:60100};
  assert.equal(journal.apply({...seen,at:60099}),null);
  assert.equal(journal.apply({...seen,pin:origin}),null);
  assert.equal(journal.apply({...seen,id:guides[1].uuid}),null);
  assert.equal(journal.recall(guides[1].uuid),undefined);
  assert.ok(journal.apply(seen).greeted);
  journal = citizenMemory(JSON.parse(JSON.stringify(journal.snapshot())));
  assert.equal(journal.apply(seen),null);
  assert.equal(current().at,100);
  assert.equal(selectedStop(route,current()),route[favorite]);
  assert.equal(selectedStop(route,journal.recall(guides[1].uuid)?.outing),route.first);
  assert.ok(journal.apply({...arrival,...react(like)}));
  assert.equal(journal.apply(seen),null);
  assert.equal(arrive('walk').first,false);
  assert.notEqual(greeting().line,firstStory);
  const shifted = {...route,walk:{...route.walk,key:route.walk.key+1}};
  assert.equal(outingTurn('산책이 좋았어요',false,shifted,current(),question),undefined);
  assert.equal(journal.apply({...arrival,...react('산책이 좋았어요')}).next,'walk');
  const fresh = citizenMemory(journal.snapshot());
  assert.equal(fresh.recall(id).outing.favorite,'walk');
  assert.equal(!!fresh.recall(id).outing.greeted,favorite === 'walk');
  assert.equal(fresh.lastGuide(n => guides.find(g => g.uuid === n)),guides[0]);
  assert.equal(fresh.lastGuide(() => null),undefined);
  fresh.apply({...arrival,origin:origin+1});
  assert.equal(fresh.recall(id).outing.favorite,undefined);
}
saved.people[0].outing.next = 'constructor';
assert.equal(citizenMemory(saved).recall(id).outing,undefined);
for (let i=1;i<=MAX_PEOPLE;i++)
  again.apply({...arrival,id:'guide-'+i,origin:i});
assert.equal(again.recall(id),undefined);
assert.equal(again.snapshot().arrivals.length,MAX_PEOPLE);
assert.equal(again.apply(arrival).first,false);

// A friendship gives the player another person to ask. Neither a greeting
// nor a private conversation with the first guide should tell the second.
globalThis.__koopLib = {Dist:{SEOUL_HERO_LANDMARKS:pins}};
const rel = load('npc/routines').rel;
const named = new Map(citizens.map(n => [n.uuid,{...n,rel:rel[n.uuid]}]));
const get = u => named.get(u);
const sender = get(id), friend = get(guides.find(n => n.displayName === '이준엽').uuid);
const journal = citizenMemory(), own = () => journal.recall(id).outing;
const ask = () => friendWalk(sender,journal,get,true);
const other = {type:'outing',id:friend.uuid,origin,at:101};
assert.ok(journal.apply(arrival).first);
assert.equal(ask(),undefined);
const choose = k => {
  const event = {...arrival,kind:k,pin:route[k].key,place:route[k].label};
  assert.equal(journal.apply(event).first,false);
  assert.equal(ask(),undefined);
  assert.equal(journal.apply({...event,action:'prefer'}).next,k);
};
choose('walk');
const offer = ask();
assert.equal(offer.friend.uuid,friend.uuid);
assert.equal(offer.end.label,'연남동 카페 골목');
assert.equal(friendWalk(friend,journal,get).sender.uuid,id);
assert.equal(friendWalk(sender,journal,() => ({...friend,rel:[]}),true),undefined);
assert.equal(friendWalk({...sender,rel:[[friend.uuid,'n']]},journal,get,true),undefined);
assert.equal(friendWalk(sender,citizenMemory(),get,true),undefined);
assert.equal(journal.recall(friend.uuid),undefined);
assert.equal(askFriend('산책이 좋았어요 말고',offer),undefined);
const invite = askFriend(offer.request,offer);
assert.deepEqual(invite,askFriend(en['산책이 좋았어요'],offer));
assert.equal(journal.apply({...other,action:'detour',pin:invite.pin}),null);
for (const bad of [{start:origin},{origin:origin+1},{at:99},{to:friend.uuid},{pin:origin}])
  assert.equal(journal.apply({...other,...invite,...bad}),null);
const show = (m,trip,repeat) => {
  const out = () => m.recall(friend.uuid).outing;
  const r = destinations(friend);
  const stop = selectedStop(r,out());
  assert.equal(stop.key,trip.pin);
  const stale = destinations({...friend},pins.filter(p => p.name !== stop.label));
  assert.equal(selectedStop(stale,out()),stale.first);
  const enter = {...other,kind:'detour',pin:trip.pin,place:stop.label,action:'arrive'};
  assert.equal(m.apply({...enter,pin:origin}),null);
  assert.equal(m.apply(enter).first,false);
  assert.equal(out().repeat,repeat);
  assert.equal(m.apply({...other,...trip}),null);
  const greeting = outingTurn('',true,r,out(),question);
  assert.ok(en[greeting.line],'the follow-up has an English translation');
  m.apply({...other,action:greeting.action});
  assert.deepEqual(m.snapshot().arrivals,[origin]);
  return greeting.line;
};
assert.equal(journal.apply({...other,...invite}).next,'detour');
const restored = citizenMemory(JSON.parse(JSON.stringify(journal.snapshot())));
assert.equal(restored.recall(friend.uuid).outing.visited,'');
assert.equal(walkStory(sender,restored,get),undefined);
assert.equal(walkStory(friend,restored,get),undefined);
assert.match(show(restored,invite,false),/창밖/);
// A player can tell the guide on arrival or later. Reload on either leg.
const reload = j => citizenMemory(JSON.parse(JSON.stringify(j.snapshot())));
for (const here of [true,false]) {
  let j = reload(restored);
  const history = () => j.recall(id).outing;
  const story = walkStory(friend,j,get);
  assert.equal(story.friend.uuid,id);
  assert.equal(walkStory(sender,j,get).label,'카페 골목 얘기하기');
  assert.equal(walkStory(friend,j,()=>null),undefined);
  assert.equal(reverseStart(route,history()),undefined);
  const event = {type:'outing',id,origin,at:102,...askFriend(story.request,story)};
  for (const bad of [{ref:0},{pin:origin},{at:99},{to:id},{start:origin},{kind:'street'}])
    assert.equal(j.apply({...event,...bad}),null);
  assert.equal(j.apply(event).next,'walk');
  assert.equal(j.apply(event),null);
  assert.equal(walkStory(friend,j,get),undefined);
  assert.match(outingWelcome(route,history(),50).line,/창가/);
  const back = reverseWalk(route,history(),here);
  const base = {type:'outing',id,origin,at:103};
  assert.equal(j.apply({...base,...back,pin:origin}),null);
  assert.equal(j.apply({...base,...back}).next,here?'walk':'reverse');
  j = reload(j);
  if (!here) {
    const start = selectedStop(route,history());
    assert.equal(start.key,invite.pin);
    const missing = destinations({...sender},pins.filter(p => p.name !== start.label));
    assert.equal(selectedStop(missing,history()),missing.first);
    const arrive = {...base,action:'arrive',kind:'reverse',place:start.label,pin:start.key};
    assert.equal(j.apply({...arrive,pin:origin}),null);
    assert.equal(j.apply(arrive).first,false);
    const line = outingTurn('',true,route,history(),question);
    assert.match(line.line,/옛 기찻길/);
    assert.equal(j.apply({...base,...line}).next,'walk');
  }
  j = reload(j);
  assert.equal(selectedStop(route,history()),route.walk);
  assert.equal(reverseWalk(route,history(),true),undefined);
  assert.equal(j.apply({...base,...back}),null);
  assert.equal(j.apply({...base,action:'arrive',kind:'walk',pin:route.walk.key,place:route.walk.label}).first,false);
  const finish = outingTurn('',true,route,history(),question);
  assert.match(finish.line,/누군가의 창밖/);
  assert.ok(en[finish.line]);
  j.apply({...base,...finish});
  assert.ok(reverseWalk(route,history(),false));
  assert.deepEqual(j.snapshot().arrivals,[origin]);
}

// A second friend may know the same stop. A finished introduction must
// leave the reverse walk and the next day's favorite available.
for (const name of ['황희건','최순덕']) {
  const n = [...named.values()].find(a=>a.displayName===name), r = destinations(n);
  const j = citizenMemory(), event = {type:'outing',id:n.uuid,origin:r.first.key,at:200,
    kind:'street',pin:r.street.key,place:r.street.label};
  assert.ok(j.apply({...event,action:'arrive'}));
  assert.ok(j.apply({...event,action:'prefer'}));
  const first = friendWalk(n,j,get,true), id = first.friend.uuid;
  const visit = {...event,...askFriend(first.request,first)};
  assert.ok(j.apply({...visit,id}));
  const peer = [...named.values()].find(a=>a.uuid !== id &&
    n.rel.some(([u,k])=>u===a.uuid && k==='f') && a.rel?.some(([u,k])=>u===n.uuid && k==='f') &&
    destinations(a).first?.key===r.first.key);
  // The second friend knows the same place. Preserve the first referral
  // both on the way and after arrival, until the player has answered.
  const second = { ...visit, id:peer.uuid };
  const pending = visitJournal => {
    assert.equal(friendWalk(n,visitJournal,get,true),undefined);
    assert.equal(friendWalk(peer,visitJournal,get),undefined);
    const before = JSON.stringify(visitJournal.snapshot());
    assert.equal(visitJournal.apply(second),null);
    assert.equal(JSON.stringify(visitJournal.snapshot()),before);
  };
  pending(j); pending(reload(j));
  const lost = structuredClone(j.snapshot());
  lost.people = lost.people.filter(p=>p.id!==id);
  const next = citizenMemory(lost);
  assert.equal(friendWalk(peer,next,get).sender.uuid,n.uuid);
  assert.ok(next.apply(second),'an evicted contact cannot block another introduction');
  assert.ok(j.apply({...event,id,action:'arrive',kind:'detour',place:first.end.label,pin:first.end.key}));
  pending(j); pending(reload(j));
  const story = walkStory(first.friend,j,get);
  assert.equal(walkStory(n,reload(j),get).ref,story.ref);
  assert.ok(j.apply({...event,...askFriend(story.request,story)}));

  const saved = reload(j), o = saved.recall(n.uuid).outing;

  assert.equal(friendWalk(n,saved,get,true),undefined);
  assert.equal(friendWalk(peer,saved,get),undefined);
  assert.equal(saved.apply({...visit,id:peer.uuid}),null,'ignore the earlier button');
  assert.equal(saved.recall(n.uuid).outing.sent,undefined);
  const again = {...event,action:'retrace',at:event.at+86400000,ref:o.at};
  assert.ok(saved.apply(again));

  // Older saves can have a pending introduction for an already shared pin.
  const legacy = structuredClone(j.snapshot());
  const past = legacy.people.find(p=>p.id===id).outing;
  legacy.people.find(p=>p.id===n.uuid).outing.sent = past.detour.ref;
  const repaired = citizenMemory(legacy), route = repaired.recall(n.uuid).outing;
  assert.equal(route.sent,undefined);
  assert.ok(reverseStart(r,route));
  assert.ok(repaired.apply(again));
  assert.deepEqual(repaired.snapshot().arrivals,legacy.arrivals);
}

// Two DDP guides know the same neighbor. Only the introducer hears back.
{
  const byName = s => [...named.values()].find(p => p.displayName === s && p.anchors.leisure.label.includes('DDP'));
  const a = byName('오성전'), b = byName('최오성'), c = byName('황희건');
  const r = destinations(b), j = citizenMemory();
  const evt = {type:'outing',origin:r.first.key,at:200,kind:'street',pin:r.street.key,place:r.street.label};
  for (const n of [a,b]) {
    j.apply({...evt,id:n.uuid,action:'arrive'});
    j.apply({...evt,id:n.uuid,action:'prefer'});
  }
  const offer = friendWalk(b,j,get,true);
  assert.equal(offer.friend.uuid,c.uuid);
  assert.ok(j.apply({...evt,id:c.uuid,...askFriend(offer.request,offer)}));
  assert.ok(j.apply({...evt,id:c.uuid,action:'arrive',kind:'detour',place:offer.end.label,pin:offer.end.key}));
  assert.equal(walkStory(c,reload(j),get).friend.uuid,b.uuid);
  assert.equal(walkStory(a,j,get),undefined);
  const bad = structuredClone(j.snapshot());
  bad.people.find(p => p.id === a.uuid).outing.sent = j.recall(b.uuid).outing.sent;
  assert.equal(walkStory(c,citizenMemory(bad),get),undefined);
  assert.equal(walkStory(c,citizenMemory({...bad,people:bad.people.filter(p=>p.id===c.uuid)}),get),undefined);
}
assert.match(show(journal,invite,false),/창밖/);
assert.equal(own().favorite,'walk');
choose('street');
const streetOffer = ask();
assert.equal(streetOffer.end.label,'신촌 연세로');
const trip = askFriend(streetOffer.question,streetOffer);
assert.equal(journal.apply({...other,...trip}).next,'detour');
assert.match(show(journal,trip,false),/흥얼/);
choose('walk');
assert.equal(journal.apply({...other,...invite}).next,'detour');
assert.match(show(citizenMemory(journal.snapshot()),invite,true),/또 그 골목/);
const targets = new Set();
for (const a of named.values()) {
  const r = destinations(a);
  for (const [k,end] of Object.entries(r.later || {})) {
    if (!a.rel?.some(([u,t]) => t === 'f' && get(u)?.rel?.some(([v,h]) => v === a.uuid && h === 'f') &&
        destinations(get(u)).first?.key === r.first.key)) continue;
    for (const start of [r.first,r[k]]) {
      const d = Math.hypot((end.lat-start.lat)*110950,(end.lon-start.lon)*111320*Math.cos(start.lat*Math.PI/180));
      assert.ok(d>=100 && d<=1600);
    }
    assert.ok(pins.some(p => p.name === end.label && p.lat === end.lat && p.lon === end.lon));
    targets.add(end.story[0]);
    for (const line of [end.reverse.reply,end.reverse.back,end.reverse.finish]) assert.ok(line && en[line]);
  }
}
for (const expected of ['yeonnamdong-street','sinchon-street','palace-gate-gwanghuimun','kspo-dome','national-palace-museum'])
  assert.ok(targets.has(expected),expected);
// A real visit and a reply to this guide can change one optional direction
// tomorrow. A few steps cannot pay, report an arrival, or add a meeting.
{
  const firstDay = Date.parse('2026-12-15T13:00:00+09:00'), now = Date.now;
  const S = {curGu:'마포구',outingHost:guides[0]}, social = {};
  const toX = l => (l-O.lon)*O.kx, toZ = l => (O.lat-l)*O.kz;
  const p = {x:toX(route.first.lon),z:toZ(route.first.lat),y:2};
  const st = {pos:{...p},mode:'walk',onGround:true};
  const coll = {sidewalkAt:() => 2}, n = guides[1], life = {n};
  const c = {n,b:[12,14,'lunch_local'],done:true,h:12.5};
  const ask = autoContacts({S,st,coll,social,toX,toZ},life).retrace;
  const positions = [];
  try {
    for (const kind of ['walk','street']) {
      const j = social.journal = citizenMemory(), at = firstDay;
      life.done = new Set();
      syncDay(life,13);
      const end = route[kind], action = {type:'outing',id,origin,at};
      const reply = kind === 'walk' ? '산책이 좋았어요' : en['거리가 좋았어요'];
      j.apply({type:'talk',id,at,place:S.curGu});
      j.apply({...arrival,at});
      j.apply({...action,action:kind});
      j.apply({...arrival,at,kind,pin:end.key,place:end.label});
      Date.now = () => at + 120000;
      assert.equal(ask(c),undefined);
      j.apply({...action,...turn(reply,j.recall(id).outing)});
      life.liked = {id,at,day:life.done};
      assert.equal(ask(c),undefined);
      syncDay(life,23); syncDay(life,0);
      assert.ok(ask(c));
      assert.equal(ask({...c,online:true}),undefined);
      for (const extra of [{rain:true},{done:false},{b:[13,16,'home_rest']},{n:guides[0]}])
        assert.equal(ask({...c,...extra}),undefined);
      S.curGu = '종로구'; assert.equal(ask(c),undefined); S.curGu = '마포구';
      coll.sidewalkAt = () => 8; assert.equal(ask(c),undefined); coll.sidewalkAt = () => 2;
      const old = ask(c);
      social.journal = reload(j);
      delete life.liked;
      Date.now = () => at + 86400000;
      const before = structuredClone(social.journal.snapshot()), step = ask(c);
      assert.equal(step.pin.key,end.key);
      assert.ok(en[end.label] && en['{n} 씨가 알려 준 {p} 쪽으로 조금 걸어 볼까?']);
      const distance = a => Math.hypot(a.x-toX(end.lon),a.z-toZ(end.lat));
      assert.ok(distance(p)-distance(step) > 4);
      positions.push(step);
      step.finish(); // did not move
      st.pos = {x:step.x,z:step.z,y:step.y};
      old.finish(); // stale control after a reload
      assert.deepEqual(social.journal.snapshot(),before);
      step.finish();
      before.people[0].outing.retraced = true;
      assert.deepEqual(social.journal.snapshot(),before);
      st.pos = {...p}; social.journal = reload(social.journal);
      assert.equal(ask(c),undefined);
      social.journal = j;
      const interrupted = ask(c);
      for (const action of ['offer','decline'])
        assert.ok(j.apply({type:'promise',id,action,place:S.curGu,at:Date.now()}));
      assert.equal(ask(c),undefined);
      st.pos = {x:interrupted.x,y:interrupted.y,z:interrupted.z};
      interrupted.finish();
      assert.equal(j.recall(id).outing.retraced,undefined);
      st.pos = {...p};
    }
    assert.ok(Math.hypot(positions[0].x-positions[1].x,positions[0].z-positions[1].z) > 20);
  } finally { Date.now = now; }
}

console.log('[PASS] outings', citizens.length,'guides,',all.size,'first stops,',one,'with another stop,',both,'with both choices');
