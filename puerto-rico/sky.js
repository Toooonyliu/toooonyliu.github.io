'use strict'
function paperSky(i){
 return `<span class="sky-art" aria-hidden="true" data-sky="${i}" style="background-position:${i%3*50}% ${Math.floor(i/3)*50}%"></span>`
}
function skyFor(w){
 const night=w.period==='夜间'
 const condition=w.condition
 const main=condition==='雷雨'?4:condition?.includes('雨')?3:condition==='有雾'?7:condition==='阴天'?2:
   condition==='多云'?(night?2:1):condition==='晴'?(night?6:0):5
 return `<span class="sky-picture">${paperSky(main)}${w.windy&&main!==5?paperSky(5):''}</span>`
}
let weatherRequest=0
function cityWeather(){
 const node=document.getElementById('city-sky')
 const date=days[day].date
 const serial=++weatherRequest
 if(node.dataset.date!==date){
   node.innerHTML='<span class="city-reading">圣胡安<small>天气</small></span>'
   node.dataset.date=date
 }
 node.hidden=false
 getTripWeather(date,'juan').then(w=>{
   if(serial!==weatherRequest||days[day].date!==date)return
   const temp=w.available?w.temperature+'°C':'天气'
   node.innerHTML=(w.available?skyFor(w):'')+'<span class="city-reading"><b>'+temp+'</b><small>圣胡安</small></span>'
   node.setAttribute('aria-label','12 月 '+(day+14)+' 日圣胡安，'+w.label+'，查看各地预报')
 })
}
function openWeather(){
 modal('<h2 id="detail-title">12/'+(14+day)+' · 各地天气</h2>'+weatherStrip())
 displayWeather()
}
function weatherStrip(){
 const options=Object.entries(regions)
 return `<div class="skies" aria-label="四地天气">
   <div class="sky-regions" role="group" aria-label="选择天气地区">
    ${options.map(([k,name])=>`<button data-weather="${k}" aria-pressed="${choiceRegion[day]===k}" onclick="setRegion('${k}')"><span class="sky-name">${name}</span><span class="sky-value" aria-busy="true"><span class="sky-loading">···</span></span></button>`).join('')}
   </div>
   <div id="forecast" aria-live="polite">正在查天气…</div>
 </div>`
}
const weatherPanels=new WeakMap()
function showForecast(panel){
 if(!panel||!dialog.open)return
 const region=choiceRegion[day]
 const target=panel.querySelector('#forecast')
 const w=weatherPanels.get(panel)?.[region]
 for(const b of panel.querySelectorAll('[data-weather]'))b.setAttribute('aria-pressed',b.dataset.weather===region)
 if(!w){target.textContent='正在查天气…';return}
 const name=regions[region]
 const data=w.available?`${name} · ${w.period}　降雨 ${w.probability}%　风速 ${w.speed} km/h`:name+' · '+w.label
 target.innerHTML=`<b>${esc(data)}</b>
   <div>${esc(w.summary.split('。').slice(1).join('。')||(!w.available?w.summary:''))} <a href="${esc(w.source)}" ${external}>${esc(w.updated||'当地预报')} ↗</a></div>`
}
function displayWeather(){
 const panel=document.querySelector('.skies')
 if(!panel)return
 const date=days[day].date
 const store={}
 weatherPanels.set(panel,store)
 Object.keys(regions).forEach(async key=>{
   const w=await getTripWeather(date,key)
   if(!panel.isConnected||weatherPanels.get(panel)!==store)return
   store[key]=w
   const value=panel.querySelector(`[data-weather="${key}"] .sky-value`)
   value.setAttribute('aria-busy','false')
   const label=w.condition==='气温'?(w.windy?'有风':'气温'):w.condition
   value.innerHTML=w.available?`${skyFor(w)}<span class="sky-text"><strong>${w.temperature}°C</strong><small>${esc(label)}${w.windy&&!/风/.test(label)?' · 有风':''}</small></span>`:
    `<span class="sky-offline">${w.label==='日期已过'?'已过':'暂无预报'}</span>`
   if(key===choiceRegion[day])showForecast(panel)
 })
}
function setRegion(value){
 if(!regions[value])return
 choiceRegion[day]=value
 book[day].region=value
 persist()
 showForecast(document.querySelector('.skies'))
}
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden){
   cityWeather()
   if(dialog.open&&document.querySelector('.skies'))displayWeather()
 }
})
