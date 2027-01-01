import { field } from '../../../skywatch/seeing.js';
import { SHOWPIECES } from '../../../skywatch/catalog.js';
import { clock, night } from './nights.js';
import { int, pick, step } from './kit.js';
import { count } from './outdoors.js';

// First select a real catalogue direction above the model horizon. The
// exercise checks angular coverage only, not detectability or weather.
export function build({cityId, en, random}) {
  const site = night(cityId, en, random);
  if (!site) return [];
  const { date, sky, label } = site;
  const at = 21 * 60 + int(0, 6, random) * 10;
  const targets = SHOWPIECES.filter(o => o.long > 0 && sky(o.v, at).alt >= 15);
  if (!targets.length) return [];
  const object = pick(targets, random);
  const { id, long } = object;
  const altitude = Math.round(sky(object.v, at).alt);
  const size = Math.ceil(long);
  const mm = pick([140, 210, 280], random);
  const ratio = pick([2, 3], random);
  const lower = mm / 7;
  const upper = Math.min(400, mm * 1.5);
  const view = field(long, mm);
  const crop = pick([1, 2, 3, 4], random);
  const span = Math.floor(view.minutes / crop);
  const extra = Math.max(0, size - span);
  return [
    count(en
      ? `Optics exercise at ${label}, ${date} ${clock(at)} KST. The model puts ${id} at altitude ${altitude}°. How many degrees above the 15° aiming limit is it?`
      : `${label}, ${date} 한국 시각 ${clock(at)} 광학 실습이에요. 모형에서 ${id}의 고도는 ${altitude}°예요. 조준 기준 15°보다 몇 도 높을까요?`,
    altitude - 15, [altitude, 90 - altitude], en
      ? `The margin is ${altitude} - 15 = ${altitude - 15}°. Height alone does not guarantee visibility.`
      : `여유 각도는 ${altitude} - 15 = ${altitude - 15}°예요. 고도만으로 보인다고 단정할 수 없어요.`),
    count(en
      ? `Try a ${mm} mm telescope. The game divides aperture in mm by 7 for its lowest magnification. What is that power?`
      : `구경 ${mm}mm인 망원경을 써 봐요. 게임에서는 구경을 mm로 나타낸 수를 7로 나눠 최저 배율을 구해요. 몇 배일까요?`,
    lower, [mm, lower * 2], en
      ? `At ${lower}× the exit pupil is ${mm} ÷ ${lower} = 7 mm.`
      : `${lower}배에서 눈으로 나오는 빛의 지름은 ${mm} ÷ ${lower} = 7mm예요.`),
    count(en
      ? `The model caps magnification at the lower of 400 and 1.5 times the aperture in mm. For ${mm} mm, what is the highest allowed power?`
      : `모형에서 최고 배율은 400배와 구경 수치의 1.5배 중 작은 쪽이에요. 구경이 ${mm}mm라면 최고 몇 배일까요?`,
    upper, [Math.max(400, mm * 1.5), mm], en
      ? `Compare 400 with ${mm * 1.5}. The limit is ${upper}×.`
      : `400과 ${mm * 1.5}을 비교하면 상한은 ${upper}배예요.`),
    count(en
      ? `At about ${Math.round(view.power)}× on ${id}, a simulated sensor uses 1/${crop} of the field width. After rounding, each frame spans ${span} arcminutes and the target spans ${size}. How many adjacent frames cover its length without overlap?`
      : `${id}에 약 ${Math.round(view.power)}배를 쓰고 가상 센서에 시야 폭의 ${crop}분의 1을 담아요. 정수로 계산한 사진 한 장의 폭은 ${span}각분, 천체 길이는 ${size}각분이에요. 길이만 따라 겹치지 않게 최소 몇 장 찍을까요?`,
    Math.ceil(size / span), [Math.floor(size / span), Math.ceil(size / span) + 1], en
      ? `One frame leaves ${extra} arcminutes uncovered. Round ${size} ÷ ${span} up to a whole frame count.`
      : `사진 한 장으로 담지 못하는 길이는 ${extra}각분이에요. ${size} ÷ ${span}의 결과를 올림해요.`),
    count(en
      ? `Compare ideal circular mirrors of ${mm} mm and ${mm * ratio} mm diameter. Collecting area scales with diameter squared. How many times as much light does the larger one gather?`
      : `이상적인 원형 거울의 지름이 각각 ${mm}mm와 ${mm * ratio}mm예요. 집광 면적은 지름의 제곱에 비례해요. 큰 거울은 몇 배의 빛을 모을까요?`,
    ratio ** 2, [ratio, ratio ** 3], en
      ? `The diameter ratio is ${ratio}. Squaring it gives a light ratio of ${ratio ** 2}.`
      : `지름이 ${ratio}배이므로 빛은 그 제곱인 ${ratio ** 2}배를 모아요.`),
  ];
}
