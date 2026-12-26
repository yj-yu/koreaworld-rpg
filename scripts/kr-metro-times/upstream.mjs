// Where the provincial urban rail times come from, pinned to one upstream commit.
//   iseohyun/transit countries/kr/subway/schedules.json: per line, first and last train, trains a day and the
//   running time of every link, reduced from the national urban rail standard data (도시철도 표준데이터, 운행정보,
//   Ministry of Land, Infrastructure and Transport and Korea National Railway). Upstream sources.json names the
//   licence of that source (id kr-subway-standard) as KOGL Type 1; scripts/bake-kr-metro-times.mjs refuses to
//   bake if the fetched sources.json says anything else.
export const UPSTREAM = {
  repo: 'iseohyun/transit',
  commit: '7e18f771f700eee5c8331ecd2150be90a9c7b597',
  sourceId: 'kr-subway-standard',
  license: 'KOGL Type 1',
  attribution: '국토교통부, 국가철도공단 도시철도 표준데이터 (공공누리 제1유형), iseohyun/transit',
  files: {
    schedules: ['countries/kr/subway/schedules.json', '06ca1d012537913f5378593e9480f7617742048327473d9b46793c0196fcb5cb'],
    sources: ['sources.json', null],
  },
};
export const rawUrl = file => `https://raw.githubusercontent.com/${UPSTREAM.repo}/${UPSTREAM.commit}/${file}`;

// Lines baked, by city file. key is the line name the walkable metro uses (public/metro/metro-path.js
// regionalStations: '부산 1호선' -> '부산1'; the others as app-ext/subway.js REGIONAL_METRO_LINES).
//   skip: nodes of the upstream graph that are not passenger stations (the two Gwangju depots).
//   cut: one link upstream derived between stations that are not neighbours on the operator's line (12 minutes
//        one way only, between two stations six stops apart on Daegu line 3). Left out, not corrected.
//   aka: the name this game or the operator uses -> the abbreviated name upstream keys the station by.
export const LINES = {
  busan: {
    'busan-1': { key: '부산1', name: '부산 1호선' },
    'busan-2': { key: '부산2', name: '부산 2호선', aka: { '국제금융센터,부산은행': '국제금융.부산은행' } },
    'busan-3': { key: '부산3', name: '부산 3호선' },
    'busan-4': { key: '부산4', name: '부산 4호선' },
    'busan-bgl': { key: '부산김해', name: '부산김해경전철' },
    'busan-donghae': { key: '동해', name: '동해선' },
  },
  daegu: {
    'daegu-1': { key: '대구1', name: '대구 1호선' },
    'daegu-2': { key: '대구2', name: '대구 2호선' },
    'daegu-3': { key: '대구3', name: '대구 3호선', cut: ['서문시장>수성구민운동장'], aka: { 청라언덕: '청라언덕3', 명덕: '명덕3' } },
  },
  daejeon: { 'daejeon-1': { key: '대전1', name: '대전 1호선' } },
  gwangju: {
    'gwangju-1': { key: '광주1', name: '광주 1호선', skip: ['기지사업소', '옥동기지'],
      aka: { '학동,증심사입구': '학동증심사', 금남로4가: '금남4가', 금남로5가: '금남5가', 양동시장: '양동', 김대중컨벤션센터: '컨벤션' } },
  },
};
