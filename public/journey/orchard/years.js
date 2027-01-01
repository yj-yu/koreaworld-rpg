// Fictional suppliers and demand on the register's actual five-day cycle.
// An ordinary non-leap calendar keeps days aligned with the 3D trees.
import { PICKED, treePickingDay } from '../../grounds/orchards/year.js';
import { marketCalendar } from '../market-directory-core.js';

export const fruit = [
  {
    id:'apple', title:'영주 사과밭', look:11, hold:6,
    brief:'늦사과는 빛이 잘 들어야 고르게 물들어요. 선물 상자에 담을 고운 사과를 남겨 보세요.',
    years:[
      ['warm','sun','birds','gifts'],
      ['chill','dry','gust','juice'],
      ['rain','sun','gust','fair'],
    ],
  },
  {
    id:'pear', title:'나주 배밭', look:8, hold:5,
    brief:'배는 겉에 상처가 나기 쉬워요. 열매에 봉지를 씌우고 수확 전 바람에 대비하세요.',
    years:[
      ['rain','marks','gust','fair'],
      ['warm','dry','birds','gifts'],
      ['chill','marks','gust','gifts'],
    ],
  },
  {
    id:'peach', title:'청도 복숭아밭', look:10, hold:1,
    brief:'복숭아는 금방 물러요. 장날에 맞춰 따거나 보관 설비를 준비하세요.',
    years:[
      ['warm','marks','rainy','juice'],
      ['rain','marks','birds','fair'],
      ['chill','sun','rainy','gifts'],
    ],
  },
  {
    id:'persimmon', title:'창원 단감밭', look:6, hold:4,
    brief:'나무에 너무 많이 달리면 이듬해 힘이 약해져요. 가지가 견딜 수 있는 양을 생각해 보세요.',
    years:[
      ['warm','dry','birds','juice'],
      ['chill','sun','gust','fair'],
      ['rain','dry','birds','gifts'],
    ],
  },
  {
    id:'citrus', title:'서귀포 감귤밭', look:12, hold:5,
    brief:'감귤은 열매를 골라 솎으면 다음 해에도 힘이 남아요. 겨울 장날을 살펴보세요.',
    years:[
      ['warm','sun','gust','fair'],
      ['rain','dry','rainy','juice'],
      ['warm','dry','gust','gifts'],
    ],
  },
  {
    id:'yuja', title:'고흥 유자밭', look:7, hold:4,
    brief:'유자청을 담글 집과 선물을 고르는 손님이 함께 찾아와요. 크기가 다른 과일도 쓸 곳이 있어요.',
    years:[
      ['rain','dry','gust','juice'],
      ['warm','sun','birds','gifts'],
      ['chill','dry','rainy','fair'],
    ],
  },
];

export const weather = {
  warm:'포근한 봄',
  chill:'늦서리 예보',
  rain:'꽃이 필 때 비',
  sun:'강한 햇볕',
  marks:'과피 상처 우려',
  dry:'여름 가뭄',
  gust:'수확 전 강풍',
  birds:'새 떼 출현',
  rainy:'수확기 비',
};

export const customers = {
  fair:{ name:'마을 잔치', demand:[2,5,2] },
  gifts:{ name:'선물 꾸러미 주문', demand:[4,3,1] },
  juice:{ name:'과일 가공 모임', demand:[1,2,6] },
};

export function planYear(orchard, year, digit) {
  const [spring,summer,autumn,order] = orchard.years[year];
  const from = treePickingDay(orchard.id,orchard.look);
  const until = from + PICKED - 1;
  const dates = [];
  for (let offset=0;offset<PICKED;offset+=10) {
    const start = Date.UTC(2025,0,1 + from + offset) - 9 * 36e5;
    for (const [i,day] of marketCalendar(start).dates.entries()) {
      const number = from + offset + i;
      if (number <= until && day.digit === digit) dates.push(number);
    }
  }
  return { spring, summer, autumn, order, from, until, dates };
}

export function date(day) {
  return new Date(Date.UTC(2025,0,1+day)).toISOString().slice(5,10);
}
