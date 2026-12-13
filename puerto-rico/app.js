
const days=[
 ['抵达圣胡安',2,'晚上到，放下行李就休息。饿了再看看 Calle Loíza 附近还有什么开着。',[6],'明天再出发！'],
 ['雨林与东海岸',12,'选有往返接送的雨林半日游，顺路去 Luquillo 吃鱼。下大雨就和 17 日的老城散步对调。',[10,44,6],'去雨林找小青蛙！'],
 ['C 岛 · 白沙与浮潜',13,'先约好两段海滩接送。上午看水下，下午躺沙滩，返程前在 Dewey 吃饭。海况不佳就留在主岛。',[31,32,33,29,30,38,40],'去看海龟吧！'],
 ['老圣胡安漫步',0,'沿彩色街巷逛书店，午饭后往海角走，傍晚沿城墙找晚餐。只想坐着喝咖啡也行。',[14,19,20,0,2,15,16,1,3],'今天带上相机！'],
 ['从画廊到壁画街',14,'Miramar 看设计，Santurce 拍壁画。街区间打车，晚上在老宅吃饭或去 La Placita 听音乐。',[21,5,17,4,7],'晚饭吃哪家？'],
 ['V 岛 · 追一场荧光海',15,'白天留给南岸小镇。早场、送港、回船和回城车都落实再夜游。也可改去主岛西南的 La Parguera。',[27,26,22,23,24,37,39],'等天黑，去划船！'],
 ['慢逛海岸或远行',1,'昨晚回得晚就睡到自然醒，喝咖啡、去海边。想跑远点，烤猪肉公路、庞塞或西岸灯塔挑一个，先约往返车。',[43,18,8,9,42,41],'海边再坐一会儿。']
]
const islands=['主岛','V 岛 · Vieques','C 岛 · Culebra'],layers=['餐厅','Tour 活动','摄影点','小店','交通']
const $=id=>document.getElementById(id)
const icon=k=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${icons[k]}</svg>`
const art=i=>`<span class="art" style="background-position:${i%4*100/3}% ${Math.floor(i/4)*100/3}%"></span>`
let page='itinerary',day=1,speaker=1,line=0,island=0,layer=0,tag='',saved=[],map,street=false
try{saved=JSON.parse(localStorage.prSaved||'[]')}catch{}
const dialog=$('detail'),body=$('detail-content')
document.querySelector('.close').innerHTML=icon('close')
function scene(){
 return ['Coquí','Guacamayo','Tortuga'].map((name,i)=>{
 const sayings=[['先吃大蕉泥吧！','记得约回程车！'],[days[day][4],'¡Vamos! 出发！'],['慢一点也没关系。','海边见！']]
 return `<button data-speaker="${'ABC'[i]}" onclick="speak(${i})" class="speaker" aria-pressed="${speaker===i}">${speaker===i?`<span class="speech"><span>${['San Juan','El Yunque','Culebra','Old San Juan','Santurce','Vieques','Puerto Rico'][day]}</span><strong>${sayings[i][line]}</strong></span>`:''}<span class="art" style="background-position:${i*50}% 50%"></span><span class="friend-name">${name}</span></button>`
 }).join('')
}
function speak(i){line=speaker===i?1-line:0;speaker=i;$('scene').innerHTML=scene()}
const heart=id=>`<button class="heart" aria-label="收藏 ${places[id].name}" data-save="${id}" aria-pressed="${saved.includes(id)}">${icon('heart')}</button>`
const rows=list=>list.map(p=>`<article class="row"><button class="open" onclick="details(${p.id})">${art(p.art)}<span><b>${p.name}</b><small>${p.area} · ${p.tag}</small></span></button>${heart(p.id)}</article>`).join('')||'<p class="intro">这里还没有地点，去探索看看吧。</p>'
function modal(html){body.innerHTML=html;if(!dialog.open)dialog.showModal();dialog.scrollTop=0}
function details(id){
 const p=places[id]
 modal(`${art(p.art)}<h2 id="detail-title">${p.name}</h2><small>${islands[p.island]} · ${p.area} · ${p.tag}</small><p>${p.note}</p><div class="sheet-actions"><a class="action primary" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.name.split(' ')[0].match(/[一-龥]/)?p.name:p.name.replace(/[一-龥]+/g,'')+' '+p.area+' '+['','Vieques','Culebra'][p.island]+' Puerto Rico')}">Google Maps ${icon('external')}</a><button class="action" onclick="locate(${id})">地图定位</button>${heart(id)}</div>`)
}
function locate(id){dialog.close();const p=places[id];island=p.island;layer=p.layer;street=true;go('map');map.setView(p,15,{animate:false});map.openTooltip(p.name,p,{direction:'bottom',offset:[0,18]})}
$('privacy').onclick=()=>modal(`<h2 id="detail-title">出行贴士</h2>
<h3>三人同行 · 每晚回 San Juan</h3><p>市内街区之间打车，到了就步行。雨林、离岛和远郊先约好往返。餐厅与活动均为备选，价格来自先前攻略，出发前再核实营业、余位和接送。</p>
<h3>C 岛 · 先约两片海滩之间的车</h3><p>飞到 CPX 或从 Ceiba 坐船到 Dewey。码头往返 Flamenco 可问共享小巴，去 Tamarindo 另约车。岛上别依赖 Uber。</p>
<h3>V 岛 · 先解决怎么回来</h3><p>码头在北，夜游在南。问清持牌团能否衔接早场和晚船。若搭 21:30 的船，按 20:30 抵港倒推。Ceiba 另需回城车，抵达可能过午夜。若衔接不上，改选含接送的全程团或主岛 Laguna Grande。</p>
<div class="sheet-actions"><a class="action" href="https://www.puertoricoferry.com/" target="_blank">官方船票 ↗</a><a class="action" href="https://abessnorkeling.com/faq/" target="_blank">V 岛夜游 ↗</a><a class="action" href="https://www.weather.gov/sju/" target="_blank">天气与海况 ↗</a></div>`)
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return
 if(b.dataset.page)go(b.dataset.page)
 if(b.dataset.save!=null){
 const id=+b.dataset.save
 saved=saved.includes(id)?saved.filter(x=>x!==id):[...saved,id]
 try{localStorage.prSaved=JSON.stringify(saved)}catch{}
 document.querySelectorAll(`[data-save="${id}"]`).forEach(el=>el.setAttribute('aria-pressed',saved.includes(id)))
 if(page==='collection')render()
 }
})
function go(p){page=p;tag='';if(p==='itinerary')street=false;render();scrollTo(0,0)}
function choose(key,i){if(key==='island'){island=i;layer=layer===3&&i?0:layer}else layer=i;tag='';render()}
function filters(names,key,value){return '<div class="filters">'+names.map((s,i)=>key==='layer'&&i===3&&island?'':`<button class="pill" aria-pressed="${i===value}" onclick="choose('${key}',${i})">${s}</button>`).join('')+'</div>'}
function render(){
 if(map){map.remove();map=null}
 $('nav').innerHTML=pages.map(([k,t,s])=>`<button class="nav-btn" data-page="${k}" aria-current="${page===k?'page':'false'}">${icon(s)}${t}</button>`).join('')
 const main=$('main')
 if(page==='collection'){main.innerHTML=`<h1 class="title">我的收藏</h1><p class="intro">这台设备上收藏了 ${saved.length} 个地点</p><div class="grid">${rows(places.filter(p=>saved.includes(p.id)))}</div><button class="action" data-page="explore">探索更多</button>`;return}
 let list=places.filter(p=>p.island===island&&p.layer===layer),head='',region=island
 if(page==='itinerary'){
 const [title,a,note,ids]=days[day]
 list=ids.map(i=>places[i]);region=list[0].island
 head=`<div class="scene" id="scene">${scene()}</div><div class="calendar">${days.map((_,i)=>`<button class="date" aria-pressed="${i===day}" onclick="day=${i};speaker=1;line=0;render()"><small>周${'一二三四五六日'[i]}</small><strong>12/${i+14}</strong></button>`).join('')}</div><div class="dayhead">${art(a)}<h1>${title}</h1><span>12 月 ${day+14} 日</span></div><p class="intro">${note}</p>`
 }else{
 head=`<h1 class="title">${page==='map'?'岛屿地图':'探索地点'}</h1>`+filters(islands,'island',island)+filters(layers,'layer',layer)
 if(!layer){
 const tags=['',...new Set(list.map(p=>p.tag))]
 head+='<div class="filters">'+tags.map(t=>`<button class="pill" aria-pressed="${tag===t}" onclick="tag='${t}';render()">${t||'全部餐厅'}</button>`).join('')+'</div>'
 if(tag)list=list.filter(p=>p.tag===tag)
 }
 }
 if(page==='explore'){
 main.innerHTML=head+`<input type="search" placeholder="搜索所有岛屿的地点、菜式或活动" aria-label="搜索所有地点" id="query"><div class="grid" id="results">${rows(list)}</div>`
 $('query').oninput=e=>{const q=e.target.value.trim().toLowerCase();$('results').innerHTML=rows(q?places.filter(p=>[p.name,p.area,p.tag,p.note,islands[p.island]].join(' ').toLowerCase().includes(q)):list)}
 return
 }
 main.innerHTML=head+`<div class="layout"><div class="board"><div id="atlas"></div><div class="strip"><span>${islands[region]} · 约略位置</span><div><button aria-pressed="${!street}" onclick="street=false;render()">插画</button><button aria-pressed="${street}" onclick="street=true;render()">街道</button></div></div></div><div>${rows(list)}<button class="action" onclick="island=${region};layer=0;go('${page==='map'?'explore':'map'}')">${page==='map'?'探索餐厅':'完整地图'} ${icon('next')}</button></div></div>`
 draw(list,region)
}


function draw(list,r){
 map=L.map('atlas',{zoomAnimation:false,fadeAnimation:false,zoomSnap:.1,scrollWheelZoom:false,minZoom:6,maxZoom:18,attributionControl:false})
 const bounds=[[[17.91,-67.29],[18.52,-65.59]],[[18.08,-65.59],[18.17,-65.27]],[[18.27,-65.35],[18.36,-65.22]]][r]
 map.fitBounds(street?L.latLngBounds(list):bounds,{padding:[25,38],maxZoom:street?15:[9,12,13][r]})
 if(street){
 L.control.attribution({prefix:false}).addTo(map)
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© <a href="https://openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map)
 }else{
 land.forEach(poly=>L.polygon(poly,{color:'#85b995',weight:1.4,fillColor:'#f8f6d8',fillOpacity:1,interactive:false}).addTo(map))
 const decor=[
 [[18.37,-66.8,'Puerto Rico'],[18.13,-66.95,1],[18.14,-66.48,12],[18.68,-66.9,'ATLANTIC'],[17.76,-66.32,'Caribbean Sea'],[18.09,-65.97,2],[18.32,-66.28,0]],
 [[18.126,-65.37,'Vieques'],[18.12,-65.526,1],[18.06,-65.377,'Caribbean Sea']],
 [[18.338,-65.29,'Culebra'],[18.319,-65.277,1],[18.28,-65.283,'Caribbean Sea']]
 ][r]
 const decals=map.createPane('decals')
 Object.assign(decals.style,{zIndex:405,mixBlendMode:'multiply',pointerEvents:'none'})
 decor.forEach(([a,b,t])=>{let label=typeof t==='string';if(!label&&map.getSize().x<440&&[0,2].includes(t))return;L.marker([a,b],{pane:'decals',interactive:false,keyboard:false,zIndexOffset:-900,icon:L.divIcon({className:label?(t.includes('Sea')||t==='ATLANTIC'?'sealabel':'maplabel'):'',html:label?t:art(t),iconSize:label?[65,17]:[40,40]})}).addTo(map)})
 }
 const pins=L.layerGroup().addTo(map)
 function markers(){
 pins.clearLayers()
 const groups=[]
 list.forEach(p=>{
 const xy=map.latLngToLayerPoint(p)
 const g=groups.find(x=>x.xy.distanceTo(xy)<47)
 if(g)g.items.push(p);else groups.push({xy,items:[p]})
 })
 groups.forEach(({items})=>{
 const p=items[0],n=items.length
 L.marker(p,{title:items.map(x=>x.name).join(' · '),icon:L.divIcon({className:'pin',iconSize:[41,41],html:art(p.art)+(n>1?`<b>${n}</b>`:'')})}).on('click',()=>n===1?details(p.id):modal(`<h2 id="detail-title">附近的 ${n} 个地点</h2>${rows(items)}`)).addTo(pins)
 })
 }
 markers();map.on('zoomend',markers)
}
render()

