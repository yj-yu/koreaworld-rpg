// Each pair travels through three houses. The impression made at one
// stop changes the next brief. An intimate show uses the prescribed
// pair, while a crowded house asks for a larger production.
function stop(town, small, large, prompt, intimate, full) {
  return { town, small, large, prompt, intimate, full };
}

const glass = {
  id: 'glass', leads: ['sol', 'byeol'],
  name: ['투명한 도르래', 'The glass pulley'],
  intro: ['솔은 별에게 보이지 않는 줄을 부탁했습니다. 별은 유리 구슬과 낚싯줄을 챙겨 서울에서 기다립니다.',
    'Sol asked Byeol for invisible strings. Byeol waits in Seoul with glass beads and fishing line.'],
  stops: [
    stop('arch', 'alley', 'rail',
      ['아치의 그림자가 무대 끝에 닿는 순간에 줄을 걸어 주세요.',
        'Hang the string as the shadow of the arch touches the stage.'],
      ['줄이 보이지 않자 아이가 손을 뻗어 인형을 받쳤습니다.',
        'Unable to see a string, a child reached up to support the puppet.'],
      ['빛의 궤적을 본 관객들이 호숫가로 따라오겠다고 나섰습니다.',
        'Visitors who saw the path of light promise to follow us to the lake.']),
    stop('willow', 'soda', 'moth',
      ['물가에 매단 구슬이 바람을 타고 돌아갑니다. 물에 비친 줄을 찾아보세요.',
        'The glass bead spins over the lake. Look for the reflected string.'],
      ['물결이 줄의 모양을 그려 주었습니다. 솔은 그 선을 종이에 옮겼습니다.',
        'Ripples drew the shape of the string. Sol traced it on paper.'],
      ['나방이 구슬 위에 앉자 호숫가의 불빛이 모두 작은 날개를 달았습니다.',
        'A moth settled on the bead and all the lights along the shore grew wings.']),
    stop('pine', 'frost', 'dawn',
      ['새벽에는 구슬 안쪽에 이슬이 맺힙니다. 햇빛이 지나갈 때까지 기다려 주세요.',
        'Dew gathers inside the bead. Wait for a ray of morning sun.'],
      ['희미한 빛이 한 줄 그어졌습니다. 뒤에서 보니 관객을 향한 길이었습니다.',
        'A fine line appeared. Seen from behind, it was a path to the audience.'],
      ['관객 한 명씩 무대에 올라 구슬을 돌렸습니다. 같은 빛이 두 번 나온 적은 없었습니다.',
        'Visitors took turns spinning the bead. No ray appeared twice.']),
  ],
  endings: [
    ['두 사람은 줄을 보이게 남겨 두었습니다. 무대 밖 손을 기억하기로 했기 때문입니다.',
      'They left the strings visible to remember the hands beyond the stage.'],
    ['배우와 관객 사이에 걸린 유리 구슬이 다음 공연의 첫 장면을 비췄습니다.',
      'A glass bead between the actors and the audience lit the opening of the next play.'],
    ['공연이 끝난 뒤에도 유리 도르래는 돌았습니다. 무대에 없던 사람의 손으로요.',
      'After the show, someone who had never stood on stage kept the pulley turning.'],
  ],
};

const quilt = {
  id: 'quilt', leads: ['dam', 'ru'],
  name: ['문장으로 만든 이불', 'A quilt of sentences'],
  intro: ['담이 잊은 문장을 루가 종이에 적었습니다. 세 도시의 조각이 모이면 겨울 이불이 됩니다.',
    'Ru wrote down every sentence Dam forgot. Three cities will supply a winter quilt.'],
  stops: [
    stop('bridge', 'clothes', 'rail',
      ['다리 아래 살던 새가 이사 간 뒤 기둥에 남긴 글자를 읽어 보세요.',
        'Read the marks left on the pier by the bird that moved away.'],
      ['짧은 인사가 적힌 조각을 주웠습니다. 루가 모서리를 접었습니다.',
        'We found a short greeting. Ru folded its corners.'],
      ['다리 너머로 인사를 되돌려 보냈습니다. 다음 역까지 답장이 쏟아졌습니다.',
        'We called across the bridge. Replies followed all the way to the station.']),
    stop('paper', 'seat', 'barley',
      ['병풍의 빈 칸에 아직 오지 않은 관객의 말을 적습니다.',
        'Write a line for a visitor yet to come on the empty panel.'],
      ['아무 말도 하지 않은 한 사람을 위해 종이 한 장을 비워 두었습니다.',
        'One sheet remained blank for a guest who said nothing.'],
      ['글씨가 빽빽해지자 루가 종이를 두 겹으로 포개었습니다.',
        'When the writing grew dense, Ru layered two sheets together.']),
    stop('sun', 'soda', 'dawn',
      ['종이 이불을 창에 걸어 안과 밖에서 서로 다른 문장을 읽어 주세요.',
        'Hang up the quilt and read different sentences from opposite sides.'],
      ['안쪽에서는 잘 자라는 말이, 바깥쪽에서는 잘 다녀오라는 말이 보였습니다.',
        'Good night appeared inside. Have a safe trip appeared outside.'],
      ['창문을 열자 모든 조각이 흔들렸습니다. 아침 인사만 또렷하게 남았습니다.',
        'All the patches stirred as the window opened. A morning greeting stayed in focus.']),
  ],
  endings: [
    ['이불을 덮은 사람은 그날 가장 짧은 꿈을 꾸었습니다. 내용은 한 줄이었습니다.',
      'The quilt gave its sleeper a dream just one line long.'],
    ['담이 이불을 뒤집어 다시 읽었습니다. 잊은 이야기에 새로운 결말이 생겼습니다.',
      'Dam read the quilt backwards and found a new ending to the lost story.'],
    ['세 도시에서 빌린 문장들이 돌아갔습니다. 이불에는 다음 이야기를 쓸 자리가 남았습니다.',
      'The sentences returned to their cities. Space for a new story remained.'],
  ],
};

const seam = {
  id: 'seam', leads: ['seo', 'rim'],
  name: ['조수선의 바느질', 'Stitching the tide'],
  intro: ['서가 물이 가장 멀리 빠지는 자리를 알려 주면 림이 천에 파란 실로 선을 긋습니다.',
    'Seo marks the farthest retreat of the tide. Rim follows with a line of blue thread.'],
  stops: [
    stop('loom', 'seat', 'rail',
      ['파란 실을 바다까지 이어 갈 수 있도록 첫 매듭을 단단히 묶습니다.',
        'Tie the first knot tightly enough to reach the sea.'],
      ['손가락 두 개가 들어갈 만큼 고리를 남겨 뒀습니다.',
        'We left a loop big enough for two fingers.'],
      ['기차 바퀴가 돌아갈 때마다 실 한 타래가 풀렸습니다.',
        'Each turn of the wheels unwound a skein of thread.']),
    stop('bay', 'tail', 'moth',
      ['물 위에 비친 다리를 천 위로 옮겨 수놓아 주세요.',
        'Stitch the reflection of the bridge onto the fabric.'],
      ['작은 갈매기 한 마리가 실 끝에 매달렸습니다.',
        'A small gull clung to the end of the thread.'],
      ['다리의 등불마다 매듭 하나를 지었습니다. 밤새 손끝에서 빛이 났습니다.',
        'A knot for each light on the bridge kept our fingertips glowing all night.']),
    stop('island', 'clothes', 'clock',
      ['돌담 너머로 조수선을 펼치면 두 끝이 만납니다.',
        'Stretch the tide line beyond the stone wall until the ends meet.'],
      ['천을 말리는 동안 아이들이 파도 높이를 하나씩 짚어 봅니다.',
        'While the cloth dries, children point out the height of each wave.'],
      ['마지막 매듭을 짓자 바닷물이 실 위에 정확히 닿았습니다.',
        'The sea touched the thread as the last knot closed.']),
  ],
  endings: [
    ['첫 매듭의 고리가 갈매기 한 마리의 둥지가 되었습니다.',
      'The first loop became a nest for a gull.'],
    ['다리 한가운데서 실을 다시 잘랐습니다. 두 조각은 서로 다른 바다를 기억합니다.',
      'They cut the line at the bridge. Each half remembers a different sea.'],
    ['완성된 천을 뒤집어 보니 바다가 아니라 극단이 지나온 길이었습니다.',
      'On the other side of the cloth lay the company’s journey.'],
  ],
};

export const residencies = [glass, quilt, seam];
export const seasons = new Map(residencies.map(story => [story.id, story]));
