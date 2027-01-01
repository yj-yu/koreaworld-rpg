import { cardinal, fieldChart, letter } from './field-chart.js';
import { proofs, sampleProof, edition, readEdition, solveEdition, cheapest, widths } from './field-press.js';

let desk, game, preview, error = false, solving = false, versus = false;
const awards = new Set();
const records = new Map();
const line = path => path.map(letter).join(' → ');

function make(sites,districts,area,legs,scale) {
  const sheet = proofs(sites,districts,area,legs,scale);
  if (!sheet) return null;
  const example = sampleProof(sheet);
  return { sheet, draft:example?.path.slice() ?? [0],mask:sheet.all,undo:[],foil:-1,show:false };
}

function change(draft,mask) {
  desk.undo.push({ draft:desk.draft,mask:desk.mask });
  if (desk.undo.length > 64) desk.undo.shift();
  Object.assign(desk,{ draft,mask,foil:-1,show:false });
}

function begin(paper) {
  const run = solveEdition(paper);
  if (!run) return;
  game = { paper,run };
  solving = true;
  preview = null;
  error = false;
}

export function clue(tr,sheet,i,v) {
  const { leg,kind } = sheet.columns[i];
  const label = (leg+1)+'. ';
  if (kind === 'bearing') return label+tr('방위 ','Bearing ')+cardinal(tr,v);
  if (kind === 'range') return label+tr('거리 ','Range ')+(v*sheet.unit)+' ≤ m < '+((v+1)*sheet.unit);
  const turn = v === 0 ? tr('같은 방위','Same bearing') :
    v === 4 ? tr('반대 방위','Reverse') :
      (v < 4 ? tr('오른쪽 ','Right ') : tr('왼쪽 ','Left '))+45*Math.min(v,8-v)+'°';
  return label+turn;
}

function compass(ui,parent,sheet,path,done,push) {
  const { add,action,tr } = ui;
  fieldChart(parent,tr,sheet,{ draft:path,visits:done ? path.length : 0,route:done });
  if (done || path.length > sheet.legs) return;
  const nav = add(parent,'nav');
  const last = path.at(-1);
  for (const [i,edge] of sheet.edges[last].entries()) {
    if (path.includes(i)) continue;
    const label = letter(i)+' / '+cardinal(tr,edge.sector)+' '+Math.floor(edge.metres)+' m';
    action(nav,'inkPoint'+i,label,() => push(i));
  }
}

function play(ui,title) {
  const { main,add,action,tr } = ui;
  if (!game) return;
  const { paper,run } = game;
  const { sheet,visible } = paper;
  const { draft,attempts,hints,done,note } = run.view();
  const card = add(main,'article');
  add(card,'strong',title(sheet)+' / '+line(draft)).dataset.key = 'inkDraft';
  add(card,'small',tr('제출 ','Attempts ')+attempts+tr(' / 점검 ',' / Checks ')+hints);
  add(card,'small',tr('A에서 시작해 중복 없이 이동하세요. 회전은 이전 방위에서 45도 단위로 셉니다.',
    'Start at A and never repeat a stop. Count turns from the previous compass bearing in 45° steps.'));
  for (const [i,v] of visible.entries()) {
    if (v != null) add(card,'div',clue(tr,sheet,i,v),sheet.columns[i].leg === draft.length-1 ? 'ok' : '');
  }
  if (note) {
    const text = {
      possible:tr('여기까지는 완주할 수 있습니다.','A finish is still possible.'),
      miss:tr('단서와 맞지 않습니다. 한 걸음씩 되짚어 보세요.','The route does not fit. Retrace your steps.'),
      done:tr('복원 성공!','Trail restored!'),
    };
    if (note.type === 'dead') text.dead = tr('이 경로로는 뒤의 단서를 만족할 수 없습니다. ',
      'No continuation can satisfy this later clue. ')+clue(tr,sheet,note.column,visible[note.column]);
    if (note.type === 'conflict') text.conflict = tr('처음 어긋난 단서 / ','First mismatch / ')+
      clue(tr,sheet,note.column,visible[note.column])+tr(' / 실제 경로 ',' / Your path ')+
      clue(tr,sheet,note.column,note.actual);
    const msg = add(card,'p',text[note.type]);
    msg.dataset.key = 'inkNote';
    msg.setAttribute('role','status');
  }
  compass(ui,card,sheet,draft,done,run.push);
  const nav = add(card,'nav');
  if (!done) {
    action(nav,'inkBack',tr('한 걸음 뒤로','Step back'),run.undo,draft.length === 1);
    action(nav,'inkCheck',tr('여기까지 점검','Check prefix'),run.inspect,draft.length === 1);
    action(nav,'inkSubmit',tr('경로 제출','Submit trail'),() => {
      if (!run.submit()) return;
      const result = run.view();
      const best = records.get(paper.code);
      if (!best || result.hints < best.hints ||
          (result.hints === best.hints && result.attempts < best.attempts)) {
        if (records.size >= 100 && !best) records.delete(records.keys().next().value);
        records.set(paper.code,result);
      }
    },draft.length !== sheet.legs+1);
    return;
  }
  const best = records.get(paper.code);
  add(card,'small',tr('최고 기록 / 점검 ','Best / checks ')+best.hints+tr(' / 제출 ',' / attempts ')+best.attempts);
  add(card,'strong',tr('삭제된 단서 복원','Recovered clues'));
  for (const [i,v] of paper.row.cells.entries()) {
    if (visible[i] == null) add(card,'div',clue(tr,sheet,i,v));
  }
  action(nav,'inkAgain',tr('다시 풀기','Play again'),() => begin(paper));
  action(nav,'inkRemix',tr('이 경로로 출제','Remix this route'),() => {
    desk = { sheet,draft:draft.slice(),mask:paper.mask,foil:-1,undo:[],show:false };
    solving = false;
  });
}

function receive(ui,sites,districts,title) {
  const { main,add,action,tr } = ui;
  const box = add(main,'article');
  const input = add(box,'input');
  input.dataset.key = 'inkInput';
  input.placeholder = 'INK1-…';
  input.maxLength = 181;
  input.setAttribute('aria-label',tr('도전장 붙여넣기','Paste challenge'));
  input.style.cssText = 'box-sizing:border-box;width:100%;font-size:16px';
  action(box,'inkRead',tr('도전장 검사','Check challenge'),() => {
    preview = readEdition(sites,districts,input.value);
    error = !preview;
  });
  if (error) add(box,'p',tr('현재 지도에서 확인할 수 없는 도전장입니다.',
    'This challenge could not be verified on this map.')).dataset.key = 'inkError';
  if (preview) {
    const paper = preview;
    add(box,'p',title(paper.sheet)+tr(' / 공개 단서 ',' / Visible clues ')+paper.visible.filter(v => v != null).length);
    if (game && !game.run.view().done) add(box,'small',tr('시작하면 풀던 문제가 교체됩니다.',
      'Starting replaces the current puzzle.'));
    action(box,'inkAccept',tr('이 도전장 시작','Start this challenge'),() => begin(paper));
    action(box,'inkCancel',tr('취소','Cancel'),() => { preview = null; });
  }
}

function edit(ui,sites,districts,district,title) {
  const { main,add,tr,select,action } = ui;
  const { sheet,mask,draft,undo,foil } = desk;
  const { area,legs,scale } = sheet;
  const pick = add(main,'nav');
  const reset = (a,n,w) => { desk = make(sites,districts,a,n,w); };
  add(main,'small',tr('설정을 바꾸면 예제 경로로 시작합니다. 새로고침하면 작업과 기록이 사라집니다.',
    'Changing settings loads an example. Reloading clears work and records.'));
  select(pick,'inkArea',tr('출발 지역','District'),districts.map(d => district(d)),area,n => reset(n,legs,scale));
  select(pick,'inkLegs',tr('구간 수','Legs'),[2,3,4,5].map(n => n+tr('구간',' legs')),legs-2,n => reset(area,n+2,scale));
  select(pick,'inkScale',tr('거리 눈금','Range interval'),widths.map(n => n+' m'),scale,n => reset(area,legs,n));
  const card = add(main,'article');
  const paper = edition(sheet,draft,mask);
  const other = paper?.alternatives[foil];
  add(card,'strong',title(sheet)+' / '+line(draft)).dataset.key = 'inkRoute';
  if (other) add(card,'p',tr('같은 단서의 다른 답 / ','Alternative / ')+line(other.path)).dataset.key = 'inkFoil';
  compass(ui,card,sheet,other?.path ?? draft,false,n => change([...draft,n],mask));
  const nav = add(card,'nav');
  action(nav,'inkNew',tr('A부터 그리기','Draw from A'),() => change([0],sheet.all));
  action(nav,'inkShorten',tr('끝점 제거','Remove last stop'),() => change(draft.slice(0,-1),mask),draft.length < 2);
  action(nav,'inkUndo',tr('되돌리기','Undo'),() => {
    Object.assign(desk,undo.pop(),{ foil:-1,show:false });
  },!undo.length);
  if (!paper) return;
  const optimum = cheapest(sheet,paper.row);
  const info = add(card,'p',tr('가능한 답 ','Possible answers ')+(paper.alternatives.length+1)+
    tr(' / 잉크 ',' / Ink ')+paper.price+(optimum ? tr(' / 목표 ',' / Target ')+optimum.cost : ''));
  info.dataset.key = 'inkStats';
  info.setAttribute('role','status');
  add(card,'small',tr('남길 단서를 선택하세요. 방위 2칸, 거리 3칸, 이전 방위 기준 회전 1칸입니다.',
    'Choose what to print. Bearings cost 2, ranges 3, turns from the previous bearing 1.'));
  const strip = add(card,'nav');
  for (const [i,v] of paper.row.cells.entries()) {
    const keep = !!(mask & (1<<i));
    action(strip,'inkBit'+i,(keep ? '✓ ' : '− ')+clue(tr,sheet,i,v),
      () => change(draft,mask ^ (1<<i))).setAttribute('aria-pressed',String(keep));
  }
  const bar = add(card,'nav');
  action(bar,'inkBlank',tr('모두 지우기','Erase all'),() => change(draft,0),!mask);
  action(bar,'inkAll',tr('모두 복원','Restore all'),() => change(draft,sheet.all),mask === sheet.all);
  if (!optimum) add(card,'p',tr('모든 단서를 써도 답이 겹칩니다. 끝점을 바꾸세요.',
    'Even the full strip is ambiguous. Change the route.'));
  if (paper.alternatives.length) {
    action(bar,'inkOther',tr('다른 답 보기','Show alternative'),() => {
      desk.foil = (foil+1)%paper.alternatives.length;
    });
    if (other) {
      action(bar,'inkMine',tr('내 경로 보기','Show original'),() => { desk.foil = -1; });
      const different = paper.row.cells.findIndex((v,i) => v !== other.cells[i]);
      if (different >= 0) add(card,'small',tr('두 답을 구별하는 단서 / ','A distinguishing clue / ')+
        clue(tr,sheet,different,paper.row.cells[different]));
    }
  }
  if (optimum && (paper.price !== optimum.cost || !paper.code)) {
    action(bar,'inkHint',tr('최소 잉크 예시','Reveal minimum'),() => { desk.show = true; });
    if (desk.show) {
      for (const [i,v] of paper.row.cells.entries()) {
        if (optimum.mask & (1<<i)) add(card,'div',clue(tr,sheet,i,v));
      }
    }
  }
  if (!paper.code) return;
  if (paper.price === optimum.cost) {
    awards.add(sheet.stamp);
    add(card,'strong',tr('최소 잉크 달성 / 설정 수 ','Minimum ink / settings cleared ')+awards.size+' / '+districts.length*16);
  }
  const code = add(card,'input');
  code.readOnly = true;
  code.value = paper.code;
  code.dataset.key = 'inkCode';
  code.setAttribute('aria-label',tr('복사할 도전장','Challenge to copy'));
  code.style.cssText = 'box-sizing:border-box;width:100%;font-size:16px';
  code.onclick = () => code.select();
  action(card,'inkTry',tr('직접 풀기','Test puzzle'),() => begin(paper));
}

export function pressDesk(ui,sites,districts,district,area) {
  const { main,add,tr,action } = ui;
  desk ??= make(sites,districts,area,3,1);
  if (!desk) return add(main,'p',tr('지도를 불러올 수 없습니다.','Map unavailable.'));
  const title = sheet => district(districts[sheet.area])+' / '+sheet.legs+tr('구간',' legs');
  const tabs = add(main,'nav');
  action(tabs,'inkEdit',tr('출제','Design'),() => { solving = false; versus = false; })
    .setAttribute('aria-pressed',String(!versus && !solving));
  action(tabs,'inkPlay',tr('도전장 풀기','Solve challenge'),() => { solving = true; versus = false; })
    .setAttribute('aria-pressed',String(!versus && solving));
  action(tabs,'inkDuel',tr('추적 대전','Detective duel'),() => { versus = true; })
    .setAttribute('aria-pressed',String(versus));
  if (versus) {
    const root = add(main,'div',tr('대전 준비 중','Preparing match'));
    import('./field-duel-panel.js').then(({ duelPanel }) => {
      if (!ui.signal.aborted && root.isConnected) duelPanel(ui,root,sites,districts,district,desk.sheet,clue);
    }).catch(() => {
      if (!ui.signal.aborted && root.isConnected) root.textContent =
        tr('대전을 열지 못했습니다. 다시 선택하세요.','Could not open the duel. Select the tab again.');
    });
    return;
  }
  if (solving) {
    play(ui,title);
    receive(ui,sites,districts,title);
  } else {
    add(main,'p',tr('단서를 지워 답이 하나만 남는 가장 저렴한 도전장을 만드세요. 코드를 복사해 친구에게 보낼 수 있습니다.',
      'Erase clues to leave a single solution at minimum ink. Copy the code to challenge a friend.'));
    edit(ui,sites,districts,district,title);
  }
}
