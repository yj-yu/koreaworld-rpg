// Who plays: rows of ../tasks.js, [act they stand in between two others, figure, wardrobe, size of 1.62 m]. A game gives them other acts beat by beat.
// Sizes: Size Korea measured 172.5 cm for men and 159.6 cm for women of 20 to 69 in its eighth survey (2020 to 2023, from memory: ESTIMATED), pupils ESTIMATED.
const MAN = [1.0, 1.06];
const WOMAN = [.95, 1.0];
const ELDER = [.93, 1.01];
const KID = [.8, .94];

export const SPORT_ROLES = {
  redPlayer: ['footReady', 'player', 'redSide', MAN],
  bluePlayer: ['footReady', 'player', 'blueSide', MAN],
  redLayered: ['footReady', 'player', 'redCold', MAN],
  blueLayered: ['footReady', 'player', 'blueCold', MAN],
  keeper: ['keeperReady', 'player', 'keeper', MAN],
  referee: ['footReady', 'player', 'official', MAN],
  redKid: ['footReady', 'schoolkid', 'redSide', KID],
  blueKid: ['footReady', 'schoolkid', 'blueSide', KID],
  schoolkid: ['armsUp', 'schoolkid', 'schoolkid', KID],
  turner: ['trunkTurn', 'schoolkid', 'schoolkid', KID],
  teacher: ['stand', 'farmer', 'runnerCold', MAN],
  racketMan: ['racketReady', 'racketMan', 'racket', MAN],
  racketWoman: ['racketReady', 'racketWoman', 'racket', WOMAN],
  jogger: ['runLap', 'player', 'runner', MAN],
  joggerWoman: ['runLap', 'runnerWoman', 'runner', WOMAN],
  joggerLayered: ['runLap', 'player', 'runnerCold', MAN],
  walker: ['walkLap', 'farmer', 'runnerCold', MAN],
  walkerWoman: ['walkLap', 'runnerWoman', 'runnerCold', WOMAN],
  walkerOld: ['walkLap', 'granny', 'elderWoman', [.91, .97]],
  golfer: ['clubRest', 'golfer', 'golfer', MAN],
  caddie: ['stand', 'caddie', 'caddie', WOMAN],
  pitcher: ['fielding', 'fielder', 'homeNine', MAN],
  batter: ['awaiting', 'batter', 'awayNine', MAN],
  umpire: ['stand', 'farmer', 'official', MAN],
  gateballer: ['malletRest', 'gateballer', 'gateball', ELDER],
  bowman: ['bowRest', 'bowman', 'archer', MAN],
  skater: ['glide', 'skater', 'skater', [.93, 1.04]],
  fan: ['applaud', 'farmer', 'runnerCold', MAN],
  fanWoman: ['applaud', 'runnerWoman', 'runnerCold', WOMAN],
};

/** Things that take part: figure, wardrobe and size, which for a ball is its radius in metres by the rules of its sport */
export const SPORT_THINGS = {
  soccerBall: ['ball', 'whiteBall', .11],       // IFAB law 2: 68 to 70 cm round
  futsalBall: ['ball', 'whiteBall', .101],      // FIFA futsal law 2: 62 to 64 cm
  jokguBall: ['ball', 'whiteBall', .105],       // 21 cm through
  basketball: ['ball', 'orangeBall', .12],      // FIBA: size 7, 75 to 77 cm
  volleyball: ['ball', 'plainBall', .105],      // FIVB rule 3: 65 to 67 cm
  tennisBall: ['ball', 'greenBall', .033],      // ITF rule 3
  shuttle: ['ball', 'plainBall', .032],         // BWF law 2: feathers 58 to 68 mm across
  baseball: ['ball', 'plainBall', .037],        // Official Baseball Rules 3.01
  gateBall: ['ball', 'orangeBall', .0375],      // World Gateball Union: 7.5 cm
  golfBall: ['ball', 'plainBall', .0214],       // R&A: 42.67 mm
  cart: ['cart', 'cart', 1],
};
