'use strict'
// Optional browser credential. Restrict by domain and Maps JavaScript API.
const mapsBrowserKey = ''
const days = [
  {name:'抵达圣胡安',area:'San Juan',art:2,quote:'¡Hola, Puerto Rico!',ids:[6],plan:[
    ['晚上','入住休息，饿了就近吃。']]},
  {name:'El Yunque 雨林',area:'El Yunque',art:12,quote:'带好防滑鞋！',ids:[63,78,10,6],plan:[
    ['09:00','Kasalta 早餐，留出打车时间。'],
    ['10:30–16:30','雨林探索团','已订'],
    ['傍晚','回去换衣，去 Bebo’s Café 吃晚餐。']]},
  {name:'老圣胡安',area:'Old San Juan',art:0,quote:'先去喝咖啡？',ids:[55,19,0,68,15,1],plan:[
    ['上午','喝咖啡，逛书店，午餐去 Manolín。'],
    ['下午','美洲博物馆或 El Morro，傍晚走城墙。']]},
  {name:'设计馆与当地小店',area:'Santurce',art:20,quote:'去逛逛吧！',ids:[43,61,21,62,69,4],plan:[
    ['白天','Calle Loíza 逛古着，去 Miramar 看设计。'],
    ['傍晚','可选美术馆周四晚场，晚餐约在 Casita Miramar。']]},
  {name:'C 岛自驾',area:'Culebra',art:3,quote:'白沙滩见！',ids:[40,31,32,29,38],plan:[
    ['白天','岛上取车，Tamarindo 和 Flamenco 二选一或都去。'],
    ['返程','Dewey 吃饭，还车后回主岛。先确认三人往返和租车。']]},
  {name:'潟湖与周六夜',area:'Condado',art:13,quote:'今晚喝什么？',ids:[45,7,46,59,60],plan:[
    ['上午','可选 Condado 向导浮潜，海牛靠偶遇。'],
    ['晚上','Santaella 约同学聚餐，再走去 JungleBird 和 La Penúltima。']]},
  {name:'Ocean Park',area:'Ocean Park',art:1,quote:'再坐一会儿吧。',ids:[43,18,64],plan:[
    ['上午','咖啡、海边散步。'],
    ['下午','按航班时间留白。']]}
]
const travelers=[
  {name:'Antonio',alias:'Tony',animal:'鹦鹉',portrait:1},
  {name:'David',alias:'David',animal:'蛙',portrait:0},
  {name:'Roberto',alias:'Bobby',animal:'海龟',portrait:2}
]
const dailyNotes=[
 '北岸风大，今晚不下水。从 SJU 叫车约 10–25 分钟，另留取行李和等车时间。',
 '山区约 24°C，阵雨概率 40%，风偏强。穿防滑鞋，带泳衣、毛巾和干衣。出发前看向导通知。',
 '约 31°C，阵雨概率 30%。打车进老城预留 20–40 分钟，回程尽量避开傍晚车流。',
 '约 29°C，白天少雨。Calle Loíza 到 Miramar 打车约 10–25 分钟，抵达后步行。',
 '约 29°C，阵雨概率 40%。到 SIG 机场预留 15–35 分钟，另计值机。去 Ceiba 码头约 75–105 分钟，另留至少一小时登船。风浪大或返程不合适就留在主岛。',
 '约 29°C，阵雨概率 30%。到潟湖车程约 10–20 分钟，先问向导水质和能见度。周六晚去 La Placita 留 20–40 分钟。',
 '上午再查海况。去 SJU 机场预留 15–30 分钟车程，另算值机和安检。'
]
const islands=['主岛','V 岛','C 岛']
const areas=['老城','市区','主岛','V 岛','C 岛']
const layers=['餐厅','活动','风景','小店','交通','酒吧','景点']
const $=id=>document.getElementById(id)
const dialog=$('detail'), body=$('detail-content')
const icon=k=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${icons[k]}</svg>`
const art=i=>`<span class="art${i>=16?' objects':''}" style="background-position:${i%4*100/3}% ${Math.floor(i%16/4)*100/3}%"></span>`
const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f'’\s]/g,'').toLowerCase()
const external='target="_blank" rel="noopener noreferrer"'
function mapsURL(p){
  const query=p.address ? [p.name,p.address] : [p.name.replace(/[一-龥]+/g,''),p.area,['','Vieques','Culebra'][p.island],'Puerto Rico']
  const params=new URLSearchParams({api:1,query:query.filter(Boolean).join(', ')})
  if(p.placeId)params.set('query_place_id',p.placeId)
  return 'https://www.google.com/maps/search/?'+params
}
function address(p){
  return `<a class="address" href="${mapsURL(p)}" ${external} aria-label="在 Google Maps 查看 ${p.name}">${icon('map')}${p.address?.replace(/, San Juan, 009\d\d, Puerto Rico$/,'')||p.area} ${icon('external')}</a>`
}
let page='itinerary',day=1,speaker=1,line=0,saved=[],fullDay=false
let area=0,layer=-1,street=false,focusId=null,disposeMap=()=>{}
let group=0,kind=-1,district=-1
const indexed=places.filter(p=>!p.archived)
try{saved=JSON.parse(localStorage.prSaved||'[]').filter(id=>places[id])}catch{}
document.querySelector('.close').innerHTML=icon('close')
function scene(){
 const sayings=[['先吃点东西？','¡Buen provecho!'],[days[day].quote,'¡Vamos!'],['慢慢来。','海边见！']]
 return travelers.map(({name,alias,animal,portrait},i)=>`<button data-speaker="${alias}" title="${alias} · ${animal}" onclick="speak(${i})" class="speaker" aria-pressed="${speaker===i}">${speaker===i?`<span class="speech"><span>${days[day].area}</span><strong>${sayings[i][line]}</strong></span>`:''}<span class="art" role="img" aria-label="${alias} · ${animal}" style="background-position:${portrait*50}% 50%"></span><span class="friend-name">${name}</span></button>`).join('')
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
 modal(`${art(p.art)}<h2 id="detail-title">${p.name}</h2>${tags(p)}<p>${p.note}</p>
  ${p.address?`<p>${address(p)}${p.approx?'（图钉为近似位置）':''}</p>`:''}
  ${p.score?`<p class="rating"><a ${external} href="${p.review}">★ ${p.score.toFixed(1)} · ${p.count.toLocaleString('en-US')} 条 Google 评价 ↗</a><br>Wanderlog 收录 · 2026/12/13 查阅</p>`:''}
  <div class="sheet-actions">
  <a class="action primary" ${external} href="${mapsURL(p)}">Google Maps ${icon('external')}</a>
  <button class="action" onclick="locate(${id})">地图定位</button>${heart(id)}
  ${p.source&&p.source!==p.review?`<a class="action" ${external} href="${p.source}">${p.source.includes('airbnb.com')?'体验页面':'查看资料'} ↗</a>`:''}
  </div>`)
}
function openPins(items){
 if(items.length===1)return details(items[0].id)
 modal(`<h2 id="detail-title">附近的 ${items.length} 个地点</h2>${rows(items)}`)
}
$('privacy').onclick=()=>modal(`<h2 id="detail-title">出行贴士</h2>
<h3>雨林 · 12 月 15 日</h3><p>10:30–16:30 已订。按订单提前集合，带防滑鞋、泳衣、毛巾、干衣和防水袋。溪水上涨时听从向导安排。</p>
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
function go(p){focusId=null;navigate(p);scrollTo(0,0)}
function dayMap(){
 area=[1,2,0,1,4,1,1][day]
 layer=-1
 go('map')
}
function locate(id){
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
 if(key==='day'){day=v;speaker=1;line=0;fullDay=false}
 if(key==='fullDay')fullDay=!!v
 if(key==='area'){area=v;layer=-1;focusId=null}
 if(key==='layer'){layer=v;focusId=null}
 if(key==='group'){group=v;kind=-1;district=-1}
 if(key==='kind')kind=v
 if(key==='district')district=v
 if(key==='street')street=!!v
 if(key==='reset')focusId=null
 render()
}
function itinerary(){
 const t=days[day]
 const calendar=days.map((_,i)=>`<button class="date" aria-pressed="${i===day}" onclick="change('day',${i})"><small>周${'一二三四五六日'[i]}</small><strong>12/${i+14}</strong></button>`).join('')
 const entries=t.plan.map(([when,what,status])=>`<div class="moment ${status?'booked':''}"><time>${when}</time><span>${what}${status?` <b>${status}</b>`:''}</span></div>`).join('')
 return `<div class="scene" id="scene">${scene()}</div><div class="calendar">${calendar}</div>
  <div class="dayhead">${art(t.art)}<h1>${t.name}</h1><span>${day===1?'当地时间':'可调整'}</span></div>
  <div class="timeline">${entries}</div>
  <details class="meeting"><summary>${day===1?'集合、天气与装备':'天气与交通'}</summary>
   ${day===1?`<p>体验页参考集合点为 DoubleTree by Hilton San Juan（${address(places[78])}）。上车地点和报到时间以订单为准。</p>`:''}
   <p>${dailyNotes[day]}</p>
   <a href="https://www.weather.gov/sju/" ${external}>${day===6?'查看最新预报':'NWS · 白天预报（12 月 13 日查）'} ↗</a></details>
  <div id="private-route"></div>`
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
 <div class="sections">${['吃喝逛 · 27','文化景点 · 13','更多去处'].map((s,i)=>`<button aria-pressed="${i===group}" onclick="change('group',${i})">${s}</button>`).join('')}</div>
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
 disposeMap();disposeMap=()=>{}
 $('nav').innerHTML=pages.map(([k,t,s])=>`<button class="nav-btn" data-page="${k}" aria-current="${page===k?'page':'false'}">${icon(s)}${t}</button>`).join('')
 const main=$('main')
 if(page==='collection'){
   main.innerHTML=`<h1 class="title">我的收藏</h1><p class="intro">本机收藏 · ${saved.length} 个地点</p><div class="grid">${rows(saved.map(i=>places[i]))}</div><button class="action" data-page="explore">查看指南</button>`
   return
 }
 if(page==='explore')return guide()
 let list,header
 const today=page==='itinerary'
 if(today){
   header=itinerary()
   list=days[day].ids.map(i=>places[i])
 }else{
   const regional=indexed.filter(inArea)
   const cats=[[-1,'全部'],...[0,5,3,6,1,2,4].filter(i=>regional.some(p=>p.layer===i)).map(i=>[i,layers[i]])]
   header=`<h1 class="title">岛屿地图</h1>${tabs(areas.map((s,i)=>[i,s]),area,'area')}${tabs(cats,layer,'layer')}`
   list=regional.filter(p=>layer===-1||layer===p.layer)
   if(focusId!=null){
     list=[places[focusId],...list.filter(p=>p.id!==focusId)]
   }
 }
 const focus=focusId!=null?places[focusId]:null
 const caption=focus?`<button onclick="change('reset',0)">返回全览</button>`:today?
   (day===1?`<button onclick="change('fullDay',${+!fullDay})">${fullDay?'回到市区':'看雨林位置'}</button>`:'<button onclick="dayMap()">完整地图 ↗</button>'):`<span>${list.length} 个地点</span>`
 main.innerHTML=header+`<div class="layout">
  <div class="board" id="mapBoard"><div id="atlas" aria-label="互动地图"></div>
  <div class="strip">${caption}<div><button aria-pressed="${!street}" onclick="change('street',0)">插画</button><button aria-pressed="${street}" onclick="change('street',1)">街道</button></div></div></div>
  <div>${rows(list)}<button class="action" data-page="explore">圣胡安指南 ${icon('next')}</button></div></div>`
 if(today&&window.privateRoute)window.privateRoute(day)
 const frame=today&&day===1&&!fullDay?list.filter(p=>p.id!==10):list
 draw(list,focus,frame)
}
function draw(list,focus,frame){
 const el=$('atlas')
 const b=L.latLngBounds(frame)
 const overview=page==='map'&&layer===-1&&area>=3&&!focus
 if(overview){
   const box=area===3?[[18.074,-65.58],[18.17,-65.275]]:[[18.28,-65.35],[18.354,-65.239]]
   b.extend(L.latLngBounds(box))
 }
 const center=focus?L.latLng(focus):b.getCenter()
 const nw=L.CRS.EPSG3857.latLngToPoint(b.getNorthWest(),0)
 const se=L.CRS.EPSG3857.latLngToPoint(b.getSouthEast(),0)
 const fit=Math.log2(Math.min((el.clientWidth-(overview?20:84))/(se.x-nw.x),(el.clientHeight-92)/(se.y-nw.y)))
 const zoom=focus?18:Math.min(16,Math.max(7,Math.floor(fit*4)/4))
 let disposeGoogle,leaf,live=true
 function fallback(){
   if(!live||leaf)return
   const map=leaf=L.map(el,{zoomAnimation:false,fadeAnimation:false,zoomSnap:0.25,scrollWheelZoom:false,minZoom:7,maxZoom:19,attributionControl:false,maxBounds:[[17.62,-67.78],[18.86,-64.92]]})
   map.setView(center,zoom)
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
 disposeMap=()=>{live=false;disposeGoogle?.();leaf?.stop().remove()}
 if(!mapsBrowserKey)return fallback()
 googleAtlas(el,list,{key:mapsBrowserKey,center:[center.lat,center.lng],zoom:Math.floor(zoom),street,open:openPins,art,fail:fallback})
   .then(destroy=>{if(live)disposeGoogle=destroy;else destroy()})
}
function openPage(){
 const route=location.hash.slice(1)
 go(pages.some(([k])=>k===route)?route:'itinerary')
}
window.addEventListener('hashchange',openPage)
openPage()
