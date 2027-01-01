// Ground under the Seongsu Bridge south interchange. The estimated Han levee had raised 28 short
// pieces of road to 25 to 29 m here, from street levels that included the ramps. data/hangang/han-levee.json is lowered to match.
// Rows: lower carriageway flag, half width, then x, z, height every 24 m along a ground road. NGII A2 lane heights, eased into the
// existing terrain, which stands 3 to 5 m above the survey, at the edges of the area. The lower Olympic-daero carriageway really runs
// about 7 m below the upper one behind a retaining wall. A 10 m grid cannot hold that wall, so here it stays 1 m below (estimate).
export const seongsuGrade = [
  [0,8.2,4560,3601,25.2,4583,3604,24.6,4606,3607,24.0,4628,3614,23.1,4649,3621,22.3,4671,3628,21.6,4691,3636,21.1],
  [0,9.5,4691,3636,21.1,4713,3644,21.1,4736,3652,21.1,4758,3660,21.1,4772,3666,21.1],
  [0,10.4,4772,3666,21.1,4794,3674,21.1,4815,3682,21.1,4837,3691,21.0,4858,3699,20.9,4880,3708,20.8,4901,3716,20.7,4923,3724,20.6,4945,3732,20.5,4968,3739,20.4,4991,3747,20.4,5006,3752,20.4],
  [0,10.4,5006,3752,20.4,5029,3759,20.5,5051,3766,20.5,5074,3774,20.6,5096,3781,20.7,5119,3788,20.7,5141,3795,20.8,5163,3802,20.9,5185,3808,20.9,5207,3815,21.0,5229,3821,21.0,5251,3828,21.0,5273,3834,21.1,5288,3839,21.0],
  [0,10.4,5046,3788,19.7,5067,3795,19.9,5089,3802,20.2,5110,3809,20.4,5131,3816,20.6,5153,3821,20.7,5176,3825,20.8,5199,3830,20.8,5222,3834,20.8,5244,3836,20.9,5266,3837,20.9,5288,3839,21.0],
  [0,10.7,5288,3839,21.0,5311,3845,21.2,5333,3851,21.4,5356,3858,21.8,5379,3864,22.4,5401,3870,22.9,5424,3877,23.4,5440,3882,23.7],
  [1,8.7,4674,3604,20.5,4653,3598,21.3,4632,3592,22.2,4609,3587,23.1,4587,3582,24.0,4565,3578,24.8],
  [1,8.0,4974,3714,19.4,4952,3707,19.5,4930,3700,19.6,4908,3692,19.7,4887,3685,19.8,4865,3676,19.9,4843,3668,20.0,4821,3660,20.1,4799,3651,20.1,4777,3643,20.1,4755,3635,20.1,4733,3626,20.2,4711,3618,20.2,4688,3610,20.4,4674,3604,20.5],
  [1,8.0,5326,3821,20.1,5304,3814,20.1,5281,3808,20.1,5259,3801,20.1,5236,3794,20.0,5214,3787,20.0,5191,3780,19.9,5169,3774,19.9,5146,3767,19.8,5124,3760,19.7,5101,3753,19.7,5079,3746,19.6,5056,3739,19.5,5034,3733,19.5,5011,3726,19.4,4989,3719,19.4,4974,3714,19.4],
  [1,7.0,5438,3855,22.6,5416,3848,22.1,5394,3841,21.6,5371,3835,21.0,5349,3828,20.5,5326,3821,20.1],
  [0,4.2,4691,3636,21.1,4705,3648,21.1,4725,3656,21.1,4745,3666,21.1,4762,3678,21.1,4780,3690,21.1,4799,3701,21.1,4820,3709,21.1,4840,3718,21.0,4861,3727,21.0,4882,3737,20.9,4904,3748,20.9,4925,3758,20.9,4940,3771,20.8,4945,3793,20.7,4944,3813,20.6,4941,3837,20.3,4939,3860,20.0,4936,3884,19.7,4934,3907,19.4,4931,3931,19.2,4929,3954,19.1,4926,3976,19.1,4930,3995,19.1,4932,4001,19.1],
  [0,9.7,4946,3999,19.1,4953,3980,19.1,4956,3960,19.2,4959,3938,19.3,4963,3915,19.4,4966,3893,19.6,4969,3870,19.8,4973,3848,19.8,4976,3825,19.7,4986,3806,19.5,4999,3794,19.2],
  [0,9.7,4999,3794,19.2,5016,3787,19.4,5039,3788,19.6,5046,3788,19.7],
  [0,9.5,4935,4119,23.1,4938,4098,22.5,4940,4076,21.8,4942,4054,21.0,4944,4032,20.2,4946,4010,19.5,4946,3999,19.1],
  [0,4.2,4932,4001,19.2,4932,4018,19.9,4929,4040,20.6,4926,4062,21.4,4923,4084,22.2,4920,4106,22.8,4918,4120,23.1],
];
// Riverside park, estimated from photographs of October 2022: flat, a little above the water, with a 1:2 slope up to the road.
const PARK = 6.2, SLOPE = .5, SHOULDER = 9;

const { min, max, hypot } = Math;
export const X0 = 4560, X1 = 5440, Z0 = 3500, Z1 = 4130;
const segs = [];
for (const [low, hw, ...v] of seongsuGrade) for (let i = 3; i < v.length; i += 3) segs.push([v[i-3], v[i-2], v[i-1], v[i], v[i+1], v[i+2], hw, low]);

// Highest ground allowed at a vertex. Infinity where the grade has nothing to say.
export function seongsuCeiling(x, z) {
  if (x < X0 || x > X1 || z < Z0 || z > Z1) return Infinity;
  let cap = Infinity, near = Infinity, north = Infinity, level = 0;
  for (const [ax, az, ah, bx, bz, bh, hw, low] of segs) {
    const dx = bx-ax, dz = bz-az, t = max(0, min(1, ((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz || 1)));
    const d = hypot(x-ax-t*dx, z-az-t*dz) - hw, h = ah+(bh-ah)*t;
    cap = min(cap, h + max(0, d-SHOULDER)*SLOPE);
    if (low && d < north) { north = d; level = h; near = z-az-t*dz; }
  }
  // North of the lower carriageway the bank falls to the park.
  if (near < 0 && north > SHOULDER) cap = min(cap, max(PARK, level - (north-SHOULDER)*SLOPE));
  // Ease the park into the untouched bank at the west end.
  return cap + 14*max(0, 1-(x-X0)/90)*(near < 0 && north > SHOULDER ? 1 : 0);
}
