'use strict'
// The public site never receives an OpenAI credential.
const assistantMode=(()=>{
 const endpoint=''
 let enabled=false
 const usable=()=>endpoint.startsWith('https://')&&location.protocol==='https:'&&flightAccess.unlocked()
 function setMode(){
  const node=document.querySelector('.mode')
  if(!node)return
  if(!usable())enabled=false
  node.textContent=enabled?'OpenAI · 切换本地':'本地规划'
  if(usable()&&!enabled)node.textContent+=' · 开启 AI'
  node.disabled=!usable()
  node.setAttribute('aria-pressed',String(enabled))
 }
 function toggle(){
   if(!usable())return
   if(!enabled&&!confirm('开启后，你发送的文字、当天最近几轮对话、地点编号和天气会交给 OpenAI 规划，按 API 用量计费。请勿输入预订码或住址。'))return
   enabled=!enabled;setMode()
 }
 async function plan(input){
   if(!enabled||!usable())return null
   const {text,day,weather,history,current,saved}=input
   const messages=history.slice(-6)
   const requestText=[text,...messages.map(m=>m.content)].join(' ')
   if(flightAccess.privateText(requestText)||current.some(id=>id>=guideSize))return null
   const token=await flightAccess.session()
   if(!token||!enabled||!usable())return null
   const ctrl=new AbortController()
   const timer=setTimeout(()=>ctrl.abort(),36000)
   try{
    const response=await fetch(endpoint+'/plan',{method:'POST',redirect:'error',credentials:'omit',signal:ctrl.signal,
      headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
      body:JSON.stringify({text,day,history:messages,current,saved:saved.filter(id=>id<guideSize),weather:weather.available?weather.label+' '+weather.summary:'暂无预报'})})
    if(!response.ok)return null
    const result=await response.json()
    if(!result?.reply||typeof result.reply!=='string'||!Array.isArray(result.routes))return null
    return {reply:result.reply.slice(0,620),routes:sanitizeRoutes(result.routes)}
   }catch{return null}
   finally{clearTimeout(timer)}
 }
 return {setMode,toggle,plan,active:()=>enabled&&usable()}
})()
