import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import test from 'node:test'

const source=['places.js','journey-data.js','reviews.js','deck.js','journey.js','flights.js'].map(file=>
  readFileSync(new URL('../'+file,import.meta.url),'utf8')
).join('\n')
const {regionsToExplore,dayIdeas,optionFor,areaIDs,shownIDs,guideFilters,places,
       flightPanel,dayLinks,tourBanner,questionsFor,journeyAdvice,venueTag,palette,reviewNotes,deckFor,deckEdits,deckName}=runInNewContext(
  source+'\n;({regionsToExplore,dayIdeas,optionFor,areaIDs,shownIDs,guideFilters,places,flightPanel,dayLinks,tourBanner,questionsFor,journeyAdvice,venueTag,palette,reviewNotes,deckFor,deckEdits,deckName})',
  {readStore:(_key,fallback)=>fallback,paperSky:()=>'',art:()=>'',icon:()=>'',day:2,wantsRouteProposal:()=>false}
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
  assert.deepEqual(Array.from(dayIdeas.slice(1,7)),['ocean','rain','old','vieques','santurce','lagoon'])
  assert.match(regionsToExplore.rain.intro,/12\/16 已订/)
})

test('The booked waterfall outing has a distinct meetup time and a prior-day reminder',()=>{
  for(const i of [0,3,4,5,6,7])assert.equal(tourBanner(i),'')
  assert.match(tourBanner(1),/12\/16 雨林团已订 · 10:15 前集合/)
  const card=tourBanner(2)
  for(const text of ['已预订','3 人 · 含接送','10:15 前','SuperMax Condado 入口','10:30–16:30'])
    assert.ok(card.includes(text),text)
  assert.deepEqual([...questionsFor(2)],['几点集合','打车定位','需要带什么'])
  assert.equal(optionFor(2),regionsToExplore.rain)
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
    assert.ok(r.title&&r.area&&r.tip&&r.overview)
    for(const link of r.links||[])assert.equal(new URL(dayLinks[link][1]).protocol,'https:')
    for(const [i,{name,ids,shape}] of r.zones.entries()){
      assert.ok(name&&ids.length&&shape.length>=3)
      const z=r.zones[i]
      assert.ok(z.why&&z.mode&&z.feature)
      if(z.walk)assert.ok(z.walk.length===2&&z.walk.every(id=>z.ids.includes(id)))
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
  const c=regionsToExplore.culebra
  assert.ok(shownIDs(c,{zone:1,filter:1}).includes(83))
  assert.match(places[83].note,/椰蓉虾/)
  assert.ok(shownIDs(c,{zone:0,filter:2}).includes(32))
  assert.match(venueTag(places[30]),/周三休息/)
  for(const q of ['推荐哪些区域','怎么去码头']){
    const result=journeyAdvice(c,q)
    assert.ok(result.reply)
    assert.equal(result.routes.length,0)
  }
  assert.match(journeyAdvice(c,'附近吃什么').reply,/Mamacita/)
  assert.doesNotMatch(journeyAdvice(c,'附近吃什么').reply,/Zaco/)
})

test('Every recommended card has a distinct sourced review or attributed local experience',()=>{
  const guideIDs=new Set(Object.values(regionsToExplore).flatMap(areaIDs))
  const seen=new Set()
  for(const id of guideIDs){
    const note=reviewNotes[id]
    assert.ok(note?.text?.length>10,places[id].name)
    assert.ok(!seen.has(note.url))
    seen.add(note.url)
    const url=new URL(note.url)
    assert.equal(url.protocol,'https:')
    if(id===79)assert.equal(url.host,'los-pinos-cafe-calle-loiza.placejoys.com')
    else {
      assert.ok(note.author&&note.date)
      assert.equal(url.host,'www.google.com')
      assert.ok(url.pathname.startsWith('/maps/reviews/'))
    }
  }
  for(const id of [11,14,17,33,36,37,38,39,45])assert.ok(reviewNotes[id].subject)
})

test('Hiding and reordering cards survives filtering and stays scoped to a day and region',()=>{
  const r=regionsToExplore.culebra
  const view={dayIndex:2,key:'culebra',zone:-1,filter:0}
  const key=deckName(view)
  try{
    deckEdits[key]={order:[83,32,32,500,2],hidden:[31,38,500]}
    const deck=deckFor(r,view)
    assert.deepEqual([...deck.hidden],[31,38])
    assert.deepEqual([...shownIDs(r,view)].slice(0,3),[83,32,35])
    assert.deepEqual([...shownIDs(r,{...view,zone:0,filter:2})],[32,35])
    assert.deepEqual(shownIDs(r,{...view,dayIndex:4}),areaIDs(r))
    assert.deepEqual(shownIDs(regionsToExplore.ocean,{...view,key:'ocean'}),areaIDs(regionsToExplore.ocean))
    deckEdits[key].hidden=areaIDs(r)
    assert.equal(shownIDs(r,view).length,0)
  }finally{delete deckEdits[key]}
})
