"""Wolmyeong ballpark in Gunsan: green seats along both foul lines and round the outfield, a sand coloured
folded roof behind home plate. Outlines, turn and colours follow the satellite picture, heights are estimates.
"""
import ballpark_kit as kit
from ballpark_kit import site

# Outlines as x east, z south.
OUTER = [(10, -88), (30, -93), (50, -88), (65, -75), (78, -55), (79, -10), (80, 40), (68, 50), (50, 70), (25, 80), (0, 84), (-30, 77),
         (-55, 55), (-72, 35), (-79, 0), (-76, -25), (-68, -35), (-45, -52), (-20, -70), (0, -83)]
INNER = [(10, -67), (22, -70), (35, -70), (45, -62), (52, -50), (54, -20), (56, 10), (60, 38), (55, 47), (40, 57), (15, 66), (-10, 68),
         (-30, 58), (-50, 40), (-62, 15), (-67, -5), (-64, -19), (-40, -35), (-15, -51), (0, -61)]
GREEN, NAVY = ['5f8f83', '568579', '6a998d'], ['4b5c86', '44547c', '546690']
kit.use(OUTER, INNER, (27, -48), -26.6, 96, -96, (-21, 31), lambda a, r: NAVY if -21 < a < 31 and r < 5 else GREEN,
        sheets=11, high=19, tall=9.4, rake=.42, sheet=('cbbf9f', 'b9ad8d'))


def rest(k):
    t = kit.local
    kit.dugout(k, t([(1, -57), (11, -64), (9.6, -66), (-.4, -59)]))
    kit.dugout(k, t([(49, -47), (50, -35), (52.4, -35), (51.4, -47)]))
    kit.board(k, *t([(-62, 52), (-42, 72)]), 15)
    kit.masts(k, t([(-14, -77), (-72, -32), (76, -66), (83, -8), (-70, 44), (42, 80)]))


if __name__ == '__main__':
    kit.build('Wolmyeong Ballpark', 1989, 'gunsan-wolmyeong-ballpark', rest, kit.benches(GREEN), grass=('456b4a', '507756'),
              clay=('a4584c', 'c3a27c'), track='96584d')
