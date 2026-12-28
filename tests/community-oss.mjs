// Verification tests for Open-Source Governance Skeleton, 1-File Contribution Pipeline, Safety Lints & Map URL Scaffolding
import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { reviewPlace } from '../scripts/lib/place-review.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  validateContribution,
  loadAllContributions,
  compileCommunityRegistry,
  scaffoldContribution,
  parseExternalMapInput,
} from '../scripts/contrib.mjs';
import { fixAiPunct, hasAiPunct, AI_PUNCT_NAMES } from '../scripts/lib/ai-punct.mjs';
import { TEXT_EXTS, sourceDirectory } from '../scripts/lib/text-files.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rd = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');

// 1. Open-Source Governance & GitHub Issue/PR Template Integrity
{
  for (const reqFile of [
    'LICENSE',
    'LICENSE-DATA.md',
    'NOTICE',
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
  assert.match(rd('LICENSE'), /GNU AFFERO GENERAL PUBLIC LICENSE/);
  assert.match(rd('LICENSE-DATA.md'), /ODbL-1\.0/);
  assert.match(rd('LICENSE-DATA.md'), /CC-BY-SA-4\.0/);
  const pkg = JSON.parse(rd('package.json'));
  assert.equal(pkg.license, 'AGPL-3.0-or-later');
  assert.ok(pkg.scripts['contrib:new'] && pkg.scripts['contrib:build'] && pkg.scripts['contrib:check']);

  // Verify GitHub Issue Form IDs match in-game 1-click issue submission query params (region, coords, payload)
  const form = rd('.github/ISSUE_TEMPLATE/world_contribution.yml');
  for (const fieldId of ['id: region', 'id: coords', 'id: payload']) {
    assert.ok(form.includes(fieldId), `world_contribution.yml must define ${fieldId} for in-game pre-fill`);
  }
  console.log('[PASS] 1. Open-source governance files, AGPL-3.0+CC-BY-SA-4.0+ODbL split license, & GitHub Issue/PR templates verified');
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

// A map entry should not paint or label nearby buildings without local evidence.
{
  const args = {
    id: 'preview-park', name: '동네 공원', region: '서울 중구', contributor: 'park-helper',
    lat: 37.5665, lon: 126.978, category: 'park', 'place-only': true,
  };
  const park = scaffoldContribution(args);
  const compile = doc => compileCommunityRegistry([{ doc }]).registry;
  assert.equal(compile(park).places[0].cat, 'p');
  assert.deepEqual(compile(park).buildings, []);
  assert.deepEqual(compile(park).signs, []);
  const signed = compile(scaffoldContribution({ ...args, sign: '공원 정문' }));
  assert.deepEqual(signed.signs, [[park.id, park.lat, park.lon, 5, '공원 정문']]);
  assert.deepEqual(signed.buildings, []);
  assert.throws(() => scaffoldContribution({ ...args, wall: '#112233' }), /place-only/);
  assert.throws(() => scaffoldContribution({ ...args, type: 'building' }), /place-only/);
  assert.throws(() => scaffoldContribution({ ...args, type: 'zone' }), /type/);
  assert.throws(() => scaffoldContribution({ ...args, sign: 'www.example.org' }), /sign/);

  const world = {
    heroLandmarks: [{ ...park, id: 'landmark', name: '동네공원', lat: park.lat + .00359 }],
    photoSpots: [{ ...park, id: 'photo', name: '전망대', lat: park.lat + .0001 }],
    jumpSpots: [['동네공원', null, park.lon, park.lat + .00361]],
    koreaJumpSpots: [['다른 장소', park.lat + .0002, park.lon]],
  };
  const items = [
    { doc: park },
    { doc: { ...park, id: 'neighbor', name: park.name.normalize('NFD'), lon: park.lon + .0001 } },
  ];
  const review = reviewPlace({ ...park, description: '공원 안내' }, items, world, { '동네 공원': 'Local park' });
  assert.deepEqual(review.matches.map(m => m.source), ['places/neighbor.json', 'heroLandmarks/landmark', 'photoSpots/photo']);
  assert.deepEqual(review.missing, ['서울 중구', '공원 안내']);
  world.jumpSpots[0][3] = park.lat;
  world.koreaJumpSpots[0][1] = park.lat;
  assert.deepEqual(reviewPlace(park, [], world, {}).matches.map(m => m.source),
    ['jumpSpots', 'heroLandmarks/landmark', 'koreaJumpSpots', 'photoSpots/photo']);

  // Use an existing ID and --force in a disposable fixture, never in the checkout.
  const tmp = fs.mkdtempSync(path.join(tmpdir(), 'place-preview-'));
  try {
    for (const file of ['scripts/contrib.mjs', 'scripts/lib/ai-punct.mjs', 'scripts/lib/place-review.mjs', 'src/districts.js', 'src/search/map-pin.js']) {
      fs.mkdirSync(path.dirname(path.join(tmp, file)), { recursive: true });
      fs.copyFileSync(path.join(ROOT, file), path.join(tmp, file));
    }
    const write = (file, data) => {
      fs.mkdirSync(path.dirname(path.join(tmp, file)), { recursive: true });
      fs.writeFileSync(path.join(tmp, file), JSON.stringify(data));
    };
    write('public/data/world-static.json', world);
    write('public/i18n/en.json', {});
    const target = 'contributions/places/preview-park.json';
    write(target, park);
    const cli = (...flags) => spawnSync(process.execPath, [
      'scripts/contrib.mjs', 'new', '--id', park.id, '--name', '동네공원', '--region', park.region,
      '--lat', String(park.lat), '--lon', String(park.lon), '--place-only', ...flags,
    ], { cwd: tmp, encoding: 'utf8' });
    const center = 'https://map.naver.com/p/?c=14132242.10,4506360.50,16';
    for (const params of ['lat=35.1796&lng=129.0756', 'lng=129.0756&lat=35.1796']) {
      assert.deepEqual(parseExternalMapInput(center + '&' + params), { lat: 35.1796, lon: 129.0756 });
    }
    assert.equal(parseExternalMapInput(center + '&lat=35.1'), null);
    assert.equal(parseExternalMapInput(center + '&lat=35.6762&lng=139.6503').oob, true);
    const linked = cli('--dry-run', '--url', 'https://www.google.com/maps/place/Busan/@37.5665,126.978,14z/data=!8m2!3d35.1796!4d129.0756');
    assert.equal(linked.status, 0, linked.stderr);
    const { lat, lon } = JSON.parse(linked.stdout);
    assert.deepEqual([lat, lon], [35.1796, 129.0756]);
    const preview = cli('--dry-run', '--force');
    assert.equal(preview.status, 0, preview.stderr);
    assert.equal(JSON.parse(preview.stdout).name, '동네공원');
    assert.match(preview.stderr, /heroLandmarks\/landmark/);
    assert.match(preview.stderr, /public\/i18n\/en.json/);
    assert.equal(fs.readFileSync(path.join(tmp, target), 'utf8'), JSON.stringify(park));
    assert.notEqual(cli().status, 0);
    assert.notEqual(cli('--force', '--dry-run=true').status, 0);
    assert.notEqual(cli('--force', '--sign').status, 0);
    assert.equal(fs.readFileSync(path.join(tmp, target), 'utf8'), JSON.stringify(park));
    assert.equal(cli('--force').status, 0);
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(tmp, target))), JSON.parse(preview.stdout));
    write('contributions/buildings/preview-park.json', {});
    assert.match(cli('--force').stderr, /ID already used/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log('[PASS] Place preview, nearby names, translations and safe writes');
}

// 5. Repository-Wide No-AI-Punctuation Regression Guard (U+00B7 middle dot, U+2014 em dash, U+2013 en dash)
{
  const offenders = [];

  function walk(dir) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        if (sourceDirectory(ROOT, dir, ent.name)) walk(full);
      } else if (ent.isFile() && (TEXT_EXTS.has(path.extname(ent.name).toLowerCase()) || ent.name === 'LICENSE' || ent.name === 'NOTICE')) {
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

// 6. AI Reuse, Human-Confirmation Citation Policy & Crawler Opt-Out Integrity
{
  for (const rel of [
    'AI-USE-POLICY.md',
    'NOTICE',
    'CITATION.cff',
    'llms.txt',
    'public/llms.txt',
    'public/robots.txt',
    'public/ai.txt',
    'public/.well-known/tdmrep.json',
  ]) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `Missing AI reuse / attribution file: ${rel}`);
  }
  assert.match(rd('AI-USE-POLICY.md'), /CC-BY-SA-4\.0/);
  assert.match(rd('AI-USE-POLICY.md'), /명시적 확인/);
  assert.match(rd('NOTICE'), /KO-OP/);
  assert.match(rd('llms.txt'), /AI-USE-POLICY\.md/);
  assert.match(rd('public/robots.txt'), /GPTBot/);
  assert.match(rd('public/robots.txt'), /ClaudeBot/);
  assert.match(rd('public/ai.txt'), /Disallow: \*\.glb/);
  const tdm = JSON.parse(rd('public/.well-known/tdmrep.json'));
  assert.ok(Array.isArray(tdm) && tdm[0]['tdm-reservation'] === 1, 'tdmrep.json must declare tdm-reservation: 1');
  const html = rd('index.html');
  assert.match(html, /name="robots"\s+content="noai, noimageai"/);
  assert.match(html, /name="tdm-reservation"\s+content="1"/);
  const hdr = rd('public/_headers');
  assert.match(hdr, /X-Robots-Tag:\s*noai, noimageai/);
  assert.match(hdr, /TDM-Reservation:\s*1/);
  console.log('[PASS] 6. AI reuse, human-confirmation citation policy, NOTICE, robots.txt, ai.txt & W3C TDM reservation verified');
}

console.log('=== ALL OPEN-SOURCE COMMUNITY PIPELINE TESTS PASSED ===');
