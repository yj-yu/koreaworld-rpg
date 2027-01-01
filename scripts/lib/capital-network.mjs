// Keep the original station indices (saves, collections and online rooms).
// Each row extends one stopping pattern, never every train of that colour.
// See docs/metro-platforms/capital.md for sources and service boundaries.
const extraLines={
  인천1:['인천1호선','#7ca8d5'], 인천2:['인천2호선','#ed8b00'],
  경강:['경강선','#003da5'], 서해:['서해선','#8fc31f'],
  김포골드:['김포골드라인','#ad8605'], 용인:['용인 에버라인','#6fb245'],
  의정부:['의정부경전철','#f08300'], 자기부상:['인천공항 자기부상철도','#ffcd12']
};

export function compileCapital(city,stops) {
  const stations=city.stations.map(s=>({...s,lines:[...s.lines],codes:{...s.codes}}));
  const lines={...city.lines};
  for(const [id,[name,color]] of Object.entries(extraLines)) lines[id]={id,name,color};
  const services=city.services.map(s=>({...s,stops:[...s.stops]}));
  const byName=new Map(stations.map(s=>[s.name,s]));
  for(const [key,osm,gu,lat,lon,exits] of stops) {
    const name=key.split('/')[0];
    if(byName.has(key)) throw Error('Duplicate capital station '+key);
    const s={name,id:'osm-'+osm,gu,lat,lon,exits,lines:[],codes:{}};
    byName.set(key,s);
    stations.push(s);
  }
  const route=(line,n=0)=>services.filter(s=>s.line===line)[n].stops;
  const seq=(line,first,names)=>{
    const [,prefix,number]=first.match(/^(\D*)(\d+)$/);
    return names.split(' ').map((token,i)=>{
      const [key,code=prefix+String(+number+i).padStart(number.length,'0')]=token.split(':');
      const s=byName.get(key);
      if(!s || (s.codes[line] && s.codes[line]!==code)) throw Error('Check '+key+' on '+line);
      if(!s.lines.includes(line)) s.lines.push(line);
      s.codes[line]=code;
      return s.id;
    });
  };
  const add=(line,ids)=>services.push({line,stops:ids});
  const north=seq('1','97','연천:100-3 전곡:100-2 청산:100-1 소요산 동두천 보산 동두천중앙 지행 덕정 덕계 양주 녹양 가능 의정부 회룡 망월사');
  route('1').unshift(...north);
  route('1').push(...seq('1','146','역곡 소사 부천 중동 송내 부개 부평 백운 동암 간석 주안 도화 제물포 도원 동인천 인천'));
  const south=route('1',1);
  south.splice(0,south.indexOf(byName.get('광운대').id));
  south.push(...seq('1','P145','석수 관악 안양 명학 금정 군포 당정 의왕 성균관대 화서 수원 세류 병점 세마 오산대 오산 진위 송탄 서정리 평택지제 평택 성환 직산 두정 천안 봉명 쌍용 아산 탕정 배방 온양온천:P176 신창:P177'));
  const branch=(from,to,end)=>add('1',south.slice(south.indexOf(byName.get(from).id),south.indexOf(byName.get(to).id)+1).concat(seq('1','P1',end)));
  branch('영등포','금천구청','광명:P144-1');
  branch('광운대','병점','서동탄:P157-1');
  route('3').unshift(...seq('3','309','대화 주엽 정발산 마두 백석 대곡 화정 원당 원흥 삼송 지축'));
  route('4').unshift(...seq('4','405','진접 오남 별내별가람:408'));
  route('4').push(...seq('4','435','선바위 경마공원 대공원 과천 정부과천청사 인덕원 평촌 범계 금정 산본 수리산 대야미 반월 상록수 한대앞 중앙 고잔 초지 안산 신길온천 정왕 오이도'));
  route('5').push(...seq('5','555','미사 하남풍산 하남시청 하남검단산'));
  const seven=route('7');
  seven.splice(seven.indexOf(byName.get('천왕').id),0,...seq('7','747','철산 광명사거리'));
  seven.unshift(...seq('7','709','장암'));
  seven.push(...seq('7','751','까치울 부천종합운동장 춘의 신중동 부천시청 상동 삼산체육관 굴포천 부평구청 산곡 석남'));
  route('8').unshift(...seq('8','804','별내 다산 동구릉 구리 장자호수공원'));
  route('8').push(...seq('8','821','남위례 산성 남한산성입구 단대오거리 신흥 수진 모란'));
  route('신분당').push(...seq('신분당','D11','판교 정자 미금 동천 수지구청 성복 상현 광교중앙 광교'));
  route('공항').push(...seq('공항','A06','계양 검암 청라국제도시:A071 영종:A072 운서:A08 공항화물청사:A09 인천공항1터미널:A10 인천공항2터미널:A11'));
  const west=seq('경의중앙','K318','한국항공대 강매 행신 능곡 대곡 곡산 백마 풍산 일산 탄현 야당 운정 금릉 금촌 월롱:K333 파주:K334 문산:K335').reverse();
  for(const n of [0,1]) route('경의중앙',n).unshift(...west);
  route('경의중앙').push(...seq('경의중앙','K123','구리 도농 양정 덕소 도심 팔당 운길산 양수 신원 국수 아신 오빈 양평/경기 원덕 용문 지평'));
  add('경의중앙',seq('경의중앙','K335','문산 운천 임진강'));
  route('수인분당').push(...seq('수인분당','K223','가천대 태평 모란 야탑 이매 서현 수내 정자 미금 오리 죽전 보정 구성 신갈 기흥 상갈 청명 영통 망포 매탄권선 수원시청 매교 수원 고색 오목천 어천 야목 사리 한대앞 중앙 고잔 초지 안산 신길온천 정왕 오이도 달월 월곶 소래포구 인천논현 호구포 남동인더스파크 원인재 연수 송도 인하대:K269 숭의:K270 신포:K271 인천:K272'));
  route('GTX-A').unshift(...seq('GTX-A','X101','운정중앙 킨텍스 대곡'));
  add('GTX-A',seq('GTX-A','X108','수서 성남 구성 동탄'));
  const east=seq('경춘','P123','갈매 별내 퇴계원 사릉 금곡 평내호평 천마산 마석 대성리 청평 상천 가평 굴봉산 백양리 강촌 김유정 남춘천 춘천');
  for(const n of [0,1]) route('경춘',n).push(...east);
  add('인천1',seq('인천1','I107','검단호수공원 신검단중앙 아라 계양 귤현 박촌 임학 계산 경인교대입구 작전 갈산 부평구청 부평시장 부평 동수 부평삼거리 간석오거리 인천시청 예술회관 인천터미널 문학경기장 선학 신연수 원인재 동춘 동막 캠퍼스타운 테크노파크 지식정보단지 인천대입구 센트럴파크 국제업무지구 송도달빛축제공원'));
  add('인천2',seq('인천2','I201','검단오류 왕길 검단사거리 마전 완정 독정 검암 검바위 아시아드경기장 서해구청 가정 가정중앙시장 석남 서부여성회관 인천가좌 가재울 주안국가산단 주안 시민공원 석바위시장 인천시청 석천사거리 모래내시장 만수 남동구청 인천대공원 운연'));
  add('경강',seq('경강','K409','판교 성남 이매 삼동 경기광주 초월 곤지암 신둔도예촌 이천 부발 세종대왕릉 여주'));
  add('서해',seq('서해','S07','일산 풍산 백마 곡산 대곡 능곡 김포공항 원종 부천종합운동장 소사 소새울 시흥대야 신천 신현').concat(seq('서해','S22','시흥시청 시흥능곡 달미 선부 초지 시우 원시')));
  add('김포골드',seq('김포골드','G100','양촌 구래 마산 장기 운양 걸포북변 사우 풍무 고촌 김포공항'));
  add('용인',seq('용인','Y110','기흥 강남대 지석 어정 동백 초당 삼가 시청용인대 명지대 김량장 용인중앙시장 고진 보평 둔전 전대에버랜드'));
  add('의정부',seq('의정부','U110','발곡 회룡 범골 경전철의정부 의정부시청 흥선 의정부중앙:U117 동오:U118 새말:U119 경기도청북부청사:U120 효자:U121 곤제:U122 어룡:U123 송산:U124 탑석:U125 차량기지임시승강장:임시'));
  add('자기부상',seq('자기부상','M01','인천공항1터미널 장기주차장 합동청사 파라다이스시티 워터파크 용유'));
  const index=new Map(stations.map((s,i)=>[s.id,i]));
  const extra=stations.slice(city.stations.length).map((s,i)=>{
    const [,osm,gu,lat,lon,exits,estimated]=stops[i];
    if(!s.lines.length) throw Error('No departures at '+s.name);
    return [s.name+'역',osm,gu,lat,lon,exits,s.codes,...(estimated?[true]:[])];
  });
  const changes={};
  for(const [i,s] of city.stations.entries()) {
    for(const l of stations[i].lines) if(!s.lines.includes(l)) (changes[s.id] ||= {})[l]=stations[i].codes[l];
  }
  const patterns=services.map(s=>[s.line,s.stops.map(id=>index.get(id))]);
  return {extra,changes,extraLines,patterns};
}
