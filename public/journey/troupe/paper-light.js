import { activeCells, reflectDie, through } from './paper.js';

function hole(ctx, die, x, y, unit, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(unit, unit);
  ctx.fillStyle = color;
  ctx.beginPath();
  if (die === 'o') ctx.arc(0, 0, .34, 0, 2 * Math.PI);
  else if (die === 'd') {
    ctx.moveTo(0, -.43);
    ctx.lineTo(.39, 0);
    ctx.lineTo(0, .43);
    ctx.lineTo(-.39, 0);
  } else if (die === 'v') ctx.rect(-.105, -.41, .21, .82);
  else if (die === 'h') ctx.rect(-.41, -.105, .82, .21);
  else {
    ctx.scale('be'.includes(die) ? -1 : 1, 'ce'.includes(die) ? -1 : 1);
    ctx.moveTo(-.38, -.38);
    ctx.quadraticCurveTo(.44, -.36, .18, .13);
    ctx.quadraticCurveTo(-.36, .49, -.38, -.38);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function stageStencil(ctx, stencil, tick) {
  const { width, height, target } = stencil.plan;
  ctx.save();
  const size = Math.min(170 / width, 176 / height);
  const w = width * size, h = height * size;
  for (const center of [125, 675]) {
    const x = center - w / 2, y = 47;
    ctx.fillStyle = '#4b2338';
    ctx.fillRect(x - 7, y - 6, w + 14, h + 12);
    ctx.fillStyle = '#833a36';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#e6aa54';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 4, y - 3, w + 8, h + 6);
    ctx.save();
    ctx.shadowBlur = 10 + 3 * Math.sin(tick / 5);
    ctx.shadowColor = '#ffbc5a';
    for (let i = 0; i < target.length; i++) {
      if (target[i] === '.') continue;
      const u = center < 400 ? i % width : width - 1 - i % width;
      const die = reflectDie(target[i], { xFlip: center > 400, yFlip: false });
      hole(ctx, die, x + (u + .5) * size, y + (Math.floor(i / width) + .5) * size,
        size, '#fff1ae');
    }
    ctx.restore();
  }
  ctx.restore();
}

function frame(ctx, plan, from, caption, color) {
  const unit = Math.min(348 / plan.width, 340 / plan.height);
  const left = from + 200 - plan.width * unit / 2;
  const top = 245 - plan.height * unit / 2;
  ctx.fillStyle = color;
  ctx.fillRect(left - 5, top - 5, unit * plan.width + 10, unit * plan.height + 10);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff2cc';
  ctx.font = 'bold 23px sans-serif';
  ctx.fillText(caption, from + 200, 40, 370);
  return cell => ({
    x: left + unit * (cell % plan.width),
    y: top + unit * Math.floor(cell / plan.width),
    unit,
  });
}

export function renderPaper(canvas, desk, focus, die, depth, t, showGoal) {
  const { plan, state } = desk;
  const sheet = state.sheets.at(-1);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#22192d';
  ctx.fillRect(0, 0, 800, 450);
  const left = frame(ctx, plan, 0, t('접은 종이', 'Folded sheet'), '#473246');
  const right = frame(ctx, plan, 400, showGoal ? t('주문 도안', 'Order') : t('펼친 모습', 'Unfolded'), '#774147');
  const cells = [];
  const layers = through(sheet, focus, depth);
  const guide = new Map(layers?.map(layer => [layer.cell, reflectDie(die, layer)]));
  for (const i of activeCells(sheet)) {
    const stack = sheet.stacks[i];
    const { x, y, unit } = left(i);
    cells.push({ x, y, unit, i });
    const top = stack.at(-1);
    ctx.fillStyle = top.xFlip !== top.yFlip ? '#e7bd92' : '#ffedc7';
    ctx.fillRect(x + 1, y + 1, unit - 2, unit - 2);
    const mark = state.pattern[top.cell];
    if (mark !== '.') hole(ctx, reflectDie(mark, top), x + unit / 2, y + unit / 2, unit, '#572b45');
    if (stack.length > 1) {
      ctx.fillStyle = '#673138';
      ctx.font = 'bold ' + Math.floor(unit * .28) + 'px sans-serif';
      ctx.fillText(String(stack.length), x + unit * .21, y + unit * .31);
    }
    if (i === focus) {
      ctx.strokeStyle = '#138a8c';
      ctx.lineWidth = 5;
      ctx.strokeRect(x + 3, y + 3, unit - 6, unit - 6);
      if (layers) hole(ctx, die, x + unit / 2, y + unit / 2, unit, '#129682ad');
    }
  }
  for (let i = 0; i < plan.target.length; i++) {
    const { x, y, unit } = right(i);
    const expected = plan.target[i], actual = state.pattern[i];
    ctx.fillStyle = '#49233c';
    ctx.fillRect(x + 1, y + 1, unit - 2, unit - 2);
    if (showGoal && expected !== '.') {
      hole(ctx, expected, x + unit / 2, y + unit / 2, unit, actual === expected ? '#7ee1c0' : '#ffdc86');
    }
    if (!showGoal && actual !== '.') {
      hole(ctx, actual, x + unit / 2, y + unit / 2, unit, expected === actual ? '#ffec9c' : '#ff6c75');
    }
    if (guide.has(i) && !state.report.complete) {
      const good = expected === guide.get(i) && actual === '.';
      ctx.strokeStyle = good ? '#89f7e0' : '#ff737d';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 2, y + 2, unit - 4, unit - 4);
      if (!showGoal && actual === '.') {
        hole(ctx, guide.get(i), x + unit / 2, y + unit / 2, unit, good ? '#80b9b3' : '#d26c8e');
      }
    }
  }
  return cells;
}
