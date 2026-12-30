// Unit tests for Spotlight '/' UX polish: Quick-Jump Showcase Chips, 1-Click Naver Map Copy Link & Modal Interactions
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

registerHooks({
  load(url, ctx, next) {
    if (url.endsWith('.css')) return { format: 'module', source: '', shortCircuit: true };
    return next(url, ctx);
  },
});

const {
  inSeoul,
  parseExternalMapInput,
  matchKorean,
  buildNaverMapUrl,
  buildKakaoMapUrl,
  QUICK_JUMPS,
  formatShareLocation,
  createSearchManager,
} = await import('../src/search/index.js');

// 1) Curated Quick-Jump Showcase Chips contract
{
  const expected = [
    ['광화문', 37.572, 126.977],
    ['강남 테헤란로', 37.499, 127.031],
    ['상암 DMC', 37.581, 126.890],
    ['노들섬', 37.518, 126.958],
    ['타워팰리스', 37.487, 127.053],
    ['창덕궁', 37.578, 126.990],
    ['북악스카이웨이', 37.597, 126.971],
    ['반포한강', 37.512, 126.998],
  ];
  assert.equal(QUICK_JUMPS.length, 8, 'Must have 8 curated showcase quick-jump chips');
  expected.forEach(([name, lat, lon], idx) => {
    const [qn, qa, qo] = QUICK_JUMPS[idx];
    assert.equal(qn, name);
    assert.ok(Math.abs(qa - lat) < 1e-6 && Math.abs(qo - lon) < 1e-6, `${name} coord mismatch: ${qa},${qo}`);
    assert.equal(inSeoul(qa, qo), true, `${name} must be inside Seoul bounds`);
  });
  console.log('[PASS] QUICK_JUMPS 8 curated showcase locations & exact Seoul coordinates');
}

// 2) formatShareLocation round-trip
{
  const shared = formatShareLocation('광화문 광장', 37.572, 126.977);
  assert.ok(shared.includes('광화문 광장'));
  assert.ok(shared.includes('37.5720,126.9770'));
  const urlMatch = shared.match(/https:\/\/map\.naver\.com\/p\/\?c=[^\s]+/);
  assert.ok(urlMatch, 'Must include Naver Map URL');
  const parsed = parseExternalMapInput(urlMatch[0]);
  assert.equal(parsed.ok, true);
  assert.ok(Math.abs(parsed.lat - 37.572) < 0.0005 && Math.abs(parsed.lon - 126.977) < 0.0005);
  console.log('[PASS] formatShareLocation generates valid Naver Map URL + WGS84 coords');
}

// 3) Lightweight DOM harness for createSearchManager (quick-jump teleport, copy link + fallback, empty-input toggle, keyboard nav)
{
  const byId = new Map();
  const makeEl = (tag, id = '') => {
    const el = {
      tagName: tag.toUpperCase(),
      id,
      className: '',
      dataset: {},
      textContent: '',
      value: '',
      hidden: false,
      href: '',
      style: { cssText: '' },
      children: [],
      append(...nodes) { this.children.push(...nodes); },
      setAttribute(key,v) { this[key]=v; },
      parentNode: null,
      _html: '',
      get innerHTML() { return this._html; },
      set innerHTML(v) { this._html = v; this.paints = (this.paints || 0) + 1; },
      focus() {},
      select() {},
      closest(sel) {
        if (sel === 'button') return this.tagName === 'BUTTON' ? this : null;
        return null;
      },
    };
    if (id) byId.set(id, el);
    return el;
  };

  const rt = makeEl('div', 'sw-srch');
  rt.dataset = { k: 'sw_test_recent', oob: '범위 밖', nom: 'https://example.invalid/?q=', f: '' };
  const inp = makeEl('input', 'sw-inp');
  const t0 = makeEl('button', 'sw-t0'); t0.dataset.t = 'a';
  const ls = makeEl('div', 'sw-list');
  const ce = makeEl('div', 'sw-cur');
  const nv = makeEl('a', 'sw-nv');
  const kk = makeEl('a', 'sw-kk');
  const wh = makeEl('div', 'where'); wh.textContent = '종로구 광화문';

  let execCopied = false;
  const origDoc = globalThis.document;
  const origNav = globalThis.navigator;
  const origLS = globalThis.localStorage;
  const origFetch = globalThis.fetch;

  const store = {};
  globalThis.localStorage = {
    getItem: k => store[k] ?? null,
    setItem: (k, v) => { store[k] = String(v); },
  };
  globalThis.fetch = async () => ({ json: async () => [] });
  globalThis.document = {
    body: makeEl('body'),
    documentElement: {lang:'ko'},
    createElement: tag=>makeEl(tag),
    getElementById: id => byId.get(id) || null,
    exitPointerLock: () => {},
    execCommand: cmd => { if (cmd === 'copy') execCopied = true; return true; },
  };

  let copiedText = '';
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { clipboard: { writeText: async txt => { copiedText = txt; } } },
  });

  try {
    const data = path => JSON.parse(readFileSync(new URL('../public/' + path, import.meta.url), 'utf8'));
    const { lat, lon, kx, kz } = data('chunks/manifest.json').origin;
    const en = data('i18n/en.json');
    const walks = data('data/world-static.json').jumpSpots
      .filter(([name]) => /해변 산책로$| 보행 거리$/.test(name))
      .map(([name, , lo, la, yaw]) => [name, (lo - lon) * kx, (lat - la) * kz, yaw]);
    globalThis.__jumpSpots = [['강변테크노마트', 10357, 3486, -1.107], ...walks];
    const manifest = { origin: { lat, lon, kx, kz }, zones: [] };
    const st = { pos: { x: 0, z: 0 } };
    const teleports = [];
    let cancelled = false;
    const toasts = [];
    const map = {}, streamer = {};
    const mgr = createSearchManager({
      manifest,
      st,
      streamer,
      teleport: async (x, z, label, lat, lon, options) => { if (cancelled) return false; teleports.push({ x, z, label, lat, lon, options }); st.pos.x = x; st.pos.z = z; },
      onToast: msg => toasts.push(msg),
      bridges: [],
      map: Object.assign(map, {
        pool: [
          { n: '서울역', s: '', c: 'l', x: -584, z: 1178 },
          { n: '왕십리역', s: '', c: 's', x: 5268, z: 555 },
          { n: '강남역', s: '2호선', c: 's', x: 4377, z: 7611 },
          { n: '광화문', s: '종로구', c: 'l', x: -97, z: -654 },
        ],
        ext: (a, o, n) => [buildNaverMapUrl(a, o), buildKakaoMapUrl(a, o, n)],
        mk: matchKorean,
      }),
    });

    // Match the English name and romanized district in either order, even
    // when the nationwide directory arrives after the first query.
    const names = async q => (await mgr.suggest(q)).map(row => row[0]);
    // Search aliases must select the existing public door, not an apron,
    // a runway, or the other terminal at Gimhae.
    const { airports } = await import('../public/airports/layout.js');
    for (const field of airports) {
      const terminals = field.terminals.filter(t => !t.big);
      if (!terminals.length) continue;
      const rows = await mgr.suggest(field.name.replace('국제','') + '터미널');
      for (const t of terminals) {
        const row = rows.find(r => r[0] === field.name + ' 여객청사 ' + t.label);
        assert.ok(row, field.code + ' ' + t.label);
        assert.deepEqual(row.slice(3,5), t.entry);
        assert.deepEqual(row[6], [t.ry,-.07]);
      }
    }
    for (const q of ['김해공항 국내선', '김해국제공항국내선터미널', '김해공항 국내선청사', 'PUS DOM',
      'Gimhae Domestic Terminal', 'PUS domestic terminal']) {
      assert.deepEqual(await names(q), ['김해국제공항 여객청사 DOM'], q);
    }
    const gimhae = airports.find(a => a.code === 'PUS');
    const intl = gimhae.terminals.find(t => t.label === 'PUS');
    for (const q of ['김해공항 국제선', '김해국제공항국제선터미널', '김해공항 국제선청사',
      'Gimhae International Terminal', 'PUS international terminal', 'PUS INTL']) {
      const rows = await mgr.suggest(q);
      assert.deepEqual(rows.map(r => r[0]), ['김해국제공항 여객청사 PUS'], q);
      assert.deepEqual(rows[0].slice(3, 5), intl.entry);
      assert.deepEqual(rows[0][6], [intl.ry, -.07]);
    }
    // Explicit challenge terms work from Seoul without replacing ordinary places.
    assert.equal((await names('명산 가야산'))[0], '가야산 칠불봉');
    assert.equal((await names('summit Gayasan'))[0], '가야산 칠불봉');
    assert(!(await names('summit Hallasan')).includes('가야산 칠불봉'));
    assert.equal(teleports.length, 0);
    const yeosu = ['순천만 자연생태관', '순천만 국가정원 동문광장', '순천만국가정원 꿈의다리'];
    assert.deepEqual(await names('RSU 여행'), yeosu);
    assert.deepEqual(await names('여수공항 여행'), yeosu);
    assert.deepEqual(await names('Yeosu Airport trip'), yeosu);
    assert.deepEqual(await names(' rsu  TRIP '), yeosu);
    assert.equal(teleports.length, 0, 'previewing a regional trail does not move the player');
    assert.deepEqual(await names('Busan Beach'), []);
    map.pool.push(
      { n: '해운대해수욕장', s: '부산광역시', en: 'Haeundae Beach', c: 'p', x: 320000, z: 120000 },
      { n: '경포해수욕장', s: '강릉시', en: 'Gyeongpo Beach', c: 'p', x: 210000, z: 40000 },
    );
    map.onExtend();
    for (const query of ['Busan Beach', 'beach  BUSAN', '부산 Beach', 'ㅂㅅ 해운대해수욕장', '해ㅇ대해수욕장 부산']) {
      assert.deepEqual(await names(query), ['해운대해수욕장'], query);
    }
    assert.deepEqual(await names('서울 Beach'), []);
    assert.deepEqual(await names('Beach'), ['경포해수욕장', '해운대해수욕장']);
    st.pos.x = 320000; st.pos.z = 120000;
    assert.deepEqual(await names('Beach'), ['해운대해수욕장', '경포해수욕장']);
    st.pos.x = 0; st.pos.z = 0;
    assert.equal(teleports.length, 0);
    assert.deepEqual(await names('종로구 광화문'), ['광화문']);

    // Open modal with empty input -> quick-jump <nav> inside #sw-list & copy button inside #sw-cur
    mgr.openModal();
    assert.equal(mgr.open, true);
    assert.ok(ls.innerHTML.startsWith('<button data-g=1>내 위치로 가기</button><nav>'), 'GPS button, then quick-jump <nav> rendered when input is empty');
    assert.equal((ls.innerHTML.match(/data-q=\d+/g) || []).length, 8, '8 quick-jump buttons rendered');
    assert.ok(ce.innerHTML.includes('<button data-q=c>링크 복사</button>'), 'Copy button (text in HTML so English mode reaches it) rendered inside #sw-cur');

    // Keep the local result when a map lookup returns a spaced variant nearby.
    // Another place with the same name across town should still be selectable.
    const lookup = globalThis.fetch;
    globalThis.fetch = async () => ({ json: async () => [0, 900].map(offset => ({
      display_name: '광화 문, ' + (offset ? '먼 곳' : '가까운 곳'),
      lat: lat + 654 / kz, lon: lon + (offset - 97) / kx,
    })) });
    try {
      inp.value = '광화문';
      inp.oninput();
      await new Promise(done => setTimeout(done, 400));
      assert.match(ls.innerHTML, /종로구/);
      assert.doesNotMatch(ls.innerHTML, /가까운 곳/);
      assert.match(ls.innerHTML, /먼 곳/);
    } finally {
      globalThis.fetch = lookup;
      inp.value = '';
      inp.oninput();
    }

    // The guide shares the country's lightweight directory. Merely browsing
    // it must not create a teleport, or let a late response replace a query.
    assert.ok(ls.innerHTML.includes('data-tour=open'));
    const directory=data('data/peninsula.json').places.map(([name,en,a,o,kind,city])=>({
      name,en,kind,sub:city?'북한 '+city:'북한',x:(o-lon)*kx,z:(lat-a)*kz,countryCode:'KP',
    }));
    const sites=directory.filter(p=>p.sub!=='북한');
    const notes=data('app-ext/north-notes.json');
    assert.deepEqual(Object.keys(notes).sort(),sites.map(p=>p.name).sort());
    for(const [k,pair]of Object.entries(notes)) {
      assert.equal(pair.length,2,k);
      assert.match(pair[0],/[가-힣]/,k);
      assert.match(pair[1],/[A-Za-z]/,k);
      assert.doesNotMatch(pair[1],/[가-힣]/,k);
    }
    let requests=0;
    const oldFetch=globalThis.fetch;
    globalThis.fetch=async(url,...args)=>{
      if(!String(url).endsWith('/north-notes.json'))return oldFetch(url,...args);
      return {ok:++requests>1,json:async()=>notes};
    };
    const tour=action=>{
      const b=makeEl('button');
      b.dataset.tour=action;
      return rt.onclick({target:b});
    };
    const count=()=>[...ls.innerHTML.matchAll(/data-i=\d+/g)].length;
    let resolve;
    map.destinations=()=>new Promise(accept=>{resolve=accept});
    const first=tour('open');
    assert.ok(ls.innerHTML.includes('불러오는 중'));
    await tour('close');
    resolve(directory);
    await first;
    assert.ok(ls.innerHTML.includes('data-tour=open'));
    map.destinations=async()=>[];
    await tour('open');
    assert.ok(ls.innerHTML.includes('다시 시도'));
    map.destinations=async()=>directory;
    await tour('open');
    assert.equal(count(),sites.length);
    assert.ok(!ls.innerHTML.includes('강남역'));
    assert.ok(ls.innerHTML.includes('개성 남대문'));
    const categories=[...ls.innerHTML.matchAll(/data-tour="(\d+)"/g)].map(r=>r[1]);
    assert.ok(categories.length>=7);
    const {lookouts,guideFor}=await import('../public/app-ext/north-guide.js');
    assert.ok(lookouts.length>=40);
    for(const name of ['조선중앙력사박물관','조선미술박물관','대동교로 들어서는 서쪽 길','옥류교 쌍등 아래','방선문 옆 담길','안심사터 돌길과 부도','운평리 6호분 서쪽 돌무지','관람대 뒤쪽 연결로','덕원수도원 연못의 작은 다리','구룡대 난간에서 본 상팔담','비발도등대로 오르는 계단','삼수 중흥사 극락전 모서리','개성 우표전시관 진열장','관산리 고인돌의 굄돌 앞','덕원신학교 뒷문과 지붕창','고려박물관의 두 석불','을밀대 계단 앞','표충비를 받친 두 귀부','만월대 제2대형계단 발굴터','발연천 무지개다리 아래'])
      assert.ok(lookouts.some(([title])=>title===name),name);
    assert.equal(new Set(lookouts.map(row=>row[0])).size,lookouts.length);
    assert.ok(categories.includes('8'));
    assert.ok(categories.includes('9'));
    const gallery=guideFor(sites,()=>0,()=>[0,0]).select(9);
    const objects=gallery.rows;
    assert.ok(objects.length>=16);
    assert.equal(new Set(objects.map(item=>item[0])).size,objects.length);
    for(const [name,title,kind,x,z] of objects){
      assert.ok(en[title],title);
      assert.ok(sites.some(p=>p.name===name && p.kind===kind && p.x===x && p.z===z),name);
    }
    // A title in the directory is only an invitation. The visitor must
    // cross first and still be in the north when they press View in 3D.
    const previous=globalThis.__game;
    try {
      let north=false;
      globalThis.__game={st:{pos:{x:1,z:2}},streamer:{korea:{north:{has:(x,z)=>north && x===1 && z===2}}}};
      const preview=()=>gallery.viewNote(objects[0],document);
      const intro=preview();
      assert.equal(intro.open,true);
      assert.equal(intro.children.some(el=>el.tagName==='BUTTON'),false);
      assert.match(intro.children.at(-1).textContent,/북한으로 이동/);
      north=true;
      const inside=preview();
      const show=inside.children.find(el=>el.tagName==='BUTTON');
      assert.equal(show.textContent,'입체 복원도 보기');
      north=false;
      await show.onclick();
      assert.match(inside.children.at(-1).textContent,/북한으로 이동/);
      assert.equal(show.disabled,false);
      assert.equal(requests,0);
    } finally {
      if(previous===undefined)delete globalThis.__game;
      else globalThis.__game=previous;
    }
    let listed=0;
    for(const c of categories.slice(1)){
      await tour(c);
      if(c==='9'){
        assert.equal(count(),objects.length);
        for(const [name,title] of objects){
          assert.ok(ls.innerHTML.includes(name),name);
          assert.ok(ls.innerHTML.includes(title),title);
        }
        continue;
      }
      if(c==='8'){
        assert.equal(count(),lookouts.length);
        for(const [title,name] of lookouts){
          assert.ok(en[title] && ls.innerHTML.includes(title),title);
          assert.ok(sites.some(p=>p.name===name),name);
          assert.ok(!sites.some(p=>p.name===title),title);
        }
        continue;
      }
      listed+=count();
      if(c==='1')for(const name of ['개성 목청전과 비각','개성 자남산 관덕정 (위치 추정)', '성천객사 방선문 (위치 추정)','곽산 능한산성 성벽 (위치 추정)', '갑산읍성 진북루 (위치 추정)','강계객주집', '명천 해칠보 민박촌 (위치 추정)','해주 오층석탑', '안주성 청천강변 내성', '장수산성 외성 남문터 (위치 추정)', '경성향교 대성전과 서무, 누문', '어랑 회문리 24개돌유적 (위치 추정)', '봉천 봉암리 1호 청자 가마터 (위치 추정)','함흥 제월루','녕변 언무루','고성 주둔리 무지개다리 (위치 추정)','원산리 도기와 청자 가마터','백마산성 현충사','라선 조산리 승전대와 승전대비','경성 정북사','해주 석빙고','동암문','대성산 장수봉 장수각','개성 발어참성 동벽','개성 내성 서남쪽 성벽','황룡산성 남문터와 남벽','정주읍성 북벽','회령 운두산성 남쪽 성벽','자안문','해주성남문','소문봉','북소문터','수양산성','청해토성','연안읍성','구월산성','창성향교','강계아사 동헌','개성 남대문','정방루','구천각','만경대고향집','만노문','청류정','애련당','전금문','괘궁정','륙승정','의주읍성 남문','시중대','귀틀집','다라니석당','유점사 종각','평산 태백산성 서문','평양성 글자 새긴 성돌','황주 월파루'])
        assert.ok(ls.innerHTML.includes(name),name);
      if(c==='2'){
        for(const name of ['묘향산 하비로암','묘향산 안심사터 부도군 (위치 추정)','원산 옛 덕원수도원 1호 교사와 연못','삼수 중흥사 극락전','원산 옛 덕원신학교 교사', '개성 고려박물관 복령미륵과 미륵사 석불입상 (위치 추정)', '개성 고려박물관 탑동 삼층탑 (위치 추정)', '개풍 신성리미륵 (위치 추정)','의주 금광사 대웅보전과 칠성각 (위치 추정)', '의주 금광사 백화전과 청운당 (위치 추정)', '의주 금광사 만세루 (위치 추정)', '광법사 당간지주와 비석 세 기','개성 광통보제선사비 (위치 추정)','령통사 경선원과 대각국사 부도','령통사 남문 당간지주','령통사 동문 대각국사비','백운산 불지암','평원 법흥사 (위치 추정)','묘향산 만수암 (위치 추정)','숭덕산 귀진사','태천 양화사','월고리 현화사 터 당간지주 (위치 추정)','묘향산 금선대와 백탑','묘향산 법왕대와 청탑','북청 광제사 대웅전과 보광루','고성 온정리 마애불입상','쌍계사','정광사','법운암','오룡사','능인암','마하연','칠골교회','학림사 터','백화암부도군','묘향산 보현사','령통사','장안사 터','묘길상','정백사원','봉수교회','장충성당','룡흥사','천주사','서운사','안국사','자혜사','안화사','박천 봉린산 심원사','수충사','화장사','강서사','안불사','양천사','패엽사','광조사지','삼불암','금장암','장연사','장수산 현암','류중리 원명사','동덕사'])
          assert.ok(ls.innerHTML.includes(name),name);
      }
      if(c==='3'){
        for (const name of ['라선 굴포리 서포항유적 (발굴 당시 모습, 위치 추정)','초산 운평리 고구려 고분군 (위치 추정)','은률 관산리 1호 고인돌 (위치 추정)', '상원 검은모루유적 (위치 추정)', '황주 침촌리 천진동 고인돌 (위치 추정)','평양 토포리 고분군','평양 내리 고분군','남포 감신총 (위치 추정)','남포 성총 (위치 추정)','평양 호남리 평지 고분군','묵산리 문래묘 (전칭)','개성 후릉','고려 문종 경릉','개성 유릉','안학동 고분군','공민왕릉','칠릉떼','명릉군','로암리 고인돌','수산리 벽화고분','진파리','약수리','룡강대총','개성 제릉','안악 1호분','안악 2호분','덕화리 고분군','배천 룡동리 고인돌','동암리 벽화고분']) assert.ok(ls.innerHTML.includes(name));
      }
      if(c==='4')for(const name of ['금강산 목란관과 목란다리', '금강산 상팔담과 구룡대 전망길', '금강산 양지다리와 신계천','묘향산 유선다리와 유선폭포 (위치 추정)', '묘향산 비선정과 비선폭포 (위치 추정)','금강산 만폭동 금강대와 금강문','화대 해칠보 달문','고성 해금강 해만물상','묘향산 천신폭포','묘향산 금강폭포와 금강루','금강산 비봉폭포와 전망대','장수못','송도원 연못','삼선암','룡문대굴','울림폭포','중앙동물원','몽금포','수양산폭포','리명수폭포','내칠보','삼지연 호반','송암동굴','승리산동굴','문수물놀이장','개선청년공원유희장'])
        assert.ok(ls.innerHTML.includes(name),name);
      if(c==='5')for(const name of ['김책광장 북쪽 거리 (위치 추정)','주체탑거리 석조군상과 분수','조국해방전쟁승리기념관','금수산태양궁전','우의탑','천리마동상','해방탑','판문각','평화박물관','청진 포항광장','북관대첩비'])
        assert.ok(ls.innerHTML.includes(name),name);
      if(c==='6'){
        assert.ok(ls.innerHTML.includes('원산 옛 역사'));
        for(const name of ['함흥 흥남역 여객 청사','남포 비발도등대', '자매도등대', '수운도등대','함흥역과 역전 승합차', '라진역과 역전광장','순천역','김책역 앞거리','남포역','푸에블로호','지하철도혁명박물관','철도성혁명사적관','두만강역','청진청년역','정주청년역','운전역','회령청년역','신포 풍어역'])
          assert.ok(ls.innerHTML.includes(name),name);
        assert.ok(ls.innerHTML.includes('라선 비파도다리'));
        assert.ok(ls.innerHTML.includes('만포 압록강철교'));
        assert.ok(ls.innerHTML.includes('보통강 만수교'));
        assert.ok(ls.innerHTML.includes('대동강 대동교'));
        assert.ok(ls.innerHTML.includes('대동강 옥류교'));
      }
      if(c==='7')for(const name of ['청진청년공원 남쪽 정원길', '강계 인풍원', '장천원', '청진극장', '청진 함경북도미술전람관 앞길', '신의주 평안북도예술극장', '3대혁명전시관 전자공업관','당창건사적관','미래과학자거리 기상수문국과 원형 연구동','평양국제문화회관', '평양 전자도서관', '옥류전시관', '개성 조선우표전시관', '자남산려관', '고려성균관대학 신관','미래과학자거리 대동강변 살림집','송화거리 80층 살림집', '송화거리 고가다리', '평양수예연구소','단천책방 앞거리 (위치 추정)','개천시장','신포경기장','희천문화회관과 생활거리 (위치 추정)','평성청년야외극장','덕천국수집과 덕천은덕원','김책시 문화회관 (위치 추정)','남포역 앞 대로','평양 락랑박물관','동신동 영화과학연구소와 살림집','만수교청량음료점','삼지연극장 (옛 인민군교예극장)','4.25문화회관','대동문영화관','조선우표박물관','선물관','예술영화촬영소','대동강수산물식당','강원도립극장','마식령호텔','라진려관','제1백화점','창광원','평양학생소년궁전','마전호텔','평양국제영화회관','청년중앙회관','만수대창작사','광복지구상업중심','원산백화점','만수교고기상점','청류관','은정휴계소','송림경기장'])
        assert.ok(ls.innerHTML.includes(name),name);
    }
    assert.equal(listed,sites.length);
    assert.equal(teleports.length,0);
    await tour('4');
    let guidePreview;
    map.preview=p=>{guidePreview=p};
    inp.onkeydown({key:'Enter',preventDefault(){}});
    assert.ok(sites.some(p=>p.name===guidePreview.label && p.x===guidePreview.x && p.z===guidePreview.z));
    assert.equal(requests,0,'Opening a preview must not request the notes');
    const note=guidePreview.note;
    assert.equal(note.tagName,'DETAILS');
    assert.equal(note.children[0].textContent,'관람 포인트');
    note.open=true;
    await note.ontoggle();
    assert.match(note.children[1].textContent,/다시/);
    assert.equal(requests,1);
    note.open=false;
    await note.ontoggle();
    assert.equal(requests,1);
    note.open=true;
    await note.ontoggle();
    assert.equal(requests,2);
    assert.equal(note.children[1].textContent,notes[guidePreview.label][0]);
    await tour('close');
    assert.ok(!ls.innerHTML.includes('data-tour=gallery'));
    const source=sites.find(p=>p.name===objects[0][0]);
    streamer.korea={north:{has:()=>true,sites}};
    inp.value='';
    inp.oninput();
    assert.ok(ls.innerHTML.includes('data-tour=gallery'));
    await tour('gallery');
    assert.equal(count(),objects.length);
    assert.ok(ls.innerHTML.includes('data-tour="9" aria-pressed="true"'));
    await tour('close');
    map.pool.push({n:source.name,s:source.sub,c:source.kind,x:source.x,z:source.z});
    map.onExtend();
    inp.value=source.name;
    inp.oninput();
    inp.onkeydown({key:'Enter',preventDefault(){}});
    assert.equal(guidePreview.label,source.name);
    const slot=guidePreview.note;
    assert.equal(slot.tagName,'DIV');
    slot.isConnected=true;
    await new Promise(done=>setTimeout(done,0));
    assert.equal(slot.children[0]?.tagName,'DETAILS');
    delete streamer.korea;

    // Search suggestions should carry actual coordinates through the
    // manager even when the facility type is not a literal name match.
    const previousFetch = globalThis.fetch;
    const previousPos = { ...st.pos };
    try {
      Object.assign(st.pos, { x: 148542, z: 20732 });
      globalThis.fetch = async (url, ...args) => {
        if (!String(url).includes('/data/civic-kr/')) return previousFetch(url, ...args);
        return new Response(readFileSync(url));
      };
      for (const q of ['소방서', 'fire station nearby']) {
        const hit = (await mgr.suggest(q)).find(r => r[0] === '소방기관');
        assert.deepEqual(hit?.slice(0, 5), ['소방기관', '지도상 추정 위치', 'p', 149466, 20732]);
      }
      assert.ok(!(await names('광화문')).includes('소방기관'));
    } finally {
      Object.assign(st.pos, previousPos);
      globalThis.fetch = previousFetch;
    }
    inp.value='';
    inp.oninput();
    assert.ok(!ls.innerHTML.includes('data-tour=gallery'));
    delete map.preview;
    delete map.destinations;
    assert.equal(teleports.length,0);
    assert.ok(mgr.open);
    // Type query -> quick-jump hidden, choseong matches 강남역
    inp.value = 'ㄱㄴㅇ';
    inp.oninput();
    assert.equal(ls.innerHTML.includes('<nav>'), false, 'Quick-jump chips hidden when query is non-empty');
    assert.ok(ls.innerHTML.includes('강남역'), 'Korean choseong search still matches 강남역');

    // Clear query -> quick-jump visible again
    inp.value = '';
    inp.oninput();
    assert.ok(ls.innerHTML.includes('</button><nav>'));

    // Click Copy Location button (data-q="c") -> copies Naver URL + toast, keeps modal open
    const cpBtn = makeEl('button');
    cpBtn.dataset.q = 'c';
    rt.onclick({ target: cpBtn });
    await new Promise(r => setTimeout(r, 0));
    assert.equal(mgr.open, true, 'Copy link button should not close modal');
    assert.ok(copiedText.includes('https://map.naver.com/p/?c='), 'Clipboard received Naver Map URL');
    assert.ok(copiedText.includes('37.5665,126.9780'), 'Clipboard received WGS84 coordinates');
    assert.equal(toasts.at(-1), '📍 현재 위치 네이버 지도 링크 복사됨');

    // Clipboard rejection fallback -> selects via #sw-inp + execCommand('copy'), restores inp.value, and still toasts
    inp.value = '보존값';
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: { clipboard: { writeText: async () => { throw new Error('denied'); } } },
    });
    rt.onclick({ target: cpBtn });
    await new Promise(r => setTimeout(r, 0));
    assert.equal(execCopied, true, 'Fallback execCommand copy executed on clipboard failure');
    assert.equal(inp.value, '보존값', 'inp.value restored after fallback copy');
    assert.equal(toasts.at(-1), '📍 현재 위치 네이버 지도 링크 복사됨');
    inp.value = '';

    // Click Quick-Jump chip #2 ('상암 DMC') -> closes modal and teleports to exact coordinates
    const chipBtn = makeEl('button');
    chipBtn.dataset.q = '2';
    rt.onclick({ target: chipBtn });
    await new Promise(r => setTimeout(r, 0));
    assert.equal(mgr.open, false, 'Quick-jump click must close modal');
    assert.equal(teleports.length, 1);
    assert.equal(teleports[0].label, '상암 DMC');
    assert.equal(teleports[0].options.search, true, 'the movement records a search on arrival');
    assert.ok(Math.abs(teleports[0].lat - 37.581) < 1e-4 && Math.abs(teleports[0].lon - 126.890) < 1e-4);

    // Keyboard ArrowDown + Enter still works cleanly
    mgr.openModal();
    inp.value = '광화문';
    inp.oninput();
    let prevented = false;
    inp.onkeydown({ key: 'ArrowDown', preventDefault: () => { prevented = true; } });
    assert.equal(prevented, true);
    inp.onkeydown({ key: 'Enter', preventDefault: () => {} });
    await new Promise(r => setTimeout(r, 0));
    assert.equal(mgr.open, false);
    assert.equal(teleports.length, 2);

    console.log('[PASS] Spotlight modal Quick-Jump teleport, Copy Naver Link (+fallback), and keyboard nav');

    // 📍 내 위치로 가기 (8차): 기기 GPS 한 번, 한국 안이면 검색 결과처럼 순간이동, 최근 목록에 남기지 않음. 밖, 거부, 시간 초과는 알림
    let gOpt = null;
    const geo = f => Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { geolocation: { getCurrentPosition: (ok, er, o) => { gOpt = o; f(ok, er); } } } });
    const gBtn = makeEl('button'); gBtn.dataset.g = '1';
    const tick = () => new Promise(r => setTimeout(r, 0));
    mgr.openModal(); const s0 = JSON.stringify(store), n0 = teleports.length;
    geo(ok => ok({ coords: { latitude: 37.4979, longitude: 127.0276 } }));
    rt.onclick({ target: gBtn }); await tick(); await tick();
    assert.equal(teleports.length, n0 + 1, 'GPS inside Korea teleports');
    assert.ok(Math.abs(teleports.at(-1).lat - 37.4979) < 1e-4 && Math.abs(teleports.at(-1).lon - 127.0276) < 1e-4);
    assert.equal(mgr.open, false, 'GPS teleport closes the search window');
    assert.equal(JSON.stringify(store), s0, 'GPS position is not saved to the recent list');
    assert.ok(gOpt && gOpt.enableHighAccuracy === false && gOpt.timeout === 1e4, 'low accuracy, 10 s timeout');
    for (const [f, msg] of [[ok => ok({ coords: { latitude: 35.6812, longitude: 139.7671 } }), '내 위치가 한반도 권역 밖이라 갈 수 없어요'], [(ok, er) => er({ code: 1 }), '위치 권한이 꺼져 있어요. 브라우저 설정에서 허용하면 내 위치로 갈 수 있어요'], [(ok, er) => er({ code: 3 }), '내 위치를 찾는 데 시간이 너무 걸렸어요. 다시 해 보세요'], [(ok, er) => er({ code: 2 }), '내 위치를 찾지 못했어요. 잠시 뒤 다시 해 보세요']]) {
      mgr.openModal(); geo(f); rt.onclick({ target: gBtn }); await tick();
      assert.equal(teleports.length, n0 + 1, 'no teleport on GPS failure'); assert.equal(toasts.at(-1), msg); assert.equal(mgr.open, true, 'window stays open on failure');
    }
    for (const [name, x, z, facing] of [['서울역', -502, 1289, 1], ['왕십리역', 5242, 560, -1]]) {
      await mgr.teleportByInput(name);
      assert.deepEqual([st.pos.x, st.pos.z], [x, z]);
      assert.equal(Math.sign(Math.sin(st.camYaw)), facing);
    }
    // Real walking destinations use the same pins for search, daily goals and random trips.
    for (const [term, min] of [['해변산책로', 7], ['보행거리', 6]]) {
      mgr.openModal(term);
      const group = walks.filter(([name]) => name.replaceAll(' ', '').endsWith(term));
      assert.ok(group.length >= min, term);
      for (const [name, x, z, yaw] of group) {
        assert.ok(ls.innerHTML.includes(name), name);
        assert.ok(en[name] && !/[가-힣]/.test(en[name]), name);
        assert.ok([x, z, yaw].every(Number.isFinite), name);
        const result = await mgr.teleportByInput(name.replaceAll(' ', ''));
        assert.equal(result.label, name);
        assert.deepEqual([st.pos.x, st.pos.z, st.camYaw], [x, z, yaw], name);
      }
    }
    await mgr.teleportByInput('강변테크노마트');
    assert.deepEqual([st.pos.x, st.pos.z, st.camYaw], [10357, 3486, -1.107]);
    st.mode = 'fly';
    st.camYaw = 1;
    await mgr.teleportByInput('강변테크노마트');
    assert.equal(st.camYaw, 1);
    await mgr.teleportByInput('서울역');
    assert.deepEqual([st.pos.x, st.pos.z], [-584, 1178]);
    // Live UI injects the preview. Only an explicit travel action may move the player.
    const enter = (ime = false) => inp.onkeydown({ key: 'Enter', isComposing: ime, preventDefault() {} });
    const before = teleports.length, history = JSON.stringify(store);
    let preview, picked;
    map.preview = (place, leave, visit) => { preview = { place, leave, visit }; };
    mgr.openModal('  '); enter();
    assert.equal((await mgr.teleportByInput('  ')).ok, false);
    assert.equal(preview, undefined);
    assert.equal(mgr.open, true);
    inp.value = '광화문'; inp.oninput(); enter(true);
    assert.equal(preview, undefined);
    enter();
    assert.equal(preview.place.label, (await mgr.suggest('광화문'))[0][0]);
    assert.equal(preview.place.note,undefined);
    assert.equal(mgr.open, true);
    preview.leave();
    assert.equal(teleports.length, before);
    assert.equal(JSON.stringify(store), history);
    mgr.openModal('서울역', dest => { picked = dest; }); enter();
    assert.equal(picked.label, '서울역');
    assert.equal(teleports.length, before);
    mgr.openModal('강남역'); enter();
    assert.equal(teleports.length, before);
    preview.leave(); await preview.visit();
    assert.equal(teleports.length, before + 1);
    assert.equal(teleports.at(-1).label, '강남역');
    assert.equal(JSON.parse(store.sw_test_recent)[0][0], '강남역');
    map.destinations=async()=>directory;
    st.mode='walk';
    mgr.openModal(''); await tour('open'); await tour('8'); enter();
    const [title,name,a,o,h,pitch]=lookouts.find(row=>row[0]===preview.place.label);
    assert.equal(preview.place.detail,name);
    globalThis.document.documentElement.lang='en';
    const angleNote=preview.place.note;
    angleNote.open=true;
    await angleNote.ontoggle();
    assert.equal(angleNote.children[1].textContent,notes[name][1]);
    assert.equal(requests,2);
    globalThis.document.documentElement.lang='ko';
    globalThis.fetch=oldFetch;
    assert.ok(Math.hypot(preview.place.x-(o-lon)*kx,preview.place.z-(lat-a)*kz)<.01);
    const camera=()=>[st.camYaw,st.camPitch,st.yaw],was=camera(),recents=JSON.stringify(store);
    cancelled=true;
    assert.ok((await preview.visit()).cancelled);
    assert.deepEqual(camera(),was);
    assert.equal(JSON.stringify(store),recents);
    cancelled=false;
    st.mode='walk';
    mgr.openModal(''); await tour('open'); await tour('8'); enter();
    await preview.visit();
    const expected=[-h*Math.PI/180,pitch,-h*Math.PI/180-Math.PI];
    assert.deepEqual(camera(),expected);
    assert.equal(teleports.at(-1).label,title);
    const recent=makeEl('button');
    recent.dataset.i='0';
    for(const mode of ['fly','walk']){
      st.mode=mode; st.camYaw=1; st.camPitch=.2; st.yaw=0;
      mgr.openModal('');
      rt.onclick({target:recent});
      assert.equal(preview.place.label,title);
      await preview.visit();
      assert.deepEqual(camera(),mode==='fly'?[1,.2,0]:expected);
    }
    const visits = teleports.length;
    mgr.rememberPoint(30, -90, 'Map pin');
    mgr.rememberPoint(31, -91, 'Map pin');
    mgr.rememberPoint(0, 0, '');
    const pinHistory = JSON.parse(store.sw_test_recent);
    assert.ok(pinHistory[0][0].includes(','));
    assert.deepEqual(pinHistory[1], ['Map pin', '', 'p', 31, -91, '최근']);
    assert.equal(pinHistory.filter(row => row[0] === 'Map pin').length, 1);
    assert.equal(teleports.length, visits, 'recording a map click must not travel twice');
    // A broken record must not hide valid destinations or block the next save.
    store.sw_test_recent = JSON.stringify([null, ['Bad pin', '', 'p', null, 42], pinHistory[1]]);
    mgr.openModal('');
    assert.ok(ls.innerHTML.includes('Map pin'));
    assert.ok(!ls.innerHTML.includes('Bad pin'));
    mgr.rememberPoint(2, 3, 'Another pin');
    assert.deepEqual(JSON.parse(store.sw_test_recent).slice(1), [pinHistory[1]]);
    store.sw_test_recent = '{}';
    mgr.rememberPoint(4, 5, 'Recovered');
    assert.deepEqual(JSON.parse(store.sw_test_recent), [['Recovered', '', 'p', 4, 5, '최근']]);
    store.sw_test_recent = JSON.stringify(pinHistory);
    // The same itinerary must stay local even if typed on a filtered tab.
    mgr.openModal('');
    const station = makeEl('button');
    station.dataset.t = 's';
    rt.onclick({ target: station });
    let directoryRequests = 0;
    map.destinations = () => { directoryRequests++; };
    inp.value = 'rsu trip';
    inp.oninput();
    assert.ok(!ls.innerHTML.includes(yeosu[0]));
    // Reopening alone must not undo a deliberate station filter.
    mgr.close();
    mgr.openModal();
    assert.equal(station.className, 'on');
    assert.ok(!ls.innerHTML.includes(yeosu[0]));
    inp.value = 'RSU 여행';
    inp.oninput();
    assert.equal(t0.className, 'on');
    for (const label of yeosu) assert.ok(ls.innerHTML.includes(label));
    // Switching back to stations explicitly still filters the same trip.
    rt.onclick({ target: station });
    assert.ok(!ls.innerHTML.includes(yeosu[0]));
    mgr.close();
    mgr.openModal();
    inp.value = 'Yeosu Airport trip';
    inp.oninput({inputType:'insertFromPaste'});
    assert.equal(t0.className, 'on');
    for (const label of yeosu) assert.ok(ls.innerHTML.includes(label));
    assert.equal(teleports.length, visits);
    await mgr.teleportByInput('RSU 여행');
    assert.equal(teleports.at(-1).label, yeosu[0]);
    await mgr.teleportByInput('여수 공항 여행');
    assert.equal(teleports.at(-1).label, yeosu[0]);
    assert.equal(directoryRequests, 0);
    delete map.destinations;
    // A late rural scan must not replace the current view, including an
    // identical query reopened before its previous reads have finished.
    for (const action of ['clear', 'close', 'regional', 'airport', 'alias']) {
      st.pos.x += 8000;
      let finish, reads = 0;
      const wait = new Promise(resolve => { finish = resolve; });
      streamer.korea = { searchShops() { reads++; return wait; } };
      mgr.openModal('약국');
      await tick();
      assert.equal(reads, 9);
      if (action === 'regional') {
        const button = makeEl('button');
        button.dataset.region = 'menu';
        await rt.onclick({ target: button });
      } else if (action === 'close') {
        mgr.close();
        mgr.openModal('');
      } else {
        inp.value = { clear: '', airport: 'rsu trip', alias: 'pharmacy' }[action];
        inp.oninput();
      }
      const paints = ls.paints;
      finish([]);
      await tick();
      if (action === 'alias') {
        assert.equal(ls.paints, paints + 1, 'only the latest spelling redraws');
        assert.ok(reads > 9);
      } else {
        assert.equal(ls.paints, paints, action + ': no stale redraw');
        assert.equal(reads, 9, action + ': no next batch');
        mgr.openModal('광화문');
        await tick();
        assert.equal(reads, 9, 'reuse the warm neighbourhood');
        const prior = ls.paints;
        inp.value = '광화문광장';
        inp.oninput();
        await tick();
        assert.equal(ls.paints, prior + 1, 'a warm text edit paints only once');
      }
      mgr.close();
    }
    delete streamer.korea;

    // Let init() import the same journey rows as the browser. No preloaded
    // catalogue: a direct query must wait for the first asynchronous import.
    document.baseURI = new URL('../public/', import.meta.url).href;
    const meals = createSearchManager({
      manifest, st, bridges: [], map: { pool: [] }, onToast() {},
      teleport: async (x, z, label, a, o, options) => { teleports.push({ x, z, label, options }); },
    });
    const { regionalMeals, tourMeals } = await import('../public/journey/food-data.js');
    for (const [, market, la, lo, dish] of regionalMeals()) {
      const result = await meals.teleportByInput(dish);
      assert.ok(result.ok, dish);
      const dest = teleports.at(-1);
      assert.equal(dest.label, dish);
      assert.ok(dest.options.search);
      assert.deepEqual([dest.x, dest.z], [(lo - lon) * kx, (lat - la) * kz], market);
    }
    // A dish can have two tasting stops in different counties. Search
    // with the market to select the second one, without moving the first.
    for (const [, market, la, lo, dish] of tourMeals([])) {
      const result = await meals.teleportByInput(dish + ' ' + market);
      assert.ok(result.ok, dish);
      const dest = teleports.at(-1);
      assert.equal(dest.label, dish);
      assert.deepEqual([dest.x, dest.z], [(lo - lon) * kx, (lat - la) * kz], market);
    }
    const previousWindow = globalThis.window;
    try {
      globalThis.window = { __i18n: { en: text => en[text] } };
      const result = await meals.teleportByInput('Hallabong juice');
      assert.ok(result.ok);
      assert.equal(teleports.at(-1).label, '한라봉주스');
    } finally {
      if (previousWindow === undefined) delete globalThis.window;
      else globalThis.window = previousWindow;
    }
    console.log('[PASS] Walking photo spots, crossing cancellation and recent views');
    console.log('[PASS] Empty input, Korean composition, preview, picker, travel and recents');

    console.log('[PASS] Go to my location: inside Korea teleports without saving, outside/denied/timeout/unavailable toast');
  } finally {
    delete globalThis.__jumpSpots;
    globalThis.document = origDoc;
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: origNav });
    globalThis.localStorage = origLS;
    globalThis.fetch = origFetch;
  }
}

console.log('\nALL search UX polish unit tests PASSED!');
