'use strict'
// Only an authenticated ciphertext ships with the website. The group key is kept
// out of the repo, links to third parties, browser storage, and trip history.
const flightAccess=(()=>{
  const sealed='v9maOm1QPV_U7XwDgdS9c9cB7xHh2VhZdCvA54K39_mkMJtPDjdLFN20A8UKCizvB4ZvyqSQdFX5ngal70cBQBKZSBcH_DmsPzTtwVn2ZKffg07xKitTS8VDplnR5W16-IVEx_njI5wfCwrDWMzSABwphXmPSV_xwCnCiA'
  const decode=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
  const token=location.hash.match(/^#crew=([A-Za-z0-9_-]+)$/)?.[1]
  if(token)try{history.replaceState(null,'',location.pathname+location.search)}catch{}
  const homeCipher='cchLJnnN3xerW17t3nrqODftg-dFfQtKNNtIdURuGpv7gk0-CkCUrfoC2UrsF56LecnjsKjcD-R_yrlBS-Esr2TLx6UF-TFPOHl2YxbU-f8onvqRA5nAs8JeA2BYMqJYk_iRcZyOgZh85pVTinjrBRARlXA-4WldVdFzdZiDtkOl1ofxh3q0WkYEEcXgm3ZR'
  let values=null,credential='',request=0,home=null
  // The replacement Delta itinerary has no confirmed booking references here.
  const fields={outbound:[['Tony','outbound'],['Bobby','outboundBobby']],outboundDavid:[['David','outboundDavid']]}
  const access={initial:!!token,paint,controls,home:()=>home,unlocked:()=>!!values,
    privateText:text=>!!values&&(Object.values(values).some(s=>text.toUpperCase().includes(s))||text.toLowerCase().includes(home?.address.toLowerCase())),
    async session(){
      if(!values||!credential)return null
      const data=new TextEncoder().encode('planner-v1:'+credential)
      return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),n=>n.toString(16).padStart(2,'0')).join('')
    }}
  async function unlock(input){
    const serial=++request
    try{
      const keytext=input.trim().replace(/=+$/,'')
      if(!/^[A-Za-z0-9_-]{43}$/.test(keytext))throw new Error()
      const payload=decode(sealed)
      const key=await crypto.subtle.importKey('raw',decode(keytext),'AES-GCM',false,['decrypt'])
      const decrypted=await crypto.subtle.decrypt({name:'AES-GCM',iv:payload.slice(0,12)},key,payload.slice(12))
      const second=decode(homeCipher)
      const secret=await crypto.subtle.decrypt({name:'AES-GCM',iv:second.slice(0,12)},key,second.slice(12))
      if(request!==serial)return
      home=JSON.parse(new TextDecoder().decode(secret))
      values=JSON.parse(new TextDecoder().decode(decrypted));credential=keytext
      onChange()
    }catch{
      if(serial===request){
        const node=document.querySelector('#access-home input,#crew-access input')
        if(node){node.setCustomValidity('请检查同行口令');node.reportValidity();node.oninput=()=>node.setCustomValidity('')}
        else hint('未能解锁。请检查同行口令或使用安全浏览器。')
      }
    }
  }
  function onChange(){
    paint()
    if(dialog.open&&document.getElementById('access-home'))homeInfo()
    window.dispatchEvent(new Event('trip-home-changed'))
  }
  function lock(){request++;values=null;credential='';home=null;onChange()}
  function fill(id){
    const text=prompt('填入 Bobby 本航程的 6 位预订码。仅在本次打开期间显示。')?.trim().toUpperCase()
    if(!text||!values)return
    if(!/^[A-Z0-9]{6}$/.test(text)){hint('请输入 6 位字母或数字');return}
    values[id]=text
    paint()
  }
  async function copy(id){
    if(!values?.[id])return
    try{await navigator.clipboard.writeText(values[id]);hint('已复制预订码')}
    catch{hint('请长按预订码复制')}
  }
  function paint(){
    assistantMode.setMode()
    const box=document.getElementById('crew-access')
    if(!box)return
    access.initial=false
    for(const area of document.querySelectorAll('[data-refs]')){
      area.replaceChildren()
      if(!values)continue
      for(const [name,id] of fields[area.dataset.refs]||[]){
        const item=document.createElement('div')
        const code=document.createElement('code')
        const button=document.createElement('button')
        code.textContent=values[id]||'—'
        button.textContent=values[id]?'复制':'补填'
        button.onclick=()=>values?.[id]?copy(id):fill(id)
        item.append(name+' · 预订码',code,button)
        area.append(item)
      }
    }
    controls(box,box.hasAttribute('data-home'))
  }
  function controls(box,forHome){
    box.innerHTML=values?
      `<button class="lock">${icon('lock')} 隐藏并上锁</button><span>仅同行人可见 · 请勿公开转发</span>`:
      `<button class="lock">${icon('lock')} ${forHome?'解锁民宿位置':'查看预订码'}</button><span>需同行口令</span>`
    box.querySelector('button').onclick=values?lock:()=>{
      box.innerHTML='<input aria-label="同行口令" placeholder="输入同行口令" autocomplete="off" type="password"><button class="lock">解锁</button><button>取消</button>'
      const input=box.querySelector('input')
      box.querySelector('button').onclick=()=>unlock(input.value)
      box.lastElementChild.onclick=()=>controls(box,forHome)
      input.onkeydown=e=>{if(e.key==='Enter')unlock(input.value)}
      input.focus()
    }
  }
  if(token)window.addEventListener('DOMContentLoaded',()=>unlock(token),{once:true})
  window.addEventListener('hashchange',()=>{
    const key=location.hash.match(/^#crew=([A-Za-z0-9_-]+)$/)?.[1]
    if(!key)return
    try{history.replaceState(null,'',location.pathname+location.search)}catch{}
    unlock(key)
  })
  window.addEventListener('pagehide',lock)
  return access
})()
