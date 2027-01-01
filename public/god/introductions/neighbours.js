import { ties, dist } from '../ripple.js';
import { people } from './crews.js';

// Additional contacts are specific to the street festival. Keep their
// introductions out of the simultaneous rehearsal board.
const guests = [
  ['인쇄소 주인', 'Printer', 37.5663, 126.9262],
  ['라디오 작가', 'Radio writer', 37.566, 126.9334],
  ['꽃집 주인', 'Florist', 37.5666, 126.9187],
  ['도서관 사서', 'Librarian', 37.5689, 126.9239],
  ['수어 통역사', 'Sign interpreter', 37.5697, 126.9332],
  ['마을 해설사', 'Local guide', 37.5707, 126.9191],
  ['상영 기사', 'Projectionist', 37.5719, 126.9271],
  ['축제 진행자', 'Festival host', 37.5732, 126.9172],
];
const connections = [
  [10, 12], [11, 10], [12, 11],
  [13, 14], [14, 15], [15, 13],
  [16, 17], [16, 17], [17, 16], [], [],
];
const extra = guests.map(([displayName, en, lat, lon], i) => ({
  uuid: String(10 + i), displayName, en, anchors: { home: { lat, lon } },
}));
export const neighbours = [...people, ...extra].map((person, i) => {
  if (i < 7) return person;
  return { ...person, rel: connections[i - 7].map((n, j) => [String(n), j ? 'c' : 'f']) };
});

// A visit grants a local introduction. Listen or lend a hand to get a
// longer referral. A friend will vouch for one extra distance band.
export const network = neighbours.map(person => ties(person, {
  who: id => neighbours[id], implied: false,
}).map(({ u, k, at }) => {
  const metres = Math.round(dist(person.anchors.home, at));
  const band = metres <= 350 ? 0 : metres <= 730 ? 1 : 2;
  return { id: Number(u), kind: k, metres, trust: Math.max(0, band - Number(k === 'f')) };
}));

export const favours = [
  ['새 책에 띠지 두르기', 'Wrap the new books'],
  ['취재 수첩 정리하기', 'Sort interview notes'],
  ['반송 우편물 분류하기', 'Sort returned letters'],
  ['화분에 물 주기', 'Water the garden'],
  ['전시 사진 고르기', 'Choose exhibition prints'],
  ['빵 봉투 접기', 'Fold bread bags'],
  ['단추 달기', 'Sew on buttons'],
  ['악보 묶기', 'Bind choir scores'],
  ['무대에 테이프 붙이기', 'Mark the stage'],
  ['조명 필터 정리하기', 'Sort lighting filters'],
  ['포스터 접기', 'Fold posters'],
  ['방송 원고 읽어 주기', 'Read the script aloud'],
  ['꽃다발 포장하기', 'Wrap bouquets'],
  ['반납 도서 꽂기', 'Shelve returned books'],
  ['안내판 고정하기', 'Mount the signs'],
  ['산책로 표식 세우기', 'Put up trail markers'],
];

export const requests = [
  {
    title: ['사라진 후렴', 'The missing refrain'],
    story: ['서점에 두고 간 악보를 첫 연습 전에 돌려주세요.', 'Return a score left in the bookshop before rehearsal.'],
    target: 7, deadline: 30, passes: 0, errands: [],
  },
  {
    title: ['눈금 없는 무대', 'An unmarked stage'],
    story: ['단추를 달아 드리고 무대 감독에게 옷을 건네세요.', 'Sew on buttons and deliver the costume to the stage manager.'],
    target: 8, deadline: 40, passes: 1, errands: [6], breaks: { 6: [11, 19] },
  },
  {
    title: ['빛의 색', 'Colour of light'],
    story: ['기자의 기록을 정리한 뒤 조명 기사에게 색 견본을 가져가세요.', 'File the reporter’s notes and take the swatches to the lighting technician.'],
    target: 9, deadline: 30, passes: 1, errands: [1], noBike: [4],
  },
  {
    title: ['저녁 호외', 'Evening edition'],
    story: ['사진을 골라 인쇄소에 마감 전까지 넘겨주세요.', 'Select the photos and reach the printer before the press starts.'],
    target: 10, deadline: 35, passes: 1, errands: [4], breaks: { 7: [23, 34] },
  },
  {
    title: ['생방송 한 조각', 'A slice of radio'],
    story: ['빵 봉투에 사연을 담아 작가에게 전해주세요.', 'Pack listener stories in bread bags for the radio writer.'],
    target: 11, deadline: 38, passes: 1, errands: [5], breaks: { 2: [0, 10], 8: [20, 28] },
  },
  {
    title: ['커튼콜의 꽃', 'Curtain call flowers'],
    story: ['정원 일을 돕고 악보를 묶은 뒤 꽃집에 들르세요.', 'Help in the garden and bind the music before visiting the florist.'],
    target: 12, deadline: 51, passes: 2, errands: [3, 7], noBike: [7],
  },
  {
    title: ['마을 기록 전시', 'Neighbourhood archive'],
    story: ['사진과 포스터를 준비해 사서에게 전달하세요.', 'Prepare the prints and posters for the library.'],
    target: 13, deadline: 48, passes: 1, errands: [4, 10], breaks: { 10: [26, 35] },
  },
  {
    title: ['보이는 방송', 'Radio in sight'],
    story: ['무대 표시와 원고 연습을 마치고 통역사를 만나세요.', 'Mark the stage and rehearse the script before meeting the interpreter.'],
    target: 14, deadline: 48, passes: 2, errands: [8, 11], noBike: [8, 14],
  },
  {
    title: ['골목 꽃길', 'Petal walk'],
    story: ['조명과 꽃을 준비하고 해설사에게 길을 알려주세요.', 'Prepare lights and flowers for the guide’s evening walk.'],
    target: 15, deadline: 57, passes: 1, errands: [9, 12], breaks: { 3: [0, 12], 9: [20, 32] },
  },
  {
    title: ['옥상 상영회', 'Rooftop screening'],
    story: ['반송 우편과 도서 반납을 돕고 상영 기사를 찾으세요.', 'Help with returned mail and library books, then find the projectionist.'],
    target: 16, deadline: 70, passes: 2, errands: [2, 13], breaks: { 5: [11, 23], 13: [45, 56] },
  },
  {
    title: ['마지막 산책', 'Last walk'],
    story: ['의상과 꽃을 챙겨 산책로에 표식을 세우고 축제 진행자를 만나세요.', 'Prepare costumes and flowers, mark the trail and find the festival host.'],
    target: 17, deadline: 62, passes: 2, errands: [6, 12, 15], noBike: [6, 12],
  },
  {
    title: ['모두를 위한 축제', 'A festival for all'],
    story: ['빵과 악보를 챙기고 안내판을 달아 진행자에게 준비 소식을 전하세요.', 'Pack bread, bind the scores and set up signs before reporting to the host.'],
    target: 17, deadline: 82, passes: 2, errands: [5, 7, 14], breaks: { 7: [25, 36], 10: [47, 52] },
  },
];
