'use strict'
// Public viewers see a neighborhood landmark. A group card unlocks the separate building pin.
function homeLocation(){
 return flightAccess.home()||{lat:18.452,lng:-66.055}
}
function meterDistance(a,b){
 return Math.hypot((a.lat-b.lat)*111000,(a.lng-b.lng)*105600)
}
function homeInfo(){
 const house=flightAccess.home()
 modal(`<div class="house-info">${paperSky(8)}
  <h2 id="detail-title">${house?'我们的民宿':'住宿区 · Ocean Park'}</h2>
  <p>${house?esc(house.address):'公开地图只标出附近街区。用同行口令解锁民宿位置和导航。'}</p>
  ${house?`<a class="action primary" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(house.address)}" ${external}>在 Google Maps 打开 ↗</a>`:''}
  <div id="access-home"></div>
 </div>`)
 flightAccess.controls($('access-home'),true)
}
function homeOverlay(container,adapter,adding=false){
 const badge=document.createElement('button')
 badge.className='house-mark'
 badge.type='button'
 badge.innerHTML=`<i></i>${paperSky(8)}<span></span>`
 const back=document.createElement('button')
 back.className='house-back';back.type='button';back.textContent='返回原图';back.hidden=true
 container.append(badge,back)
 const text=badge.lastElementChild, leader=badge.firstElementChild
 let resume=null
 const label=()=>flightAccess.home()?'民宿':'住宿区'
 function position(){
   if(!container.isConnected)return
   const target=homeLocation()
   const point=adapter.project(target)
   if(!point)return
   const {x,y}=point,w=container.clientWidth,h=container.clientHeight
   const off=x<19||x>w-19||y<22||y>h-22
   badge.classList.toggle('house-away',off)
   badge.setAttribute('aria-label',off?'查看'+label()+'位置':label()+' · Ocean Park')
   if(off){
     const dir=['东','东南','南','西南','西','西北','北','东北'][(Math.round(Math.atan2(y-h/2,x-w/2)*4/Math.PI)+8)%8]
     text.textContent=label()+' · '+dir
     badge.style.left=(w-8)+'px'
     badge.style.top='9px'
     leader.hidden=true
     adapter.leader?.()
     return
   }
   text.textContent=label()
   // Keep numbered stops clickable even when the house and restaurant share a block.
   const box=container.getBoundingClientRect()
   const others=[...container.querySelectorAll('.pin:not([hidden])')].map(p=>{
     const rect=p.getBoundingClientRect()
     return {x:rect.left-box.left+rect.width/2,y:rect.top-box.top+rect.height/2}
   })
   let dx=0,dy=0,best=Infinity
   for(const r of [0,55,79,98])for(let j=0;j<12;j++){
     const xx=Math.round(Math.cos(j*Math.PI/6)*r),yy=Math.round(Math.sin(j*Math.PI/6)*r)
     const px=x+xx,py=y+yy
     const blocked=px<27||px>w-27||py<27||py>h-47||(px<70&&py<100)
     const collision=others.filter(p=>Math.hypot(p.x-px,p.y-py-5)<55).length
     const cost=(blocked?10000:0)+collision*750+r
     if(cost<best){dx=xx;dy=yy;best=cost}
   }
   badge.style.left=(x+dx)+'px';badge.style.top=(y+dy)+'px'
   if(adapter.leader){
     // Draw beneath map labels so the line never crosses a word.
     leader.hidden=true
     adapter.leader(dx||dy?[x+dx,y+dy]:null)
     return
   }
   leader.hidden=dx===0&&dy===0
   leader.style.width=Math.hypot(dx,dy)+'px'
   leader.style.transform='rotate('+Math.atan2(-dy,-dx)+'rad)'
 }
 let raf
 const schedule=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=null;position()})}
 const stopPropagation=e=>e.stopPropagation()
 for(const btn of [badge,back])for(const event of ['pointerdown','mousedown','touchstart','dblclick','click'])btn.addEventListener(event,stopPropagation)
 badge.onclick=()=>{
   if(!badge.classList.contains('house-away')&&!adding){homeInfo();return}
   if(!resume)resume=adapter.view()
   back.hidden=false
   adapter.set(homeLocation(),17)
   schedule()
 }
 back.onclick=()=>{
   if(!resume)return
   const prev=resume;resume=null;back.hidden=true
   adapter.set(prev.center,prev.zoom)
   schedule()
 }
 function onAccess(){
   if(resume)adapter.set(homeLocation(),17)
   schedule()
 }
 window.addEventListener('trip-home-changed',onAccess)
 schedule()
 return {schedule,remove:()=>{
   window.removeEventListener('trip-home-changed',onAccess)
   cancelAnimationFrame(raf);badge.remove();back.remove()
 }}
}
function houseLeaflet(map,adding=false){
 const onDraft=map.getContainer().id==='draft-map'
 const connector=onDraft&&L.polyline([],{interactive:false,color:'#ae462b',weight:1.6}).addTo(map)
 const view=homeOverlay(map.getContainer(),{
   leader:onDraft?pos=>connector.setLatLngs(pos?[homeLocation(),map.containerPointToLatLng(pos)]:[]):null,
   project:p=>map.latLngToContainerPoint(p),
   view:()=>({center:map.getCenter(),zoom:map.getZoom()}),
   set:(c,z)=>map.setView(c,z,{animate:false})
 },adding)
 map.on('move resize zoomend',view.schedule)
 map.once('unload',()=>{
   map.off('move resize zoomend',view.schedule)
   view.remove()
 })
}
function houseGoogle(map,api){
 const control=new class extends api.OverlayView{
   onAdd(){
     this.widget=homeOverlay(map.getDiv(),{
       project:p=>this.getProjection()?.fromLatLngToContainerPixel(new api.LatLng(p.lat,p.lng)),
       view:()=>({center:map.getCenter(),zoom:map.getZoom()}),
       set:(c,z)=>{map.setCenter(c);map.setZoom(z)}
     })
   }
   draw(){this.widget?.schedule()}
   onRemove(){this.widget?.remove()}
 }()
 control.setMap(map)
 return control
}
