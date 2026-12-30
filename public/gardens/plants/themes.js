// The theme gardens by the names their arboretums publish (data/gardens/gardens.csv): what is planted there and how it is set out.
//   lay: 'rows' of herbs, 'group' of shrubs, 'trees', 'pond', 'rocks', 'arch' of roses, 'grove' of culms, 'benches' of pots, 'parterre', 'pergola', 'jars', 'court'
// The kinds of plant follow from the name of the garden; where a source names species they are those (ESTIMATED otherwise):
//   Daegu: magnolias aside, zelkova, maple and oak among the broadleaved trees, 25 plums, golden barrel cactus; Wando: camellia, camphor, holly, red oak;
//   Cheollipo: collections of magnolia, camellia, holly, mugunghwa and maple; Baekdudaegan: rhododendrons, birches, azaleas; Suncheon: tulips of the Dutch garden.
const t = (lay, ...plants) => ({ lay, plants });

const WATER = t('pond', 'lotus', 'waterlily', 'flag');
const MARSH = t('pond', 'waterlily', 'flag', 'iris');
const ROSES = t('arch', 'rose');
const MUGUNGHWA = t('group', 'mugunghwa');
const MAPLES = t('trees', 'maple');
const PINES = t('trees', 'redpine');
const CONIFERS = t('trees', 'fir', 'redpine', 'yew');
const BROAD = t('trees', 'zelkova', 'oak', 'maple');
const ROCKS = t('rocks', 'sedum', 'pinks', 'adonis');
const HERBAL = t('rows', 'peony', 'balloonflower', 'angelica');
const WILD = t('rows', 'daylily', 'iris', 'bleeding', 'hosta');
const RARE = t('rows', 'adonis', 'iris', 'pinks');
const AZALEAS = t('group', 'royalAzalea');
const HERBS = t('group', 'rosemary', 'lavender');
const FLOWERING = t('trees', 'magnolia', 'cherry', 'crape');
const BAMBOO = t('grove', 'bamboo');

export const THEMES = {
  '수생식물원': WATER, '큰 연못': WATER, '거울연못': WATER, '습지원': MARSH, '습지식물원': MARSH, '습지생태원': MARSH, '생태습지원': MARSH, '고산습원': MARSH, '개울길정원': MARSH,
  '장미원': ROSES,
  '무궁화원': MUGUNGHWA, '무궁화공원': MUGUNGHWA, '무궁화': MUGUNGHWA,
  '단풍나무원': MAPLES, '단풍정원': MAPLES, '단풍식물원': MAPLES, '단풍나무': MAPLES,
  '소나무원': PINES, '솔숲광장': PINES,
  '침엽수원': CONIFERS,
  '활엽수원': BROAD, '교목원': BROAD,
  '참나무원': t('trees', 'oak'),
  '자작나무원': t('trees', 'birch'),
  '천연기념수원': t('trees', 'redpine', 'ginkgo'),
  '암석원': ROCKS, '석정원': ROCKS,
  '약용식물원': HERBAL, '식약용식물원': HERBAL, '약초원': HERBAL,
  '야생화원': WILD, '야생초화원': WILD, '야생화언덕': WILD, '들풀원': WILD, '초본원': WILD, '희귀특산식물원': RARE, '희귀특산식물보존원': RARE, '사계원': t('rows', 'tulip', 'peony', 'hosta', 'chrysanthemum'),
  '작약원': t('rows', 'peony'), '백합원': t('rows', 'lily'), '붓꽃원': t('rows', 'iris', 'flag'), '창포원': t('rows', 'flag'), '원추리원': t('rows', 'daylily'),
  '비비추원': t('rows', 'hosta'), '상사화원': t('rows', 'lycoris'), '금낭화 자생군락지': t('rows', 'bleeding'), '염료식물원': t('rows', 'indigo', 'chrysanthemum'),
  '민속식물원': t('rows', 'indigo', 'balloonflower', 'chrysanthemum'), '폴리네이터가든': t('rows', 'pinks', 'lavender', 'daylily'), '하늘정원': t('rows', 'silvergrass', 'pinks', 'chrysanthemum'),
  '철쭉원': AZALEAS, '진달래원': t('group', 'azalea'), '만병초원': t('group', 'rhododendron'), '목단원': t('group', 'treePeony'),
  '수국원': t('group', 'hydrangea'), '수국': t('group', 'hydrangea'), '관목원': t('group', 'royalAzalea', 'forsythia', 'mugunghwa'), '미니가든': t('group', 'box', 'hydrangea', 'royalAzalea'),
  '허브원': HERBS, '방향식물원': HERBS,
  '목련원': t('trees', 'magnolia'), '목련': t('trees', 'magnolia'), '매화원': t('trees', 'plum'), '화목원': FLOWERING, '관상수원': t('trees', 'magnolia', 'yew', 'maple'),
  '유실수원': t('trees', 'persimmon', 'apple'), '산열매원': t('trees', 'persimmon', 'styrax'), '희귀특산수종원': t('trees', 'machilus', 'holly', 'styrax'),
  '동백원': t('trees', 'camellia'), '동백나무': t('trees', 'camellia'), '호랑가시나무': t('trees', 'holly'), '녹나무과원': t('trees', 'camphor', 'machilus'),
  '감탕나무과원': t('trees', 'ilex', 'holly'), '상록수원': t('trees', 'yew', 'redpine', 'redOak'), '생울타리원': t('hedges', 'spindle', 'box'),
  '죽림원': BAMBOO, '대나무숲': BAMBOO,
  '분재원': t('benches', 'redpine'), '항아리정원': t('jars', 'chrysanthemum', 'lilyturf'), '이끼원': t('rocks', 'moss', 'fern'), '양치식물원': t('rocks', 'fern', 'moss'),
  '만경원': t('pergola', 'wisteria'), '만목원': t('pergola', 'wisteria'),
  '토피어리원': t('topiary', 'yew', 'box'), '한국전통정원': t('court', 'redpine', 'plum', 'lotus'), '한국정원': t('court', 'redpine', 'plum', 'lotus'),
  '네덜란드정원': t('rows', 'tulip'), '프랑스정원': t('parterre', 'box', 'tulip'), '이탈리아정원': t('parterre', 'box', 'rose'), '스페인정원': t('parterre', 'box', 'lavender'),
};

/** Gardens under glass. dry: sand and stones for cactuses */
const DRY = { dry: true, plants: ['cactus', 'cereus'] };
const HOT = { plants: ['palm', 'banana', 'bougainvillea'] };
const MILD = { plants: ['orchid', 'camellia', 'banana'] };
export const HOUSES = {
  '선인장온실': DRY, '선인장원': DRY, '다육식물원': DRY,
  '난대식물 온실': MILD, '난대식물원': MILD, '온실': MILD,
  '유리온실': HOT, '물방울온실': HOT, '열대식물원': HOT, '전시온실': HOT,
};
