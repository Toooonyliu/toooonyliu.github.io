'use strict'
// Private edits stay on this device. Bundled POIs retain their original, stable IDs.
const esc = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const guideSize=places.length
const keys={pins:'pr-pins-v1',plans:'pr-days-v1'}
function readStore(key,fallback){
  try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}
}
let hintTimer
function hint(label,undo){
 const node=document.getElementById('toast')
 if(!node)return
 clearTimeout(hintTimer)
 node.hidden=false;node.textContent=label
 if(undo){
   const action=document.createElement('button')
   action.textContent='撤销'
   action.onclick=()=>{node.hidden=true;undo()}
   node.append(action)
 }
 hintTimer=setTimeout(()=>{node.hidden=true},undo?5500:2800)
}
function saveStore(key,value){
 try{localStorage.setItem(key,JSON.stringify(value))}
 catch{hint('浏览器存储不可用，本次改动仅保留到刷新前。')}
}
function makePin(row){
 const {name,lat,lng,layer}=row||{}
 if(!Number.isFinite(lat)||!Number.isFinite(lng)||lat<17.8||lat>18.6||lng< -67.55||lng> -65.15)return
 if(typeof name!=='string'||!name.trim()||![0,1,2,3,4,5,6].includes(layer))return
 const island=lng> -65.37&&lat>18.25?2:lng> -65.59&&lat<18.20?1:0
 const area=island===2?'Culebra':island===1?'Vieques':lat>=18.46&&lng> -66.13&&lng< -66.105?'Old San Juan':'Puerto Rico'
 // Restrict free-form data used by the existing map tooltip and POI sheet.
 const safe=s=>String(s||'').replace(/[<>&"']/g,c=>({'<':'＜','>':'＞','&':'＆','"':'”',"'":'’'}[c])).trim().slice(0,90)
 return {id:places.length,custom:true,island,area,lat,lng,name:safe(name),address:safe(row.address),layer,
  art:[4,13,1,18,3,24,22][layer],tags:['自建地点'],note:safe(row.note)||'地图位置由你标记。'}
}
const pinData=readStore(keys.pins,[])
const storedPins=Array.isArray(pinData)?pinData.filter(p=>makePin(p)):[]
const storedBook=readStore(keys.plans,[])
let favorites=readStore('prSaved',[])
if(!Array.isArray(favorites))favorites=[]
// A guide update can add POIs before the first custom pin. Keep each user's references intact.
if(storedPins.some((p,i)=>Number.isInteger(p.id)&&p.id!==guideSize+i)){
 const mapping=new Map(storedPins.map((p,i)=>[p.id,guideSize+i]).filter(([id])=>Number.isInteger(id)&&id>=79))
 const remap=id=>mapping.get(id)??id
 if(Array.isArray(storedBook))for(const entry of storedBook){
   if(Array.isArray(entry?.routes))for(const r of entry.routes)if(Array.isArray(r?.ids))r.ids=r.ids.map(remap)
 }
 favorites=favorites.map(remap)
 saveStore('prSaved',favorites)
 saveStore(keys.plans,storedBook)
 saveStore(keys.pins,storedPins.map((p,i)=>({...p,id:i+guideSize})))
}
for(const p of storedPins)places.push(makePin(p))
const validPlace=id=>Number.isInteger(id)&&!!places[id]&&!places[id].archived
function sanitizeRoutes(routes){
 return (Array.isArray(routes)?routes:[]).slice(0,5).map((r,i)=>({
   title:String(r?.title||('路线 '+(i+1))).slice(0,30),
   ids:[...new Set((Array.isArray(r?.ids)?r.ids:[]).filter(validPlace))].slice(0,8)
 })).filter(r=>r.ids.length)
}
const book=Array.from({length:8},(_,i)=>{
 const data=storedBook?.[i]||{}
 const routes=sanitizeRoutes(data.routes)
 return {routes,region:data.region,active:Number.isInteger(data.active)&&routes[data.active]?data.active:0,
  history:(Array.isArray(data.history)?data.history:[]).slice(-20).filter(x=>x&&['user','assistant'].includes(x.role)&&typeof x.content==='string').map(x=>({role:x.role,content:x.content.slice(0,800)}))}
})
const past=book.map(()=>[])
const persist=()=>saveStore(keys.plans,book)
const routeOf=(i=day)=>book[i].routes[book[i].active]
const stops=(i=day)=>routeOf(i)?.ids||[]
function remember(i=day){
 past[i].push(JSON.stringify(book[i]))
 if(past[i].length>24)past[i].shift()
}
function changeRoute(index){
 book[day].active=index;persist();refreshRoute()
}
function editRoute(action,n){
 proposals.delete(day)
 const state=book[day], ids=stops()
 if(action==='undo'){
   if(!past[day].length)return
   book[day]=JSON.parse(past[day].pop())
 }else{
   remember()
   if(action==='clear'){state.routes=[];state.active=0;state.history=[]}
   if(action==='drop'){
     ids.splice(n,1)
     if(!ids.length){state.routes.splice(state.active,1);state.active=Math.max(0,state.active-1)}
   }
   if(action==='up'||action==='down'){
     const to=n+(action==='up'?-1:1)
     if(to<0||to>=ids.length)return
     ;[ids[n],ids[to]]=[ids[to],ids[n]]
   }
 }
 persist()
 refreshRoute()
}
function addStop(id,other=false){
 proposals.delete(day)
 if(!validPlace(id))return
 cancelLocal(day)
 const state=book[day]
 if(!other&&stops().includes(id))return
 if(!other&&stops().length>=8)return
 remember()
 if(other||!routeOf()){
   if(state.routes.length===5){past[day].pop();return}
   state.active=state.routes.push({title:'自选路线'+(state.routes.length?' '+(state.routes.length+1):''),ids:[]})-1
 }
 stops().push(id)
 persist()
 dialog.close()
 if(page==='itinerary')refreshRoute()
 else hint(`已加入 12/${14+day} · ${places[id].name}`)
}
function stopButton(id){
 const added=stops().includes(id)
 if(added&&page==='itinerary')return `<button class="action" onclick="dialog.close();editRoute('drop',${stops().indexOf(id)})">移出这条路线</button>`
 return `<button class="action" ${added||stops().length>=8?'disabled':''} onclick="addStop(${id})">${added?'已加入':stops().length>=8?'路线已满':'＋ 加入'} 12/${day+14}</button>`
}
function editPanel(){
 const {routes,active,history}=book[day]
 return `<div class="edit-toolbar">
   <button class="add-stop" onclick="pickStop()">＋ 添加地点</button>
   ${routes.length&&routes.length<5?'<button onclick="pickStop(true)">另建路线</button>':''}
   ${past[day].length?'<button onclick="editRoute(\'undo\')">撤销</button>':''}
   ${routes.length||history.length?'<button class="clear-plan" onclick="confirmReset()">重新开始</button>':''}
 </div>
 ${routes.length?`<section id="route-switch" aria-label="备选路线">${routes.map((r,i)=>`<button aria-pressed="${i===active}" onclick="changeRoute(${i})"><b>${'ABCDE'[i]}</b>${esc(r.title)}<small>${r.ids.length} 站</small></button>`).join('')}</section>`:''}`
}
function confirmReset(){
 modal(`<h2 id="detail-title">清空 12/${day+14} 的计划？</h2><p>移除这一天的路线和对话。航班信息、收藏和其他日期都会保留。</p>
 <div class="sheet-actions"><button class="action" onclick="dialog.close()">取消</button>
 <button class="action primary" onclick="dialog.close();editRoute('clear')">清空当天</button></div>`)
}
function deck(list){
 return `<section id="stop-deck" aria-label="路线地点">
 ${list.map((p,i)=>`<article class="row stop-card" data-id="${p.id}"><div class="item">
 <button class="open" onclick="details(${p.id})"><span class="stop-icon">${art(p.art)}<i>${i+1}</i></span>
 <span class="copy"><b>${esc(p.name)}</b><small>${p.area} · ${layers[p.layer]}${p.score?' · ★ '+p.score.toFixed(1):''}</small>${tags(p)}</span></button>
 <div class="links">${address(p)}</div></div>
 <div class="move-stop">
 <button title="移除" aria-label="移除 ${esc(p.name)}" onclick="editRoute('drop',${i})">${icon('close')}</button>
 <button title="上移" aria-label="上移 ${esc(p.name)}" ${i?'':'disabled'} onclick="editRoute('up',${i})">${icon('next')}</button>
 <button title="下移" aria-label="下移 ${esc(p.name)}" ${i===list.length-1?'disabled':''} onclick="editRoute('down',${i})">${icon('next')}</button></div></article>`).join('')}
 <button class="action full-add" onclick="pickStop()" ${list.length>=8?'disabled':''}>${list.length>=8?'此路线已有 8 站':'＋ 添加下一站'}</button></section>`
}
function pickStop(other=false){
 if(!other&&stops().length>=8){hint('每条路线最多 8 站，试试另建路线。');return}
 modal(`<h2 id="detail-title">${other?'另建路线':'添加地点'} · 12/${day+14}</h2>
 <div class="pick-search"><input id="find-stop" type="search" placeholder="搜索店名、特色、街区" aria-label="搜索地点">
 <select id="pick-layer" aria-label="筛选类型"><option value="-1">全部</option><option value="-2">收藏</option>${layers.map((x,i)=>`<option value="${i}">${x}</option>`).join('')}</select></div>
 <button class="new-pin" onclick="customStop(${other})">＋ 自建地点，在地图上标记</button>
 <div id="choices"></div>`)
 function matches(){
   const query=clean($('find-stop').value),cat=+$('pick-layer').value
   const current=other?[]:stops(), last=places[current.at(-1)]
   function score(p){return (p.custom?-3:0)+(saved.includes(p.id)?-2:0)+(last?Math.hypot(last.lat-p.lat,last.lng-p.lng):0)}
   const found=indexed.filter(p=>(cat===-1||p.layer===cat||cat===-2&&saved.includes(p.id))&&clean([p.name,p.address,p.area,...p.tags,p.note,layers[p.layer],islands[p.island],p.area==='Old San Juan'?'老城':''].join(' ')).includes(query)).sort((a,b)=>score(a)-score(b))
   $('choices').innerHTML=found.map(p=>`<button class="choice" onclick="addStop(${p.id},${other})" ${current.includes(p.id)?'disabled':''}>
   ${art(p.art)}<span>${esc(p.name)}<small>${p.area} · ${p.tags.slice(0,2).join(' · ')}</small></span><b>${current.includes(p.id)?'已加入':'＋'}</b></button>`).join('')||'<p>没有匹配项，可以自建地点。</p>'
 }
 $('find-stop').oninput=matches;$('pick-layer').onchange=matches;matches()
}

function customStop(other){
 modal(`<h2 id="detail-title">自建地点</h2><form id="custom-stop">
 <div class="pick-search"><input aria-label="地点名" id="pin-name" required maxlength="60" placeholder="店名或地点名">
 <select id="pin-layer" aria-label="地点类别">${layers.map((x,i)=>`<option value="${i}">${x}</option>`).join('')}</select></div>
 <input id="pin-address" aria-label="街道地址" placeholder="街道地址（选填）" maxlength="90">
 <input id="pin-note" aria-label="备注" placeholder="推荐菜或备注（选填）" maxlength="90">
 <div class="pin-areas">${areas.map((label,i)=>`<button type="button" data-center="${i}">${label}</button>`).join('')}</div>
 <div id="pin-map" aria-label="点选位置"></div>
 <p id="pin-status">点一下地图标记位置，图钉可以拖动。</p>
 <div class="sheet-actions"><button class="action" type="button" id="cancel-create">返回</button><button class="action primary" id="pin-accept" disabled>保存并加入</button></div></form>`)
 $('cancel-create').onclick=()=>pickStop(other)
 withAtlas($('pin-map'),()=>mountPinMap(other))
}
function mountPinMap(other){
 const centers=[[18.4658,-66.1168,16],[18.452,-66.063,15],[18.23,-66.4,8],[18.122,-65.439,12],[18.31,-65.302,13]]
 const map=L.map('pin-map',{zoomAnimation:false,maxZoom:19,minZoom:7,attributionControl:false,maxBounds:[[17.68,-67.8],[18.8,-64.91]]})
 const prev=places[stops().at(-1)]
 map.setView(prev?[prev.lat,prev.lng]:centers[1].slice(0,2),15)
 streetAtlas(map,[])
 houseLeaflet(map,true)
 L.control.attribution({prefix:false}).addAttribution('© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>').addTo(map)
 let marker
 const cleanUp=()=>{map.stop().remove();dialog.removeEventListener('close',cleanUp)}
 dialog.addEventListener('close',cleanUp)
 $('cancel-create').onclick=()=>{cleanUp();pickStop(other)}
 const update=()=>{
   const {lat,lng}=marker.getLatLng()
   $('pin-status').textContent='图钉位置 · '+lat.toFixed(5)+' / '+lng.toFixed(5)
   $('pin-accept').disabled=false
 }
 map.on('click',({latlng})=>{
   if(!marker)marker=L.marker(latlng,{draggable:true,icon:L.divIcon({className:'manual-pin',iconSize:[24,24]})}).addTo(map).on('dragend',update)
   marker.setLatLng(latlng);update()
 })
 document.querySelectorAll('[data-center]').forEach(btn=>btn.onclick=()=>{
   const [lat,lng,z]=centers[+btn.dataset.center]
   map.setView([lat,lng],z,{animate:false})
   if(marker){marker.remove();marker=null;$('pin-accept').disabled=true;$('pin-status').textContent='点一下地图标记位置。'}
 })
 $('custom-stop').onsubmit=e=>{
   e.preventDefault()
   if(!marker)return
   const p=makePin({name:$('pin-name').value,layer:+$('pin-layer').value,address:$('pin-address').value,note:$('pin-note').value,...marker.getLatLng()})
   if(!p){$('pin-status').textContent='请输入名称，并在波多黎各境内标记。';return}
   places.push(p);indexed.push(p)
   saveStore(keys.pins,places.slice(guideSize))
   addStop(p.id,other)
 }
}
