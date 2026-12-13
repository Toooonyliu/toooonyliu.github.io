"""Build streets.js from Geofabrik's Puerto Rico osm.pbf. Requires osmium and shapely."""
import sys, json, math
from collections import defaultdict
from pathlib import Path
import osmium
from shapely.geometry import LineString
from shapely.ops import linemerge, polygonize

# Project into approximate metres on a local Mercator plane before simplifying.
def xy(lon,lat):
    return (round((lon+66)*100000), round((merc(lat)-origin)*100000))
def merc(y):
    return math.degrees(math.asinh(math.tan(math.radians(y))))
origin=merc(18)
coast, features = [], []
roads=defaultdict(list)
detail=[(-66.14,18.426,-65.976,18.485),(-65.60,18.05,-65.2,18.38),(-65.83,18.28,-65.72,18.36)]
zones=[(-66.13,18.460,-66.105,18.48),(-66.09,18.442,-66.04,18.464),(-65.49,18.08,-65.43,18.16),(-65.325,18.29,-65.27,18.345)]
def inside(pt,rects):
    return any(a<=pt.lon<=c and b<=pt.lat<=d for a,b,c,d in rects)
def add(kind, name, coords):
    line=[]
    x=y=0
    for a,b in coords:
        line.extend([int(a)-x,int(b)-y])
        x,y=int(a),int(b)
    features.append([kind,name,*line])
def names(t):
    return t.get('name','') or t.get('ref','')
roadTypes={'motorway':1,'trunk':1,'primary':1,'secondary':2,'tertiary':2,'residential':3,'unclassified':3,'pedestrian':3,'living_street':3,'service':4,'path':4,'footway':4,'steps':4,'cycleway':4}
class Streets(osmium.SimpleHandler):
    def way(self,w):
        t=w.tags
        k=roadTypes.get(t.get('highway','').replace('_link',''))
        shore=t.get('natural')=='coastline'
        if len(w.nodes)<2 or not w.nodes[0].location.valid():return
        loc=w.nodes[0].location
        local=inside(loc,detail)
        if not shore and not local and k!=1 and k!=2:return
        if not k:
            if shore:k=0
            elif not w.is_closed():return
            elif t.get('natural')=='water' or 'water' in t:k=5
            elif t.get('leisure') in ['park','garden','pitch','nature_reserve','golf_course'] or t.get('natural') in ['wood','scrub','grassland'] or t.get('landuse') in ['grass','forest','recreation_ground','cemetery']:k=6
            elif t.get('natural')=='beach':k=7
            elif 'building' in t and inside(loc,zones):k=8
            else:return
        pts=[xy(n.lon,n.lat) for n in w.nodes if n.location.valid()]
        if len(pts)<2:return
        if shore:coast.append(pts);return
        if k<=4:
            if k==4 and not inside(loc,zones) and not names(t):return
            if t.get('footway')=='sidewalk':return
            roads[(k,names(t) if k!=4 else '',local)].append(pts)
        else:
            l=LineString(pts)
            if l.length < (80 if k==8 else 40):return
            add(k,'',l.simplify(1.4).coords)
Streets().apply_file(sys.argv[1],locations=True,idx='flex_mem')
for p in polygonize(coast):
    if p.area>15000: add(0,'',p.exterior.simplify(3 if p.area>1e6 else 8).coords)
print('shore',[(len(x),x[2:4]) for x in features if x[0]==0 and len(x)>120])
for (k,name,local),paths in roads.items():
    group=linemerge(paths)
    for l in group.geoms if hasattr(group,'geoms') else [group]:
        if l.length < (8 if local else 65):continue
        add(k,name,l.simplify(1.2 if local else 18).coords)
Path('streets.js').write_text('const streets='+json.dumps(features,ensure_ascii=False,separators=(',',':'))+';')
