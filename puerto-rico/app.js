const days=[
 ['抵达圣胡安',2,'今晚只入住。饿了就近吃点东西，把防雨袋、相机和明天的鞋备好。',[6],'今晚早点睡！'],
 ['老城 · 彩色街巷',0,'从 Calle Sol 和 Luna 的门窗开始拍，走到 Laberinto 翻书。午饭选 Manolín，下午随光线走，风大就进 Chocobar 坐坐。',[14,19,0,20,2,16,1],'今天拍几扇门？'],
 ['街区 · 艺术与咖啡',5,'上午在 Calle Loíza 喝咖啡，沿街慢逛。下午去 Miramar 看设计或去 Calle Cerra 拍壁画，选一处就好。晚餐可留在 Miramar。',[43,21,17,4,5],'这面墙好上镜！'],
 ['El Yunque · 半日雨林',12,'上午看 La Coca 瀑布，在 Yokahú 塔看树冠。只走开放路段，不下溪。下午回城休息，晚餐就近解决。',[10,50,51,6],'去听雨林的声音！'],
 ['C 岛 · 自驾看海',3,'优先查 Isla Grande 往返 CPX。上岛取车后去 Tamarindo 和 Flamenco，留大段时间坐在沙滩上。Dewey 吃饭后还车，回城再约同学。',[40,31,32,33,29,38],'只挑两片海滩！'],
 ['潟湖与周六夜',15,'上午去 Condado 潟湖，优先问自然向导能否在许可水域浮潜。若不适合就从岸边观察海牛。下午回去午睡，晚饭后和同学逛 La Placita。',[45,13,7,46,47],'今晚一起听音乐！'],
 ['海边慢慢走',1,'睡醒去喝咖啡，走到 Ocean Park 看海。若全天有空、海况允许，可补一次向导浮潜。晚班机也别把行程排满。',[43,18,13,6],'最后一杯咖啡？']
]
const plan=[
 ['0 项 · 入住','全岛白天大风，北岸离岸流风险高。晚上不下水。','若从 SJU 到达，叫车约 10–25 分钟，另留取行李和等车时间。','提前确认次日天气，今晚不赶餐厅。'],
 ['2 段 · 步行约 3–5 公里','老城约 32°C，白天阵雨概率 20%，风强。高离岸流风险持续至 16 日清晨，避开浪边和暴露的城墙。','约 9:30 后打车到老城，预留 20–40 分钟。下午 3:30 前回，或吃完晚餐再走。','想拍人少的街道可以提早去，午间进书店避晒。'],
 ['2 段 · 街拍半天','市区约 31°C，白天阵雨概率 30%。近海外浪仍大，今天留在陆地。','上午步行，下午到 Miramar 约 10–25 分钟。街区间叫车，傍晚避开通勤车流。','遇雨先查 MADMi 当日展期。想多走路，就把时间留给小店和咖啡馆。'],
 ['1 个半日活动 · 两处短停','山区约 24°C，白天阵雨概率 20%。比周三更适合进山。雷雨、涨水或道路关闭就改市区。','建议 7:30 左右出发，含接送小团或包车，单程预留 60–90 分钟。约 14:00 离山，别指望在林区临时叫车。','若同学已到，晚上在 Calle Loíza 简单吃。翌日要早起，今晚不赶酒吧。'],
 ['1 个日归 · 2 处海滩','C 岛约 29°C，白天阵雨概率 40%，风约 8–16 公里/时。近海外浪仍可能偏大，浮潜听现场向导判断。','到 SIG 预留 15–35 分钟，另计值机。备选是约 75–105 分钟到 Ceiba，再提前至少 1 小时抵港。先锁三人往返和单日租车，岛上取还车。','没有合适票或车就改约岛上接送，或留在主岛。返程前留加油、还车和报到时间。回城后再约 Bebo’s，别订固定晚餐。'],
 ['白天 1 项 · 晚上 1 区','市区约 29°C，白天阵雨概率 30%。先核实水质、能见度和开放情况。海牛是野生动物，只能偶遇。','早上打车去潟湖约 10–20 分钟。周六晚到 La Placita 留 20–40 分钟，在外围下车，约好同一上车点。','18:30 左右 Santaella 和同学聚餐，提前确认大桌。饭后走到广场、El Coco de Luis，再看气氛决定下一家。若改去老城，整晚留在那边。'],
 ['0–1 项 · 返程机动','市区约 28°C，属远期模型预估。上午重新看海滩旗示和离岸流预报。','附近步行。若当天飞离，从住处到 SJU 留 15–30 分钟车程，另算行李、排队和航司要求的提前量。','若还住一晚，同学可约老城 Princesa 晚餐，再步行去 La Factoría。']
]
const islands=['主岛','V 岛 · Vieques','C 岛 · Culebra'],layers=['餐厅','Tour 活动','摄影点','小店','交通','夜生活']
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
 return `<button data-speaker="${'ABC'[i]}" onclick="speak(${i})" class="speaker" aria-pressed="${speaker===i}">${speaker===i?`<span class="speech"><span>${['San Juan','Old San Juan','Santurce','El Yunque','Culebra','Condado','Ocean Park'][day]}</span><strong>${sayings[i][line]}</strong></span>`:''}<span class="art" style="background-position:${i*50}% 50%"></span><span class="friend-name">${name}</span></button>`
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
<h3>白天三人 · 晚餐可加人</h3><p>18 日起先在群里确认晚餐人数，6 人以上先问大桌、订金和分账。喝酒后不开车。市内街区之间打车，到了就步行。雨林、离岛和远郊先约好往返。餐厅与活动均为备选，价格来自先前攻略，出发前再核实营业、余位和接送。</p>
<h3>C 岛 · 先查返程和单日租车</h3><p>先查 <a target="_blank" href="https://www.viequesairlink.com/">SIG 到 CPX 航班</a>，或从 Ceiba 坐船到 Dewey。主岛租车不能直接带上船。可问 Jerry’s Jeep Rental 单日租车，确认年龄、驾照、保险和还车接驳。码头往返 Flamenco 可问共享小巴，去 Tamarindo 另约车。岛上别依赖 Uber。</p>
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
function choose(key,i){if(key==='island'){island=i;layer=(layer===3||layer===5)&&i?0:layer}else layer=i;tag='';render()}
function filters(names,key,value){return '<div class="filters">'+names.map((s,i)=>key==='layer'&&(i===3||i===5)&&island?'':`<button class="pill" aria-pressed="${i===value}" onclick="choose('${key}',${i})">${s}</button>`).join('')+'</div>'}
function render(){
 if(map){map.remove();map=null}
 $('nav').innerHTML=pages.map(([k,t,s])=>`<button class="nav-btn" data-page="${k}" aria-current="${page===k?'page':'false'}">${icon(s)}${t}</button>`).join('')
 const main=$('main')
 if(page==='collection'){main.innerHTML=`<h1 class="title">我的收藏</h1><p class="intro">这台设备上收藏了 ${saved.length} 个地点</p><div class="grid">${rows(places.filter(p=>saved.includes(p.id)))}</div><button class="action" data-page="explore">探索更多</button>`;return}
 let list=places.filter(p=>p.island===island&&p.layer===layer),head='',region=island
 if(page==='itinerary'){
 const [title,a,note,ids]=days[day]
 list=ids.map(i=>places[i]);region=list[0].island
 head=`<div class="scene" id="scene">${scene()}</div><div class="calendar">${days.map((_,i)=>`<button class="date" aria-pressed="${i===day}" onclick="day=${i};speaker=1;line=0;render()"><small>周${'一二三四五六日'[i]}</small><strong>12/${i+14}</strong></button>`).join('')}</div><div class="dayhead">${art(a)}<h1>${title}</h1><span>12 月 ${day+14} 日</span></div><div class="plan"><b>${plan[day][0]}</b><p>${note}</p><p><strong>天气</strong> ${plan[day][1]}</p><p><strong>交通</strong> ${plan[day][2]}</p><p><strong>备选</strong> ${plan[day][3]}</p><small>12/13 预报快照 · 车程为单程估算 · <a target="_blank" rel="noopener" href="https://www.weather.gov/beach/sju">海况</a> · <a target="_blank" rel="noopener" href="https://forecast.weather.gov/MapClick.php?lat=${[18.45,18.46,18.45,18.30,18.32,18.45,18.45][day]}&lon=${[-66.05,-66.11,-66.07,-65.79,-65.31,-66.08,-66.05][day]}">最新预报</a></small></div>`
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

