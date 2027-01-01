import { int, pick, step } from './kit.js';
import { clock, dusk, night } from './nights.js';
import { count } from './outdoors.js';

export function build({cityId, en, random}) {
  const site = night(cityId, en, random);
  if (!site) return [];
  const { label, date } = site;
  const horizon = dusk(site, 0);
  const civil = dusk(site, -6);
  const nautical = dusk(site, -12);
  const interval = pick([5, 10, 15], random);
  const delay = int(1, interval - 1, random);
  const start = nautical + delay;
  const duration = int(5, 12, random);
  const pause = int(1, 4, random);
  const runs = int(2, 5, random);
  const minutes = runs * duration + (runs - 1) * pause;
  const margin = int(0, pause - 1, random);
  const stop = start + minutes + margin;
  return [
    step(en
      ? `Clear-sky model at ${label}, ${date} KST. The Sun's centre reaches 0° at ${clock(horizon)}, -6° at ${clock(civil)} and -12° at ${clock(nautical)}. When does the game's -6° dome rule first allow opening?`
      : `${label}, ${date} 한국 시각의 맑은 하늘 모형이에요. 태양 중심이 0°에 ${clock(horizon)}, -6°에 ${clock(civil)}, -12°에 ${clock(nautical)} 도달해요. 게임의 -6° 기준을 처음 충족하는 시각은 언제일까요?`,
    clock(civil), [clock(horizon), clock(nautical)], en
      ? `Civil twilight ends at -6°. The first qualifying minute is ${clock(civil)} in this model.`
      : `태양 중심이 -6°에 도달할 때 시민박명이 끝나요. 모형에서 처음 조건을 만족하는 시각은 ${clock(civil)}입니다.`),
    count(en
      ? `Wait for a darker sky. From -6° at ${clock(civil)} to -12° at ${clock(nautical)}, how many more minutes pass?`
      : `더 어두워질 때까지 기다려요. -6°인 ${clock(civil)}부터 -12°인 ${clock(nautical)}까지 몇 분 더 걸릴까요?`,
    nautical - civil, [nautical - horizon, civil - horizon], en
      ? `Subtract the two KST times. Nautical twilight lasts ${nautical - civil} minutes on this timetable.`
      : `두 시각의 차이를 구해요. 이 시간표에서 항해박명은 ${nautical - civil}분 동안 이어져요.`),
    step(en
      ? `Practice slots start at ${clock(start - interval)} and repeat every ${interval} minutes. You need the Sun at or below -12° from ${clock(nautical)}. Which is the earliest usable slot?`
      : `가상 관측 회차는 ${clock(start - interval)}부터 ${interval}분 간격이에요. -12° 이하가 되는 ${clock(nautical)} 이후 가장 이른 회차는 언제일까요?`,
    clock(start), [clock(start - interval), clock(start + interval)], en
      ? `The first slot is too early. Wait ${delay} min past the threshold to start at ${clock(start)}.`
      : `첫 회차는 너무 일러요. 기준 시각에서 ${delay}분 기다리면 ${clock(start)}에 시작해요.`),
    count(en
      ? `From ${clock(start)} until ${clock(stop)}, take ${duration} minutes per observation with ${pause} min between observations only. How many can you finish?`
      : `${clock(start)}부터 ${clock(stop)}까지 한 번에 ${duration}분씩 관측해요. 관측 사이에만 ${pause}분씩 쉬면 최대 몇 번 마칠 수 있을까요?`,
    runs, [runs - 1, runs + 1], en
      ? `${runs} observations and ${runs - 1} ${runs === 2 ? 'break' : 'breaks'} take ${minutes} min, leaving ${margin} min to spare.`
      : `관측 ${runs}번과 휴식 ${runs - 1}번에 ${minutes}분이 걸려요. 남는 시간은 ${margin}분뿐이에요.`),
  ];
}
