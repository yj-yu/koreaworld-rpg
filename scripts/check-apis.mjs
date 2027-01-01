// Connectivity only. Never log request URLs, response bodies or network errors.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { buildWfsUrl } from './lib/vworld-hdmap.js';

function envWithLocalFile() {
  const env = { ...process.env };
  if (fs.existsSync('.env')) {
    for (const line of fs.readFileSync('.env', 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.+?)\s*$/);
      if (m && !env[m[1]]) env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
    }
  }
  return env;
}

function serviceKey(key) {
  // The portal issues both encoded and decoded keys.
  return encodeURIComponent(decodeURIComponent(key));
}

export async function checkApis({ roads, env, request = fetch, log = console.log }) {
  const domain = env.VWORLD_DOMAIN || 'http://localhost:5199';
  const referer = /^https?:\/\//.test(domain) ? domain : 'http://' + domain;
  const probes = roads ? [
    ['NGII A2', 'VWORLD_API_KEY',
      key => buildWfsUrl({ typename: 'links', bbox: [37.476,126.981,37.477,126.982],
        key, domain, maxFeatures: 1 }),
      data => Array.isArray(data.features) && data.type === 'FeatureCollection'],
    ['National crossings', 'DATA_GO_KR_API_KEY',
      key => 'https://api.data.go.kr/openapi/tn_pubr_public_crosswalk_api?serviceKey=' +
        serviceKey(key) + '&pageNo=1&numOfRows=1&type=json',
      data => ['00', '0000'].includes(String(data.response?.header?.resultCode))],
    ['Seoul bus ridership', 'SEOUL_OPEN_API_KEY',
      key => 'https://openapi.seoul.go.kr/' + encodeURIComponent(key) + '/json/CardBusTimeNew/1/1/202512/',
      data => data.CardBusTimeNew?.RESULT?.CODE === 'INFO-000'],
  ] : [
    ['V-World GIS건물통합정보', 'VWORLD_API_KEY',
      key => 'https://api.vworld.kr/req/data?service=data&request=GetFeature&data=LT_C_SPBD&key=' +
        encodeURIComponent(key) + '&geomFilter=BOX(126.950,37.479,126.953,37.482)&size=1&format=json',
      data => data.response?.status === 'OK'],
    ['공공데이터포털 상가정보(storeListInDong)', 'DATA_GO_KR_API_KEY',
      key => 'https://apis.data.go.kr/B553077/api/open/sdsc2/storeListInDong?serviceKey=' +
        serviceKey(key) + '&divId=signguCd&key=11620&numOfRows=1&pageNo=1&type=json',
      data => data.header?.resultCode === '00' || Array.isArray(data.body?.items)],
    ['서울 열린데이터광장', 'SEOUL_OPEN_API_KEY',
      key => 'https://openapi.seoul.go.kr/' + encodeURIComponent(key) + '/json/TbPublicWifiInfo/1/1/',
      data => data.TbPublicWifiInfo?.RESULT?.CODE === 'INFO-000'],
  ];
  const results = await Promise.all(probes.map(async ([name, keyName, url, validate]) => {
    const key = env[keyName];
    if (!key) {
      log('[MISSING] ' + name + ' (' + keyName + ')');
      return false;
    }
    let status;
    try {
      const res = await request(url(key), {
        signal: AbortSignal.timeout(15000), redirect: 'error',
        headers: keyName === 'VWORLD_API_KEY' ? { Referer: referer.replace(/\/?$/, '/') } : {},
      });
      status = res.status;
      if (res.ok && validate(await res.json())) {
        log('[OK] ' + name);
        return true;
      }
    } catch {
      // Some providers echo credentials both in errors and in ordinary HTTP 200 responses.
    }
    const reason = Number.isInteger(status) ? 'HTTP ' + status : 'request failed';
    log('[FAIL] ' + name + ' (' + keyName + ') ' + reason);
    return false;
  }));
  log('연결 확인 ' + results.filter(Boolean).length + '/' + results.length);
  return results.every(Boolean);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const ok = await checkApis({ roads: process.argv.includes('--roads'), env: envWithLocalFile() });
  if (!ok) process.exitCode = 1;
}
