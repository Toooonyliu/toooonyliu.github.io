'use strict'
// Asking a question never writes to the route deck. Only accepting this comparison does.
const proposals = new Map()
const fingerprint=i=>JSON.stringify([book[i].routes,book[i].active])
function proposed(i=day){
 const item=proposals.get(i)
 return item&&item.version===fingerprint(i)?item:null
}
function prepareProposal(i,routes,comment,text){
 proposals.delete(i)
 const next=sanitizeRoutes(routes)
 if(!next.length)return
 const hasChange=next.some(r=>r.ids.join()!==stops(i).join())
 if(!hasChange)return
 const edit=book[i].routes.length>0&&next.length===1&&/加|移除|换一家|去掉|删|不要|少走|缩短|保留|倒序/.test(text)
 proposals.set(i,{routes:next,comment,edit,version:fingerprint(i)})
}
function reviewPlan(){
 const data=proposed()
 if(!data||dialog.open)return
 const old=stops()
 const routeNames=ids=>ids.map(id=>esc(places[id].name)).join(' → ')
 const preview=data.routes.map(({title,ids},index)=>`<label class="proposal-choice">
   <input type="radio" name="candidate" value="${index}" ${index===0?'checked':''}>
   ${art(places[ids[0]].art)}
   <span><strong>${esc(title)}</strong><small>${ids.length===1&&places[ids[0]].late?esc(['约 700 米 · 三明治和家常菜','约 850 米 · 水和即食餐','约 1 公里 · 先问厨房'][ids[0]-79]):routeNames(ids)}</small></span>
 </label>`).join('')
 modal(`<section class="proposal">
 <h2 id="detail-title">12/${day+14} · ${old.length?'调整当天路线？':'把建议放到地图上？'}</h2>
 <p>${esc(data.comment)}</p>
 ${old.length?`<div class="before">当前路线　${routeNames(old)}</div>`:''}
 <div class="proposal-list">${preview}</div>
 <div class="proposal-note">${data.routes.length>1?'地图显示选中路线，其余方案可以切换。':old.length?'接受后可撤销。':'接受后显示地图和地点卡片。'}</div>
 <div class="proposal-actions"><button class="action" onclick="dialog.close()">${old.length?'保留原路线':'暂不添加'}</button><button class="action primary" id="accept-route">接受调整</button></div>
 </section>`)
 const i=day
 $('accept-route').onclick=()=>{
  if(i!==day||proposed()!==data||page!=='itinerary'){dialog.close();return}
  const active=+dialog.querySelector('input[name=candidate]:checked').value
  remember()
  const state=book[day]
  if(data.edit)state.routes[state.active]=data.routes[0]
  else{state.routes=data.routes;state.active=active}
  proposals.delete(day)
  persist()
  dialog.close()
  refreshRoute()
  const target=$('route-switch')||$('mapBoard')
  if(target)target.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})
 }
}
function showNightStops(){
 const routes=[79,80,81].map(id=>({title:places[id].name,ids:[id]}))
 prepareProposal(day,routes,'落地后选一家就好。热食首选 Los Pinos，想买水和即食餐可选 SuperMax。','')
 reviewPlan()
}
