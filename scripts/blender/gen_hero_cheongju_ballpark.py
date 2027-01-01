"""Cheongju ballpark: teal seats round left field, yellow and pink ones along first base, a white folded roof
behind home plate. Outlines, turn and colours follow the satellite picture, heights are estimates.
"""
import ballpark_kit as kit
from ballpark_kit import site

# Outlines as x east, z south.
OUTER = [(12, -73), (30, -78), (45, -73), (58, -58), (65, -35), (65, 0), (65, 45), (60, 60), (45, 73), (20, 80), (0, 78), (-25, 67),
         (-50, 45), (-70, 22), (-79, 0), (-80, -20), (-74, -38), (-60, -50), (-35, -60), (-10, -68)]
INNER = [(10, -50), (30, -55), (42, -52), (51, -42), (53, -12), (48, 0), (47, 58), (44, 64), (30, 67), (0, 68), (-20, 61), (-40, 45),
         (-57, 22), (-60, 5), (-66, -20), (-64, -24), (-30, -33), (-8, -42), (-3, -47)]
TEAL, PINK, GOLD = ['63b3ac', '59a8a1', '6fbdb6'], ['d9a5b2', 'cf99a7', 'e0b0bc'], ['cdbd6c', 'c3b362', 'd7c878']
SLATE = ['6d7a86', '64717d', '778490']
kit.use(OUTER, INNER, (34, -37), -35.7, 100, -132, (-40, 27),
        lambda a, r: SLATE if -40 < a < 27 else PINK if r < 3 and (a > 44 or -100 < a) else GOLD if a > 0 else TEAL,
        sheets=13, high=19, tall=10, rake=.46)


def rest(k):
    t = kit.local
    kit.dugout(k, t([(-6, -41), (6, -46), (5, -48.4), (-7, -43.4)]), '3c5f8a')
    kit.dugout(k, t([(50, -34), (50.6, -22), (53, -22), (52.4, -34)]), '3c5f8a')
    kit.board(k, *t([(-54, 44), (-34, 62)]), 15)
    kit.masts(k, t([(-2, -73), (-80, -36), (66, -52), (68, 18), (-66, 32), (30, 80)]))


if __name__ == '__main__':
    kit.build('Cheongju Ballpark', 1979, 'cheongju-ballpark', rest, kit.benches(['a9a99f', 'b4b3a8', '9f9f95'], rows=3, rise=1.8),
              grass=('4c7338', '578042'), clay=('b5532f', 'c98a55'), track='b98452')
