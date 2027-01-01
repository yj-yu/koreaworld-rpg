// Passenger transfer pass and cabin safety guidance.
// Pure data helpers: no DOM, network or persistent state. Callers can use these
// for regional airports, hubs and future ferry/rail interchanges alike.
// Missing timetable fields are not midnight. Preserve numeric strings from saves.
const seconds=value=>typeof value==='number'?value:
  typeof value==='string' && value.trim()?Number(value):NaN;
const named=value=>typeof value==='string' && !!value.trim();
const text=(ko,en,english)=>english?en:ko;

export const MIN_CONNECTION_MINUTES=Object.freeze({domestic:45,international:90});

export function connectionWindow({arrival,departure,international=false}={}){
  const a=seconds(arrival), d=seconds(departure);
  if(!Number.isFinite(a)||!Number.isFinite(d))return {minutes:null,valid:false};
  const minutes=Math.max(0,(d-a)/60);
  const minimum=international?MIN_CONNECTION_MINUTES.international:MIN_CONNECTION_MINUTES.domestic;
  return {minutes,minimum,valid:minutes>=minimum};
}

export function createTransferPass({flight, onward, now=0, international=false}={}){
  if(!flight||!onward)return null;
  const arrive=seconds(flight.at), depart=seconds(onward.at);
  international=!!(international || flight.dest?.abroad || onward.dest?.abroad);
  const to=onward.dest?.code||onward.dest?.id;
  const number=String(onward.number||'');
  if(!named(to)||!named(number))return null;
  const window=connectionWindow({arrival:arrive,departure:depart,international});
  if(!window.valid)return null;
  const issued=seconds(now);
  if(!Number.isFinite(issued)||issued>=depart-60)return null;
  return Object.freeze({
    kind:'air-transfer',
    from:flight.dest?.code||flight.dest?.id||'',
    arriveAt:arrive,
    onward:number,
    to,
    gate:onward.gate??null,
    issuedAt:issued,
    minutes:Math.round(window.minutes),
    minimum:window.minimum,
    international:!!international,
    expiresAt:depart-60,
  });
}

export function transferPassStatus(pass,now=0){
  if(!pass||pass.kind!=='air-transfer')return 'missing';
  const t=seconds(now);
  if(!Number.isFinite(t))return 'unknown';
  const expires=seconds(pass.expiresAt), minutes=seconds(pass.minutes);
  const required=pass.international?MIN_CONNECTION_MINUTES.international:MIN_CONNECTION_MINUTES.domestic;
  if(!Number.isFinite(expires)||!Number.isFinite(minutes)||seconds(pass.minimum)!==required||
    minutes<required||!named(pass.onward)||!named(pass.to))return 'invalid';
  if(t>=expires)return 'expired';
  return expires-t<=600?'urgent':'valid';
}

export function cabinSafetyBriefing(stage='boarding',english=false){
  const common=[
    text('안전벨트를 매고 좌석 등받이를 세워 주세요.','Fasten your seat belt and keep your seat upright.',english),
    text('비상구 위치와 바닥 유도등을 확인하세요.','Locate the exits and follow the floor path lights.',english),
  ];
  if(stage==='taxi'||stage==='roll'||stage==='climb')return [...common,text('전자기기를 비행기 모드로 전환하세요.','Switch electronic devices to airplane mode.',english)];
  if(stage==='approach'||stage==='land')return [...common,text('착륙 전 테이블을 접고 통로를 비워 주세요.','Stow your table and keep the aisle clear for landing.',english)];
  return common;
}

export function transferGuidance(pass,english=false,now=0){
  if(!pass)return null;
  const status=transferPassStatus(pass,now);
  if(status==='missing')return null;
  const gate=pass.gate==null?'':text(` ${pass.gate}번 게이트`,` gate ${pass.gate}`,english);
  const help=text('시간이 부족하면 공항 안내 데스크에서 도움을 요청하세요.','If time is short, ask the airport information desk for help.',english);
  const steps=status!=='urgent' && status!=='valid'?[help]:[
    text('도착 후 환승 표지와 보안검색 안내를 따라가세요.','After arrival, follow the transfer signs and security instructions.',english),
    text(`다음 항공편 ${pass.onward}편(${pass.to})${gate}을 확인하세요.`,`Check onward flight ${pass.onward} to ${pass.to}${gate}.`,english),
    help,
  ];
  return {status,title:text('환승 안내','Transfer guidance',english),steps};
}

export function transferNotice(transfer,english=false,now=0){
  if(!transfer)return null;
  const p=transfer.kind==='air-transfer'?transfer:transfer.pass||transfer;
  const guidance=transferGuidance(p,english,now);
  return guidance?guidance.steps.join(' '):null;
}
