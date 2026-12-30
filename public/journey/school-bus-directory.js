import { connections, version } from './connection-core.js';
import { openDistrictBuses } from './district-bus-directory.js';
import { districts } from './school-bus-index.js';

const limit = 40960;

// The response may be compressed or streamed without a Content-Length.
// Apply the same limit as the compiler to decoded bytes before parsing.
export async function schoolRequest(url,{signal}) {
  const response = await fetch(url,{signal});
  if (!response.ok || !response.body || Number(response.headers.get('content-length'))>limit) {
    await response.body?.cancel();
    throw Error('Unexpected district response');
  }
  const reader = response.body.getReader();
  let used = 0;
  const bytes = new Uint8Array(limit);
  try {
    for (;;) {
      const {value,done} = await reader.read();
      signal.throwIfAborted();
      if (done) break;
      if (used+value.byteLength>limit) throw Error('District exceeds 40 KiB');
      bytes.set(value,used);
      used += value.byteLength;
    }
  } catch (error) {
    reader.cancel().catch(()=>{});
    throw error;
  }
  return {ok:true,json:()=>JSON.parse(new TextDecoder().decode(bytes.subarray(0,used)))};
}

export function schoolRows(data,area,position,display) {
  if (data?.v!==version || data.area!==area || data.tour!==undefined || data.airports!==undefined ||
      data.sites.some(row=>row[3]!=='school') || data.lines.some(row=>row[2]!==0) ||
      data.rows.some(([, ,back, , , ,first,last])=>first>(back?200:280) || last>(back?280:200))) {
    throw Error('Unexpected school stop service');
  }
  const rows = connections(data,area,position,display,display,{school:'학교 인근 정류장'});
  rows.school = true;
  return rows;
}

export function openSchools(options,render,back,display) {
  return openDistrictBuses(options,render,back,display,{
    id:'school-bus-directory',title:'학교 인근 정류장',label:'학교 소재지',
    note:'학교 기준점에서 직선 200m 이내의 정류장입니다. 정문 위치나 출입 가능 여부는 알 수 없습니다.',
    source:'KOIES (data.go.kr 15159184)',districts,decode:schoolRows,request:schoolRequest,
  });
}
