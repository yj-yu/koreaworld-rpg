// Office and wall frontages by palace, in local metres.
export default {
  gyeongbokgung: {
    office: [56, -62, -1.627, 19.8, 7.2, 5],
    walls: [[-54.8, -20.1, -25, -19.2, 4.1], [60.1, -38.7, 64, -38.6, 2.8], [64, -38.6, 62.2, -50.7, 2.8]],
  },
  changdeokgung: {
    office: [-36.8, -42, 1.5, 33, 11.6, 6],
    walls: [[-28.5, -23.2, -7, -19, 3.1]],
  },
  changgyeonggung: {
    office: [-12.8, -28.2, 1.66, 9, 2.5, 3],
    walls: [[-13.8, -22.9, -12.4, -8.5, 2.8], [-11, 11, -8, 36, 2.8], [-13.4, -33, -14, -42, 2.8]],
  },
  deoksugung: {
    office: [-15.3, -10.9, 1.37, 4.3, 2.3, 2],
    // North of Daehanmun along Sejong-daero to the lane behind the palace: the line keeps between the garden and the subway exits (estimate).
    walls: [[-16.8, -14.3, -8, -12.6, 2.55], [-8, -12.6, 3, -57.2, 2.55], [-20.4, 5, -21.6, 10.6, 2.55], [-21.6, 10.6, -33.9, 8.9, 2.55],
      [3, -57.2, -3, -100, 2.55], [-3, -100, -12, -140, 2.55], [-12, -140, -17.7, -166.7, 2.55],
      // The stone wall street: from Daehanmun along Deoksugung-gil to the rotary and up the lane in the west, 7 m from the middle of the road (estimate).
      // 1: always the plain form with relief from its picture. A surveyed piece has 14,736 triangles and the lane runs right beside the wall.
      [-33.9, 8.9, -87.2, 2.3, 2.55, 1], [-87.2, 2.3, -170.8, 12.9, 2.55, 1], [-170.8, 12.9, -197.2, 15.9, 2.55, 1],
      [-197.2, 15.9, -207.2, 17.0, 2.55, 1], [-207.2, 17.0, -238.2, 20.1, 2.55, 1], [-238.2, 20.1, -246.2, 19.1, 2.55, 1],
      [-246.2, 19.1, -251.2, 13.5, 2.55, 1], [-251.2, 13.5, -255.2, 6.0, 2.55, 1], [-255.2, 6.0, -271.2, -18.5, 2.55, 1],
      [-271.2, -18.5, -282.7, -30.5, 2.55, 1], [-282.7, -30.5, -284.2, -39.5, 2.55, 1], [-284.2, -39.5, -286.5, -129.5, 2.55, 1],
      [-286.5, -129.5, -287.3, -175.5, 2.55, 1]],
  },
  gyeonghuigung: {
    office: [8.1, -14, 0.56264, 2.35, 0.26, 0],
    walls: [],
  },
};
