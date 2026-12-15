'use strict'
function planLink(item){
 if(Array.isArray(item)){
   const [id,label]=item
   return `<button onclick="details(${id})">${esc(label)} ${icon('next')}</button>`
 }
 const [title,url]=dayLinks[item]
 return `<a href="${esc(url)}" ${external}>${esc(title)} ↗</a>`
}
function planChips(links){
 return `<div class="day-links">${links.map(planLink).join('')}</div>`
}
const activityArt=['shoes','shuttle','tacos','terminal','beach','cafe','meal','cocktails','gallery']
const regionArt=['rain','boat','street','kayak','mural','manatee']
const shoreArt=['reef','sunset','harbor','shrimp','iced','fish','crafts','fort','tower']
function thumbnail(key){
 const shore=shoreArt.indexOf(key)
 if(shore>=0)return `<span aria-hidden="true" class="activity-image"><i class="shore-art" style="background-position:${shore%3*50}% ${Math.floor(shore/3)*50}%"></i></span>`
 const newer=activityArt.includes(key),n=(newer?activityArt:regionArt).indexOf(key),cols=newer?3:2
 return `<span aria-hidden="true" class="activity-image"><i class="${newer?'activity-art':'region-art'}" style="background-position:${n%cols*100/(cols-1)}% ${Math.floor(n/cols)*50}%"></i></span>`
}

// Browsing a region never writes to the editable routes.
// Older versions saved the Culebra default even when the user only changed another day.
const regionPrefs=readStore('pr-areas-v2',null)??{...readStore('pr-areas-v1',{}),2:'rain'}
const guideViews=dayIdeas.map((fallback,i)=>({
 key:fallback&&Object.hasOwn(regionsToExplore,regionPrefs?.[i])?regionPrefs[i]:fallback,
 dayIndex:i,zone:-1,filter:0,focus:null
}))
const optionFor=(i=day)=>regionsToExplore[guideViews[i]?.key]
const areaIDs=region=>region.zones.flatMap(z=>z.ids)
const pinColor=(region,id)=>palette[region.zones.findIndex(z=>z.ids.includes(id))]
let releasePreview=()=>{},zoomVenue=()=>{}
const titles={15:'El Morro',67:'San Cristóbal',68:'美洲博物馆',69:'波多黎各美术馆',45:'Condado 泻湖',10:'El Yunque',11:'Laguna Grande',83:'Mamacita’s',37:'Isabel II 码头',38:'Dewey 码头',36:'Ceiba 码头',0:'Café Manolín',21:'MADMi',1:'Princesa',22:'Duffy’s',29:'Dinghy Dock',79:'Los Pinos Café',82:'Walmart San Juan'}
const shortTitle=p=>titles[p.id]||p.name.split(' | ')[0]
const placeScene=p=>({
  10:'rain',11:'kayak',24:'kayak',45:'manatee',31:'reef',35:'sunset',33:'harbor',83:'shrimp',29:'fish',19:'crafts',20:'crafts',53:'crafts',87:'crafts',27:'harbor',85:'shoes',
  17:'mural',15:'fort',67:'fort',36:'terminal',37:'boat',38:'boat',43:'cafe',55:'cafe',
  63:'cafe',84:'iced',64:'tacos',30:'tacos',69:'gallery',68:'gallery',21:'gallery',50:'rain',51:'tower',
  78:'shuttle',86:'shuttle',18:'beach',32:'beach',26:'beach',34:'beach',13:'beach',28:'beach',25:'reef'
})[p.id]||({0:'meal',5:'cocktails',6:'street',2:'street'})[p.layer]
function guideImage(p){
 const pic=placeScene(p)
 return pic?thumbnail(pic):`<span class="activity-image souvenir">${art(p.art)}</span>`
}
function shownIDs(region,view){
 const zone=region.zones[view.zone]
 const {layers}=guideFilters[view.filter]
 return visibleDeck(region,view).filter(id=>(!zone||zone.ids.includes(id))&&(!layers||layers.includes(places[id].layer)))
}
function zonesMenu(){
 const keys=Object.keys(regionsToExplore)
 const current=guideViews[day].key
 modal(`<h2 id="detail-title">想逛哪里？</h2>
 <div class="region-menu">${keys.map(key=>{
   const r=regionsToExplore[key]
   return `<button aria-pressed="${key===current}" onclick="chooseRegion('${key}')">${thumbnail(r.art)}
     <span><b>${r.title} · ${r.area}</b><small>${r.intro}</small></span>${icon(key===current?'check':'next')}</button>`
 }).join('')}</div>`)
}
function chooseRegion(key){
 if(!Object.hasOwn(regionsToExplore,key))return
 clearAreaView(guideViews[day])
 dialog.close()
 Object.assign(guideViews[day],{key,zone:-1,filter:0,focus:null})
 saveStore('pr-areas-v2',guideViews.map(v=>v.key))
 $('scene').innerHTML=scene()
 updateJourney()
}
function browseZone(index,select=false){
 clearAreaView(guideViews[day])
 const view=guideViews[day]
 Object.assign(view,{zone:!select&&view.zone===index?-1:index,filter:0,focus:null})
 updateJourney()
}
function filterSpots(index){
 clearAreaView(guideViews[day])
 Object.assign(guideViews[day],{filter:index,focus:null})
 updateJourney()
}
function updateJourney(preserve=false){
 const scroll=preserve?['.card-strip','.spot-types','.zone-tabs'].map(q=>{
   const el=document.querySelector(q);return [q,el.scrollLeft,el.scrollTop]
 }):[]
 if(!preserve)$('toast').hidden=true
 releasePreview()
 $('journey').outerHTML=journeyCard()
 mountJourney()
 for(const [q,x,y] of scroll)document.querySelector(q)?.scrollTo({left:x,top:y,behavior:'instant'})
 if(!stops().length){
   const qs=questionsFor(day)
   document.querySelectorAll('.suggest button').forEach((b,k)=>b.textContent=qs[k])
   $('planner').elements.request.placeholder='比如，'+qs[0]+'？'
 }
}
// Only public map links and the public listing belong on this page.
const tourTaxi='1475 Av. Wilson, San Juan, 00907'
function tourBanner(i){
 if(i===1)return `<button class="rain-update" onclick="rainNotice()">${art(12)}12/16 雨林团已订 · 10:15 前集合 ${icon('next')}</button>`
 if(i!==2)return ''
 return `<button class="tour-banner" aria-haspopup="dialog" onclick="rainNotice()">
   ${thumbnail('rain')}
   <span class="tour-summary">
     <span class="tour-meta"><b>已预订</b>3 人 · 含接送</span>
     <strong>El Yunque 瀑布团</strong>
     <span class="tour-hours">10:30–16:30</span>
   </span>
   ${icon('next')}
   <span class="tour-spot">${icon('map')}<b>10:15 前</b> SuperMax Condado 入口集合</span>
 </button>`
}
function rainNotice(){
 const spot=places[80]
 modal(`<section class="tour-sheet">
  <h2 id="detail-title">El Yunque 瀑布团</h2>
  <div class="tour-by">12 月 16 日 周三 · Alejandro · 3 人 · 含接送</div>
  <div class="tour-times"><div><b>10:15 前</b>到达集合点</div><div><b>10:30</b>活动开始</div><div><b>16:30</b>预计结束</div></div>
  <h3>SuperMax Condado 入口</h3>
  <p>超市在 114 Av. José de Diego，DoubleTree 酒店旁。请在超市入口等车，留意向导消息。</p>
  <div class="taxi-address"><span><small>Uber / 出租车定位</small><b>${tourTaxi}</b></span>
    <button type="button" onclick="copyTourTaxi(this)" aria-label="复制打车地址">${icon('copy')}复制</button>
  </div>
  <div class="day-links">
   <button onclick="locate(${spot.id})">${icon('map')}站内定位</button>
   <a href="https://www.google.com/maps/search/?api=1&amp;query=18.4516696%2C-66.0649015" ${external}>Google Maps ↗</a>
   <a href="https://maps.apple.com/?ll=18.451633,-66.064893&amp;q=SuperMax%20Condado" ${external}>Apple 地图 ↗</a>
  </div>
  <h3>出发准备</h3>
  <ul>
    <li>泳衣穿在里面，穿包头防滑鞋。向导不接受洞洞鞋、凉鞋或拖鞋。</li>
    <li>小背包装毛巾、干衣、水和零食，团车放不下行李箱。</li>
    <li>这场通常在徒步后停靠餐馆，午餐自费。</li>
  </ul>
  <div class="day-links"><a href="${esc(places[10].source)}" ${external}>Airbnb 体验 ↗</a><a href="https://www.airbnb.com/trips" ${external}>我的订单 ↗</a>
    <button onclick="details(82)">水鞋店地址 ${icon('next')}</button></div>
 </section>`)
}
async function copyTourTaxi(button){
 try{
   await navigator.clipboard.writeText(tourTaxi)
   button.textContent='已复制'
 }catch{
   const range=document.createRange()
   range.selectNodeContents(button.parentElement.querySelector('b'))
   const selection=window.getSelection()
   selection.removeAllRanges()
   selection.addRange(range)
   button.textContent='长按复制'
 }
}

function journeyCard(){
 const r=optionFor()
 if(!r)return ''
 const v=guideViews[day], ids=shownIDs(r,v)
 const sample=v.zone===-1?areaIDs(r):r.zones[v.zone].ids
 const filters=guideFilters.map((f,i)=>!f.layers||sample.some(id=>f.layers.includes(places[id].layer))?
  `<button aria-pressed="${i===v.filter}" onclick="filterSpots(${i})">${f.name}</button>`:'').join('')
 const routeCount=stops().length,hiddenCount=deckFor(r,v).hidden.size
 const extras=[...(r.extra||[]).map(id=>[id,shortTitle(places[id])]),...(r.links||[])]
 return `<section id="journey" aria-label="12 月 ${14+day} 日自由选点">
   ${tourBanner(day)}
   <div class="journey-heading">
    <h1><button onclick="zonesMenu()" class="switch-region" aria-haspopup="dialog" aria-label="切换区域，当前${r.title}">${r.title}<small>${r.area}</small><span>换区${icon('next')}</span></button></h1>
    <button class="view-plan" onclick="showMyPlan()">${icon('map')}我的路线 <b>${routeCount}</b></button>
   </div>
   <div class="zone-pane"><div class="zone-tabs" role="group" aria-label="聚焦彩色区域">
    <button onclick="browseZone(-1)" aria-pressed="${v.zone===-1}">全区</button>
    ${r.zones.map((z,i)=>`<button aria-pressed="${v.zone===i}" onclick="browseZone(${i})" style="--tint:${palette[i]}"><i></i>${z.name}</button>`).join('')}
   </div>
   ${areaLegend(r,v)}</div>
   <div id="draft-map" aria-label="${r.title}地点地图"></div>
   <div class="discover">
    <div class="discover-bar">
     <div class="spot-types" role="group" aria-label="地点类别">${filters}</div>
     <button class="edit-cards" aria-label="编辑推荐卡片，已隐藏 ${hiddenCount} 张" onclick="editCards()">${icon('edit')}编辑${hiddenCount?`<b>${hiddenCount}</b>`:''}</button>
    </div>
    <div class="card-strip" role="group" aria-label="推荐地点">
     ${ids.map(id=>{
       const p=places[id],chosen=stops().includes(id)
       return `<div class="card-slot"><button class="activity-card" data-stop="${id}" onclick="openVenue(${id})" aria-haspopup="dialog">
        ${guideImage(p)}${chosen?`<span class="picked">${icon('check')}</span>`:''}
        <strong>${esc(shortTitle(p))}</strong>
        <span class="card-venue" style="--tint:${pinColor(r,id)}"><i></i>${esc(venueTag(p))}</span></button>
        <button class="hide-card" title="从当天推荐移除" aria-label="从当天推荐移除 ${esc(p.name)}" onclick="hideCard(${id})">${icon('close')}</button></div>`
     }).join('')}
     ${ids.length?'':`<button class="empty-deck" onclick="editCards()">当前筛选下的卡片均已隐藏。<b>恢复卡片 ↗</b></button>`}
    </div>
   </div>
   <div class="area-tip"><p>${r.tip}</p>
    ${extras.length||r.more?`<details><summary>${r===regionsToExplore.rain?'出发准备':r===regionsToExplore.lagoon?'浮潜体验':r===regionsToExplore.old||r===regionsToExplore.santurce?'开放信息':'交通与预订'}</summary>${r.more?`<p>${r.more}</p>`:''}${planChips(extras)}</details>`:''}
   </div>
 </section>`
}
function venueTag(p){
 if(p.id===30&&day===2)return '周三休息'
 return p.tags.slice(0,2).join(' · ')||layers[p.layer]
}
function mountJourney(){
 if(!$('draft-map'))return
 const r=optionFor(),v=guideViews[day]
 mountAreaMap(r,v,shownIDs(r,v))
 const rail=document.querySelector('.card-strip')
 rail.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return
  const cards=[...rail.querySelectorAll('.activity-card')], k=cards.indexOf(e.target)
  if(k<0)return
  e.preventDefault()
  cards[k+(e.key==='ArrowLeft'?-1:1)]?.focus()
 }
}
function venueSlide(id){
 const p=places[id], chosen=stops().includes(id)
 const links=({38:['cTickets','cSchedule','service'],37:['vTickets','vSchedule','service'],36:['ferryRide','service'],45:['snorkel','pin'],11:['kayak'],24:['tourV'],32:['beach'],69:['museum'],15:['park'],67:['park']})[id]||[]
 return `<article class="activity-slide" data-venue="${id}" aria-label="${esc(p.name)}">
  ${guideImage(p)}
  <div class="place-intro"><div><small>${esc(p.area)} · ${layers[p.layer]}</small><h3>${esc(p.name)}</h3></div>${heart(id)}</div>
  ${tags(p)}
  <p>${esc(p.note)}</p>
  ${reviewBlurb(p)}
  <a class="activity-address" href="${esc(mapsURL(p))}" ${external}>${icon('map')}<span>${esc(p.address||p.area)}${p.approx?'（区域参考）':''}</span>${icon('external')}</a>
  <div class="activity-actions">
   <button class="action primary pick-venue" onclick="pickVenue(${id})" ${!chosen&&stops().length>=8?'disabled':''}>${chosen?'移出我的路线':stops().length>=8?'路线已满':'＋ 加入我的路线'}</button>
   <button class="action" onclick="locateVenue(${id})">${icon('map')}地图定位</button>
   ${p.phone?`<a class="action" href="tel:${p.phone}">致电</a>`:''}
  </div>
  <div class="day-links"><a href="${esc(mapsURL(p))}" ${external}>Google Maps ↗</a>
   ${links.map(planLink).join('')}
   ${p.score?`<a href="${esc(p.review)}" ${external}>★ ${p.score.toFixed(1)} · ${p.count.toLocaleString('en-US')} 条评价 ↗</a>`:''}
   ${p.source&&p.source!==p.review?`<a href="${esc(p.source)}" ${external}>查看来源 ↗</a>`:''}
   <button class="hide-detail" onclick="hideCard(${id})">从当天推荐移除</button></div>
 </article>`
}
function pickVenue(id){
 const pos=stops().indexOf(id)
 if(pos===-1)addStop(id)
 else{dialog.close();editRoute('drop',pos)}
 hint(pos===-1?`已加入 12/${day+14} · 我的路线`:'已移出我的路线')
}
function locateVenue(id){
 dialog.close()
 guideViews[day].focus=id
 zoomVenue(id)
 $('draft-map').scrollIntoView({block:'center',behavior:'instant'})
}
function openVenue(id){
 const j=optionFor(),cards=shownIDs(j,guideViews[day]),k=cards.indexOf(id)
 if(k<0)return details(id)
 modal(`<section class="activity-dialog">
   <div class="activity-toolbar">
    <h2 id="detail-title" tabindex="-1">12/${day+14} · ${j.title}</h2>
    <div><button aria-label="上一个地点">${icon('next')}</button><span aria-live="polite"></span><button aria-label="下一个地点">${icon('next')}</button></div>
   </div>
   <div class="activity-deck" role="region" aria-label="地点详情" aria-roledescription="轮播" tabindex="0">
     ${cards.map(id=>venueSlide(id)).join('')}
   </div>
 </section>`)
 const deck=dialog.querySelector('.activity-deck')
 const bar=dialog.querySelector('.activity-toolbar')
 const [prev,next]=bar.querySelectorAll('button')
 const sheets=[...deck.children]
 let active=-1
 function sync(){
   if(!deck.isConnected||!deck.clientWidth)return
   const n=Math.max(0,Math.min(cards.length-1,Math.round(deck.scrollLeft/deck.clientWidth)))
   if(active===n)return
   active=n
   bar.querySelector('span').textContent=(n+1)+' / '+cards.length
   prev.disabled=!n
   next.disabled=n===cards.length-1
   sheets.forEach((sheet,i)=>{sheet.inert=i!==n})
   dialog.scrollTop=0
 }
 function slide(delta){
   deck.scrollTo({left:(active+delta)*deck.clientWidth,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})
 }
 prev.onclick=()=>slide(-1)
 next.onclick=()=>slide(1)
 dialog.querySelector('.activity-dialog').onkeydown=e=>{
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();slide(e.key==='ArrowLeft'?-1:1)}
 }
 deck.addEventListener('scroll',sync,{passive:true})
 deck.scrollLeft=deck.clientWidth*k
 sync()
 // Announce the sheet title without putting a focus ring over the artwork on mobile.
 bar.querySelector('h2').focus({preventScroll:true})
}

function questionsFor(i){
 if(i===1)return ['几点到圣胡安','明天几点集合','附近吃什么']
 const key=guideViews[i].key
 if(i===2&&key==='rain')return ['几点集合','打车定位','需要带什么']
 return ['推荐哪些区域',key==='culebra'||key==='vieques'?'怎么去码头':'附近有什么吃的','天气怎么样']
}
function journeyAdvice(r,text){
 if(!r||wantsRouteProposal(text))return null
 const q=text.trim().replace(/[？?。！!\s]/g,'')
 const info=reply=>({reply,routes:[]})
 if(/^(推荐哪些区域|今天怎么玩|今天的安排|今天去哪|今天有哪些选择)$/.test(q))return info(r.tip)
 if(q==='怎么去码头'&&r===regionsToExplore.culebra)return info(r.more)
 if(q==='怎么去码头'&&r===regionsToExplore.vieques)return info('从住宿区到 Ceiba 码头预留约 75–90 分钟车程，先订好往返船票和回程车。'+r.more)
 if(/^(附近吃什么|附近有什么吃的|有什么好吃的|吃什么|哪里吃饭)$/.test(q)){
   const list=visibleDeck(r,guideViews[day]).filter(id=>places[id].layer===0&&!(day===2&&id===30)).slice(0,3)
   return info(list.length?list.map(id=>shortTitle(places[id])+'，'+places[id].tags.slice(0,2).join('、')).join('。')+'。点地图上的餐厅可看地址和介绍。':'这片区域暂时没有收录餐厅，可以切回住宿附近看吃喝。')
 }
 return null
}
function showMyPlan(){
 const panel=$('my-plan')
 if(panel.hidden){
   panel.hidden=false
   openRoutes[day]=true
   if(stops().length){
     const list=stops().map(id=>places[id])
     draw(list,null,list,true)
   }
 }
 panel.scrollIntoView({block:'start',behavior:'instant'})
}
function closeMyPlan(){
 openRoutes[day]=false
 $('my-plan').hidden=true
 disposeMap();disposeMap=()=>{}
 $('journey').scrollIntoView({block:'start',behavior:'instant'})
}
