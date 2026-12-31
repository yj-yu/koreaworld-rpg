// A practice year, independent of the world clock. Reuse the outdoor planting
// calendar of nearby fields. Each turn represents one visit, not a rain gauge
// reading for the weeks between visits. Weather sequences and damage are fiction.
import { yearOf } from '../../countryside/dryfield/calendar.js';
import { latitude } from '../../countryside/field/calendar.js';

export const crops = {
  potato: { name:'감자', root:true },
  sweetPotato: { name:'고구마', root:true, hardy:true },
  pepper: { name:'고추', tall:true },
  maize: { name:'옥수수', tall:true },
  cabbage: { name:'배추', tender:true },
  radish: { name:'김장무', tender:true, root:true },
  garlic: { name:'마늘', root:true },
  onion: { name:'양파', root:true },
  soybean: { name:'콩', hardy:true },
  perilla: { name:'들깨', tall:true, hardy:true },
};

export const weather = {
  mild: { name:'맑은 날', water:-1 },
  drizzle: { name:'가랑비', water:1 },
  dry: { name:'건조한 날', water:-2 },
  downpour: { name:'소나기', water:3 },
  insects: { name:'벌레가 많은 날', water:-1 },
  wind: { name:'강풍', water:-1 },
  cold: { name:'꽃샘추위', water:0 },
  frost: { name:'서리', water:0 },
};

// A route specifies one or two rotations of two neighbouring beds. The
// reservations and requests are game objectives, not agricultural advice.
export const routes = [
  {
    id:'first',
    title:'감자밭 물 당번',
    request:'첫 감자를 나눠 먹기로 했어요. 두 줄 모두 다섯 꾸러미씩 남겨 주세요.',
    tip:'물은 한 번에 두 칸 차요. 비가 오면 물통도 한 칸 차요.',
    pair:['potato','potato'], supply:4, kit:1,
    seasons:[['mild','dry','drizzle','mild']],
    goal:{ each:5 },
  },
  {
    id:'roots',
    title:'밭고랑을 따라',
    request:'밤새 비가 온대요. 감자와 옥수수를 합쳐 열한 꾸러미를 지켜 주세요.',
    tip:'물길을 내면 다음 소나기에도 물이 세 칸까지만 차요. 뿌리 작물은 물이 넘치면 손해가 커요.',
    pair:['potato','maize'], supply:3, kit:2,
    seasons:[['drizzle','downpour','mild','dry','wind']],
    goal:{ total:11 },
  },
  {
    id:'breeze',
    title:'바람 드는 고개',
    request:'고갯마루 두 밭에서 각각 다섯 꾸러미를 거두고 물을 한 칸 남겨 주세요.',
    tip:'키 큰 작물은 강풍이 불기 전에 지주를 세워 두세요. 고구마는 마른 날을 잘 견뎌요.',
    pair:['pepper','sweetPotato'], supply:4, kit:2,
    seasons:[['mild','wind','dry','drizzle','wind','mild']],
    goal:{ each:5, reserve:1 },
  },
  {
    id:'kimchi',
    title:'김장 모임',
    request:'배추와 무를 네 꾸러미씩 지켜 주세요. 한 줄은 여섯 꾸러미가 다 필요해요.',
    tip:'어린 배추와 무는 벌레에 약해요. 덮개를 씌우면 벌레와 서리를 모두 막아요.',
    pair:['cabbage','radish'], supply:3, kit:2,
    seasons:[['insects','drizzle','insects','dry','frost']],
    goal:{ each:4, perfect:1 },
  },
  {
    id:'cellar',
    title:'저장고의 두 망',
    request:'겨울을 난 양파와 마늘을 함께 저장해요. 열 꾸러미와 여분 자재 한 개가 필요해요.',
    tip:'물길을 내지 못한 줄은 비가 오기 전에 물을 빼세요. 일회용 작업에는 자재가 들지 않아요.',
    pair:['onion','garlic'], supply:4, kit:2,
    seasons:[['drizzle','frost','cold','dry','downpour','mild']],
    goal:{ total:10, spare:1 },
  },
  {
    id:'shade',
    title:'그늘막 아래 점심',
    request:'콩과 들깨를 수확해 들밥을 준비해요. 물 두 칸과 열한 꾸러미가 목표예요.',
    tip:'두 작물 모두 가뭄에 강해요. 흙을 덮으면 마른 날 줄어드는 물이 한 칸 더 줄어요.',
    pair:['soybean','perilla'], supply:3, kit:1,
    seasons:[['dry','insects','dry','wind','drizzle','wind']],
    goal:{ total:11, reserve:2 },
  },
  {
    id:'twoTables',
    title:'여름 밥상, 가을 밥상',
    request:'감자를 캔 밭에 배추와 무를 심어요. 네 번의 수확마다 다섯 꾸러미 이상을 부탁해요.',
    tip:'두 번째 작물도 같은 밭의 물길을 써요. 첫 수확 뒤 남은 물과 자재가 그대로 넘어가요.',
    pair:['potato+cabbage','potato+radish'], supply:5, kit:3,
    seasons:[['dry','drizzle','downpour','mild'],['insects','downpour','dry','frost']],
    goal:{ each:5 },
  },
  {
    id:'seed',
    title:'다음 해의 씨앗',
    request:'마늘을 거둔 뒤 콩과 들깨를 길러요. 총 스무 꾸러미에 흠 없는 수확 두 번을 더해 주세요.',
    tip:'같은 줄에 다음 작물을 심으면 자재로 세운 시설은 남지만 수확량은 새로 계산해요.',
    pair:['garlic+soybean','garlic+perilla'], supply:4, kit:3,
    seasons:[['mild','frost','cold','downpour','mild'],['drizzle','wind','dry','insects','wind']],
    goal:{ total:20, perfect:2 },
  },
  {
    id:'market',
    title:'작은 장터의 네 바구니',
    request:'장터에서 쓸 자재 하나를 아끼면서 네 바구니에 합쳐 스물한 꾸러미를 담아 주세요.',
    tip:'일회용 바람막이와 벌레 잡기를 섞어 써 보세요. 옥수수를 거둬도 지주는 회수할 수 없어요.',
    pair:['maize+cabbage','potato+radish'], supply:4, kit:3,
    seasons:[['drizzle','wind','dry','insects','wind'],['downpour','insects','dry','drizzle','frost']],
    goal:{ total:21, spare:1 },
  },
  {
    id:'stream',
    title:'아랫마을에 보낼 물',
    request:'아랫마을에 물 세 칸을 보내기로 했어요. 작물마다 네 꾸러미 이상을 남겨 주세요.',
    tip:'소나기에는 물통이 두 칸 차요. 물통이 가득 차기 전날 물을 쓸 수 있는지 살펴보세요.',
    pair:['onion+soybean','garlic+perilla'], supply:3, kit:2,
    seasons:[['dry','frost','drizzle','downpour','mild'],['wind','dry','downpour','insects','wind']],
    goal:{ each:4, reserve:3 },
  },
  {
    id:'festival',
    title:'수확 잔치',
    request:'수확 잔치에 낼 스물두 꾸러미를 준비해요. 한 번도 네 꾸러미 밑으로 내려가지 않게 해 주세요.',
    tip:'덮개와 물길을 언제 마련할지 미리 정해 두세요. 같은 날 한 줄에서 할 수 있는 일은 하나예요.',
    pair:['maize+cabbage','potato+cabbage'], supply:4, kit:3,
    seasons:[['mild','dry','wind','downpour','insects'],['insects','dry','downpour','insects','frost']],
    goal:{ each:4, total:22 },
  },
  {
    id:'relay',
    title:'텃밭지기의 마지막 부탁',
    request:'다음 당번에게 물 두 칸을 남겨요. 매번 네 꾸러미 이상, 네 번 중 세 번은 온전히 여섯 꾸러미를 거둬 주세요.',
    tip:'수확을 마친 줄의 시설과 흙에 남은 물은 다음 작물에도 이어져요. 다음 철의 날씨도 볼 수 있어요.',
    pair:['potato+perilla','maize+cabbage'], supply:4, kit:3,
    seasons:[['dry','drizzle','downpour','wind','mild'],['insects','drizzle','wind','dry','insects','frost']],
    goal:{ reserve:2, perfect:3, each:4 },
  },
];

export function calendar(route, z) {
  const lat = latitude(z);
  const fields = route.pair.map(name => yearOf(name, lat, .5));
  return route.seasons.flatMap((days, season) => {
    const terms = fields.map(year => year[season]);
    // After overwintered bulbs the next crop starts in the same civil
    // year as the cut. Put summer days on that continuous timeline.
    const offset = season && fields[0][0].cut >= 365 ? 365 : 0;
    const from = Math.ceil(Math.max(...terms.map(t => t.set))) + offset;
    const to = Math.floor(Math.min(...terms.map(t => t.cut))) + offset;
    return days.map((event, i) => ({
      season, event,
      crops:terms.map(t => t.crop),
      day:Math.round(from + (to - from) * i / (days.length - 1)),
      harvest:i === days.length - 1,
    }));
  });
}
