// Explicit online repair only. Fetch public map data from this release's
// immutable source, never a URL supplied by a catalog or a running game.
import { packCityCell } from './pack-city-cell.mjs';

const revision = '@SOURCE@';
const cell = /^chunks\/c_-?\d{1,4}_-?\d{1,4}\.bin$/;
const buildings = /^data\/arch-inst\/-?\d{1,4}_-?\d{1,4}\.bin$/;
const fileLimit = 128 * 1024, totalLimit = 16 * 1024 * 1024;

export async function recoverMap(files, get = globalThis.fetch) {
  if (!/^[a-f0-9]{40}$/.test(revision) || files.length > 1024 ||
      files.some(f => !(cell.test(f.path) || buildings.test(f.path)) || f.size > fileLimit) ||
      files.reduce((n,f) => n + f.size,0) > totalLimit)
    throw Error('Finish Base game and Seoul landmarks first or use a matching kit. / 기본 파일과 서울 건물을 받은 뒤 맞는 체험판을 사용하세요.');
  const origin = 'https://raw.githubusercontent.com/yj-yu/koreaworld-rpg/' + revision + '/public/';
  const result = new Map();
  let total = 0;
  async function read(f) {
    let response;
    try {
      response = await get(origin + f.path, {
        redirect:'error', credentials:'omit', referrerPolicy:'no-referrer', signal:AbortSignal.timeout(20000)
      });
    } catch (cause) {
      throw Error('Check access to raw.githubusercontent.com. / 지도 원본에 연결할 수 없습니다. 인터넷 연결을 확인하세요.',{cause});
    }
    if (response.status !== 200 || !response.body)
      throw Error('Map unavailable / 지도 파일을 받을 수 없습니다. HTTP ' + response.status);
    const chunks = [];
    let size = 0;
    for await (const chunk of response.body) {
      size += chunk.length;
      total += chunk.length;
      if (size > fileLimit || total > totalLimit)
        throw Error('Map size limit / 지도 복구 용량을 초과했습니다.');
      chunks.push(chunk);
    }
    const raw = Buffer.concat(chunks);
    const data = cell.test(f.path) && raw.length >= 20 && raw.readUInt32LE(0) === 0x554f4553
      ? packCityCell(raw) : raw;
    result.set(f.hash,data);
  }
  console.log('Online map repair / 온라인 지도 복구 (raw.githubusercontent.com)',files.length);
  for (let i=0; i<files.length; i+=4) {
    await Promise.all(files.slice(i,i+4).map(read));
    if (result.size % 40 === 0) console.log(result.size + ' / ' + files.length);
  }
  return result;
}
