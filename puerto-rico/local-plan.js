// Offline fallback. Place IDs are the same stable IDs used by the map and favorites.
function localPlan({text = '', day = 0, weather = {}, history = [], current = [], places = [], saved = []}) {
  day = Number(day)
  const tour = day === 1
  const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[\s'’·.-]/g,'')
  const q = norm(text)
  const test = re => re.test(q)
  // Flight days have hard time limits. Never fall through to the sightseeing defaults.
  const answer = reply => ({reply,routes:[]})
  const arrival = '12 月 14 日三人同行，16:00 从 PIT 乘 WN3639，18:15 在 BWI 转 WN2250，23:25 抵达 SJU。'
  const west = 'Tony 和 Bobby 乘 AA3059，12:36 从 SJU 起飞，在 CLT 转乘 16:51 的 AA1740，18:59 到 SAN。'
  const east = 'David 乘 AA419，13:02 从 SJU 起飞，在 PHL 转乘 17:10 的 AA5017，18:38 到 PIT。'
  const outbound = test(/去程|抵达|落地|飞往圣胡安|飞到圣胡安|wn3639|wn2250/)
  const inbound = test(/返程|回程|回国|回家|回去的|回匹兹堡|回圣地亚哥|aa3059|aa1740|aa419|aa5017|12[月/]21|21[号日]/)
  const flight = test(/航班|航线|班机|机票|飞机|飞往|起飞|转机|飞哪|飞回|飞去|几点飞|几时飞|飞几点|落地|到达时间|flight|aa3059|aa1740|aa419|aa5017|wn3639|wn2250/)
  const localFlight = test(/离岛|[cv]岛|维岛|库莱布拉|vieques|culebra|cpx|vqs|sig/)
  const breakfast = test(/早餐|早饭|吃早|咖啡|kasalta|面包|吃什么/) && !test(/雨林|小店|晚餐|午饭|午餐|晚饭|老城|下午|晚上/)
  if ((flight || (inbound && test(/几点|出发|哪班|航程/)) || (outbound && test(/什么时候|几点/))) && !localFlight && !(day===7 && breakfast && !test(/航班号|几点|哪班/))) {
    if (!inbound && (outbound || day===0)) return answer(arrival + '取行李后直接去住处。')
    const first = test(/tony|antonio|托尼|bobby|roberto|博比|鲍比|clt|圣地亚哥|aa3059|aa1740/)
    const second = test(/david|大卫|戴维|phl|匹兹堡|aa419|aa5017/)
    return answer('12 月 21 日返程，' + (first===second ? west+east : first ? west : east))
  }
  if (day===0) return answer('23:25 才抵达 SJU，取完行李直接去住处休息。')
  if (day===7) {
    const rush = test(/赶时间|来不及|直接去|直奔|不吃|不要|取消|删除|去掉|删掉|没时间/)
    if (breakfast && !rush && places.some(p=>p.id===63 && !p.archived)) {
      return {reply:'按 12:36 的早班预留值机和安检时间。有空再去 Kasalta 打包，来不及就直接去 SJU。',routes:[{title:'可选早餐',ids:[63]}]}
    }
    return answer('今天上午只安排去 SJU。' + west + east)
  }
  const nearby = [43,63,6,64,58,61]
  const beforeAfter = [43,63,6,64,58]
  const closed = [[43,21,66],[4,5,66],[],[],[],[],[21]][day] || []
  const all = new Map(places.filter(p=>!p.archived && !closed.includes(p.id)).map(p=>[p.id,p]))
  const clean = ids => [...new Set(ids.map(Number))].filter(id=>all.has(id))
  const favorites = clean([...saved])
  const zone = id => {
    const p = all.get(id)
    if (p?.island) return p.island === 1 ? 'v' : 'c'
    if (id>=79 && p) {
      // Treat a personal pin as local only if it is close to a known stop.
      const neighbor=[...all.keys()].filter(i=>i<79 && !all.get(i).island).sort((a,b)=>distance(id,a)-distance(id,b))[0]
      if(distance(id,neighbor)<.012) return zone(neighbor)
    }
    if (p?.area === 'Old San Juan') return 'old'
    if (nearby.includes(id) || [18,5,78].includes(id)) return 'loiza'
    if ([4,21,45,62,66].includes(id)) return 'miramar'
    if ([7,17,46,59,60,65,69].includes(id)) return 'plaza'
    if ([10,50,51].includes(id)) return 'forest'
    return 'other'
  }
  const catalog = {
    old:[55,2,19,53,20,52,54,0,3,75,76,68,73,74,67,15,72,14,16,1,56,48,57],
    loiza:[43,63,61,18,6,64,58], plaza:[69,17,65,7,46,59,60], miramar:[21,62,45,4,66],
    c:[31,32,33,29,30,35,34], v:[27,26,22,23,28,25,24], forest:[50,51]
  }
  const role = id => {
    if ([2,43,55,63].includes(id)) return 'coffee'
    if ([1,4,6,7,22,23,29,30,56,64,65,66].includes(id)) return 'dinner'
    return ({0:'meal',3:'shop',5:'bar',6:'museum'})[all.get(id)?.layer] || 'sight'
  }
  const same = (a,b) => role(a)===role(b)
  const distance = (a,b) => {
    const x=all.get(a), y=all.get(b)
    return x && y ? Math.hypot(x.lat-y.lat,(x.lng-y.lng)*.95) : Infinity
  }
  const aliases = {0:'manolin',1:'princesa',2:'chocobar',4:'casitamiramar',5:'casitablanca',6:'bebo',15:'elmorro|莫罗堡',19:'laberinto',21:'madmi|设计馆',24:'mosquitobay',31:'tamarindo',32:'flamenco',45:'condadolagoon',48:'factoria',52:'mipequeno',53:'poetspassage',54:'spicy',55:'cuatrosombras',57:'elbatey',63:'卡萨尔塔',64:'cuevadelmar',67:'sancristobal',68:'美洲博物馆',69:'波多黎各美术馆',75:'航海馆'}
  const hits = []
  for (const p of all.values()) {
    const names = [p.name.split(/ · | \| /)[0],...(aliases[p.id]||'').split('|'),...(p.tags||[]).filter(s=>s.length>=4)]
    const index = Math.min(...names.map(norm).filter(Boolean).map(n=>q.indexOf(n)).filter(i=>i>=0))
    if (isFinite(index)) hits.push({id:p.id,index})
  }
  const named = hits.sort((a,b)=>a.index-b.index).map(h=>h.id)
  const edit = test(/换|改成|改为|替|去掉|拿掉|删除|删掉|不要|不去|不想|取消|加|再来|少走|精简|缩短|轻松点|近点|少点|保留|去除|移除|顺路|倒序|只留|少一|减少/)
  const previous = norm(history.filter(h=>h.role==='user' && norm(h.content)!==q).slice(-2).map(h=>h.content).join(' '))
  const less = test(/少走|少点|近点|轻松点|精简|别太累|缩短|少一|减少/) || (edit && /少走|少点|轻松点/.test(previous))
  const noBar = test(/不喝|不饮|不去酒吧|不要酒|不想喝|无酒精|去掉酒吧/) || (edit && !test(/加.*酒吧/) && /不喝|不要酒/.test(previous))
  const bad = weather?.available && (weather.rain || weather.windy)
  const wet = test(/雨天|下雨|有雨|躲雨|避雨|室内|不淋雨|暴雨/) || (bad && test(/天气|随便|推荐|安排/) && !test(/老城|晚餐|酒吧|海边|浮潜/))
  const allowed = id => all.has(id) && (!tour || beforeAfter.includes(id)||all.get(id).custom) && !(noBar && role(id)==='bar')
  const base = clean(current).filter(allowed)
  const limit = less ? 3 : edit ? 8 : 6
  const group = test(/聚餐|同学|多人|聚会|大桌/)
  const bar = !noBar && test(/酒吧|酒馆|夜生活|喝酒|鸡尾酒|喝一杯|喝两杯|barhop|bars?$|喝点|蹦迪/)
  const dinner = group || test(/晚饭|晚餐|晚上吃|晚点吃|晚膳/)
  const lunch = test(/午饭|午餐|正餐|餐厅|吃饭|吃点|本地菜|家常菜|吃什么/)
  const coffee = test(/咖啡|早餐|甜点|早午餐|早饭|面包|下午茶|coffee/)
  const shop = test(/小店|购物|买|逛店|书店|手作|古着|纪念品|首饰|商店/)
  const museum = test(/博物馆|美术馆|展览|设计馆|看展|历史|古堡|城堡|教堂/)
  const old = test(/老城|旧城|老圣胡安|旧圣胡安|oldsanjuan/)
  const local = test(/住处|酒店附近|民宿|住宿|loiza|oceanpark|住的地方/)
  const area = old?'old':local?'loiza':test(/miramar/)?'miramar':test(/santurce|placita/)?'plaza':null
  const from = area || zone(base[0])
  const routes = []
  function add(title,ids) {
    const stops=clean(ids).filter(allowed)
    const valid=stops.filter(id=>all.get(id).island===all.get(stops[0]).island).slice(0,limit)
    if(valid.length && routes.length<3 && !routes.some(r=>r.ids.join()===valid.join())) routes.push({title,ids:valid})
  }
  function done(reply) {
    if(!routes.length) {
      add('附近用餐',[6,64])
      if(!routes.length && !tour) add('其他选择',clean([...all.keys()]).slice(0,1))
      reply='没有找到完全符合的地点，先留一个可调整的备选。'
    }
    return {reply,routes}
  }
  if (tour && !edit && !named.length && !old && !test(/岛游|[cv]岛|海牛|海边/)) {
    if (test(/集合|上车|出发时间|几点|雨林怎么玩|雨林团内容|带什么/)) {
      add('早餐与回程晚餐',[63,6])
      return done('雨林团 10:30–16:30。集合点以订单为准，带防滑鞋、泳衣和干衣，出发前查向导通知。')
    }
    if(test(/海鲜|鱼肉|塔可|taco/)){
      add('回程吃海鲜',[64,...(bar?[58]:[])])
      return done('16:30 回来后沿 Calle Loíza 走到 La Cueva del Mar，试试鱼肉塔可。')
    }
    const morning = !dinner && !bar && !test(/只.*晚|回来|结束后/)
    const evening = !coffee || test(/前后|晚|回程/)
    add('面包店与家常菜',[...(morning?[63]:[]),...(evening?[6]:[]),...(bar?[58]:[])])
    add('咖啡与海鲜',[...(morning?[43]:[]),...(evening?[64]:[]),...(bar?[58]:[])])
    return done('10:30–16:30 留给已订的雨林团。早餐后留足集合时间，回来换身衣服再吃。')
  }
  if (tour && (named.some(id=>!allowed(id)) || old || test(/岛游|[cv]岛|海牛|海边/))) {
    add('雨林团前后',[63,6])
    return done('15 日已有雨林团，远一点的地方建议换天。今天留在住处附近吃。')
  }
  // Follow-up edits preserve the chosen stops and replace only the requested part.
  const remove = test(/去掉|拿掉|删除|删掉|不要|不去|不想去|取消|去除|移除|减掉/)
  const replace = test(/换|替|改成|改为|再来/)
  const append = test(/加|顺路|再去|补一/)
  const wanted = bar || test(/酒吧/)?'bar':shop?'shop':coffee?'coffee':museum?'museum':dinner?'dinner':lunch?'meal':null
  if (base.length && !(noBar && dinner && !named.length) && (remove || replace || append || noBar || test(/只留|倒序/)) && !test(/换成老城|换到老城|换.*岛|换.*海边|换.*雨天|换.*室内/)) {
    const index = q.match(/第([一二三四五六七八1-8])/)
    const pos = index ? ('一二三四五六七八'.indexOf(index[1])+1 || Number(index[1]))-1 : -1
    const target = named.find(id=>base.includes(id)) ?? base[pos] ?? (test(/最后/)?base.at(-1):undefined)
    const match = id => target!=null ? id===target : wanted==='meal'?all.get(id)?.layer===0:wanted ? role(id)===wanted : false
    let seq = base.slice()
    if (test(/倒序/)) seq.reverse()
    else if (test(/只留/)) seq=base.filter(id=>named.length?named.includes(id):match(id))
    else if (remove || noBar && !append && !replace) {
      seq=base.filter(id=>named.length?!named.includes(id):!match(id))
      if(!wanted && !named.length && !noBar && target==null) seq.pop()
      if(!seq.length && dinner) seq=clean(catalog[from]||[]).filter(id=>allowed(id) && role(id)==='dinner' && !base.includes(id)).slice(0,1)
      if(!seq.length) {
        add('附近备选',clean(catalog[from]||[]).filter(id=>allowed(id) && !match(id) && !base.includes(id)).slice(0,2))
        return done('去掉后没有站点了。还可以看看这几个备选。')
      }
    } else {
      const drop = replace ? target ?? base.find(match) ?? base.at(-1) : undefined
      const anchor = drop ?? base.at(-1)
      const district = area || zone(anchor)
      const fixed = named.find(id=>!base.includes(id))
      const options = clean(catalog[district]||[]).filter(id=>allowed(id) && !base.includes(id))
      const candidates = options.filter(id=>
        (!test(/博物馆/) || [68,75,76,21,69].includes(id)) &&
        (wanted==='meal' ? ['dinner','meal'].includes(role(id)) : wanted ? role(id)===wanted : drop==null || same(id,drop)))
      const extra = fixed ?? candidates.sort((a,b)=>distance(a,anchor)-distance(b,anchor))[0]
      if(extra==null || !allowed(extra)) {
        add('保留原路线',base)
        return done('同一区域没找到合适的新站，先保留原路线，试试换个街区。')
      }
      if(zone(extra)!==district || all.get(extra).island!==all.get(base[0]).island) {
        add('单独安排',[extra])
        return done('这处离原路线较远，建议单独安排。')
      }
      if(replace) seq[seq.indexOf(drop)] = extra
      else {
        if(seq.length>=limit){
          add('保留原路线',base)
          return done('已到站数上限。移除一站或另建路线，再加入新地点。')
        }
        if(role(extra)==='coffee') seq.unshift(extra)
        else seq.push(extra)
      }
    }
    add('调整后的路线',seq)
    return done('顺着这几站走，其他地方留到下次。')
  }
  if (named.length) {
    const district = zone(named[0])
    const ids=named.filter(id=>zone(id)===district)
    if (bar && !ids.some(id=>role(id)==='bar')) ids.push((catalog[district]||[]).find(id=>role(id)==='bar'))
    if (coffee && !ids.some(id=>role(id)==='coffee')) ids.unshift((catalog[district]||[]).find(id=>role(id)==='coffee'))
    add('按你选的地点',ids)
    return done(all.get(named[0]).id>=79 ? '已按你标记的位置安排。' : all.get(named[0]).note)
  }
  if(tour) {
    add('团前团后',base.length?base:[63,6])
    return done('雨林团时段已经保留，早晚在附近解决。')
  }
  if (test(/海鲜|塔可|taco|鱼肉|章鱼/)) {
    if(!old) add('鱼肉塔可',[64])
    if(!local && !old) add('章鱼与塔可',[7])
    if(old) add('老城晚餐备选',[1])
    return done(old?'老城这家适合聚餐，海鲜供应先问店里。':'想就近吃选鱼肉塔可，跟同学聚餐可以选烤章鱼。')
  }
  if (test(/收藏|喜欢的店/)) {
    const districts = [...new Set(favorites.map(zone))]
    for(const z of districts) {
      const ids=favorites.filter(id=>zone(id)===z)
      add(all.get(ids[0]).area, z==='other'?ids.slice(0,1):ids)
    }
    if(routes.length) return done('按街区拆开收藏，挑一组就好。')
    add('先逛这两家',[55,19])
    return done('还没有可用的收藏，可以从这两家开始。')
  }
  if (test(/海牛|潟湖|泻湖|condado/)) {
    add('Condado 潟湖',[45])
    return done(bad || wet?'风雨天先问向导，条件不适合就留在岸上。':'先问向导水质和能见度。海牛靠偶遇，留出距离，不追逐、不触摸。')
  }
  const v=test(/v岛|维岛|别克斯|vieques|荧光海/)
  const c=test(/c岛|库莱布拉|culebra/)
  if (v || c || test(/离岛|岛游|跳岛|环岛|自驾|去个岛/)) {
    if(!v || c) add('C 岛 · 白沙与小镇',wet||bad?[32,33,29]:[31,32,33,29])
    if(!c || v) add('V 岛 · 南岸',test(/荧光海/)?[27,22,24]:[26,27,22])
    return done(test(/荧光海/)?'夜游须找持牌团，先确认结束后能赶上回船和回城车。':'一天选一座岛。先确认往返、岛上取还车和海况，风浪大就跳过下水。')
  }
  if (wet || day===4 && bad && !area && !wanted) {
    if(!local && !dinner && !bar) add('老城室内慢逛',shop?[19,20,53]:[2,53,19,20])
    if(!old) add('住处附近',dinner||bar?[...(dinner?[6]:[]),...(bar?[58]:[])]:[43,61,64])
    if(old && (dinner||bar))add('老城晚餐',[...(dinner?[1]:[]),...(bar?[48]:[])])
    if(!local && !dinner && !bar && !shop) add('展厅与咖啡',[75,2,19])
    return done(weather?.available && weather.windy?'风较强，优先室内。若留在主岛，这几站可以慢慢走。':'把时间留给室内，雨小再换店。进馆前看当天开放时间。')
  }
  if (test(/海边|海滩|沙滩|浮潜|看海|日落/)) {
    add(old?'老城海边':'Ocean Park',old?[14,16,1]:[43,18,64])
    if(test(/浮潜/) && !bad) add('市区浮潜备选',[13])
    return done('先看当地离岸流警示和旗示，浪大只在岸上走。')
  }
  if (test(/雨林|elyunque/)) {
    add('雨林短停',[50,51])
    return done('15 日已有雨林团；另去请先确认道路开放与往返交通。')
  }
  if (less && !area && !wanted && base.length) {
    const ids=base.filter(id=>zone(id)===from)
    add('短路线',ids.filter(id=>distance(ids[0],id)<.006).slice(0,3))
    return done('缩到同一区域，少走几段路。')
  }
  if (bar || dinner) {
    const evening=(food,bars)=>[...(dinner?[food]:[]),...(bar?bars:[])]
    if(!area || area==='plaza') add('La Placita',evening(7,[59,60]))
    if(!area || old) add('老城夜晚',evening(1,[48,57]))
    if(!area || local) add('Calle Loíza',evening(64,[58]))
    if(area==='miramar') add('Miramar 晚餐',[4])
    return done(group?'先确认人数和大桌，散场叫车回去。':bar?'挑一个街区，喝完酒叫车回去。':'任选一家，出发前确认晚市。')
  }
  if (shop || coffee) {
    if(!local && area!=='miramar' && area!=='plaza') {
      add('老城 · 书与手作',[...(coffee?[55]:[]),...(shop?[19,53,20]:[])])
      add('老城 · 彩门与香料',[...(coffee?[2]:[]),...(shop?[52,54]:[])])
    }
    if(!old && area!=='miramar') add('Calle Loíza',[...(coffee?[43]:[]),...(shop?[61]:[])])
    if(!old && !local && shop && area!=='plaza') add('Miramar 首饰',[62])
    return done('选一个街区慢慢逛，店铺营业时间以当天为准。')
  }
  if (museum) {
    if(!local) add('老城两座堡垒',[67,15])
    add('艺术与设计',[69,21])
    if(!local) add('老城博物馆',[76,68])
    return done('先查开馆时间。两座堡垒可用同一张 24 小时票。')
  }
  if (lunch) {
    if(!local) add('老城午餐',[0])
    if(!old) add('Loíza 本地菜',[6])
    if(!local) add('拼盘分食',[3])
    return done('挑一家就够，三个人可以分着点。')
  }
  if (old) {
    add('老城 · 咖啡与城墙',[55,19,14,73,72,16])
    add('老城 · 堡垒与工艺',[67,2,20,52])
    return done('从一条街开始，沿途喜欢哪站就多留一会儿。')
  }
  if (local || area==='plaza' || area==='miramar') {
    add('街区轻松逛',local?[43,61,64]:area==='plaza'?[69,7,59]:[21,62,4])
    return done('集中在这一片，留足吃饭时间。')
  }
  const daily = base.length && base.every(id=>all.get(id).island===all.get(base[0]).island)
  add('当天建议',daily?base:([ [],[],[55,19,0,15],[43,61,64],[32,33,29],[45,7,59],[43,18,61,64] ][day]||[6]))
  if(day===6) {
    add('周日老城慢逛',[55,19,20,16,1])
    return done('周日整天都在岛上，任选一个街区慢慢逛。先确认周日营业时间。')
  }
  add('主岛轻松备选',[43,61,64])
  return done(weather?.available?'按当天节奏留出机动时间，下水前另查海况。':'暂时没有可用预报，出发前查天气和开放情况。')
}
