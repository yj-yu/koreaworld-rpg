import { orderOf } from '../stage/company.js';

export function witnesses(t) {
  return [
    {source:t('앞줄 아이','Child in front'),field:t('옷깃','Collar'),values:[t('옥색','Jade'),t('주홍색','Vermilion')]},
    {source:t('매표원','Ticket clerk'),field:t('신발','Shoes'),values:[t('흰 신','White'),t('검은 신','Black')]},
    {source:t('무대 감독','Stage manager'),field:t('퇴장','Exit'),values:[t('왼편 문','Left door'),t('오른편 문','Right door')]},
    {source:t('사진가','Photographer'),field:t('소매','Sleeves'),values:[t('줄무늬','Striped'),t('물방울무늬','Dotted')]},
    {source:t('분장사','Makeup artist'),field:t('머리 장식','Hair clip'),values:[t('은빛','Silver'),t('금빛','Gold')]},
  ];
}

export function roles(t) {
  return [
    t('동네 화가','Painter'), t('여행객','Traveller'), t('이야기꾼','Storyteller'),
    t('악기 수리공','Instrument maker'), t('재봉사','Tailor'), t('꽃집 주인','Florist'),
  ];
}

export function conflicts(card,statements) {
  const list = [];
  for (const [i,value] of statements.entries()) {
    if (card[i] !== value) list.push(i);
  }
  return list;
}

export function verdict(casebook,role,witness) {
  const card = casebook.people.find(person => person.role === role);
  if (!card || !Number.isInteger(witness) || witness<0 || witness>=casebook.said.length) return null;
  const mismatch = conflicts(card.look,casebook.said);
  return {mismatch, correct:mismatch.length===1 && mismatch[0]===witness};
}

// The old script changes one detail. Include one actor that appears to
// match every witness and enough alternatives to force a comparison.
export function evidence(seed,level,side,trail) {
  const count = level+2;
  const key = trail.reduce((n,id) => (Math.imul(n,31)+id)>>>0,seed ^ (side ? 0x7eaa3 : 0xa748));
  const masks = orderOf(Array.from({length:2**count},(_,i)=>i),key);
  const look = n => Array.from({length:count},(_,i)=>(n>>i)&1);
  const said = look(masks[0]);
  const mistaken = (key>>>4)%count;
  const truth = said.map((v,i) => i===mistaken ? 1-v : v);
  const others = masks.map(look).filter(card => conflicts(card,said).length>=2);
  const pool = [truth,said.slice(),...others.slice(0,level+1)];
  const cast = orderOf([0,1,2,3,4,5],key ^ 0xf52);
  const people = orderOf(pool.map((card,i) => ({role:cast[i],look:card})), key ^ 0x633);
  return {people,said,answer:cast[0],mistaken};
}

export function testimonyHint(record,role,witness) {
  if (role !== record.answer) return {kind:'role',value:record.answer};
  if (witness !== record.mistaken) return {kind:'witness',value:record.mistaken};
  return null;
}
