'use strict'
// Drafts are always independent from the traveler's saved map and deck.
const browsing=readStore('pr-journeys-v1',{})
const variant=daysIndex=>journeys[daysIndex]?.findIndex(j=>j.key===browsing?.[daysIndex])
const optionIndices=Array.from({length:8},(_,i)=>Math.max(0,variant(i)||0))
const panelIndices=optionIndices.map(()=>0)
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
function journeyCard(){
 const j=optionFor()
 if(!j)return ''
 const pic=j.art??day-1
 const nav=journeys[day].length<2?'':`<div class="day-options" role="group" aria-label="选择出行方案">${journeys[day].map((v,i)=>`<button aria-pressed="${j===v}" onclick="chooseDraft(${i})">${esc(v.tab)}</button>`).join('')}</div>`
 const railTabs=['概览',...j.slides.map(s=>s[0])]
 const outline=j.slides.map((s,k)=>`<button class="summary-step" onclick="slideTo(${k+1})"><time>${s[1]}</time><span>${s[2]}</span></button>`).join('')
 return `<section id="journey" aria-label="12 月 ${day+14} 日行程">
   ${nav}
   <div class="journey-heading"><h1>${j.title}</h1><span class="${day===1?'booked':''}">${j.status}</span></div>
   <div class="journey-card">
    <div class="journey-rail" role="region" aria-roledescription="轮播" aria-label="分时行程" tabindex="0">
      <div class="journey-slide overview" role="group" aria-label="行程概览">
        <div class="day-portrait"><div class="day-art" style="background-position:${pic%2*100}% ${Math.floor(pic/2)*50}%"></div><span>${j.area}</span></div>
        <div class="day-steps">${outline}</div>
      </div>
      ${j.slides.map(([tab,time,title,text,links])=>`<section class="journey-slide phase" aria-label="${tab}"><h2><time>${time}</time>${title}</h2><p>${text}</p>${planChips(links)}</section>`).join('')}
    </div>
    <div class="journey-pager" role="group" aria-label="切换时段">${railTabs.map((s,k)=>`<button onclick="slideTo(${k})" aria-pressed="${panelIndices[day]===k}">${s}</button>`).join('')}</div>
   </div>
   <p class="journey-note">${j.note}</p>
   <div class="draft-actions"><button id="toggle-draft" aria-expanded="false" aria-controls="preview-box" onclick="toggleDraft()">${icon('map')}<span>预览路线图</span></button>
    ${j.port?planChips(j.key==='mosquito'?['tourV','service']:[j.port===38?'cTickets':'vTickets','service']):j.key==='lagoon'?planChips(['snorkel']):j.key==='fajardo'?planChips(['kayak']):''}
   </div>
   <div id="preview-box" hidden></div>
 </section>`
}
function chooseDraft(i){
 if(i===optionIndices[day]||!journeys[day]?.[i])return
 releasePreview()
 optionIndices[day]=i
 panelIndices[day]=0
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
function slideTo(i){
 const rail=document.querySelector('.journey-rail')
 if(!rail||i<0||i>=rail.children.length)return
 rail.scrollTo({left:rail.clientWidth*i,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})
}
function mountJourney(){
 const rail=document.querySelector('.journey-rail')
 if(!rail)return
 const i=day
 const buttons=[...document.querySelectorAll('.journey-pager button')]
 const sync=()=>{
   if(!rail.isConnected||!rail.clientWidth)return
   const selected=Math.max(0,Math.min(Math.round(rail.scrollLeft/rail.clientWidth),buttons.length-1))
   panelIndices[i]=selected
   buttons.forEach((b,k)=>b.setAttribute('aria-pressed',k===selected))
   Array.from(rail.children).forEach((el,k)=>el.querySelectorAll('a,button').forEach(x=>x.tabIndex=k===selected?0:-1))
 }
 rail.scrollLeft=rail.clientWidth*panelIndices[i]
 sync()
 rail.addEventListener('scroll',sync,{passive:true})
 rail.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight'].includes(e.key))return
   e.preventDefault()
   slideTo(panelIndices[i]+(e.key==='ArrowLeft'?-1:1))
 }
}
function toggleDraft(){
 const box=$('preview-box'), btn=$('toggle-draft')
 const show=box.hidden
 releasePreview()
 box.hidden=!show
 btn.setAttribute('aria-expanded',show)
 btn.querySelector('span').textContent=show?'收起路线图':'预览路线图'
 if(!show){box.replaceChildren();return}
 showDraftMap(false)
 box.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})
}
function showDraftMap(transfer){
 releasePreview()
 const j=optionFor(), ids=j.ids
 const list=ids.map(id=>places[id])
 const box=$('preview-box')
 const same=ids.join()===stops().join()
 const track=transfer?['民宿所在街区','Ceiba 码头',j.port===38?'Culebra 码头':'Vieques 码头']:list.map(p=>p.name.split(' | ')[0])
 const buttons=j.port?`<div class="map-options"><button aria-pressed="${!transfer}" onclick="showDraftMap(false)">岛上路线</button><button aria-pressed="${transfer}" onclick="showDraftMap(true)">如何上岛</button></div>`:''
 box.innerHTML=`${buttons}<div id="draft-map" aria-label="行程路线预览"></div>
   <div class="preview-caption" aria-live="polite"></div>
   <div class="draft-list">${track.map((label,n)=>`<button onclick="${transfer&&n===0?'homeInfo()':`details(${transfer?(n===1?36:j.port):ids[n]})`}"><b>${n+1}</b>${esc(label)}</button>`).join('')}</div>
   ${transfer?planChips(['ferryRide',j.port===38?'cSchedule':'vSchedule',j.port===38?'cSea':'vSea']):`<div class="draft-use"><a href="${esc(routeURL(list))}" ${external}>Google Maps ↗</a><button class="action primary" onclick="offerDraft()">${same?'查看当天路线':'采用这条路线'}</button></div>`}`
 const el=$('draft-map')
 const caption=box.querySelector('.preview-caption')
 let map,removeLine,removed=false
 releasePreview=()=>{removed=true;removeLine?.();map?.remove();releasePreview=()=>{}}
 withAtlas(el,()=>{
   if(removed)return
   map=L.map(el,{attributionControl:false,zoomAnimation:false,scrollWheelZoom:false,zoomSnap:.25,minZoom:7,maxZoom:19})
   // Only use a neighborhood centroid for the illustrative transfer line.
   const path=transfer?[{lat:18.452,lng:-66.055,art:0},places[36],places[j.port]]:list
   const bounds=L.latLngBounds(path)
   if(!transfer&&list.some(p=>meterDistance(p,homeLocation())<1400))bounds.extend(homeLocation())
   map.fitBounds(bounds,{padding:[42,44],maxZoom:16})
   streetAtlas(map,path)
   houseLeaflet(map)
   L.control.attribution({prefix:false}).addAttribution('© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>').addTo(map)
   if(transfer){
     L.polyline(path.slice(0,2),{color:'#1e51b3',weight:3,dashArray:'6 6'}).addTo(map)
     L.polyline(path.slice(1),{color:'#09796d',weight:3,dashArray:'3 6'}).addTo(map)
     path.slice(1).forEach((p,n)=>L.marker(p,{title:track[n+1],icon:L.divIcon({className:'pin',iconSize:[41,41],html:routeSketch.pinHTML(p,n+1,{art})})}).addTo(map).on('click',()=>details(p.id)))
     caption.textContent='示意路线 · 车程约 75–90 分钟，船程约 '+(j.port===38?'90':'60')+' 分钟。提前 1 小时到港。'
   }else removeLine=drawRoute(map,list,{open:openPins,art,status:text=>caption.textContent=text})
 })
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
