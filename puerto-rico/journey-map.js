'use strict'
// The overview is independent of the editable map. The same activity numbers
// are used for the thumbnails, location callouts and full slide deck.
let frameDraft=()=>{}
function mountDraftMap(j){
 const el=$('draft-map')
 let map,removed=false
 const cards=activityStops[j.key]
 const points=j.ids.map(id=>places[id])
 const port=j.port&&places[j.port]
 const fromHotel=j.key==='mosquito'
 const start=fromHotel?places[86]:{lat:18.452,lng:-66.055}
 const transfer=port?[start,places[36],port]:[]
 const local=port?[...points,port]:points
 const trip=[...transfer,...points]
 const city=points.filter(inCity)
 const caption=document.createElement('span')
 caption.className='route-hint'
 const buttons=[...document.querySelectorAll('.map-options button')]
 let mode=0,focusId
 let pins,lines
 function fit(){
   if(!map)return
   if(mode===-1){
     const p=places[focusId]
     map.setView(p,p.id===10?13:17,{animate:false})
   }else{
     const frame=mode===1?(port?points:city):mode===2?transfer:trip
     const bounds=L.latLngBounds(frame)
     if(frame.some(p=>meterDistance(p,homeLocation())<1400))bounds.extend(homeLocation())
     map.fitBounds(bounds,{paddingTopLeft:[71,55],paddingBottomRight:[57,56],maxZoom:16.5,animate:false})
   }
 }
 frameDraft=(idx,id)=>{
   mode=idx
   focusId=id
   const controls=$('transfer-links')
   controls.hidden=mode!==2
   buttons.forEach((b,k)=>b.setAttribute('aria-pressed',k===mode))
   document.querySelectorAll('.activity-card').forEach(b=>b.classList.toggle('focused',mode===-1&&+b.dataset.stop===id))
   if(map){fit();paint()}
 }
 function line(path,dashed,color='#174dca'){
   // Slightly separate the schematic outbound and return legs to El Yunque.
   if(dashed&&path.length===2&&path.some(p=>p.id===10)){
     const [a,b]=path
     path=Array.from({length:21},(_,i)=>{
       const t=i/20,bend=t*(1-t)*.26
       return [a.lat+(b.lat-a.lat)*t+(b.lng-a.lng)*bend,
               a.lng+(b.lng-a.lng)*t-(b.lat-a.lat)*bend]
     })
   }
   const style={interactive:false,lineCap:'round',lineJoin:'round',smoothFactor:.4}
   L.polyline(path,{...style,color:'#fff',weight:6.7,opacity:.95}).addTo(lines)
   L.polyline(path,{...style,color,weight:3.2,dashArray:dashed?'4 7':null}).addTo(lines)
 }
 function paint(){
   lines.clearLayers()
   const section=mode===2?'transfer':mode===1&&port?'island':'all'
   let description=''
   if(section!=='transfer'){
     for(const {path,dashed} of routeSketch.plan(local,{status:s=>description=s})){
       line(path,dashed)
     }
   }
   if(port&&section!=='island'){
     line(transfer.slice(0,2),true)
     line(transfer.slice(1),true,'#087566')
     description='车程 75–90 分钟 · 船程约 '+(j.port===38?'90':'60')+' 分钟'
   }
   caption.textContent=description.startsWith('虚线')?'虚线为示意路线':description
   pins.rebuild(section)
 }
 let watch
 releasePreview=()=>{
   removed=true
   watch?.disconnect()
   map?.remove()
   releasePreview=frameDraft=()=>{}
 }
 withAtlas(el,()=>{
   if(removed)return
   map=L.map(el,{trackResize:typeof ResizeObserver==='undefined',attributionControl:false,zoomAnimation:false,fadeAnimation:false,scrollWheelZoom:false,zoomSnap:.25,minZoom:7,maxZoom:19})
   fit()
   streetAtlas(map,trip)
   houseLeaflet(map)
   el.append(caption)
   L.control.attribution({prefix:false}).addAttribution('© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>').addTo(map)
   lines=L.layerGroup().addTo(map)
   pins=activityPins(map,cards,trip,j)
   paint()
   if(typeof ResizeObserver!=='undefined'){
     const size=map.getSize()
     let width=size.x,height=size.y
     watch=new ResizeObserver(()=>{
       if(removed||!el.isConnected||width===el.clientWidth&&height===el.clientHeight)return
       width=el.clientWidth;height=el.clientHeight
       map.invalidateSize({animate:false,pan:false})
       fit()
     })
     watch.observe(el)
   }
 })
}

// Keep a small dot at the actual coordinate when nearby labels are spread out.
function activityPins(map,cards,trip,j){
 const layer=L.layerGroup().addTo(map)
 const leaders=L.layerGroup().addTo(map)
 let pins=[]
 const names={
   rainforest:['买鞋','集合','雨林','晚餐'],
   culebra:['去程','海滩','午餐','返程'],
   ocean:['早餐','古着','海滩'],
   old:['咖啡','午餐','城堡','聚餐'],
   vieques:['去程','海滩','午餐','返程'],
   mosquito:['集合','上岛','夜划','返程'],
   fajardo:['咖啡','午餐','集合','夜划'],
   santurce:['壁画','美术馆','聚餐','串吧'],
   lagoon:['集合','浮潜','银饰','晚餐']
 }[j.key]
 function rebuild(section){
   layer.clearLayers()
   pins=[]
   const secondary=new Map(trip.filter(p=>p.id!=null).map(p=>[p.id,p]))
   for(const [k,[id,,,short]] of cards.entries()){
     const p=places[id]
     secondary.delete(id)
     if(section==='island'&&!p.island||section==='transfer'&&p.island&&id!==j.port)continue
     const label=names[k]
     const title=(k+1)+' · '+label+' · '+short
     const w=label.length*13+37
     const m=L.marker(p,{title,keyboard:true,autoPanOnFocus:false,icon:L.divIcon({
       className:'pin activity-pin',iconSize:[w,32],
       html:`<span>${k+1}</span>${label}`
     })}).addTo(layer).on('click',()=>openActivity(k))
     m.getElement().setAttribute('aria-label',title)
     m.getElement().dataset.step=k
     pins.push({k,p,m,w})
   }
   for(const p of secondary.values()){
     if(section==='island'&&!p.island||section==='transfer'&&p.id!==j.port&&p.id!==36)continue
     const dot=L.circleMarker(p,{color:'#fff',weight:2,fillColor:'#1b50bf',fillOpacity:1,radius:5})
       .addTo(layer).on('click',()=>details(p.id))
     dot.bindTooltip(esc(p.name))
   }
   layout()
 }
 function layout(){
   const {x:w,y:h}=map.getSize()
   const reserved=[[0,0,49,83],[0,h-28,w,h]]
   const home=map.latLngToContainerPoint(homeLocation())
   if(home.x<19||home.y<22||home.x>w-19||home.y>h-22)reserved.push([w-110,0,w,48])
   leaders.clearLayers()
   const locations=pins.map(({p})=>map.latLngToContainerPoint(p))
   for(const [i,{p,w:width,m}] of pins.entries()){
     const at=locations[i]
     const el=m.getElement()
     const off=at.x<0||at.y<0||at.x>w||at.y>h
     el.style.visibility=off?'hidden':''
     if(off)continue
     let best=Infinity,x=at.x,y=at.y
     for(let ring=0;ring<=6;ring++){
       const count=ring?16:1
       for(let a=0;a<count;a++){
         const angle=a*2*Math.PI/count
         const xx=Math.round(at.x+Math.cos(angle)*ring*22)
         const yy=Math.round(at.y+Math.sin(angle)*ring*20)
         const left=xx-width/2-4,right=xx+width/2+4,top=yy-20,bottom=yy+20
         if(left<1||right>w-1||top<0||bottom>h)continue
         const collisions=reserved.filter(([l,t,r,b])=>left<r&&right>l&&top<b&&bottom>t).length
         const covers=locations.filter((pt,k)=>i!==k&&pt.x>left&&pt.x<right&&pt.y>top&&pt.y<bottom).length
         const cost=collisions*200+ring+covers*1.15+Math.abs(xx-at.x)*.002
         if(cost<best){best=cost;x=xx;y=yy}
       }
       if(best<=ring+.9)break
     }
     reserved.push([x-width/2-3,y-19,x+width/2+3,y+19])
     el.style.marginLeft=(x-at.x-width/2)+'px'
     el.style.marginTop=(y-at.y-16)+'px'
     if(x===at.x&&y===at.y)continue
     const line={interactive:false,color:'#1747ab',weight:1.35}
     L.polyline([p,map.containerPointToLatLng([x,y])],line).addTo(leaders)
     L.circleMarker(p,{...line,fillOpacity:1,color:'#fff',fillColor:'#1747ab',radius:3.5}).addTo(leaders)
   }
 }
 map.on('moveend resize',layout)
 map.once('unload',()=>map.off('moveend resize',layout))
 return {rebuild}
}
