// Draw only on an edit, with a fixed backing store even on high DPI screens.
function outline([foot, body, lip, height]) {
  const p = new Path2D();
  p.moveTo(-foot, 0);
  p.lineTo(foot, 0);
  for (const side of [1, -1]) {
    const wall = side * body;
    const rim = side * lip;
    if (side > 0) {
      p.bezierCurveTo(foot, -height * .13, wall, -height * .22, wall, -height * .54);
      p.bezierCurveTo(wall, -height * .87, rim, -height * .83, rim, -height);
      p.lineTo(-lip, -height);
    } else {
      p.bezierCurveTo(rim, -height * .83, wall, -height * .87, wall, -height * .54);
      p.bezierCurveTo(wall, -height * .22, -foot, -height * .13, -foot, 0);
    }
  }
  p.closePath();
  return p;
}

function band(c, pattern, width) {
  c.lineWidth = 1.2;
  for (let x = -72; x <= 72; x += 12) {
    const y = 3 - 3 * (x / width) ** 2;
    c.beginPath();
    if (pattern === 1) {
      for (const dy of [-2, 2]) {
        c.moveTo(x, y + dy);
        c.lineTo(x + 12, 3 - 3 * ((x + 12) / width) ** 2 + dy);
      }
    } else if (pattern === 2) {
      c.moveTo(x, y);
      c.bezierCurveTo(x + 3, y - 9, x + 9, y + 9, x + 12, y);
    } else {
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        c.moveTo(x, y);
        c.ellipse(x + 2 * Math.cos(a), y + 2 * Math.sin(a), 2, 1, a, 0, Math.PI * 2);
      }
    }
    c.stroke();
  }
}

export function paint(canvas, hall, shape, pattern, guide = false, small = false) {
  const c = canvas.getContext('2d');
  const scale = small ? 1 : 2;
  canvas.width = 168 * scale;
  canvas.height = 114 * scale;
  c.scale(scale, scale);
  c.translate(84, 102);
  const [foot, body, lip, height] = shape;
  const wide = Math.max(body, lip, foot);
  const pot = outline(shape);
  const oval = (x, y, rx, ry, fill) => {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    c.fillStyle = fill;
    c.fill();
  };
  oval(3, 1, foot + 10, 5, '#281e1630');
  oval(0, 0, foot, 3, hall.colour);
  c.fillStyle = hall.colour;
  c.fill(pot);
  c.save();
  c.clip(pot);
  if (pattern) {
    c.save();
    c.translate(0, -height * .54);
    c.strokeStyle = hall.ink;
    band(c, pattern, body);
    c.restore();
  }
  const shade = c.createLinearGradient(-wide, 0, wide, 0);
  for (const [at, colour] of [[0, '#27190077'], [.25, '#ffffff33'], [.38, '#ffffff60'], [.65, '#ffefda00'], [.95, '#18172088'], [1, '#18172044']]) {
    shade.addColorStop(at, colour);
  }
  c.fillStyle = shade;
  c.fill(pot);
  c.restore();
  oval(0, -height, lip, 4, hall.colour);
  oval(0, -height, lip - 2, 3, '#302525a8');
  c.strokeStyle = '#3e302d77';
  c.lineWidth = .6;
  c.stroke(pot);
  if (guide) {
    c.strokeStyle = '#a33e1c';
    c.lineWidth = 1.4;
    c.setLineDash([3, 2]);
    c.stroke(outline(hall.shape));
  }
}
