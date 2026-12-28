#!/usr/bin/env node
// node scripts/regional-pass/browser-compare.mjs --base 047222fdd3 --root .
// Compare the same map menu and delivery controls. New packs are intentionally
// unopened. Use browser-mobile.mjs for the expanded catalogue and failure tests.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { mobile, publicAssets } from './browser-harness.mjs';

const { values } = parseArgs({options:{
  root:{type:'string',default:'.'},
  base:{type:'string',default:'047222fdd3'},
  cycles:{type:'string',default:'40'},
}});
const root = resolve(values.root);
const cycles = Number(values.cycles);
assert.ok(Number.isInteger(cycles) && cycles >= 10 && cycles <= 250);
assert.match(values.base,/^[a-f0-9]{7,40}$/);
const git = (args, input) => execFileSync('git',args,{cwd:root,input,maxBuffer:64*1024*1024});
const revision = git(['rev-parse','--verify',values.base+'^{commit}']).toString().trim();
const current = publicAssets(resolve(root,'public'));

// Cache every file used by B before timing. Fetch corresponding A files in one
// git batch, including all of city-discovery's static dependencies. No worktree
// mutations or git subprocesses during a sample. Do not fall back to B for A.
function historical(paths) {
  const wanted = [...paths].map(path => revision + ':public' + path);
  const data = git(['cat-file','--batch'],wanted.join('\n') + '\n');
  let cursor = 0;
  const sources = new Map();
  for (const path of paths) {
    const end = data.indexOf(10,cursor);
    assert.ok(end > cursor);
    const header = data.subarray(cursor,end).toString();
    cursor = end+1;
    if (header.endsWith(' missing')) continue;
    const [,type,size] = header.split(' ');
    assert.equal(type,'blob');
    const body = data.subarray(cursor,cursor+Number(size));
    cursor += Number(size)+1;
    sources.set(path,body);
  }
  assert.equal(cursor,data.length);
  return path => {
    assert.ok(sources.has(path),'No baseline module for ' + path);
    return sources.get(path);
  };
}

// All timings use native Chromium performance.now. Measure input to layout,
// excluding driver communication, compositing and the frame to remove a closed
// dialog. Also report the wall time through the separate close event.
async function cycle(count) {
  function button(dialog,label) {
    return Array.from(dialog.querySelectorAll('button')).find(b => b.textContent.startsWith(label));
  }
  async function delivery(dialog) {
    const selector = button(dialog,'오일장 배송');
    return new Promise((resolve,reject) => {
      const timer = setTimeout(() => {
        observer.disconnect();
        reject(Error('Delivery list never opened'));
      },10000);
      const observer = new MutationObserver(() => {
        const result = button(dialog,'보성 녹차');
        if (!result) return;
        clearTimeout(timer);
        observer.disconnect();
        resolve(result);
      });
      observer.observe(dialog,{subtree:true,childList:true});
      selector.click();
    });
  }
  const results = [];
  let peak = 0;
  const heap = () => { peak = Math.max(peak,performance.memory.usedJSHeapSize); };
  for (let i=0;i<count;i++) {
    if (document.querySelector('dialog')) throw Error('Dialog leak');
    const begin = performance.now();
    await passTest.open();
    const d = document.querySelector('dialog[open]');
    void d.scrollHeight;
    const menu = performance.now() - begin;
    heap();
    const start = performance.now();
    const route = await delivery(d);
    void d.scrollHeight;
    const list = performance.now() - start;
    heap();
    const selected = performance.now();
    route.click();
    void d.scrollHeight;
    const detail = performance.now()-selected;
    if (d.querySelectorAll('time').length !== 2 || !d.textContent.includes('벌교전통시장')) {
      throw Error('Wrong delivery');
    }
    heap();
    const detached = new Promise(resolve => d.addEventListener('close',resolve,{once:true}));
    const closeButton = button(d,'닫기');
    const closing = performance.now();
    closeButton.click();
    void document.body.scrollHeight;
    const close = performance.now()-closing;
    await detached;
    if (d.isConnected) throw Error('Dialog still retained in DOM');
    const elapsed = performance.now()-begin;
    heap();
    results.push({menu,list,detail,close,work:menu+list+detail+close,elapsed});
  }
  return {results,peak};
}

const round = n => Number(n.toFixed(4));
const mib = bytes => round(bytes/1048576);
const p = (list,q) => round(list.toSorted((a,b) => a-b)[Math.ceil(q*list.length)-1]);
function times(rows) {
  return Object.fromEntries(Object.keys(rows[0]).map(key => {
    const values = rows.map(r => r[key]);
    return [key,{p50:p(values,0.5),p95:p(values,0.95)}];
  }));
}

async function trial(browser,read,key) {
  const ui = await mobile(browser,read,'ko',390);
  const {context,page,heap,initial,net} = ui;
  try {
    const inspector = await context.newCDPSession(page);
    const dom = () => inspector.send('Memory.getDOMCounters');
    const cold = (await page.evaluate(cycle,1)).results[0];
    await page.evaluate(cycle,6);
    const warm = await heap(true);
    const first = await dom();
    const {results,peak} = await page.evaluate(cycle,cycles);
    const before = await heap(false);
    const start = performance.now();
    await inspector.send('HeapProfiler.collectGarbage');
    const gcWallMs = round(performance.now()-start);
    const after = await heap(false);
    const last = await dom();
    net.verify();
    assert.equal(net.bytes(),0,'optional pack requested');
    assert.equal(net.count('/journey/regional-pass/browse.js'),0,'search UI loaded on simple path');
    assert.equal(await page.locator('dialog').count(),0);
    assert.ok(peak > 0 && Number.isFinite(peak));
    const report = {
      key,coldMs:Object.fromEntries(Object.entries(cold).map(([k,v]) => [k,round(v)])),
      warmMs:times(results),
      jsMiB:{
        warmOverBoot:mib(warm-initial),
        peakOverWarm:mib(Math.max(peak,before)-warm),
        freedByGC:mib(before-after),
        retainedOverWarm:mib(after-warm),
        retainedOverBoot:mib(after-initial),
      },
      gcWallMs,
      nodeDelta:last.nodes-first.nodes,
      listenerDelta:last.jsEventListeners-first.jsEventListeners,
      moduleCount:net.requests.filter(path => path.includes('/regional-pass/')).length,
    };
    console.log(JSON.stringify(report));
    return {results,report};
  } finally {
    await context.close();
  }
}

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PACKAGE || 'playwright');
const browser = await chromium.launch({args:['--enable-precise-memory-info']});
try {
  console.log(JSON.stringify({revision,chromium:browser.version(),cycles,width:390,language:'ko'}));
  const files = new Set();
  const probe = await mobile(browser,path => {
    files.add(path);
    return current(path);
  },'ko',390);
  try {
    await probe.page.evaluate(cycle,1);
    probe.net.verify();
  } finally {
    await probe.context.close();
  }
  // Include baseline-only dependencies even when the current import graph changed.
  for (const path of git(['ls-tree','-r','--name-only',revision,'public/journey/regional-pass']).toString().trim().split('\n')) {
    if (path.endsWith('.js')) files.add(path.slice('public'.length));
  }
  const baseline = historical(files);
  const samples = {A:[],B:[]};
  for (const key of 'ABBA') {
    samples[key].push(await trial(browser,key==='A' ? baseline : current,key));
  }
  for (const [key,runs] of Object.entries(samples)) {
    const rows = runs.flatMap(r => r.results);
    const mean = field => round(runs.reduce((sum,r) => sum+r.report.jsMiB[field],0)/runs.length);
    const meanMiB = Object.fromEntries(Object.keys(runs[0].report.jsMiB).map(k => [k,mean(k)]));
    console.log(JSON.stringify({key,samples:rows.length,pooledMs:times(rows),meanMiB}));
  }
} finally {
  await browser.close();
}
