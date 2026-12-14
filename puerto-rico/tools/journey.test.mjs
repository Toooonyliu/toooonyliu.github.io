import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import test from 'node:test'

const source=['places.js','journey-data.js','journey.js','flights.js'].map(file=>
  readFileSync(new URL('../'+file,import.meta.url),'utf8')
).join('\n')
const {regionsToExplore,dayIdeas,optionFor,areaIDs,shownIDs,guideFilters,places,
       flightPanel,dayLinks,questionsFor,journeyAdvice,venueTag,palette}=runInNewContext(
  source+'\n;({regionsToExplore,dayIdeas,optionFor,areaIDs,shownIDs,guideFilters,places,flightPanel,dayLinks,questionsFor,journeyAdvice,venueTag,palette})',
  {readStore:(_key,fallback)=>fallback,paperSky:()=>'',icon:()=>'',day:2,wantsRouteProposal:()=>false}
)

test('Outdated arrival is hidden, Delta and the two returns are on the right dates',()=>{
  for(const i of [0,2,3,4,5,6])assert.equal(flightPanel(i),'')
  const arrival=flightPanel(1)
  for(const text of ['Delta','13:54 抵达','PIT 06:10','DTW 07:12','DTW 08:30','SJU 13:54','DL 3857','DL 1913','date=15'])
    assert.ok(arrival.includes(text),text)
  assert.doesNotMatch(arrival,/WN|23:25|data-refs/)
  assert.match(flightPanel(7),/12:36.*\n?.*13:02/s)
  assert.equal(optionFor(0),undefined)
  assert.equal(optionFor(7),undefined)
  assert.deepEqual(Array.from(dayIdeas.slice(1,7)),['ocean','culebra','old','vieques','santurce','lagoon'])
  assert.match(regionsToExplore.rain.intro,/改期待回复/)
})

function contains(shape,{lat,lng}){
  return shape.reduce((inside,[a,b],i)=>{
    const [c,d]=shape[(i+1)%shape.length]
    const crosses=(b>lng)!==(d>lng)&&lat<a+(c-a)*(lng-b)/(d-b)
    return crosses?!inside:inside
  },false)
}

for(const [key,r] of Object.entries(regionsToExplore)){
  test(key+' has colored zones, mapped pins and independently filterable cards',()=>{
    const all=areaIDs(r)
    assert.equal(new Set(all).size,all.length)
    assert.ok(r.zones.length>=2&&r.zones.length<=palette.length)
    assert.ok(r.title&&r.area&&r.tip)
    for(const link of r.links||[])assert.equal(new URL(dayLinks[link][1]).protocol,'https:')
    for(const [i,{name,ids,shape}] of r.zones.entries()){
      assert.ok(name&&ids.length&&shape.length>=3)
      for(const id of ids){
        const p=places[id]
        assert.equal(p.id,id)
        assert.ok(p.name&&p.note&&p.area&&p.tags.length,p.name)
        assert.ok(contains(shape,p),name+' · '+p.name)
      }
      assert.deepEqual(shownIDs(r,{zone:i,filter:0}),ids)
    }
    const filtered=guideFilters.slice(1).flatMap((_,i)=>shownIDs(r,{zone:-1,filter:i+1}))
    assert.deepEqual([...filtered].sort(),[...all].sort())
  })
}

test('Culebra restaurants and beaches can be explored without a proposed order',()=>{
  const c=optionFor(2)
  assert.equal(c,regionsToExplore.culebra)
  assert.ok(shownIDs(c,{zone:1,filter:1}).includes(83))
  assert.match(places[83].note,/椰蓉虾/)
  assert.ok(shownIDs(c,{zone:0,filter:2}).includes(32))
  assert.match(venueTag(places[30]),/周三休息/)
  for(const q of questionsFor(2).slice(0,2)){
    const result=journeyAdvice(c,q)
    assert.ok(result.reply)
    assert.equal(result.routes.length,0)
  }
  assert.match(journeyAdvice(c,'附近吃什么').reply,/Mamacita/)
  assert.doesNotMatch(journeyAdvice(c,'附近吃什么').reply,/Zaco/)
})
