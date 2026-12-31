// Exercise the local source checkout in a disposable Chromium page. Keep
// only first-party source paths, phase labels and distinct function counts.
// No script text, URL parameters, player values or call arguments are saved.
import { reviewed,sampleStorageNames } from './storage-index.mjs';
import { journalPrefixes } from './world/travel-records.mjs';
import { assetPath } from './asset-index.mjs';
const known=new Set(['startup','appearance','walk','drive','flight','citizens','interiors','night',
  'busan','jeju','seoul','metro','jobs','purchase','phone','places','map','search','residents',
  'border','pyongyang','venues','districts','heritage','return']);

export function gamePath(origin,address) {
  if (!address) return;
  let url;
  try { url=new URL(address); } catch { return; }
  if (url.origin!==origin || url.protocol!=='http:' || url.hostname!=='127.0.0.1' ||
      url.username || url.password || url.searchParams.has('raw') || url.searchParams.has('url')) return;
  const name=url.pathname.slice(1);
  if (!/^(?:[\w.-]+\/)*[\w.-]+\.m?js$/.test(name) || name.includes('..') ||
      /^(?:node_modules|out|tools|apps|tests|scripts)\//.test(name)) return;
  return /^(?:src|public)\//.test(name)?name:'public/'+name;
}

function entry(activity,path) {
  if (!activity.has(path)) activity.set(path,{phases:new Set(),spans:new Set(),requestedBy:new Set()});
  return activity.get(path);
}

// Dynamic helpers can construct an import from a file name or choose a
// language at run time. Retain the first in-game initiator when available.
// This is distinct from a static import or a call in the target module.
export function recordLoader(activity,origin,{type,request,initiator}) {
  if (initiator?.type!=='script') return;
  const file=(type==='Script'?gamePath:assetPath)(origin,request?.url);
  if (!file) return;
  const paths=[initiator.url,...(initiator.stack?.callFrames??[]).map(frame=>frame.url)];
  for(const url of paths) {
    const parent=gamePath(origin,url);
    if (!parent || file===parent) continue;
    entry(activity,file).requestedBy.add(parent);
    break;
  }
}

export function addPhase(activity,origin,phase,scripts) {
  if (!known.has(phase)) throw Error('Unknown source trace phase');
  for(const {url,functions} of scripts) {
    const path=gamePath(origin,url);
    if (!path) continue;
    for(const fn of functions) {
      // Ignore the top-level module evaluation and uncalled functions.
      // V8 reports source offsets in the dev server's transformed script.
      const r=fn.ranges[0];
      if (!r || r.count<=0 || r.startOffset<=0 || !(r.endOffset>r.startOffset)) continue;
      const row=entry(activity,path);
      row.phases.add(phase);
      row.spans.add(r.startOffset+'-'+r.endOffset);
    }
  }
}

export async function traceSession(page,url) {
  const origin=new URL(url).origin;
  if (!gamePath(origin,url+'src/main.js')) throw Error('Trace a local development page only');
  const profiler=await page.context().newCDPSession(page);
  const activity=new Map(),samples=[];
  profiler.on('Network.requestWillBeSent',event=>recordLoader(activity,origin,event));
  const delivered=new Set();
  profiler.on('Network.responseReceived',({response})=>{
    if (response.status<200 || response.status>=300) return;
    const path=assetPath(origin,response.url);
    if (path) delivered.add(path);
  });
  await profiler.send('Network.enable',{maxPostDataSize:0});
  await profiler.send('Profiler.enable');
  await profiler.send('Profiler.startPreciseCoverage',{callCount:true,detailed:false});
  return {
    activity,samples,
    async end(phase) {
      // Sampling resets the counters. An overlapping background task can
      // be present in several phases. This is evidence of activity only.
      const {result}=await profiler.send('Profiler.takePreciseCoverage');
      addPhase(activity,origin,phase,result);
      for (const file of delivered) entry(activity,file).phases.add(phase);
      delivered.clear();
      const sample=await page.evaluate(sampleStorageNames,{origin,keys:reviewed,journals:journalPrefixes});
      samples.push({phase,...sample});
    },
    async close() {
      try { await profiler.send('Profiler.stopPreciseCoverage'); }
      finally { await profiler.detach(); }
    }
  };
}
