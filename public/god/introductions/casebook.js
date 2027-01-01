// Field, comparison, expected value, optional one-based leg number.
// No answer key: the reconstructed trip must satisfy the live rules.
function file(request, title, source, reports) {
  const claims = reports.map(([field, op, value, leg]) => ({
    field, op, value, step: leg == null ? undefined : leg - 1,
  }));
  return { request, title, source, claims };
}

export const files = [
  file(0, ['악보 뒤의 네 줄', 'Four lines on a score'],
    ['악보 뒷면에 연필로 적은 네 줄 중 하나가 지워졌다가 잘못 복원됐어요.',
      'One pencil entry on the back of the score was erased and copied back incorrectly.'], [
      ['leave', '>', 21, 3], ['arrive', '=', 7, 1], ['talk', '=', 1, 2], ['chatting', '<', 9],
    ]),
  file(1, ['분장실 분실물', 'Costume room lost and found'],
    ['옷 주머니에서 나온 메모에 다른 사람의 기록 한 줄이 섞였어요.',
      'A note in the costume pocket includes one entry from another traveller.'], [
      ['walking', '=', 1813], ['finish', '<', 40], ['talk', '=', 0, 2], ['leave', '=', 27, 3],
    ]),
  file(2, ['바랜 색 견본', 'Faded swatches'],
    ['견본 상자에 붙인 스티커 네 장 중 한 장만 앞선 배송에 쓰인 거예요.',
      'One of the four labels on the swatch box belongs to an earlier delivery.'], [
      ['walking', '=', 1053], ['leave', '=', 1, 1], ['chatting', '>', 10], ['listen', '=', 1],
    ]),
  file(3, ['잘못 인쇄된 호외', 'A misprint in the extra'],
    ['호외의 배달 동선을 교정해 주세요. 원고와 다른 기록은 하나예요.',
      'Proofread the delivery column. One entry differs from the original notes.'], [
      ['cycling', '=', 289], ['arrive', '=', 24, 3], ['talk', '=', 1, 2], ['moving', '<', 21],
    ]),
  file(4, ['겹쳐 녹음된 사연', 'An overlapping recording'],
    ['라디오 제작진이 두 녹음을 합치는 동안 다른 인터뷰가 한 줄 들어왔어요.',
      'One line from a different interview slipped into the radio edit.'], [
      ['listen', '<', 2], ['walking', '=', 1329], ['arrive', '=', 7, 1], ['finish', '=', 38],
    ]),
  file(5, ['포장지의 얼룩', 'The stained wrapper'],
    ['꽃다발을 감싼 배달표의 얼룩 때문에 한 항목을 잘못 읽었어요.',
      'A stain on the bouquet wrapper caused one delivery entry to be misread.'], [
      ['leave', '=', 38, 4], ['walking', '<', 1028], ['arrive', '<', 26, 2],
      ['listen', '=', 1], ['finish', '>', 45], ['talk', '=', 1, 3], ['ride', '=', 0, 1],
    ]),
  file(6, ['도록의 정정표', 'Errata for the catalogue'],
    ['사서가 도록에 실린 사진 전달 과정을 확인 중입니다. 틀린 한 줄을 찾아주세요.',
      'The librarian is checking the photo delivery for the catalogue. Find the incorrect entry.'], [
      ['waiting', '=', 1], ['walking', '>', 1246], ['cycling', '>', 212],
      ['talk', '=', 1, 2], ['leave', '<', 11, 2], ['listen', '<', 2],
      ['firstBike', '=', 4], ['moving', '=', 24],
    ]),
  file(7, ['리허설 자막', 'Rehearsal captions'],
    ['최종 자막에 예행연습 기록이 한 줄 남아 있어요.',
      'A line from the rehearsal log is still in the final captions.'], [
      ['arrive', '>', 15, 2], ['leave', '=', 13, 2], ['firstBike', '=', 2],
      ['finish', '<', 48], ['walking', '>', 1321], ['ride', '=', 0, 4], ['moving', '=', 28],
    ]),
  file(8, ['해설사의 녹취록', 'The guide’s transcript'],
    ['해설사가 골목에서 들은 이야기를 정리했어요. 기억과 다른 대목이 한 곳 있습니다.',
      'The guide transcribed the street interviews. One recollection does not fit.'], [
      ['cycling', '=', 455], ['help', '=', 3], ['length', '<', 592, 1], ['talk', '=', 1, 2],
      ['walking', '<', 1683], ['leave', '=', 30, 3], ['listen', '=', 1],
    ]),
  file(10, ['바람에 뒤섞인 쪽지', 'Notes in the wind'],
    ['산책로의 쪽지를 모았는데 다른 길을 다녀온 사람의 쪽지가 하나 끼었어요.',
      'One slip collected along the trail came from a different walker.'], [
      ['finish', '<', 60], ['walking', '=', 1535], ['cycling', '<', 915], ['leave', '<', 43, 5],
      ['listen', '=', 2], ['talk', '=', 0, 2], ['ride', '=', 0, 3], ['chatting', '=', 25],
    ]),
  file(11, ['개막 전 마지막 점검', 'Last check before opening'],
    ['축제 진행자에게 전한 준비 일지 중 한 항목을 다시 확인해야 해요.',
      'The host needs one correction to the festival preparation log.'], [
      ['moving', '=', 44], ['duration', '=', 10, 2], ['leave', '<', 26, 3], ['listen', '=', 2],
      ['arrive', '>', 8, 1], ['chatting', '>', 25], ['ride', '=', 0, 3], ['waiting', '>', 3],
    ]),
  file(9, ['옥상의 마지막 장면', 'Final frame on the roof'],
    ['상영 직전 배달 기록에 폐기한 장면이 하나 끼어들었어요. 원래 순서를 복원하세요.',
      'A discarded shot slipped into the delivery reel. Reconstruct the trip before the screening.'], [
      ['arrive', '=', 44, 4], ['walking', '>', 2030], ['leave', '=', 50, 5],
      ['duration', '>', 7, 3], ['cycling', '<', 572], ['ride', '=', 1, 2],
      ['moving', '>', 39], ['help', '=', 3],
    ]),
];
