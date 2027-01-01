"""Materials and streetscape for the walk past Yunseul, at the Manri end."""
from math import cos, sin, tau
import numpy as np

PIXELS=6
EXTRA_ROWS=576
TOP=960


def uv(x,y,z):
    return (22+PIXELS*(z-1100),TOP+20+PIXELS*(x+898))


def paving(site):
    """Bake the tiles, tree grilles and light from the eastern road."""
    row,u=np.mgrid[:EXTRA_ROWS,:1024]
    x=(row-20)/PIXELS-898
    z=(u-22)/PIXELS+1100
    rng=np.random.default_rng(1113)
    seam=np.minimum(np.remainder(u,6),np.remainder(row,6))
    grid=rng.normal(0,6,(EXTRA_ROWS//6,172))
    tone=175.+grid[row//6,u//6]+rng.normal(0,3,x.shape)
    tone*=np.where(seam==0,.905,1)
    tone*=np.where((row//6)%5==2,.945,1)
    tone*=np.where((u//6)%5==2,.972,1)
    # Reflect the warmer pool just outside the lit sculpture.
    d=np.hypot(x+832.82,z-1203.62)
    gold=np.exp(np.clip((19-d)*.34,-18,.32))
    spill=np.zeros_like(tone)
    contact=np.zeros_like(tone)
    for a,_,b,_ in site['lights']:
        r=np.hypot(x-a,z-b)
        spill+=np.exp(-.041*r*r)+.12*np.exp(-.015*r*r)
        contact+=np.exp(-r*4)
    for a,_,b,_ in site['benches']:
        contact+=np.exp(-np.square(x-a)*.96-np.square(z-b)*.78)
    for a,_,b,_ in site['trees']:
        t=np.maximum(np.abs(x-a),np.abs(z-b))
        tone[t<.57]*=.34
        tone[(t>=.57)&(t<.72)]*=.81
        contact+=np.exp(-t*1.35)
        spill-=np.exp(-t*1.77)*.26
    finish=np.minimum(1,tone/162)*np.clip(1-.28*contact,.44,1)
    base=tone[:,:,None]*(1-.13*contact[:,:,None])*[1.028,1.012,.978]
    reflected=(spill[:,:,None]*[138,126,105]+gold[:,:,None]*[91,62,25])*finish[:,:,None]
    return [np.rint(np.clip(a,0,255)).astype('uint8') for a in (base,reflected)]


def landscape(park,site):
    stone,lit=park.solid,park.paint
    for tile in site['stone']:
        lit.face(tile,[uv(*p) for p in tile])
    def dot(p,h):
        return p[0],p[1]+h,p[2]
    def barrier(p,w,d,angle,h):
        q=[]
        for i,j in ((-1,-1),(1,-1),(1,1),(-1,1)):
            a,b=.5*i*w,.5*j*d
            q.append((p[0]+a*cos(angle)-b*sin(angle),p[1],p[2]+b*cos(angle)+a*sin(angle)))
        park.outline(q,p[1]+h)
    # Slender street trees, grown in the regular stone grid. Leave spaces
    # between the crowns so they do not read as a solid wall of foliage.
    for x,y,z,_ in site['trees']:
        rng=park.rng
        p=(x,y,z)
        h=rng.uniform(4.0,5.87)
        stone.pole(dot(p,-.16),dot(p,h*.61),.095,.054,6,'746353')
        barrier(p,.17,.17,0,2.28)
        start=rng.uniform(0,tau)
        shade=rng.choice((0,1,2,5,7))
        for j in range(5):
            a=start+j*2.4
            k=rng.uniform(.34,.67)
            crown=(x+k*cos(a),y+h*(.51+.067*j),z+k*sin(a))
            stone.pole(dot(p,h*(.33+j*.044)),crown,.037,.015,4,'846e50')
            for s in (-.79,.79):
                park.spray(dot(crown,-.37),.52*h,.42*h,shade,a+s,.74)
    for x,y,z,_ in site['lights']:
        p=(x,y,z)
        stone.pole(dot(p,-.14),dot(p,4.68),.084,.051,7,'605c56')
        stone.pole(dot(p,-.12),dot(p,.27),.15,.135,8,'474946',True)
        lit.pole(dot(p,4.62),dot(p,5.03),.128,.178,10,1)
        stone.pole(dot(p,5.03),dot(p,5.105),.205,.18,9,'646260',True)
        barrier(p,.24,.24,0,4.84)
    for x,y,z,a in site['benches']:
        p=(x,y,z)
        for side in (-1,1):
            u,v=side*.81*sin(a),side*.81*cos(a)
            stone.box((x-u,y-.19,z+v),.57,.58,.15,'807d74',cos(a),sin(a))
        for i in range(5):
            d=(i-2)*.14
            stone.box((x+d*cos(a),y+.384,z+d*sin(a)),.128,.071,2.31,
                       ('a9794b','b78856','b78351')[i%3],cos(a),sin(a))
        barrier(p,.63,2.28,a,.51)
