// Branching nine-segment field journal for the regional "Three Roads" trail.
// State is plain JSON so save-code.js can migrate, merge and restore it.
export const SEGMENTS = 9;
export const ENDINGS = Object.freeze({river:'물길을 잇는 기록', people:'사람을 잇는 기록', stone:'시간을 잇는 기록'});
const OPTIONS = [
 [['물소리를 따라간다',{river:2},'젖은 돌 사이로 다음 길의 방향을 읽었다.'],['장터 쪽을 살핀다',{people:2},'상인의 손짓이 오래된 길의 이름을 알려 주었다.'],['표석의 글자를 옮긴다',{stone:2},'닳은 글자 하나가 지도보다 오래 남았다.']],
 [['다리 아래를 관찰한다',{river:2,stone:1},'물의 높이와 다리의 그늘을 함께 기록했다.'],['마을 어른에게 묻는다',{people:2,river:1},'구전된 지명이 현장 표지와 맞물렸다.'],['기와의 무늬를 스케치한다',{stone:2,people:1},'기와의 반복에서 이 고장의 손길을 찾았다.']],
 [['강변의 변화를 잰다',{river:2},'흐름이 바뀐 자리에 작은 모래톱을 표시했다.'],['사람이 모이는 곳을 적는다',{people:2},'잠깐의 만남도 지역의 생활 지도에 남겼다.'],['돌의 마모를 비교한다',{stone:2},'같은 돌도 햇빛과 발걸음에 다르게 닳았다.']],
 [['비 온 뒤의 냄새를 기록한다',{river:2,people:1},'비가 지나간 뒤 길의 표정이 선명해졌다.'],['시장 입구의 소리를 듣는다',{people:2},'호객 소리와 버스 소리가 한 박자로 겹쳤다.'],['문루의 축을 맞춘다',{stone:2,river:1},'문루가 가리키는 방향을 다음 구간의 기준으로 삼았다.']],
 [['물가의 생물을 기다린다',{river:2},'잠시 멈추자 보이지 않던 생명이 모습을 드러냈다.'],['길손의 이동을 그린다',{people:2,river:1},'사람의 흐름이 지형의 쓰임을 보여 주었다.'],['벽돌의 층을 센다',{stone:2},'쌓은 순서가 수리와 시간을 함께 말해 주었다.']],
 [['배수로를 따라간다',{river:2,stone:1},'물이 빠지는 길에서 마을의 낮은 곳을 발견했다.'],['공방의 손을 관찰한다',{people:2,stone:1},'만드는 손의 속도가 장소의 리듬을 만들었다.'],['비석의 뒷면을 확인한다',{stone:2,people:1},'앞면에 없는 작은 흔적을 수첩에 남겼다.']],
 [['해 질 무렵의 물빛을 고른다',{river:2},'빛이 바뀌자 같은 강이 다른 결말을 예고했다.'],['돌아오는 사람에게 인사한다',{people:2},'다시 만난 사람과 첫 구간의 이야기를 나눴다.'],['그늘의 길이를 비교한다',{stone:2,river:1},'그늘은 시간이 흐른 방향을 알려 주는 눈금이었다.']],
 [['다음 물길을 먼저 표시한다',{river:2,stone:1},'아직 걷지 않은 물길까지 지도에 점선으로 남겼다.'],['마을의 약속을 적는다',{people:2,river:1},'지역의 약속은 다음 방문자가 이어야 할 기록이었다.'],['보존할 돌을 표시한다',{stone:2,people:1},'작은 표식 하나가 장소를 지키는 약속이 되었다.']],
 [['세 물길이 만나는 곳을 선택한다',{river:3},'흐름을 따라온 아홉 구간이 하나의 물길로 이어졌다.'],['사람들의 목소리가 남은 곳을 선택한다',{people:3},'현장의 목소리를 모아 다음 사람에게 건넸다.'],['가장 오래된 돌 앞에서 마친다',{stone:3},'시간의 흔적을 끝까지 따라가 답사 수첩을 닫았다.']],
];
const REGIONS = {강원:'산과 물이 만나는 현장',경남:'남쪽 바다와 마을의 현장',경북:'강과 오래된 길의 현장',전남:'섬과 장터가 이어지는 현장',전북:'들판과 성곽의 현장',충남:'강과 포구의 현장',충북:'계곡과 읍내의 현장',제주:'바람과 돌의 현장'};
const clean = value => String(value || '').slice(0,160);
const regionOf = id => String(id || '').split(' ')[0] || '전국';
const fresh = (routeId, region) => ({routeId:clean(routeId),region:clean(region || REGIONS[regionOf(routeId)] || '지역 현장'),segment:0,score:{river:0,people:0,stone:0},notes:[],choices:[]});
function normalize(saved) {
  if (!saved.trailJournal || typeof saved.trailJournal !== 'object' || Array.isArray(saved.trailJournal)) saved.trailJournal = {};
  const j = saved.trailJournal;
  if (!j.endings || typeof j.endings !== 'object' || Array.isArray(j.endings)) j.endings = {};
  if (!j.completed || typeof j.completed !== 'object' || Array.isArray(j.completed)) j.completed = {};
  for (const [routeId, records] of Object.entries(j.completed)) {
    if (!Array.isArray(records)) delete j.completed[routeId];
  }
  if (j.active && (!j.active.routeId || !Number.isInteger(j.active.segment) || j.active.segment < 0 || j.active.segment > SEGMENTS)) j.active = null;
  return j;
}
function ending(score) {
  const order = ['river','people','stone'];
  return Object.entries(score).sort((a,b) => b[1] - a[1] || order.indexOf(a[0]) - order.indexOf(b[0]))[0][0];
}
export function createTrailJournal(saved = {}) {
  const j = normalize(saved);
  const choose = index => {
    const a = j.active, opts = OPTIONS[a && a.segment];
    if (!a || !opts || !Number.isInteger(index) || !opts[index]) return null;
    const item = opts[index], label = item[0], effect = item[1], observation = item[2];
    Object.entries(effect).forEach(([key,n]) => { a.score[key] = (a.score[key] || 0) + n; });
    a.notes.push(observation); a.choices.push(index); a.segment++;
    const ev = {segment:a.segment,label,observation,routeId:a.routeId,complete:false,reward:null};
    if (a.segment === SEGMENTS) {
      const kind = ending(a.score), key = a.routeId + '|' + kind, first = !j.endings[key];
      j.endings[key] = j.endings[key] || Date.now();
      const record = {routeId:a.routeId,region:a.region,ending:kind,score:{...a.score},notes:[...a.notes],choices:[...a.choices],at:Date.now()};
      (j.completed[a.routeId] ||= []).push(record); j.last = record; j.active = null;
      ev.complete = true; ev.ending = kind; ev.firstEnding = first; ev.reward = first ? {xp:80,won:700} : {xp:0,won:0};
    }
    return ev;
  };
  const start = (routeId, region) => { if (j.active) return null; j.active = fresh(routeId,region); return j.active; };
  const replay = routeId => start(routeId,regionOf(routeId));
  const stop = () => { j.active = null; };
  const endingsFor = routeId => Object.keys(j.endings).filter(k => k.startsWith(clean(routeId) + '|')).map(k => k.split('|')[1]);
  // Completed observations are immutable history: the latest record is used for
  // review, while ending keys remain the reward idempotency boundary.
  const historyFor = routeId => (Array.isArray(j.completed[clean(routeId)]) ? j.completed[clean(routeId)] : []).map(record => ({
    ...record, score: {...record.score}, notes: [...record.notes], choices: [...record.choices],
  }));
  const review = routeId => {
    const history = historyFor(routeId);
    return history.length ? history[history.length - 1] : null;
  };
  const collection = routeId => endingsFor(routeId).map(kind => ({
    kind, label: ENDINGS[kind], firstAt: j.endings[clean(routeId) + '|' + kind],
  }));
  const progress = routeId => { const a = j.active; return a && a.routeId === routeId ? {segment:a.segment,total:SEGMENTS,notes:[...a.notes]} : {segment:0,total:SEGMENTS,notes:[]}; };
  const card = (routeId, region, onChoice, onStart, onReview, onStop) => {
    const a = j.active;
    if (a && a.routeId !== routeId) {
      return {got:false,title:'📓 세 길 답사기 (다른 답사 진행 중)',
        desc:'<b>' + a.region + '</b><br>현재 ' + a.routeId + ' 답사가 ' + a.segment + '/' + SEGMENTS + '구간 진행 중이에요. 먼저 현재 답사를 이어가거나 취소하세요.',
        btns:[['▶ 현재 답사로 돌아가기',() => onStart && onStart(a.routeId,a.region)],['🛑 현재 답사 취소',() => onStop && onStop()]]};
    }
    if (a && a.routeId === routeId) {
      const opts = OPTIONS[a.segment];
      const notes = a.notes.length ? a.notes.map((n,i) => '✅ ' + (i + 1) + '. <span>' + n + '</span>').join('<br>') : '아직 관찰 기록이 없어요.';
      return {got:false,title:'📓 세 길 답사기 ' + a.segment + '/' + SEGMENTS,desc:'<b>' + a.region + '</b><br>구간 ' + (a.segment + 1) + ': 현장을 관찰하고 다음 길을 고르세요.<br>' + notes,btns:opts.map((item,i) => [item[0],() => onChoice && onChoice(a.segment,i)])};
    }
    const endings = endingsFor(routeId), last = j.last && j.last.routeId === routeId ? j.last : null;
    const collected = endings.length ? '<br>수집: ' + endings.map(k => '✅ ' + ENDINGS[k]).join('<span>, </span>') : '';
    const recent = last ? '<br>최근 결말: <span>' + ENDINGS[last.ending] + '</span>' : '';
    const btns = [[last ? '▶ 다른 선택으로 재답사' : '▶ 답사 시작',() => onStart && onStart(routeId,region)]];
    if (last) btns.push(['↩️ 마지막 기록 돌아보기',() => onReview && onReview(review(routeId))]);
    if (endings.length) btns.push(['📚 이 경로 결말 모아보기',() => onReview && onReview({collection:collection(routeId),history:historyFor(routeId)})]);
    return {got:endings.length >= 3,title:'📓 세 길 답사기 (' + endings.length + '/3 결말)',desc:'<b>' + (region || REGIONS[regionOf(routeId)] || '지역 현장') + '</b><br>현장 선택 9구간을 이어 세 가지 결말을 모아요.' + recent + collected,btns};
  };
  return {saved,get state(){return j;},get active(){return j.active;},start,replay,choose,stop,progress,endingsFor,historyFor,review,collection,card,get endings(){return Object.keys(j.endings);},get last(){return j.last || null;}};
}
