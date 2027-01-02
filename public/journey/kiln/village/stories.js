// The villages are fictional. A venue supplies three shapes and a local
// calendar, never a claim about the institution's holdings or history.
export const villages = [
  {
    name: ['버들나루', 'Willow Ferry'],
    intro: ['나루에 모인 세 집이 가마 하나를 나눠 씁니다. 잔칫날까지 각 집에 그릇을 보내세요.',
      'Three households share a riverside kiln. Deliver their pieces before each feast.'],
    weather: ['sun', 'wind', 'rain', 'sun', 'rain', 'sun', 'wind', 'sun', 'sun', 'snow', 'sun', 'wind'],
    needs: [[2, 0, 0], [0, 2, 0], [0, 0, 2], [1, 1, 1]],
    start: { clay: 5, water: 5, wood: 6, coins: 4 },
    project: 'hall',
    plot: [
      ['첫배를 기다리는 손님에게 따뜻한 차를 내고 싶어요.', 'We want to serve hot tea to the first ferry passengers.'],
      ['뱃사공이 여름마다 국수를 삶아요. 올해는 강가에 상을 놓습니다.', 'The ferryman cooks summer noodles. This year we will eat by the river.'],
      ['갈대밭에서 주운 씨앗을 담아 건너 마을에 보낼 거예요.', 'We will carry seeds from the reed beds to the opposite shore.'],
      ['강이 얼기 전, 마지막 배에 세 집의 선물을 함께 실어요.', 'Load a gift from each house on the last boat before the river freezes.'],
    ],
    ending: ['첫 배와 마지막 배 사이에 마을의 긴 식탁이 놓였습니다.', 'A long communal table now joins the first ferry to the last.'],
  },
  {
    name: ['비탈 과수원', 'Hillside orchard'],
    intro: ['봄바람이 지나면 긴 장마가 옵니다. 비가 오기 전에 빚거나 처마를 세워 그릇을 말리세요.',
      'A wet summer follows the spring winds. Shape the clay early or build eaves to dry it.'],
    weather: ['wind', 'sun', 'rain', 'rain', 'rain', 'sun', 'rain', 'sun', 'wind', 'sun', 'snow', 'wind'],
    needs: [[0, 3, 0], [2, 1, 0], [0, 2, 3], [3, 1, 3]],
    start: { clay: 4, water: 4, wood: 6, coins: 5 },
    project: 'roof',
    plot: [
      ['꽃가지를 조금씩 나눠 담으면 언덕에서도 개화 시기를 볼 수 있어요.', 'A few branches in each house will tell us when the hillside blooms.'],
      ['빗물을 받아 두었다가 어린 묘목에 나눠 줄 그릇이 필요해요.', 'Collect the rain so we can water the youngest saplings.'],
      ['멍든 열매도 버리지 않아요. 과수원 세 집이 함께 청을 담급니다.', 'Keep the bruised fruit. Three families will turn it into preserves.'],
      ['겨울 장터에 첫 시럽을 내놓을 거예요. 시식 자리도 마련해요.', 'Set up a tasting table for our first winter syrup market.'],
    ],
    ending: ['비에 떨어진 열매와 햇빛을 머금은 열매가 같은 병에 담겼습니다.', 'Rainfallen and sunripe fruit now share the same jar.'],
  },
  {
    name: ['바람 염전', 'Wind saltworks'],
    intro: ['우물은 작고 바람은 거셉니다. 소금 창고에 줄 그릇을 모으며 물과 장작을 아껴 쓰세요.',
      'A shallow well and strong winds. Conserve water and wood while stocking the salt sheds.'],
    weather: ['sun', 'wind', 'wind', 'sun', 'wind', 'rain', 'wind', 'wind', 'sun', 'wind', 'sun', 'snow'],
    needs: [[0, 0, 3], [3, 0, 1], [2, 3, 0], [5, 5, 5]],
    start: { clay: 5, water: 2, wood: 6, coins: 5 },
    project: 'well',
    plot: [
      ['첫 소금을 한 줌씩 덜어 빛과 향을 비교해 보려고 해요.', 'We will compare the colour and scent of the first salt crystals.'],
      ['햇볕 아래 오래 걷는 분들에게 보리차를 돌려주세요.', 'Carry barley tea out to the crews on the sunlit flats.'],
      ['가을에는 소금을 빻아 고운 가루와 굵은 알을 따로 팝니다.', 'In autumn we grind the salt and sell fine and coarse grains separately.'],
      ['새해 첫 끼에 쓸 소금이 바닷바람에 젖지 않게 담아주세요.', 'Keep the sea mist off the salt for the first meal of the new year.'],
    ],
    ending: ['우물가에는 빈 물동이를 가져오면 소금을 나눠 주는 자리가 생겼습니다.', 'Families now trade salt for fresh water beside the well.'],
  },
  {
    name: ['눈재 서당', 'Snowpass school'],
    intro: ['겨울 눈길에 나무를 구하기 어렵습니다. 여럿이 쓸 학용품을 준비하고 가마에 쓸 장작을 비축하세요.',
      'Snow will cut off the timber path. Stock the kiln and make school supplies for the whole class.'],
    weather: ['snow', 'sun', 'wind', 'sun', 'rain', 'wind', 'sun', 'wind', 'snow', 'snow', 'snow', 'snow'],
    needs: [[3, 0, 0], [1, 3, 2], [0, 2, 4], [7, 5, 5]],
    start: { clay: 6, water: 5, wood: 6, coins: 6 },
    project: 'flue',
    plot: [
      ['언 손을 녹일 따뜻한 물을 교실마다 나눠 놓으려 합니다.', 'Put warm water in every classroom for cold hands.'],
      ['붓과 먹을 나눠 쓰는 날에는 책상마다 물그릇이 모자랍니다.', 'Every desk needs water on the days we share ink and brushes.'],
      ['아이들이 주운 돌가루로 물감을 만듭니다. 빛깔마다 따로 담아야 해요.', 'The children need separate containers for the pigments they ground from stones.'],
      ['눈에 막힌 고갯길 대신 교실에 작은 그림 장터를 열어요.', 'The pass is closed. Bring the winter art market into the schoolhouse.'],
    ],
    ending: ['고개에 눈이 그친 날, 아이들의 첫 그림책이 마을을 떠났습니다.', 'On the first clear day the children sent their picture book over the pass.'],
  },
];

export const seasons = [
  ['봄맞이', 'Spring welcome'], ['여름 잔치', 'Summer feast'],
  ['가을 걷이', 'Autumn harvest'], ['겨울 모임', 'Winter gathering'],
];
export const skies = {
  sun: ['맑음 / 물 긷기 3', 'Clear / Draw 3 water'],
  wind: ['바람 / 소성 장작 +1', 'Wind / Firing needs 1 extra wood'],
  rain: ['장마 / 물 긷기 5, 처마 없이는 건조 보류', 'Rain / Draw 5 water, drying waits without eaves'],
  snow: ['눈 / 땔감 수집 2, 물 긷기 3', 'Snow / Gather 2 wood, draw 3 water'],
};

export function calendar(book, index) {
  const village = villages[index];
  if (!Number.isInteger(index) || !village) return null;
  const seed = book.orders[0].seed;
  const offset = seed % 3;
  const requests = village.needs.map(counts => counts.map((_, i) => counts[(i + 3 - offset) % 3]));
  // Local weather can shift a windy or rainy spell between summer and
  // autumn. Keep the introductory season and its worked example stable.
  const weather = village.weather.slice();
  if (index && seed % 2) [weather[4], weather[7]] = [weather[7], weather[4]];
  return { village, index, requests, weather, offset, orders: book.orders };
}
