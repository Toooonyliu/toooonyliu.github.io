"""Generate local walkable street graphs from Geofabrik's Puerto Rico .osm.pbf.
Install osmium, run from the project root. Output contains only OSM data (ODbL).
"""
import json
import math
import sys
from collections import defaultdict
from pathlib import Path

import osmium

# Cover urban walks only. These are distinct connected regions, not ferry routes.
areas = [
    (-66.134,18.439,-66.042,18.480),
    (-65.491,18.083,-65.423,18.166),
    (-65.343,18.283,-65.276,18.346),
    (-65.808,18.287,-65.741,18.339),
]
graphs = [defaultdict(dict) for _ in areas]
points = {}
# Weight dedicated footpaths a little more favourably than vehicle roads.
costs = dict(footway=100, pedestrian=100, path=105, living_street=105,
             steps=120, residential=115, unclassified=115, service=130,
             tertiary=140, secondary=160, primary=175)

class Walks(osmium.SimpleHandler):
    def way(self, way):
        tags = way.tags
        road = tags.get('highway','')
        if road not in costs or len(way.nodes) < 2:
            return
        if tags.get('area')=='yes' or tags.get('indoor')=='yes':
            return
        access = tags.get('foot') or tags.get('access','yes')
        if access not in ('yes','designated','permissive','official'):
            return
        if road=='service' and tags.get('service') in ('driveway','parking_aisle'):
            return
        if tags.get('sidewalk')=='no' and road in ('primary','secondary','tertiary'):
            return
        start = way.nodes[0]
        if not start.location.valid(): return
        for region, (w,s,e,n) in enumerate(areas):
            if w<=start.lon<=e and s<=start.lat<=n:
                graph = graphs[region]
                break
        else:
            return
        prev = None
        for node in way.nodes:
            if not node.location.valid() or not (w<=node.lon<=e and s<=node.lat<=n):
                prev = None
                continue
            cur = node.ref
            points[cur]=(round(node.lat*1e6),round(node.lon*1e6))
            if prev is not None and prev!=cur:
                cost = min(costs[road], graph[prev].get(cur,999))
                graph[prev][cur] = graph[cur][prev] = cost
            prev = cur

def encode(graph):
    # Drop isolated road fragments, such as private courtyards or detached islands.
    seen=set()
    components=[]
    for node in graph:
        if node in seen: continue
        connected = {node}
        todo=[node]
        while todo:
            current=todo.pop()
            for other in graph[current]:
                if other not in connected:
                    connected.add(other)
                    todo.append(other)
        seen.update(connected)
        components.append(connected)
    print('Components', sorted((len(c) for c in components), reverse=True)[:10])
    ids={node:i for i,node in enumerate(sorted(max(components,key=len)))}
    packed=[]
    prev_lat=prev_lng=0
    for node, i in ids.items():
        lat,lng=points[node]
        record=[lat-prev_lat,lng-prev_lng]
        for to, cost in sorted(graph[node].items()):
            if ids[to]>i:
                record += [ids[to]-i,cost]
        packed.append(record)
        prev_lat,prev_lng=lat,lng
    return packed

Walks().apply_file(sys.argv[1],locations=True,idx='flex_mem')
data = [encode(g) for g in graphs]
Path('route-data.js').write_text('// © OpenStreetMap contributors · ODbL 1.0 · tools/walks.py\nconst walkData='+json.dumps(data,separators=(',',':'))+';\n')
