// What stands where, how large it is, when it served, and when one may go in. Facts only; what is estimated is said here and at the board.
// SHIPS. Gunsan: USS LST-849 of the LST-542 class, 100 m by 15 m, commissioned 16 January 1945, acquired 22 December 1958 as Wi Bong, retired 31 December 2006,
//   place 35.98966 N 126.71716 E (Wikipedia "USS LST-849"; museumships.us). Fee and closing day: guides that quote the city, 2026, and its joint ticket (2,000 + 500 +
//   500 + 1,000 won). Hours: Korea Tourism Organization.
// Sapgyo-ho: USS Pender County LST-1080, later Hwa San 679, 100 m by 15 m, acquired 1959, retired 30 November 1999 (Wikipedia; museumships.us), and USS Rogers DD-876,
//   later Jeon Ju 925, launched 20 November 1944, transferred 11 August 1981, retired 31 December 1999, place 36.89139 N 126.82528 E (Wikipedia "USS Rogers"). Size of the
//   destroyer: about 120 m by 12.5 m by the Korea Tourism Organization, 118.9 m by 12.5 m for her sister Jeon Buk (Yonhap, 5 July 2021). Both ships are closed inside for
//   works since August 2026 by a visitor's report of that month, so nobody goes on board here.
// Yeosu: 35.3 m over all, hull 26.24 m, 10.62 m wide, finished on 19 February 2014 (Kyunghyang Shinmun, 21 February 2014). Free, all year.
// Namhae: built by the navy in 1980, given to the county on 31 December 1999, 500 won (Korea Tourism Organization). Its size is ESTIMATED.
// Tongyeong: two turtle ships after the types of the Left Navy of Jeolla and of the Tongjeyeong, the turtle ship that lay in the Han River from 1990 (34 m by 10 m, 6.3 m high,
//   OhmyNews), and a panokseon. Hours and fee: guides of 2025 and 2026. Sizes of the others are ESTIMATED.
// Places in the water and headings are laid along the shore of the game map, ESTIMATED: Sapgyo-ho 43 m and 60 m from the listed point, Yeosu on the open square.
// AIRCRAFT. Which stand at Sacheon: Gyeongnam Shinmun (idxno 647759) and Wikipedia "KAI Aerospace Museum"; which at Gunsan: Seoul Shinmun, 14 November 2012, and the Korea
//   Tourism Organization. Spans, lengths, heights: US Air Force fact sheets (B-29, C-124, F-5A), Museum of Aviation, Georgia (C-54, C-123K, F-4D, T-28A, T-33A), airvectors.net
//   (F-86F), Wikipedia (F-86D). Years in Korea: maily.so/sheldon (T-28A, T-33A, F-86F), Gyeongnam Shinmun (C-54). Hours of Sacheon: guide that quotes the museum, October 2026; its
//   fee was not confirmed and is not told. ESTIMATED: where in the yard each one stands, and its paint. The other thirteen or so aircraft and the vehicles of the yard are left out.
// ENGINES. Where they stand and who built them: internationalsteam.co.uk (list of 2026) and kurogane-rail.jp. Sizes: Wikipedia "Sentetsu Mikasa-class", "Sentetsu
//   Pashiko-class", "China Railways SY". Sammu Park: Kyunghyang Shinmun, 2 August 2000. Hours and fee of Uiwang: guide that quotes the museum, October 2026. ESTIMATED: the spot and heading within each park or yard.
//   Left out: the wreck from Jangdan at Imjingak (no size of what is left), Mika 5 engines and narrow gauge engines (no published size found), Mika 3-129 in the
//   Daejeon cemetery (no place confirmed), Gokseong and Hwabon (models of the game have their engine and station), Jeju Aerospace Museum (its model has the aircraft).
// Left out: Gangneung (the ship was broken up in 2021, the submarine moved away in 2024), Goseong Danghangpo (towed away in 2020), Geoje (gone), Gimpo (the game map already
//   has the outline of that ship as a building).

/** at: [east, south] metres from the place, heading: of the bow, on: 'sea' (y from the water) or 'ground' with lift metres under its water line
 *  board: [east, south] of the board, else it stands at the gate. guess: the sizes are estimated
 *  aircraft: model of planes/types.js; engines: wheels [leading, driving, trailing], drive: radius of the driving wheels, boiler: height of its middle, tender: its length
 *  gate: { z: along the ship, side: 1 port, -1 starboard, gap: metres to the quay }; since, until: years told on the board
 *  fee: won for an adult; hours: { summer, winter, last } with winter from November to February; rest: { week, moves, feast } */
const SUMMER = [9, 18], WINTER = [9, 17];
const plane = (model, ko, type, at, heading, [length, span, high], more) => ({ kind: 'plane', model, ko, type, at, heading, on: 'ground', length, span, high, notes: [], ...more });
const MIKA = { length: 22.035, wide: 3.078, high: 4.507, wheels: [1, 4, 1], drive: .725, boiler: 2.744, tender: 8.4 };
const PASHI = { length: 23.756, wide: 3.17, high: 4.7, wheels: [2, 3, 1], drive: .925, boiler: 2.85, tender: 9.2, deflectors: true };
const SHANGYOU = { length: 21.643, wide: 3.3, high: 4.446, wheels: [1, 4, 1], drive: .685, boiler: 2.68, tender: 8.6 };
const engine = (form, ko, at, heading, more) => ({ kind: 'engine', ko, type: '증기기관차', at, heading, on: 'ground', lift: .42, ...form, ...more });
const F86F = [11.4, 11.3, 4.5], F5A = [14.4, 7.9, 4.0];
export const SITES = {
  gunsan: {
    ko: '진포해양테마공원', lat: 35.98966, lon: 126.71716, fee: 1000, hours: { summer: SUMMER, winter: WINTER, last: .5 }, rest: { week: 1 },
    walk: { at: [-46, 6], heading: 117, half: 42, wide: 5 },
    show: [
      { kind: 'lst', ko: '위봉함', type: '상륙함', at: [0, 0], heading: 117, on: 'sea', length: 100, beam: 15.2, number: '676', since: 1945, until: 2006, gate: { z: -8, side: -1, gap: 6 },
        notes: ['1945년 1월에 취역한 배입니다. 1958년 12월에 우리 해군이 넘겨받았습니다'] },
      plane('f86', 'F-86F', '제트 전투기', [-52, 42], 30, F86F, { notes: ['1955년에 들여온 우리 공군의 첫 제트 전투기입니다'] }),
      plane('f5', 'F-5A', '제트 전투기', [-34, 50], 30, F5A),
    ],
  },
  sapgyo: {
    ko: '삽교호 함상공원', lat: 36.89139, lon: 126.82528, hours: { summer: SUMMER, winter: WINTER, last: 1 }, rest: { week: 1, moves: true, feast: true }, works: true,
    walk: { at: [-60, 42], heading: 139, half: 40, wide: 5 },
    show: [
      { kind: 'lst', ko: '화산함', type: '상륙함', at: [-17, 55], heading: 319, on: 'sea', length: 100, beam: 15.2, number: '679', until: 1999, gate: { z: 8, side: 1, gap: 12 },
        notes: ['1959년에 우리 해군이 넘겨받았습니다'] },
      { kind: 'destroyer', ko: '전주함', type: '구축함', at: [-3, 43], heading: 319, on: 'sea', length: 119, beam: 12.5, number: '925', since: 1945, until: 1999, board: [-50, 30],
        notes: ['1944년 11월에 진수한 배입니다. 1981년에 우리 해군이 넘겨받았습니다'] },
    ],
  },
  yeosu: {
    ko: '이순신광장', lat: 34.7396, lon: 127.7363, fee: 0, hours: null, rest: null,
    walk: { at: [-42, 25], heading: 95, half: 14, wide: 3 },
    show: [
      { kind: 'turtle', ko: '전라좌수영 거북선', type: '복원 거북선', at: [-40, 15], heading: 95, on: 'ground', lift: 1.15, length: 35.3, hull: 26.24, beam: 10.62, high: 6.4, made: 2014, gate: { z: -5.8, side: 1, gap: 3 },
        notes: ['2012년부터 만들어 2014년 2월에 완성했습니다', '실물 크기이고 속은 2층입니다'] },
    ],
  },
  namhae: {
    // In the game's coastal grid the hard quay extends under the old
    // berth. Keep its entrance and put the estimated hull out in water.
    ko: '남해 거북선전시관', lat: 34.9427, lon: 127.8752, fee: 500, hours: { summer: SUMMER, winter: WINTER, last: .5 }, rest: null,
    walk: { at: [66, 22], heading: 90, half: 20, wide: 3 },
    show: [
      { kind: 'turtle', ko: '남해 거북선', type: '복원 거북선', at: [58, -20], heading: 90, on: 'sea', length: 34, hull: 26, beam: 10, high: 6.3, guess: true, made: 1980, gate: { z: -5.8, side: -1, gap: 21, quay: 7 },
        notes: ['해군이 학자 16명의 고증을 받아 만들었습니다', '해군사관학교에 있다가 1999년 12월 31일에 이곳으로 옮겨 왔습니다'] },
    ],
  },
  tongyeong: {
    ko: '강구안 조선군선', lat: 34.8437, lon: 128.4248, fee: 2000, hours: { summer: SUMMER, winter: [9, 17.5], last: .5 }, rest: { week: 1 },
    walk: { at: [-64, 0], heading: 204, half: 58, wide: 4 },
    show: [
      { kind: 'turtle', ko: '통제영 거북선', type: '복원 거북선', at: [-18, -58], heading: 204, on: 'sea', length: 34, hull: 26, beam: 10, high: 6.4, guess: true, gate: { z: -5.8, side: -1, gap: 6 }, notes: [] },
      { kind: 'turtle', ko: '전라좌수영 거북선', type: '복원 거북선', at: [-35, -20], heading: 204, on: 'sea', length: 35, hull: 26, beam: 10.6, high: 6.4, guess: true, gate: { z: -5.8, side: -1, gap: 6 }, notes: [] },
      { kind: 'panokseon', ko: '판옥선', type: '복원 판옥선', at: [-51, 18], heading: 204, on: 'sea', length: 28, hull: 28, beam: 9.6, guess: true, gate: { z: -6.2, side: -1, gap: 6 }, notes: ['윗집을 올린 조선 수군의 큰 배입니다'] },
      { kind: 'turtle', ko: '한강 거북선', type: '복원 거북선', at: [-68, 56], heading: 204, on: 'sea', length: 34, hull: 26, beam: 10, high: 6.3, made: 1990, gate: { z: -5.8, side: -1, gap: 6 }, notes: ['1990년에 만들어 한강 이촌 나루에 있다가 통영으로 왔습니다'] },
    ],
  },
  sacheon: {
    ko: '항공우주박물관', lat: 35.07148, lon: 128.0629, hours: { summer: SUMMER, winter: WINTER, last: 1 }, rest: { week: 1, moves: true, feast: true },
    walk: { at: [-45, 26], heading: 108, half: 44, wide: 4 },
    show: [
      plane('c124', 'C-124C', '수송기', [-75, 62], 18, [39.6, 53.1, 14.7], { notes: ['1974년 1월에 미국에서 서울로 날아와 여의도에 전시되었습니다'] }),
      plane('b29', 'B-29', '폭격기', [-26, 78], 18, [30.2, 43.05, 8.46], { notes: ['1972년 3월에 18조각으로 나누어 배로 실어 온 비행기입니다'] }),
      plane('c54', 'C-54', '수송기', [-66, 21], 18, [28.6, 35.8, 8.38], { since: 1966, until: 1992, notes: ['대통령 전용기로도 쓰였습니다', '문이 열려 있으면 안에 들어가 볼 수 있습니다'] }),
      plane('c123', 'C-123K', '수송기', [-28, 34], 18, [23.1, 33.5, 10.4]),
      plane('t28', 'T-28A', '훈련기', [-100, 26], 18, [9.75, 12.2, 3.86], { since: 1960, until: 1989 }),
      plane('t33', 'T-33A', '제트 훈련기', [-64, -17], 18, [11.5, 11.9, 3.45], { since: 1955, until: 1994 }),
      plane('f86', 'F-86F', '제트 전투기', [-51, -3], 18, F86F, { notes: ['1955년에 들여온 우리 공군의 첫 제트 전투기입니다'] }),
      plane('f86d', 'F-86D', '제트 전투기', [-37, 2], 18, [12.27, 11.31, 4.57]),
      plane('f5', 'F-5A', '제트 전투기', [-24, 7], 18, F5A),
      plane('f4', 'F-4E', '제트 전투기', [-12, 12], 18, [19.2, 11.7, 5.0]),
    ],
  },
  uiwang: {
    ko: '철도박물관', lat: 37.31415, lon: 126.9507, fee: 4000, hours: { summer: [9.5, 17.5], winter: [9.5, 17], last: .5 }, rest: { week: 1, moves: true, feast: true },
    walk: { at: [2, -9], heading: 88, half: 20, wide: 3 },
    show: [
      engine(PASHI, '파시5형 23호', [2, -17], 88, { made: 1942, notes: ['국가등록문화유산입니다', '이 형식은 이제 이 한 대만 남아 있습니다'] }),
      engine(MIKA, '미카3형 161호', [2, 1], 88, { made: 1939, notes: ['짐을 끌던 기관차입니다'] }),
    ],
  },
  imjingak: {
    ko: '임진각', lat: 37.88954, lon: 126.74019, fee: 0, hours: null, rest: null, walk: { at: [-62, 58], heading: 120, half: 18, wide: 3 },
    show: [engine(MIKA, '미카3형 244호', [-60, 50], 330, { made: 1943, notes: ['짐을 끌던 기관차입니다'] })],
  },
  punggi: {
    ko: '풍기역', lat: 36.87385, lon: 128.52444, fee: 0, hours: null, rest: null, walk: { at: [-32, 13], heading: 95, half: 16, wide: 3 },
    show: [engine(SHANGYOU, '901호', [-32, 21], 95, { made: 1994, until: 2000, notes: ['중국에서 만들어 관광 열차로 들여온 기관차입니다', '점촌역에 있다가 2012년에 풍기로 왔습니다'] })],
  },
  sammu: {
    ko: '삼무공원', lat: 33.4917, lon: 126.492, fee: 0, hours: null, rest: null, walk: { at: [0, -9], heading: 90, half: 18, wide: 3 },
    show: [engine(MIKA, '미카3형 304호', [0, -18], 90, { since: 1944, until: 1976, notes: ['국가등록문화유산입니다', '기차를 보지 못한 섬 어린이들이 볼 수 있게 1978년에 제주로 보냈습니다'] })],
  },
};
