// Run the actual public library directory with the game's position and navigation callbacks.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const root = new URL(process.argv.includes('--dist') ? '../dist/' : '../public/', import.meta.url);
const read = path => readFileSync(new URL('.' + path, root));
const { rows } = JSON.parse(read('/data/library-local/dj.json'));
const [, , x, z] = rows[0];
const origin = 'http://localhost:19443';
const browser = await chromium.launch(process.env.CHROMIUM_PATH ?
  { executablePath: process.env.CHROMIUM_PATH } :
  process.env.GITHUB_ACTIONS === 'true' && process.platform === 'linux' ? { channel: 'chrome' } : {});
try {
  for (const en of [false, true]) for (const touch of [false, true]) {
    const viewport = touch ? { width: 320, height: 640 } : { width: 1280, height: 800 };
    const page = await browser.newPage({ viewport, hasTouch: touch, isMobile: touch });
    page.setDefaultTimeout(5000);
    const errors = [], requests = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      assert.equal(url.origin, origin);
      const path = url.pathname;
      if (path === '/') return route.fulfill({ contentType: 'text/html', body:
        '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">' +
        '<script src="/i18n/i18n.js"></script><button id="open">Open</button>' });
      if (!/^\/[\w/-]+\.(?:css|js|json)$/.test(path)) return route.abort();
      requests.push(path);
      return route.fulfill({
        contentType: path.endsWith('.js') ? 'text/javascript' : path.endsWith('.css') ? 'text/css' : 'application/json',
        body: read(path)
      });
    });
    await page.goto(origin);
    await page.evaluate(async ({ en, x, z }) => {
      if (en) await window.__i18n.enable();
      const { openReadingDirectory } = await import('/journey/reading-directory.js');
      const core = { saved: {}, cityAt: () => ({ id: '대전 유성구' }) };
      const pos = { x, z };
      window.__game = { st: { pos } };
      document.querySelector('#open').onclick = () => openReadingDirectory({
        position: pos,
        mark(x, z, name) { window.marker = [x, z, name]; },
        travel(x, z, name) {
          window.destination = [x, z, name];
          Object.assign(pos, { x, z });
        }
      }, { core });
    }, { en, x, z });

    const click = target => touch ? target.tap() : target.click();
    const dialog = page.locator('#reading-directory[open]');
    const panel = dialog.locator('.relay-panel');
    const desk = panel.locator('.relay-stop');
    const handoff = desk.locator('.relay-main');
    const next = panel.locator(':scope > article').first().locator('.md-actions button');
    const journal = () => page.evaluate(() => JSON.parse(localStorage.getItem('koreaCityStamps')).libraryRelay);
    async function enter(firstVisit = false) {
      await click(page.locator('#open'));
      await dialog.locator('article').first().waitFor();
      if (firstVisit) {
        assert(!requests.some(p => p.startsWith('/journey/library-relay/') && p.endsWith('.js')));
      }
      await click(dialog.locator('.relay-open'));
      await panel.locator('h2').waitFor();
    }
    async function checkLayout() {
      assert(await dialog.evaluate(d => d.scrollWidth <= d.clientWidth + 1 &&
        d.getBoundingClientRect().width <= innerWidth), await panel.innerText());
      if (en) assert.doesNotMatch(await panel.innerText(), /[가-힣]/);
    }

    await enter(true);
    assert.match(await panel.innerText(), en ? /fictional/ : /게임 속 설정/);
    await checkLayout();
    await click(panel.getByRole('button', { name: en ? 'Start delivery' : '운송 시작', exact: true }));
    const signedUp = await journal();
    const control = (ko, english) => panel.getByRole('button', { name: en ? english : ko, exact: true });
    await click(control('경로 연습', 'Practice route'));
    await click(control('인계 추가', 'Add handoff'));
    await checkLayout();
    assert.deepEqual(await journal(), signedUp, 'practice cannot advance the saved shift');
    await click(control('인계 되돌리기', 'Undo handoff'));
    await click(control('연습 나가기', 'Leave practice'));
    assert.deepEqual(await journal(), signedUp);
    const night = control('야간 배송','Night delivery');
    assert.ok(!requests.includes('/journey/library-relay/night-board.js'));
    await click(night);
    const add = control('시간표에 넣기','Add to timetable');
    await click(add);
    await click(control('접수 되돌리기','Undo stop'));
    for (let i=0;i<3;i++) {
      await click(control('다음 접수 추천','Suggest next stop'));
      await click(add);
    }
    assert.equal(await panel.locator('.relay-night').count(),1);
    await checkLayout();
    assert.deepEqual(await journal(),signedUp);
    await click(control('이 시간표로 안내 받기','Follow this timetable'));
    assert.deepEqual((await journal()).active.plan.log,[[0,1],[1,2],[0,0]]);
    assert.deepEqual((await journal()).active.run.log,[]);
    const pickup = desk.locator('label');
    await click(pickup);
    assert(await handoff.isDisabled());
    await click(pickup);
    assert(await handoff.isEnabled());
    // Moving away after opening a counter must not put a book into the bag.
    await page.evaluate(() => { window.__game.st.pos.x += 100; });
    await click(handoff);
    await panel.locator('[role=alert]').waitFor();
    assert.deepEqual((await journal()).active.run.log, []);
    await page.evaluate(() => { window.__game.st.pos.x -= 100; });
    await click(control('현재 위치 확인', 'Refresh position'));
    await click(handoff);
    assert.deepEqual((await journal()).active.run.log, [[0, 1]]);
    await checkLayout();
    await click(next.first());
    const marker = await page.evaluate(() => window.marker);
    assert(rows.some(([name, , a, b]) => a === marker[0] && b === marker[1] && name === marker[2]));
    await enter();
    await click(next.last());
    assert.deepEqual(await page.evaluate(() => window.destination), marker);
    await enter();
    await checkLayout();
    // Deliberately separate the return and pickup at the same desk on touch.
    // The debrief should offer to replay that decision without writing a trip.
    if (touch) {
      await click(pickup);
      await click(handoff);
      assert.deepEqual((await journal()).active.run.log, [[0, 1], [1, 0]]);
    }
    await click(handoff);
    const log = touch ? [[0, 1], [1, 0], [1, 2]] : [[0, 1], [1, 2]];
    assert.deepEqual((await journal()).active.run.log, log);
    await click(next.last());
    assert.deepEqual(await page.evaluate(() => window.destination), [x, z, rows[0][0]]);
    await enter();
    await click(handoff);
    assert.equal(await panel.locator('h2').innerText(), en ? 'Back at the library' : '출발 도서관에 돌아왔어요');
    await click(night);
    await panel.locator('.relay-night').waitFor();
    await checkLayout();
    assert.equal(await add.count(),0);
    await click(control('시간표 나가기','Leave timetable'));
    await click(control('운송 복기', 'Review delivery'));
    await panel.locator('.relay-map').waitFor();
    await checkLayout();
    const completed = await journal();
    assert.equal(completed.active, null);
    assert.equal(completed.records.length, 1);
    assert.deepEqual(completed.records[0].run.log, [...log, [0, 0]]);
    const extra = control('줄일 수 있는 인계 찾기', 'Find an extra handoff');
    assert.equal(await extra.count(), touch ? 1 : 0);
    if (touch) {
      await click(extra);
      assert.match(await panel.innerText(), en ? /same distance/ : /같은 거리/);
      assert.equal(await control('수정한 계획으로 새 운송 시작', 'Start again with this plan').count(), 1);
      await checkLayout();
    } else await click(control('순서대로 복기', 'Step through route'));
    assert.equal(await panel.locator('select option').count(), log.length + 1);
    await click(control('복기 종료', 'Exit review'));
    assert.deepEqual(await journal(), completed);
    await click(dialog.locator('.md-header button'));
    await enter();
    await panel.locator('select').first().waitFor();
    assert.deepEqual(await journal(), completed);
    const studio = control('손제본 공방','Bookbinding studio');
    assert(!requests.includes('/journey/library-relay/studio.js'));
    await click(studio);
    await click(control('책 제본하기','Bind book'));
    const sheets = panel.locator('.press-sheet');
    assert.equal(await sheets.count(),3);
    await click(sheets.nth(1));
    await click(control('한 번 되돌리기','Undo turn'));
    await click(sheets.first());
    const saved = await journal();
    assert.equal(saved.bindings.books['대전'].exchange.log,'1');
    await click(dialog.locator('.md-header button'));
    await enter();
    await click(studio);
    await click(control('제본 이어하기','Continue binding'));
    await checkLayout();
    for (let i=0;i<3;i++) {
      await click(control('힌트','Hint'));
      const hinted = panel.locator('.press-lift');
      assert.ok(await hinted.count());
      await click(hinted.last());
    }
    assert.equal(await panel.locator('h2').innerText(),en ? 'Book bound' : '제본 완료');
    assert.equal(await panel.locator('.press-cover svg').count(),1);
    await checkLayout();
    assert.deepEqual((await journal()).records,completed.records);
    assert.equal((await journal()).bindings.books['대전'].exchange.best.length,4);
    assert.ok(!requests.includes('/journey/library-relay/postcards.js'));
    const album = control('독자 엽서첩','Readers’ postcards');
    const restore = control('그림 복원하기','Restore picture');
    await click(album);
    await click(restore);
    const cells = panel.locator('.ink-cell');
    assert.equal(await cells.count(),36);
    await checkLayout();
    await click(cells.first());
    await click(control('단서 보기','Get clue'));
    assert.equal(await panel.locator('.ink-focus').count(),1);
    await click(control('단서 적용','Apply clue'));
    assert.equal(await panel.locator('.ink-black').count(),0);
    await click(control('빈칸 표시','Mark empty'));
    await click(cells.first());
    await click(control('되돌리기','Undo'));
    assert.equal(await cells.first().innerText(),'');
    await click(control('다시 실행','Redo'));
    assert.equal(await cells.first().innerText(),'×');
    await click(dialog.locator('.md-header button'));
    await enter();
    await click(studio);
    await click(album);
    await click(restore);
    assert.equal(await cells.first().innerText(),'×');
    if (!touch) {
      await cells.first().focus();
      await page.keyboard.press('ArrowDown');
      assert.equal(await cells.nth(6).evaluate(b=>b===document.activeElement),true);
    }
    for (let i=0;i<36 && await cells.count();i++) {
      await click(control('단서 보기','Get clue'));
      await click(control('단서 적용','Apply clue'));
    }
    assert.equal(await panel.locator('.ink-image span').count(),36);
    await checkLayout();
    await click(control('엽서첩으로','Back to album'));
    assert.equal(await restore.count(),0);
    await click(control('엽서 읽기','Read postcard'));
    await click(control('엽서첩으로','Back to album'));
    await click(control('제본 공방으로','Back to studio'));
    await click(control('책 펼치기','Open book'));
    await click(control('다시 도전','Try again'));
    assert.equal(await sheets.count(),3);
    // A second, slower binding should leave the best edition in place.
    // Start with a correct turn, undo it by flipping again, then finish.
    await click(sheets.first());
    await click(sheets.first());
    for (let i=0;i<4;i++) {
      await click(control('힌트','Hint'));
      await click(panel.locator('.press-lift').last());
    }
    const book = async () => (await journal()).bindings.books['대전'].exchange;
    const slow = await book();
    assert.equal(slow.log.length,6);
    assert.equal(slow.best.length,4);
    await click(control('뒤집기 복기','Review turns'));
    const turn = panel.locator('select');
    assert.equal(await turn.inputValue(),'1');
    await checkLayout();
    await click(control('이전','Previous'));
    assert.equal(await turn.inputValue(),'0');
    await click(control('최단 순서에서 벗어난 첫 단계','Find first extra turn'));
    assert.deepEqual(await book(),slow);
    await click(control('여기부터 다시 도전','Retry from this turn'));
    assert.equal((await book()).log,'1');
    assert.equal((await book()).best,slow.best);
    await checkLayout();
    await click(control('공방 책장','Studio catalogue'));
    await click(control('공방 나가기','Leave studio'));
    const snapshot = await journal();
    await click(control('분실 소포 추리 수첩','Lost parcel mysteries'));
    await panel.locator('.mail-case').first().waitFor();
    assert.equal(await panel.locator('.mail-case').count(),5);
    await checkLayout();
    await click(panel.locator('.mail-case button').first());
    await checkLayout();
    await click(control('도착 기록 작성','Fill in register'));
    await checkLayout();
    await click(control('추론 확인','Check reasoning'));
    await checkLayout();
    await click(control('사건으로 돌아가기','Back to case'));
    await click(control('대전 / 분관 연결','Daejeon / Branch circuit'));
    assert.equal(await panel.locator('select').nth(1).inputValue(),'circuit');
    assert.deepEqual(await journal(),snapshot);
    // Visit another province without starting a new shift. The archive
    // fetches the original catalogue only when asked, and supports retry.
    await click(control('도서관 목록으로','Back to directory'));
    await dialog.locator('select').first().selectOption('부산');
    await dialog.locator('article').first().waitFor();
    const countCity = () => requests.filter(p=>p.endsWith('/dj.json')).length;
    const beforeArchive = countCity();
    await click(dialog.locator('.relay-open'));
    const province = panel.locator('.md-bar small');
    assert.equal(await province.innerText(),en ? 'Busan' : '부산');
    const history = panel.locator('details').filter({hasText:en ? 'Best routes' : '경로별 최고 기록'});
    await click(history.locator('summary'));
    const load = control('대전 경로 불러오기','Load Daejeon routes');
    assert.equal(countCity(),beforeArchive);
    await page.route(/\/dj\.json(?:\?.*)?$/,route=>route.fulfill({status:503,body:''}),{times:1});
    await click(load);
    await history.getByText(en ? /Try again/ : /다시 시도/).waitFor();
    assert.deepEqual(await journal(),snapshot);
    await click(load);
    await history.getByText(en ? 'Routes loaded' : '경로를 불러왔습니다').waitFor();
    assert.equal(countCity(),beforeArchive+1);
    await checkLayout();
    await click(control('운송 복기','Review delivery'));
    await panel.locator('.relay-map').waitFor();
    assert.equal(await province.innerText(),en ? 'Daejeon' : '대전');
    assert.deepEqual(await journal(),snapshot);
    if (touch) {
      await click(extra);
      await click(control('수정한 계획으로 새 운송 시작','Start again with this plan'));
      const restarted = await journal();
      assert.equal(restarted.active.region,'대전');
      assert.deepEqual(restarted.records,snapshot.records);
      assert.equal(await province.innerText(),en ? 'Daejeon' : '대전');
    } else {
      await click(control('복기 종료','Exit review'));
      assert.equal(await province.innerText(),en ? 'Busan' : '부산');
      assert.deepEqual(await journal(),snapshot);
    }
    await checkLayout();
    assert.deepEqual(errors, []);
    await page.close();
    console.log('[PASS] Library exchange, travel and return', en ? 'EN' : 'KO', viewport.width);
  }
} finally {
  await browser.close();
}
