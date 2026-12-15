'use strict'
// Site-local planner, date-aware, uses the same data as the editorial guide.
const days=Array.from({length:8},(_,i)=>({
  date:'2026-12-'+(14+i), area:['Puerto Rico','Ocean Park','El Yunque','Viejo San Juan','Vieques','Santurce','Condado','Puerto Rico'][i],
  quote:['¡Bienvenidos!','先去海边？','带防滑鞋！','要不要喝咖啡？','要去看海吗？','晚上一起吃？','找找海牛！','一路顺风！'][i]
}))
function tripDay(){
  const requested=new URLSearchParams(location.search).get('day')
  if(/^(1[4-9]|2[01])$/.test(requested))return Math.max(1,Number(requested)-14)
  const now=new Date(Date.now()-4*3600000).toISOString().slice(0,10)
  try{
    const last=JSON.parse(sessionStorage.getItem('pr-selected'))
    if(last?.date===now&&Number.isInteger(last.day)&&last.day>0&&days[last.day])return last.day
  }catch{}
  const i=days.findIndex(d=>d.date===now)
  return Math.max(1,i)
}
const openRoutes=days.map(()=>false)
const regions={juan:'圣胡安',rain:'雨林',vieques:'V 岛',culebra:'C 岛'}
const choiceRegion=days.map((_,i)=>regions[book[i].region]?book[i].region:'juan')
const drafts=days.map(()=>'')
const pending=days.map(()=>null)
function regionFrom(text,i){
 if(/维岛|维埃克斯|v\s*岛|vieques/i.test(text))return 'vieques'
 if(/库莱布拉|库雷布拉|c\s*岛|culebra/i.test(text))return 'culebra'
 if(/雨林|yunque/i.test(text))return 'rain'
 if(/市区|圣胡安|主岛|老城|住处|loiza|ocean park|潟湖/i.test(text))return 'juan'
 if(i===2&&optionFor(i)===regionsToExplore.rain&&/天气|气温|下雨|风大/.test(text))return 'rain'
 return choiceRegion[i]
}
function messages(){
 const state=book[day]
 if(!state.history.length)return ''
 return `<div id="messages" role="log" aria-label="当天对话">${state.history.map(m=>`<div class="bubble ${m.role}">${esc(m.content)}</div>`).join('')}</div>`
}
function itinerary(){
 const calendar=days.map((_,i)=>i===0?'':`<button class="date" aria-pressed="${i===day}" onclick="change('day',${i})"><small>周${'一二三四五六日一'[i]}</small><strong>12/${i+14}</strong></button>`).join('')
 const selected=!!stops().length
 const suggestions=day===7?['返程时间','天气怎么样']:selected?['少走一点','换一家餐厅','加个酒吧']:questionsFor(day)
 return `<div class="scene" id="scene">${scene()}</div><div class="calendar">${calendar}</div>${flightPanel(day)}${journeyCard()}
 ${manualPanel()}
 <section class="daily">
 <div class="day-strip"><h1>${selected?'调整路线':day===7?'返程问题':'想问点什么？'}</h1>
 </div>
 <div id="private-route"></div>
 ${messages()}
 ${proposed()?'<button class="review-again" onclick="reviewPlan()">查看路线建议 ↗</button>':''}
 <form id="planner" onsubmit="event.preventDefault();planLocal(this.elements.request.value)">
 <textarea name="request" rows="2" maxlength="500" aria-label="输入你的行程想法" placeholder="${day===7?'比如，我们今天几点起飞？':selected?'比如，去掉第二站，再加一家酒吧':'比如，'+suggestions[0]+'？'}" oninput="drafts[day]=this.value">${esc(drafts[day])}</textarea>
 <div class="send-row"><button class="mode" type="button" disabled onclick="assistantMode.toggle()">本地规划</button>${voiceButton()}
 <button type="submit" aria-label="发送" ${pending[day]?'disabled':''}>${pending[day]?'…':'<svg width="23" height="23" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M12 20V4m-7 7 7-7 7 7"/></svg>'}</button></div></form>
 <div class="suggest">${suggestions.map(s=>`<button onclick="planLocal(this.textContent)">${s}</button>`).join('')}</div>
 <div id="planning-status" role="status">${pending[day]?'正在查天气和地点…':''}</div>
 </section>`
}
function mountTrip(){
 try{sessionStorage.setItem('pr-selected',JSON.stringify({day,date:new Date(Date.now()-4*3600000).toISOString().slice(0,10)}))}catch{}
 if(window.privateRoute)window.privateRoute(day)
 mountJourney()
 mountVoice($('planner'))
 flightAccess.paint()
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
 const guide=optionFor(i)
 const region=regionFrom(text,i)
 choiceRegion[i]=region
 state.region=region
 showForecast(document.querySelector('.skies'))
 $('planning-status').textContent='正在查天气和地点…'
 $('planner').querySelector('button[type=submit]').disabled=true
 try{
  const offline=rainforestAnswer(text,i,state.history)||(!assistantMode.active()&&journeyAdvice(guide,text))
  const weather=offline?null:await getTripWeather(days[i].date,region)
  if(token!==pending[i])return
  const onlyWeather=/天气如何|天气怎么样|天气预报|会下雨吗|气温多少|下不下雨|风大吗|^天气[？?]?$/.test(text)&&!/推荐|行程|规划|安排/.test(text)
  const prompt=text==='按天气推荐'&&region!=='juan'?regions[region]+text:text
  const inputData={text:prompt,day:i,weather,history:state.history,current:stops(i),places:indexed,saved}
  const online=!offline&&assistantMode.active()&&!onlyWeather
  if(online&&day===i&&page==='itinerary')$('planning-status').textContent='OpenAI 正在整理路线…'
  const result=online?await assistantMode.plan(inputData):null
  if(token!==pending[i])return
  const {reply,routes}=result||(onlyWeather?{reply:weather.available?weather.label+'。'+weather.summary:'暂无预报，请查看当地气象局的最新消息。',routes:[]}:offline||journeyAdvice(guide,text)||localPlan(inputData))
  const comment=result?'OpenAI · '+reply:(online?'本轮使用本地资料。':'')+reply
  state.history=[...state.history,{role:'user',content:text},{role:'assistant',content:comment}].slice(-20)
  prepareProposal(i,wantsRouteProposal(text)?routes:[],comment,text)
  drafts[i]='';persist()
  if(page==='itinerary'&&day===i){
    refreshRoute()
    if(proposed(i)&&!dialog.open){reviewPlan();return}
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
function routeBoard(list){
 const link=routeURL(list)
 const content=list.length?`<div class="layout trip-layout">
  <div class="board" id="mapBoard"><div id="atlas" aria-label="当日路线地图"></div>
  <div class="strip"><span id="route-summary"></span><div><button aria-pressed="${!street}" onclick="change('street',0)">插画</button><button aria-pressed="${street}" onclick="change('street',1)">街道</button></div></div>
  ${link?`<a class="go-route" href="${link}" ${external}>${list.length>1?'在 Google Maps 查看路线':'在 Google Maps 查看位置'} ${icon('external')}</a>`:''}</div>
  ${deck(list)}</div>`:''
 return content
}
function manualPanel(){
 const list=stops().map(id=>places[id])
 return `<section id="my-plan" ${day!==7&&!openRoutes[day]?'hidden':''}>
   <div class="plan-heading"><h2>我的路线 · ${list.length} 站</h2>
   ${day!==7?'<button class="back-areas" onclick="closeMyPlan()">返回区域地图</button>':''}</div>
   ${!list.length?'<p class="empty-plan">从地点卡片加入想去的地方，或自己标记地点。可以随时调整顺序。</p>':''}
   ${editPanel()}${routeBoard(list)}
  </section>`
}
function tripPage(){
 const list=stops().map(id=>places[id])
 $('main').innerHTML=itinerary()
 mountTrip()
 if(list.length&&!$('my-plan').hidden)draw(list,null,list,true)
}
