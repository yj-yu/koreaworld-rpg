import assert from 'node:assert/strict';

// Called from reading-smoke after closing the ordinary library search.
// Simulate the game's movement boundary, retaining the real modal,
// provincial downloads, translation, storage and handoff code.
export async function playDelivery(page, locale, checkpoint) {
  const en = locale === 'en';
  const dialog = page.locator('#reading-directory');
  const panel = dialog.locator('.relay-panel');
  const click = (ko, english) => dialog.getByRole('button', {
    name: en ? english : ko, exact:true
  }).click();
  const enter = async () => {
    await page.evaluate(() => window.reopen());
    await click('책 배달','Book delivery');
    await panel.locator('h2').waitFor();
  };
  async function layout() {
    assert.ok(await dialog.evaluate(d=>d.scrollWidth <= d.clientWidth + 1));
    if (en) assert.doesNotMatch(await panel.innerText(), /[가-힣]/);
  }
  await page.evaluate(async () => {
    const {openReadingDirectory} = await import('/journey/reading-directory.js');
    const position = { x:30157, z:140168 };
    const saved = { cities: { test:9 } };
    const cd = { core: { saved, cityAt:()=>({id:'대전'}) } };
    const options = {
      position,
      mark(x,z) { window.targetPin = {x,z}; },
      travel(x,z) { Object.assign(position,{x,z}); }
    };
    window.reopen = () => openReadingDirectory(options,cd);
  });
  await enter();
  await layout();
  checkpoint("signup");
  await panel.locator('select').nth(1).selectOption('festival');
  await click('경로 연습','Practice route');
  await panel.locator('.relay-map').waitFor();
  assert.equal(await panel.locator('.relay-map text').count(),5);
  await layout();
  await click('인계 추가','Add handoff');
  await click('인계 되돌리기','Undo handoff');
  await click('최단 거리로 채우기','Finish by distance');
  await click('비교 경로로 지정','Pin for comparison');
  await click('연습 초기화','Clear draft');
  await click('최소 인계로 채우기','Finish by handoffs');
  await click('비교 경로 불러오기','Restore alternative');
  await layout();
  assert.equal(await page.evaluate(()=>localStorage.getItem('koreaCityStamps')),null);
  checkpoint('practice');
  await click('이 계획 적용','Use this plan');
  const desk = panel.locator('.relay-stop button');
  const next = panel.locator('article').first().locator('.md-actions button');
  await desk.click();
  const readSave = () => page.evaluate(()=>JSON.parse(localStorage.getItem('koreaCityStamps')));
  const first = await readSave();
  assert.deepEqual(first.cities,{test:9});
  assert.equal(first.libraryRelay.active.run.log.length,1);
  assert.ok(first.libraryRelay.active.plan.log.length>1);
  assert.equal(first.libraryRelay.records.length,0);
  await next.first().click();
  await dialog.waitFor({state:'detached'});
  assert.ok(await page.evaluate(()=>Number.isFinite(window.targetPin.x)));
  await enter();
  assert.deepEqual(await readSave(),first);
  await click('운송 중단','Stop delivery');
  await click('운송 유지','Keep this trip');
  assert.deepEqual(await readSave(),first);
  for (let i=0; i<20; i++) {
    await layout();
    if (!(await readSave()).libraryRelay.active) break;
    if (await desk.count() && await desk.isEnabled()) {
      await desk.click();
      assert.equal(await panel.locator('[role=alert]').innerText(),'');
    } else {
      await next.last().click();
      await dialog.waitFor({state:'detached'});
      await enter();
    }
  }
  const finished = (await readSave()).libraryRelay;
  assert.equal(finished.active,null);
  assert.equal(finished.records.length,1);
  checkpoint('finish');
  await click('운송 복기','Review delivery');
  await panel.locator('.relay-map').waitFor();
  await layout();
  await click('순서대로 복기','Step through route');
  await click('다음','Next');
  assert.equal(await panel.locator('select').inputValue(),'1');
  await click('이전','Previous');
  await click('복기 종료','Exit review');
  assert.deepEqual((await readSave()).libraryRelay,finished);
  checkpoint('review');
  await click('전시 배치하기','Arrange exhibit');
  await panel.locator('.shelf-row').waitFor();
  await layout();
  const spines = panel.locator('.book-spine');
  assert.equal(await spines.count(),7);
  for (let i=0; i<7 && await panel.locator('.shelf-note').count(); i++) {
    await click('힌트','Hint');
    const hint = await panel.locator('.relay-note:visible').last().innerText();
    const place = Number(hint.match(/[1-7]/)[0]);
    await spines.nth(place-1).click();
  }
  assert.equal(await panel.locator('.shelf-note').count(),0);
  checkpoint('exhibit');
  const shelf = (await readSave()).libraryRelay.records[0].shelf;
  assert.equal(shelf.length,7);
  await page.keyboard.press('Escape');
  await dialog.waitFor({state:'detached'});
  await enter();
  await panel.locator('details summary').last().click();
  await click('전시 다시 보기','Revisit exhibit');
  await panel.locator('.shelf-row').waitFor();
  assert.equal(await panel.locator('.shelf-note').count(),0);
  assert.equal((await spines.allTextContents()).join(''),[...shelf].map(id=>'ABCDEFG'[id]).join(''));
  await click('운송으로 돌아가기','Return to deliveries');
  await click('독자가 쓴 이야기','Readers’ anthology');
  const volumes = panel.locator('article button');
  await volumes.first().waitFor();
  assert.equal(await volumes.count(),15);
  await volumes.nth(1).click();
  assert.equal(await panel.locator('.md-bar small').innerText(),en ? 'Gangwon' : '강원');
  await click('전체 작품','All stories');
  await volumes.first().click();
  assert.equal(await panel.locator('.md-bar small').innerText(),en ? 'Daejeon' : '대전');
  assert.equal(await panel.locator('article button').count(),3);
  await panel.locator('article button').first().click();
  assert.equal(await panel.locator('select').nth(1).inputValue(),'exchange');
  await panel.locator('select').nth(1).selectOption('collection');
  await click('희귀본 보호 운송','Rare book delivery');
  await layout();
  await panel.locator('article button').first().click();
  await click('연습 되돌리기','Undo trial');
  await click('안전한 경로 채우기','Complete safe plan');
  await layout();
  assert.deepEqual((await readSave()).libraryRelay.records.length,1);
  await click('보호 계획 적용','Use protected plan');
  const plan = (await readSave()).libraryRelay.active.plan;
  for (const [at,take] of plan.log) {
    if (!(await desk.count()) || !(await desk.isEnabled())) {
      await next.last().click();
      await dialog.waitFor({state:'detached'});
      await enter();
    }
    await desk.click();
    const save = (await readSave()).libraryRelay;
    const record = save.active || save.records[0];
    assert.deepEqual(record.run.log.at(-1),[at,take]);
  }
  assert.equal((await readSave()).libraryRelay.active,null);
  await panel.getByText(en ? 'All books protected' : '모든 책 보호 성공',{exact:true}).click();
  await layout();
  await click('다음 운송 고르기','Pick another shift');
  const theater = async ()=>{
    await click('전국 순회 종이극장','Traveling paper theater');
    await panel.locator('.paper-collection').first().waitFor();
    assert.equal(await panel.locator('.paper-prop').count(),15);
    await layout();
  };
  await theater();
  await panel.locator('article button').first().click();
  await panel.locator('.paper-assignment button').nth(1).click();
  await panel.locator('select').first().waitFor();
  assert.equal(await panel.locator('.md-bar small').innerText(),en ? 'Gangwon' : '강원');
  assert.equal(await panel.locator('select').nth(1).inputValue(),'collection');
  assert.equal((await readSave()).libraryRelay.active,null);
  await click('도서관 목록으로','Back to directory');
  await dialog.locator('form').waitFor();
  await page.keyboard.press('Escape');
  await dialog.waitFor({state:'detached'});
  // The isolated page now represents a returning player with three
  // contributor letters. Exercise the stage save independently of travel.
  await page.evaluate(()=>{
    const data = JSON.parse(localStorage.getItem('koreaCityStamps'));
    Object.assign(data.libraryRelay.editions,{
      '강원':{found:2,edited:0},'대전':{found:15,edited:0},'제주':{found:1,edited:0}
    });
    localStorage.setItem('koreaCityStamps',JSON.stringify(data));
  });
  await enter();
  await theater();
  await panel.locator('article button').first().click();
  await layout();
  const turns = panel.locator('.paper-track button');
  assert.equal(await turns.count(),6);
  await click('힌트','Hint');
  await turns.nth(2).click();
  assert.equal((await readSave()).libraryRelay.stages.sky,'070');
  await page.keyboard.press('Escape');
  await dialog.waitFor({state:'detached'});
  await enter();
  await theater();
  await panel.locator('article button').first().click();
  await turns.nth(2).click();
  assert.equal((await readSave()).libraryRelay.stages.sky,'060');
  await click('막 올리기','Raise the curtain');
  for (let beat=0;beat<8;beat++) await click('다음','Next');
  assert.equal(await panel.locator('.paper-scene .paper-prop').count(),3);
  await layout();
  await page.keyboard.press('Escape');
  await dialog.waitFor({state:'detached'});
  // The two Daejeon deliveries plus the remaining contributor letters
  // above should give access to four binding jobs, but no finished books.
  await enter();
  await click('손제본 공방','Bookbinding studio');
  const volume = en ? 'Read the district collection' : '권역 문고 읽기';
  assert.equal(await panel.getByRole('button',{name:volume}).count(),0);
  const bind = panel.getByRole('button',{name:en ? 'Bind book' : '책 제본하기',exact:true});
  await bind.first().waitFor();
  assert.equal(await bind.count(),4);
  const beforeBinding = await readSave();
  for (const [index,cuts] of ['1213','41423','1424352','152463513'].entries()) {
    await bind.first().click();
    const sheets = panel.locator('.press-sheet');
    assert.equal(await sheets.count(),index+3);
    for (const n of cuts) await sheets.nth(Number(n)-1).click();
    await panel.locator('.press-cover').waitFor();
    await layout();
    await click('공방 책장','Studio catalogue');
  }
  const afterBinding = await readSave();
  for (const field of ['records','editions','stages','active'])
    assert.deepEqual(afterBinding.libraryRelay[field],beforeBinding.libraryRelay[field]);
  await click('권역 문고 읽기','Read the district collection');
  const titles = new Set();
  for (let i=0;i<4;i++) {
    if (i) await click('다음 권','Next book');
    titles.add(await panel.locator('.press-cover h3').innerText());
    await layout();
  }
  assert.equal(titles.size,4);
  await click('앞 권','Previous book');
  await click('다음 권','Next book');
  await click('문고 닫기','Close collection');
  await click('독자 엽서첩','Readers’ postcards');
  const cards = panel.getByRole('button',{name:en ? 'Restore picture' : '그림 복원하기',exact:true});
  await cards.nth(1).click();
  assert.equal(await panel.locator('.ink-cell').count(),64);
  await layout();
  await click('엽서첩으로','Back to album');
  await panel.locator('select').selectOption('제주');
  assert.equal(await cards.count(),0);
  await click('제본 공방으로','Back to studio');
  assert.equal(await panel.locator('select').inputValue(),'제주');
  assert.equal(await bind.count(),1);
  assert.equal(await panel.getByRole('button',{name:volume}).count(),0);
  assert.deepEqual(await readSave(),afterBinding);
  await page.keyboard.press('Escape');
  await dialog.waitFor({state:'detached'});
  // The Daejeon show is ready. The first postcard is still missing.
  await enter();
  const mail = ()=>click('분실 소포 추리 수첩','Lost parcel mysteries');
  const firstCase = ()=>panel.locator('.mail-case button').first().click();
  await mail();
  await firstCase();
  await layout();
  await click('대전 첫 엽서 복원','Daejeon / Restore first card');
  const ink = panel.locator('.ink-cell');
  await ink.first().waitFor();
  for (let i=0;i<36 && await ink.count();i++) {
    await click('단서 보기','Get clue');
    await click('단서 적용','Apply clue');
  }
  await click('엽서첩으로','Back to album');
  await click('사건으로 돌아가기','Back to case');
  await click('도착 기록 작성','Fill in register');
  const inputs = panel.locator('.mail-pair select');
  assert.equal(await inputs.count(),6);
  await inputs.first().selectOption('0');
  await click('추론 확인','Check reasoning');
  assert.equal(await panel.locator('.mail-conflict').count(),1);
  await click('첫 충돌 칸 비우기','Clear first conflict');
  await click('추론 확인','Check reasoning');
  await click('이 칸 채우기','Use this deduction');
  assert.equal((await readSave()).libraryRelay.mail.drafts.sky,'2.....');
  await page.keyboard.press('Escape');
  await dialog.waitFor({state:'detached'});
  await enter();
  await mail();
  await firstCase();
  await click('도착 기록 작성','Fill in register');
  assert.equal(await inputs.first().inputValue(),'2');
  await inputs.nth(2).selectOption('2');
  assert.equal(await inputs.first().inputValue(),'-1');
  await click('한 수 취소','Undo entry');
  assert.equal(await inputs.first().inputValue(),'2');
  for (let i=0;i<5;i++) {
    await click('추론 확인','Check reasoning');
    await click('이 칸 채우기','Use this deduction');
  }
  assert.equal((await readSave()).libraryRelay.mail.drafts.sky,'210102');
  await panel.locator('.mail-banner h3').waitFor();
  await layout();
  assert.deepEqual((await readSave()).libraryRelay.records,afterBinding.libraryRelay.records);
  await page.keyboard.press('Escape');
  await dialog.waitFor({state:'detached'});
  // A returning company can open the larger register directly. Seed the
  // four other shows on this disposable page, then solve the mail car.
  const preserved = await readSave();
  await page.evaluate(async()=>{
    const {investigations} = await import('/journey/library-relay/parcels.js');
    const {postcards} = await import('/journey/library-relay/postcards.js');
    const {pressOrder} = await import('/journey/library-relay/press.js');
    const {direction,stage,shift} = await import('/journey/library-relay/theater.js');
    const slot = JSON.parse(localStorage.getItem('koreaCityStamps'));
    const book = slot.libraryRelay;
    const answers = {tide:'120201',gate:'021120',echo:'201012',bus:'102210'};
    for (const chapter of investigations.slice(1)) {
      const {show,id} = chapter;
      for (const [key] of show.acts) book.editions[key]={found:15,edited:0};
      const [region,mode] = show.acts[0];
      const job = pressOrder(region,mode);
      let log = '';
      while (!job.inspect(log).done) log+=job.hint(log).depth;
      book.bindings.books[region] = {[mode]:{log,best:log}};
      const puzzle = postcards[region][0].puzzle;
      let board = puzzle.blank;
      while (!puzzle.inspect(board).done) board=puzzle.apply(board);
      book.cards.boards[region] = [board,null];
      let offsets = [0,0,0];
      while (!stage(show,offsets).complete) {
        const {actor,delta} = direction(show,offsets);
        offsets=shift(offsets,actor,delta);
      }
      book.stages[id] = offsets.join('');
      book.mail.drafts[id] = answers[id];
    }
    localStorage.setItem('koreaCityStamps',JSON.stringify(slot));
  });
  await enter();
  await mail();
  await click('밤 열차의 마지막 우편차','The last mail car');
  await click('도착 기록 작성','Fill in register');
  assert.equal(await inputs.count(),10);
  await layout();
  for (const [i,digit] of [...'2410330241'].entries()) {
    const index = 2*(i%5)+Number(i>=5);
    await inputs.nth(index).selectOption(digit);
  }
  assert.equal(await panel.locator('.mail-banner h3').innerText(),en ? 'The last venue' : '마지막 공연장');
  assert.equal((await readSave()).libraryRelay.mail.drafts.final,'2410330241');
  assert.deepEqual((await readSave()).libraryRelay.records,preserved.libraryRelay.records);
  await layout();
  await page.keyboard.press('Escape');
  await dialog.waitFor({state:'detached'});
  console.log('[PASS]',locale,'delivery, cancellation, map, return, exhibition and saved shelf');
}
