"""Sparse 10 m roof observations over mapped KP footprints. Run after terrain.py."""
import sqlite3
from pathlib import Path
import numpy as np
import rasterio as rio
from rasterio.warp import transform, transform_bounds
import shapely as geom
from sources import FILES, LAT, LON, KX, KZ

def classes(rgb, scl):
    r, g, b = rgb.astype('i2')
    light = (r+g+b)/3
    # SCL 5 is non-vegetated land. Reject water, snow, cloud, shadows, dark
    # pixels and mixed foliage along garden walls.
    keep = (scl == 5) & (light >= 64) & (g <= np.maximum(r, b)*1.2)
    out = np.select([b > r*1.35, b > r*1.14, (g > r*1.10) & (g > b*1.09),
                     r > g*1.32, r > b*1.31, light > 187, light > 141, light > 100],
                    [11, 9, 2, 6, 7, 14, 4, 3], default=5)
    return np.where(keep, out, 0).astype('u1')


def samples(scene, lon, lat):
    """One nearest native pixel per candidate, before any resampling."""
    with rio.open(scene+'-TCI.tif') as src, rio.open(scene+'-SCL.tif') as mask:
        if src.crs != mask.crs or src.res != (10, 10) or mask.transform != src.transform * src.transform.scale(2):
            raise ValueError('Inconsistent Sentinel-2 grid '+scene)
        a,b,c,d = transform_bounds(src.crs, 'EPSG:4326', *src.bounds)
        ids = np.flatnonzero((lon >= a) & (lon < c) & (lat >= b) & (lat < d))
        if not len(ids):
            return
        east,north = transform('EPSG:4326',src.crs,lon[ids],lat[ids])
        vx,vy = ~src.transform * (np.asarray(east),np.asarray(north))
        col,row = np.floor(vx).astype(int),np.floor(vy).astype(int)
        valid = (col >= 0) & (col < src.width) & (row >= 0) & (row < src.height)
        ids, col, row = ids[valid], col[valid], row[valid]
        # Read only occupied COG blocks. The quality classification covers
        # four adjacent visible pixels. Keep the centre of the visible pixel.
        bh,bw = src.block_shapes[0]
        block = row//bh * 65536 + col//bw
        scl = mask.read(1)[row//2,col//2]
        rgb = np.empty((3,len(ids)),dtype='u1')
        for k in np.unique(block):
            i = np.flatnonzero(block == k)
            w = src.block_window(1,int(k//65536),int(k%65536))
            rgb[:,i] = src.read((1,2,3),window=w)[:,row[i]%bh,col[i]%bw]
        color = classes(rgb,scl)
        ix = np.flatnonzero(color)
        if not len(ix):
            return
        # For overlapping scenes prefer the pixel closer to the centre.
        # Use the newer date as a deterministic tie break.
        e,n = src.transform * (col[ix]+.5,row[ix]+.5)
        a,b = transform(src.crs,'EPSG:4326',e,n)
        chosen = ids[ix]
        offset = np.hypot((lon[chosen]-a)*KX,(lat[chosen]-b)*KZ)
        return chosen, (np.asarray(a)-LON)*KX, (LAT-np.asarray(b))*KZ, color[ix], offset


def main():
    db = sqlite3.connect('north.sqlite')
    # Same ID order as buildings.py. The final test against the actual clipped
    # polygon there prevents a roof returning a sample from a courtyard.
    tiles = sorted(db.execute("SELECT DISTINCT gx,gz FROM features WHERE kind IN ('building','extra')"))
    blocks,centres,count = [],[],0
    for gx,gz in tiles:
        records = db.execute("""SELECT shape FROM features WHERE gx=? AND gz=?
            AND kind IN ('building','extra') ORDER BY kind,id""",(gx,gz)).fetchall()
        polys = geom.from_wkb([q for q, in records])
        a,b,c,d = geom.bounds(polys).T
        centres.append(np.stack(((a+c)/2,(b+d)/2)))
        blocks.append((gx,gz,count,count+len(polys)))
        count += len(polys)
    db.close()
    lon,lat = np.concatenate(centres,axis=1)
    scenes = sorted((k[:-8] for k in FILES if k.endswith('-TCI.tif')),
                    key=lambda k:k.split('_')[2], reverse=True)
    found = []
    for scene in scenes:
        result = samples(scene,lon,lat)
        if result is not None:
            found.append(result)
            print(scene,len(result[0]),flush=True)
    ids,px,pz,color,dist = (np.concatenate(a) for a in zip(*found))
    order = np.lexsort((dist,ids))
    ids,px,pz,color = (a[order] for a in (ids,px,pz,color))
    # This intermediate file contains no RGB imagery. It never enters public/.
    Path('roofs').mkdir(exist_ok=True)
    for gx,gz,start,end in blocks:
        i,j = np.searchsorted(ids,[start,end])
        np.savez_compressed(f'roofs/observed_{gx}_{gz}.npz', i=(ids[i:j]-start).astype('i4'),
                            x=px[i:j],z=pz[i:j],color=color[i:j],count=end-start)
    print(len(scenes),'scenes,',len(np.unique(ids)),'candidates before footprint checks')


if __name__ == '__main__':
    main()
