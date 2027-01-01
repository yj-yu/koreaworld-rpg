"""Rooftop walk at the north-west corner of the old station.

Extend the retained station footprint, including the 4 m overhang omitted
from its simplified outline. See docs/seoullo.md for the reference photos.
"""
from math import pi

import numpy as np

X, Y, Z = -754.74, 44.77, 1128.85
WIDTH, LENGTH = 31.50, 43.8
LIGHTS = [(5.7,6.1), (5.7,20), (5.7,34.8), (25.6,6.1), (25.6,34.8)]


def roof_paint(site, base, light):
    # Reuse a clear corner of the paving image instead of another texture.
    from seoullo_plaza import uv, TOP
    assert all(u>=392 or v>TOP+295 for tile in site['stone'] for u,v in map(lambda p:uv(*p),tile))
    a,b = np.mgrid[:280,:380]
    x,z = (a-12)/8, (b-12)/8
    rng = np.random.default_rng(133)
    seam = np.minimum.reduce([x,WIDTH-x,z,LENGTH-z])
    tile = rng.random((70,95))[a//4,b//4]*.075+.95
    tone = (1-.14*((a%4==0)|(b%4==0)))*tile
    deck = np.where((np.minimum(abs(z-5),abs(z-36))<1.7)|(abs(x-4)<1.6),.71,1)
    floor = (deck*tone)[:,:,None]*[194,186,168]
    turf = (x>=6.5)&(x<=25)&(z>=7)&(z<=33.7)
    turf &= np.hypot(np.maximum(0,np.abs(x-15.75)-7.85),np.maximum(0,np.abs(z-20.35)-11.95))<1.4
    grass = (1.0+rng.normal(0,.09,x.shape)+.028*np.cos(z*2)+.05*np.sin(x*2.3))[:,:,None]*[120,139,72]
    floor = np.where(turf[:,:,None],grass,floor)
    pool = np.zeros_like(x)
    for px,pz in LIGHTS:
        d=np.hypot(x-px,z-pz)
        pool+=np.exp(-d*d/29.)
        floor *= (1-.49*np.exp(-d*4))[:,:,None]
    # Edge darkening, light from the entrance, and alternating pergola shadows.
    shadow = (.85+.15*np.clip(seam/1.6,0,1))*(1-.17*((x<3.96)&(z>15)&(z<33)&(b%20<5)))
    pool += .49*np.exp(-np.square((z-41)/1.6))
    base[:280,:380] = floor*shadow[:,:,None]
    light[:280,:380] = pool[:,:,None]*np.where(turf[:,:,None],[58,52,29],[143,117,86])


def station_roof(park):
    stone, lit = park.solid, park.paint
    cream, zinc, dark = 'e8e7dd', 'b8bfc1', '47494c'
    def p(x,z,h=0):
        return (X+x,Y+h,Z+z)
    def box(x,z,h,w,height,d,ink=cream):
        stone.box(p(x,z,h),w,height,d,ink,bottom=True)
    def rail(x,z,a,b):
        park.rail(p(x,z),p(a,b))
    def barrier(x,z,a,b,d,h):
        park.barrier(p(x,z),p(a,b),d,h,-.12)
    deck=[p(0,0),p(0,LENGTH),p(WIDTH,LENGTH),p(WIDTH,0)]
    park.platform(deck)
    lit.face(deck,[(12+(z-Z)*8,972+(x-X)*8)for x,_,z in deck])
    # Thin cap at the existing roof level, with a band of recessed glazing.
    box(WIDTH/2,LENGTH/2,-2.58,WIDTH,2.535,LENGTH,'acb0ae')
    box(WIDTH/2,LENGTH/2,-.35,WIDTH+.22,.32,LENGTH+.22)
    for z in (0,LENGTH):
        box(WIDTH/2,z,-2.48,WIDTH,1.84,.15,'4b5b64')
        for i in range(14):
            box((i+.5)*WIDTH/14,z,-2.48,.107,1.98,.18,zinc)
    # The top landing is open on the full width of the approach.
    rail(0,.02,0,LENGTH)
    rail(0,LENGTH,WIDTH,LENGTH)
    rail(WIDTH,LENGTH,WIDTH,0)
    rail(WIDTH,0,3.56,0)
    # Slender white trellis, independent planters along the outer wall.
    for z in [15+2.5*i for i in range(8)]:
        for x in (.46,3.92):
            box(x,z,0,.092,3.1,.092)
            if x>1:
                barrier(x,z-.10,x,z+.1,.18,3.12)
        box(2.19,z,3.03,3.66,.112,.10)
        if z==32.5:
            continue
        box(.55,z+1.25,0,.86,.47,2.42,'c3b8a6')
        box(.55,z+1.25,.47,.79,.053,2.26,'60503a')
        park.shrub(p(.55,z+1.25,.53),.61,.79,1)
        for i in range(3):
            park.spray(p(.56,z+.5+i*.51,1.83+.13*i),1.21,1.54,2,pi*.14*i,.38)
            park.spray(p(.43,z+.72+i*.65,2.83),1.45,.44,0,.2,.92)
    barrier(.56,15,.56,32.5,.94,1.35)
    for x in [.46,2.17,3.92]:
        box(x,23.75,3.09,.089,.093,17.68)
    for x,z in LIGHTS:
        stone.pole(p(x,z),p(x,z,3.45),.074,.048,7,dark)
        box(x+.17,z,3.37,.52,.12,.19,dark)
        lit.box(p(x+.22,z,3.31),.34,.065,.14,1,top=False,bottom=True)
        barrier(x,z-.08,x,z+.08,.17,3.44)
    # Beds and the timber rim facing the tracks.
    for z in (10,19.3,28.6):
        box(29.52,z,0,1.54,.52,8.25,'b7b4ab')
        box(29.52,z,.52,1.36,.024,8.13,'5f4e39')
        box(28.66,z,.45,.67,.12,8.29,'b88858')
        barrier(29.32,z-4.14,29.32,z+4.14,2.06,.57)
        for i in range(7):
            park.shrub(p(29.52,z-3.45+i*1.15,.54),.66,.63,(0,7,1,6,5,4,0)[i])
    # Low bleachers at the end of the lawn. Leave the viewing rail accessible.
    for x in (9,21):
        for i in range(3):
            box(x,39.5+i*.46,0,8.5,.14*(i+1),.46,['bb966e','91684b','b07e54'][i])
        barrier(x-4.25,39.96,x+4.25,39.96,1.38,.44)
