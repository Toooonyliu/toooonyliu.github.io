'use strict'
// Drafts are always independent from the traveler's saved map and deck.
const browsing=readStore('pr-journeys-v1',{})
const variant=daysIndex=>journeys[daysIndex]?.findIndex(j=>j.key===browsing?.[daysIndex])
const optionIndices=Array.from({length:8},(_,i)=>Math.max(0,variant(i)||0))
const optionFor=(i=day)=>journeys[i]?.[optionIndices[i]]
let releasePreview=()=>{}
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
function thumbnail(key){
 const newer=activityArt.includes(key),n=(newer?activityArt:regionArt).indexOf(key),cols=newer?3:2
 return `<span aria-hidden="true" class="activity-image"><i class="${newer?'activity-art':'region-art'}" style="background-position:${n%cols*100/(cols-1)}% ${Math.floor(n/cols)*50}%"></i></span>`
}
function journeyCard(){
 const j=optionFor()
 if(!j)return ''
 const nav=journeys[day].length<2?'':`<div class="day-options" role="group" aria-label="选择出行方案">${journeys[day].map((v,i)=>`<button aria-pressed="${j===v}" onclick="chooseDraft(${i})">${esc(v.tab)}</button>`).join('')}</div>`
 const cards=activityStops[j.key]
 const same=j.ids.join()===stops().join()
 const links=j.port?(j.key==='mosquito'?['tourV','service']:[j.port===38?'cTickets':'vTickets','service']):j.key==='lagoon'?['snorkel']:j.key==='fajardo'?['kayak']:[]
 const modes=j.port?['全程','岛上路线','如何上岛']:['rainforest','fajardo'].includes(j.key)?['全程','市区']:['全程']
 return `<section id="journey" aria-label="12 月 ${day+14} 日行程">
   ${nav}
   <div class="journey-heading"><h1>${j.title}</h1><span class="${day===1?'booked':''}">${j.status}</span></div>
   <div id="preview-box">
    <div id="draft-map" aria-label="${j.title}路线图"></div>
    <div class="map-bar">
     <div class="map-options" role="group" aria-label="地图范围">${modes.map((s,k)=>`<button type="button" aria-pressed="${k===0}" onclick="frameDraft(${k})">${k===0?icon('enlarge'):''}${s}</button>`).join('')}</div>
     <a class="map-directions" href="${esc(routeURL(j.ids.map(id=>places[id])))}" ${external}>${j.port?'岛上导航':'Google Maps'} ${icon('external')}</a>
    </div>
    <div id="transfer-links" hidden>${j.port?planChips(['ferryRide',j.port===38?'cSchedule':'vSchedule',j.port===38?'cSea':'vSea']):''}</div>
   </div>
   <div class="card-strip" role="group" aria-label="活动卡片">
    ${cards.map(([id,key,label,location],k)=>`<button class="activity-card" data-stop="${id}" onclick="openActivity(${k})" aria-haspopup="dialog">
     ${thumbnail(key)}
     <span class="activity-number">${k+1}</span>
     <span class="card-time"><time>${j.slides[k][1]}</time><strong>${label}</strong>${icon('next')}</span>
     <span class="card-venue">${icon('map')}${esc(location)}</span></button>`).join('')}
   </div>
   <div class="journey-foot">
     <div><p class="journey-note">${j.note}</p>${links.length?planChips(links):''}</div>
     <button class="action primary" onclick="offerDraft()">${same?'查看当天路线':'采用这条路线'}</button>
   </div>
 </section>`
}
function mountJourney(){
 if(!$('draft-map'))return
 mountDraftMap(optionFor())
 const rail=document.querySelector('.card-strip')
 rail.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight'].includes(e.key))return
   const cards=[...rail.children],k=cards.indexOf(e.target)
   e.preventDefault()
   cards[k+(e.key==='ArrowLeft'?-1:1)]?.focus()
 }
}
function activityPage(j,k){
 const [id,key,label]=activityStops[j.key][k], p=places[id]
 const [,time,title,text,links]=j.slides[k]
 const extras=links.filter(item=>Array.isArray(item)&&item[0]!==id)
 const sources=links.filter(item=>!Array.isArray(item))
 const locationText=p.address||p.area
 const name=p.name.split(' | ')[0]
 return `<article class="activity-slide" aria-label="第 ${k+1} 站，${esc(label)}">
   ${thumbnail(key)}
   <div class="place-intro">
     <div><h3><time>${time}</time>${title}</h3><button class="activity-venue" onclick="activityPlace(${id},${k})">${esc(name)} ${icon('next')}</button></div>
     ${heart(id)}
   </div>
   <a class="activity-address" href="${esc(mapsURL(p))}" ${external}>${icon('map')}<span>${esc(locationText)}${p.approx?'（近似位置）':''}</span>${icon('external')}</a>
   <div class="activity-actions"><button class="action primary" onclick="locateActivity(${k})">${icon('map')}地图定位</button>
    <a class="action" href="${esc(mapsURL(p))}" ${external}>Google Maps ${icon('external')}</a>
    ${p.phone?`<a class="action" href="tel:${p.phone}">致电</a>`:''}
   </div>
   <p>${text}</p>
   ${sources.length?planChips(sources):''}
   <div class="activity-extras">
     ${extras.map(([pid,subtitle])=>`<button onclick="activityPlace(${pid},${k})">${pid===85?thumbnail('shoes'):art(places[pid].art)}<span>${subtitle}<b>${esc(places[pid].name.split(' | ')[0])}</b></span>${icon('next')}</button>`).join('')}
   </div>
 </article>`
}
function activityPlace(id,k){
 details(id)
 body.insertAdjacentHTML('afterbegin',`<button class="activity-return" onclick="openActivity(${k})">${icon('next')}返回活动</button>`)
}
function locateActivity(k){
 const [id]=activityStops[optionFor().key][k]
 dialog.close()
 frameDraft(-1,id)
 const card=document.querySelectorAll('.activity-card')[k]
 card.scrollIntoView({block:'nearest',inline:'center',behavior:'instant'})
 $('draft-map').scrollIntoView({block:'center',behavior:'instant'})
}
function openActivity(k){
 const j=optionFor(), cards=activityStops[j.key]
 modal(`<section class="activity-dialog">
   <div class="activity-toolbar">
    <h2 id="detail-title">12/${day+14} · ${j.title}</h2>
    <div><button aria-label="上一站">${icon('next')}</button><span aria-live="polite"></span><button aria-label="下一站">${icon('next')}</button></div>
   </div>
   <div class="activity-deck" role="region" aria-label="活动详情" aria-roledescription="轮播" tabindex="0">
     ${cards.map((_,n)=>activityPage(j,n)).join('')}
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
 deck.focus({preventScroll:true})
}
function chooseDraft(i){
 if(i===optionIndices[day]||!journeys[day]?.[i])return
 releasePreview()
 optionIndices[day]=i
 saveStore('pr-journeys-v1',Object.fromEntries(Object.keys(journeys).map(k=>[k,optionFor(k).key])))
 $('scene').innerHTML=scene()
 $('journey').outerHTML=journeyCard()
 if(!stops().length){
   const questions=questionsFor(day)
   document.querySelectorAll('.suggest button').forEach((b,k)=>b.textContent=questions[k])
   $('planner').elements.request.placeholder='比如，'+questions[0]+'？'
 }
 mountJourney()
 $('journey').querySelector('.day-options [aria-pressed=true]').focus({preventScroll:true})
}
function offerDraft(){
 const j=optionFor()
 if(stops().join()===j.ids.join())return $('mapBoard').scrollIntoView({block:'center'})
 prepareProposal(day,[{title:j.title,ids:j.ids}],j.port?'把岛上几站放到当天地图。去码头的路线仍可在「如何上岛」里查看。':'把这几站放到当天地图。接受后可以增删地点或撤销。','')
 const proposal=proposed()
 if(proposal)proposal.edit=!!stops().length
 reviewPlan()
}

function questionsFor(i){
 const choices={
   ocean:['今天的安排','去哪逛小店','晚上去哪喝'],
   mosquito:['夜游怎么订','V 岛几点回船','荧光海怎么选'],
   fajardo:['主岛怎么去夜划','夜划多少钱','荧光海怎么选']
 }
 return choices[optionFor(i)?.key]||dayQuestions[i]
}
// Short, factual replies from the same slides. Never commit or replace a route here.
function journeyAdvice(j,text){
 if(!j)return null
 const q=text.trim().replace(/[？?。！!]/g,'').replace(/\s/g,'')
 if(/移除|不要|换一家|去掉|删|加个|取消|改成|不想|不去/.test(q))return null
 const info=(reply,ids,title)=>({reply,routes:ids?[{ids,title}]:[]})
 const slide=k=>j.slides[k][3]
 if(/^(今天的安排|今天怎么走|今天的行程|今天怎么安排)$/.test(q)){
   return info(j.slides.map(s=>s[1]+' '+s[2]).join('，')+'。'+j.note)
 }
 if(j.key==='rainforest'){
   if(/防滑鞋|溯溪鞋|速吸鞋|水鞋|买鞋/.test(q))return info('先打给 Walmart San Juan Supercenter（+1 787 641 5600）确认三人鞋码，08:15 从民宿出发。附近备选 Humberto Vidal（+1 787 268 4668），先问开门时间。选包脚防滑款，以向导要求为准。',[82,78,10,64],'买鞋、集合、雨林和晚餐')
   if(/集合|上车|几点出发/.test(q))return info(slide(1))
   if(/回来吃海鲜|雨林.*海鲜/.test(q))return info(slide(3),[64],'雨林后的海鲜晚餐')
 }
 if(j.key==='culebra'){
   if(/三餐|早餐|午餐|午饭|晚餐|晚饭|吃什么|哪里吃|在哪吃/.test(q))return info('早餐吃前一晚从 SuperMax 买的三明治。13:30 到 Dewey 的 Mamacita’s 吃椰蓉虾和海鲜大蕉泥。17:30 坐船回主岛，约 20:30–21:00 回到圣胡安后去 Los Pinos Café 吃晚饭。')
   if(/回船|回来|回程|返程|回去|回码头/.test(q))return info('16:30 到 Culebra 码头，目标是 17:30 的客货船。'+slide(3))
   if(/码头|怎么去|去程|自驾|几点出发|船票|坐船/.test(q))return info(slide(0)+'船程约 90 分钟。先查三人往返余票和船务公告。')
   if(/海滩|小巴|海况|岛上交通/.test(q))return info(slide(1))
 }
 if(j.key==='ocean'){
   if(/小店|古着/.test(q))return info(slide(1),[61,64],'洛伊萨街午后')
   if(/晚上去哪喝|酒吧/.test(q))return info(slide(2),[18,6,58],'海边晚餐和酒吧')
 }
 if(j.key==='old'){
   if(/老城怎么走|老城路线/.test(q))return info('打车到 Cuatro Sombras，沿 Fortaleza 街逛店。在 Café Manolín 午餐，经过大教堂走到 El Morro。晚上返回老城中心和同学吃饭。',j.ids,j.title)
   if(/下雨去哪|雨天去哪|躲雨/.test(q))return info('把 El Morro 换成美洲博物馆，周四下午通常 13:00–16:00 开放，出发前再核对。午餐后先逛版画小店 The Poet’s Passage。',[0,53,68,1],'老城避雨路线')
   if(/晚餐和酒吧|同学聚餐/.test(q))return info(slide(3),[1,48,57],'老城聚餐和串吧')
 }
 if(['vieques','mosquito','fajardo'].includes(j.key)){
   if(/荧光海怎么选|荧光海区别|去哪里看荧光海/.test(q))return info('想当天轻松回城就选主岛 Fajardo 的 Laguna Grande。想去 V 岛 Mosquito Bay 要先确认含 21:30 回船及接送的夜游团，普通 16:30 日归看不到。两处都会受月光和天气影响。')
   if(/夜游怎么订|夜游团/.test(q))return info('在「V 岛夜游」打开 I VENTURES 的 From San Juan 套票。'+journeys[4][1].slides[0][3]+'先确认三人能否拼团和晚船接送。')
   if(/回船|返程|回程|回码头/.test(q))return info(j.key==='mosquito'?slide(3):j.key==='fajardo'?'主岛夜划无需搭船。请提前和向导约好回城接送。':'15:30 回到 Isabel II，16:30 开船。'+slide(3))
   if(j.key==='fajardo'&&/怎么去|接送|交通/.test(q))return info('去 Fajardo 的 Las Croabas，选含圣胡安接送的场次。'+slide(2))
   if(j.key==='fajardo'&&/多少钱|价格|费用/.test(q))return info(slide(3)+'圣胡安接送可能另收费。')
   if(j.key==='vieques'&&/码头|怎么去|去程|自驾|几点出发|船票|坐船/.test(q))return info(slide(0))
 }
 if(j.key==='santurce'){
   if(/同学聚餐|晚餐和酒吧/.test(q))return info('18:00 在 Santaella 聚餐。'+slide(2),[7,46,59,60],'聚餐和 La Placita 串吧')
   if(/晚上去哪喝|哪里喝酒|去什么酒吧/.test(q))return info(slide(3),[46,59,60],'La Placita 串吧')
 }
 if(j.key==='lagoon'){
   if(/集合|几点出发|浮潜时间/.test(q))return info('建议选 09:00 场，08:30 到泻湖公园。'+slide(0))
   if(/看到海牛|见到海牛|看得到海牛|有海牛吗|能看海牛/.test(q))return info('Condado 泻湖有野生海牛，浮潜团不能保证遇见。出发前问向导水质和能见度。见到海牛保持距离，不追逐、不触摸。')
   if(/下午逛|下午去/.test(q))return info(slide(2),[45,62,4],'泻湖到 Miramar')
 }
 return null
}
