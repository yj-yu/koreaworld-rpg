// Lift equipment on the mapped lines. Only match an operator and a name together.
// Rated throughput assumes full chairs. The crowd decides how many seats are actually taken.
// https://www.mdysresort.com/ski/slope_lift.asp - seats, people/hour, rope speed (m/s).
const muju = {
  보트: [2, 900, 1.8], 요트: [4, 1800, 2], 크루저: [4, 1800, 2],
  '무주 익스프레스': [4, 2400, 5], 라이너: [4, 2400, 5], 카누: [4, 1800, 1.8],
  곤돌라: [8, 2400, 5], 코러스: [4, 2400, 5], 하모니: [6, 2400, 4.2],
  멜로디: [4, 2400, 5], 쌍쌍: [6, 3200, 5], 스쿨버스: [2, 750, 1.5], 에코: [6, 3200, 5],
};

// https://yongpyong.co.kr/kor/skiNboard/introduce.do - seats and people/hour.
// Speeds estimated by class (high speed, fixed grip or cabin). Rainbow is the mapped
// name of the cable car up Balwangsan. Do not infer a lift from a nearby piste.
const yongpyong = {
  골드: [6, 3200, 4.5], 뉴골드: [4, 1800, 2.3], 브릿지: [2, 900, 2.3],
  레드: [4, 2400, 4.5], 뉴레드: [3, 1350, 2.3], 블루: [2, 900, 2.3],
  실버: [4, 1800, 2.3], 메가그린: [6, 3200, 4.5], 그린: [4, 2400, 4.5],
  레인보우: [4, 2400, 4.5], '레인보우 곤돌라': [8, 1800, 6],
};

// https://mapi.wellihillipark.com/webpage/ski/ski03.asp - seconds end to end.
// The mapped Bravo is closer in length to New Bravo. Leave it alone until identified.
const wellihilli = { 알파: 130, 뉴알파: 125, 델타: 154, 에코: 170, 패밀리: 195, 챌린지: 200, 곤돌라: 285 };

export function equipment(id, lift, length, fallback) {
  if (id === 'wellihilli' && Object.hasOwn(wellihilli, lift.name)) {
    const v = length / wellihilli[lift.name];
    return { ...fallback, v, gap: v * (fallback.gap / fallback.v) };
  }
  const table = id === 'muju' ? muju : id === 'yongpyong' ? yongpyong : null;
  if (!table || !Object.hasOwn(table, lift.name)) return fallback;
  const [seats, hourly, v] = table[lift.name];
  if ((seats === 8) !== (lift.kind === 'gondola')) return fallback;
  return { ...fallback, seats, v, gap: v * (3600 * seats / hourly) };
}
