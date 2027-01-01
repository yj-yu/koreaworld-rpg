export const dishes = [
  ['짜장면', 'Jajangmyeon'],
  ['짬뽕', 'Jjamppong'],
  ['볶음밥', 'Fried rice'],
  ['군만두', 'Fried dumplings'],
  ['울면', 'Ulmyeon'],
  ['탕수육', 'Sweet and sour pork']
];

// A folded receipt gives clues about the dishes from left to right.
// first and last use 1-based places, adjacent and before use dish IDs.
export const tables = [
  {
    guests: [['빵집 주인', 'Baker'], ['옆집 학생', 'Student'], ['기사님', 'Driver']],
    clues: [['seat',0,1],['before',2,1]],
    toast: ['면이 불기 전에 앉아요. 내일 아침 빵은 제가 구울게요.',
      'Sit down before the noodles go soft. Breakfast is on me tomorrow.']
  },
  {
    guests: [['조수', 'Assistant'], ['사진가', 'Photographer'], ['현상사', 'Printer']],
    clues: [['beside',0,2],['before',1,2],['not',0,3]],
    toast: ['빈 상자에 올린 카메라로 첫 단체 사진을 찍었어요.',
      'The camera on a box just took our first group portrait.']
  },
  {
    guests: [['꽃집 친구', 'Florist'], ['화분 주인', 'Grower'], ['관리인', 'Caretaker'], ['기사님', 'Driver']],
    clues: [['before',3,1],['beside',2,0],['not',2,1],['seat',3,1],['before',0,2],['not',1,4]],
    toast: ['창가의 화분 사이에 젓가락을 꽂아 작은 팻말을 세웠어요.',
      'A spare chopstick holds a plant label by the window.']
  },
  {
    guests: [['가마지기', 'Kiln keeper'], ['도예가', 'Potter'], ['후배', 'Apprentice'], ['이웃', 'Neighbour']],
    clues: [['gap',0,3],['before',2,1],['before',3,0],['beside',0,1],['not',3,2]],
    toast: ['조금 비뚤어진 찻잔에 차를 나눠 마셔요.',
      'We share tea from a set of slightly crooked cups.']
  },
  {
    guests: [['동생', 'Younger sibling'], ['언니', 'Older sibling'], ['친구', 'Friend'],
      ['아버지', 'Dad'], ['기사님', 'Driver']],
    clues: [['gap',3,0],['before',3,0],['beside',2,1],['before',1,2],
      ['not',4,1],['before',4,0],['not',3,3]],
    toast: ['각자 방이 생겨도 저녁은 늘 이 자리에서 같이 먹기로 했어요.',
      'Even with separate rooms, we promise to eat dinner here together.']
  },
  {
    guests: [['재단사', 'Tailor'], ['수선집 주인', 'Mender'], ['손님', 'Customer'],
      ['옆집 아이', 'Child next door'], ['조카', 'Niece']],
    clues: [['beside',4,2],['before',2,4],['gap',1,3],['before',3,1],
      ['before',0,4],['not',3,2],['not',0,1]],
    toast: ['새 작업실 첫 손님은 소매 단추를 잃어버린 옆집 아이예요.',
      'A child from next door with a missing cuff button is our first visitor.']
  },
  {
    guests: [['독자', 'Reader'], ['작가', 'Writer'], ['책방 주인', 'Bookseller'],
      ['편집자', 'Editor'], ['시인', 'Poet'], ['이웃', 'Neighbour']],
    clues: [['gap',3,5],['gap',1,4],['before',5,3],['beside',2,0],
      ['before',0,2],['before',1,4],['before',3,0],['not',5,2],['not',1,1]],
    toast: ['주문서 뒷면에 이달의 독서 모임 날짜를 적었습니다.',
      'The date of our next book club goes on the back of the receipt.']
  },
  {
    guests: [['손자', 'Grandson'], ['할머니', 'Grandma'], ['삼촌', 'Uncle'],
      ['어머니', 'Mum'], ['할아버지', 'Grandpa'], ['손녀', 'Granddaughter']],
    clues: [['gap',0,3],['beside',5,4],['gap',2,1],['before',0,3],
      ['before',4,5],['before',1,2],['not',4,1],['not',0,1],['not',1,2]],
    toast: ['가장 어린 식구가 새집에서 처음으로 키를 쟀어요. 자 끝에 오늘 날짜를 남겨요.',
      'The youngest gets measured first. We mark today on the wooden ruler.']
  }
];
