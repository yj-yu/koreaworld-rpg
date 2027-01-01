import { chapters, extras, available, stats } from '../campaign.js';
import { households } from '../households.js';

export function snapshot(book,post) {
  return households.map((house,level)=>{
    const row = book.progress(level);
    const local = extras.filter(key=>row.results[key]);
    const working = Object.keys(row.drafts);
    const delivery = post.describe(house.id);
    const next = chapters[available(row)];
    return {
      level, house, delivery, row, working, next,
      stats:stats(row), local,
      perfect: [...chapters,...extras].filter(key=>row.results[key]?.score===100)
    };
  });
}

const objectives = [
  {
    id:'first',
    title:['첫 이삿짐', 'The first load'],
    goal:['한 집에서 트럭 적재까지 마치세요.', 'Finish loading for one household.'],
    note:['첫 배차표 한 장을 수첩에 끼웠습니다.', 'Your first dispatch slip goes into the book.'],
    key:'truck',total:1
  },
  {
    id:'table',
    title:['한 그릇 더', 'Another bowl'],
    goal:['세 집에서 첫 저녁을 함께 드세요.', 'Sit down for dinner in three homes.'],
    note:['다음 주문서부터는 도와준 사람 몫도 적혀 있어요.',
      'Future orders include a bowl for the helper too.'],
    key:'meal',total:3
  },
  {
    id:'memory',
    title:['상자 속 이야기', 'Stories in boxes'],
    goal:['모든 집의 상자 그림을 복원하세요.', 'Recover the prints from all eight homes.'],
    note:['바랜 그림 여덟 장이 한 권의 작은 책이 됐어요.',
      'Eight faded pictures make a little book.'],
    key:'repair',total:8
  },
  {
    id:'route',
    title:['골목길 전문가', 'Lane expert'],
    goal:['네 동네에서 최단 경로로 도착하세요.', 'Find a shortest route in four districts.'],
    note:['돌아가는 길도 눈에 익었어요.', 'Even the detours look familiar now.'],
    key:'route',perfect:true,total:4
  },
  {
    id:'care',
    title:['조심조심', 'Handle with care'],
    goal:['두 집에서 트럭 적재 만점을 받으세요.', 'Earn full marks for loading at two homes.'],
    note:['단 한 번도 흔들리지 않은 꼭대기 상자에 별을 그렸어요.',
      'A star goes on the top box that never shifted.'],
    key:'truck',perfect:true,total:2
  },
  {
    id:'light',
    title:['여덟 개의 불빛', 'Eight lights'],
    goal:['이웃 여덟 가구의 이사를 모두 마치세요.', 'Complete every move.'],
    note:['밤이 되자 여덟 집 창문에 차례로 불이 켜집니다.',
      'Dusk falls and eight windows light up in turn.'],
    key:'meal',total:8
  },
  {
    id:'visit',
    title:['다시 만난 얼굴', 'Familiar faces'],
    goal:['이사한 구를 찾아가 네 이웃의 쪽지를 받으세요.',
      'Visit four districts to collect messages from your neighbours.'],
    note:['문 앞에서 건넨 인사 한마디에 이사하던 날이 떠올라요.',
      'A greeting at the door brings back moving day.'],
    key:'visit',total:4
  },
  {
    id:'friends',
    title:['단골 배달원', 'Regular courier'],
    goal:['세 이웃의 배달 부탁을 끝까지 마치세요.', 'Complete three neighbours’ mail routes.'],
    note:['배달 가방 오래된 손잡이에 새 천을 감았어요.',
      'A strip of fresh cloth wraps the worn bag handle.'],
    key:'post',total:3
  },
  {
    id:'stamp',
    title:['동네 소인 모음', 'District postmarks'],
    goal:['모든 구의 우편 도장 공방에서 한 판씩 마치세요.',
      'Finish one postage board in each district.'],
    note:['잉크가 마른 뒤에도 동네 모양이 또렷해요.',
      'The district silhouettes stay sharp as the ink dries.'],
    key:'stamps',total:8
  },
  {
    id:'circle',
    title:['한 동네의 이웃', 'Part of the neighbourhood'],
    goal:['한 가족의 동네 일감을 모두 마치세요.', 'Finish every local job for one family.'],
    note:['낯설던 골목이 이제는 내 집처럼 편안해요.',
      'The unfamiliar street finally feels like home.'],
    key:'all',total:1
  },
  {
    id:'green',
    title:['초록 창문', 'Green windows'],
    goal:['세 집의 베란다 정원을 돌보세요.', 'Tend three balcony gardens.'],
    note:['가까운 창문에서 긴 줄기가 손을 흔듭니다.',
      'A long stem waves from a nearby window.'],
    key:'garden',total:3
  },
  {
    id:'art',
    title:['골목의 색', 'Colours of the street'],
    goal:['두 동네에서 벽화와 등불을 모두 완성하세요.',
      'Complete a mural and lanterns in each of two districts.'],
    note:['불을 켜면 그림의 색이 조금씩 바뀌어요.',
      'The colours shift when the lights come on.'],
    key:'art',total:2
  },
  {
    id:'reuse',
    title:['두 번째 주인', 'A second owner'],
    goal:['네 동네에서 공방과 교환 장터를 모두 도우세요.',
      'Help both the workshop and market in four districts.'],
    note:['상자에 적힌 이름이 바뀌어도 이야기는 계속됩니다.',
      'The name on the box changes and the story goes on.'],
    key:'reuse',total:4
  }
];

function remaining(row,objective) {
  const {key,perfect} = objective;
  if (key === 'post') return row.delivery.done ? [] : ['post'];
  if (key === 'visit') return row.stats.visited ? [] : ['visit'];
  const group = {
    all:extras,
    art:['mural','lights'],
    reuse:['recycle','market']
  }[key] ?? [key];
  return group.filter(task=>!row.row.results[task] || (perfect && !row.perfect.includes(task)));
}

function nextAction(row,steps) {
  if (!steps.length) return null;
  const key = steps[0];
  if (extras.includes(key)) return key;
  if (key==='post') return row.delivery.available ? 'post' : 'stamps';
  if (!row.next || row.row.results[key]) return key;
  return row.next;
}

export function badges(rows) {
  return objectives.map(objective=>{
    const detail = rows.map(row=>{
      const missing = remaining(row,objective);
      return {row,missing,action:nextAction(row,missing)};
    });
    const count = detail.filter(d=>!d.action).length;
    const earned = count>=objective.total;
    // Finish partial pairs first, then favour neighbours already moved.
    const pending = detail.filter(d=>d.action).sort((a,b)=>
      a.missing.length-b.missing.length ||
      b.row.stats.played-a.row.stats.played ||
      a.row.level-b.row.level);
    return {...objective,count:Math.min(count,objective.total),earned,detail,pending};
  });
}

export function resume(rows) {
  const drafts = [];
  for (const row of rows) {
    for (const key of row.working) {
      // A completed stamp album is retained for its optional difficulties.
      if (key === 'stamps' && row.row.results.stamps) continue;
      drafts.push({level:row.level,key,replay:Boolean(row.row.results[key])});
    }
  }
  return drafts;
}

export function report(rows,key) {
  const scores = rows.map(row=>({
    row,
    result:row.row.results[key] ?? null,
    resume:row.working.includes(key),
    unlocked:extras.includes(key) || row.stats.complete || row.next===key || Boolean(row.row.results[key])
  }));
  const played = scores.filter(r=>r.result);
  const sum = played.reduce((v,r)=>v+r.result.score,0);
  return {
    scores,
    played:played.length,
    average:played.length ? Math.round(sum/played.length) : null,
    perfect:played.filter(r=>r.result.score===100).length
  };
}
