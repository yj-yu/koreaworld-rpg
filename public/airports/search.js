import { arrivalTrail } from './arrival-trails.js';
import { airports, point } from './layout.js';

function terminalKeys(short, name, suffix = '터미널') {
  return '|' + short + suffix + (short === name ? '' : '|' + name + suffix);
}

function airportLabels(a) {
  const short = a.name.replace('국제','');
  const subtitle = a.code+' '+a.en+(short===a.name?'':' '+short);
  const prefix = (a.code+a.en+'airport').toLowerCase().replace(/[^a-z0-9]/g,'');
  return {short,subtitle,prefix};
}

function airportRow(a,label,en,xy,yaw,{subtitle,prefix}) {
  const row = [a.name+' '+label,subtitle,'l',...xy,null,[yaw,-.07]];
  row.en = prefix+en.toLowerCase().replace(/[^a-z0-9]/g,'');
  row.key = (row[0]+subtitle).toLowerCase().replace(/\s+/g,'');
  row.sub = 1;
  return row;
}

function runwayRow(a,r,id,labels=airportLabels(a)) {
  const reverse=id===r.high;
  const yaw=reverse?Math.atan2(r.u,r.v):Math.atan2(-r.u,-r.v);
  return airportRow(a,'활주로 '+id,id+' runway',point(r,reverse?r.length-140:140),yaw,labels);
}

const passengerTerminal = '여객청사';

export function airportRows() {
  const rows = [];
  for (const a of airports) {
    const labels = airportLabels(a), {short} = labels;
    for (const r of a.strips)
      rows.push(runwayRow(a,r,r.low,labels));
    for (const t of a.terminals) {
      const row = airportRow(a,'여객청사 '+t.label,'terminal '+t.label,t.entry,t.ry,labels);
      rows.push(row);
      if (t.big) continue;
      // Keep the displayed name, approach and bearing. Only the search key
      // accepts 터미널 as well as 여객청사, including unspaced queries.
      row.key += terminalKeys(short, a.name);
      if (short !== a.name) row.key += '|' + short + passengerTerminal;
      // Gimhae's PUS and DOM labels identify buildings, not flight schedules.
      if (a.code === 'PUS' && (t.label === 'PUS' || t.label === 'DOM')) {
        const domestic = t.label === 'DOM';
        const service = domestic ? '국내선' : '국제선';
        const terminal = domestic ? 'domesticterminal' : 'internationalterminal';
        for (const suffix of ['터미널','청사',passengerTerminal])
          row.key += terminalKeys(short, a.name, service + suffix);
        row.en += '|gimhae' + terminal + '|pus' + terminal + (domestic ? '' : '|pusintl');
      }
    }
  }
  return rows;
}

// Derive aliases from the 15 fields already in memory, with no startup index.
function airportCode(key) {
  if(/^[a-z]{3}$/i.test(key))return key.toUpperCase();
  const korean=key.endsWith('공항');
  if(!korean && !/airport$/i.test(key))return;
  const name=key.toLowerCase().replace(/[\s-]+/g,'');
  for(const a of airports){
    if(korean){
      if(name===a.name || name===a.name.replace('국제',''))return a.code;
      continue;
    }
    const city=a.en.toLowerCase().replace(/[\s-]+/g,'');
    if(name===city+'airport' || (a.name.includes('국제') && name===city+'internationalairport'))return a.code;
  }
}

// Keep one pin per strip in broad searches so reciprocal ends don't crowd
// out terminals. Only resolve an exact end for an airport name or IATA code.
function runwayRows(text,category) {
  // This path also sees ordinary place names while the user types.
  if(!/[0-9lry로]$/i.test(text))return;
  const end=/(?:(?:활주로|runway)\s*|\s)(\d{1,2})([lr]?)(?:\s*(?:활주로|runway))?$/i.exec(text);
  if(!end)return;
  const code=airportCode(text.slice(0,end.index).trim());
  if(!code)return;
  const a=airports.find(field=>field.code===code);
  const id=end[1].padStart(2,'0')+end[2].toUpperCase();
  const strip=a?.strips.find(r=>id===r.low || id===r.high);
  if(!strip)return;
  return category==='a' || category==='l' ? [runwayRow(a,strip,id)] : [];
}

export function arrivalRows(query, category) {
  const text=query.trim();
  const suffix=/(?:여행|trip)$/i.exec(text);
  if(!suffix)return runwayRows(text,category);
  const code=airportCode(text.slice(0,suffix.index).trim());
  if(!code)return;
  const stops = arrivalTrail(code);
  if (!stops.length) return;
  // An empty list is still a local answer on e.g. the stations tab.
  // Only an unrecognized query should fall through to online search.
  if (category !== 'a' && category !== 'l') return [];
  return stops.map(({name, x, z}, index) => [name, code + ' / ' + (index + 1) + '/3', 'l', x, z]);
}
