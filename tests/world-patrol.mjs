// World patrol records (tools/world-patrol): the status of a finding must come from what is attached to it,
// and evidence without sources must be refused. Runs the CLI on a temporary records folder, no browser.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { glArgs, softwareGl, nextId } from '../tools/world-patrol/scripts/agent-walk.mjs';

const out = fs.mkdtempSync(path.join(os.tmpdir(), 'world-patrol-'));
const run = (...a) => { const r = spawnSync(process.execPath, ['tools/world-patrol/scripts/agent-walk.mjs', ...a], { encoding: 'utf8', env: { ...process.env, AGENT_WALK_OUT: out, AGENT_WALK_HOME: process.cwd() } }); return { code: r.status, text: r.stdout + r.stderr, json: (() => { try { return JSON.parse(r.stdout); } catch { return null; } })() }; };
const status = id => run('show', id).json.status;
try {
  assert.equal(run('findings').json.count, 0, 'an empty records folder lists nothing and does not fail');
  assert.equal(run('stop').json.stopped, false, 'stop without a running patrol is not an error');
  assert.notEqual(run('look').code, 0, 'a walking command without a running patrol fails');

  const pose = { lat: 37.5663, lon: 126.9779, heading: 90, eye: 1.6, pitch: 0, fov: 70, tod: 'noon' };
  const finding = (id, sev) => JSON.stringify({ id, at: '2026-12-23T00:00:00.000Z', sev, cat: 'prop-overlap', title: 'test ' + id, note: '', place: 'test', pose, shot: null, video: null, world: { sha: 'abc123def', dirty: false } });
  fs.writeFileSync(path.join(out, 'findings.jsonl'), ['F001', 'F002', 'F003'].map((id, i) => finding(id, ['high', 'mid', 'low'][i])).join('\n') + '\n');
  assert.equal(status('F001'), 'open');

  const ev = (name, o) => { const f = path.join(out, name + '.json'); fs.writeFileSync(f, JSON.stringify(o)); return f; };
  const source = { url: 'https://www.openstreetmap.org/way/1', title: 'OSM way 1', shows: 'the footprint stands 2 m inside the road band', license: 'ODbL', accessed: '2026-12-23' };
  const good = { verdict: 'confirmed', confidence: 'high', summary: 'The stored road overlaps the building by two metres.', real: 'The wall stands 3 m from the kerb.', cause: 'not found', sources: [source], fix_hint: 'Move the road vertex.' };

  const bare = run('evidence', 'F001', '--file', ev('bare', { verdict: 'confirmed', summary: 'The stored road overlaps the building by two metres.', sources: [] }));
  assert.notEqual(bare.code, 0, 'a verdict without a source is refused');
  assert.equal(status('F001'), 'open', 'refused evidence changes nothing');
  assert.notEqual(run('evidence', 'F001', '--file', ev('nodate', { ...good, sources: [{ ...source, accessed: undefined }] })).code, 0, 'a source needs the date it was read');
  assert.notEqual(run('evidence', 'F001', '--file', ev('dash', { ...good, real: 'a \u2014 b' })).code, 0, 'banned punctuation is refused');

  assert.equal(run('evidence', 'F001', '--file', ev('good', good)).json.status, 'confirmed');
  assert.equal(run('evidence', 'F002', '--file', ev('blocked', { ...good, blocked: 'Which coordinate frame is right must be decided first.' })).json.status, 'needs-decision', 'a blocked finding is not handed to the fixer');
  assert.equal(run('evidence', 'F003', '--file', ev('unclear', { verdict: 'unclear', summary: 'No source shows the real place either way.', sources: [] })).json.status, 'needs-info');
  assert.equal(run('evidence', 'F001', '--file', ev('again', { ...good, confidence: 'medium' })).code, 0);
  assert.equal(run('show', 'F001').json.evidence.history.length, 1, 'attaching again keeps the earlier evidence');

  assert.notEqual(run('fix', 'F001').code, 0, 'a fix needs the before and after captures');
  assert.notEqual(run('seen', 'F001', '--gone').code, 0, 'a recheck verdict needs a capture from this commit');
  assert.notEqual(run('reopen', 'F001').code, 0, 'reopening needs a reason');

  // A fix without a PR is "fixed"; with a PR the status follows the PR state that upstream stored.
  fs.mkdirSync(path.join(out, 'fixes'));
  for (const t of ['before', 'after']) fs.writeFileSync(path.join(out, 'fixes', `F001-${t}.jpg`), 'x');
  assert.equal(run('fix', 'F001', '--summary', 'moved the road').json.status, 'fixed');
  const fx = path.join(out, 'fixes', 'F001.json'), set = o => fs.writeFileSync(fx, JSON.stringify({ ...JSON.parse(fs.readFileSync(fx, 'utf8')), pr: 'https://example.invalid/pull/1', ...o }));
  set({ prState: 'OPEN', prDraft: true }); assert.equal(status('F001'), 'pr-draft');
  set({ prState: 'OPEN', prDraft: false }); assert.equal(status('F001'), 'pr');
  set({ prState: 'CLOSED' }); assert.equal(status('F001'), 'pr-closed');
  set({ prState: 'MERGED' }); assert.equal(status('F001'), 'pr-merged');
  assert.equal(run('reopen', 'F001', '--note', 'the diagnosis no longer holds').code, 0);
  assert.equal(run('show', 'F001').json.doubted, true, 'a reopened fix is marked doubted and keeps its PR status');
  assert.equal(status('F001'), 'pr-merged');

  const site = run('site').json;
  assert.equal(site.findings, 3);
  const html = fs.readFileSync(path.join(site.dir, 'index.html'), 'utf8');
  assert.ok(html.includes('<details class="done">') && html.indexOf('case-f001') > html.indexOf('<details class="done">'), 'a merged finding sits in the processed section');
  assert.ok(html.indexOf('case-f002') < html.indexOf('<details class="done">'), 'a finding still to do stays in the main list');

  // GPU flags differ per OS, and a GPU-only patrol must notice when the renderer is software after all.
  assert.ok(glArgs('hw', 'darwin').includes('--use-angle=metal'), 'macOS asks ANGLE for Metal');
  assert.ok(glArgs('hw', 'linux').includes('--use-angle=vulkan'), 'Linux keeps Vulkan');
  assert.deepEqual(glArgs('sw', 'darwin'), glArgs('sw', 'linux'), 'the software renderer is asked for the same way everywhere');
  assert.ok(softwareGl('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (LLVM 10.0.0) (0x0000C0DE)), SwiftShader driver)'), 'SwiftShader behind Vulkan is software');
  assert.ok(!softwareGl('ANGLE (Apple, ANGLE Metal Renderer: Apple M5 Pro, Unspecified Version)'), 'a Metal renderer is a GPU');

  // Each machine numbers its own findings, so two machines that push to the same fork never share an id.
  const mixed = [{ id: 'F001' }, { id: 'F002' }, { id: 'M001' }, { id: 'FM001' }];
  assert.equal(nextId(mixed, 'F'), 'F003', 'the default series continues and ignores other prefixes');
  assert.equal(nextId(mixed, 'M'), 'M002');
  assert.equal(nextId(mixed, 'K'), 'K001', 'a new machine starts its own series');
  const asMachine = (id, ...a) => spawnSync(process.execPath, ['tools/world-patrol/scripts/agent-walk.mjs', ...a], { encoding: 'utf8', env: { ...process.env, AGENT_WALK_OUT: out, AGENT_WALK_HOME: process.cwd(), AGENT_WALK_ID: id } }).status;
  assert.equal(asMachine('m', 'findings'), 0, 'a lower-case prefix is accepted');
  assert.notEqual(asMachine('M-1', 'findings'), 0, 'a prefix that is not plain letters is refused');
  console.log('world-patrol ok: evidence checks, status from attachments and PR state, report page, GPU flags per OS, id prefix per machine');
} finally { fs.rmSync(out, { recursive: true, force: true }); }
