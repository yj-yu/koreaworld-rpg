// Serve public/ from each revision. The practice dialog can run without
// booting the 3D scene. Isolate it on the same matte on both sides.
export async function run({page, side, url, capture}) {
  await page.goto(new URL('/journey/local-quiz/packs/gw.json', url).href);
  await page.setContent('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body>');
  await page.clock.setFixedTime(new Date('2026-12-01T00:00:00Z'));
  await page.evaluate(async () => {
    const {openPractice} = await import('/journey/local-quiz/practice.js');
    openPractice({en: false, current: '강원 영월군'});
  });
  await capture('selector', 'dialog');
  const choose = async name => page.getByRole('button', {name, exact: true}).click();
  const after = side === 'after';
  if (after) {
    await choose('전국 탐방 수첩');
    await page.getByRole('heading', {name: '전국 탐방 수첩'}).waitFor();
  }
  await capture('journal', 'dialog');
  if (after) {
    await choose('강원');
    await choose('직접 코스 짜기');
    await page.getByRole('searchbox').fill('영월 지도');
    await page.getByRole('button', {name: /영월군 \/ 지도 읽기/}).click();
  }
  await capture('planner', 'dialog');
  if (after) {
    await choose('‹ 권역으로');
    await choose('지역 도전장');
  }
  await capture('challenges', 'dialog');
  if (after) {
    await choose('불 꺼진 관측소 0/3');
    await choose('남은 과제 풀기');
  }
  await capture('route', 'dialog');
  if (after) await page.getByRole('button', {name: /^탐방 시작/}).click();
  await capture('question', 'dialog');
  if (after) await page.locator('dialog section button').first().click();
  await capture('answer', 'dialog');
  if (after) {
    const next = page.getByRole('button', {name: '다음 과제', exact:true});
    for (let i = 1; i < 15 && await next.count(); i++) {
      await next.click();
      await page.locator('dialog section button').first().click();
    }
    await choose('결과 보기');
  }
  await capture('results', 'dialog');
  if (after) await choose('흩어진 탐방 일지');
  await capture('timeline', 'dialog');
  if (after) {
    await choose('방문 순서 단서');
    const gap = page.getByRole('button', {name: /^(맨 앞에|맨 뒤에|[0-9]+번과 [0-9]+번 사이)$/});
    for (let i = 0; i < 20 && await gap.count(); i++) await gap.first().click();
    await page.getByRole('heading', {name:'일지 복원 완료'}).waitFor();
  }
  await capture('restored', 'dialog');
}
