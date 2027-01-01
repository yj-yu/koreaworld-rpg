// Each row describes one traveler's missing receipts in chronological
// order. A plus means the receipt references its predecessor. A minus
// works back from its successor. All roots are known departure or end
// stamps. Causal chains are independent of the order of the paper slips.
export const cases = [
  {
    intro: ['종이봉투에 잉크가 번졌어요. 하차와 도착 쪽지부터 짝을 지어 보세요.',
      'Ink has soaked into the bag. Pair the get-off and arrival receipts first.'],
    note: ['도착 시간이 비슷해도 첫 버스를 같이 탔다고 단정할 수는 없어요.',
      'Similar arrivals do not always mean two people took the same bus.'],
    rows: ['+alight +arrival', '+alight +leave', '+alight +arrival']
  },
  {
    intro: ['극장 도장 하나가 사라졌어요. 막이 내린 시각에서 거꾸로 세어 보세요.',
      'One theatre stamp is missing. Count back from the end of the show.'],
    note: ['신호로 줄어든 차이도 환승을 바꿀 수 있어요. 출발 몇 초 전까지 승차 준비가 끝났는지 보세요.',
      'Even a gap narrowed by the light can change a transfer. Compare when the traveler was ready.'],
    rows: ['-alight -contact', '+ready +leave', '+alight -arrival']
  },
  {
    intro: ['두 작업실로 가는 버스가 달라요. 환승 준비를 마친 때와 실제 출발을 나눠 놓으세요.',
      'Two different connections lead to the studios. Separate the ready times from the actual departures.'],
    note: ['준비를 끝낸 뒤 몇 초 더 기다렸는지에 따라 같은 길에서도 만날 사람이 달라져요.',
      'A few extra seconds at the stop can change who is there at the end of the journey.'],
    rows: ['+ready +leave +arrival', '+alight -arrival', '+ready +leave +arrival']
  },
  {
    intro: ['사진에 물방울이 묻었어요. 건널목과 약속 앞에서 멈춘 시간을 되살려 보세요.',
      'Raindrops blur the photos. Recover the pauses at the crossing and before the appointment.'],
    note: ['빨간불이 바뀌는 순간은 같아요. 기다림이 어느 구간에 들어갔는지가 달라요.',
      'The light changes at one instant. Only the place where the waiting happens changes.'],
    rows: ['+alight -contact', '-ready -leave -arrival', '+alight +arrival -contact']
  },
  {
    intro: ['필름 끝에만 날짜가 남았어요. 마지막 장면에서 출발해 그 앞의 순서를 찾으세요.',
      'Only the end of the film is dated. Start at the last frame and work back through the roll.'],
    note: ['마지막 장면이 길다고 먼저 도착한 것은 아니에요. 돌아오는 길도 사람마다 달라요.',
      'A longer final scene need not start earlier. Each person spends a different time there.'],
    rows: ['-alight -arrival', '-alight -ready -leave -arrival', '-alight -contact']
  },
  {
    intro: ['연습실 메모에는 쉬는 길이만 남았어요. 도착하고도 기다린 사람이 누군지 찾아보세요.',
      'Only rests remain on the rehearsal notes. Find out who waited even after arriving.'],
    note: ['조금 더 빨리 도착해도 만나기로 한 시간이 오기 전까지는 기다려요.',
      'An earlier arrival can still leave someone waiting until the appointment begins.'],
    rows: ['+alight +ready -leave -contact', '-alight -arrival', '+alight +arrival -contact']
  },
  {
    intro: ['통 세 개가 섞였어요. 한쪽에서는 신호를, 다른 쪽에서는 다음 버스를 기다린 시간을 연결해요.',
      'Three tins of records are mixed up. Link a wait for the light with a wait for the next bus.'],
    note: ['신호가 한 번 바뀌면 환승 여유도 달라져요. 출발 시각과 도착 시각 차이를 함께 보세요.',
      'One signal cycle can consume a transfer margin. Compare the gaps at departure and arrival.'],
    rows: ['+alight -arrival', '+alight +ready +leave -contact', '-alight -contact']
  },
  {
    intro: ['어제와 오늘의 종이가 섞였어요. +1 표시는 자정이 지나 넘어간 다음 날이에요.',
      'Yesterday’s pages are mixed with today’s. The +1 stamp marks the day after midnight.'],
    note: ['날짜가 바뀌어도 기다린 시간은 이어져요. 시각 표시에 붙은 +1을 잊지 마세요.',
      'Waiting continues across midnight. Keep the +1 beside the clock when comparing the two days.'],
    rows: ['+alight -contact', '-alight -ready -leave -contact', '+alight -arrival']
  }
];
