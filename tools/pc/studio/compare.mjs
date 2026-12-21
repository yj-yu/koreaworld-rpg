// Manual design-principle/visual-review.mjs scenario. Serve two local
// builds. With no studio in the earlier version the URL must return 404.
import assert from 'node:assert/strict';

export const views={pc:[1280,720,false],mobile:[390,844,true]};
export async function run({page,side,url,capture}) {
  const origin=new URL(url);
  assert.equal(origin.hostname,'127.0.0.1');
  const errors=[],unexpected=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
    if(route.request().url()===origin.href && route.request().resourceType()==='document')
      return route.continue();
    unexpected.push(route.request().url());
    return route.abort();
  });
  page.setDefaultTimeout(180000);
  const response=await page.goto(url);
  const selector='main:has(#tools):has(#stage)';
  const absent=side==='before' && response.status()===404;
  if (!absent) {
    assert.equal(response.status(),200);
    await page.locator('#stage[aria-busy=false]').waitFor();
    assert.equal(await page.locator('#jaw').inputValue(),'0');
  } else assert.equal(await page.locator(selector).count(),0);
  for (const lang of ['ko','en']) {
    if (!absent) {
      if (lang==='en') await page.locator('#locale').click();
      assert.equal(await page.locator('html').getAttribute('lang'),lang);
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    }
    await capture('studio-'+lang,selector,{allowMissing:absent});
  }
  assert.deepEqual(errors,[]);
  assert.deepEqual(unexpected,[]);
}
