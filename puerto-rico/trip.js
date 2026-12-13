'use strict'
// Site-local planner, date-aware, uses the same data as the editorial guide.
const days=Array.from({length:8},(_,i)=>({
  date:'2026-12-'+(14+i), area:i===1?'El Yunque':'Puerto Rico',
  quote:['¡Bienvenidos!','带好防滑鞋！','今天去哪儿？','要不要喝咖啡？','要去看海吗？','晚上一起吃？','慢慢走吧。','一路顺风！'][i]
}))
function tripDay(){
  const now=new Date(Date.now()-4*3600000).toISOString().slice(0,10)
  try{
    const last=JSON.parse(sessionStorage.getItem('pr-selected'))
    if(last?.date===now&&Number.isInteger(last.day)&&days[last.day])return last.day
  }catch{}
  const i=days.findIndex(d=>d.date===now)
  return i<0?1:i
}
const regions={juan:'圣胡安',rain:'雨林',vieques:'V 岛',culebra:'C 岛'}
const choiceRegion=days.map((_,i)=>regions[book[i].region]?book[i].region:i===1?'rain':'juan')
const drafts=days.map(()=>'')
const pending=days.map(()=>null)
function regionFrom(text,i){
 if(/维岛|维埃克斯|v\s*岛|vieques/i.test(text))return 'vieques'
 if(/库莱布拉|库雷布拉|c\s*岛|culebra/i.test(text))return 'culebra'
 if(/雨林|yunque/i.test(text))return 'rain'
 if(/市区|圣胡安|主岛|老城|住处|loiza|ocean park|潟湖/i.test(text))return 'juan'
 return choiceRegion[i]
}
async function displayWeather(){
 const element=$('forecast')
 if(!element)return
 const weather=await getTripWeather(days[day].date,choiceRegion[day])
 if(element!==$('forecast'))return
 const glyph=element.parentNode.querySelector('.icon')
 if(glyph&&weather.rain){
   glyph.innerHTML='<path d="M6 15a4.5 4.5 0 0 1 .2-9 6.5 6.5 0 0 1 12.1 2.1A3.5 3.5 0 0 1 18 15H6Zm2 3-1 3m6-3-1 3m6-3-1 3"/>'
   glyph.style.color='#2366cb'
 }else if(glyph)glyph.outerHTML=icon('sun')
 element.innerHTML=`<details><summary>${esc(weather.label)}<span>⌄</span></summary><p>${esc(weather.summary)} <a href="${esc(weather.source)}" ${external}>${esc(weather.updated||'当地预报')} ↗</a></p></details>`
}
function setRegion(value){
 choiceRegion[day]=value
 book[day].region=value
 persist()
 $('forecast').textContent='查询中…'
 displayWeather()
}
function messages(){
 const state=book[day]
 if(!state.history.length)return ''
 return `<div id="messages" role="log" aria-label="当天对话">${state.history.map(m=>`<div class="bubble ${m.role}">${esc(m.content)}</div>`).join('')}</div>`
}
function itinerary(){
 const calendar=days.map((_,i)=>`<button class="date" aria-pressed="${i===day}" onclick="change('day',${i})"><small>周${'一二三四五六日一'[i]}</small><strong>12/${i+14}</strong></button>`).join('')
 const selected=!!stops().length
 const suggestions=day===0||day===7?['航班时间','天气怎么样']:selected?['少走一点','换一家餐厅','加个酒吧']:day===1?['雨林团前后吃什么','按天气推荐','晚餐和酒吧']:['按天气推荐','老城慢逛','咖啡和小店','晚餐和酒吧']
 return `<div class="scene" id="scene">${scene()}</div><div class="calendar">${calendar}</div>${flightPanel(day)}
 <section class="daily">
 <div class="day-strip"><h1>${selected?'调整路线':'今天想去哪儿？'}</h1>
 <div class="weather">${icon('sun')}<select id="region" aria-label="天气地区" onchange="setRegion(this.value)">${Object.entries(regions).map(([key,label])=>`<option value="${key}" ${choiceRegion[day]===key?'selected':''}>${label}</option>`).join('')}</select><div id="forecast">查询中…</div></div></div>
 ${day===1?`<details class="tour"><summary>${art(12)}<span>雨林探索团 <time>10:30–16:30</time></span><b>已订</b></summary><p>上车时间和地点以订单为准。参考集合点为 DoubleTree by Hilton San Juan（${address(places[78])}）。带防滑鞋、泳衣、毛巾和干衣。</p></details>`:day===0?'<div class="arrival">23:25 落地，取行李后直接回住处。</div>':''}
 <div id="private-route"></div>
 ${messages()}
 <form id="planner" onsubmit="event.preventDefault();planLocal(this.elements.request.value)">
 <textarea name="request" rows="2" maxlength="500" aria-label="输入你的行程想法" placeholder="${day===7?'比如，我们今天几点起飞？':day===0?'比如，今晚几点落地？':selected?'比如，去掉第二站，再加一家酒吧':day===1?'比如，雨林回来想吃海鲜，步行就能到':'比如，想在老城喝咖啡，逛两家小店'}" oninput="drafts[day]=this.value">${esc(drafts[day])}</textarea>
 <div class="send-row"><button class="mode" type="button" disabled onclick="assistantMode.toggle()">本地规划</button>${voiceButton()}
 <button type="submit" aria-label="发送" ${pending[day]?'disabled':''}>${pending[day]?'…':'<svg width="23" height="23" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M12 20V4m-7 7 7-7 7 7"/></svg>'}</button></div></form>
 <div class="suggest">${suggestions.map(s=>`<button onclick="planLocal(this.textContent)">${s}</button>`).join('')}</div>
 <div id="planning-status" role="status">${pending[day]?'正在查天气和地点…':''}</div>
 ${editPanel()}
 </section>`
}
function mountTrip(){
 try{sessionStorage.setItem('pr-selected',JSON.stringify({day,date:new Date(Date.now()-4*3600000).toISOString().slice(0,10)}))}catch{}
 if(window.privateRoute)window.privateRoute(day)
 mountVoice($('planner'))
 flightAccess.paint()
 displayWeather()
 const thread=$('messages')
 if(thread)thread.scrollTop=thread.scrollHeight
 const textarea=$('planner').elements.request
 textarea.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229&&matchMedia('(pointer:fine)').matches){
      e.preventDefault();planLocal(textarea.value)
    }
 })
}
function refreshRoute(){
 cancelLocal(day)
 choiceRegion[day]=book[day].region||choiceRegion[day]
 render()
}
function cancelLocal(i){pending[i]=null}
async function planLocal(input){
 stopVoice()
 const i=day,text=input.trim()
 if(!text){$('planner').elements.request.focus();return}
 if(flightAccess.privateText(text)){hint('请在航班卡片查看预订码，勿将它写进对话。');return}
 if(pending[i])return
 const token=pending[i]={}
 const state=book[i]
 const region=regionFrom(text,i)
 choiceRegion[i]=region
 state.region=region
 $('region').value=region
 $('planning-status').textContent='正在查天气和地点…'
 $('planner').querySelector('button[type=submit]').disabled=true
 try{
  const weather=await getTripWeather(days[i].date,region)
  if(token!==pending[i])return
  const onlyWeather=/天气如何|天气怎么样|天气预报|会下雨吗|气温多少|下不下雨|风大吗|^天气[？?]?$/.test(text)&&!/推荐|行程|规划|安排/.test(text)
  const prompt=text==='按天气推荐'&&region!=='juan'&&i!==1?regions[region]+text:text
  const inputData={text:prompt,day:i,weather,history:state.history,current:stops(i),places:indexed,saved}
  const online=assistantMode.active()&&!onlyWeather
  if(online&&day===i&&page==='itinerary')$('planning-status').textContent='OpenAI 正在整理路线…'
  const result=online?await assistantMode.plan(inputData):null
  if(token!==pending[i])return
  const {reply,routes}=result||(onlyWeather?{reply:weather.available?weather.summary:'请查看当地气象局的最新消息。',routes:[]}:localPlan(inputData))
  const next=sanitizeRoutes(routes)
  remember(i)
  const previous=state.history.length
  const comment=result?'OpenAI · '+reply:(online?'本轮使用本地规划。':'')+(weather.available?`${regions[region]}${weather.label.replace(' · ',' ')}。`:'暂无当地预报。')+reply
  state.history=[...state.history,{role:'user',content:text},{role:'assistant',content:comment}].slice(-20)
  if(next.length){
    const edit=previous&&state.routes.length>1&&next.length===1&&/加|移除|换一家|去掉|删|不要|少走|缩短|保留|倒序/.test(text)
    if(edit)state.routes[state.active]=next[0]
    else{state.routes=next;state.active=0}
  }
  drafts[i]='';persist()
  if(page==='itinerary'&&day===i){
    refreshRoute()
    const target=$('messages')||$('planner')
    window.scrollBy({top:target.getBoundingClientRect().top-25,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})
  }
 }catch{
   if(page==='itinerary'&&day===i){
     $('planning-status').textContent='这次没有规划成功，请重试或手动添加地点。'
     $('planner').querySelector('button[type=submit]').disabled=false
   }
 }finally{if(token===pending[i])pending[i]=null}
}
function tripPage(){
 const list=stops().map(id=>places[id]),link=routeURL(list)
 const content=list.length?`<div class="layout trip-layout">
  <div class="board" id="mapBoard"><div id="atlas" aria-label="当日路线地图"></div>
  <div class="strip"><span id="route-summary"></span><div><button aria-pressed="${!street}" onclick="change('street',0)">插画</button><button aria-pressed="${street}" onclick="change('street',1)">街道</button></div></div>
  ${link?`<a class="go-route" href="${link}" ${external}>${list.length>1?'在 Google Maps 查看路线':'在 Google Maps 查看位置'} ${icon('external')}</a>`:''}</div>
  ${deck(list)}</div>`:''
 $('main').innerHTML=itinerary()+content
 mountTrip()
 if(list.length)draw(list,null,list,true)
}
