import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const browser = await chromium.launch(process.env.CHROMIUM_PATH ?
  { executablePath:process.env.CHROMIUM_PATH } :
  process.env.GITHUB_ACTIONS === 'true' && process.platform === 'linux' ? { channel:'chrome' } : {});
try {
  const page = await browser.newPage();
  await page.route('**/*',route => {
    const { pathname } = new URL(route.request().url());
    if (pathname === '/') return route.fulfill({ contentType:'text/html', body:'<!doctype html><body>' });
    if (!/^\/journey\/[\w/-]+\.js$/.test(pathname)) return route.abort();
    return route.fulfill({ contentType:'text/javascript', body:readFileSync(new URL('../public'+pathname,import.meta.url)) });
  });
  await page.goto('http://localhost:19442/');
  const result = await page.evaluate(async () => {
    const { showBoard } = await import('/journey/waterways/board.js');
    const { createRound, size } = await import('/journey/waterways/puzzle.js');
    const row = ['강정','M',40000,10980,74800];
    const round = createRound('강진군',row);
    let active = true;
    showBoard(document.body,'강진군',row,() => active,() => {});
    const cells = [...document.querySelectorAll('.cw-tile')];
    const [hint,reset] = document.querySelectorAll('.md-actions button');
    const observer = new MutationObserver(() => {});
    observer.observe(document.querySelector('.cw-grid'),{ subtree:true, childList:true, attributes:true });
    const snapshot = () => cells.map(tile => tile.cloneNode(true));
    const initial = snapshot();
    function verify(previous) {
      const changes = observer.takeRecords();
      const touched = new Set(changes.map(m => m.target.closest('.cw-tile')));
      const complete = round.wet.size === size;
      if (hint.disabled !== complete) throw Error('Hint state');
      cells.forEach((tile,i) => {
        if (previous && touched.has(tile) && previous[i].isEqualNode(tile)) throw Error('Redundant tile write '+i);
        const mask = round.board[i], wet = round.wet.has(i);
        const names = ['위쪽','오른쪽','아래쪽','왼쪽'];
        const exits = names.filter((_,d) => mask & (1 << d)).join(' ');
        const state = !i ? '물 공급원' : wet ? '물길 연결' : '연결 전';
        const label = tile.getAttribute('aria-label').split(' / ');
        if (label[1] !== state || label[2] !== exits) throw Error('Accessible label '+i);
        if (tile.disabled !== (complete || !i || mask === 15)) throw Error('Disabled '+i);
        if (tile.dataset.wet !== String(wet)) throw Error('Water '+i);
        tile.querySelectorAll('i').forEach((arm,d) => {
          if (arm.hidden !== !(mask & (1 << d))) throw Error('Direction '+i);
        });
      });
    }
    verify();
    for (let i=1; i<size; i++) {
      const previous = snapshot();
      cells[i].click();
      round.rotate(i);
      verify(previous);
    }
    for (let i=0; i<size && !hint.disabled; i++) {
      const previous = snapshot();
      hint.click();
      round.help();
      verify(previous);
    }
    const complete = hint.disabled;
    const finished = snapshot();
    reset.click();
    round.reset();
    verify(finished);
    active = false;
    cells.find(tile => !tile.disabled).click();
    hint.click();
    reset.click();
    return { complete, restored:initial.every((tile,i) => tile.isEqualNode(cells[i])),
      inactiveWrites:observer.takeRecords().length };
  });
  assert.deepEqual(result,{ complete:true, restored:true, inactiveWrites:0 });
  const sequence = await page.evaluate(async () => {
    const { showBoard } = await import('/journey/waterways/board.js');
    const { stages } = await import('/journey/waterways/fields.js');
    const row = ['강정','M',40000,10980,74800];
    function play(site,solve) {
      document.body.replaceChildren();
      showBoard(document.body,'강진군',site,() => true,() => {});
      const grid = document.querySelector('.cw-grid');
      const board = grid.cloneNode(true);
      const [hint,reset,leave] = document.querySelectorAll('.md-actions button');
      if (solve) {
        for (let i=0;i<16 && !hint.disabled;i++) hint.click();
        if (!hint.disabled) throw Error('Incomplete board');
        reset.click();
        if (!grid.isEqualNode(board)) throw Error('Reset advanced');
      }
      leave.click();
      return board.innerHTML;
    }
    const boards = [];
    for (let i=0;i<stages;i++) {
      const retry = play(row,false);
      if (retry !== play(row,true)) throw Error('Abandon advanced');
      boards.push(retry);
      if (play(row.slice(),false) !== boards[0]) throw Error('Shared progress');
    }
    return [new Set(boards).size,play(row,false) === boards[0]];
  });
  assert.deepEqual(sequence,[25,true]);
} finally {
  await browser.close();
}
