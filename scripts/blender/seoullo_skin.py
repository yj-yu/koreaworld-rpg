"""Original procedural paint for the Seoullo walkway, no external photographs."""
import math
import random
import numpy as np
from PIL import Image, ImageDraw

W, H = 1024, 960
RUN, STEP, INSET, ROAD = 96, 116, 9, 96


def uv_at(row, distance, offset):
    return (32 + 10*distance, row*STEP + INSET + ROAD*(1+offset)*.5)


def rgba(c, gain):
    return tuple(max(0,min(255,round(k*gain))) for k in c) + (255,)


def foliage(folder):
    """Branch and leaf cutouts for the outer sprays on a three-dimensional crown."""
    ss, size = 2, 128
    canvas = Image.new('RGBA',(4*size*ss,2*size*ss),(58,83,46,0))
    for j, (dark,mid,lit) in enumerate([
        ('253b26','446c38','92af56'), ('223e2a','336543','97ad68'),
        ('304527','779046','b8c478'), ('393925','6e843a','adc768'),
        ('172e28','295236','7f9d64'), ('293823','446537','a8b55d'),
        ('38292b','70424e','d77a92'), ('243623','4c743b','98b95b')
    ]):
        rng = random.Random(7140+j)
        d, m, l = (tuple(bytes.fromhex(x)) for x in (dark,mid,lit))
        tile = Image.new('RGBA',(size*ss,)*2,(*m,0))
        pen = ImageDraw.Draw(tile)
        def pt(x,y):
            return (x*ss,y*ss)
        twigs = []
        def bough(x,y,angle,length,tier):
            X,Y=x+length*math.sin(angle), y-length*math.cos(angle)
            pen.line([pt(x,y),pt(X,Y)],fill=(77,68,50,255),width=max(1,tier*ss//2))
            if tier>0:
                for a in (-.85,-.1,.82):
                    bough(X,Y,angle+a+rng.uniform(-.24,.24),length*rng.uniform(.49,.76),tier-1)
            else:
                twigs.append((X,Y))
        for a in (-1.1,-.6,.1,.6,1.18):
            bough(63,84,a,24,3)
        # Irregular outlines, younger leaves towards the open sky.
        for y in (78,62):
            for a in np.arange(0,math.tau,.29):
                r=rng.uniform(24,42)
                twigs.append((64+r*math.cos(a),y+r*.86*math.sin(a)-9))
        for x,y in sorted(twigs,key=lambda t:-t[1]):
            shade=rng.uniform(.76,1.15)
            for k in range(18):
                u,v=x+rng.gauss(0,6),y+rng.gauss(0,5)
                if not (9<=u<119 and 9<=v<=119): continue
                tone=rng.uniform(0,1)
                rgb=d if k<4 else (l if tone>.69+.0013*v else m)
                scale=shade*rng.uniform(.79,1.16)*(1.16-v*.0032)
                a=rng.uniform(-.75,.75)
                s=rng.uniform(1.5,4.6)
                dx=s*math.cos(a)
                dz=s*math.sin(a)
                pen.polygon([pt(u+dx,v+dz),pt(u-.53*dz,v+.53*dx),pt(u-dx,v-dz),pt(u+.56*dz,v-.56*dx)],fill=rgba(rgb,scale))
        canvas.paste(tile,((j%4)*size*ss,(j//4)*size*ss))
    tile=canvas.resize((512,256),Image.Resampling.LANCZOS)
    tile.quantize(128,method=Image.Quantize.FASTOCTREE).save(folder/'foliage.png',optimize=True)


def paints(folder, strips, flowerbeds, lamps, site=None):
    """One non-overlapping UV strip per 96 m. Shadows and bounced light are baked."""
    cream=np.zeros((H,W,3),dtype=np.uint8)
    glow=np.zeros_like(cream)
    rng=np.random.default_rng(7017)
    for r,(run,s0) in enumerate(strips):
        assert r < 8
        q,u = np.mgrid[0:STEP,0:W]
        s=s0+(u-32)*.1
        v=(q-INSET)*2/ROAD-1
        rad=np.interp(s,run.s,[row[3] for row in run.stops])
        z=rad*v
        seam=np.abs(np.remainder(s+3.15,6.3)-3.15)
        # Edges bleach in the light. A subtle brushed grain follows the traffic.
        edge=np.clip(rad*(1-np.abs(v)),0,1)
        noise=rng.normal(0,2.15,v.shape)+rng.normal(0,1,(STEP,1))
        val=184+2*np.sin(.085*s+.6*z)+1.8*np.cos(s*.39-.48*z)+noise
        val*=1-.28*np.maximum(0,1-9*seam)
        val*=.85+.15*np.minimum(1,edge*1.76)
        val+=np.where((edge>.21)&(edge<.29),12,0)
        warm=np.zeros(s.shape)
        blue=np.zeros(s.shape)
        def spread(d,o,R):
            return np.maximum(np.hypot(s-d,z-o)-R,0)
        for trail,d,o,rad0,*_ in flowerbeds:
            if trail is not run or not -10 < d-s0 < RUN+10: continue
            g=spread(d,o,rad0)
            val*=1-.54*np.exp(-2.9*g)-.055*np.exp(-g**2*.34)
            # The light is strongest beyond the recessed skirt, then falls away.
            blue+=np.exp(-g*.61)*(.83+.32*np.exp(-g*3.5))
        for trail,d,o in lamps:
            if trail is run and -15 < d-s0 < RUN+15:
                g=spread(d,o*.60,.58)
                warm+=np.exp(-.103*g*g)*.84
                val*=1-.23*np.exp(-spread(d,o,.09)*6)
        day=val[:,:,None]*np.array([1.026,1.014,.989])
        night=(blue[:,:,None]*np.array([84.,70.,265.])+warm[:,:,None]*np.array([162.,152.,139.]))
        night*=np.clip(.55*day/185+.55,.77,1.12)
        sl=slice(r*STEP,(r+1)*STEP)
        for a,b in [(cream,day),(glow,night)]:
            b=np.clip(b,0,255)
            # Edge dilation keeps the neighbouring strip out of grazing-angle mips.
            b[:INSET]=b[INSET]
            b[INSET+ROAD:]=b[INSET+ROAD-1]
            a[sl]=np.rint(b).astype('uint8')
    # Small cut strips on the atlas, including the foot of each planting vessel.
    for x,fill,illum in [
        (0,(196,197,200),(122,175,255)), (56,(249,237,209),(255,239,210)),
        (112,(92,119,126),(205,160,120)), (168,(194,187,182),(0,0,0)),
        (224,(64,76,95),(22,27,78)), (280,(135,145,165),(33,40,157)),
    ]:
        cream[-32:,x:x+56]=fill
        glow[-32:,x:x+56]=illum
    # Curved concrete, recessed sapphire light channel and contact line.
    for i in range(32):
        rise=np.clip((31-i-4)/23,0,1)
        shimmer=.93+.07*np.sin(np.pi*rise)
        light=np.exp(-3.5*rise)
        cream[H-32+i,360:480]=np.array([209,207,200])*shimmer
        glow[H-32+i,360:480]=[15+light*67,15+light*66,24+light*215]
    # Three short steel passages share the spare right corner of the atlas.
    # Recessed outside lights and a pool just outside the doors (or landing).
    j,i = np.mgrid[:32,:520]
    t = np.clip((i-18)/484,0,1)
    d = np.clip((j-3.5)/24,0,1)
    edge = np.abs(d-.5)*2
    joint = np.minimum(np.remainder(t*8,1),1-np.remainder(t*8,1))
    metal = 184-18*edge**2 + rng.normal(0,2.6,t.shape)
    metal -= 41*np.exp(-joint*82)+18*(edge>.89)
    lamp = np.exp(-((t-.94)/.13)**2)*(1-.35*edge)
    cool = np.exp(-np.square(1-edge)*8)*(.32+.61*np.exp(-joint**2*27))
    cream[-32:,504:] = np.rint(metal[:,:,None]*[1.04,1.02,.99])
    glow[-32:,504:] = np.rint(lamp[:,:,None]*[130,115,89]+cool[:,:,None]*[47,49,123]+[13,14,17])
    if site:
        from seoullo_plaza import paving
        from seoullo_station import roof_paint
        a,b=paving(site)
        roof_paint(site,a,b)
        cream=np.concatenate((cream,a))
        glow=np.concatenate((glow,b))
    for pix,key in ((cream,'day'),(glow,'night')):
        im=Image.fromarray(pix)
        im.save(folder/(key+'.jpg'),quality=91 if key=='night' else 88,subsampling=0,optimize=True)
