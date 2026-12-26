"""Songam ballpark in Chuncheon. Metres, +z runs from home plate to centre field, turned 2 degrees.

Field edge, the two straight blue stands, the pleated white roof behind home
plate, the bare earth field and the dark board follow the satellite picture.
Heights, wall finishes and lights are estimates. See ballpark_kit.py.
"""
import ballpark_kit as kit
from ballpark_kit import site

# Outlines as x east, z south.
OUTER = [(-12, -76), (8, -74), (22, -63), (35, -43), (52, -10), (71, 34), (75, 45), (68, 62), (52, 80), (28, 97), (0, 102), (-33, 97), (-56, 83),
         (-76, 62), (-85, 44), (-86, 33), (-71, 0), (-58, -30), (-46, -58), (-30, -71)]
INNER = [(-5, -48), (5, -46.5), (12, -41), (33, -10), (45, 8), (64, 38), (64, 44), (57, 58), (45, 73), (25, 88), (0, 93), (-30, 88),
         (-50, 75), (-66, 57), (-74, 40), (-73, 34), (-50, 0), (-35, -23), (-21, -43), (-14, -47)]
BLUE, TEAL = ['5b7dba', '5273ae', '6688c4'], ['3f7d78', '478781', '397570']
kit.use(OUTER, INNER, (-5, -29), 2, 118, -116, (-37, 30), lambda a, r: TEAL if -34 < a < 26 and r < 3 else BLUE)


def rest(k):
    """Service halls behind both stands, dugouts, board and light masts."""
    t = kit.local
    kit.hall(k, t([(-52, -69), (-44, -65), (-57, -38), (-68, -14), (-69, -21), (-62, -42)]))
    kit.hall(k, t([(24, -68), (44, -53), (47, -40), (59, -18), (56, -15), (40, -42), (26, -60)]))
    kit.dugout(k, t([(-42, -3), (-36, -12), (-38.4, -13.6), (-44.4, -4.6)]))
    kit.dugout(k, t([(29.5, -4), (36, 6), (38.4, 4.4), (31.9, -5.6)]))
    kit.board(k, *t([(-59, 91), (-40, 101)]))
    kit.masts(k, t([(-51, -64), (-69, -11), (27, -66), (62, 2), (-59, 79), (52, 84)]))


if __name__ == '__main__':
    kit.build('Songam Ballpark', 2009, 'chuncheon-songam-ballpark', rest)
