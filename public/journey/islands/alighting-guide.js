// Pure transition guidance keeps the UI wording separate from route search.
// A land leg immediately after a sea leg is the connecting-bus handoff.
export function alightingGuide(previous, current) {
  if (!previous || previous.land || !current?.land) return null;
  return {
    title: '연계버스 하차 안내',
    body: '하선 후 연계버스 정류장으로 이동하세요.',
    from: current.from,
    to: current.to,
  };
}
