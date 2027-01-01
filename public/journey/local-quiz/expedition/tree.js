// The Songgok entry gives a designation date but no measurements. Never
// borrow a tree with the same village name in a different district.
import { fmt, int, pick, step } from './kit.js';
import { townName } from '../towns.js';
import { species, samples } from './tree-samples.js';

const island = '전남 신안군';
export const cities = [...samples.map(row => row[0]), island];

function songgok(row, en, random) {
  if (!row || row[0] !== island || row[1] !== 'tree' || row[2] !== '송곡리 보호수' ||
      row[6] !== '15013194' || row[7] !== '5010000:2019-07-01:15-22-13-2') return [];
  const ko = /팽나무는 (\d{4})년 1월 보호수로 지정/.exec(row[4]);
  if (!ko || !row[5]?.includes('hackberry') || !row[5].endsWith('January ' + ko[1] + '.')) return [];
  const year = Number(ko[1]);
  const t = (ko, english) => en ? english : ko;
  const info = step(
    t(`암태면 송곡리 팽나무의 보호수 자료에 ${year}년 1월이 나와요. 어떤 날짜일까요?`,
      `The Songgok-ri hackberry record in Amtae-myeon lists January ${year}. Which date does this describe?`),
    t('보호수 지정', 'Protected tree designation'),
    [t('발아', 'Germination'), t('첫 개화', 'First bloom')],
    t('보호수로 지정한 달이에요. 이 날짜만으로는 나무 나이를 알 수 없어요.',
      'It is the month of designation. The date alone cannot tell us the age of the tree.'));
  const anniversary = pick([10, 15, 20, 25], random);
  const calendar = step(
    t(`${year}년 1월 보호수 지정을 기념해 ${anniversary}주년 사진전을 연다면 어느 해 1월일까요?`,
      `Plan a photo show marking the January ${year} designation. In which January will the ${anniversary}th anniversary fall?`),
    String(year + anniversary), [String(year + anniversary + 1), String(year + anniversary - 1)],
    t('지정한 해에는 아직 한 해가 지나지 않았어요. 지정 연도에 기념할 햇수를 더해요.',
      'No anniversary has passed in the designation year. Add the elapsed years to the recorded year.'));
  const cadence = pick([2, 3, 4, 6], random);
  const rounds = 12 / cadence;
  const visits = step(
    t(`가상 사진 기록은 1월부터 ${cadence}개월마다 한 번씩 남겨요. 그해 12월 말까지 사진을 몇 번 찍나요?`,
      `Start a simulated photo diary in January and photograph every ${cadence} months. How many sessions fit through December of that year?`),
    fmt(rounds), [fmt(rounds + 1), fmt(rounds - 1)],
    t(`1월 촬영을 포함하고 다음 해 1월은 빼요. 마지막 촬영은 ${13 - cadence}월이에요.`,
      `Include January but exclude the following January. The last session falls in month ${13 - cadence}.`));
  const frames = int(3, 7, random);
  const album = step(
    t(`촬영 ${rounds}회마다 ${frames}장씩 찍고 매번 한 장은 표지 후보로 따로 둬요. 본문에는 몇 장을 쓰나요?`,
      `Across ${rounds} sessions, take ${frames} photos per session and reserve one from each for the cover. How many remain for the album pages?`),
    fmt(rounds * (frames - 1)), [fmt(rounds * frames), fmt(rounds * frames - 1)],
    t(`한 번에 ${frames - 1}장씩 본문에 넣어요.`,
      `Each session contributes ${frames - 1} photos to the pages.`));
  return [info, calendar, visits, album];
}

export function build({ row, rows, cityId, en, random }) {
  if (row && (row[0] !== cityId || row[1] !== 'tree' || row[6] !== '15013194')) return [];
  if (cityId === island) {
    const source = row || (Array.isArray(rows) && rows.find(r => r?.[0] === cityId && r[1] === 'tree'));
    return songgok(source, en, random);
  }
  const sample = samples.find(r => r[0] === cityId);
  if (!sample) return [];
  const [, type, age, height, girth] = sample;
  const t = (ko, english) => en ? english : ko;
  const tree = t(...species[type]);
  const town = townName(cityId, en);
  const reading = step(
    t(`${town} 보호수 자료에서 ${tree} 한 그루의 추정 수령은 ${age}년, 높이는 ${height} m, 줄기 둘레는 ${girth} cm예요. 여기서 정확한 값으로 볼 수 없는 것은 무엇인가요?`,
      `A ${tree} record in ${town} lists an estimated age of ${age} years, height ${height} m and girth ${girth} cm. Which field explicitly gives an estimate?`),
    t('수령', 'Tree age'), [t('높이의 단위', 'Height unit'), t('나무 종류', 'Tree species')],
    t('수령은 추정치예요. 자료에 적힌 나무 종류와 높이 단위는 그대로 읽을 수 있어요.',
      'The age is an estimate. The species and unit of height are explicit catalogue labels.'));
  const model = pick([50, 100, 200], random);
  const scaled = Math.round(height * 1000 / model);
  const modelHeight = step(
    t(`높이 ${height} m인 나무를 1:${model} 비율의 종이 모형으로 표현해요. 모형 높이를 밀리미터로 반올림하면 얼마인가요?`,
      `Build a paper model of the ${height} m tree at 1:${model}. How tall should it be in millimeters, rounded to the nearest integer, halves up?`),
    fmt(scaled), [fmt(scaled * 2), fmt(Math.floor(scaled / 2))],
    t(`실제 높이로 기록된 ${height} m를 밀리미터로 바꾸고 ${model}으로 나눠요.`,
      `Convert the recorded ${height} m to millimeters and divide by ${model}.`));
  const diameter = Math.round(girth / 3.14);
  const profile = step(
    t(`전시 그림에서 줄기 단면을 원으로 단순화해요. 기록된 둘레 ${girth} cm를 3.14로 나눠 지름을 구하면 반올림해서 몇 cm인가요?`,
      `Approximate the trunk as a circle in an exhibit drawing. Divide the recorded girth of ${girth} cm by 3.14. What is the diameter in centimeters rounded to the nearest integer?`),
    fmt(diameter), [fmt(Math.round(diameter / 2)), fmt(girth)],
    t(`원으로 가정한 지름은 약 ${diameter} cm예요. 실제 단면 모양은 다를 수 있어요.`,
      `The circular approximation gives about ${diameter} cm. A real trunk need not be circular.`));
  const overlap = pick([5, 10, 15], random);
  const width = pick([40, 60, 80], random);
  const strips = Math.ceil((girth + overlap) / width);
  const paper = step(
    t(`전시용으로 둘레 ${girth} cm의 실물 크기 종이 고리를 만들어요. 끝을 겹칠 ${overlap} cm도 필요해요. 길이 ${width} cm인 띠를 맞대어 이으면 최소 몇 장이 필요한가요?`,
      `Make a life-size paper ring of girth ${girth} cm, allowing ${overlap} cm extra at the final seam. Join ${width} cm strips edge to edge. What is the minimum strip count?`),
    fmt(strips), [fmt(strips - 1), fmt(strips + 1)],
    t(`총 ${girth + overlap} cm가 필요해요. 띠 ${strips}장을 이으면 ${strips * width} cm가 돼요.`,
      `You need ${girth + overlap} cm. Joining ${strips} strips gives ${strips * width} cm.`));
  const left = strips * width - girth - overlap;
  const waste = step(
    t(`길이 ${width} cm인 띠 ${strips}장에서 고리 둘레 ${girth} cm와 겹침 ${overlap} cm를 쓰면 몇 cm가 남나요?`,
      `From strips of ${width} cm each, use ${strips} strips for a ring of girth ${girth} cm and overlap ${overlap} cm. How many centimeters are left over?`),
    fmt(left), [fmt(left + overlap), fmt(left + width)],
    t(`전체 길이 ${strips * width} cm에서 사용한 ${girth + overlap} cm를 빼요.`,
      `From ${strips * width} cm of paper, subtract the ${girth + overlap} cm used.`));
  return [reading, modelHeight, profile, paper, waste];
}
