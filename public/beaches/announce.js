// What the loudspeakers say: at the opening of the water, ten minutes before it closes, at the closing, and when the red flag goes up. Pure.
// ESTIMATED: the words and that they are said once.
const SOON = 1 / 6; // hours

/** Keeps what was said. said(state, flag) returns the line to say now, or null. The first look says nothing: one arrives in the middle of the day */
export function createAnnouncer() {
  let last = null;
  return (state, flag) => {
    const now = { swim: state.swim, soon: state.swim && state.closing <= SOON, red: state.swim && flag === 'red' };
    const was = last;
    last = now;
    if (!was) return null;
    if (now.red && !was.red) return { text: '📢 파도가 높아 입수를 금지합니다. 모두 물 밖으로 나와 주세요' };
    if (now.soon && !was.soon) return { text: '📢 10분 뒤 {h}시에 물놀이를 마칩니다. 물 밖으로 나올 준비를 해 주세요', slots: { h: state.to } };
    if (was.swim && !now.swim) return { text: '📢 오늘 물놀이 시간이 끝났습니다. 지금부터는 바다에 들어갈 수 없습니다' };
    if (now.swim && !was.swim) return { text: '📢 지금부터 {h}시까지 물놀이를 할 수 있습니다. 부표 안쪽에서만 놀아 주세요', slots: { h: state.to } };
    return null;
  };
}
