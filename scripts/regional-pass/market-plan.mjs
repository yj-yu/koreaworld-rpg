#!/usr/bin/env node
// Offline planning for data review and arranging a play session. No game saves are changed.
import { extraRoutes } from '../../public/journey/regional-pass/market-extra.js';
import { planDeliveries } from '../../public/journey/regional-pass/market-itinerary.js';
import { regions } from '../../public/journey/regional-pass/market-records.js';
import { parseArgs } from 'node:util';

function options(argv) {
  const {values} = parseArgs({
    args: argv,
    options: {
      lang: {type: 'string', default: 'ko'},
      region: {type: 'string'},
      date: {type: 'string'},
      start: {type: 'string'},
      days: {type: 'string'},
      trips: {type: 'string'},
      transfer: {type: 'string'},
      budget: {type: 'string'},
      lat: {type: 'string'},
      lon: {type: 'string'},
      exclude: {type: 'string', multiple: true},
      done: {type: 'string', multiple: true},
      json: {type: 'boolean'},
      help: {type: 'boolean', short: 'h'},
    },
  });
  if (!['ko', 'en'].includes(values.lang)) throw Error('--lang ko | en');
  if (values.region && !regions.has(values.region)) throw Error('--region ' + [...regions.keys()].join(' | '));
  let now;
  if (values.date !== undefined) {
    const text = values.date;
    const date = new Date(text + 'T00:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text) || !Number.isFinite(+date) || date.toISOString().slice(0, 10) !== text) {
      throw Error('--date YYYY-MM-DD (KST)');
    }
    now = +date;
  }
  const numeric = key => values[key] === undefined ? undefined : Number(values[key]);
  return {
    now, region: values.region, startId: values.start, trips: numeric('trips'),
    days: numeric('days'), transferKm: numeric('transfer'), totalKm: numeric('budget'),
    lat: numeric('lat'), lon: numeric('lon'), exclude: values.exclude, done: values.done,
    english: values.lang === 'en', json: values.json, help: values.help,
  };
}

function help(en) {
  const label = en ? 'Offline market itinerary for the game' : '게임 오일장 배송 일정 만들기';
  const examples = [
    'node scripts/regional-pass/market-plan.mjs --region jeonnam --date 2027-02-25 --days 15 --trips 3',
    'node scripts/regional-pass/market-plan.mjs --start cargo-extra-gokseong --transfer 20 --budget 140 --lang en',
    'node scripts/regional-pass/market-plan.mjs --lat 35.06 --lon 127.75 --done cargo-extra-suncheon --json',
  ];
  console.log(label);
  console.log(examples.join('\n'));
  console.log('--region ' + [...regions.keys()].join(' | '));
  console.log(en
    ? '--days 1..31, --trips 1..5, --transfer 0..60 km between jobs, --budget 1..600 km overall. Repeat --exclude ID to skip jobs and --done ID to prefer others.'
    : '--days 1~31일, --trips 1~5건, --transfer 일감 사이 0~60 km, --budget 총 1~600 km. 건너뛸 일감은 --exclude ID, 후순위 일감은 --done ID로 여러 번 지정할 수 있습니다.');
}

function describe(result, en) {
  const km = n => n.toFixed(1) + ' km';
  if (!result.legs.length) {
    console.log(en ? 'No market days fit these limits.' : '조건에 맞는 장날이 없습니다.');
    return;
  }
  console.log(en
    ? 'Game plan based on regular market dates. Straight-line distances are estimates. Check actual openings and transport separately.'
    : '정기 장날을 기준으로 만든 게임 일정입니다. 거리는 직선 추정치이며, 실제 개장 여부와 교통편은 따로 확인하세요.');
  if (!result.complete) console.log(en
    ? 'Fewer jobs fit than requested. Try adding days or increasing the transfer limit.'
    : '신청한 건수보다 짧은 일정입니다. 날짜나 이동 한도를 늘려 보세요.');
  let number = 0;
  for (const leg of result.legs) {
    const {route, transferKm, cargoKm, pickupDate, deliveryDate} = leg;
    const [start, end] = route.stops;
    const i = en ? 1 : 0;
    console.log('');
    console.log(++number + '. ' + (en ? route.en : route.name) + ' [' + route.id + ']');
    console.log((en ? 'Approach ' : '수령지까지 ') + km(transferKm));
    console.log(pickupDate + (en ? ' Pick up at ' : ' 수령  ') + start[i]);
    console.log(deliveryDate + (en ? ' Deliver to ' : ' 전달  ') + end[i] + '  ' + km(cargoKm));
  }
  console.log('');
  console.log(en
    ? result.legs.length + ' jobs in ' + result.daysUsed + ' days, total ' + km(result.totalKm)
    : result.daysUsed + '일간 ' + result.legs.length + '건, 합계 ' + km(result.totalKm));
  console.log('SEMAS 15012894, 2026-11-09');
}

try {
  const args = options(process.argv.slice(2));
  if (args.help) help(args.english);
  else {
    const routes = await extraRoutes('delivery', { region: args.region, now: args.now });
    const ids = new Set(routes.map(job => job.id));
    if (args.startId && !ids.has(args.startId)) throw Error('Unknown start ID in this region: ' + args.startId);
    const plan = planDeliveries(routes, args);
    if (args.json) console.log(JSON.stringify(plan, null, 2));
    else describe(plan, args.english);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
