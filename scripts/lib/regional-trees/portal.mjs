// data.go.kr downloads by the calls behind the portal's own download buttons, without a key or a sign-in.
// One request at a time. The portal drops many connections, so a request is repeated with a growing pause.
import { execFileSync } from 'node:child_process';

const HOST = 'https://www.data.go.kr', AGENT = 'Mozilla/5.0 (compatible; koop-regional-street-trees)';
const FREE = 'COEX07'; // useScopeCode of '이용허락범위 제한 없음'
const wait = ms => new Promise(r => setTimeout(r, ms));

export async function request(path, tries = 10) {
  for (let i = 0; i < tries; i++) {
    try { return execFileSync('curl', ['-sSf', '-m', '180', '-A', AGENT, HOST + path], { maxBuffer: 1 << 30, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { await wait(1500 * (i + 1)); }
  }
  throw Error(`${HOST + path.split('?')[0]}: no answer after ${tries} tries`);
}

// A file dataset. Refuses anything that is not free of restrictions or that has no file on the portal itself.
export async function portalFile(pk) {
  const page = (await request(`/data/${pk}/fileData.do`)).toString('utf8');
  const button = /fn_fileDataDown\('\d+',\s*'([^']+)',\s*'[^']*',\s*'(\d+)'/.exec(page);
  if (!button) throw Error(`${pk}: no file on the portal itself`);
  const reply = JSON.parse((await request(`/tcs/dss/selectFileDataDownload.do?publicDataPk=${pk}&publicDataDetailPk=${button[1]}&fileDetailSn=${button[2]}`)).toString('utf8'));
  const { useScopeCode, dataNm } = reply.dataSetFileDetailInfo;
  if (useScopeCode !== FREE) throw Error(`${pk}: licence ${useScopeCode} is not unrestricted`);
  const body = await request(`/cmm/cmm/fileDownload.do?atchFileId=${reply.atchFileId}&fileDetailSn=${reply.fileDetailSn || 1}&insertDataPrcus=N`);
  return { body, name: dataNm, extension: reply.fileDataRegistVO?.atchFileExtsn || 'bin' };
}
