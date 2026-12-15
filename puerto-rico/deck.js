'use strict'
// Recommendations are a per-date, per-area view. Routes and favorites have their own stores.
const deckKey='pr-guide-decks-v1'
const storedDecks=readStore(deckKey,{})
const deckEdits=storedDecks&&typeof storedDecks==='object'&&!Array.isArray(storedDecks)?storedDecks:{}
const deckName=view=>view.dayIndex+'-'+view.key
function deckFor(r,view){
 const saved=deckEdits[deckName(view)]||{}
 const all=areaIDs(r)
 const existing=ids=>Array.isArray(ids)?ids.filter(id=>all.includes(id)):[]
 return {order:[...new Set([...existing(saved.order),...all])],hidden:new Set(existing(saved.hidden))}
}
function visibleDeck(r,view){
 const {order,hidden}=deckFor(r,view)
 return order.filter(id=>!hidden.has(id))
}
function applyDeck(view,values){
 deckEdits[deckName(view)]={order:values.order,hidden:[...values.hidden]}
 saveStore(deckKey,deckEdits)
 if(values.hidden.has(view.focus))view.focus=null
 if(view===guideViews[day]&&$('journey'))updateJourney(true)
}
function hideCard(id){
 const view=guideViews[day],r=optionFor(),key=view.key
 if(!r||!areaIDs(r).includes(id))return
 const deck=deckFor(r,view)
 deck.hidden.add(id)
 if(dialog.open)dialog.close()
 applyDeck(view,deck)
 hint(stops().includes(id)?'卡片已隐藏，已选路线保留':'已从当天推荐移除',()=>{
   if(view!==guideViews[day]||key!==view.key)return
   const current=deckFor(r,view)
   current.hidden.delete(id)
   applyDeck(view,current)
 })
}
function editCards(){
 const view=guideViews[day],r=optionFor()
 const draft=deckFor(r,view)
 modal(`<section class="deck-editor">
 <h2 id="detail-title">编辑卡片 · 12/${day+14}</h2>
 <p>${r.title}的卡片和图钉同步显示。隐藏只影响这一天的推荐，已选路线和收藏保留。</p>
 <div class="deck-items"></div>
 <div class="deck-confirm"><button data-reset>恢复默认</button><button class="action primary" data-done>完成</button></div></section>`)
 const list=dialog.querySelector('.deck-items')
 function refresh(){
   const items=draft.order.filter(id=>!draft.hidden.has(id))
   const slot=(id,i)=>{
     const p=places[id],hidden=draft.hidden.has(id),name=esc(shortTitle(p))
     return `<div class="deck-row" data-id="${id}">${guideImage(p)}<span>${name}</span>
     ${hidden?'':`<button data-shift="-1" aria-label="上移 ${name}" ${i?'':'disabled'}>${icon('next')}</button>
       <button data-shift="1" aria-label="下移 ${name}" ${i===items.length-1?'disabled':''}>${icon('next')}</button>`}
     <button data-toggle aria-label="${hidden?'恢复':'隐藏'} ${name}">${hidden?'恢复':'隐藏'}</button></div>`
   }
   list.innerHTML=items.map(slot).join('')+
    (draft.hidden.size?`<h3>已隐藏 · ${draft.hidden.size}</h3>`+[...draft.hidden].map(slot).join(''):'')
 }
 list.onclick=e=>{
   const b=e.target.closest('button')
   if(!b)return
   const row=b.closest('.deck-row'),id=Number(row.dataset.id)
   if(b.hasAttribute('data-toggle')){
     if(draft.hidden.has(id))draft.hidden.delete(id)
     else draft.hidden.add(id)
   }else{
     const pos=draft.order.indexOf(id),delta=Number(b.dataset.shift)
     let next=pos+delta
     while(draft.hidden.has(draft.order[next]))next+=delta
     if(next<0||next>=draft.order.length)return
     ;[draft.order[pos],draft.order[next]]=[draft.order[next],draft.order[pos]]
   }
   refresh()
   if(b.dataset.shift){
     const moved=list.querySelector(`[data-id="${id}"]`)
     moved.querySelector(`[data-shift="${b.dataset.shift}"]:enabled, [data-toggle]`).focus({preventScroll:true})
     moved.scrollIntoView({block:'nearest'})
   }
 }
 dialog.querySelector('[data-reset]').onclick=()=>{
   draft.order=areaIDs(r);draft.hidden.clear();refresh();list.scrollTop=0
 }
 dialog.querySelector('[data-done]').onclick=()=>{
   dialog.close()
   applyDeck(view,draft)
 }
 refresh()
}

function areaLegend(r,v){
 const z=r.zones[v.zone]
 return `<button class="zone-reason" onclick="explainArea()" aria-haspopup="dialog">
   <span>${z?z.feature+' · '+z.mode:r.overview}</span>
   <b>分区说明 ${icon('next')}</b></button>`
}
function zoneWalk(zone){
 if(!zone.walk||typeof walkData==='undefined')return ''
 const pair=zone.walk.map(id=>places[id])
 let detail
 routeSketch.plan(pair,{status:text=>detail=text})
 if(!detail?.startsWith('步行约'))return ''
 return `<small>${pair.map(p=>esc(shortTitle(p))).join(' ↔ ')}<br>${detail}</small>`
}
function explainArea(){
 const r=optionFor()
 let hasWalk=false
 const rows=r.zones.map((z,i)=>{
  const walk=zoneWalk(z)
  if(walk)hasWalk=true
  return `<button class="zone-row" style="--tint:${palette[i]}" onclick="dialog.close();browseZone(${i},true)">
   <b><i></i>${z.name}<em>${z.mode}</em>${icon('next')}</b>
   <span>${z.why}</span>${walk}</button>`
 }).join('')
 modal(`<h2 id="detail-title">${r.title} · 分区说明</h2>
 <p>沿街道、海岸和出入口划分相邻地点，再按看点和交通方式细分。色块只标大致范围，同色地点之间也可能需要乘车。</p>
 <div class="zone-rows">${rows}</div>
 ${hasWalk?'<p class="walk-method">示例步行时间按 OpenStreetMap 路网和每分钟 75 米估算，不含停留和等候。</p>':''}`)
}


function reviewBlurb(p){
 if(p.custom)return ''
 const note=reviewNotes[p.id]
 if(!note)return `<a class="review-lookup" href="${esc(mapsURL(p))}" ${external}>去 Google 地图查看评价 ${icon('external')}</a>`
 const direct=note.url.startsWith('https://www.google.com/maps/reviews/')
 const byline=[note.author,note.date].filter(Boolean).join(' · ')
 return `<aside class="review-blurb">
   <a href="${esc(note.url)}" ${external}>
    <b>${note.subject?'Google 相关点评':'Google 点评'} · 中文意译</b><span>${direct?'原评':'转载页'} ${icon('external')}</span>
   </a>
   ${note.subject?`<small>${esc(note.subject)}</small>`:''}
   <div>${esc(note.text)}</div>
   <small>${esc(byline||'转载页未列署名与日期')}</small>
 </aside>`
}
