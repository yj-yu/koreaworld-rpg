export async function run({page,device,side,url,capture}) {
  await page.goto(url)
  await page.evaluate(async()=>{
    const THREE = await import('/node_modules/three/build/three.module.js')
    const {createPlaces}=await import('/public/workshops-kr/places.js')
    const {clock}=await import('/public/workshops-kr/calendar.js')
    const {stateOf}=await import('/public/workshops-kr/state.js')
    const {sculpt}=await import('/public/nature/kit.js')
    const theme=await import('/public/workshops-kr/theme.js')
    const {createLive}=await import('/public/workshops-kr/live/index.js')
    const all=createPlaces(await (await fetch('/public/data/country/crafts.json')).json())
    const day=clock(11,false,Date.parse('2026-10-14T11:00:00+09:00'))
    const env={THREE,low:true,free:()=>true,H:()=>10,hour:11,dayMs:day.now}
    const scene=new THREE.Scene(),pos=new THREE.Vector3()
    let active
    window.__game={scene,st:{pos,mode:'walk'},interact:{register(p){active=p}}}
    window.__god={s:{visit:{crafts:{}}},sv(){}}
    const live=createLive(env,scene,all.all)
    let seed=42
    Math.random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
    window.enter=async(role,index,u,v)=>{
      live.close()
      const place=all.all.filter(h=>h.at.some(a=>a[0]===role))[index]
      all.near(place.x,place.z,1)
      for(const p of place.pieces) {
        p.state=stateOf(p,day)
        const out={far:sculpt(),near:sculpt(),solid(){},text(){},path(){},crown(){}}
        for(const step of theme.build({piece:p,state:p.state,moment:day},env,out)){}
      }
      const [x,z]=place.pieces.find(p=>p.role===role).spot.point(u,v)
      pos.set(x,10,z)
      live.tick([place],x,z,env,day)
      const offered=[]
      active.near(x,z,offered)
      await offered.find(a=>a.d<.01)?.run()
    }
  })
  const before=side==='before'
  const tap=async name=>{
    const b=page.getByRole('button',{name,exact:true}).first()
    if(before)return
    if(device==='mobile')await b.tap({timeout:3000});else await b.click({timeout:3000})
  }
  const open=async(role,u,v,index=0)=>{await page.evaluate(args=>window.enter(...args),[role,index,u,v]);if(await page.locator('dialog[open]').count()!==(before?0:1))throw Error(role)}
  const shot=async name=>{
    if(!before&&await page.locator('dialog[open]').evaluate(d=>d.scrollWidth>d.clientWidth))throw Error(name+' overflow')
    await capture(name,'dialog[open]',{allowMissing:before})
  }
  await open('wheel',.5,1.4)
  await shot('pottery')
  await tap('그릇 빚기')
  if(!before)await page.evaluate(()=>document.querySelectorAll('dialog[open] input').forEach((s,i)=>{s.value=[34,44,51,45][i];s.dispatchEvent(new Event('input'))}))
  await shot('shape')
  await tap('무늬 고르기');await tap('물결무늬');await shot('decorate')
  await tap('불 때기');await shot('kiln')
  if(!before){
    const nums=await page.evaluate(async()=>{const {turn,halls}=await import('/public/workshops-kr/studio/lesson.js');return [0,1,2,3].map(i=>{const t=turn(halls[0],i);return t.goal-t.start})})
    for(const n of nums)await tap('+'+n+'°C')
  }
  await shot('result');await tap('작품장에 보관');await shot('pots')
  await tap('공방으로');await tap('공예 여행');await shot('tour')
  await tap('목적지 선택');await shot('guide')
  await open('loom',0,1.35);await shot('loom');await tap('본보기 따라 짜기');await shot('weave')
  if(!before)await page.evaluate(()=>{for(const n of '00110011')document.querySelectorAll('dialog[open] section button')[Number(n)].click()})
  await tap('작품장에 보관');await shot('cloth')
  await open('sheets',0,1.05);await shot('paper');await tap('본보기 따라 만들기')
  if(!before)await page.evaluate(()=>{for(const n of [1,4,6,9,10])document.querySelectorAll('dialog[open] [aria-pressed]')[n].click()})
  await shot('cut');await tap('작품장에 보관');await shot('collection')
  await tap('공방으로');await tap('내 무늬 만들기');await shot('free')
  await open('lines',0,2);await shot('indigo');await tap('본보기 따라 만들기')
  if(!before)await page.evaluate(()=>{for(const n of [1,2,4,7,9,10])document.querySelectorAll('dialog[open] [aria-pressed]')[n].click()})
  await tap('쪽물에 담그기');await shot('dye')
  await open('culms',0,1.4,1);await shot('bamboo');await tap('채상 무늬 맞추기');await shot('bands')
  await open('forge',1.9,2.45);await shot('brass');await tap('징 1');await shot('gong')
  await open('meju',0,1.1,2);await shot('yard');await tap('장독길 한붓그리기');await shot('path')
  await open('still',0,1.35,2);await shot('gallery');await tap('그릇 카드 섞기');await tap('1 뒤집힌 카드');await shot('pairs')
}
