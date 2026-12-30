import { listed } from './yard-records.js';

// The register groups implements with the machines that carry them. A question
// asks for a reporting category, not which machine can do every related job.
export const names = [
  '트랙터 및 작업기', '경운기 및 작업기', '관리기 및 작업기', '땅속작물 수확기',
  '탈곡기 및 정선 작업기', '자주형 파종기', '이앙 작업기', '벼 수확 및 운반 작업기',
];
const tasks = [
  '트랙터에 달아 밭을 가는 작업기는 어느 항목일까요?',
  '경운기에 연결하는 작업기는 어느 항목일까요?',
  '관리기에 달아 이랑을 만드는 작업기는 어느 항목일까요?',
  '감자처럼 땅속에 있는 작물을 캐는 기계는 어느 항목일까요?',
  '이삭에서 낟알을 떼거나 좋은 알곡을 고르는 기계는 어느 항목일까요?',
  '스스로 움직이며 밭에 씨앗을 뿌리는 기계는 어느 항목일까요?',
  '못자리에서 기른 모를 논에 옮겨 심는 기계는 어느 항목일까요?',
  '익은 벼를 베거나 수확한 벼를 옮기는 기계는 어느 항목일까요?',
];

export function round(stock) {
  const indices = [3, 4, 5, 6, 7, 0, 1, 2].filter(i => listed(stock[i]));
  return indices.map((answer, turn) => {
    const choices = [(answer + 3) % 8, (answer + 5) % 8];
    choices.splice((turn + 1) % 3, 0, answer);
    return { question:tasks[answer], answer, choices };
  });
}
