import {provinces} from './load.js';

const budget = 32768;
const sources = new Set(['15013109','15017323','15013111','15012894','15021141','15012890','khs']);
const label = value=>typeof value==='string' && value.trim() && value.length<=160 &&
  !/[\x00-\x1f<>\x7f]/.test(value);

async function readPage(response,signal) {
  if (!response.ok || Number(response.headers.get('Content-Length'))>budget) throw Error('Unavailable');
  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8',{fatal:true});
  let bytes = 0, text = '';
  try {
    while (true) {
      const {value,done} = await reader.read();
      signal.throwIfAborted();
      if (done) break;
      bytes += value.byteLength;
      if (bytes>budget) throw Error('Region too large');
      text += decoder.decode(value,{stream:true});
    }
    return JSON.parse(text + decoder.decode());
  } catch (error) {
    await reader.cancel().catch(()=>{});
    throw error;
  } finally {
    reader.releaseLock();
  }
}

// Only return entries for the completed questions in their original order.
// A retry has its own, usually smaller, set of keys.
export async function completedPlaces(id,round,signal) {
  const province = provinces.find(p=>p.id===id);
  if (!province || !round.length || round.length>5) throw Error('Invalid round');
  const wanted = new Map(round.map(card=>[card.key,card]));
  if (wanted.size!==round.length) throw Error('Duplicate question');
  signal.throwIfAborted();
  const response = await fetch(new URL('./places/'+id+'.json',import.meta.url),{signal});
  const pack = await readPage(response,signal);
  signal.throwIfAborted();
  if (pack?.v!==1 || pack.id!==id || !Array.isArray(pack.rows) || !pack.rows.length ||
      pack.rows.length>200) throw Error('Invalid place pack');
  const found = new Map();
  for (const row of pack.rows) {
    if (!Array.isArray(row) || row.length!==7) throw Error('Invalid map entry');
    const [city,source,ref,ko,en,x,z] = row;
    if (![city,ref,ko,en].every(label) || !sources.has(source) || !city.startsWith(province.ko+' ') ||
        !/[가-힣]/.test(ko) || /[가-힣]/.test(en) ||
        !Number.isSafeInteger(x) || !Number.isSafeInteger(z) ||
        x < -250000 || x > 470000 || z < -180000 || z > 530000) throw Error('Invalid location');
    const key = JSON.stringify([city,source,ref]);
    const card = wanted.get(key);
    if (!card) continue;
    if (card.cityId!==city || card.source!==source || found.has(key)) throw Error('Ambiguous entry');
    found.set(key,{city,ko,en,x,z});
  }
  return round.map(card=>found.get(card.key)).filter(Boolean);
}
