// Offline fallback. Place IDs are the same stable IDs used by the map and favorites.
function localPlan({text = '', day = 0, weather = {}, history = [], current = [], places = [], saved = []}) {
  day = Number(day)
  const tour = day === 1
  const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[\s'’·.-]/g,'')
  const q = norm(text)
  const test = re => re.test(q)
  const answer = reply => ({reply,routes:[]})
  const clarify = () => answer('我还没听明白。可以告诉我想吃什么、去哪一带，或直接说店名。')
  const available = id => places.some(p=>p.id===id && !p.archived)
  const recent = history.slice(-5).map(h=>norm(h.content)).reverse()
  const food = test(/吃|饿|餐|饭|宵夜|夜宵|美食|小食|零食|热食|汉堡|三明治|熟食|海鲜|超市|便利店|food|dinner|24小时/)
  const landed = test(/14[日号]|去程|抵达|落地|到达|下飞机|飞往圣胡安|飞到圣胡安|才到|第一晚|接机|wn3639|wn2250/)
  const departing = test(/返程|回程航班|回程飞机|回国|回家|飞回|回匹兹堡|回圣地亚哥|离开圣胡安|aa3059|aa1740|aa419|aa5017|12[月/]21|21[号日]/)
  const arrivalDay = landed || (day===0 && !departing)
  const late = test(/宵夜|夜宵|半夜|午夜|夜里|深夜|凌晨|晚到|很晚|这么晚|23[:：点时]|晚上十[一二]点|晚上1[12][:：点时]|24小时|通宵|夜间/)
  const venues = [
    {id:79,match:/lospinos|松树|第一[个家间种项]|第1|^1$|^第一$|前者/,title:'Los Pinos Café',detail:'Calle Loíza 上的 Los Pinos Café 距住处约 700 米，24 小时营业，能点三明治和波多黎各家常菜。'},
    {id:80,match:/supermax|第二[个家间种项]|第2|^2$|^第二$/,title:'SuperMax De Diego',detail:'SuperMax De Diego 距住处约 850 米，是 24 小时超市，可买即食餐和饮料，深夜熟食看库存。'},
    {id:81,match:/degetau|第三[个家间种项]|第3|^3$|^第三$/,title:'Degetau Sea Food Restaurant',detail:'Degetau Sea Food Restaurant 约 1 公里，主打海鲜，周一标注营业至次日 02:00。去前先电话问厨房是否还接单。'}
  ]
  const lateContext = recent.slice(0,2).some(t=>/lospinos|supermax|degetau|夜宵|宵夜|凌晨|午夜|深夜/.test(t)) || current.some(id=>[79,80,81].includes(id))
  const namedLate = test(/lospinos|supermax|degetau/)
  const hours = test(/营业|开门|关门|打烊|开着|还开|开到|几点关|几点开|几点闭|时间|24小时/)
  const follow = test(/第[一二三123]|^[123]$|那家|哪个|哪家|还是|偏好|我想要|这家|后者|前者|具体|地址|最近|多远|步行|走路|距离|打包|怎么买|哪种|堂食|换个|介绍|推荐哪|超市|三明治|家常|海鲜|电话|打给|位置|在哪|店名|名字|哪一家|价格|多少钱|便宜|还开|开到|营业|几点关|几点开|关门|打烊/)
  const airportRide = test(/机场|sju|落地|下飞机|取行李|抵达|到达/) && test(/多久|多远|车程|怎么去|怎么走|怎么回|打车|叫车|uber|接机|到住处|到民宿|到住宿|回住处|回民宿|回住宿/)
  const afterBags = '取行李后从 SJU 打车到住处约 7 公里，车程约 10–20 分钟，另算等车时间。'
  // A late arrival is meal context, not a request to repeat the entire itinerary.
  if (namedLate || (lateContext && test(/吃啥|吃什么|点什么|招牌|什么菜|几点关|几点开|几点打烊/)) || ((arrivalDay || late) && (food || test(/哪.*开|还有开|还营业|几点关门|开到几点/))) ||
      ((arrivalDay || lateContext) && follow && !airportRide && !test(/航班|登机|去机场|转机|起飞|行李|老城|雨林/))) {
    const choices = venues.filter(v=>available(v.id))
    if(!choices.length) return answer('附近的宵夜店资料暂时不可用，落地前可以先备点吃的。')
    let selected = venues.find(v=>v.match.test(q))
    const excludes = test(/不要|不选|不想|不吃|不去|除了|换掉/)
    if(!selected && (lateContext || arrivalDay || late)) {
      if(test(/超市|零食|饮料|即食|便利店|熟食/)) selected=venues[1]
      else if(test(/海鲜/)) selected=venues[2]
      else if(test(/三明治|热食|热乎|热的|家常|堂食|更推荐|推荐哪|哪家近|最近的|哪个近|哪家最好|哪家合适|哪家靠谱/)) selected=venues[0]
      else if(lateContext && (follow || test(/吃啥|吃什么|点什么|招牌|什么菜/)) && !test(/哪家|哪个|哪些|几家|推荐哪|换个|都几点|分别/)) {
        for(const t of recent) {
          const last=venues.filter(v=>v.match.test(t))
          if(last.length) { if(last.length===1) selected=last[0]; break }
        }
        if(!selected && current.length===1) selected=venues.find(v=>v.id===current[0])
      }
    }
    const price = test(/价格|多少钱|多贵|便宜|预算/)
    const list=choices.filter(v=>!selected || (excludes ? v!==selected : v===selected))
    if(!list.length) return answer('暂时没有合适的其他宵夜点。')
    const intro=airportRide ? afterBags : price ? '没有实时菜单价格。' : ''
    let reply=list.length===1 ? list[0].detail : '住处附近 24 小时营业的有 Los Pinos Café（约 700 米，三明治和家常菜）和 SuperMax De Diego（约 850 米，超市即食餐）。'
    if(list.length>1 && (excludes || choices.length<3)) reply=list.map(v=>v.detail).join('')
    else if(list.length>1) reply+='想吃海鲜可问 Degetau（约 1 公里），周一标注营业至次日 02:00，厨房可能早收。'
    if (test(/电话|打给|地址|位置|在哪|怎么走|怎么去/)) {
      const key=test(/电话|打给/)?'phone':'address'
      const details=list.map(v=>{
        const p=places.find(p=>p.id===v.id)
        return v.title+' '+(p[key] || '资料暂缺')
      })
      reply=details.join('。')+'。'
    }
    if (list.length===1 && test(/招牌|点什么|吃什么|吃啥|推荐菜|具体.*吃|什么菜/)) {
      const p=places.find(p=>p.id===list[0].id)
      if (p.note) reply=p.name+'，'+p.note
    }
    return {reply:intro+reply,routes:list.map(v=>({title:v.title,ids:[v.id]}))}
  }
  if (airportRide && !departing && (arrivalDay || test(/从机场|从sju|落地|下飞机|取行李/))) return answer(afterBags)
  const numbers = test(/航班号|班次号|哪一?班|编号|航班代码|flightnumber|aa3059|aa1740|aa419|aa5017|wn3639|wn2250/)
  const flight = numbers || test(/航班|航线|班机|机票|飞机|飞往|起飞|转机|飞哪|飞去|几点飞|几时飞|飞几点|到达时间|flight/)
  const localFlight = test(/离岛|[cv]岛|维岛|库莱布拉|vieques|culebra|cpx|vqs|sig/)
  const breakfast = test(/早餐|早饭|吃早|咖啡|kasalta|面包|吃什么/) && !test(/雨林|小店|晚餐|午饭|午餐|晚饭|老城|下午|晚上/)
  if ((flight || ((departing || landed) && test(/什么时候|几点|出发|哪班|航程/))) && !localFlight && !food) {
    const first = test(/tony|antonio|托尼|bobby|roberto|博比|鲍比|clt|圣地亚哥|aa3059|aa1740/)
    const second = test(/david|大卫|戴维|phl|匹兹堡|aa419|aa5017/)
    const arrival = numbers ? '12 月 14 日乘 WN3639，在 BWI 转 WN2250，23:25 抵达 SJU。' : '12 月 14 日 16:00 从 PIT 出发，经 BWI 转机，23:25 抵达 SJU。'
    const west = numbers ? 'Tony 和 Bobby 乘 AA3059，12:36 从 SJU 起飞，经 CLT 转 AA1740 到 SAN。' : 'Tony 和 Bobby 12:36 从 SJU 起飞，经 CLT 转机，18:59 到 SAN。'
    const east = numbers ? 'David 乘 AA419，13:02 从 SJU 起飞，经 PHL 转 AA5017 到 PIT。' : 'David 13:02 从 SJU 起飞，经 PHL 转机，18:38 到 PIT。'
    if (!departing && (arrivalDay || test(/几点到圣胡安|几点到sju/))) return answer(arrival)
    if (!departing && day!==7 && !first && !second) return answer('想查 14 日去圣胡安，还是 21 日从圣胡安返程？')
    return answer('12 月 21 日返程，' + (first===second ? west+east : first ? west : east))
  }
  const planning = test(/安排|去哪|怎么玩|行程|路线|逛|推荐|建议|规划|做什么|活动|随便|时间表|玩什么|怎么走|今天干嘛|天气|计划/)
  if (test(/天气|下雨吗|气温|会下雨|温度/) && !test(/按天气|推荐|行程|安排|去哪|怎么办|怎么玩/)) {
    return answer(weather?.available && weather.summary ? weather.summary : '暂时没有可用预报，请看当天的天气栏。')
  }
  if(day===0 && test(/出发时间|航班时间|去程时间/)) return answer('16:00 从 PIT 出发，23:25 抵达 SJU。')
  if (day===0) return arrivalDay && (planning || test(/几点到|住宿|打车|机场|行李|入住|落地|回住处/)) ?
    answer('23:25 抵达。'+afterBags) : clarify()
  if (day===7) {
    const rush = test(/赶时间|来不及|直接去|直奔|不吃|不要|取消|删除|去掉|删掉|没时间/)
    if (breakfast && !rush && available(63)) {
      return {reply:'时间宽裕再去 Kasalta 打包番石榴芝士酥；赶时间就直接去 SJU。',routes:[{title:'可选早餐',ids:[63]}]}
    }
    return planning || departing || airportRide || food || test(/机场|行李|几点|出发|早上|上午/) ?
      answer('上午只留给退房和去 SJU。按两组中较早的 12:36 起飞时间留足值机、安检时间。') : clarify()
  }
  const nearby = [43,63,6,64,58,61,79,80,81]
  const beforeAfter = [43,63,6,64,58,82,85,78,10,80]
  const closed = [[43,21,66],[4,5,66],[30],[],[],[],[21]][day] || []
  const all = new Map(places.filter(p=>!p.archived && !closed.includes(p.id)).map(p=>[p.id,p]))
  const clean = ids => [...new Set(ids.map(Number))].filter(id=>all.has(id))
  const favorites = clean([...saved])
  const zone = id => {
    const p = all.get(id)
    if (p?.island) return p.island === 1 ? 'v' : 'c'
    if (p?.custom) {
      // Treat a personal pin as local only if it is close to a known stop.
      const neighbor=[...all.keys()].filter(i=>!all.get(i).custom && !all.get(i).island).sort((a,b)=>distance(id,a)-distance(id,b))[0]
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
    c:[31,32,33,83,84,29,30,35,34], v:[27,26,22,23,28,25,24], forest:[50,51]
  }
  const role = id => {
    if ([2,43,55,63,84].includes(id)) return 'coffee'
    if ([1,4,6,7,22,23,29,30,56,64,65,66,83].includes(id)) return 'dinner'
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
  const dinner = group || test(/晚饭|晚餐|晚上吃|晚点吃|晚膳/) || food && test(/今晚|晚上|夜里|傍晚/)
  const lunch = test(/午饭|午餐|正餐|餐厅|吃饭|吃点|本地菜|家常菜|吃什么/) || food && !dinner
  const coffee = test(/咖啡|早餐|甜点|早午餐|早饭|面包|下午茶|coffee/)
  const shop = test(/小店|购物|买|逛店|书店|手作|古着|纪念品|首饰|商店/)
  const museum = test(/博物馆|美术馆|展览|设计馆|看展|历史|古堡|城堡|教堂/)
  const old = test(/老城|旧城|老圣胡安|旧圣胡安|oldsanjuan/)
  const local = test(/住处|酒店附近|民宿|住宿|loiza|oceanpark|住的地方|住的附近|住的旁边|住得近|家附近|附近|旁边/)
  const area = old?'old':local?'loiza':test(/miramar/)?'miramar':test(/santurce|placita/)?'plaza':null
  const from = area || zone(base[0])
  const routes = []
  function add(title,ids) {
    const stops=clean(ids).filter(allowed)
    const valid=stops.filter(id=>all.get(id).island===all.get(stops[0]).island).slice(0,limit)
    if(valid.length && routes.length<3 && !routes.some(r=>r.ids.join()===valid.join())) routes.push({title,ids:valid})
  }
  function done(reply) {
    if(!routes.length) return clarify()
    return {reply,routes}
  }
  const travel = test(/收藏|海牛|潟湖|泻湖|condado|[cv]岛|维岛|别克斯|vieques|culebra|荧光海|库莱布拉|离岛|岛游|跳岛|环岛|自驾|海边|海滩|沙滩|浮潜|看海|日落|雨林|elyunque|集合|出发时间|几点|带什么|上车|下雨|雨天|室内|躲雨/)
  if(!named.length && !planning && !food && !edit && !noBar && !bar && !dinner && !coffee && !shop && !museum && !travel && !area && !wet) return clarify()
  if (test(/换钱|汇率|签证|护照|股票|编程|写代码|写诗/)) return clarify()
  if (tour && !edit && !named.length && !old && !test(/岛游|[cv]岛|海牛|海边/)) {
    if (test(/集合|上车|出发时间|几点|雨林怎么玩|雨林团内容|带什么/)) {
      return answer('雨林团 10:30–16:30，参考集合点是 DoubleTree by Hilton San Juan，以订单为准。带防滑鞋、泳衣和干衣。')
    }
    if(test(/海鲜|鱼肉|塔可|taco/)){
      add('回程吃海鲜',[64,...(bar?[58]:[])])
      return done('16:30 回来后沿 Calle Loíza 走到 La Cueva del Mar，试试鱼肉塔可。')
    }
    const morning = !dinner && !bar && !test(/只.*晚|回来|结束后/)
    const evening = !coffee || test(/前后|晚|回程/)
    add('面包店与家常菜',[...(morning?[63]:[]),...(evening?[6]:[]),...(bar?[58]:[])])
    add('咖啡与海鲜',[...(morning?[43]:[]),...(evening?[64]:[]),...(bar?[58]:[])])
    const tips = [morning?'出发前去 Kasalta 吃番石榴芝士酥，或去 Café Regina 喝冰拿铁。':'', evening?'16:30 回来可去 Bebo’s 吃大蕉泥，或去 La Cueva del Mar 吃炸鱼塔可。':'', bar?'喝一杯可去 El Bar Bero。':'']
    return done(tips.join(''))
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
    const p=all.get(named[0])
    if(test(/地址|在哪|怎么去|位置/) && p.address) return done(p.name+' 位于 '+p.address+'。')
    if(hours && !/营业|休馆|周.休|开放/.test(p.note||'')) return done('没有核实到 '+p.name+' 当天的营业时间，出发前请查店家公告。')
    if(test(/评分|评价/) && p.score) return done(p.name+' 参考评分 '+p.score+'/5'+(p.count?'，约 '+p.count+' 条评价。':'。'))
    return done(p.custom ? '已按你标记的位置安排。' : p.name+'：'+(p.note || p.area))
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
    if(local && bar && !dinner) return done('Calle Loíza 的 El Bar Bero 主打烟熏古典鸡尾酒，喝完叫车回去。')
    if(local && dinner) {
      add('附近家常菜',[6])
      return done('住处附近有 La Cueva del Mar 的鱼肉塔可，也可以去 Bebo’s 吃蒜香大蕉泥。'+(bar?'想续杯就去 El Bar Bero。':''))
    }
    if(old) return done((dinner?'Princesa 的庭院适合晚餐，推荐脆皮五花肉。':'')+(bar?'想喝鸡尾酒去 La Factoría，想喝啤酒去 El Batey。':''))
    if(group) return done('可以约在 Santaella，烤章鱼和迷你塔可适合分着吃。提前问能否留大桌。')
    if(area==='miramar') return done('Casita Miramar 适合晚餐，可以试试烟熏排骨。')
    return done(bar?(dinner?'Santaella 吃烤章鱼，饭后去 JungleBird 喝朗姆鸡尾酒。':'推荐 JungleBird 的菠萝朗姆鸡尾酒，或去 La Penúltima 喝芝麻马天尼。'):'可以试 Santaella 的烤章鱼、Princesa 的脆皮五花肉或 La Cueva del Mar 的鱼肉塔可。')
  }
  if (shop || coffee) {
    if(!local && area!=='miramar' && area!=='plaza') {
      add('老城 · 书与手作',[...(coffee?[55]:[]),...(shop?[19,53,20]:[])])
      add('老城 · 彩门与香料',[...(coffee?[2]:[]),...(shop?[52,54]:[])])
    }
    if(!old && area!=='miramar') add('Calle Loíza',[...(coffee?[43]:[]),...(shop?[61]:[])])
    if(!old && !local && shop && area!=='plaza') add('Miramar 首饰',[62])
    if(local) return done((coffee?'Café Regina 有腰果奶冰拿铁。':'')+(shop?'Electroshock 可以挑古着和黑胶。':''))
    return done((coffee?'老城喝咖啡选 Cuatro Sombras，可配番石榴酥卷。':'')+(shop?'Laberinto 看本地文学，Mi Pequeño San Juan 挑迷你彩门。':''))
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
    if(local) {
      add('附近海鲜',[64])
      return done('去 Bebo’s 吃蒜香大蕉泥，或去 La Cueva del Mar 分一盘鱼肉塔可。')
    }
    return done('老城推荐 Café Manolín 的大蕉泥，想分食烤猪肩可以去 Deaverdura。')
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
  if(!planning) return clarify()
  const daily = base.length && base.every(id=>all.get(id).island===all.get(base[0]).island)
  add('当天建议',daily?base:([ [],[],[55,19,0,15],[43,61,64],[32,33,29],[45,7,59],[43,18,61,64] ][day]||[6]))
  if(day===6) {
    add('周日老城慢逛',[55,19,20,16,1])
    return done('周日整天都在岛上，任选一个街区慢慢逛。先确认周日营业时间。')
  }
  add('主岛轻松备选',[43,61,64])
  return done(weather?.available?'按当天节奏留出机动时间，下水前另查海况。':'暂时没有可用预报，出发前查天气和开放情况。')
}
