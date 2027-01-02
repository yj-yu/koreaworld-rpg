// Exercise the same paths shown in the quick start. A fix may cross two layers.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { check, languageIssues, exampleFiles, pathExamples, findExamples, suggest, needsGuideCheck } from '../scripts/game-skills.mjs';

// A pointer to a focused check must name the exact path, even in a group of tests.
for (const [path, test] of [
  ['src/landmarks/merge-glb.js', 'landmark-merge.mjs'],
  ['src/landmarks/index.js', 'landmark-merge.mjs'],
  ['src/zero-hitch.js', 'zero-hitch-skip.mjs'],
  ['public/ui/messages.js', 'ui:verify'],
  ['public\\mobile\\mobile.js', 'mobile-gestures.mjs'],
  ['public/app-ext/first-files.js', 'first-files-return.mjs'],
  ['public/carjack/carjack.js', 'carjack-parked.mjs'],
  ['./public/caves/walk.js', 'caves-build.mjs'],
  [fileURLToPath(new URL('./visit-namsangol.mjs', import.meta.url)), 'visit-namsangol.mjs'],
]) {
  const matches = pathExamples([path, path]);
  assert.ok(matches.some(hit => hit.text.includes(test)), path);
  assert.deepEqual(matches, pathExamples([path]));
  for (const hit of matches)
    assert.equal(hit.text, readFileSync(new URL('../' + hit.file, import.meta.url), 'utf8').split(/\r?\n/)[hit.line - 1].trim());
}
assert.deepEqual(pathExamples(['public/mobile/mobile.js.old', 'tests/*', '../tests/caves-build.mjs']), []);

// Find the checks from the symptom before there is a branch diff.
const rails = findExamples('난간'.normalize('NFD'));
const firstRail = rails.find(hit => hit.file.endsWith('koop-collision/SKILL.md'));
assert.ok(firstRail?.example);
assert.ok(findExamples('동굴 난간').some(hit => hit.file === firstRail.file && hit.text.includes('node tests/caves-build.mjs')));
for (const report of ['자동차 지붕', 'car roof']) {
  const [step] = findExamples(report);
  assert.ok(step?.file === firstRail.file && step.text.includes('node tests/carjack-parked.mjs'), report);
}
assert.equal(firstRail.text, readFileSync(new URL('../' + firstRail.file, import.meta.url), 'utf8').split(/\r?\n/)[firstRail.line - 1].trim());
assert.ok(findExamples('WEBGL').some(hit => hit.file.includes('koop-webgl-performance')));
assert.ok(findExamples('sTuTtEr').some(hit => hit.file.includes('koop-webgl-performance')));
assert.ok(findExamples('모바일').some(hit => hit.text.includes('node tests/activity-phone.mjs')));
// A new agent may have a whole report, including particles, before any file paths.
const play = findExamples('액티비티 할때 재미가 안오른다'.normalize('NFD'));
assert.ok(play[0]?.file.includes('koop-playtest') && play[0].text.includes('visit-namsangol.mjs'));
const cave = findExamples('난간이나 환선굴 등 물체 위에 못올라가더라');
assert.ok(cave[0]?.file.includes('koop-collision') && cave[0].text.includes('caves-build.mjs'));
assert.equal(cave[0].text, readFileSync(new URL('../' + cave[0].file, import.meta.url), 'utf8').split(/\r?\n/)[cave[0].line - 1].trim());
assert.ok(findExamples('I cannot jump onto the cave rails')[0]?.file.includes('koop-collision'));
assert.equal(firstRail.matched, undefined, 'an exact match takes precedence');
assert.deepEqual(findExamples('난간 난간을'), [], 'repeated clues count once');

// Same destination, different failures. The first answer must lead to
// the reproduction, even when another skill also mentions the destination.
for (const [skill, test, ko, en] of [
  ['playtest', 'activity-phone', '환선굴 입구에서 E를 눌러도 안내가 안 떠요', 'At Hwanseon Cave I see no entrance prompt'],
  ['playtest', 'places.mjs', '장소가 겹치면 안내가 사라져요', 'One broken place hides nearby prompts'],
  ['visit-state', 'visit-day-sales', '환선굴에서 입장권이 사라져 돈을 두 번 냈어요', 'Hwanseon ticket payment happened twice'],
  ['visit-state', 'places.mjs', '이태원 램프 배달 수고비가 사라져요', 'The lamp delivery fee is missing after a retry'],
  ['visit-state', 'hands-contact.mjs', '손에 든 새 물건이 사라져요', 'The new item disappears from the hands'],
  ['visit-state', 'places.mjs', '이태원 사방치기 중 시민을 바꾸면 끌려가요', 'Changing players during Itaewon hopscotch pulls the next player back'],
  ['collision', 'caves-build', '환선굴에서 점프하면 난간 아래로 떨어져요', 'I slid off a railing inside Hwanseon Cave'],
  ['traffic', 'riot-bus.mjs --crossings', '기동대 버스가 교차로에서 우회만 반복해요', 'The riot bus keeps taking detours at a crossing'],
  ['traffic', 'emergency-bypass.mjs', '구급차가 길이 막혀요', 'An ambulance gets stuck at a roadblock'],
  ['traffic', 'bullet-taxi.mjs', '택시가 다른 차와 겹쳐요', 'Taxi clips through another car'],
  ['traffic', 'traffic-device-scale.mjs', '검사할 때마다 도로의 차가 줄어들어요', 'Traffic density drops during a test'],
  ['visit-state', 'arrival-cancel', '택시 취소했는데 요금이 빠져요', 'My wallet was charged for a cancelled taxi'],
  ['playtest', 'activity-phone', '낚시로 오른 재미가 저장이 안 돼요', 'The HUD showed fun after fishing but I lost it on reload'],
  ['game-input', 'ui:verify -- --vp sport', '가로모드에서 버튼이 가려짐', 'Bus buttons overlap Punch in landscape'],
  ['playtest', 'activity-phone', '버스 대기 중 가이드 건너뛰기가 안 눌려요', 'The guide skips the first bus tap'],
  ['game-input', 'ui:verify', '가로 화면에서 버스 단추가 주먹과 겹쳐요', 'Bus buttons overlap Punch in landscape'],
  ['game-input', 'mobile-gestures', '휴대폰에서 손가락을 떼면 카메라가 돌아요', 'Phone camera flips when I lift the other finger'],
  ['north-scenes', 'check_places.py', '평양에서 검색한 위치에 건물이 안 보여요', 'Pyongyang search pin is on the wrong building'],
  ['scene-lifetime', 'landmark-merge.mjs', '코엑스 재방문', 'Coex vanishes when I come back'],
  ['scene-lifetime', 'landmark-merge.mjs', '공유 버퍼가 비었어요', 'dispose shared geometry'],
  ['scene-lifetime', 'zero-hitch-skip.mjs', '건물을 떠나도 셰이더 준비가 계속되면', 'left during shader warmup'],
  ['webgl-performance', 'webgpu-hooks.mjs --target --frames', 'WebGPU 유리 반사', 'WebGPU hooks for glass reflections'],
  ['webgl-performance', 'webgpu-hooks.mjs --target --models', 'WebGPU 그림자', 'WebGPU shadows'],
  ['webgl-performance', 'npm run smoke', '평양으로 돌아오면 로딩이 멈춰요', 'Pyongyang mobile loading hangs on return'],
]) {
  for (const report of [ko, en]) {
    const [first] = findExamples(report);
    assert.equal(first?.file, '.claude/skills/koop-' + skill + '/SKILL.md', report);
    assert.ok(first.example && first.text.includes(test), report + ' -> ' + first.text);
  }
}
// Separate a blocked pickup from contact during a paid ride.
for (const [step, ...reports] of [
  ['pickup blocked', '택시가 안 와요', '택시가 막힘', 'The taxi is stuck in traffic'],
  ['longest contact', '택시가 겹쳐요', '택시 타면 차가 겹쳐', '택시를 타고 가면 다른 차가 겹쳐', 'Our taxi overlaps other cars'],
]) for (const report of reports) {
  const hit = findExamples(report)[0];
  assert.ok(hit?.text.includes('node tests/bullet-taxi.mjs') && hit.text.includes(step), report);
}
for (const unrelated of ['give me the phone number for this place', 'what time is the next train', 'What time is the taxi due',
  'company building records', 'is this a good place to buy a ticket', '게임 만들 때 쓰는 자료 추천'])
  assert.deepEqual(findExamples(unrelated), [], unrelated);

assert.ok(findExamples('building records').some(hit => hit.file.includes('real-world-reconstruction')));
for (const report of ['tests/landmark-merge.mjs:181:9', 'release the unpublished merge on cancellation during warm-up'])
  assert.ok(findExamples(report)[0]?.text.includes('node tests/landmark-merge.mjs'), report);
for (const report of ['메모리가 늘어서 모바일 로딩 중 멈춘 것 같아', '모바일로 비행 중에 메모리가 계속 올라가요'])
  assert.equal(findExamples(report)[0]?.file, '.claude/skills/koop-webgl-performance/SKILL.md', report);

// Copy a file location or one Node frame straight from a failed check.
for (const report of [
  'tests/street-tops.mjs:70', './tests/street-tops.mjs:70:43',
  'at file:///tmp/build/tests/street-tops.mjs:70:43 {',
  'at async probe (file:///C:/my%20game/tests/street-tops.mjs:4:2)',
  '2027-01-01T21:42:11.2960582Z     at file:///home/runner/work/koreaworld-rpg/koreaworld-rpg/tests/street-tops.mjs:70:43 {',
  '    at check (C:\\work\\game\\tests\\street-tops.mjs:70:43)',
]) {
  const hits = findExamples(report);
  assert.ok(hits[0]?.example && hits[0].text.includes('node tests/street-tops.mjs'), report);
  assert.ok(hits.length <= 3 && hits.every(step => step.file === firstRail.file));
}
assert.ok(findExamples('tests/visit-namsangol.mjs:60:2').some(hit =>
  hit.text.includes('node scripts/ci-tests.mjs only') && hit.text.includes('visit-namsangol.mjs')));
assert.ok(findExamples('public/caves/walk.js:11:8').some(hit => hit.text.includes('node tests/caves-build.mjs')));
const actions = findExamples('tests/nearby-actions.mjs:7:3');
for (const name of ['koop-playtest', 'koop-visit-state'])
  assert.ok(actions.some(hit => hit.file === '.claude/skills/' + name + '/SKILL.md' && hit.example));
for (const other of [
  'tests/street-tops.mjs:0:2', 'tests/street-tops.mjs:4:*', 'tests/street-tops.mjs:4:2 && echo x',
  'file:///tmp/../tests/street-tops.mjs:7:1', 'https://example.org/tests/street-tops.mjs:7:1',
  'at file:///tmp/node_modules/other/tests/street-tops.mjs:2:1', 'tests/unknown-street-tops.mjs:4:3',
]) assert.deepEqual(findExamples(other), [], other);

// Follow the name of a measured check, even if a CI runner prepends a timestamp.
// Distinguish a run with too few tiles from a draw count over budget.
for (const [test, ...reports] of [
  ['walking-bike-rail', '난간 위로 못 올라가', 'I cannot stand on a railing'],
  ['flight-waste', '2026-12-31T12:34:56.123Z [flight-waste] Gangnam: 8 MB waited for the clean up',
    'Pyongyang: only 7 tiles came in 20 s, the flight did not run', 'Gangnam: 2.14 MB a tile waits for the clean up, at most 1.8'],
  ['scene-cost', '[scene-cost] phone (low, dpr 1): draws 66/102/119/83 (ceiling 100)', 'phone draws 119 > 100',
    'desktop draws 153 > 150', '휴대폰 드로콜이 초과됐어요'],
  ['view-cull', 'at file:///tmp/game/public/props-ext/view-cull.js:35:19', 'ArrayBuffer transfer on toCells'],
]) {
  for (const report of reports) {
    const [first] = findExamples(report);
    assert.ok(first?.example && first.text.includes('node tests/' + test + '.mjs'), report + ' -> ' + first?.text);
  }
}
for (const text of ['[../flight-waste] unexpected', '[scene-cost-old] phone', 'a 2 > 1', 'phone draws 2 > *',
  'how to book a flight to Seoul', '임시로 난간 근처에서 사진 찍자'])
  assert.deepEqual(findExamples(text), [], text);

// A nightly failure names the end of a segment, not the frame that failed.
for (const report of ['보도', 'lost paving before', 'lost paving before -21.192310004124103,101.7884868437907',
  'obstructed route to 24.16,6.0375', 'discontinuity approaching -2, 4',
  'AssertionError [ERR_ASSERTION]: lost paving before 22.366,50.971']) {
  const [step] = findExamples(report);
  assert.ok(step?.file === firstRail.file && step.text.includes('node tests/bexco-exhibition-center-2.mjs'), report);
}
assert.deepEqual(findExamples('lost paving before 22.*,-1'), []);
for (const file of ['tests/helpers/civic-landmark.mjs', 'tests/bexco-exhibition-center-2.mjs',
  'tests/gwangju-science.mjs', 'tests/jeonju-nps.mjs', 'tests/bupyeong-arts-center.mjs'])
  assert.deepEqual(suggest([file]), ['koop-collision'], file);
assert.deepEqual(suggest(['tests/market-jungbu.mjs', 'tests/bupyeong-arts-center.mjs']),
  ['koop-visit-state', 'koop-collision']);
assert.deepEqual(suggest(['tests/helpers/landmark-meshes.mjs', 'tests/unknown-civic-landmark.mjs']), []);
for (const [ko, en, test] of [
  ['제기차기', 'jegi kicking', 'jegi-kicking.mjs'],
  ['물수제비', 'stone skipping', 'stone-skipping.mjs'],
  ['연날리기', 'kite flying', 'kite-flying.mjs'],
  ['윷놀이', 'yut nori', 'yut-nori.mjs'],
]) {
  for (const name of [ko, en]) assert.ok(findExamples(name).some(h => h.text.includes(test)), name);
}
assert.deepEqual(findExamples('can you help with this'), []);
assert.deepEqual(findExamples('난간.* 환선굴'), []);
assert.deepEqual(findExamples('  '), []);
assert.deepEqual(findExamples('.*[never-match]'), []);
for (const file of ['.agents/skills/koop', 'AGENTS.md', 'CLAUDE.md', 'docs/GAME-SKILLS.md', 'package.json', 'scripts/game-skills.mjs', '.claude/skills/koop-playtest/SKILL.md'])
  assert.equal(needsGuideCheck(['src/main.js', file], () => true), true);
// Present files model an ordinary edit, even in a sparse checkout.
assert.equal(needsGuideCheck(['src/walking.js', 'docs/unrelated.md'], () => true), false);
const moved = ['tests/activity-phone.mjs', 'tests/activity-gestures.mjs'];
assert.equal(needsGuideCheck(moved, file => file === moved[1]), true);

assert.deepEqual(suggest(['src/walking.js']), ['koop-playtest', 'koop-collision']);
assert.deepEqual(suggest([fileURLToPath(new URL('../src/walking.js', import.meta.url))]), ['koop-playtest', 'koop-collision']);
assert.deepEqual(suggest(['public/interact/loose.js', 'public/interact/loose.js']), ['koop-playtest', 'koop-collision']);
assert.deepEqual(suggest(['.\\src\\streamer.js']), ['koop-collision', 'koop-webgl-performance']);
for (const file of ['public/traffic-ext/bypass.js', 'public/traffic-ext/rush.js', 'tests/bullet-taxi.mjs', 'tests/riot-bus.mjs'])
  assert.deepEqual(suggest([file]), ['koop-traffic'], file);
assert.ok(pathExamples(['public/traffic-ext/bypass.js']).some(hit => hit.text.includes('node tests/riot-bus.mjs --crossings')));
// The benchmark appears in both skills. No special case for its name in the router.
assert.deepEqual(suggest(['scripts/bench-street-decks.mjs']), ['koop-collision', 'koop-webgl-performance']);
for (const test of ['visit-ikseon-pay.mjs', 'visit-namsangol.mjs'])
  assert.deepEqual(suggest(['tests/' + test]), ['koop-playtest']);
assert.deepEqual(suggest(['src/ui/exploration.css']), ['koop-playtest']);
for (const file of ['public/caves/walk.js', 'public/caves/trail.js', 'tests/caves-build.mjs'])
  assert.deepEqual(suggest([file]), ['koop-collision']);
assert.deepEqual(suggest(['tests/activity-phone.mjs']), ['koop-playtest', 'koop-collision', 'koop-game-input']);
for (const report of ['도장대 위에 못 올라가', '한복 걸이 위에 못 올라가'])
  assert.ok(findExamples(report)[0]?.text.includes('node tests/journey-visit.mjs'), report);
assert.ok(findExamples('드론쇼 안내판')[0]?.text.includes('node tests/visit-east.mjs'));
for (const report of ['수리취떡', '단오제 천막', '월영교 선착장'])
  assert.ok(findExamples(report)[0]?.text.includes('node tests/visit-east2.mjs'), report);
assert.deepEqual(suggest(['public/visit/east/danoje/index.js']), ['koop-playtest', 'koop-visit-state', 'koop-collision']);
assert.deepEqual(suggest(['public/journey/visit/props.js']), ['koop-playtest', 'koop-collision']);
assert.deepEqual(suggest(['public/journey/visit/stones.js']), ['koop-playtest', 'koop-visit-state', 'koop-collision']);
assert.deepEqual(suggest(['public/journey/visit/core.js']), ['koop-playtest']);
assert.deepEqual(suggest(['public/caves/room.js']), ['koop-playtest', 'koop-visit-state', 'koop-collision']);
assert.deepEqual(suggest(['tests/nearby-actions.mjs']), ['koop-playtest', 'koop-visit-state']);
assert.deepEqual(suggest(['public/lib/visitor.js']), ['koop-visit-state']);
assert.deepEqual(suggest(['public/visit/kit.js']), ['koop-playtest', 'koop-visit-state']);
// Building a visit can add surfaces even when it never calls the place kit's K.solid.
for (const path of ['public/visit/west/gyeongam/build.js', 'public/visit/west/kit/stage.js', 'public/visit/market-table.js']) {
  assert.deepEqual(suggest([path]), ['koop-playtest', 'koop-collision']);
  assert.deepEqual(suggest(['public/visit/kit.js', path]), ['koop-playtest', 'koop-visit-state', 'koop-collision']);
}
assert.deepEqual(suggest(['public/visit/west/gyeongam/rules.js']), ['koop-playtest']);
for (const query of ['경암동 철길', 'Gyeongam rails'])
  assert.ok(findExamples(query).some(h => h.file === firstRail.file && h.text.includes('node tests/visit-west-gyeongam.mjs')), query);
// These files import the helper without being named in any skill.
assert.deepEqual(suggest(['tests/market-jungbu.mjs']), ['koop-visit-state']);
assert.deepEqual(suggest(['tests/neungdong-houses.mjs']), ['koop-visit-state']);
assert.deepEqual(suggest(['public/sights/nonexistent.js', 'tests/harbour-body-tickets.mjs']), []);
// Give a new place the same guidance as the existing examples, without a directory-wide match.
assert.deepEqual(suggest(['public/places/haebangchon-market.js']), ['koop-playtest', 'koop-visit-state']);
assert.deepEqual(suggest(['public/places/haebangchon-stairs.js']), ['koop-collision']);
assert.deepEqual(suggest(['public/places/bongeunsa-yard.js']), ['koop-playtest', 'koop-visit-state', 'koop-collision']);
assert.deepEqual(suggest(['public/places/haebangchon-art.js', 'public/places/nonexistent.js']), []);
assert.deepEqual(suggest(['public/places/haebangchon-stairs.js', 'public/places/haebangchon-market.js']),
  ['koop-playtest', 'koop-visit-state', 'koop-collision']);
for (const phrase of ['재미가 안 오른다', '재미가 안오른다', '재미가안오른다', '게임 재미 안올라요', '홍대 미끄럼틀 재미가 안 올라요', '홍대 인형뽑기', 'Hongdae claw machine']) {
  const [first] = findExamples(phrase);
  assert.ok(first?.file.includes('koop-playtest') && first.text.includes('places.mjs'), phrase);
}

assert.deepEqual(suggest(['scripts/boot-smoke.mjs']), ['koop-webgl-performance']);
assert.deepEqual(suggest(['scripts/bench-stream-commits.mjs']), ['koop-webgl-performance']);
assert.deepEqual(exampleFiles('node tests/new-motion.mjs --quick'), ['tests/new-motion.mjs']);
assert.deepEqual(exampleFiles('node --expose-gc scripts/north/profile-tiers.mjs'), ['scripts/north/profile-tiers.mjs']);
assert.deepEqual(exampleFiles('node --expose-gc ../outside.mjs'), []);
assert.deepEqual(exampleFiles('node --eval scripts/north/profile-tiers.mjs'), []);
assert.deepEqual(suggest(['scripts/north/profile-tiers.mjs']), ['koop-webgl-performance', 'koop-north-scenes']);
assert.deepEqual(exampleFiles('node scripts/ci-tests.mjs only floor.mjs top.mjs'), ['tests/floor.mjs', 'tests/top.mjs']);
for (const text of ['public/../outside.js', 'src/*.js', 'node ../outside.mjs', 'node tests/../outside.mjs', 'node tests/*.mjs', 'node scripts/ci-tests.mjs only ok.mjs ../else.mjs', 'node https://example.org/test.mjs', 'npm run smoke'])
  assert.deepEqual(exampleFiles(text), []);
for (const path of ['scripts/lib/park-props/furniture.mjs', 'tests/promote-local-assets.mjs'])
  assert.deepEqual(suggest([path]), ['koop-collision']);
for (const file of ['public/mobile/mobile.js', 'public/mobile/drive.js', 'src/mobile-touch.css',
  'tests/mobile-gestures.mjs', 'public/pad/pad.js', 'tests/gamepad.mjs'])
  assert.deepEqual(suggest([file]), ['koop-game-input']);
for (const clue of ['모바일 비행 중 두 손가락', 'camera jump while two fingers'])
  assert.ok(findExamples(clue)[0].file.includes('/koop-game-input/'), clue);
for (const [test, ...reports] of [
  ['caves-build', '물체 위에 못 올라가는데 환선굴 난간에서 그래', '환선굴뿐만 아니라 난간이랑 물체들도'],
  ['activity-entrances', '액티비티 상호작용 아직 안떠'],
  ['mobile-gestures', '버튼 누르고 손 떼도 계속 가속함', '손 떼도 계속 가속', 'boost stays on after release'],
  ['street-tops', '물체 위에 못 올라가', '다른 물체들도 고체 판정 적용해서 위에 올라갈 수 있게', 'cannot jump onto street furniture'],
  ['phone-memory', '휴대폰 메모리', '휴대폰메모리', 'mobile memory'],
]) {
  for (const report of reports) {
    const first = findExamples(report)[0];
    assert.ok(first?.text.includes('node tests/' + test + '.mjs'), report + ' -> ' + first?.text);
  }
}
assert.deepEqual(suggest(['public/models/roof.glb']), ['korea-game-media']);
assert.deepEqual(suggest(['data/ngii/README.md']), ['real-world-reconstruction']);
assert.deepEqual(suggest(['src/landmarks/merge-glb.js']), ['koop-scene-lifetime', 'real-world-reconstruction']);
assert.deepEqual(suggest(['tests/landmark-merge.mjs']), ['koop-scene-lifetime']);
assert.ok(!suggest(['src/landmarks/merge-glb.js.old']).includes('koop-scene-lifetime'));
assert.deepEqual(suggest(['src/landmarks/palace-grounds.js']), ['koop-collision', 'real-world-reconstruction']);
for (const file of ['src/arrival.js', 'tests/landmark-raised-collision.mjs', 'scripts/regional-landmarks/gangwon/r3-caves.json'])
  assert.deepEqual(suggest([file]), ['koop-collision']);
assert.deepEqual(suggest(['src/districts.js']), ['add-city-rpg']);
for (const file of ['public/north/atlas.bin', 'public/data/peninsula.json', 'tests/north-kiosks.mjs',
  'scripts/north/atlas.py', 'docs/NORTH_PHOTOS.md', '.claude/skills/koop-north-scenes/scripts/check_places.py'])
  assert.deepEqual(suggest([file]), ['koop-north-scenes']);
assert.deepEqual(suggest(['public/app-ext/north-world.js']), ['koop-webgl-performance', 'koop-north-scenes']);
assert.deepEqual(exampleFiles('python3 scripts/north/atlas.py'), ['scripts/north/atlas.py']);
for (const text of ['python3 scripts/../outside.py', 'python3 -c exit()', 'python3 scripts/*.py', 'python3 /tmp/test.py'])
  assert.deepEqual(exampleFiles(text), []);
assert.deepEqual(suggest(['docs/unrelated.md']), []);
// A renamed test may still exist under both names. Catch a stale translation.
const walkCommand = '`node tests/walking-bike-rail.mjs`', caveCommand = '`node tests/caves-build.mjs`';
const pair = (ko, en) => ['## 한국어', ko, '## English', en, '## 검사 선택 / Choose checks', '`npm run smoke`'].join('\n');
assert.deepEqual(languageIssues(pair(walkCommand + ' ' + caveCommand, caveCommand + '\n### Rails\n' + walkCommand)), []);
assert.deepEqual(languageIssues(pair('검사표 참고', 'See the table.')), []);
assert.equal(languageIssues(pair('`BOOT_TRACE=1 npm run smoke`', '`npm run smoke`')).length, 2);
const drift = languageIssues(pair(walkCommand, caveCommand));
assert.equal(drift.length, 2);
assert.ok(drift.some(s => s.includes('English') && s.includes('walking-bike-rail.mjs')));
assert.ok(drift.some(s => s.includes('한국어') && s.includes('caves-build.mjs')));
assert.match(languageIssues(pair(walkCommand, ''))[0], /English/);
assert.match(languageIssues('## English\n' + walkCommand)[0], /한국어/);
assert.deepEqual(suggest(['tests/flight-waste.mjs']), ['koop-webgl-performance']);
assert.deepEqual(check(), []);
console.log('Game skill routes, links and commands OK');
