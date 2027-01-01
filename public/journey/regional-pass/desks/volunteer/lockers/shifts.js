// The counter uses five-minute simulation turns. Times here are offsets
// from the practice shift. No claim that any centre actually stores luggage.
const guest = (kind,arrival,last,collect,due,express=false) =>
  ({ kind,arrival,last,collect,due,express });

export const tours = [
  {
    name: ['첫 근무','First shift'],
    stages: [
      {
        name: ['앞줄과 뒷줄','Front and back'],
        story: ['배낭 주인은 산책을 마치고 옵니다. 먼저 떠나는 여행 가방이 앞줄을 써야 해요.',
          'The backpack owner is out for a walk. Leave the front row for the suitcase that goes first.'],
        advice: ['배낭을 B열에 넣으면 A열 두 칸을 함께 쓸 수 있어요.',
          'Store the backpack in row B to leave both cells of A open.'],
        width:2, depth:2,
        guests:[
          guest('pack',0,0,3,4),
          guest('case',1,1,2,2,true)
        ]
      },
      {
        name: ['세로 자리','Turn to fit'],
        story: ['유모차 옆에 여행 가방을 놓으세요. 유모차는 앞뒤로 두 칸을 차지합니다.',
          'Fit a suitcase beside the stroller. The stroller fills two rows.'],
        advice: ['여행 가방을 돌리면 한 줄로 깊게 넣을 수 있어요.',
          'Rotate the suitcase to slide it down a single column.'],
        width:3, depth:2,
        guests:[
          guest('pram',0,0,2,3),
          guest('case',1,1,3,4)
        ]
      },
      {
        name: ['같이 온 일행','Two parties at once'],
        story: ['두 사람이 함께 왔어요. 급행 손님의 짐을 먼저 받되, 뒤에 놓을 자리를 생각하세요.',
          'Two visitors arrive together. Take the express bag first, keeping the rear shelf in mind.'],
        advice: ['상자는 B열로, 배낭은 A열로 갑니다. 바로 찾을 짐을 가리지 마세요.',
          'Use row B for the crate and A for the packs. Keep the next claim accessible.'],
        width:2, depth:2,
        guests:[
          guest('pack',0,1,3,3),
          guest('crate',0,0,5,6,true),
          guest('pack',2,2,4,4)
        ]
      }
    ]
  },
  {
    name: ['단체 손님','Groups'],
    stages: [
      {
        name: ['수리 중인 칸','Shelf repair'],
        story: ['고장 난 칸으로는 짐이 통과하지 못합니다. 안쪽에 빈칸이 보여도 길부터 확인하세요.',
          'A closed cell also blocks access behind it. Check the path before using an empty cell.'],
        advice: ['긴 통을 고장 난 칸 반대편 맨 끝에 놓으세요. 배낭은 그 앞으로 옵니다.',
          'Slide the tube deep on the side opposite the repair. Put the pack in front of it.'],
        width:3, depth:3, closed:['B1'],
        guests:[
          guest('tube',0,0,5,6),
          guest('crate',1,1,3,3,true),
          guest('pack',2,2,4,4)
        ]
      },
      {
        name: ['사진 전시회','Photography exhibit'],
        story: ['작품 상자를 기울이면 안 됩니다. 맨 앞에 빈칸을 두고 보관한 짐을 옮길 수 있어요.',
          'Keep the art crate flat. A spare cell at the front lets you move stored bags.'],
        advice: ['뒤쪽 상자를 가리는 배낭을 옆으로 옮겨 보세요. 상자를 꺼낼 때 두 칸이 모두 비어야 합니다.',
          'Move the pack sideways to uncover the crate. Both cells in front of the crate must be open.'],
        width:3, depth:2, closed:['B3'],
        guests:[
          guest('crate',0,0,5,5,true),
          guest('pack',1,1,6,6),
          guest('pack',2,2,3,3)
        ]
      },
      {
        name: ['엇갈린 예약','Crossing reservations'],
        story: ['긴 장비가 나간 자리에 유모차가 들어옵니다. 접수 마감과 반환 마감이 다릅니다.',
          'A stroller needs the space left by long equipment. Watch both intake and pickup deadlines.'],
        advice: ['긴 짐은 A열에 놓고 먼저 꺼내세요. 세로로 놓은 통 앞을 피해서 유모차 자리를 만드세요.',
          'Keep the skis in row A and return them first. Leave two columns beside the upright tube for the stroller.'],
        width:3, depth:3,
        guests:[
          guest('tube',0,0,7,7),
          guest('case',1,1,4,4),
          guest('skis',2,2,3,3,true),
          guest('pram',4,5,6,6)
        ]
      }
    ]
  },
  {
    name: ['출발 직전','Last calls'],
    stages: [
      {
        name: ['마지막 열차','Last train'],
        story: ['당장 내려놓을 유모차와 열차에 실을 짐이 한꺼번에 왔습니다. 먼저 넣을 짐을 고르세요.',
          'A stroller and train luggage arrive at once. Choose the intake order.'],
        advice: ['안쪽에 유모차, 입구에 긴 장비를 놓으세요. 옆 한 줄은 통을 위한 자리입니다.',
          'Keep the stroller deep, the skis across the entrance and one side column free for the tube.'],
        width:4, depth:3,
        guests:[
          guest('skis',0,2,4,4,true),
          guest('pram',0,1,6,7),
          guest('tube',1,2,7,8),
          guest('pack',3,3,5,5)
        ]
      },
      {
        name: ['짐표가 닮은 두 팀','Lookalike receipts'],
        story: ['배낭과 상자가 두 개씩 도착합니다. 짐표 끝 숫자만 보고 반환하면 다시 대조해야 합니다.',
          'Two packs and two crates arrive. Check the whole receipt before each return.'],
        advice: ['먼저 맡기는 상자를 C열, 다음 상자를 B열에 두세요. 앞줄에는 배낭을 나란히 둡니다.',
          'Place the first crate in C and the next one in B. Put the packs side by side in front.'],
        width:2, depth:3,
        guests:[
          guest('crate',0,0,7,7,true),
          guest('pack',1,2,5,5),
          guest('crate',1,1,6,6),
          guest('pack',3,3,4,4,true)
        ]
      },
      {
        name: ['축제 폐막','Festival closing'],
        story: ['입구를 비우면서 다섯 팀의 짐을 받으세요. 뒤쪽 하나가 고장 났고 두 팀은 일찍 출발합니다.',
          'Serve five groups around a broken rear cell. Keep access clear for two early departures.'],
        advice: ['긴 장비는 세로로 한쪽 끝에 놓고, 유모차는 고장 난 칸 바로 옆에 넣으세요. 상자를 꺼낸 뒤 새 짐을 받습니다.',
          'Stand the skis along an edge and park the stroller beside the repair. Take the new bag after returning the crate.'],
        width:4, depth:3, closed:['C4'],
        guests:[
          guest('skis',0,1,9,9),
          guest('pram',0,1,8,8),
          guest('crate',2,2,4,4,true),
          guest('tube',3,3,7,7),
          guest('case',4,5,6,6,true)
        ]
      }
    ]
  }
];

// The centre supplies only the clock origin and a rotation of fictional
// claim tickets. If the registered opening is too short, use elapsed time.
export function schedule(desk,stage) {
  const last = Math.max(...stage.guests.map(g => g.due));
  const window = [desk.summer,desk.winter].find(range => Array.isArray(range) &&
    range.length === 2 && range.every(Number.isInteger) &&
    range[0] >= 0 && range[1] <= 1440 && range[1]-range[0] >= (last+1)*5);
  const offset = window ? window[0] : null;
  const stamp = String(desk.day || '')+String(offset);
  const shift = [...stamp].reduce((n,c) => (n+c.charCodeAt(0))%10,0);
  return { offset, shift };
}

export function clock(offset,tick) {
  const minutes = (offset ?? 0) + tick*5;
  const two = n => String(n).padStart(2,'0');
  return (offset == null ? '+' : '')+two(Math.floor(minutes/60))+':'+two(minutes%60);
}
