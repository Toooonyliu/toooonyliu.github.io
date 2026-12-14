import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import test from 'node:test'

const source=['places.js','journey-data.js','journey.js'].map(file=>
  readFileSync(new URL('../'+file,import.meta.url),'utf8')
).join('\n')
const {journeys,places,dayLinks,optionIndices,questionsFor,journeyAdvice,activityStops,thumbnail}=runInNewContext(
  source+'\n;({journeys,places,dayLinks,optionIndices,questionsFor,journeyAdvice,activityStops,thumbnail})',
  {readStore:(_key,fallback)=>fallback}
)

test('Arrival and departure have no sightseeing drafts',()=>{
  assert.deepEqual(Object.keys(journeys),['1','2','3','4','5','6'])
})
for(const [day,choices] of Object.entries(journeys)){
  choices.forEach((j,k)=>test(j.key+' has complete slides, stops and replies',()=>{
    optionIndices[day]=k
    function checkRoute(ids){
      assert.ok(ids.length && ids.length<=8)
      assert.equal(new Set(ids).size,ids.length)
      assert.equal(new Set(ids.map(id=>places[id].island)).size,1)
      for(const id of ids){
        assert.equal(places[id].id,id)
        assert.ok(!places[id].archived)
      }
    }
    checkRoute(j.ids)
    if(j.port)assert.equal(j.ids[0],j.port)
    assert.ok(j.slides.length>=3)
    const cards=activityStops[j.key]
    assert.equal(cards.length,j.slides.length)
    cards.forEach(([id,key,action,short],k)=>{
      const venue=places[id]
      assert.ok(venue.address && Number.isFinite(venue.lat) && Number.isFinite(venue.lng),j.key+' #'+k)
      assert.ok(action && short)
      assert.ok(j.ids.includes(id) || j.port && [36,86].includes(id))
      assert.doesNotMatch(thumbnail(key),/-[0-9]+%/)
    })
    for(const [tab,time,title,details,links] of j.slides){
      assert.ok(tab && time && title && details && links.length)
      for(const item of links){
        if(Array.isArray(item))checkRoute([item[0]])
        else assert.equal(new URL(dayLinks[item][1]).protocol,'https:')
      }
    }
    const prompts=questionsFor(day)
    assert.equal(prompts.length,3)
    for(const q of prompts){
      const result=journeyAdvice(j,q+'？')
      assert.ok(result?.reply,q)
      for(const route of result.routes)checkRoute(route.ids)
    }
    assert.equal(journeyAdvice(j,'去掉第二站'),null)
  }))
}
test('Island transfers and night tours stay distinct',()=>{
  const answer=(j,q)=>journeyAdvice(j,q).reply
  const [c]=journeys[2]
  const [v,night,mainland]=journeys[4]
  assert.match(answer(c,'C 岛三餐'),/SuperMax.*Mamacita.*Los Pinos/)
  assert.match(answer(c,'几点回船'),/16:30.*17:30/)
  assert.match(answer(v,'几点回船'),/15:30.*16:30/)
  assert.match(answer(night,'几点回船'),/21:30/)
  assert.match(answer(mainland,'几点回船'),/无需搭船/)
})

test('Rainforest excursion opens the correct store, pickup point, park and dinner',()=>{
  const cards=activityStops.rainforest
  assert.deepEqual(Array.from(cards,([id])=>id),[82,78,10,64])
  assert.ok(places[82].phone)
  assert.match(places[78].name,/DoubleTree/)
  assert.equal(places[10].approx,true)
  assert.match(places[64].name,/Cueva del Mar/)
})
