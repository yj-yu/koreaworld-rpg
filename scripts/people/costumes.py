"""Costumes: the reward outfits of KO-OP avatars as sewn clothes. They reuse the cuts of the ordinary wardrobe.
No real unit, agency, brand or emblem is shown. The paint is in costumes_paint.py, hard parts (armour, helmets, pouches)
are props of public/people/props.js."""
import cut
from tops_more import work_vest

DRESS = dict(chestEase=.18, hipsEase=.26, bicepsEase=.34, rib=0, cuff=0, collar=.018)
WARDROBE = {
    # room: trousers lie between a tunic and the thighs of a seated person
    # a king in the field: a short belted tunic under his plate
    'tunic-king': dict(kind='dress', layer=2, room=.026, over=['jeans'], paint='royal', sew={'m': DRESS | dict(length=.46, flare=.22, cuffEase=.35)}, look={}),
    # white pressure suit in two parts
    'suit-space': dict(kind='jacket', layer=4, over=['jeans', 'sweater'], paint='space', sew={'any': dict(collar=.040, chestEase=.34, hipsEase=.30, bicepsEase=.58, shoulderEase=.03, lengthBonus=.15, cuff=.040, cuffEase=.9, rib=.045, snug=(.86, .96, 1.1))}, look={}),
    'trousers-space': dict(kind='trousers', layer=1, paint='space_legs', sew={'any': dict(lengthBonus=-.055, narrow=(1.24, 1.30), seatEase=.12, rib=.045)}, look={}),
    'vest-tactical': dict(kind='vest-tactical', layer=4, over=['jeans', 'shirt'], paint='carrier', sew={}, look={}),
    'work-vest-orange': dict(like='work-vest', look=dict(colour=(.62, .155, .018), trim=(.56, .66, .05))),          # the one of today's wardrobe
    'jacket-scifi': dict(kind='jacket', layer=4, over=['jeans', 'sweater'], paint='panels', sew={'any': dict(collar=.055, chestEase=.17, hipsEase=.16, bicepsEase=.30, shoulderEase=.01, lengthBonus=.02, cuffEase=.35, rib=.035, cuff=.030, snug=(.92, .97, 1.1))}, look={}),
    'trousers-scifi': dict(kind='trousers', layer=1, paint='panel_legs', sew={'any': dict(lengthBonus=-.060, narrow=(.84, .78), seatEase=.03)}, look={}),
    'tunic-medieval': dict(kind='dress', layer=2, room=.045, over=['jeans'], paint='bodice', sew={'any': DRESS | dict(length=.34, flare=.24, chestEase=.12, cuffEase=.3)}, look={}),
    'dress-witch': dict(kind='dress', layer=1, knees=-.06, paint='moonlit', sew={'f': dict(length=.60, flare=.70, chestEase=.08, hipsEase=.18, bicepsEase=.30, cuffEase=1.6, rib=0, cuff=0, collar=.012, sleeveLengthBonus=.02, neck=dict(depth=.035, wide=.028, back=.02))}, look={}),
}


def vest_tactical(home, b, m, at, step=.011, **options):
    """Plate carrier: a short, stiff vest without sleeves that zips in front."""
    return work_vest(home, b, m, at, step=step, **(dict(v=.10, chestEase=.24, hipsEase=.24, lengthBonus=.10) | options))


cut.GARMENTS.update({'vest-tactical': vest_tactical})
