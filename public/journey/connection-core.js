// All coordinates are game metres, already projected by the same bus bake
// that places the bus the player can board. No road graph is loaded here.
export const categories = { market:'장터', rail:'철도역', heritage:'국가유산', ferry:'여객선 선착장' };
export const hubTypes = {terminal:'버스터미널',station:'기차역',airport:'공항'};
export const version = 2;
// Older clients already signal koop:skew on a tourism marker other than 1.
// New readers still accept their cached packs while a deploy rolls out.
export const countyTour = 2;
export const acceptsPack = (data,touring) => data?.v===version &&
  (touring ? data.tour===1 || data.tour===countyTour : data.tour===undefined);
const fold = s => /^[가-힣0-9]+$/.test(s) ? s : s.normalize('NFC').toLowerCase().replace(/[\s'()-]/g,'');
const integer = (n,min,max)=>Number.isInteger(n) && n>=min && n<=max;

// The decoder and route cards look up type names directly. Keep the district-only
// label out of Object.entries so regular filters do not scan every pair for it.
Object.defineProperty(categories,'library',{value:'공공도서관'});

export function nearestArea(areas,{x,z}) {
  let selected = areas[0][0], best = Infinity;
  for (const [id,,,centers] of areas) for (let i=0; i<centers.length; i+=2) {
    const d = (centers[i]-x)**2 + (centers[i+1]-z)**2;
    if (d<best) { selected = id; best = d; }
  }
  return selected;
}

export const serviceDay = day => day===0 ? 4 : day===6 ? 2 : 1;

// Additional destinations are confined to the optional tourism packs.
export const tourCategories = {
  village:'농어촌체험휴양마을', forest:'자연휴양림', touristinfo:'관광안내소',
  attraction:'관광지', museum:'박물관', rail:'철도역',
};

// Additional county stops are available under All destinations and by
// name. Show the regional index's own labels without changing the filters.
export const tourLabels = {
  ...tourCategories, market:'지역 장터', traditional:'전통시장', park:'공원',
};

// Only visible labels need romanization. No per-record getter closures,
// nationwide caches or search keys for users just browsing a few cards.
class LocalName {
  constructor(name,translate) {
    this.name = name;
    this.translate = translate;
  }
  get label() { return this.translated ??= this.translate(this.name); }
  matches(token,latin = /[a-z]/.test(token),digit) {
    // Bus numbers are common queries. A missing digit cannot appear
    // through case or spacing normalization, and numeric queries never
    // search the translated spelling.
    if (digit && !this.name.includes(digit) && !this.district?.includes(digit)) return false;
    this.localKey ??= fold(this.name+(this.district?'|'+this.district:''));
    if (this.localKey.includes(token)) return true;
    if (!this.translate || !latin) return false;
    this.enKey ??= fold(this.label+(this.county?'|'+this.county:''));
    return this.enKey.includes(token);
  }
}

function point(row,translate) {
  const [name,x,z] = row;
  if (!name || typeof name !== 'string' || !integer(x,-250000,440000) || !integer(z,-190000,515000)) {
    throw Error('Invalid bus connection point');
  }
  const p = new LocalName(name,translate);
  p.x = x;
  p.z = z;
  return p;
}

// A default closure here can keep the entire source pack alive via LocalName.
const identity = s => s;

// Direction lists and search results usually hold only one to three
// services. Keep short arrays tightly sized, but never copy long lists.
function append(list, leg) {
  if (!list?.length) return [leg];
  if (list.length===1) return [list[0],leg];
  if (list.length===2) return [list[0],list[1],leg];
  list.push(leg);
  return list;
}

export function connections(data,area,position,translate=identity,hubLabel=translate,siteKinds) {
  const touring = data?.tour!==undefined;
  if (!acceptsPack(data,touring) || data.area!==area ||
      ![data.terms,data.sites,data.stops,data.lines,data.rows].every(a=>Array.isArray(a) && a.length && a.length<=10000)) {
    throw Error('Unexpected bus connection data');
  }
  const counties = new Map();
  // Optional v2 extension. Older readers see only the original hubs.
  // Read the two sets of links in place, without copying a province.
  const extra = data.airports;
  if (extra!==undefined && (touring || !Array.isArray(extra?.terms) || !Array.isArray(extra.rows) ||
      extra.terms.length+data.terms.length>10000 || extra.rows.length+data.rows.length>10000)) {
    throw Error('Invalid airport connections');
  }
  const hubs = extra ? data.terms.concat(extra.terms) : data.terms;
  const terms = hubs.map((row,id)=>{
    const p = point(row,hubLabel), county = row[3];
    if (id<data.terms.length ? !integer(row[4],0,1) : row[4]!==2) throw Error('Unknown connection hub');
    p.type = row[4]===2 ? 'airport' : row[4]===1 ? 'station' : 'terminal';
    p.id = id;
    if (!counties.has(county)) counties.set(county,hubLabel(county));
    p.county = counties.get(county);
    p.district = county;
    p.distance = Math.hypot(position.x-p.x,position.z-p.z);
    return p;
  });
  const destinations = siteKinds ?? (touring ? (data.tour===countyTour ? tourLabels : tourCategories) : categories);
  const sites = data.sites.map(row=>{
    if (!Object.prototype.hasOwnProperty.call(destinations,row[3])) throw Error('Unknown bus destination');
    const p = point(row,translate);
    p.type = row[3];
    return p;
  });
  const stops = data.stops.map(row=>point(row,translate));
  const lines = data.lines.map(([no,days,est])=>{
    if (!no || typeof no!=='string' || !integer(days,1,7) || !integer(est,0,7)) throw Error('Invalid bus line');
    if (touring && (est & 1)) throw Error('Unverified tourism stop sequence');
    const line = new LocalName(no,translate);
    line.no = no;
    line.days = days;
    line.est = est;
    return line;
  });
  const pairs = new Map();
  // Rows are ordered by cost within each direction. Never synthesize a
  // return trip or copy a stop from the other side of a divided road.
  const groups = extra ? [data.rows,extra.rows] : [data.rows];
  for (const group of groups) for (const row of group) {
    const t=row[0], s=row[1], back=row[2], line=row[3], a=row[4], b=row[5];
    const first=row[6], last=row[7], count=row[9], next=row[10];
    if ((group===data.rows)!==(t<data.terms.length) ||
        !terms[t] || !sites[s] || !lines[line] || !stops[a] || !stops[b] || !stops[next] ||
        a===b || !integer(back,0,1) || !integer(count,1,100) || !integer(first,0,500) || !integer(last,0,500)) {
      throw Error('Invalid bus leg');
    }
    const key = t*sites.length+s;
    let pair = pairs.get(key);
    const leg = {line:lines[line],board:stops[a],alight:stops[b],first,last,count,next:stops[next]};
    if (!pair) {
      pair = {terminal:terms[t],site:sites[s],legs:[[],[]]};
      pairs.set(key,pair);
    }
    pair.legs[back] = append(pair.legs[back],leg);
  }
  return {terms:terms.sort((a,b)=>a.distance-b.distance),
    pairs:[...pairs.values()].sort((a,b)=>a.terminal.distance-b.terminal.distance)};
}

export function filterConnections(pairs,{query='',hub='',terminal='',category='',day=1,back=0,both=false,exact=false,timed=false}={}) {
  // A station and a stop on another route can each match half of a
  // school name. Prefer the complete campus label when one exists.
  if (query && pairs[0]?.site.type==='school') {
    const name = fold(query);
    if (name.endsWith('학교')) {
      const exactNames = pairs.filter(pair=>fold(pair.site.name)===name);
      if (exactNames.length) pairs = exactNames;
    }
  }
  // Classify each word once. Only Latin tokens need translated labels.
  const tokens = query.trim().split(/\s+/).map(fold).filter(Boolean)
    .map(q=>({q,digit:/^\d+$/.test(q) ? q[0] : '',latin:/[a-z]/.test(q)}));
  const valid = leg => (leg.line.days & day) && !(exact && (leg.line.est & 1)) && !(timed && (leg.line.est & 6));
  const terminalId = terminal === '' ? null : Number(terminal);
  const result = [];
  // Neighboring cards share a hub. Cache just the first search word for this query.
  let terminalMatch, previous;
  for (const pair of pairs) {
    if (hub && hub!==pair.terminal.type) continue;
    if (terminalId!==null && terminalId!==pair.terminal.id || category && category!==pair.site.type) continue;
    // A name search usually excludes most pairs. Defer allocating the
    // result and checking return service until a matching leg is found.
    let routes;
    let siteMatch;
    legs: for (const leg of pair.legs[back]) {
      if (!valid(leg)) continue;
      for (let i=0; i<tokens.length; i++) {
        const {q,latin,digit} = tokens[i];
        if (!i) {
          if (previous!==pair.terminal) {
            previous = pair.terminal;
            terminalMatch = previous.matches(q,latin,digit);
          }
          if (terminalMatch || (siteMatch ??= pair.site.matches(q,latin,digit))) continue;
        } else if (pair.terminal.matches(q,latin,digit) || pair.site.matches(q,latin,digit)) continue;
        if (!leg.line.matches(q,latin,digit) && !leg.board.matches(q,latin,digit) &&
            !leg.alight.matches(q,latin,digit) && !leg.next.matches(q,latin,digit)) continue legs;
      }
      if (!routes?.some(r=>r.line.no===leg.line.no)) routes = append(routes,leg);
      if (routes.length===3) break;
    }
    if (!routes) continue;
    const reverse = pair.legs[1-back].some(valid);
    if (!both || reverse) result.push({pair,routes,reverse});
  }
  return result;
}

// A berth on water or the centre of an airport building is not a boarding point.
export function targets(pair,leg,back) {
  // The education register gives a reference point, never a school gate.
  if (pair.site.type==='school') return [['승차 정류장',leg.board],['하차 정류장',leg.alight]];
  const [from,to] = back ? [pair.site,pair.terminal] : [pair.terminal,pair.site];
  return [['승차 정류장',leg.board],['하차 정류장',leg.alight],['목적지',to],['출발지',from]]
    .filter(([,p])=>p.type!=='ferry' && p.type!=='airport');
}
