// Verification tests for Open-Source Governance Skeleton, 1-File Contribution Pipeline, Safety Lints & Map URL Scaffolding
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  validateContribution,
  loadAllContributions,
  compileCommunityRegistry,
  scaffoldContribution,
} from '../scripts/contrib.mjs';
import { fixAiPunct, hasAiPunct, AI_PUNCT_NAMES } from '../scripts/lib/ai-punct.mjs';
import { TEXT_EXTS, SKIP_DIRS } from '../scripts/lib/text-files.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rd = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');

// 1. Open-Source Governance & GitHub Issue/PR Template Integrity
{
  for (const reqFile of [
    'LICENSE',
    'CONTRIBUTING.md',
    'CODE_OF_CONDUCT.md',
    'SECURITY.md',
    'docs/OPEN-SOURCE-ROADMAP.md',
    'contributions/README.md',
    '.github/PULL_REQUEST_TEMPLATE.md',
    '.github/ISSUE_TEMPLATE/config.yml',
    '.github/ISSUE_TEMPLATE/world_contribution.yml',
    '.github/ISSUE_TEMPLATE/zone_landmark.yml',
    '.github/ISSUE_TEMPLATE/bug_report.yml',
    '.github/ISSUE_TEMPLATE/feature_request.yml',
  ]) {
    assert.ok(fs.existsSync(path.join(ROOT, reqFile)), `Missing open-source governance file: ${reqFile}`);
  }
  assert.match(rd('LICENSE'), /MIT License/);
  assert.match(rd('LICENSE'), /ODbL-1\.0/);
  const pkg = JSON.parse(rd('package.json'));
  assert.equal(pkg.license, 'MIT');
  assert.ok(pkg.scripts['contrib:new'] && pkg.scripts['contrib:build'] && pkg.scripts['contrib:check']);

  // Verify GitHub Issue Form IDs match in-game 1-click issue submission query params (region, coords, payload)
  const form = rd('.github/ISSUE_TEMPLATE/world_contribution.yml');
  for (const fieldId of ['id: region', 'id: coords', 'id: payload']) {
    assert.ok(form.includes(fieldId), `world_contribution.yml must define ${fieldId} for in-game pre-fill`);
  }
  console.log('[PASS] 1. Open-source governance files, MIT+ODbL split license, & GitHub Issue/PR templates verified');
}

// 2. Drop-in Contributions Directory Sync & Compilation
{
  const { items, errors } = loadAllContributions();
  assert.deepEqual(errors, [], `Unexpected contribution validation errors: ${errors.join('; ')}`);
  assert.ok(items.length >= 9, `Expected >= 9 starter community contributions, got ${items.length}`);

  const zIdx = JSON.parse(rd('public/zones/index.json'));
  const baseZones = (zIdx.zones || []).filter(z => !z.contributor);
  const { registry } = compileCommunityRegistry(items, baseZones.length);
  const onDisk = JSON.parse(rd('public/data/community.json'));
  assert.deepEqual(onDisk, registry, 'public/data/community.json must stay in exact sync with contributions/**');
  assert.ok(onDisk.places.some(p => p.id === 'daejeon-sungsimdang' && p.sign === '성심당 본점'));
  assert.ok(onDisk.buildings.some(b => b.id === 'incheon-songdo-posco' && b.style === 'glass'));
  console.log(`[PASS] 2. ${items.length} drop-in community contributions compiled & synced with public/data/community.json`);
}

// 3. Validator Guardrails (Privacy, Overseas Bounds, Color/Style, GLB Budget, License)
{
  const validBase = {
    type: 'place',
    id: 'test-valid-spot',
    name: '테스트 동네 명소',
    region: '서울 마포구 합정동',
    category: 'local',
    lat: 37.5496,
    lon: 126.9138,
    sign: '합정 북카페',
    building: { r: 18, wall: '#b85d43', style: 'brick', detail: ['crown', 'band'] },
    contributor: 'oss-tester',
    license: 'CC0-1.0',
  };
  assert.deepEqual(validateContribution(validBase), []);

  // Reject overseas coordinates (Tokyo)
  assert.ok(validateContribution({ ...validBase, lat: 35.6762, lon: 139.6503 }).some(e => /Republic of Korea/.test(e)));
  // Reject phone number in 3D sign (privacy guardrail)
  assert.ok(validateContribution({ ...validBase, sign: '문의 010-1234-5678' }).some(e => /privacy|2\.\.16/.test(e)));
  assert.ok(validateContribution({ ...validBase, sign: '02-345-6789' }).some(e => /privacy/.test(e)));
  // Reject URL in description
  assert.ok(validateContribution({ ...validBase, description: '광고 https://spam.example.com' }).some(e => /phone\/email\/URLs/.test(e)));
  // Reject invalid hex color or cladding style
  assert.ok(validateContribution({ ...validBase, building: { wall: 'yellow', style: 'neon' } }).length >= 2);
  // Reject proprietary / unknown license
  assert.ok(validateContribution({ ...validBase, license: 'PROPRIETARY' }).some(e => /license/.test(e)));
  // Reject missing GLB in custom zone
  assert.ok(validateContribution({
    type: 'zone',
    id: 'missing-glb-zone',
    name: '누락 모델 테스트',
    region: '대전 유성구',
    origin: [127.3604, 36.3721],
    files: ['nonexistent.glb'],
    contributor: 'oss-tester',
    license: 'CC0-1.0',
  }).some(e => /GLB missing/.test(e)));
  // Reject middle dot (U+00B7) anywhere in contribution fields
  assert.ok(validateContribution({ ...validBase, name: '중간점\u00b7금지' }).some(e => /comma/.test(e)));
  // Reject em dash (U+2014) and en dash (U+2013) too
  assert.ok(validateContribution({ ...validBase, name: '줄표\u2014금지' }).some(e => /comma/.test(e)));
  assert.ok(validateContribution({ ...validBase, name: '반줄표\u2013금지' }).some(e => /comma/.test(e)));
  console.log('[PASS] 3. Validator guardrails block overseas coords, phone/URL leaks, bad colors, middle dots, & missing GLBs');
}

// 4. CLI Scaffolder from KakaoMap / Naver Map URLs & Auto-Region Detection
{
  const kakaoDoc = scaffoldContribution({
    type: 'place',
    id: 'daegu-kimkwangseok',
    name: '대구 김광석길',
    url: 'https://map.kakao.com/link/map/김광석길,35.8601,128.6062',
    wall: '#C46243',
    style: 'brick',
    sign: '김광석길',
    contributor: '@daegu-maker',
  });
  assert.equal(kakaoDoc.lat, 35.8601);
  assert.equal(kakaoDoc.lon, 128.6062);
  assert.match(kakaoDoc.region, /대구/);
  assert.equal(kakaoDoc.contributor, 'daegu-maker');
  assert.equal(kakaoDoc.building.wall, '#c46243');

  const seoulDoc = scaffoldContribution({
    type: 'building',
    id: 'gwanak-sample-tower',
    name: '관악 샘플 빌딩',
    url: 'https://map.naver.com/p/?c=14132242.10,4506360.50,16,0,0,0,dh',
    wall: '#e6b83a',
    style: 'panel',
    contributor: 'seoul-maker',
  });
  assert.equal(seoulDoc.region, '서울 관악구');
  console.log('[PASS] 4. Map URL scaffolder parses KakaoMap & Naver EPSG:3857 URLs and auto-detects Seoul/regional districts');
}

// 5. Repository-Wide No-AI-Punctuation Regression Guard (U+00B7 middle dot, U+2014 em dash, U+2013 en dash)
{
  const offenders = [];

  function walk(dir) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        if (!SKIP_DIRS.has(ent.name)) walk(full);
      } else if (ent.isFile() && (TEXT_EXTS.has(path.extname(ent.name).toLowerCase()) || ent.name === 'LICENSE')) {
        const txt = fs.readFileSync(full, 'utf8');
        if (hasAiPunct(txt)) offenders.push(path.relative(ROOT, full));
      }
    }
  }
  walk(ROOT);
  assert.deepEqual(offenders, [], `Found forbidden ${AI_PUNCT_NAMES} in: ${offenders.slice(0, 10).join(', ')} (run node scripts/strip-middle-dot.mjs)`);
  // The fixer turns each case into natural punctuation and never touches code outside the dash.
  assert.equal(fixAiPunct('서울 \u2014 부산'), '서울, 부산');
  assert.equal(fixAiPunct('3\u20135층'), '3~5층');
  assert.equal(fixAiPunct("pb: '\u2014'"), "pb: '-'");
  assert.equal(fixAiPunct('지하철\u00b7버스'), '지하철,버스');
  assert.equal(fixAiPunct('const [x,,z] = p; // a \u2014 b'), 'const [x,,z] = p; // a, b');
  console.log(`[PASS] 5. Zero ${AI_PUNCT_NAMES} characters across all repository text files`);
}

console.log('=== ALL OPEN-SOURCE COMMUNITY PIPELINE TESTS PASSED ===');
