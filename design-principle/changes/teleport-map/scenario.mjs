export async function run({page,url,capture}) {
  page.on('pageerror',e=>console.error(e.message));
  await page.goto(url);
  await page.waitForFunction(()=>window.ready);
  await page.waitForTimeout(1000);
  await capture('nation','#bigmap');
  await page.evaluate(()=>window.gotoPoint(35.1578,129.06));
  await page.waitForTimeout(4200);
  await capture('busan','#bigmap');
  await page.evaluate(()=>window.gotoPoint(37.5273,126.9927,'seoul'));
  await page.waitForTimeout(1100);
  await capture('seoul','#bigmap');
}
