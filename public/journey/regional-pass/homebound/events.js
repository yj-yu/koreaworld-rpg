// A stop is chosen before seeing the next pair of updated travel times.
const breaks = [
  {
    prompt:['뒷자리에서 아이가 책을 덮어요. 속이 좀 울렁거린대요.',
      'Your child closes the book. The ride feels queasy.'],
    choices:[
      {label:['쉼터 벤치에서 바람 쐬기','Get fresh air on a bench'],minutes:18,rest:true,effect:{driver:10,child:24,gran:8}},
      {label:['창밖의 빨간 차 찾기','Spot red cars outside'],minutes:0,effect:{child:6,gran:3}}
    ]
  },
  {
    prompt:['할머니가 다리를 좀 펴고 싶어 하세요. 휴게소 주차장에 줄이 길어요.',
      'Gran needs to stretch. Cars are queuing at the rest area.'],
    choices:[
      {label:['주차하고 천천히 한 바퀴','Park and take a slow walk'],minutes:32,rest:true,effect:{driver:18,child:11,gran:30}},
      {label:['다음 쉼터까지 가기','Wait for the next stop'],minutes:0,effect:{gran:-12}}
    ]
  },
  {
    prompt:['아침밥을 거른 아이가 배고프대요. 할머니는 따뜻한 국물이 생각난대요.',
      'Your child skipped breakfast. Gran could use some hot soup.'],
    choices:[
      {label:['식당에서 아침 먹기','Sit down for breakfast'],minutes:35,rest:true,effect:{driver:17,child:29,gran:24}},
      {label:['도착해서 같이 먹기','Eat when you arrive'],minutes:0,effect:{child:-14,gran:-6}}
    ]
  },
  {
    prompt:['졸음쉼터에 도착했어요. 아이는 이제 막 잠들었어요.',
      'You pull into a rest stop. Your child has just fallen asleep.'],
    choices:[
      {label:['주차하고 잠깐 눈 붙이기','Park for a nap'],minutes:25,rest:true,effect:{driver:32,child:12,gran:6}},
      {label:['다 같이 내려서 기지개 켜기','Everyone out for a stretch'],minutes:12,rest:true,effect:{driver:15,child:-7,gran:17}}
    ]
  },
  {
    prompt:['집에서 전화가 왔어요. 식구들이 다 모였는데 먼저 상을 차릴까요?',
      'The family calls. Everyone else is there. Should they serve lunch?'],
    choices:[
      {label:['먼저 드시라고 전하고 차 한 잔','Tell them to start and stop for tea'],minutes:22,rest:true,effect:{driver:14,child:5,gran:22}},
      {label:['아이가 도착 시간을 알려 주기','Let your child give the ETA'],minutes:0,effect:{child:8,gran:3}}
    ]
  }
];

const packed = {
  label:['남은 도시락 한 개 나누기','Share one packed lunch'],
  minutes:10, snack:true, effect:{driver:6,child:18,gran:10}
};

export function encounter(state) {
  const scene = breaks[state.index-1];
  return {
    prompt:scene.prompt,
    choices:state.snacks && state.index<=3 ? [...scene.choices,packed] : scene.choices
  };
}
