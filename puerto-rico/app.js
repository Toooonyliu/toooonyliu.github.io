'use strict'
// Optional browser credential. Restrict by domain and Maps JavaScript API.
const mapsBrowserKey = ''
const travelers=[
  {name:'Antonio',alias:'Tony',animal:'鹦鹉',portrait:1},
  {name:'David',alias:'David',animal:'蛙',portrait:0},
  {name:'Roberto',alias:'Bobby',animal:'海龟',portrait:2}
]
const islands=['主岛','V 岛','C 岛']
const areas=['老城','市区','主岛','V 岛','C 岛']
const layers=['餐厅','活动','风景','小店','交通','酒吧','景点']
const $=id=>document.getElementById(id)
const dialog=$('detail'), body=$('detail-content')
const icon=k=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${icons[k]}</svg>`
const art=i=>i===32?`<svg class="art" aria-hidden="true" style="background:none" viewBox="0 0 64 64">
 <path fill="#007749" d="M18 38Q1 25 5 13L14 16L14 7Q25 13 25 31"/>
 <path fill="#63bb31" d="M9 14L19 23L18 9L26 23L24 32L14 29"/>
 <path fill="#ec8d1c" d="M29 36L45 6Q54 -1 58 9L44 37Z"/>
 <path fill="#ffd442" d="M34 35L47 9L53 6L55 11L41 37Z"/>
 <path fill="#be6715" d="M44 11L50 17L42 14M40 18L46 24L38 21M37 25L42 30L35 28"/>
 <path fill="#dc2820" d="M20 28Q17 15 30 16Q43 17 39 31Z"/>
 <path fill="#ff4224" d="M20 27Q20 17 29 18L30 27Z"/>
 <path fill="#598c12" d="M28 18L23 14L29 15L31 10L32 15L38 15L30 20Z"/>
 <path fill="#0047a6" d="M4 26L62 25L54 55L13 58Z"/>
 <path fill="#1687d1" d="M4 28L56 30L50 53L12 55Z"/>
 <path fill="#ffca15" d="M2 25L62 24L63 31L3 32Z"/>
 <path stroke="#fff6c9" stroke-width="4" d="M16 36L19 49M26 36L27 49M36 36L35 49M46 36L44 49"/>
 </svg>`:`<span class="art${i>=16?' objects':''}" style="background-position:${i%4*100/3}% ${Math.floor(i%16/4)*100/3}%"></span>`
const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f'’\s]/g,'').toLowerCase()
const external='target="_blank" rel="noopener noreferrer"'
function mapsURL(p){
  if(p.custom||[45,11].includes(p.id))return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(p.lat+','+p.lng)
  const query=p.address ? [p.name,p.address] : [p.name.replace(/[一-龥]+/g,''),p.area,['','Vieques','Culebra'][p.island],'Puerto Rico']
  const params=new URLSearchParams({api:1,query:query.filter(Boolean).join(', ')})
  if(p.placeId)params.set('query_place_id',p.placeId)
  return 'https://www.google.com/maps/search/?'+params
}
function address(p){
  return `<a class="address" href="${mapsURL(p)}" ${external} aria-label="在 Google Maps 查看 ${p.name}">${icon('map')}${p.address?.replace(/, San Juan, 009\d\d, Puerto Rico$/,'')||p.area} ${icon('external')}</a>`
}
let page='itinerary',day=tripDay(),speaker=1,line=0,saved=[]
let area=0,layer=-1,street=false,focusId=null,disposeMap=()=>{}
let mapDay=false
let group=0,kind=-1,district=-1
const indexed=places.filter(p=>!p.archived)
saved=favorites.filter(validPlace)
document.querySelector('.close').innerHTML=icon('close')
function scene(){
 const label=optionFor()?.area||days[day].area
 const sayings=[['先吃点东西？','¡Buen provecho!'],[optionFor()&&guideViews[day].key!==dayIdeas[day]?'去哪儿逛？':days[day].quote,'¡Vamos!'],['慢慢来。','海边见！']]
 return travelers.map(({name,alias,animal,portrait},i)=>`<button data-speaker="${alias}" title="${alias} · ${animal}" onclick="speak(${i})" class="speaker" aria-pressed="${speaker===i}">${speaker===i?`<span class="speech"><span>${label}</span><strong>${sayings[i][line]}</strong></span>`:''}<span class="art" role="img" aria-label="${alias} · ${animal}" style="background-position:${portrait*50}% 50%"></span><span class="friend-name">${name}</span></button>`).join('')
}
function speak(i){line=speaker===i?1-line:0;speaker=i;$('scene').innerHTML=scene()}
const heart=id=>`<button class="heart" aria-label="收藏 ${places[id].name}" data-save="${id}" aria-pressed="${saved.includes(id)}">${icon('heart')}</button>`
const tags=p=>`<span class="tags">${p.tags.map(t=>`<span>${t}</span>`).join('')}</span>`
const rows=list=>list.map(p=>`<article class="row" data-id="${p.id}">
  <div class="item">
   <button class="open" onclick="details(${p.id})">${art(p.art)}<span class="copy"><b>${p.name}</b>
    <small>${p.area} · ${layers[p.layer]}${p.score?` <span class="score">★ ${p.score.toFixed(1)}</span>`:''}</small>${tags(p)}</span>
   </button>
   <div class="links">${address(p)}<button class="locate" onclick="locate(${p.id})">定位</button></div>
  </div>${heart(p.id)}
</article>`).join('')||'<p class="intro">没有匹配的地点。</p>'
function modal(html){body.innerHTML=html;if(!dialog.open)dialog.showModal();dialog.scrollTop=0}
function details(id){
 const p=places[id]
 modal(`${art(p.art)}<h2 id="detail-title">${p.name}</h2>${tags(p)}<p>${esc(p.note)}</p>${reviewBlurb(p)}
  ${p.address?`<p>${address(p)}${p.approx?'（图钉为近似位置）':''}</p>`:''}
  ${p.score?`<p class="rating"><a ${external} href="${p.review}">★ ${p.score.toFixed(1)} · ${p.count.toLocaleString('en-US')} 条 Google 评价 ↗</a><br>Wanderlog 收录 · 2026 年 12 月查阅</p>`:''}
  <div class="sheet-actions">
  <a class="action primary" ${external} href="${mapsURL(p)}">Google Maps ${icon('external')}</a>
  <button class="action" onclick="locate(${id})">地图定位</button>${heart(id)}${stopButton(id)}
  ${p.phone?`<a class="action" href="tel:${p.phone}">致电店家 ↗</a>`:''}
  ${p.source&&p.source!==p.review?`<a class="action" ${external} href="${p.source}">${p.source.includes('airbnb.com')?'体验页面':'查看资料'} ↗</a>`:''}
  </div>`)
}
function openPins(items){
 if(items.length===1)return details(items[0].id)
 modal(`<h2 id="detail-title">附近的 ${items.length} 个地点</h2>${rows(items)}`)
}
$('privacy').onclick=()=>modal(`<h2 id="detail-title">出行贴士</h2>
<h3>12/16 · 雨林瀑布团已订</h3><p>10:15 前到 SuperMax Condado 入口集合，10:30–16:30，含接送。<button class="tour-inline" onclick="rainNotice()">集合导航与装备清单 ↗</button></p>
<h3>离岛 · 待选</h3><p>先查 <a ${external} href="https://www.viequesairlink.com/">SIG 航班</a> 或 <a ${external} href="https://www.puertoricoferry.com/">Ceiba 船票</a>。主岛租车不能直接带上渡轮，需在岛上订车。V 岛夜游先确认晚船和回城接送。</p>
<h3>晚上</h3><p>多人聚餐先问大桌。La Placita 附近步行换店，喝酒后叫车回去。</p>
<div class="sheet-actions"><a class="action" ${external} href="https://www.weather.gov/sju/">天气 ↗</a><a class="action" ${external} href="https://www.weather.gov/beach/sju">海况 ↗</a></div>`)
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 if(b.dataset.page)go(b.dataset.page)
 if(b.dataset.save!=null){
   const id=+b.dataset.save
   saved=saved.includes(id)?saved.filter(x=>x!==id):[...saved,id]
   try{localStorage.prSaved=JSON.stringify(saved)}catch{}
   document.querySelectorAll(`[data-save="${id}"]`).forEach(el=>el.setAttribute('aria-pressed',saved.includes(id)))
   if(page==='collection')render()
 }
})
function navigate(p){
 page=p
 if(location.hash.slice(1)!==p&&!(p==='itinerary'&&!location.hash)){
   try{history.pushState(null,'','#'+p)}catch{}
 }
 render()
}
function go(p){mapDay=p==='map'&&stops().length>0;focusId=null;navigate(p);scrollTo(0,0)}
function locate(id){
 mapDay=false
 dialog.close()
 const p=places[id]
 area=p.island?2+p.island:p.area==='Old San Juan'?0:inCity(p)?1:2
 layer=p.layer;focusId=id;navigate('map')
 $('mapBoard').scrollIntoView({block:'center'})
}
const inCity=p=>!p.island&&p.lat>18.43&&p.lng> -66.106&&p.lng< -66
const inArea=p=>area===0?p.area==='Old San Juan':area===1?inCity(p):area-2===p.island
function tabs(values,selected,key){
 return `<div class="filters">${values.map(([id,label])=>`<button class="pill" aria-pressed="${id===selected}" onclick="change('${key}',${id})">${label}</button>`).join('')}</div>`
}
function change(key,v){
 if(key==='day'){$('toast').hidden=true;day=v;speaker=1;line=0}
 if(key==='mapDay'){mapDay=!!v;focusId=null}
 if(key==='area'){area=v;layer=-1;focusId=null}
 if(key==='layer'){layer=v;focusId=null}
 if(key==='group'){group=v;kind=-1;district=-1}
 if(key==='kind')kind=v
 if(key==='district')district=v
 if(key==='street')street=!!v
 if(key==='reset')focusId=null
 render()
}
function guide(){
 const section=indexed.filter(p=>group===0?p.guide&&p.layer!==6:group===1?p.layer===6:!p.guide)
 const categories=group===0?[0,5,3]:[0,1,2,3,4,5]
 const controls=[[-1,'全部'],...categories.filter(i=>section.some(p=>p.layer===i)).map(i=>[i,layers[i]])]
 const districts=group===2?islands:['老城','市区']
 const filtered=section.filter(p=>(kind===-1||kind===p.layer)&&(district===-1||district===(group===2?p.island:p.area==='Old San Juan'?0:1)))
 const order=(a,b)=>(b.score||0)-(a.score||0)||(b.count||0)-(a.count||0)
 $('main').innerHTML=`<div class="guide-head"><h1 class="title">${group===2?'三岛去处':'圣胡安指南'}</h1>
 <select aria-label="筛选区域" onchange="change('district',+this.value)">${['所有区域',...districts].map((s,i)=>`<option value="${i-1}" ${district===i-1?'selected':''}>${s}</option>`).join('')}</select></div>
 <div class="sections">${[`吃喝逛 · ${indexed.filter(p=>p.guide&&p.layer!==6).length}`,`文化景点 · ${indexed.filter(p=>p.layer===6).length}`,'更多去处'].map((s,i)=>`<button aria-pressed="${i===group}" onclick="change('group',${i})">${s}</button>`).join('')}</div>
 ${group===1?'':tabs(controls,kind,'kind')}
 <input type="search" placeholder="搜索所有地点、特色菜、街区" aria-label="搜索所有地点" id="query">
 <div id="guide-count" aria-live="polite"></div><div class="grid" id="results"></div>`
 function show(){
   const q=clean($('query').value)
   const list=q?indexed.filter(p=>clean([p.name,p.address,p.area,p.tags.join(' '),p.note,layers[p.layer],islands[p.island],p.area==='Old San Juan'?'老城':''].join(' ')).includes(q)):filtered
   $('guide-count').textContent=`${q?'全站搜索 · ':''}${list.length} 个地点`
   $('results').innerHTML=rows(list.sort(order))
 }
 $('query').oninput=show;show()
}
function render(){
 stopVoice()
 releasePreview()
 cityWeather()
 disposeMap();disposeMap=()=>{}
 $('nav').innerHTML=pages.map(([k,t,s])=>`<button class="nav-btn" data-page="${k}" aria-current="${page===k?'page':'false'}">${icon(s)}${t}</button>`).join('')
 const main=$('main')
 if(page==='collection'){
   main.innerHTML=`<h1 class="title">我的收藏</h1><p class="intro">本机收藏 · ${saved.length} 个地点</p><div class="grid">${rows(saved.map(i=>places[i]))}</div><button class="action" data-page="explore">查看指南</button>`
   return
 }
 if(page==='explore')return guide()
 if(page==='itinerary')return tripPage()
 const switcher=stops().length?`<div class="route-mode">
 <button aria-pressed="${mapDay}" onclick="change('mapDay',1)">12/${day+14} 路线</button>
 <button aria-pressed="${!mapDay}" onclick="change('mapDay',0)">全部地点</button></div>`:''
 if(mapDay&&stops().length){
   const list=stops().map(id=>places[id])
   main.innerHTML=`<h1 class="title">当天地图</h1>${switcher}${routeBoard(list)}`
   draw(list,null,list,true)
   return
 }
 let list,header
 {
   const regional=indexed.filter(inArea)
   const cats=[[-1,'全部'],...[0,5,3,6,1,2,4].filter(i=>regional.some(p=>p.layer===i)).map(i=>[i,layers[i]])]
   header=`<h1 class="title">岛屿地图</h1>${switcher}${tabs(areas.map((s,i)=>[i,s]),area,'area')}${tabs(cats,layer,'layer')}`
   list=regional.filter(p=>layer===-1||layer===p.layer)
   if(focusId!=null){
     list=[places[focusId],...list.filter(p=>p.id!==focusId)]
   }
 }
 const focus=focusId!=null?places[focusId]:null
 const caption=focus?`<button onclick="change('reset',0)">返回全览</button>`:`<span>${list.length} 个地点</span>`
 main.innerHTML=header+`<div class="layout">
  <div class="board" id="mapBoard"><div id="atlas" aria-label="互动地图"></div>
  <div class="strip">${caption}<div><button aria-pressed="${!street}" onclick="change('street',0)">插画</button><button aria-pressed="${street}" onclick="change('street',1)">街道</button></div></div></div>
  <div>${rows(list)}<button class="action" data-page="explore">圣胡安指南 ${icon('next')}</button></div></div>`
 draw(list,focus,list)
}
// The document streams the itinerary before Leaflet and the road graph.
// A date change may replace the original map while data is still arriving.
function withAtlas(el,mount){
 const ready=()=>window.L&&typeof streetAtlas==='function'&&typeof walkData!=='undefined'
 if(ready())return mount()
 el.innerHTML='<div class="map-loading" role="status">正在载入街道…</div>'
 const finish=()=>{
   if(!el.isConnected||(el.id==='pin-map'&&!dialog.open))return
   if(!ready()){
     el.firstChild.textContent='地图加载失败，仍可通过地点链接导航。'
     return
   }
   el.replaceChildren()
   mount()
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',finish,{once:true})
 else finish()
}
function draw(list,focus,frame,route=false){
 withAtlas($('atlas'),()=>mountAtlas(list,focus,frame,route))
}
// Changing the basemap or reordering a route should keep the current view.
let atlasView
function mountAtlas(list,focus,frame,route){
 const status=text=>{if(live&&$('route-summary'))$('route-summary').textContent=text}
 const el=$('atlas')
 const b=L.latLngBounds(frame)
 const home=homeLocation()
 if(!focus&&(route||area===1)&&frame.some(p=>meterDistance(p,home)<1800))b.extend(home)
 const overview=!route&&page==='map'&&layer===-1&&area>=3&&!focus
 if(overview){
   const box=area===3?[[18.074,-65.58],[18.17,-65.275]]:[[18.28,-65.35],[18.354,-65.239]]
   b.extend(L.latLngBounds(box))
 }
 const viewKey=JSON.stringify([route?day:null,route?null:area,focus?.id,frame.map(p=>p.id).sort(),el.clientWidth,el.clientHeight])
 const savedView=atlasView?.key===viewKey?atlasView:null
 const center=savedView?.center||(focus?L.latLng(focus):b.getCenter())
 const nw=L.CRS.EPSG3857.latLngToPoint(b.getNorthWest(),0)
 const se=L.CRS.EPSG3857.latLngToPoint(b.getSouthEast(),0)
 const fit=Math.log2(Math.min((el.clientWidth-(overview?20:84))/(se.x-nw.x),(el.clientHeight-92)/(se.y-nw.y)))
 const zoom=savedView?.zoom??(focus?18:Math.min(16,Math.max(7,Math.floor(fit*4)/4)))
 let disposeGoogle,disposeRoute,leaf,live=true
 function fallback(){
   if(!live||leaf)return
   const map=leaf=travelMap(el)
   map.on('moveend',()=>{if(live)atlasView={key:viewKey,center:map.getCenter(),zoom:map.getZoom()}})
   map.setView(center,zoom)
   houseLeaflet(map)
   const attribution=L.control.attribution({prefix:false}).addTo(map)
   attribution.addAttribution('© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>')
   if(street){
     const tile=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19}).addTo(map)
     tile.once('tileerror',()=>{
       if(!live)return
       tile.remove()
       streetAtlas(map,list)
       el.parentNode.querySelector('.strip [aria-pressed="true"]').textContent='离线插画'
     })
   }else streetAtlas(map,list)
   if(route){
     disposeRoute=drawRoute(map,list,{open:openPins,art,status})
     return
   }
   const pins=L.layerGroup().addTo(map)
   function markers(){
     pins.clearLayers()
     const groups=[]
     for(const p of list){
       const xy=map.latLngToLayerPoint(p)
       const g=groups.find(x=>x.xy.distanceTo(xy)<46)
       if(g)g.items.push(p);else groups.push({xy,items:[p]})
     }
     for(const {items} of groups){
       const p=items[0],n=items.length
       const title=items.map(x=>x.name).join(' · ')
       const marker=L.marker(p,{title,icon:L.divIcon({className:'pin',iconSize:[41,41],html:art(p.art)+(n>1?`<b>${n}</b>`:'')})}).addTo(pins)
       marker.getElement().setAttribute('aria-label',title)
       marker.on('click',()=>openPins(items))
       if(focus===p)marker.bindTooltip(p.name,{permanent:true,direction:'bottom',offset:[0,20]})
     }
   }
   markers();map.on('zoomend',markers)
 }
 disposeMap=()=>{live=false;disposeGoogle?.();disposeRoute?.();leaf?.stop().remove()}
 if(!mapsBrowserKey)return fallback()
 googleAtlas(el,list,{key:mapsBrowserKey,center:[center.lat,center.lng],zoom:Math.floor(zoom),street,route,status,open:openPins,art,fail:fallback})
   .then(destroy=>{if(live)disposeGoogle=destroy;else destroy()})
}
function openPage(){
 const route=location.hash.slice(1)
 go(pages.some(([k])=>k===route)?route:'itinerary')
}
window.addEventListener('hashchange',openPage)
openPage()
