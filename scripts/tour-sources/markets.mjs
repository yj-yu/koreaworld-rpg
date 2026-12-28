// SEMAS nationwide traditional market table. Keep no merchant contacts.
import { writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const dir = 'raw/tour-sources';
mkdirSync(dir, { recursive: true });
const markets = new Map();
for (const province of ['강원','경상남','경상북','충청남','충청북','전라남','전남','전북','전라북','제주','세종','경기']) {
  const url = 'https://www.data.go.kr/data/15012894/standard.do?colCondition=RDNMADR&searchKeyword1=' + encodeURIComponent(province);
  const page = execFileSync('curl',
    ['-fsSL', '--retry','2',url], {encoding:'utf8',maxBuffer:5e6});
  for (const [, body] of page.matchAll(/<tr class="contentsTr">([\s\S]*?)<\/tr>/g)) {
    const row = Array.from(body.matchAll(/<td>([\s\S]*?)<\/td>/g), m => m[1].trim());
    const [raw,,address,,,lat,lon] = row;
    const name = raw.replace(/\(.*\)$/, '').trim();
    if (!address.startsWith(province) || !/^[가-힣0-9 ]+$/.test(name) || !+lat || !+lon) continue;
    markets.set(name + address, {name,address,lat:+lat,lon:+lon,kind:'market',source:'15012894',ref:row[15] + ' ' + address});
  }
  console.log(province, markets.size);
}
if (markets.size < 400) throw Error('Check nationwide market table');
writeFileSync(dir + '/markets.json', JSON.stringify([...markets.values()]));
