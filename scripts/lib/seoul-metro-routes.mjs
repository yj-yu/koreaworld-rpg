// In-city stopping patterns. Station IDs come from the existing OSM/Wikidata
// catalog. Keep branches separate so a shared line number alone never
// creates a direct train. Single-stop fragments have no in-city departure.
// https://www.seoulmetro.co.kr/kr/cyberStation.do
// https://www.mk.co.kr/news/economy/12195233 (separate GTX-A segments)
const one='도봉산 도봉 방학 창동 녹천 월계 광운대 석계 신이문 외대앞 회기 청량리 제기동 신설동 동묘앞 동대문 종로5가 종로3가 종각 시청 서울역 남영 용산 노량진 대방 신길 영등포 신도림 구로';
const five='방화 개화산 김포공항 송정 마곡 발산 우장산 화곡 까치산 신정 목동 오목교 양평 영등포구청 영등포시장 신길 여의도 여의나루 마포 공덕 애오개 충정로 서대문 광화문 종로3가 을지로4가 동대문역사문화공원 청구 신금호 행당 왕십리 마장 답십리 장한평 군자 아차산 광나루 천호 강동';
const lines={
  1:[one+' 구일 개봉 오류동 온수',one+' 가산디지털단지 독산 금천구청'],
  2:['시청 을지로입구 을지로3가 을지로4가 동대문역사문화공원 신당 상왕십리 왕십리 한양대 뚝섬 성수 건대입구 구의 강변 잠실나루 잠실 잠실새내 종합운동장 삼성 선릉 역삼 강남 교대 서초 방배 사당 낙성대 서울대입구 봉천 신림 신대방 구로디지털단지 대림 신도림 문래 영등포구청 당산 합정 홍대입구 신촌 이대 아현 충정로 시청',
    '성수 용답 신답 용두 신설동','신도림 도림천 양천구청 신정네거리 까치산'],
  3:['구파발 연신내 불광 녹번 홍제 무악재 독립문 경복궁 안국 종로3가 을지로3가 충무로 동대입구 약수 금호 옥수 압구정 신사 잠원 고속터미널 교대 남부터미널 양재 매봉 도곡 대치 학여울 대청 일원 수서 가락시장 경찰병원 오금'],
  4:['불암산 상계 노원 창동 쌍문 수유 미아 미아사거리 길음 성신여대입구 한성대입구 혜화 동대문 동대문역사문화공원 충무로 명동 회현 서울역 숙대입구 삼각지 신용산 이촌 동작 이수 사당 남태령'],
  5:[five+' 길동 굽은다리 명일 고덕 상일동 강일',five+' 둔촌동 올림픽공원 방이 오금 개롱 거여 마천'],
  6:['응암 역촌 불광 독바위 연신내 구산 응암 새절 증산 디지털미디어시티 월드컵경기장 마포구청 망원 합정 상수 광흥창 대흥 공덕 효창공원앞 삼각지 녹사평 이태원 한강진 버티고개 약수 청구 신당 동묘앞 창신 보문 안암 고려대 월곡 상월곡 돌곶이 석계 태릉입구 화랑대 봉화산 신내'],
  7:['도봉산 수락산 마들 노원 중계 하계 공릉 태릉입구 먹골 중화 상봉 면목 사가정 용마산 중곡 군자 어린이대공원 건대입구 자양 청담 강남구청 학동 논현 반포 고속터미널 내방 이수 남성 숭실대입구 상도 장승배기 신대방삼거리 보라매 신풍 대림 남구로 가산디지털단지 천왕 온수'],
  8:['암사역사공원 암사 천호 강동구청 몽촌토성 잠실 석촌 송파 가락시장 문정 장지 복정'],
  9:['개화 김포공항 공항시장 신방화 마곡나루 양천향교 가양 증미 등촌 염창 신목동 선유도 당산 국회의사당 여의도 샛강 노량진 노들 흑석 동작 구반포 신반포 고속터미널 사평 신논현 언주 선정릉 삼성중앙 봉은사 종합운동장 삼전 석촌고분 석촌 송파나루 한성백제 올림픽공원 둔촌오륜 중앙보훈병원'],
  신분당:['신사 논현 신논현 강남 양재 양재시민의숲 청계산입구'],
  신림:['샛강 대방 서울지방병무청 보라매 보라매공원 보라매병원 당곡 신림 서원 서울대벤처타운 관악산'],
  공항:['서울역 공덕 홍대입구 디지털미디어시티 마곡나루 김포공항'],
  경의중앙:['수색 디지털미디어시티 가좌 홍대입구 서강대 공덕 효창공원앞 용산 이촌 서빙고 한남 옥수 응봉 왕십리 청량리 회기 중랑 상봉 망우 양원','수색 디지털미디어시티 가좌 경의선신촌 서울역'],
  우이신설:['북한산우이 솔밭공원 4.19민주묘지 가오리 화계 삼양 삼양사거리 솔샘 북한산보국문 정릉 성신여대입구 보문 신설동'],
  수인분당:['청량리 왕십리 서울숲 압구정로데오 강남구청 선정릉 선릉 한티 도곡 구룡 개포동 대모산입구 수서 복정'],
  'GTX-A':['연신내 서울역','수서'],
  경춘:['청량리 회기 중랑 상봉 망우 신내','광운대 상봉 망우 신내'],
};

// Rebuild both maps from the same services the player can actually board.
// Station numbers are per line, not per interchange. The sequences below
// follow the Seoul metropolitan route diagram and Trovia's station lists.
// Keep skips outside Seoul and junction prefixes explicit. Reject accidental
// shifts in later station codes when editing the stopping patterns above.
const series=(prefix,start,n,step=1)=>Array.from({length:n},(_,i)=>
  prefix+String(start+step*i).padStart(2,'0'));
const numbers={
  1:[series('',113,33),series('',113,29).concat(series('P',142,3))],
  2:[series('',201,43).concat('201'),['211','211-1','211-2','211-3','211-4'],
    ['234','234-1','234-2','234-3','234-4']],
  3:[series('',320,33)],
  4:[series('',409,26)],
  5:[series('',510,45),series('',510,39).concat(series('P',549,7))],
  6:[series('',610,6).concat('610',series('',616,33))],
  7:[series('',710,37).concat('749','750')],
  8:[series('',809,12)],
  9:[series('',901,38)],
  신분당:[series('D',4,7)],
  신림:[series('S',401,11)],
  공항:[['A01','A02','A03','A04','A042','A05']],
  경의중앙:[series('K',317,7,-1).concat(series('K',110,13)),['K317','K316','K315','P314','P313']],
  우이신설:[series('L',1,13)],
  수인분당:[series('K',209,14)],
  'GTX-A':[['X105','X106'],['X108']],
  경춘:[series('K',117,5).concat('P122'),['P116','K120','K121','P122']]
};

export function applySeoulRoutes(doc) {
  if (!doc.stations.some(s=>s.id==='sinchon-rail')) {
    // Q59840 in data/transit/wikidata-seoul-stations.csv (CC0). Separate
    // from Line 2 Sinchon. Append so existing multiplayer IDs stay stable.
    doc.stations.push({id:'sinchon-rail',name:'경의선신촌',gu:'서대문구',lat:37.5597,lon:126.943,
      lines:['경의중앙'],depth:15,depthEst:true,src:'wikidata',wikidata:'Q59840'});
  }
  const byName=new Map(doc.stations.map(s=>[s.name,s]));
  const served=new Map(doc.stations.map(s=>[s,new Set()]));
  for (const station of doc.stations) station.codes={};
  doc.links={};
  doc.routes={};
  doc.services=[];
  for (const [line,patterns] of Object.entries(lines)) {
    if (!doc.lines[line]) throw Error('Unknown line '+line);
    const edges=new Map();
    for (const [index,pattern] of patterns.entries()) {
      const names=pattern.split(' ');
      const codes=numbers[line][index];
      if (names.length!==codes?.length) throw Error('Check station numbers on '+line+' '+index);
      const ids=names.map((name,i)=>{
        const s=byName.get(name);
        if (!s) throw Error('Missing station '+name);
        if (s.codes[line] && s.codes[line]!==codes[i]) throw Error('Conflicting number for '+name);
        s.codes[line]=codes[i];
        served.get(s).add(line);
        return s.id;
      });
      if (ids.length<2) continue;
      doc.routes[line] ||= names;
      doc.services.push({line,stops:ids});
      for (let i=1;i<ids.length;i++) {
        const pair=[ids[i-1],ids[i]];
        edges.set(pair.join('/'),pair);
      }
    }
    doc.links[line]=[...edges.values()];
  }
  for (const [s,ids] of served) {
    if (!ids.size) throw Error('No train at '+s.name);
    s.lines=[...new Set([...s.lines.filter(l=>ids.has(l)),...ids])];
  }
}
