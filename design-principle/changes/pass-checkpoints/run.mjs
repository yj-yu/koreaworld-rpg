export async function run({page,url,side,capture}) {
  await page.goto(url);
  await page.evaluate(async()=>{
    const {connect} = await import('/journey/regional-pass/index.js');
    const session = await connect({
      saved:{},save(){},map:()=>null,toXZ:(x,z)=>[x,z],english:()=>false
    });
    session.open();
  });
  await page.getByText('지역별 도장',{exact:true}).click();
  await page.locator('input[type=search]').fill('정림사지');
  await capture('directory','dialog');
  if (side==='after') {
    await page.getByText('경유지나 여행 이름으로 찾기',{exact:true}).click();
    await page.locator('[data-choice=tourism-buyeo]').waitFor();
  }
  await capture('checkpoint','dialog');
}
