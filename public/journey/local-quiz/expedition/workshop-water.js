import {workshop} from './workshop.js';

export const catchment = workshop((draw, ask) => {
  const roof = draw(6, 14) * 10;
  const rain = draw(8, 25);
  const start = draw(20, 60);
  const volume = ask(roof, '*', rain, 'L',
    `지붕 ${roof} m²에 비 ${rain} mm. 1 mm당 1 L/m²면 총량은?`,
    `${rain} mm on ${roof} m² at 1 L per mm per m². Total?`);
  const divert = ask(roof, '*', 2, 'L',
    `처음 2 mm를 따로 받아요. 1 mm당 ${roof} L면 분리량은?`,
    `Divert the first 2 mm at ${roof} L/mm. Volume diverted?`);
  const flow = ask(volume, '-', divert, 'L',
    `총 ${volume} L에서 ${divert} L를 빼면 유입량은?`,
    `Divert ${divert} L from ${volume} L. Inflow?`);
  const space = ask(flow, '-', start, 'L',
    `용량 ${flow} L 중 ${start} L가 차 있어요. 빈 공간은?`,
    `A ${flow} L tank holds ${start} L. Free space?`);
  ask(flow, '-', space, 'L',
    `빈 공간 ${space} L에 ${flow} L가 들어오면 넘치는 양은?`,
    `Pour ${flow} L into ${space} L of free space. Overflow?`);
});

export const irrigation = workshop((draw, ask) => {
  const beds = draw(5, 12);
  const width = draw(3, 7);
  const rate = draw(3, 8);
  const hose = draw(7, 13);
  const plants = ask(beds, '*', width, '',
    `${beds}줄에 줄마다 ${width}포기. 총 모종 수는?`,
    `${beds} rows of ${width} seedlings. Total seedlings?`);
  const need = ask(plants, '*', rate, 'L',
    `${plants}포기에 각각 ${rate} L씩 주려면?`,
    `Water ${plants} plants at ${rate} L each. Total?`);
  const time = ask(need, 'ceil', hose, 'min',
    `분당 ${hose} L로 ${need} L 이상 받는 최소 정수 분은?`,
    `At ${hose} L/min, minimum whole minutes for at least ${need} L?`);
  const drawn = ask(time, '*', hose, 'L',
    `분당 ${hose} L씩 ${time}분 받아요. 총량은?`,
    `Collect ${hose} L/min for ${time} min. Total?`);
  ask(drawn, '-', need, 'L',
    `${drawn} L 중 ${need} L를 줬어요. 남은 양은?`,
    `Use ${need} L from ${drawn} L. Remainder?`);
});

export const metering = workshop((draw, ask) => {
  const base = draw(120, 990);
  const use = draw(30, 45);
  const branch = draw(10, 18);
  const second = draw(5, 10);
  const end = ask(base, '+', use, 'm³',
    `시작 눈금 ${base} m³에서 ${use} m³를 썼어요. 끝 눈금은?`,
    `Start at ${base} m³ and use ${use} m³. Final reading?`);
  const delta = ask(end, '-', base, 'm³',
    `눈금이 ${base}에서 ${end} m³로 변했어요. 사용량은?`,
    `Meter rose from ${base} to ${end} m³. Usage?`);
  const sum = ask(branch, '+', second, 'm³',
    `지선 두 곳이 ${branch}, ${second} m³를 썼어요. 합계는?`,
    `Two branches used ${branch} and ${second} m³. Combined?`);
  const gap = ask(delta, '-', sum, 'm³',
    `본관 ${delta} m³와 지선 합계 ${sum} m³의 차이는?`,
    `Main ${delta} m³, branches ${sum} m³. Unaccounted volume?`);
  ask(gap, '*', 1000, 'L',
    `1 m³는 1,000 L예요. 차이 ${gap} m³는 몇 L인가요?`,
    `At 1,000 L per m³, convert the ${gap} m³ gap.`);
});
