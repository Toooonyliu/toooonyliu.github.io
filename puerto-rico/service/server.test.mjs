import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash,randomBytes} from 'node:crypto'
import {createPlanner} from './server.mjs'
test('Pending credentials, group access and constrained plans',async t=>{
 const run=async app=>{
   await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve))
   t.after(()=>app.close())
   return 'http://127.0.0.1:'+app.address().port
 }
 const idle=await run(createPlanner({env:{}}))
 assert.deepEqual(await fetch(idle+'/health').then(r=>r.json()),{ready:false})
 assert.equal((await fetch(idle+'/plan',{method:'POST'})).status,503)
 const secret=randomBytes(32).toString('hex')
 const env={TRIP_ACCESS_SHA256:createHash('sha256').update(secret).digest('hex'),OPENAI_API_KEY:'test-only'}
 let count=0
 const request=async(url,opts)=>{
   assert.equal(url,'https://api.openai.com/v1/responses')
   const body=JSON.parse(opts.body)
   assert.equal(body.store,false)
   assert.match(body.instructions,/DL3857.*06:10.*07:12.*DL1913.*08:30.*13:54/)
   assert.match(body.instructions,/16 日.*El Yunque.*已订.*10:30–16:30.*Alejandro/)
   assert.match(body.instructions,/10:15.*SuperMax Condado.*1475 Av. Wilson.*集合点是 80/)
   assert.match(body.instructions,/16 日白天保留给雨林.*C 岛.*改天备选/)
   assert.doesNotMatch(body.instructions,/雨林团.*待改期|改期待向导/)

   assert.equal(body.text.format.type,'json_schema')
   assert.equal(JSON.parse(body.input).pnr,undefined)
   assert.ok(!opts.body.includes(secret))
   count++
   return Response.json({output:[{content:[{type:'output_text',text:JSON.stringify({
     reply:'留出打车时间。',routes:[{title:'近处',ids:[63,6,6,18,666,-1]},{title:'跨岛',ids:[24,33]}]
   })}]}]})
 }
 const root=await run(createPlanner({env,request}))
 const post=(day,token=secret,origin='https://toooonyliu.github.io',text='帮我规划一条路线')=>fetch(root+'/plan',{method:'POST',
   headers:{Authorization:'Bearer '+token,Origin:origin,'Content-Type':'application/json'},
   body:JSON.stringify({text,day,pnr:'omit'})})
 assert.equal((await post(1,'bad')).status,401)
 assert.equal((await post(1,secret,'https://example.com')).status,403)
 assert.equal((await post(8)).status,400)
 assert.equal(count,0)
 assert.deepEqual((await (await post(1)).json()).routes,[{title:'近处',ids:[63,6,18]}])
 assert.deepEqual((await (await post(7)).json()).routes,[{title:'近处',ids:[63]}])
 assert.deepEqual((await (await post(0)).json()).routes,[])
 assert.deepEqual((await (await post(1,secret,undefined,'今晚附近吃什么')).json()).routes,[])
 assert.equal(count,4)
})
