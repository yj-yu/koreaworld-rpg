import { readFileSync } from 'node:fs';
import { clean } from '../bus/lib.mjs';
import { PASS } from '../lib/bus-place.mjs';
import { xz } from '../lib/korea-cells.mjs';
import { links } from './connection-matches.mjs';

// Chuncheon municipal route order 15060075 and service 15180236.
// IDs identify specific platforms. A same-named stop elsewhere is not a match.
const rail = [
  ['춘천역',65190,-35315,'CC250026552','CC250001357'],
  ['남춘천역',65816,-33008,'CC250026549','CC250026559']
];
const villages = {
  율문2리:['신북읍','CC250001267','CC250001268'],
  천전3리:['신북읍','CC250001421','CC250001422'],
  용산3리:['신북읍','CC250001966','CC250001967'],
  용산2리:['신북읍','CC250001155','CC250001154'],
  지암산천마을:['사북면','CC250001809','CC250001808'],
  증2리:['신동면','CC250001836','CC250001838'],
  오봉마을:['신동면','CC250002010','CC250002009'],
  광판1리:['남산면','CC250001671','CC250001109'],
  산수리:['남산면','CC250002202','CC250027066'],
  학곡2리:['동내면','CC250001354','CC250001355'],
  원창5리:['동산면','CC250001945','CC250001946'],
  군자리:['동산면','CC250001180','CC250001181'],
  한덕리:['남면','CC250027065','CC250000040']
};
const reviewed = new Map([
  ['chuncheon:250001101',[0,'11-1','율문2리','천전3리']],
  ['chuncheon:250001200',[0,'12','율문2리','천전3리']],
  ['chuncheon:250051002',[0,'사북2-1','용산3리','용산2리','지암산천마을']],
  ['chuncheon:250051600',[1,'신동3','증2리','오봉마을']],
  ['chuncheon:250052004',[1,'남산1-1','오봉마을','광판1리','산수리']],
  ['chuncheon:250052200',[1,'남산3','학곡2리','원창5리','군자리','광판1리']],
  ['chuncheon:250090400',[1,'904','오봉마을','광판1리','산수리','한덕리']]
]);
const area = '강원 춘천시';
const dist = (a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function check(ok,id) {
  if (!ok) throw Error('Review Chuncheon station connection '+id);
}

export function stationReview(places) {
  for (const [name,x,z] of rail) {
    const hits = places.filter(p=>p[0]===name);
    check(hits.length===1 && hits[0][1]===x && hits[0][2]===z,name);
  }
  const source = JSON.parse(readFileSync(new URL('../../data/bus/routes/gangwon/chuncheon.json',import.meta.url)));
  const rides = [], pending = new Set(reviewed.keys());
  function collect(route,match,district,dry) {
    const id = route.id;
    if (!reviewed.has(id)) return;
    const [station,no,...names] = reviewed.get(id);
    const [name,x,z,entry,exit] = rail[station];
    const point = {name,x,z,id:name,area,kind:1,type:'station'};
    check(pending.delete(id) && route.no===no && !route.est && district(point)===area && dry(point),id);
    const original = source.routes.find(r=>'chuncheon:'+r.id===id);
    check(original && original.from===original.to,id);
    const stops = original.stops.map(i=>source.stops[i]).filter(s=>!PASS.test(clean(s[1])));
    check(stops.length===route.stops.length,id);
    const hits = [...links(route,stop=>{
      const [code,label,lat,lon] = stops[stop.i];
      if (district(stop)!==area || !dry(stop)) return [];
      const [sx,sz] = xz(lon,lat);
      if (clean(label)!==stop.name || Math.hypot(sx-stop.x,sz-stop.z)>45) return [];
      if (stop.name===name && (code===entry || code===exit) && dist(point,stop)<=220)
        return [{stop,point,gap:Math.round(dist(point,stop))}];
      if (!names.includes(stop.name)) return [];
      return match(stop).filter(h=>h.point.type==='hamlet' && h.point.name===stop.name &&
        h.point.local==='강원|춘천시|'+villages[stop.name][0]);
    })];
    for (const village of names) {
      const [,arrival,departure] = villages[village];
      const pair = hits.filter(h=>h.site.name===village && !h.back);
      const reverse = hits.filter(h=>h.site.name===village && h.back);
      const exact = (list,first,last)=>{
        const valid = list.filter(h=>{
          const a = h.start.stop.i, b = h.end.stop.i;
          return stops[a][0]===first && stops[b][0]===last &&
            !route.stops.slice(a+1,b).some(s=>[name,village,original.from].includes(s.name));
        });
        check(valid.length===1,id);
        return valid[0];
      };
      const a = exact(pair,entry,arrival), b = exact(reverse,departure,exit);
      check(a.end.stop.i<b.start.stop.i && a.days===b.days && dist(a.site,b.site)<=200,id);
      rides.push(a,b);
    }
  }
  return {collect,finish() {
    check(!pending.size && rides.length===40,'incomplete review');
    return rides;
  }};
}