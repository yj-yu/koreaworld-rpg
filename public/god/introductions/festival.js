import { catalog, modes } from './travel-log.js';

// Each episode connects a solo request with its duet and case file.
// Additional shifts are placed where their equipment comes into play.
export const episodes = [
  {
    title: ['접힌 악보', 'A folded score'],
    opening: ['서점 문틈에 낀 악보 한 장. 후렴 부분만 누가 오려 갔습니다.',
      'A sheet of music is caught in the bookshop door. Someone cut out the chorus.'],
    ending: ['단장이 두 장을 맞댑니다. 접힌 자국을 펴자 뒷면에 객석 배치가 나타납니다.',
      'The director joins the sheets. The creases unfold into a seating plan on the back.'],
    crew: 0, alerts: 0, relay: 0,
  },
  {
    title: ['핀 하나의 행방', 'The missing pin'],
    opening: ['어깨선에 붙인 쪽지는 남았는데 옷핀과 분장실 열쇠가 보이지 않습니다.',
      'The shoulder tag is still there, but the pin and the dressing room key are gone.'],
    ending: ['재봉사가 주머니 안감을 뒤집자 옷핀에 매달린 열쇠가 짤랑거립니다.',
      'The tailor turns the pocket inside out. A key jingles on the missing pin.'],
    crew: 1, alerts: 1, relay: 2,
  },
  {
    title: ['해가 지기까지', 'Until dusk'],
    opening: ['낮에 고른 필터를 끼우자 객석에서 배우의 얼굴이 푸르게 보입니다.',
      'With the daylight filters in place, faces on stage look blue from the seats.'],
    ending: ['나란히 켠 두 전구의 빛이 겹칩니다. 객석 맨 뒤에서도 배우의 볼이 붉습니다.',
      'Two lamps overlap. Even from the back row the actor has rosy cheeks.'],
    relay: 8,
  },
  {
    title: ['잉크가 마르기 전', 'Before the ink dries'],
    opening: ['초대장과 호외에 찍힌 공연 시간이 다릅니다. 다음 쇄를 잠시 멈춰 보세요.',
      'The invitation and the extra edition disagree on showtime. Hold the next print run.'],
    ending: ['마지막 초대장까지 시간이 맞습니다. 인쇄소 주인이 파란 잉크로 확인 도장을 찍습니다.',
      'Every invitation now agrees. The printer stamps the last one in blue ink.'],
    alerts: 2, relay: 3,
  },
  {
    title: ['빵 봉투 속 사연', 'Letters in bread bags'],
    opening: ['청취자 사연이 빵과 함께 배달됐어요. 방송이 시작되기 전 순서를 맞추세요.',
      'Listener letters arrived with the bread. Sort them before the studio goes live.'],
    ending: ['마지막 편지를 읽자 빵집에서 전화가 옵니다. 라디오 너머로 오븐 종이 울립니다.',
      'The bakery calls as the final letter is read. An oven bell rings over the radio.'],
    alerts: 5, relay: 1,
  },
  {
    title: ['정원의 두 향기', 'Two garden scents'],
    opening: ['합창단이 주문한 장미에 다른 꽃집의 리본이 매여 있습니다.',
      'The choir’s roses are tied with a ribbon from a different florist.'],
    ending: ['꽃집 두 곳이 함께 준비한 선물이었습니다. 합창단은 답례로 정원에서 노래합니다.',
      'It was a joint gift from both shops. The choir sings in the garden to thank them.'],
    crew: 2, alerts: 3, relay: 5,
  },
  {
    title: ['책등의 빈칸', 'A gap on the shelf'],
    opening: ['전시 도록에서 첫 공연 사진이 빠졌습니다. 책등에 붙었던 번호표를 찾아보세요.',
      'The exhibition catalogue is missing a photograph of the first show. Look for the spine label.'],
    ending: ['사진 속 어린 단원이 오늘의 합창단장입니다. 도록 옆에 그날의 입장권도 놓입니다.',
      'A child in the photo is today’s choir director. An old ticket goes on display beside the book.'],
    alerts: 4,
  },
  {
    title: ['손으로 건넨 소식', 'News by hand'],
    opening: ['현장 소리가 끊겼습니다. 화면 속 손짓과 자막만으로 다음 순서를 전해야 합니다.',
      'The venue audio drops out. Hands and captions must carry the next announcement.'],
    ending: ['통역사가 손을 흔들자 관객도 두 손을 흔듭니다. 소리가 돌아오기 전 첫 박수가 터집니다.',
      'The interpreter waves. The crowd waves back in silent applause before the sound returns.'],
    alerts: 8, relay: 7,
  },
  {
    title: ['비 온 뒤의 골목', 'After the shower'],
    opening: ['소나기에 길 안내 화살표가 번졌어요. 갈림길마다 남은 꽃잎을 따라가세요.',
      'Rain has blurred the arrows. Follow the petals left at each turn.'],
    ending: ['꽃잎이 끝난 곳에서 해설사가 기다립니다. 마른 우산 아래 작은 손지도가 있습니다.',
      'The guide waits at the end of the trail, sheltering a hand-drawn map under an umbrella.'],
    crew: 3, alerts: 6,
  },
  {
    title: ['옥상으로 가는 필름', 'Film for the rooftop'],
    opening: ['상영관 계단에서 필름 통이 열렸습니다. 흩어진 장면의 순서를 복원하세요.',
      'A film can opened on the stairs. Put the scattered scenes back in order.'],
    ending: ['하얀 벽에 서점 문이 나타납니다. 필름 첫 장면은 오늘 아침의 골목입니다.',
      'The bookshop door appears on the white wall. The film opens on this morning’s alley.'],
    relay: 4,
  },
  {
    title: ['두 번째 무대', 'A second stage'],
    opening: ['상영 뒤 갑자기 앙코르가 잡혔습니다. 접어 둔 무대를 다시 펼 시간입니다.',
      'An encore is announced after the screening. Unfold the stage again.'],
    ending: ['새 자막이 마지막 노래에 맞습니다. 계단에 앉은 아이도 한 줄씩 따라 읽습니다.',
      'Fresh captions match the final song. A child on the steps reads along.'],
    crew: 4, alerts: 7, relay: 6,
  },
  {
    title: ['마지막 불빛', 'The last light'],
    opening: ['꽃차가 모퉁이를 돌면 폐막 종을 울려야 합니다. 객석과 옥상의 신호를 맞추세요.',
      'The closing bell must ring as the float turns the corner. Match the rooftop and audience signals.'],
    ending: ['종이 울리자 책방까지 차례로 불이 켜집니다. 문틈에는 내년 악보 한 장이 끼어 있습니다.',
      'Lights come on all the way to the bookshop as the bell rings. Next year’s score is tucked in the door.'],
    crew: 5, alerts: 9, relay: 9,
  },
];

export const sections = episodes.map((episode, i) => {
  const assignments = { solo: i, pair: i, cases: i, ...episode };
  return ['solo', 'crew', 'relay', 'pair', 'alerts', 'cases'].filter(mode => assignments[mode] != null)
    .map(mode => {
      const index = assignments[mode];
      const stage = catalog[mode][index];
      return { mode, index, chapter: i, key: mode + '/' + index, title: stage.title ?? [stage.ko, stage.en] };
    });
});

// Use only already-validated live sessions. Do not re-run the route
// solver or enumerate case witnesses each time the directory opens.
function stateOf(mode, data) {
  if (!data) return 'new';
  const proof = {
    crew: () => data[1],
    solo: () => data[2].length,
    pair: () => data[0][2].length,
    cases: () => data[0][2],
    alerts: () => data[0][2],
    relay: () => data[3],
  };
  return proof[mode]() ? 'done' : 'started';
}

export function programme(ports) {
  const chapters = sections.map(rows => {
    const entries = rows.map(row => ({ ...row, state: stateOf(row.mode, ports[row.mode].read(row.index)) }));
    const done = entries.filter(e => e.state === 'done').length;
    return { entries, done, complete: done === entries.length };
  });
  const all = chapters.flatMap(c => c.entries);
  const done = all.filter(e => e.state === 'done').length;
  const active = all.filter(e => e.state === 'started');
  const next = active[0] ?? all.find(e => e.state === 'new');
  const totals = modes.map(mode => ({ mode, total: catalog[mode].length,
    done: all.filter(e => e.mode === mode && e.state === 'done').length }));
  return { chapters, all, totals, done, active, next };
}

export function matching(entries, query, mode, state) {
  const clean = s => s.normalize('NFKC').toLowerCase().replace(/\s+/gu, '');
  const needle = clean(query);
  return entries.filter(e => (!mode || e.mode === mode) && (!state || e.state === state) &&
    (!needle || e.title.some(t => clean(t).includes(needle))));
}
