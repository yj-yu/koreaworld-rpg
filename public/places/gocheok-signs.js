import { sheet } from './shapes.js';
import { batch } from './gocheok-mesh.js';

// Original pregame art. The two boards share an atlas with the fence,
// wayfinding and suite panels. Neither board purports to show a live game.
export function signage(T) {
  const B = batch(T),
    cells = {};
  const map = sheet(T, 2048, 2048, (c, w, h) => {
    function cell(id, x, y, a, b, draw) {
      cells[id] = [(x + 2) / w, 1 - (y + b - 2) / h, (x + a - 2) / w, 1 - (y + 2) / h];
      c.save();
      c.translate(x, y);
      c.beginPath();
      c.rect(0, 0, a, b);
      c.clip();
      c.scale(a / 1024, b / 512);
      draw();
      c.restore();
    }
    function rect(x, y, w, h, fill) {
      c.fillStyle = fill;
      c.fillRect(x, y, w, h);
    }
    const white = '#f8fcff',
      navy = '#0b1932',
      gold = '#ffe459',
      ice = '#77e7ff';
    function label(s, x, y, size, color = white, width = 960, italic = false) {
      c.fillStyle = color;
      c.font = (italic ? 'italic ' : '') + '900 ' + size + 'px Arial, "Apple SD Gothic Neo", sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(s, x, y, width);
    }
    function gradient(a, b) {
      const g = c.createLinearGradient(0, 0, 845, 518);
      g.addColorStop(0, a);
      g.addColorStop(1, b);
      rect(0, 0, 1024, 512, g);
    }
    cell('score', 0, 0, 1024, 512, () => {
      gradient('#112c4b', '#060d1b');
      rect(0, 0, 1024, 86, '#12467f');
      label('고척스카이돔', 196, 48, 48);
      label('SEOUL    /    BASEBALL', 748, 47, 39, ice, 454, true);
      for (let i = 0; i < 13; i++) {
        const x = 175 + 64.5 * i;
        rect(x, 101, 2, 234, '#49546c');
        if (i < 12) label(i < 9 ? i + 1 : 'RHE'[i - 9], x + 32, 132, 37, i < 9 ? white : gold);
      }
      for (const y of [101, 165, 251, 335]) rect(10, y, 1004, 3, '#535f70');
      for (let j = 0; j < 2; j++) {
        const y = 209 + 85 * j;
        label(j ? 'HOME' : 'AWAY', 92, y, 46, j ? gold : white, 142);
        for (let i = 0; i < 12; i++) label(i > 8 ? '0' : '-', 207 + i * 64.5, y, 48, i > 8 ? gold : '#859fb7');
      }
      for (let i = 0; i < 3; i++) {
        const x = 54 + i * 260;
        label('BSO'[i], x, 421, 54, ['#77ef90', gold, '#ff6569'][i]);
        for (let k = 0; k < (i ? 2 : 3); k++) {
          c.beginPath();
          c.arc(x + 54 + k * 52, 417, 19, 0, Math.PI * 2);
          c.fillStyle = '#34435b';
          c.fill();
        }
      }
      for (let i = 0; i < 3; i++) {
        c.save();
        c.translate(885 + 52 * (i - 1), i === 1 ? 388 : 439);
        c.rotate(0.7854);
        rect(-29, -29, 58, 58, '#8791a6');
        rect(-23, -23, 46, 46, '#27334a');
        c.restore();
      }
    });
    cell('dome', 1024, 0, 1024, 512, () => {
      gradient('#0348bd', '#101f54');
      for (let i = -500; i < 1500; i += 38) {
        c.beginPath();
        c.moveTo(i, 512);
        c.lineTo(i + 625, 0);
        c.strokeStyle = '#368dff55';
        c.lineWidth = 9;
        c.stroke();
      }
      c.save();
      c.translate(795, 235);
      c.rotate(0.57);
      const orb = c.createRadialGradient(-80, -65, 12, 0, 0, 211);
      orb.addColorStop(0, 'white');
      orb.addColorStop(0.73, '#d1ebff');
      orb.addColorStop(1, '#6d8bc0');
      c.beginPath();
      c.arc(0, 0, 208, 0, Math.PI * 2);
      c.fillStyle = orb;
      c.fill();
      c.clip();
      for (let i of [-1, 1]) {
        c.beginPath();
        c.arc(317 * i, 0, 225, 0, Math.PI * 2);
        c.lineWidth = 7;
        c.strokeStyle = '#8b2541';
        c.stroke();
        c.lineWidth = 20;
        c.setLineDash([4, 11]);
        c.stroke();
        c.setLineDash([]);
      }
      c.restore();
      label('SEOUL', 177, 91, 55, ice, 340, true);
      label('GOCHEOK', 353, 220, 129, white, 625, true);
      label('SKY DOME', 297, 342, 95, gold, 555, true);
      rect(0, 454, 1024, 58, '#eb284d');
      label('고척스카이돔     |     SEOUL  BASEBALL', 512, 485, 38);
    });
    const signs = [
      ['home', '고척스카이돔', '#133970', white],
      ['seoul', 'SEOUL', '#e7eff7', '#11315c'],
      ['ball', 'BASEBALL', '#b42043', white],
      ['city', '서울특별시', '#087e9c', white],
      ['zone', 'GOCHEOK', '#ffcb44', '#171934'],
      ['sky', 'SKY DOME', '#1563ad', white],
      ['99', '99 m', '#143352', gold],
      ['122', '122 m', '#143352', gold],
      ['field', '↑   그라운드    FIELD', navy, white],
      ['exit', '정문    MAIN GATE    ↑', '#12705c', white],
      ['up', '↕    상단 관중석   3F', navy, gold],
      ['down', '↕    정문 통로   2F', navy, gold],
      ['first', '1루   FIRST BASE', '#20355a', white],
      ['third', '3루   THIRD BASE', '#20355a', white],
      ['deck', 'GOCHEOK  SKY  DOME', '#0f253f', white],
      ['welcome', '고척스카이돔    SEOUL', '#9f1d43', white],
    ];
    signs.forEach(([id, s, bg, fg], i) =>
      cell(id, (i % 2) * 1024, 512 + (i >> 1) * 128, 1024, 128, () => {
        rect(0, 0, 1024, 512, bg);
        c.scale(1, 4);
        label(s, 512, 69, 104, fg, 928, i === 2 || i === 5);
        rect(0, 0, 1024, 7, '#ffffff40');
        rect(0, 115, 1024, 13, '#00000022');
      }),
    );
    for (let i = 0; i < 32; i++)
      cell('s' + i, (i % 8) * 256, 1536 + (i >> 3) * 128, 256, 128, () => {
        rect(0, 0, 1024, 512, navy);
        rect(0, 0, 84, 512, i < 16 ? '#ad2e4c' : '#3697b4');
        label((i < 16 ? 101 : 301) + (i % 16), 552, 306, 379, white);
      });
  });
  return {
    sign(id, a, b, h) {
      B.wall(a, b, h, '#ffffff', cells[id]);
    },
    mesh: () => B.mesh('gocheok-boards', map),
  };
}
