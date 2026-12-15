'use strict'
// Each day's viewing position lives only as long as that tab. Editing cards
// rebuilds the DOM, so keep the viewport independently of Leaflet's container.
const areaViews=new WeakMap()
function clearAreaView(view){areaViews.delete(view)}
// Regional discovery is separate from the ordered route chosen by the traveler.
function mountAreaMap(region,view,ids){
 const el=$('draft-map'),spots=ids.map(id=>places[id])
 const zones=view.zone<0?region.zones:[region.zones[view.zone]]
 const key=[view.key,view.zone,view.filter].join('/')
 const previous=areaViews.get(view)
 const fit={paddingTopLeft:[39,48],paddingBottomRight:[37,39],maxZoom:17}
 let disposed=false,map,watch,zoneTap,bounds
 releasePreview=()=>{
   disposed=true
   clearTimeout(zoneTap)
   watch?.disconnect()
   map?.remove()
   releasePreview=zoomVenue=()=>{}
 }
 function frame(animate=false){
   const options={animate:animate&&map.options.zoomAnimation,duration:.42}
   if(view.focus!=null&&ids.includes(view.focus))map.flyTo(places[view.focus],view.focus===10?13:17,options)
   else map.flyToBounds(bounds,{...fit,...options})
 }
 withAtlas(el,()=>{
   if(disposed)return
   bounds=L.latLngBounds(spots)
   if((view.zone<0&&!view.filter)||ids.length<=1)for(const z of zones)bounds.extend(L.latLngBounds(z.shape))
   map=travelMap(el,{trackResize:typeof ResizeObserver==='undefined',minZoom:8})
   if(view.focus!=null&&!ids.includes(view.focus))view.focus=null
   const sameView=previous?.key===key&&previous.focus===view.focus&&previous.size.equals(map.getSize())
   const remember=()=>areaViews.set(view,{key,focus:view.focus,center:map.getCenter(),zoom:map.getZoom(),size:map.getSize()})
   if(sameView&&ids.length)map.setView(previous.center,previous.zoom)
   else frame()
   remember()
   map.on('moveend',remember)
   streetAtlas(map,spots)
   // Wait for a second tap before committing to a zone. A double-tap on
   // a colored polygon should zoom at that coordinate, just like the canvas.
   map.on('dblclick movestart',()=>clearTimeout(zoneTap))
   region.zones.forEach((zone,i)=>{
     const distant=view.zone>=0&&view.zone!==i
     const block=L.polygon(zone.shape,{weight:1.8,color:palette[i],opacity:distant ? .22 : .84,fillOpacity:distant ? .04 : .24,lineJoin:'round',smoothFactor:.4}).addTo(map)
     block.on('click',()=>{
       clearTimeout(zoneTap)
       zoneTap=setTimeout(()=>browseZone(i),300)
     })
     block.bindTooltip(zone.name,{sticky:true,className:'zone-name'})
   })
   houseLeaflet(map)
   L.control.attribution({prefix:false}).addAttribution('© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>').addTo(map)
   const reset=L.DomUtil.create('button','area-reset',el)
   reset.type='button'
   reset.setAttribute('aria-label','还原区域地图')
   reset.innerHTML=icon('enlarge')
   L.DomEvent.disableClickPropagation(reset)
   reset.onclick=()=>{view.focus=null;frame(true)}
   paintVenues(map,region,view,spots,bounds)
   zoomVenue=id=>{view.focus=id;frame(true)}
   if(typeof ResizeObserver!=='undefined'){
     let size=map.getSize()
     watch=new ResizeObserver(()=>{
       if(disposed||!el.isConnected||size.x===el.clientWidth&&size.y===el.clientHeight)return
       const resized=Math.abs(el.clientWidth-size.x)>size.x*.2
       map.invalidateSize({animate:false,pan:true})
       size=map.getSize()
       if(resized)frame()
     })
     watch.observe(el)
   }
 })
}
// Offset crowded markers just enough to leave each venue independently tappable.
// Fine leaders join the offset icons to the geographic anchors, never to one another.
function paintVenues(map,region,view,spots,bounds){
 const leaders=L.layerGroup().addTo(map)
 const condensed=new Set(), groups=[]
 const visible=new Set(spots.map(p=>p.id))
 if(!view.filter&&view.zone===-1){
   region.zones.forEach((zone,index)=>{
     const ids=zone.ids.filter(id=>visible.has(id))
     if(ids.length<5)return
     // Leave two landmarks visible, with a separate button opening every pin in the block.
     const featured=ids.filter(id=>region.labels[id]).slice(0,2)
     for(const id of ids)if(featured.length<2&&!featured.includes(id))featured.push(id)
     const extra=ids.filter(id=>!featured.includes(id))
     extra.forEach(id=>condensed.add(id))
     const p=L.latLngBounds(extra.map(id=>places[id])).getCenter()
     const title='展开'+zone.name+'的另外 '+extra.length+' 个地点'
     const m=L.marker(p,{title,autoPanOnFocus:false,icon:L.divIcon({className:'pin venue-group',iconSize:[36,36],html:'+'+extra.length})})
       .addTo(map).on('click',()=>browseZone(index))
     const el=m.getElement()
     el.style.backgroundColor=palette[index]
     el.setAttribute('aria-label',title)
     groups.push({p,el,group:true,color:palette[index]})
   })
 }
 const markers=spots.map(p=>{
   const title=shortTitle(p)
   const label=region.labels[p.id]||(spots.length<=5&&title.length<17?title:'')
   const selected=stops().includes(p.id)
   const m=L.marker(p,{autoPanOnFocus:false,title:p.name,icon:L.divIcon({
     className:'pin venue-pin',iconSize:[36,36],
     html:`${art(p.art)}${label?`<span class="pin-label">${esc(label)}</span>`:''}${selected?`<em>${icon('check')}</em>`:''}`
   })}).addTo(map).on('click',()=>openVenue(p.id))
   const el=m.getElement()
   el.style.setProperty('--tint',pinColor(region,p.id))
   el.setAttribute('aria-label',p.name)
   el.dataset.place=p.id
   return {p,el,label,tag:el.querySelector('.pin-label')}
 }).sort((a,b)=>Number(!!b.label)-Number(!!a.label))
 function layout(){
   const {x:w,y:h}=map.getSize()
   const reserved=[[0,0,47,80],[0,h-50,50,h],[w-106,h-16,w,h]]
   const home=map.latLngToContainerPoint(homeLocation())
   if(home.x<19||home.y<22||home.x>w-19||home.y>h-22)reserved.push([w-106,0,w,46])
   else reserved.push([home.x-24,home.y-22,home.x+24,home.y+33])
   leaders.clearLayers()
   const compact=groups.length>0&&view.focus==null&&map.getZoom()<map.getBoundsZoom(bounds,false,[76,87])+.75
   const busy=!compact&&spots.length>14
   const sorted=view.focus==null?markers:[...markers].sort((a,b)=>Number(b.p.id===view.focus)-Number(a.p.id===view.focus))
   for(const marker of [...sorted,...groups]){
     const {p,el,tag,group,color,offset}=marker
     el.hidden=group ? !compact : compact&&condensed.has(p.id)
     if(el.hidden)continue
     const at=map.latLngToContainerPoint(p),focus=!group&&view.focus===p.id
     el.classList.toggle('focused',focus)
     const off=at.x<0||at.y<0||at.x>w||at.y>h
     // Let the map container clip offscreen icons. They'll re-enter during a
     // pan instead of abruptly appearing once the user lifts their finger.
     el.inert=off
     if(off){
       el.style.marginLeft=el.style.marginTop='-18px'
       continue
     }
     if(tag)tag.hidden=false
     const half=tag?Math.ceil(tag.offsetWidth/2):0
     let best=Infinity,x=at.x,y=at.y,show=false,box
     for(let ring=0;ring<=11;ring++){
       const count=ring?Math.max(16,ring*6):1
       for(let a=0;a<count;a++){
         const angle=a*2*Math.PI/count
         const xx=Math.round(at.x+Math.cos(angle)*ring*20)
         const yy=Math.round(at.y+Math.sin(angle)*ring*20)
         for(const label of tag?[true,false]:[false]){
           const width=label?Math.max(20,half+2):busy?19:20
           const l=xx-width,r=xx+width,t=yy-20,b=yy+(label?39:20)
           if(l<1||r>w-1||t<0||b>h)continue
           const collide=reserved.some(([x1,y1,x2,y2])=>l<x2&&r>x1&&t<y2&&b>y1)
           // For equally good positions keep a marker on the same side of
           // its anchor across small zooms, even if screen rounding changed.
           const motion=offset?Math.hypot(xx-at.x-offset.x,yy-at.y-offset.y):0
           const cost=(collide?1000:0)+ring+(!label&&tag?2.2:0)+Math.min(.8,motion/100)
           if(cost<best){best=cost;x=xx;y=yy;show=label;box=[l,t,r,b]}
         }
       }
       if(best<=ring+1)break
     }
     if(box)reserved.push(box)
     if(tag)tag.hidden=!show
     marker.offset={x:x-at.x,y:y-at.y}
     el.style.marginLeft=(x-at.x-18)+'px'
     el.style.marginTop=(y-at.y-18)+'px'
     if(x===at.x&&y===at.y)continue
     const link={interactive:false,color:color||pinColor(region,p.id),weight:1.2,opacity:.86}
     L.polyline([p,map.containerPointToLatLng([x,y])],link).addTo(leaders)
     L.circleMarker(p,{...link,radius:2.8,fillOpacity:1,fillColor:link.color,color:'#fff'}).addTo(leaders)
   }
 }
 map.on('moveend resize',layout)
 map.once('unload',()=>map.off('moveend resize',layout))
 layout()
}
