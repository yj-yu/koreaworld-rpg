// Run visual-review against the two local revisions. Use the same catalogue
// and a fixed in-game position. Only the library directory needs to boot.
export async function run({ page, side, url, capture }) {
  const origin = new URL(url).origin;
  await page.route(origin + '/relay-fixture', r => r.fulfill({contentType:'text/html', body:
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body></body>'}));
  for (const lang of ['ko', 'en']) {
    await page.goto(origin + '/relay-fixture');
    await page.addScriptTag({url: origin + '/i18n/i18n.js'});
    await page.evaluate(async en => {
      localStorage.removeItem('koreaCityStamps');
      if (en) await window.__i18n.enable();
      const {openReadingDirectory} = await import('/journey/reading-directory.js');
      const position = { x:30157, z:140168 };
      const cd = { core: { saved:{}, cityAt:()=>({id:'대전 유성구'}) } };
      const options = {position, mark(){}, travel(x,z){Object.assign(position, {x,z});}};
      window.openLibrary = () => openReadingDirectory(options, cd);
      window.openLibrary();
    }, lang === 'en');
    const selector = '#reading-directory';
    const dialog = page.locator(selector);
    await dialog.locator('article').first().waitFor();
    async function shot(name) {
      await dialog.evaluate(async el => {
        await document.fonts.ready;
        el.scrollTop = 0;
        if (el.scrollWidth > el.clientWidth + 1) throw Error('Directory overflow');
      });
      await capture(name + '-' + lang, selector);
    }
    await shot('catalog');
    if (side === 'after') {
      await dialog.locator('.relay-open').click();
      await dialog.locator('.relay-panel h2').waitFor();
    }
    const button = (ko, en) => dialog.getByRole('button', {name:lang === 'en' ? en : ko, exact:true});
    await shot('dispatch');
    if (side === 'after') {
      await button('야간 배송','Night delivery').click();
      await button('시간표에 넣기','Add to timetable').click();
      await button('다음 접수 추천','Suggest next stop').click();
    }
    await shot('night');
    if (side === 'after') {
      await button('시간표 나가기','Leave timetable').click();
      await button('희귀본 보호 운송','Rare book delivery').click();
    }
    await shot('conservation');
    if (side === 'after') {
      await button('도전 나가기','Exit challenge').click();
      await dialog.locator('.relay-panel .relay-main').click();
    }
    await shot('handoff');
    if (side === 'after') {
      await button('경로 연습', 'Practice route').click();
      await button('최단 거리로 채우기', 'Finish by distance').click();
    }
    await shot('practice');
    if (side === 'after') {
      await button('연습 나가기', 'Leave practice').click();
      for (let i = 0; i < 3; i++) {
        if (i === 1) {
          await dialog.locator('.relay-stop label').click();
          await dialog.locator('.relay-stop .relay-main').click();
        }
        await dialog.locator('.relay-stop .relay-main').click();
        if (i === 2) break;
        await dialog.locator('.relay-panel > article').first().locator('.md-actions button').last().click();
        await dialog.waitFor({state:'detached'});
        await page.evaluate(() => window.openLibrary());
        await dialog.locator('.relay-open').click();
      }
      await button('운송 복기','Review delivery').waitFor();
    }
    await shot('return');
    if (side === 'after') {
      await button('운송 복기', 'Review delivery').click();
      await button('줄일 수 있는 인계 찾기', 'Find an extra handoff').click();
    }
    await shot('review');
    if (side === 'after') {
      await button('복기 종료', 'Exit review').click();
      await button('전시 배치하기','Arrange exhibit').first().click();
      await dialog.locator('.shelf-row').waitFor();
    }
    await shot('exhibition');
    if (side === 'after') {
      await button('운송으로 돌아가기','Return to deliveries').click();
      await button('독자가 쓴 이야기','Readers’ anthology').click();
      await dialog.locator('.relay-panel article button').first().waitFor();
    }
    await shot('anthology');
    if (side === 'after') {
      await button('운송으로 돌아가기','Back to deliveries').click();
      await button('전국 순회 종이극장','Traveling paper theater').click();
      await dialog.locator('.paper-collection').first().waitFor();
    }
    await shot('theater');
    if (side === 'after') {
      await button('운송으로 돌아가기','Back to deliveries').click();
      await button('손제본 공방', 'Bookbinding studio').click();
      await button('책 제본하기','Bind book').waitFor();
    }
    await shot('studio');
    if (side === 'after') {
      await button('책 제본하기', 'Bind book').click();
      await button('힌트', 'Hint').click();
    }
    await shot('binding');
    if (side === 'after') {
      const sheet = dialog.locator('.press-sheet').first();
      await sheet.click();
      await sheet.click();
      for (let i=0;i<4;i++) {
        await button('힌트','Hint').click();
        await dialog.locator('.press-lift').last().click();
      }
      await dialog.locator('.press-cover').waitFor();
    }
    await shot('bound');
    if (side === 'after') {
      await button('뒤집기 복기','Review turns').click();
      await button('여기부터 다시 도전','Retry from this turn').waitFor();
    }
    await shot('binding-review');
    if (side === 'after') {
      await button('책으로 돌아가기','Back to book').click();
      await button('독자 엽서첩','Readers’ postcards').click();
      await button('그림 복원하기','Restore picture').waitFor();
    }
    await shot('album');
    if (side === 'after') {
      await button('그림 복원하기','Restore picture').click();
      for (let step=0;step<4;step++) {
        await button('단서 보기','Get clue').click();
        await button('단서 적용','Apply clue').click();
      }
      await button('단서 보기','Get clue').click();
    }
    await shot('postcard');
    if (side === 'after') {
      await button('단서 적용','Apply clue').click();
      for (let i=0;i<36 && await dialog.locator('.ink-cell').count();i++) {
        await button('단서 보기','Get clue').click();
        await button('단서 적용','Apply clue').click();
      }
      await dialog.locator('.ink-image').waitFor();
    }
    await shot('postmark');
    if (side === 'after') {
      await button('엽서첩으로','Back to album').click();
      await button('제본 공방으로','Back to studio').click();
      await button('공방 나가기','Leave studio').click();
      await button('분실 소포 추리 수첩','Lost parcel mysteries').click();
      await dialog.locator('.mail-case').first().waitFor();
    }
    await shot('mailroom');
    if (side === 'after') {
      await dialog.locator('.mail-case button').first().click();
    }
    await shot('clues');
    if (side === 'after') {
      await button('도착 기록 작성','Fill in register').click();
      await dialog.locator('.mail-pair select').first().selectOption('1');
    }
    await shot('register');

    // View the completed Daejeon route from a different directory.
    if (side === 'after') await button('도서관 목록으로','Back to directory').click();
    await dialog.locator('select').first().selectOption('부산');
    await dialog.locator('article').first().waitFor();
    if (side === 'after') {
      await dialog.locator('.relay-open').click();
      const archive = dialog.locator('.relay-panel details').filter({
        hasText:lang === 'en' ? 'Best routes' : '경로별 최고 기록'
      });
      await archive.locator('summary').click();
      await button('대전 경로 불러오기','Load Daejeon routes').click();
      await button('운송 복기','Review delivery').waitFor();
    }
    await dialog.evaluate(async el => {
      await document.fonts.ready;
      el.scrollTop = el.scrollHeight;
      if (el.scrollWidth > el.clientWidth + 1) throw Error('Archive overflow');
    });
    await capture('archive-' + lang, selector);
  }
}
