import assert from 'node:assert/strict';
import vm from 'node:vm';
import { facilityName } from '../public/journey/district-sites.js';
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { xz } from '../scripts/lib/korea-cells.mjs';
import { regions } from '../scripts/regional-relay/districts.mjs';
import { KINDS, SOURCE_DATES } from '../scripts/regional-access/sources.mjs';
import { shortlist } from '../scripts/regional-access/points.mjs';
import { directoryTours } from '../scripts/regional-access/district-tours.mjs';
import { districtSource, siteBlocks, publishSites } from '../scripts/regional-access/district-sites.mjs';
import { readSites, siteFile } from '../public/journey/district-sites-data.js';

const toXZ = (lat,lon) => xz(lon,lat);
const reply = data => ({ ok:true, status:200, json:async()=>data });

async function englishNames(names) {
  const dict = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url)));
  const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
  const context = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 },
    baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } },
    URL, fetch: () => win.__i18nDict });
  vm.runInContext(readFileSync(new URL('../public/i18n/i18n.js', import.meta.url), 'utf8'), context);
  await win.__i18n.enable();
  for (const name of names) {
    const text = facilityName(name,win.__i18n);
    assert(text && !/[가-힣]/.test(text),name);
    if (dict[name] && !/[가-힣]/.test(dict[name])) assert.equal(text,dict[name]);
  }
}

export async function verifySites() {
  const tours = await directoryTours();
  const source = districtSource();
  const blocks = siteBlocks(tours,source);
  const names = new Set(), labels = new Set();
  for (const [host,data] of blocks) {
    const file = siteFile(host);
    assert(!names.has(file));
    names.add(file);
    const bytes = Buffer.from(JSON.stringify(data)+'\n');
    assert(bytes.length <= 6144 && gzipSync(bytes).length <= 2048, host);
  }
  assert.equal(siteFile('강원 고성군') === siteFile('경남 고성군'),false);
  const ctl = new AbortController();
  const {signal} = ctl;
  let available = 0, stops = 0, hits = 0, links = 0, held = 0;
  for (const {host,route,positions} of tours) {
    let requests = 0;
    const original = JSON.stringify(route);
    const rows = await readSites(route,toXZ,signal,(url,options)=>{
      assert(url.pathname.endsWith('/district-sites/'+siteFile(host)));
      assert.equal(url.search+url.hash,'');
      assert.equal(options.signal,signal);
      assert.equal(options.cache,'no-cache');
      requests++;
      return reply(blocks.get(host));
    });
    assert.equal(requests,1);
    assert.equal(JSON.stringify(route),original);
    if (rows.some(row=>row[3]?.length)) available++;
    for (const [i,[name,lat,lon,places]] of rows.entries()) {
      stops++;
      labels.add(name);
      assert.deepEqual([name,lat,lon],[route.stops[i].name,...positions[i]]);
      const district = source.lookup({lat,lon});
      const region = regions.find(r=>r.id===district?.region);
      if (!region || region.name+' '+district.name!==host) {
        held++;
        assert.equal(places,null,route.id);
        continue;
      }
      const expected = shortlist({lat,lon,district:district.id},source.byDistrict.get(district.id)||[]);
      for (const [k,kind] of KINDS.entries()) {
        const actual = places.filter(p=>p[0]===k);
        assert.deepEqual(actual.map(p=>p[1]), expected.filter(p=>p.kind===kind).map(p=>p.name),name);
        assert(actual.length<=3);
      }
      if (places.length) hits++;
      links+=places.length;
      for (const p of places) labels.add(p[1]);
    }
  }
  assert(blocks.size>=153 && tours.length>=285 && stops>=898);
  assert(available>=260 && hits>=777 && links>=4609);
  await englishNames(labels);
  const sheet = readFileSync(new URL('../public/journey/district-sites.js',import.meta.url),'utf8');
  for (const k of KINDS) for (const d of SOURCE_DATES[k]) assert(sheet.includes(d),k);
  const { host,route,mode } = tours[0];
  const current = blocks.get(host);
  for (const change of [
    d=>d.host='not this district', d=>d.v=0, d=>d[mode].pop(), d=>d[mode][0][1]+=0.01,
    d=>d[mode][0][0]='renamed', d=>d[mode][0][3]=[[0,'Too far',2001,4]],
    d=>d[mode][0][3]=[[4,'Unknown',200,0]]
  ]) {
    const copy = structuredClone(current);
    change(copy);
    await assert.rejects(readSites(route,toXZ,signal,()=>reply(copy)));
  }
  await assert.rejects(readSites({...route,id:'district:../foreign'},toXZ,signal,()=>assert.fail()),/Invalid tour/);
  for (const status of [206,503]) {
    await assert.rejects(readSites(route,toXZ,signal,()=>({ok:status===206,status})),/Failed tour/);
  }
  await readSites(route,toXZ,signal,()=>reply(current));
  await assert.rejects(readSites(route,toXZ,signal,()=>({
    ok:true, status:200, async json() { ctl.abort(); return current; }
  })),/Stale tour/);
  await assert.rejects(readSites(route,toXZ,signal,()=>assert.fail()),/Invalid tour/);
  console.log('District site rules', {tours:tours.length,available,stops,hits,links,held,labels:labels.size});
  return blocks;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  publishSites(await verifySites(),true);
}
