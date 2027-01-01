import {workshop} from './workshop.js';

export const interval = workshop((draw, ask) => {
  const interval = draw(3, 9);
  const gaps = draw(6, 15) * 10;
  const fps = draw(10, 20);
  ask(interval, '*', gaps, 's',
    `${interval}초 간격이 ${gaps}번 지나면 경과 시간은?`,
    `${gaps} intervals of ${interval} seconds. Elapsed time?`);
  const frames = ask(gaps, '+', 1, '',
    `시작 순간도 찍고 ${gaps}번의 간격 끝마다 찍어요. 총 사진 수는?`,
    `Shoot at zero and after each of ${gaps} intervals. Frames?`);
  const seconds = ask(frames, 'floor', fps, 's',
    `${frames}장을 초당 ${fps}장으로 재생할 때 온전한 초 수는?`,
    `Whole seconds of playback for ${frames} frames at ${fps} fps?`);
  const used = ask(seconds, '*', fps, '',
    `초당 ${fps}장으로 ${seconds}초에 쓰는 사진 수는?`,
    `Frames played over ${seconds} seconds at ${fps} fps?`);
  ask(frames, '-', used, '',
    `${frames}장 중 ${used}장 재생 후 남은 장수는?`,
    `Play ${used} of ${frames} frames. Frames left?`);
});

export const backup = workshop((draw, ask) => {
  const shots = draw(80, 180);
  const bad = draw(5, 15);
  const size = draw(8, 22);
  const keepers = ask(shots, '-', bad, '',
    `${shots}장 중 흔들린 ${bad}장을 제외하면?`,
    `Reject ${bad} blurry shots from ${shots}. Keepers?`);
  const data = ask(keepers, '*', size, 'MB',
    `${keepers}장이 각각 ${size} MB예요. 전체 용량은?`,
    `${keepers} files at ${size} MB. Total size?`);
  const copies = ask(data, '*', 2, 'MB',
    `${data} MB짜리 백업 두 벌의 용량은?`,
    `Two backup copies of ${data} MB. Combined backup size?`);
  const all = ask(copies, '+', data, 'MB',
    `원본 ${data} MB에 백업 ${copies} MB를 더하면?`,
    `Originals ${data} MB plus backups ${copies} MB. Total?`);
  ask(all, 'ceil', 40, 's',
    `초당 40 MB씩 ${all} MB 전송에 필요한 최소 정수 초는?`,
    `Minimum whole seconds for ${all} MB at 40 MB/s?`);
});

export const gallery = workshop((draw, ask) => {
  const count = draw(4, 9);
  const frame = draw(28, 46);
  const gap = draw(6, 12);
  const art = ask(count, '*', frame, 'cm',
    `폭 ${frame} cm 액자 ${count}개의 폭 합계는?`,
    `Combined width of ${count} frames each ${frame} cm wide?`);
  const spaces = ask(count, '-', 1, '',
    `액자 ${count}개를 한 줄로 걸면 사이 간격은 몇 개인가요?`,
    `Interior gaps in a row of ${count} frames?`);
  const extra = ask(spaces, '*', gap, 'cm',
    `간격 ${spaces}곳을 각각 ${gap} cm씩 띄우면?`,
    `Total width of ${spaces} gaps of ${gap} cm?`);
  const span = ask(art, '+', extra, 'cm',
    `액자 ${art} cm에 간격 합계 ${extra} cm를 더하면?`,
    `Frames span ${art} cm plus ${extra} cm of gaps. Total?`);
  ask(600, '-', span, 'cm',
    `600 cm 벽에서 ${span} cm를 썼어요. 양쪽 여백의 합은?`,
    `Use ${span} cm on a 600 cm wall. Both margins combined?`);
});
