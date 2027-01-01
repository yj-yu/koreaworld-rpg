// The radio producer connects people remotely. Only one field recording
// kit can be reserved for the evening. Secondary host windows are authored
// independently of whichever departure the player has chosen.
function guest(host, quote, effect, place, later, meters, length) {
  return { host, quote, effect, place, later, meters, length };
}

function program(feature, blackout, changeover, guests) {
  return { feature, blackout, changeover, guests };
}

export const programs = [
  program(['시장 문 닫는 소리', 'Market closing sounds'], [690, 780], 30, [
    guest(['빨래방 동생', 'Sister at the laundry'],
      ['건조기 한 번 돌아가는 동안 같이 빵을 갈라요.', 'Let’s split that loaf while the dryer runs.'],
      ['늦추면 빨래를 먼저 개어 두고 다시 내려올게요.', 'If we move it, I’ll fold the wash upstairs and come back.'],
      ['빨래방 뒤뜰', 'Laundry yard'], 900, 45, 120),
    guest(['영사 기사', 'Projectionist'],
      ['영사기 끄는 소리를 꼭 들려주고 싶어요.', 'I want you to hear the projector switch off.'],
      ['늦게 만나면 문을 잠근 뒤 매표소에서 얘기해요.', 'Later we can talk at the ticket desk after I lock up.'],
      ['극장 창가', 'Theatre window'], 1380, 72, 150),
    guest(['산책 나온 조카', 'Nephew on a walk'],
      ['장갑 한 번 대 보고 계속 걸을 거예요.', 'I’ll try the mitten and keep walking.'],
      ['시간을 바꾸면 한 바퀴 걷고 돌아와요.', 'For a later call I’ll loop around the block first.'],
      ['놀이터 입구', 'Playground gate'], 810, 40, 90)
  ]),
  program(['인형극 개막 안내', 'Puppet show opening'], [540, 630], 30, [
    guest(['무대 뒤 친구', 'Friend backstage'],
      ['왕관이 반짝이는 순간을 말로 설명할게요.', 'I’ll describe the moment the crown glitters.'],
      ['다음 시간에는 첫 장면이 끝나야 나올 수 있어요.', 'Later I can step out after the opening scene.'],
      ['극장 로비', 'Theatre foyer'], 870, 35, 90),
    guest(['단추 가게 주인', 'Button seller'],
      ['서랍을 한 칸씩 열면 소리가 달라요.', 'Every drawer here makes a different sound.'],
      ['늦으면 정리한 단추를 다시 꺼내 볼게요.', 'I’ll unpack a few buttons again for a later slot.'],
      ['상가 아케이드', 'Covered arcade'], 1440, 80, 120),
    guest(['전시장 동료', 'Gallery colleague'],
      ['벽에 자를 대 보는 동안만 통화해요.', 'We can talk while we measure the wall.'],
      ['나중에는 조명을 다시 켜야 해요.', 'I’ll have to turn the lights back on later.'],
      ['안내 책상', 'Information desk'], 780, 65, 120)
  ]),
  program(['저녁 공방 소식', 'Workshop bulletin'], [990, 1110], 60, [
    guest(['가죽 창고 동료', 'Storehouse colleague'],
      ['남은 가죽으로 만든 걸 하나 소개할게요.', 'I’ll show what we make from offcuts.'],
      ['늦어지면 자투리 분류를 먼저 마칠게요.', 'I’ll finish sorting scraps if we move the call.'],
      ['창고 처마 밑', 'Warehouse awning'], 1530, 74, 150),
    guest(['구두 수선사', 'Cobbler'],
      ['작업대에서 마지막으로 망치질을 들려줄게요.', 'One last tap of the hammer at my bench.'],
      ['두 번째 시간에는 챙겨 둔 공구를 풀어야 해요.', 'For the later slot I’ll reopen the toolbox.'],
      ['옆집 가게 앞', 'Next door'], 570, 36, 90),
    guest(['야간 근무 친구', 'Friend before work'],
      ['원단을 펼칠 때 나는 소리도 잡힐까요?', 'Can the mic pick up the cloth unfolding?'],
      ['저녁에 다시 보려면 출근 전 쉬는 시간을 쓸게요.', 'I can use my break before work for another meeting.'],
      ['커튼 가게 입구', 'Curtain shop gate'], 1710, 90, 180)
  ]),
  program(['비 갠 뒤의 교통 소식', 'Traffic after rain'], [810, 930], 30, [
    guest(['산책 모임 친구', 'Walking companion'],
      ['세 우산 손잡이에 묶은 실을 보여 주세요.', 'Show us those threads on the handles.'],
      ['늦게 오면 산책 끝나는 곳으로 돌아올게요.', 'I can come back when our walk ends.'],
      ['건너편 처마', 'Covered walk'], 1170, 54, 120),
    guest(['독서 모임 안내자', 'Reading circle host'],
      ['먼저 도착한 사람이 마지막 줄을 읽어요.', 'Whoever arrives first reads the last line.'],
      ['나중에 연결하면 제 낭독 순서를 바꿔야 해요.', 'I’ll need to trade reading turns for the later call.'],
      ['책방 창가', 'Bookshop window'], 1260, 60, 150),
    guest(['걷기 모임 총무', 'Walking group organizer'],
      ['따뜻할 때 뚜껑에 따라 마셔요.', 'Have some in the lid while it’s warm.'],
      ['다시 만나려면 차를 한 번 더 끓여야겠어요.', 'For a second meeting I’ll brew a fresh pot.'],
      ['분수 뒤 쉼터', 'Shelter behind the fountain'], 990, 35, 90)
  ]),
  program(['달이 뜨는 시각 안내', 'Moonrise bulletin'], [510, 660], 30, [
    guest(['옥상의 아버지', 'Father on the roof'],
      ['종이에 그린 달과 오늘 달을 맞춰 보자.', 'Let’s line the paper moon up with the real one.'],
      ['늦추면 다른 옥상으로 달이 넘어갈 거야.', 'The moon will be over another roof by then.'],
      ['옥상 계단', 'Roof stairs'], 1080, 42, 150),
    guest(['사진 동아리 친구', 'Photo club friend'],
      ['필름 통에 모은 동전을 세어 볼까요?', 'Shall we count the coins in our film canister?'],
      ['늦게 만나면 촬영 경로를 반대로 돌아올게요.', 'I’ll walk the photo route in reverse for a later call.'],
      ['자판기 옆', 'By the vending machine'], 1590, 78, 120),
    guest(['반찬 가게 어머니', 'Mother at the stall'],
      ['배달 나가기 전에 반찬 하나 골라 가.', 'Pick a dish before I start the deliveries.'],
      ['나중에 보려면 가게를 한 번 더 들를게.', 'I’ll stop back at the stall if we meet later.'],
      ['배달 출발대', 'Delivery stand'], 750, 38, 90)
  ]),
  program(['연습실 예약 안내', 'Rehearsal bookings'], [840, 930], 60, [
    guest(['합주 친구', 'Ensemble partner'],
      ['다른 팀이 오기 전에 같이 박자를 세어요.', 'Let’s count together before the next group arrives.'],
      ['늦어지면 연습실 밖에서 손뼉으로 맞춰요.', 'After our slot we can clap the beat outside.'],
      ['지하 연습실 복도', 'Studio corridor'], 1770, 75, 180),
    guest(['첫 수업 학생', 'First-time student'],
      ['아직 두 채를 나란히 잡는 게 어려워요.', 'I’m still learning to hold the sticks together.'],
      ['조금 늦게 만나면 버스 한 대를 보내야 해요.', 'I’ll let a bus go by for the later meeting.'],
      ['악기점 골목', 'Instrument shop lane'], 570, 44, 90),
    guest(['글쓰기 짝', 'Writing partner'],
      ['마지막 한 줄만 읽고 첫 문장을 상상해요.', 'Read the last line and imagine the beginning.'],
      ['다음 시간은 교실 청소를 마쳐야 가능해요.', 'A later call must wait until the room is clean.'],
      ['학교 게시판', 'School noticeboard'], 990, 66, 120)
  ]),
  program(['교대 근무 알림', 'Shift change'], [930, 1080], 60, [
    guest(['매점 주인', 'Kiosk owner'],
      ['작은 의자 하나만 고치면 문을 닫아요.', 'I’ll close after we fix this stool.'],
      ['늦어지면 매출 정산을 먼저 하고 나올게요.', 'I’ll balance the till first for the later slot.'],
      ['매점 뒤 의자', 'Stool behind the kiosk'], 1680, 60, 150),
    guest(['자전거 모임 새 회원', 'New cycling club member'],
      ['바퀴가 똑바로 도는지 함께 봐 주세요.', 'Could you check my wheel with me?'],
      ['두 번째 시간에는 다른 수리대를 빌릴게요.', 'I’ll borrow another stand for the second slot.'],
      ['작업장 마당', 'Workshop yard'], 1560, 94, 180),
    guest(['교대 전 친구', 'Friend before the shift'],
      ['반찬은 만나서 뚜껑을 같이 열어요.', 'Let’s open our lunchboxes at the same time.'],
      ['늦게 만나면 교대하고 쉬는 시간에 먹어요.', 'A later meal will have to wait for my break.'],
      ['매점 옆 평상', 'Kiosk bench'], 660, 52, 90)
  ]),
  program(['자정 시보', 'Midnight time signal'], [420, 540], 60, [
    guest(['생일을 맞은 동생', 'Birthday brother'],
      ['날짜가 바뀔 때 같이 케이크를 잘라요.', 'Let’s cut the cake as the date changes.'],
      ['늦으면 초를 불지 않고 기다릴게요.', 'I’ll wait to blow out the candle if you’re late.'],
      ['강변 계단 밑', 'River stair landing'], 1350, 68, 150),
    guest(['편집실 선배', 'Senior editor'],
      ['인쇄 버튼을 누르기 전에 한 줄만 더 봐요.', 'One last line before the presses start.'],
      ['나중에는 이미 나온 신문을 들고 이야기해요.', 'If it’s later we’ll talk over the printed copy.'],
      ['신문 배부대', 'Newspaper rack'], 1920, 82, 180),
    guest(['고양이의 가족', 'Cat owner'],
      ['제가 부르면 고양이가 대답하는지 들어 봐요.', 'Listen to see if the cat answers my call.'],
      ['나중에는 현관에서 조용히 만나요.', 'Let’s meet quietly by the gate if it’s later.'],
      ['현관 옆 화단', 'Garden by the entrance'], 900, 45, 120)
  ])
];
