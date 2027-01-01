# The life-size ox of Doksan Usijang: python3 scripts/markets/usijang-bull.py writes public/markets/usijang-bull.js
#   needs numpy, scikit-image, fast-simplification. Our own model, sizes are an estimate after road view.
# A Korean ox (hanwoo) standing, from rounded cones joined softly; marching cubes, then simplified. x: to the head, y: up, z: to its left side. Own model.
import numpy as np, json, sys
from skimage.measure import marching_cubes
import fast_simplification as fs
L=[];A=L.append
def c(a,b,r0,r1,k=.07,sz=1,neg=0):A((np.array(a,float),np.array(b,float),r0,r1,k,sz))
# trunk: deep chest, straight back, hump over the shoulder, belly, rump
c((-.62,1.02,0),(.42,1.0,0),.33,.36,.12); c((-.70,1.10,0),(-.45,1.12,0),.27,.30,.12); c((.30,1.10,0),(.55,1.10,0),.31,.27,.12); c((-.2,.88,0),(.3,.86,0),.31,.31,.12); c((-.60,1.235,0),(.36,1.255,0),.15,.15,.12)
c((.26,1.33,0),(.50,1.36,0),.10,.10,.14); c((.60,.80,0),(.72,.92,0),.17,.15,.1)
# neck, dewlap, head, muzzle
c((.52,1.14,0),(1.02,1.33,0),.27,.17,.1); c((.66,.86,0),(1.0,1.12,0),.07,.05,.12); c((1.02,1.37,0),(1.20,1.31,0),.145,.125,.05); c((1.20,1.30,0),(1.42,1.16,0),.115,.082,.05); c((1.40,1.155,0),(1.45,1.135,0),.088,.08,.03)
for s in(1,-1):
    # horns up and out, ears under them, eyes
    c((1.05,1.49,.075*s),(1.03,1.56,.17*s),.034,.029,.02); c((1.03,1.56,.17*s),(1.09,1.68,.21*s),.028,.010,.015)
    c((1.0,1.43,.11*s),(.93,1.42,.27*s),.036,.030,.03); c((.93,1.42,.27*s),(.90,1.40,.32*s),.032,.014,.02); c((1.185,1.375,.10*s),(1.19,1.375,.105*s),.030,.030,.012)
    # front legs: shoulder, elbow, knee, hoof
    d=.10 if s>0 else -.02
    c((.42,1.02,.17*s),(.46,.72,.20*s),.19,.12,.08); c((.46,.74,.20*s),(.45+d,.42,.19*s),.105,.062,.05); c((.45+d,.43,.19*s),(.45+d,.40,.19*s),.07,.066,.03); c((.45+d,.40,.19*s),(.44+d,.13,.19*s),.052,.048,.03); c((.44+d,.13,.19*s),(.47+d,.035,.19*s),.056,.066,.02)
    # hind legs: thigh, stifle, hock, hoof
    h=-.10 if s>0 else .04
    c((-.66,1.06,.15*s),(-.60,.72,.20*s),.235,.145,.08); c((-.60,.74,.20*s),(-.76+h,.50,.19*s),.13,.068,.06); c((-.76+h,.50,.19*s),(-.74+h,.13,.19*s),.062,.050,.03); c((-.74+h,.13,.19*s),(-.70+h,.035,.19*s),.056,.068,.02)
    c((-.86,1.20,.10*s),(-.80,1.24,.11*s),.10,.10,.08)
c((-.92,1.28,0),(-1.0,1.05,0),.045,.032,.05); c((-1.0,1.05,0),(-.99,.62,0),.030,.022,.02); c((-.99,.62,0),(-.98,.45,0),.045,.022,.02)
g=.022; X=np.arange(-1.2,1.65,g);Y=np.arange(-.12,1.85,g);Z=np.arange(-.55,.56,g);P=np.stack(np.meshgrid(X,Y,Z,indexing='ij'),-1)
D=None
for a,b,r0,r1,k,sz in L:
    v=b-a;t=np.clip(((P-a)@v)/max(v@v,1e-9),0,1);d=np.linalg.norm(P-a-t[...,None]*v,axis=-1)-(r0+(r1-r0)*t)
    if D is None:D=d
    else:
        h=np.clip(.5+.5*(D-d)/k,0,1);D=D*(1-h)+d*h-k*h*(1-h)*.8
D=np.maximum(D,-P[...,1]) # flat under the hooves
V,F,_,_=marching_cubes(D,0,spacing=(g,g,g));V+=[X[0],Y[0],Z[0]]
V,F=fs.simplify(V.astype(np.float32),F.astype(np.int32),target_count=int(sys.argv[1]) if len(sys.argv)>1 else 2800)
n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);N=np.zeros_like(V)
for k in range(3):np.add.at(N,F[:,k],n)
N/=np.linalg.norm(N,axis=1)[:,None]+1e-9
# outwards?
ctr=(V*N).sum();print(len(V),len(F),V.min(0),V.max(0),'outward' if ctr>0 else 'inward')
import base64
Vq=np.round((V-[0,0,0])*16000).astype('<i2');Nq=np.round(N*127).astype(np.int8)
open('public/markets/usijang-bull.js','w').write('// The life-size ox at the mouth of the market: our own model, made by scripts/markets/usijang-bull.py (sizes: estimate, 추정). Do not edit.\n//   v: int16, metres x 16000, x to the head, y up, z to its left. n: int8 normals. i: uint16 corners\nexport const BULL = { v: \''+base64.b64encode(Vq.tobytes()).decode()+'\', n: \''+base64.b64encode(Nq.tobytes()).decode()+'\', i: \''+base64.b64encode(F.astype('<u2').tobytes()).decode()+'\' };\n')
