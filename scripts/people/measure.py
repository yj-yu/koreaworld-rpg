"""Tailor's measurements (mm) of a body in its sewing pose, named as FreeSewing expects them."""
import numpy as np
from sew import girth, around


def limb(names, *start):
    return [i for i, n in enumerate(names) if n[:4] in start and 'Leg' not in n]


ARM = ('Uppe', 'Lowe', 'Wris', 'Inde', 'Midd', 'Ring', 'Pink', 'Thum')


def measure(b):
    v, J, names = b['v'], b['J'], b['rig'].names
    arm = b['W'][:, limb(names, *ARM)].sum(1); t = v[b['W'][:, limb(names, *ARM)].sum(1) < .6]; leg = J['UpperLeg.L']; body = t[abs(t[:, 0]) < .3]
    low = body[(abs(body[:, 0]) < .006) & (abs(body[:, 1] - leg[1]) < .2) & (body[:, 1] < leg[1] + .04)][:, 1].min()           # crotch
    tape = lambda a, c: {y: girth(t, y)[0] for y in np.arange(a, c, .01)}
    trunk = tape(low + .03, J['Neck'][1] - .1); ys = np.array(list(trunk)); g = np.array(list(trunk.values()))
    pit = J['UpperArm.L'][1] - .075 * np.ptp(v[:, 1]) / 1.74
    mid = (ys > leg[1] + .06) & (ys < pit - .1); waist = ys[mid][g[mid].argmin()]; seat = ys[ys < waist][g[ys < waist].argmax()]
    bust = ys[(ys > waist + .1) & (ys < pit + .02)]; bust = bust[np.argmax([trunk[k] for k in bust])]; hips = waist - (waist - seat) * .5
    ny = J['Neck'][1] + .035; neck = min(girth(v[abs(v[:, 0]) < .075], ny + k, tall=.008)[0] for k in (0, .015, .03, .045)) + .01; r = neck / 6.283 + .008
    near = v[(abs(v[:, 0] - r) < .012) & (v[:, 1] < ny + .04) & (abs(v[:, 2] - J['Neck'][2]) < .06)]; hps = np.array([r, near[:, 1].max(), J['Neck'][2]])
    sho = J['UpperArm.L'] + [.012, 0, 0]; top = v[(abs(v[:, 0] - sho[0]) < .012) & (abs(v[:, 2] - sho[2]) < .04)][:, 1].max()
    c = lambda k, n: J[f'{k}.{n}']; back = girth(t, seat)[1]; zc = (t[abs(t[:, 1] - waist) < .02][:, 2].max() + t[abs(t[:, 1] - waist) < .02][:, 2].min()) / 2
    front = lambda y: (lambda h: sum(np.linalg.norm(h[i] - h[i - 1]) * (h[i][1] + h[i - 1][1] < 2 * zc) for i in range(len(h))))(girth(t, y)[1])
    rise = waist - low; depth = np.ptp(t[abs(t[:, 1] - seat) < .02][:, 2])
    armlen = np.linalg.norm(c('LowerArm', 'L') - c('UpperArm', 'L')) + np.linalg.norm(c('Wrist', 'L') - c('LowerArm', 'L')) + .01
    m = dict(neck=neck, chest=trunk[bust], highBust=trunk[bust] * .97, waist=trunk[waist], waistBack=front(waist), hips=np.interp(hips, ys, g), seat=trunk[seat], seatBack=front(seat),
             biceps=around(c('UpperArm', 'L'), c('LowerArm', 'L'), v[arm > .5], .5), wrist=around(c('LowerArm', 'L'), c('Wrist', 'L'), v[arm > .5], .93),
             knee=around(c('UpperLeg', 'L'), c('LowerLeg', 'L'), v, 1.), upperLeg=around(c('UpperLeg', 'L'), c('LowerLeg', 'L'), v[v[:, 0] > 0], .3),
             shoulderToShoulder=2 * sho[0], shoulderToWrist=armlen, shoulderToElbow=np.linalg.norm(c('LowerArm', 'L') - c('UpperArm', 'L')),
             hpsToBust=hps[1] - bust + .02, hpsToWaistBack=hps[1] - waist + .015, hpsToWaistFront=hps[1] - waist + .03, waistToArmpit=pit - waist, waistToHips=waist - hips, waistToSeat=waist - seat, waistToUpperLeg=rise,
             waistToKnee=waist - J['LowerLeg.L'][1], waistToFloor=waist - v[:, 1].min(), crossSeam=2 * rise + depth * .95, crossSeamFront=rise + depth * .32, head=girth(v, J['Head'][1] + .11)[0],
             bustSpan=.19, ankle=.24, heel=.33, inseam=low - v[:, 1].min(), crotchDepth=rise)
    m = {k: float(x) * 1000 for k, x in m.items()}; m['shoulderSlope'] = float(np.degrees(np.arctan2(hps[1] - top, sho[0] - hps[0])))
    return m, dict(hps=hps, waist=waist, seat=seat, crotch=low, pit=pit, bust=bust, zc=zc)
