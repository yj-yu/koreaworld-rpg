// 빼앗긴 차에서 나오는 사람의 옷과 말 (번들 밖 모듈). 구급차에서는 구급대원, 소방차에서는 소방관, 견인차와 청소차에서는 작업복 기사가 나온다.
// 버스에서는 셔츠와 조끼를 입은 기사가 나온다. 경찰, 경찰특공대는 carjack.js uniformOf와 npc/citizen-double.js가 정한다. 옷은 근무복(jobs/wear.js)을 함께 쓰고, 색과 모양은 추정이다.
import { medic, firefighter, works, crew } from '../jobs/wear.js';
import { dress as rider } from '../traffic-ext/scooter-people.js';

// 운전석에 앉은 소방관은 방화복 차림이고 공기호흡기는 메지 않는다
const engine = (p, look) => { const w = firefighter(p, look); w.gear.chest = ['bands']; return w; };
const cleaner = works({ cloth: '#2f3b36', vest: '#b4d61e', hat: ['cap', '#2f3b36'] });
const duty = crew({ shirt: '#c3d2e0', vest: '#26344c' });
// 시내버스, 고속버스 기사: 셔츠와 넥타이, 니트 조끼. 겨울에도 외투는 벗고 몬다
const driver = (p, look) => { const w = duty(p, look); w.gear.wear = [p.body === 'm' ? 'shirt-tie #c3d2e0' : 'shirt #c3d2e0', 'vest-knit #26344c']; return w; };
const WEAR = {
  ambulance: medic, firetruck: engine, garbage: cleaner, sweeper: cleaner,
  tow: works({ cloth: '#2b3038', vest: '#d2560f' }), enforce: works({ cloth: '#232d40', vest: '#c3da2a', hat: ['cap', '#232d40'], gloves: '#1d1f22' }),
};

/** 이 차에서 나오는 사람의 옷: dress(look, id) -> { profile, opts }. 사복이면 null */
export function wearOf(ag) {
  if (ag.im?.riderSlots) { const f = rider(ag.im.name + '-' + ag.slot); return look => f(look); } // 안장에 앉아 있던 그 사람, 헬멧째
  const wear = Object.hasOwn(WEAR, ag.kind) ? WEAR[ag.kind] : ag.isBus || ag.hw ? driver : null; if (!wear) return null;
  return (look, id) => {
    const seed = look.hashOf(id), f = seed % (ag.kind === 'ambulance' ? 3 : 10) === 0, age = 26 + seed % 24, profile = look.archAvatar({ uuid: id, age }, 'kr-office-' + (f ? 'f' : 'm'));
    if (!f) profile.hair = 'm-crop';
    return { profile, opts: { id, age, ...wear(profile, look) } };
  };
}

const JOB = ['회사 차예요!', '일하는 차를 왜 가져가요!', '경찰 불러요!!'];
const LINES = {
  ambulance: ['구급차예요! 내리세요!', '환자한테 가야 하는 차예요!', '상황실, 구급차를 빼앗겼습니다!'],
  firetruck: ['소방차예요! 내리세요!', '불 끄러 가야 하는 차예요!', '상황실, 소방차를 빼앗겼습니다!'],
  garbage: JOB, sweeper: JOB, tow: JOB, enforce: JOB,
};
/** 그 사람이 외치는 말. 정해 둔 말이 없으면 null */
export const linesOf = kind => (Object.hasOwn(LINES, kind) ? LINES[kind] : null);
