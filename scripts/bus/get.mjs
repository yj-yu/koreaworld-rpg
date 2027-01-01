#!/usr/bin/env node
// 공공데이터포털 파일 자료를 인증키 없이 받는다: node scripts/bus/get.mjs <자료 번호> [...]  → raw/bus/<번호>.csv
// 자료 번호는 https://www.data.go.kr/data/<번호>/fileData.do 의 숫자다. 이용허락범위가 '제한 없음'이 아니면 멈춘다.
// 포털이 연결을 자주 끊는다. 되풀이해 받으며, 이미 받은 파일은 건너뛴다. 여러 개를 동시에 받지 않는다.
// 경기데이터드림(data.gg.go.kr)은 자동으로 받지 않는다. 사이트가 보안 정책으로 막는다. 사람이 브라우저로 받은 파일을 raw/bus/에 넣는다
// 서울 열린데이터광장은 seoul:<OA-번호>:<infSeq>:<파일 번호>(FILE 탭의 downloadFile 숫자) → raw/bus/OA-...-<파일 번호>.zip 또는 .xlsx
// Downloads data.go.kr file datasets without an API key. The portal often drops connections: it retries, one file at a time.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { RAW } from './lib.mjs';

const B = 'https://www.data.go.kr', wait = ms => new Promise(r => setTimeout(r, ms));
async function curl(url) {
  for (let i = 0; i < 12; i++) {
    try { return execFileSync('curl', ['-sSf', '-m', '120', '-A', 'Mozilla/5.0', url], { maxBuffer: 1 << 30, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { await wait(1500 * (i + 1)); }
  }
  throw Error('연결이 계속 끊겨요. 잠시 뒤 다시 해 보세요');
}
async function seoul(id, seq, n) {
  const had = fs.readdirSync(RAW).find(f => f.startsWith(`${id}-${n}.`)); if (had) return console.log(had, '이미 있음');
  for (let i = 0; i < 8; i++) {
    let b; try { b = execFileSync('curl', ['-sSf', '-m', '300', '-A', 'Mozilla/5.0', '-e', 'https://data.seoul.go.kr/', 'https://datafile.seoul.go.kr/bigfile/iot/inf/nio_download.do?&useCache=false', '-d', `infId=${id}&infSeq=${seq}&seq=${n}`], { maxBuffer: 1 << 30, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { await wait(2000 * (i + 1)); continue; }
    if (b.length < 1000 || b[0] === 0x3c) throw Error('파일이 아니에요. infSeq를 바꿔 보세요');
    const f = `${id}-${n}.${b.includes('xl/workbook') ? 'xlsx' : b[0] === 0x50 ? 'zip' : 'csv'}`; fs.writeFileSync(path.join(RAW, f), b); return console.log(f, b.length + ' B');
  }
  throw Error('연결이 계속 끊겨요');
}
fs.mkdirSync(RAW, { recursive: true });
let bad = 0;
for (const pk of process.argv.slice(2)) {
  if (pk.includes(':')) { const [site, ...a] = pk.split(':'); try { if (site !== 'seoul') throw Error('seoul: 만 알아요'); await seoul(...a); } catch (e) { bad++; console.log(pk, '못 받음:', e.message); } continue; }
  const had = fs.readdirSync(RAW).find(f => f.startsWith(pk + '.'));
  if (had) { console.log(pk, had, '이미 있음'); continue; }
  try {
    const page = (await curl(`${B}/data/${pk}/fileData.do`)).toString('utf8'), m = /fn_fileDataDown\('\d+',\s*'([^']+)',\s*'[^']*',\s*'(\d+)'/.exec(page);
    if (!m) throw Error('파일이 없고 다른 사이트로 이어지는 자료예요');
    const j = JSON.parse((await curl(`${B}/tcs/dss/selectFileDataDownload.do?publicDataPk=${pk}&publicDataDetailPk=${m[1]}&fileDetailSn=${m[2]}`)).toString('utf8'));
    const info = j.dataSetFileDetailInfo;
    if (info.useScopeCode !== 'COEX07') throw Error('이용허락범위가 제한 없음이 아니에요: ' + info.useScopeCode + '. 라이선스를 직접 확인하세요');
    const data = await curl(`${B}/cmm/cmm/fileDownload.do?atchFileId=${j.atchFileId}&fileDetailSn=${j.fileDetailSn || 1}&insertDataPrcus=N`), f = `${pk}.${j.fileDataRegistVO?.atchFileExtsn || 'bin'}`;
    fs.writeFileSync(path.join(RAW, f), data);
    console.log(pk, f, data.length + ' B', info.dataNm);
  } catch (e) { bad++; console.log(pk, '못 받음:', e.message); }
}
process.exit(bad ? 1 : 0);
