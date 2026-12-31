// Each paper cutout occupies a 64-unit square. The miniature in the
// director's desk uses the same silhouette as the finished scene.
const shapes = {
  대전: [
    'M16 50Q6 38 15 24L11 9L25 17Q31 14 37 17L50 8L48 26Q54 37 42 49L41 56H15Z',
    'M41 48C67 49 55 21 59 20M21 28L24 30M39 28L36 30M27 36Q30 41 34 36'
  ],
  강원: [
    'M32 20C12 -7 5 21 18 26C-9 25 5 51 22 40C9 64 38 64 34 45C52 65 67 39 45 34C72 23 50 4 39 24Z',
    'M26 32A6 6 0 1 0 38 32A6 6 0 1 0 26 32Z'
  ],
  제주: [
    'M31 3L38 23L60 21L43 36L52 56L31 44L12 56L20 36L3 21L25 23Z',
    'M31 22V38M23 30H39'
  ],
  부산: [
    'M3 36H60L48 50H15ZM16 32V20H43L52 32ZM22 16V7H30V16Z',
    'M24 26H27M34 26H37M7 56Q13 52 20 56T33 56T46 56T59 56'
  ],
  인천: [
    'M13 36C12 17 52 17 51 36C49 51 15 51 13 36ZM7 9L12 17L19 11Q22 28 9 24Q2 21 7 9ZM57 9L52 17L45 11Q42 28 55 24Q62 21 57 9Z',
    'M23 32H25M39 32H41M16 30L10 23M48 30L54 23M16 39L5 46M48 39L59 46M23 44L14 54M41 44L50 54'
  ],
  경남: [
    'M20 12H44C61 19 61 42 44 49H20C3 42 3 19 20 12ZM24 5H40V10H24ZM24 51H40V56H24Z',
    'M25 13Q14 30 25 48M39 13Q50 30 39 48M32 14V48M32 56V61'
  ],
  경기: [
    'M8 23H56V55H40V41A8 8 0 0 0 24 41V55H8ZM2 20Q23 20 32 6Q41 20 62 20Z',
    'M15 27V49M49 27V49M11 33H18M46 33H53'
  ],
  대구: [
    'M4 24Q32 8 60 24C54 59 10 59 4 24Z',
    'M6 24Q32 35 58 24M15 23L17 29M24 20L25 30M33 18V30M42 20L40 30M50 23L48 28'
  ],
  경북: [
    'M10 13Q32 3 54 13L51 39Q32 68 13 39Z',
    'M16 22L24 25M48 22L40 25M19 29H24M40 29H45M31 26L28 35H34M23 40Q32 50 41 40'
  ],
  전북: [
    'M32 54L3 23Q32 -4 61 23Z',
    'M32 54L16 16M32 54L26 12M32 54L38 12M32 54L48 16M28 47H36M32 54V59'
  ],
  충북: [
    'M6 27H16L31 13V51L16 37H6Z',
    'M38 24Q46 32 38 40M44 17Q58 32 44 47M51 11Q68 32 51 53'
  ],
  충남: [
    'M5 42Q22 46 27 29C35 1 59 12 56 30Q46 22 43 34Q41 50 59 53H5Z',
    'M12 49Q29 46 33 35M39 21L41 19M16 31L18 29M8 21L9 22'
  ],
  세종시: [
    'M18 23H45V48H18L6 26L10 22L18 31ZM22 15H41V20H22Z',
    'M44 26C63 18 63 51 44 43M24 30V41M31 30V41M38 30V41M5 32V35M9 40V43'
  ],
  울산: [
    'M26 4H38L40 13L48 16L56 12L62 24L55 30V36L61 41L54 52L46 48L39 52L37 61H26L24 52L17 48L9 52L3 41L9 35V28L3 23L9 12L17 16L24 13Z',
    'M21 32A11 11 0 1 0 43 32A11 11 0 1 0 21 32Z'
  ],
  전남광주: [
    'M9 12Q9 6 17 6H47Q55 6 55 12V52H9ZM13 53H22V59H13ZM42 53H51V59H42Z',
    'M15 16H49V34H15ZM32 16V34M17 43H22M42 43H47M26 11H38'
  ]
};

export function cutout(parent,region,index) {
  const ns = 'http://www.w3.org/2000/svg';
  const figure = document.createElementNS(ns,'svg');
  figure.setAttribute('viewBox','0 0 64 64');
  figure.setAttribute('aria-hidden','true');
  figure.setAttribute('class','paper-prop');
  for (const [layer,d] of shapes[region].entries()) {
    const line = document.createElementNS(ns,'path');
    line.setAttribute('d',d);
    line.setAttribute('fill',layer ? 'none' : ['#88dfda','#ffc381','#dbb7ff'][index]);
    line.setAttribute('stroke',layer ? '#15354a' : '#fff7e4');
    line.setAttribute('stroke-linecap','round');
    line.setAttribute('stroke-width',layer ? '3' : '1');
    figure.appendChild(line);
  }
  parent.appendChild(figure);
}
