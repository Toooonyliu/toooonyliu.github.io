import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import planner from '../local-plan.js'

const places=runInNewContext(readFileSync(new URL('../places.js',import.meta.url),'utf8')+'\n;places')
const ask=(text,day=1,overrides={})=>planner.localPlan({places,text,day,...overrides})

test('Dec 15 Delta itinerary uses local segment times and protects old booking',()=>{
  for (const question of ['航班时间','几点到','去程什么时候落地','去程几点飞']) {
    const {reply,routes}=ask(question)
    assert.match(reply,/15 日.*Delta.*06:10.*PIT.*07:12.*DTW.*08:30.*13:54.*SJU/)
    assert.deepEqual(routes,[])
  }
  assert.match(ask('去程航班号').reply,/DL3857.*DL1913/)
  assert.match(ask('转机多久').reply,/1 小时 18 分钟/)
  assert.match(ask('旧航班取消了吗',0).reply,/15 日/)
  assert.match(ask('14号几点飞',0).reply,/退票/)
  assert.match(ask('机场到住处多久').reply,/10–20 分钟/)
  assert.match(ask('返程时间',7).reply,/12:36.*13:02/)
  assert.match(ask('David 几点走',7).reply,/13:02/)
})

test('Confirmed El Yunque experience overrides old scheduling messages',()=>{
  for(const day of [1,2,4,6]){
    const {reply,routes}=ask('雨林改期了吗',day,{history:[{role:'assistant',content:'雨林团待改期'}]})
    assert.match(reply,/16 日.*El Yunque.*已订.*3 人.*10:30–16:30.*Alejandro/)
    assert.deepEqual(routes,[])
  }
  assert.match(ask('明天的行程',1).reply,/10:30–16:30/)
  assert.match(ask('今天的行程',2).reply,/10:30–16:30/)
  assert.match(ask('雨林团叫什么',2).reply,/Explore El Yunque's waterfalls with transportation/)
  assert.match(ask('几点回来',2).reply,/16:30.*下车点/)
  assert.match(ask('16 号返程时间',1).reply,/16:30.*路况/)
  assert.match(ask('雨林要穿什么').reply,/包头防滑鞋.*不能穿洞洞鞋、拖鞋或凉鞋.*毛巾.*水和零食.*行李箱/)
  assert.match(ask('包午餐吗',2).reply,/徒步后自费午餐/)
  assert.match(ask('车会来民宿接我们吗',2).reply,/SuperMax Condado.*不到酒店或民宿接人/)
  assert.match(ask('雨林下雨怎么办',2).reply,/水位.*Alejandro/)
  assert.match(ask('雨林团结束后吃什么',2).reply,/Bebo|Manolín/)
  assert.match(ask('去哪买防滑鞋').reply,/Humberto Vidal.*Walmart/)
  assert.match(ask('下午去哪玩').reply,/Ocean Park/)
})

test('The guide meets the group at the supermarket, not a hotel or a park entrance',()=>{
  for(const [question,day] of [['明天几点出发',1],['几点集合',2],['雨林团从哪上车',3],['打车定位',2],['含接送吗',2]]){
    const result=planner.rainforestAnswer(question,day)
    assert.match(result.reply,/10:30.*10:15.*SuperMax Condado.*114 Av. José de Diego.*1475 Av. Wilson.*00907/)
    assert.deepEqual(result.routes,[])
  }
  assert.deepEqual(ask('帮我规划雨林路线',2).routes[0].ids,[80])
  assert.deepEqual(ask('帮我规划明天路线',1).routes[0].ids,[80])
  for(const q of ['航班时间','21 号几点走','营业时间','SuperMax 开到几点','机场怎么去','几点到圣胡安','海牛几点集合','老城行程','明天的天气','晚餐吃什么','C 岛在哪上船']){
    assert.equal(planner.rainforestAnswer(q,2),null,q)
  }
})

test('A Culebra day trip is an alternative, not part of the booked day',()=>{
  const clash=ask('明天还可以去 C 岛吗',1)
  assert.match(clash.reply,/雨林团.*另选一天/)
  assert.deepEqual(clash.routes,[])
  assert.match(ask('帮我规划 C 岛路线',2).reply,/另选一天/)
  assert.doesNotMatch(ask('帮我规划 C 岛路线',5).reply,/另选一天/)
})

test('Questions show details without changing or proposing a route',()=>{
  const saved=[79]
  const dinner=ask('今晚附近吃什么',1,{current:saved,history:[{role:'user',content:'半夜有吃的吗'}]})
  assert.match(dinner.reply,/La Cueva del Mar.*Bebo/)
  assert.deepEqual(dinner.routes,[])
  assert.deepEqual(saved,[79])
  assert.match(ask('去哪里吃夜宵').reply,/Los Pinos/)
  assert.match(ask('C 岛有哪些区域',2).reply,/Flamenco.*Dewey/)
  assert.match(ask('C 岛码头附近吃什么',2).reply,/Mamacita/)
  assert.match(ask('V 岛可以去哪',4).reply,/Sun Bay/)
  for(const q of ['老城有哪些地方','帮我推荐餐厅','C 岛海滩','帮我推荐附近餐厅，不要规划路线','我自己来规划路线，C 岛有什么建议']) {
    assert.deepEqual(ask(q,2).routes,[],q)
  }
})

test('Explicit planning and editing still create optional proposals',()=>{
  const c=ask('请帮我规划 C 岛路线',2)
  assert.ok(c.routes.length)
  assert.ok(c.routes.every(r=>r.ids.every(id=>places[id].island===2)))
  const current=[18,64]
  const result=ask('加个酒吧',1,{current})
  assert.deepEqual(result.routes[0].ids,[18,64,58])
  assert.deepEqual(current,[18,64])
  assert.deepEqual(ask('帮我安排一条路线',0).routes,[])
})
