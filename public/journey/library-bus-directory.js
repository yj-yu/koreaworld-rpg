import { connections, version } from './connection-core.js';
import { openDistrictBuses } from './district-bus-directory.js';
import { districts } from './library-bus-index.js';

export function libraryRows(data,area,position,display) {
  if (data?.v!==version || data.area!==area || data.tour ||
      data.sites.some(row=>row[3]!=='library') || data.lines.some(row=>row[2]!==0)) {
    throw Error('Unexpected library service');
  }
  const rows = connections(data,area,position,display);
  rows.library = true;
  return rows;
}

export function openLibraries(options,render,back,display) {
  return openDistrictBuses(options,render,back,display,{
    id:'library-bus-directory',title:'공공도서관 가는 버스',label:'도서관 소재지',
    note:'정류장까지는 직선거리입니다. 실제 운행과 도서관 개방 여부를 확인하세요.',
    source:'data.go.kr (15013109)',districts,decode:libraryRows,
  });
}
