/* Ordered walks. Local OpenStreetMap graph, no routing requests, no user origin. */
'use strict';
function rideLeg(a,b) {
  return [10,11,36,37,38,82].some(id=>a.id===id||b.id===id) ||
    (a.island===2&&b.island===2&&[a.id,b.id].includes(32)) ||
    (a.island===1&&b.island===1&&[a.id,b.id].includes(24)) ||
    Math.hypot((a.lat-b.lat)*111000,(a.lng-b.lng)*105600)>4600
}
function routeURL(list) {
  if (!list.length || list.some(p => p.island !== list[0].island)) return '';
  const xy = ({lat,lng}) => lat + ',' + lng;
  if (list.length === 1) {
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(xy(list[0]));
  }
  const params = new URLSearchParams({
    api:'1', travelmode:list.some((v,i)=>i&&rideLeg(list[i-1],v))?'driving':'walking', origin:xy(list[0]), destination:xy(list[list.length-1])
  });
  if (list.length > 2) params.set('waypoints', list.slice(1,-1).map(xy).join('|'));
  return 'https://www.google.com/maps/dir/?' + params;
}

const routeSketch = (() => {
  // Puerto Rico is small enough to use a local metric approximation.
  const meters = (a,b) => Math.hypot((a.lat-b.lat)*111000,(a.lng-b.lng)*105600);
  const decoded = new Map();
  function graph(region) {
    if (decoded.has(region)) return decoded.get(region);
    const records = walkData[region];
    let lat=0, lng=0;
    const nodes=records.map(([dy,dx])=>({lat:(lat+=dy)/1e6,lng:(lng+=dx)/1e6,edges:[]}));
    records.forEach((r,i)=>{
      for(let k=2;k<r.length;k+=2) {
        const j=i+r[k], cost=meters(nodes[i],nodes[j])*r[k+1]/100;
        nodes[i].edges.push([j,cost]);
        nodes[j].edges.push([i,cost]);
      }
    });
    decoded.set(region,nodes);
    return nodes;
  }

  function anchor(point) {
    if (typeof walkData==='undefined') return null;
    const region=point.island===1?1:point.island===2?2:point.lat<18.36?3:0;
    const nodes=graph(region);
    let id=-1, shortest=125;
    for (let i=0;i<nodes.length;i++) {
      const d=meters(nodes[i],point);
      if (d<shortest) { id=i; shortest=d; }
    }
    return id<0?null:{nodes,id,offset:shortest};
  }

  // A* over the local path network. More expensive weights discourage busy roads.
  function shortestPath(start,end) {
    const {nodes,id}=start, goal=end.id;
    const cost=new Float64Array(nodes.length).fill(Infinity);
    const parent=new Int32Array(nodes.length).fill(-1);
    const queue=new Map([[id,0]]);
    cost[id]=0;
    while (queue.size) {
      let best=Infinity, current=-1;
      for (const [index,f] of queue) if(f<best) {current=index; best=f;}
      if (current===goal) {
        const path=[];
        for (let i=goal;i>=0;i=parent[i]) {
          const {lat,lng}=nodes[i];
          path.push({lat,lng});
        }
        return path.reverse();
      }
      queue.delete(current);
      for (const [next,weight] of nodes[current].edges) {
        const trial=cost[current]+weight;
        if (trial>=cost[next]) continue;
        cost[next]=trial;
        parent[next]=current;
        queue.set(next,trial+meters(nodes[next],nodes[goal]));
      }
    }
    return [];
  }

  function plan(list,opts) {
    const paths=[], anchors=list.map(anchor);
    let total=0, schematic=false, split=false;
    for(let i=1;i<list.length;i++) {
      const a=list[i-1], b=list[i], start=anchors[i-1], end=anchors[i];
      if(a.island!==b.island) {split=true;continue;}
      const direct=meters(a,b);
      if (rideLeg(a,b) || !start || !end || start.nodes!==end.nodes || direct>4600) {
        schematic=true;
        paths.push({path:[a,b],dashed:true});
        continue;
      }
      const path=shortestPath(start,end);
      let length=start.offset+end.offset;
      for(let j=1;j<path.length;j++) length+=meters(path[j-1],path[j]);
      if(path.length<2 || length>Math.max(650,direct*4)) {
        if(direct>=100) schematic=true;
        paths.push({path:[a,b],dashed:true});
        total+=direct;
        continue;
      }
      total+=length;
      paths.push({path});
      if (start.offset>1) paths.push({path:[a,path[0]],dashed:true});
      if (end.offset>1) paths.push({path:[path[path.length-1],b],dashed:true});
    }
    const dist=total<1000 ? Math.round(total/10)*10+' 米' : (total/1000).toFixed(1)+' 公里';
    opts.status?.(list.length<2 ? '单个地点' : split ? '跨岛分段显示' : schematic ?
      '虚线为接驳或示意路线' : '步行约 '+dist+' · '+Math.max(1,Math.round(total/75))+' 分钟');
    return paths;
  }

  // Fan close pins apart only while needed. Thin leaders retain their real coordinates.
  function layout(pixels,width,height) {
    const placed=[];
    for (const {x,y} of pixels) {
      let best=Infinity, offset;
      for(let ring=0;ring<5;ring++) {
        const count=ring===0?1:12*ring;
        for(let i=0;i<count;i++) {
          const theta=i*2*Math.PI/count;
          const dx=Math.round(49*ring*Math.cos(theta)), dy=Math.round(49*ring*Math.sin(theta));
          const px=x+dx, py=y+dy;
          const outside=px<24||px>width-24||py<24||py>height-28;
          const onControls=px<62 && py<95;
          const collision=placed.some(p=>Math.hypot(px-p.x,py-p.y)<48);
          const penalty=ring+(collision?12:0)+(outside?6:0)+(onControls?3:0);
          if (penalty<best) {best=penalty;offset={x:px,y:py,dx,dy};}
        }
        if(best<=ring) break;
      }
      placed.push(offset);
    }
    return placed;
  }

  function pinHTML(p,i,opts) {
    return (opts.art?.(p.art)||'')+'<b style="background:#154ccc;border:1px solid white;line-height:20px;width:22px;height:22px;font-size:13px">'+(i+1)+'</b>';
  }

  return {plan,layout,pinHTML};
})();

function drawRoute(map,list,opts={}) {
  const layer=L.layerGroup().addTo(map);
  for (const {path,dashed} of routeSketch.plan(list,opts)) {
    const style={interactive:false,lineCap:'round',lineJoin:'round',smoothFactor:0.4};
    L.polyline(path,{...style,color:'#fff',weight:7,opacity:0.9}).addTo(layer);
    L.polyline(path,{...style,color:'#174dca',weight:3.8,opacity:0.94,dashArray:dashed?'4 8':null}).addTo(layer);
  }
  const leaders=L.layerGroup().addTo(layer);
  const markers=list.map((p,i)=>{
    const title=(i+1)+' · '+p.name;
    const marker=L.marker(p,{title,icon:L.divIcon({className:'pin',iconSize:[41,41]})}).addTo(layer);
    marker.on('click',()=>opts.open?.([p]));
    return marker;
  });
  function layout() {
    const size=map.getSize();
    const pixels=list.map(p=>map.latLngToContainerPoint(p));
    const offsets=routeSketch.layout(pixels,size.x,size.y);
    leaders.clearLayers();
    markers.forEach((marker,i)=>{
      const {x,y,dx,dy}=offsets[i];
      if (dx || dy) {
        const style={interactive:false,color:'#324170',weight:1.5};
        L.polyline([list[i],map.containerPointToLatLng([x,y])],style).addTo(leaders);
        L.circleMarker(list[i],{...style,radius:2.5,fillOpacity:1}).addTo(leaders);
      }
      const key=dx+','+dy;
      if (marker.routeOffset===key) return;
      marker.routeOffset=key;
      marker.setIcon(L.divIcon({className:'pin',iconSize:[41,41],iconAnchor:[20-dx,20-dy],
        html:routeSketch.pinHTML(list[i],i,opts)}));
      marker.getElement().setAttribute('aria-label',marker.options.title);
    });
  }
  layout();
  map.on('moveend resize',layout);
  return ()=>{map.off('moveend resize',layout);layer.remove();};
}
