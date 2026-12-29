import { packs, servedKeys } from './packs.js';
import { checkAbort } from '../trails/fetch.js';

export function location([name,x,z]) {
  return { name, lat:37.5665 - z / 1109500, lon:126.978 + x / 882373.8064104556 };
}

const text = s => typeof s === 'string' && s.length > 0 && s.length <= 100 && !/[<>\p{Cc}]/u.test(s);
const range = (n, max) => Number.isSafeInteger(n) && n >= 0 && n <= max;
function validStop(p) {
  if (!Array.isArray(p) || p.length !== 3 || !text(p[0]) ||
      !Number.isSafeInteger(p[1]) || !Number.isSafeInteger(p[2])) return false;
  const { lat,lon } = location(p);
  return lat > 32 && lat < 39 && lon > 124 && lon < 132;
}

function valid(entry) {
  if (!Array.isArray(entry)) return false;
  const [side,days,no,est,start,end,next,count,a,b,name,id] = entry;
  if (!range(side,1) || !range(days,7) || !days || !text(no) ||
      !range(est,7) || (est & 1) || !validStop(start)) return false;
  if (entry.length === 7) return text(end) && range(next,500);
  return entry.length === 12 && validStop(end) && text(next) && range(count,100) &&
    count && range(a,500) && range(b,500) && text(name) && range(id,10000);
}

export function readStage(data,row) {
  const stage = data?.stages?.[row.key];
  if (data?.version !== 1 || !data.stages || (stage && stage[0] !== row.revision)) {
    globalThis.dispatchEvent?.(new Event('koop:skew'));
    throw Error('Review trail revisions');
  }
  if (!stage) return [];
  const links = stage[1];
  if (!Array.isArray(links) || links.length > 18 || !links.every(valid)) throw Error('Invalid trail bus data');
  return links;
}

export async function readConnections(row,signal) {
  const url = packs[Math.floor(row.pack / 8)];
  checkAbort(signal);
  if (!url || !servedKeys.has(row.key)) return [];
  const response = await fetch(url,{ signal });
  if (!response.ok || !response.body) throw Error('Missing trail bus data');
  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8',{ fatal:true });
  let bytes = 0, json = '';
  try {
    for (;;) {
      const {value,done} = await reader.read();
      checkAbort(signal);
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 32768) throw Error('Oversized trail bus data');
      json += decoder.decode(value,{stream:true});
    }
    return readStage(JSON.parse(json + decoder.decode()),row);
  } finally {
    await reader.cancel().catch(()=>{});
  }
}
