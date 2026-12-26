// The name of a village as the bus stop in front of it gives it. Only names that say themselves what they are count: "... 마을", "... 리", "... 1리", or the
// name in front of "마을회관" (village hall) and "경로당" (senior hall). Anything else, a school, a bridge, a bare word, gives no name and so no stone.
const TAIL = '(?:입구|앞|정류장)?(?:\\(.*\\))?$';
const SAID = new RegExp('^([가-힣]{1,6}(?:\\d{1,2})?(?:마을|리))' + TAIL);
const HALL = new RegExp('^([가-힣]{2,6}(?:\\d{1,2}리)?) ?(?:마을 ?회관|경로당|노인회관)' + TAIL);
// kinds of quarters, junctions and buildings that end the same way
const COMMON = /^(?:새|전원|실버|체험|농촌|민속|한옥|문화|예술|생태|신|구|윗|아랫)마을$|거리|오리$|로타리|머리$|다리$|항아리|개나리|자리$|유리$|소리$|요리$|정리$|울타리|병아리|밸리$|빌리$|트리$/;

/** 'ㅇㅇ리', 'ㅇㅇ마을' or '' */
export function villageName(stop) {
  const text = stop.trim();
  const hall = HALL.exec(text);
  let name = hall?.[1];
  if (name && !/(?:마을|리)$/.test(name)) name += '마을';
  name ||= SAID.exec(text)?.[1];
  return !name || COMMON.test(name) ? '' : name;
}
