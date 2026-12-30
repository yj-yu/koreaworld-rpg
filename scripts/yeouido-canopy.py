import sys
from pathlib import Path
# Sample the CC BY 4.0 WRI/Meta CHMv2 tiles in the game projection.
import rasterio as rio,numpy as np
from rasterio.windows import Window

a=np.full((2600,3600),255,dtype='uint8')
x=np.arange(-6250,-2650)+.5
z=np.arange(3250,5850)+.5
mx=6378137*np.deg2rad(126.978+x/88237.380641)
my=6378137*np.arcsinh(np.tan(np.deg2rad(37.5665-z/110950)))
with rio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',GDAL_HTTP_MULTIRANGE='YES',GDAL_HTTP_TIMEOUT='18',GDAL_HTTP_MAX_RETRY='1'):
 for key in ['1321103201','1321103200']:
  with rio.open('https://dataforgood-fb-data.s3.amazonaws.com/forests/v2/global/dinov3_global_chm_v2_ml3/chm/'+key+'.tif') as r:
   print(key,r.transform,r.width,r.nodata,flush=True)
   col=np.floor((mx-r.transform.c)/r.transform.a).astype(int)
   row=np.floor((my-r.transform.f)/r.transform.e).astype(int)
   ok=(col>=0)&(col<r.width)
   i=col[ok].min();j=row.min()
   d=r.read(1,window=Window(i,j,col[ok].max()-i+1,row.max()-j+1))
   a[:,ok]=d[(row-j)[:,None],col[ok]-i]
   print(np.unique(d,return_counts=True)[0][:40],flush=True)
np.save(Path(sys.argv[1])/'canopy.npy',a)
