import {puzzles,levels,summary} from './book.js';

// Results have game-specific units. In particular, puzzle reconstruction
// error is not time spent travelling and must not be added to ride time.
export const measures = {
  transfer:['마지막 도착','Last arrival'],
  dispatch:['누적 지연','Total delay'],
  platform:['이동 시간 합계','Combined travel'],
  letters:['시각 오차 합계','Stamp error'],
  repair:['마지막 도착','Last arrival'],
  depot:['충전 시간 합계','Total charging'],
  studio:['추가 대기와 지연','Extra wait and delay'],
  signs:['마지막 도착','Last arrival'],
  cabin:['출발 대기 포함 경과','Elapsed with hold'],
  timing:['경계 오차 합계','Boundary error']
};

export function line(journal,level,game) {
  if (!puzzles.includes(game)) throw new RangeError('No measurement for stories');
  const cells = [false,true].map(hold=>({
    hold,best:journal.record(level,game,hold),draft:journal.inProgress(level,game,hold)
  }));
  const [now,later] = cells;
  const paired = !!(now.best && later.best);
  const difference = paired ? later.best.seconds-now.best.seconds : null;
  const active = cells.some(c=>c.draft);
  return {level,game,cells,difference,paired,active};
}

export function overview(journal) {
  const days = levels.map(i=>summary(journal,i));
  const rows = levels.flatMap(i=>puzzles.map(game=>line(journal,i,game)));
  const voiceCount = days.reduce((sum,d)=>sum+d.voices,0);
  const complete = days.filter(d=>d.complete).length;
  const paired = rows.filter(r=>r.paired).length;
  const solved = rows.reduce((n,row)=>n+row.cells.filter(c=>c.best).length,0);
  return {rows,voiceCount,complete,paired,solved};
}

export const filters = ['all','active','open','paired','single'];
export function selectLines(rows,filter,game) {
  if (!filters.includes(filter)) throw new RangeError('Unknown record filter');
  return rows.filter(row=>{
    if (game && row.game!==game) return false;
    if (filter==='active') return row.active;
    if (filter==='open') return !row.paired;
    if (filter==='paired') return row.paired;
    if (filter==='single') return !row.paired && row.cells.some(c=>c.best);
    return true;
  });
}

export function nextCell(rows) {
  for (const {level,game,cells} of rows) {
    const active = cells.find(c=>c.draft);
    if (active) return {level,game,hold:active.hold};
  }
  for (const {level,game,cells,paired} of rows) {
    if (!paired && cells.some(c=>c.best)) {
      return {level,game,hold:!cells[1].best};
    }
  }
  const blank = rows.find(r=>!r.paired);
  if (blank) return {level:blank.level,game:blank.game,hold:false};
  return null;
}

export function chapterOrder(start) {
  if (start==null) return levels.slice();
  if (!levels.includes(start)) throw new RangeError('Unknown evening');
  return [start,...levels.filter(i=>i!==start)];
}
