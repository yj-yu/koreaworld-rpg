export async function run({page,url,side,capture}) {
  page.setDefaultTimeout(6000);
  await page.goto(url);
  await page.evaluate(async()=>{
    const {mount} = await import('/journey/regional/planner.js');
    const {progressFor} = await import('/journey/regional/progress.js');
    const root = document.createElement('main');
    document.body.append(root);
    root.style.cssText = 'width:min(340px,94vw);margin:auto;padding:12px;box-sizing:border-box;font:14px system-ui;--ink:#202431;--line:#cdd6dc;--dim:#475060;--field:#e7edf3;background:white;color:var(--ink)';
    mount(root,{active:()=>'review',current:()=>true,t:x=>x,progress:progressFor('review'),
      position:()=>({lat:33.24445,lon:126.56945}),now:()=>new Date(2026,1,28,8,15)});
  });
  await page.getByText('추천 일정 찾기',{exact:true}).click();
  await page.getByLabel('추천 일정 종류').selectOption('walk');
  await page.getByLabel('지명이나 품목').fill('올레길6');
  await capture('walk','main');
  await page.getByLabel('지명이나 품목').fill('');
  await page.getByLabel('추천 일정 종류').selectOption('cycle');
  await capture('cycle','main');
  if (side==='after') {
    await page.getByLabel('추천 일정 종류').selectOption('walk');
    await page.getByLabel('지명이나 품목').fill('올레길6');
    await page.locator('article button').first().click();
    await page.getByText(/내 일정\s+1 \/ 8/).waitFor();
  }
}
