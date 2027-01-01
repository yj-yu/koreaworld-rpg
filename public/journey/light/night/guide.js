import * as terrace from './terrace/meta.js';
import * as canal from './canal/meta.js';
import * as screen from './screen/meta.js';
import * as finale from './finale/meta.js';

export const programme=[
  {
    ...terrace,key:'terrace',rooms:['sun','shadow'],
    label:['노을이 지는 옥상','Rooftop at dusk'],
    time:'17:30',load:()=>import('./terrace/index.js'),
    invitation:['옥상에 모인 동네 아이들이 종이를 오립니다. 해가 지기 전에 골목 하나를 그림자로 세워 주세요.',
      'Children on the roof are cutting out paper houses. Build a street from shadows before the sun sets.'],
    ending:['낮에 오린 골목이 노을 속에서 일어섭니다. 마지막 종이 새가 운하 쪽으로 날아갑니다.',
      'The paper street rises in the sunset. The last paper bird flies towards the canal.']
  },
  {
    ...canal,key:'canal',rooms:['mirror','water'],
    label:['물가의 불빛','Canal lights'],
    time:'18:20',load:()=>import('./canal/index.js'),
    invitation:['운하 모형을 채우자 안내등의 빛이 자리를 벗어났어요. 물과 거울을 지나 빛을 제자리로 보내 주세요.',
      'Filling the model canal pushed the guide lights off course. Bring them back through glass, water and mirrors.'],
    ending:['물에 번지던 빛이 길을 찾습니다. 다리 아래에 놓인 안내등이 차례로 켜져요.',
      'The scattered beams find their way. Guide lights come on under the bridge.']
  },
  {
    ...screen,key:'screen',rooms:['waves','color'],
    label:['강 건너 영사막','Across the screen'],
    time:'19:00',load:()=>import('./screen/index.js'),
    invitation:['같은 화면으로 두 가지 이야기를 들려줄 차례예요. 관객이 쓸 안경에 따라 달라지는 그림을 준비하세요.',
      'One screen must tell two stories. Prepare images that change with the glasses worn by the audience.'],
    ending:['달과 열차의 색이 안경을 바꿀 때마다 달라져요. 이제 마지막 필름만 남았어요.',
      'The moon and train change colours as the audience swaps glasses. Only the last reel remains.']
  },
  {
    ...finale,key:'finale',rooms:['camera','motion'],
    label:['마지막 영사 기사','The last projectionist'],
    time:'19:40',load:()=>import('./finale/index.js'),
    invitation:['촬영 기사 민이 카메라를 건넵니다. 해 질 무렵부터 이어진 장면을 필름으로 남겨 주세요.',
      'Min hands you the camera. Capture the scenes that have unfolded since sunset.'],
    ending:['밤하늘이 어두워지자 과학관의 벽이 환해집니다. 오늘의 기록을 상영합니다.',
      'As the sky darkens the museum wall lights up. Tonight’s film begins.']
  }
];
export const scenes=programme.flatMap((chapter,part)=>
  chapter.titles.map((title,level)=>({part,level,title,chapter})));

export function sceneAt(id) {
  if(!Number.isInteger(id)||id<0||id>=scenes.length) throw new RangeError('Unknown show');
  return scenes[id];
}

export function progress(book) {
  const records=scenes.map((_,i)=>book.show(i).status());
  const flags=records.map(s=>s.best!==null);
  const firstDraft=records.findIndex(row=>row.draft!==null);
  const complete=flags.filter(Boolean).length;
  const firstOpen=flags.indexOf(false);
  const awards=programme.map((_,i)=>flags.slice(4*i,4*i+4).filter(Boolean).length);
  return {
    records,complete,awards,
    start:firstDraft>=0?firstDraft:firstOpen<0?0:firstOpen,
    next(id) {
      sceneAt(id);
      for(let offset=1;offset<flags.length;offset++) {
        const n=(id+offset)%flags.length;
        if(!flags[n]) return n;
      }
      return null;
    }
  };
}
