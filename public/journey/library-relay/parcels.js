import { playbill } from './playbill.js';
import { localReader } from './readers.js';
import { chapters } from './editions.js';
import { restoreStage,stage } from './theater.js';
import { postcards } from './postcards.js';
import { examine, validDraft } from './parcel-logic.js';

// Each chapter's first three clues come from the couriers. A restored
// postcard supplies the fourth and the assembled stage supplies the fifth.
const cases = {
  sky: {
    title:['새벽 우편함의 발자국','Footprints in the dawn mailbox'],
    start:['별고양이가 다녀간 아침, 우체통 안에 소포 세 개가 있었습니다. 발자국이 주소를 가렸어요. 창구의 도착 기록을 복원해 주세요.',
      'The morning after the star cat visited, we found three parcels. Paw prints covered the labels. Rebuild the arrival register.'],
    objects:[['푸른 먹지','Blue carbon paper'],['종이 방울','Paper bell'],['실이 감긴 실패','Spool of thread']],
    clues:[['beside',4,1],['gap',2,0],['next',2,1],['before',3,5],['away',5,1]],
    end:['실을 방울에 꿰고 먹지 위를 굴리자 작은 동그라미가 이어졌어요. 매표소에서 길을 잃은 아이가 그 점을 따라 맨 앞줄을 찾았습니다.',
      'We threaded the bell and rolled it over the carbon paper. A child lost at the box office followed its dotted trail to the front row.'],
    keepsake:['점선 입장권','Dotted ticket']
  },
  tide: {
    title:['마른 물결 소리','The sound of a dry wave'],
    start:['등대 공연이 끝난 뒤 창고에서 파도 소리가 납니다. 물 한 방울 묻지 않은 소포 세 개가 그 소리를 냈대요. 도착 순서대로 풀어 볼까요?',
      'Waves still sound in the storeroom after the lighthouse show. The noise comes from three perfectly dry parcels. Unwrap them in order.'],
    objects:[['조개 단추','Shell buttons'],['양철 뚜껑','Tin lid'],['줄무늬 천','Striped cloth']],
    clues:[['next',2,0],['before',1,0],['away',5,2],['apart',2,5],['beside',5,3]],
    end:['천에 달린 조개 단추를 뚜껑 위로 끌면 파도가 밀려와요. 매일 저녁 마지막 배가 떠날 때 객석에서 짧은 답례를 보냅니다.',
      'Dragging the shell buttons across the tin brings the surf back. Each evening the audience sends a little wave to the last boat.'],
    keepsake:['파도 단추','Surf button']
  },
  gate: {
    title:['성문에 붙인 영수증','Receipt on the gate'],
    start:['반달 가게의 마지막 손님이 영수증을 성문에 붙여 두었습니다. 음식 대신 소품 세 가지가 적혀 있어요. 누가 무엇을 보냈을까요?',
      'The last customer left a receipt on the gate. It lists three props instead of food. Who sent each one?'],
    objects:[['접시 거울','Saucer mirror'],['둥근 틀','Round frame'],['주름 종이','Pleated paper']],
    clues:[['beside',3,2],['before',4,5],['apart',0,3],['away',0,2],['gap',1,0]],
    end:['틀 속에 거울을 넣고 주름 종이를 둘렀어요. 웃는 얼굴을 비추면 문이 열리는 가게가 됐답니다. 첫 손님은 아까 그 탈이었어요.',
      'We slipped the mirror into the frame and trimmed it with pleats. Now a smile opens the shop. Our first visitor was the very same mask.'],
    keepsake:['웃는 거울','Smiling mirror']
  },
  echo: {
    title:['네 번째 박수','The fourth clap'],
    start:['세 사람이 보낸 물건을 하나씩 내려놓으면 박수가 네 번 들립니다. 녹음 수첩이 뒤섞였어요. 소포를 원래 순서에 놓아 주세요.',
      'Set down three parcels and you hear four claps. Our recording notes got mixed up. Put the parcels back in arrival order.'],
    objects:[['나무 상자','Wooden box'],['마른 솔방울','Dry pine cone'],['긴 고무줄','Long elastic']],
    clues:[['before',3,5],['gap',5,3],['beside',4,1],['apart',2,4],['away',2,2]],
    end:['상자에 매단 솔방울이 고무줄 끝에서 한 번 더 튀었어요. 네 번째 소리에 맞춰 객석 불을 끄기로 했습니다.',
      'The pine cone hanging from the box bounced once more on its elastic. We decided the fourth beat would be our cue to dim the lights.'],
    keepsake:['네 박자 상자','Four-beat box']
  },
  bus: {
    title:['종점 없는 노선표','A route with no terminus'],
    start:['옥상 정류장에서 기사님이 소포 세 개를 두고 내렸습니다. 노선표의 빈칸은 세 곳인데, 어디서 무엇을 실었는지 알 수 없어요.',
      'At the rooftop stop the driver left three packages. Three spaces remain on the route sheet. What did we pick up and in what order?'],
    objects:[['노란 분필','Yellow chalk'],['바퀴 도장','Wheel stamp'],['접는 자','Folding ruler']],
    clues:[['before',1,2],['next',4,3],['apart',2,4],['away',3,1],['away',1,1]],
    end:['자를 펴고 분필로 선을 이은 뒤 바퀴 도장을 굴렸어요. 끝에서 종이를 돌리자 출발지로 이어졌습니다. 다음 승객은 새싹이에요.',
      'We drew a chalk line along the ruler and rolled the stamp down it. A turn of the paper joined the ends. Our next passenger is a sprout.'],
    keepsake:['순환 노선표','Loop route map']
  }
};

const finale = {
  id:'final',
  title:['밤 열차의 마지막 우편차','The last mail car'],
  start:['다섯 극단이 다시 모여 기념품을 교환했습니다. 모두 다른 작품의 물건을 보낼 수도 있어요. 열차가 떠나기 전에 다섯 소포의 발송 극단과 도착 순서를 밝혀 주세요.',
    'Five theater companies traded souvenirs. A company can now send another show’s keepsake. Identify the senders and arrival order before the night train leaves.'],
  readers:playbill.map(show=>show.title),
  objects:playbill.map(show=>cases[show.id].keepsake),
  clues:[['before',5,9],['apart',4,7],['before',0,3],['before',4,1],['before',2,0],
    ['beside',1,4],['beside',8,5],['gap',2,7],['gap',4,9],['gap',8,7]],
  end:['기념품 다섯 개가 객차를 작은 극장으로 바꿨어요. 점선 표를 든 관객들이 파도 소리에 맞춰 거울을 기울였습니다. 네 번째 박수에 객차 불이 꺼졌고, 순환 노선표 한가운데에 다음 공연장이 비쳤습니다. 처음 책을 빌린 그 도서관이었어요.',
    'The five keepsakes turned the mail car into a theater. Ticket holders tilted their mirrors to the sound of waves. On the fourth clap the lights dimmed. A venue appeared at the center of the loop map. It was the library where we first borrowed a book.']
};

export const investigations = playbill.map(show=>({
  ...cases[show.id],id:show.id,show,
  readers:show.acts.map(([region,mode])=>localReader(region,mode).reader)
}));
export const lastCar = finale;

export function evidence(chapter,journal) {
  const show = chapter.show;
  const tasks = show.acts.map(([region,mode])=>{
    const delivered = !!(journal.edition(region).found & (1<<chapters.indexOf(mode)));
    return {region,mode,kind:'delivery',done:delivered};
  });
  const cards = show.acts.map(([region,mode])=>{
    const board = journal.card(region,0);
    const done = !!board && postcards[region][0].puzzle.inspect(board).done;
    const kind = board!=null ? 'card' : journal.binding(region,mode) ? 'bind' : 'delivery';
    return {region,mode,kind,done,started:!!board};
  });
  const rank = task=>task.done ? 0 : task.started ? 1 : ['card','bind','delivery'].indexOf(task.kind)+2;
  const best = cards.sort((a,b)=>rank(a)-rank(b))[0];
  const offsets = restoreStage(show,journal.edition,journal.stage(show.id));
  const directed = !!offsets && stage(show,offsets).complete;
  const theater = {kind:'theater',id:show.id,done:directed};
  return [...tasks,{...best,options:cards},theater];
}

// Never trust a solved flag. The draft has to satisfy every unlocked
// constraint and the original activity still has to be present.
export function caseFile(chapter,journal,previous) {
  const size = chapter.readers.length;
  const draft = journal.manifest(chapter.id) || '.'.repeat(2*size);
  const tasks = chapter===finale ? previous.flatMap(file=>[
    {kind:'chapter',id:file.chapter.id,done:file.solved},
    {kind:'chapter',id:file.chapter.id,done:file.solved}
  ]) : evidence(chapter,journal);
  const known = chapter.clues.filter((_,i)=>tasks[i].done);
  const ready = known.length===chapter.clues.length;
  const solved = ready && validDraft(size,draft) && !draft.includes('.') &&
    known.every(rule=>examine(size,draft,rule));
  return {chapter,size,draft,tasks,known,ready,solved};
}

export function dossier(journal) {
  const files = investigations.map(chapter=>caseFile(chapter,journal));
  return [...files,caseFile(finale,journal,files)];
}

export function clueText(chapter,[kind,a,b],en) {
  const lang = en ? 1 : 0;
  const list = [...chapter.readers,...chapter.objects];
  const name = id=>{
    const label = list[id][lang];
    if (id>=chapter.readers.length) return label;
    return en ? 'Parcel from '+label : label+'의 소포';
  };
  const first = name(a);
  const subject = s=>{
    const last = s.charCodeAt(s.length-1)-0xac00;
    return s+(last>=0 && last<11172 && last%28 ? '은' : '는');
  };
  if (kind==='away') return en ? first+' did not arrive in slot '+(b+1)+'.' :
    subject(first)+' '+(b+1)+'번째로 도착하지 않았습니다.';
  const second = name(b);
  const pair = first+' / '+second;
  switch (kind) {
    case 'before': return en ? first+' arrived before '+second+'.' :
      subject(first)+' '+second+'보다 먼저 도착했습니다.';
    case 'next': return en ? first+' came immediately before '+second+'.' :
      subject(second)+' '+first+' 바로 다음에 도착했습니다.';
    case 'beside': return pair+(en ? ' arrived in adjacent slots.' : ' 두 항목은 연달아 도착했습니다.');
    case 'gap': return pair+(en ? ' have one delivery between them.' : ' 사이에는 소포가 하나 있습니다.');
    case 'apart': return en ? list[a][lang]+' did not send '+list[b][lang]+'.' :
      subject(list[a][lang])+' ‘'+list[b][lang]+'’ 소포를 보내지 않았습니다.';
    default: throw Error('Unrecognized clue');
  }
}
