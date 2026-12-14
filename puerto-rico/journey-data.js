'use strict'
// All times are AST. A suggested timetable is not a booking.
const dayLinks={
 cTickets:['C 岛船票','https://www.puertoricoferry.com/en/buy-tickets/ceiba-culebra/'],
 vTickets:['V 岛船票','https://www.puertoricoferry.com/en/buy-tickets/ceiba-vieques/'],
 cSchedule:['冬季船表','https://assets-prf.hornblower.com/wp-content/uploads/2026/11/Diciembre-2026-Febrero-2027-Itinerario-Oficial-Culebra.pdf'],
 vSchedule:['冬季船表','https://assets-prf.hornblower.com/wp-content/uploads/2026/11/Diciembre-2026-Febrero-2027-Itinerario-Oficial-Vieques.pdf'],
 service:['船务公告','https://www.puertoricoferry.com/en/service-alert/'],
 cSea:['航线风浪','https://marine.weather.gov/MapClick.php?lat=18.28&lon=-65.465'],
 vSea:['航线风浪','https://marine.weather.gov/MapClick.php?lat=18.17&lon=-65.53'],
 tourV:['含晚船的夜游团','https://www.iventurescaribbean.com/vieques-biobay-ferry-day-trip-san-juan'],
 kayak:['主岛夜划团','https://accesstourspr.com/product/fajardo-bio-bay-night-kayaking-tour'],
 snorkel:['Airbnb 场次','https://www.airbnb.com/experiences/7134326?adults=3&checkin=2026-12-20&checkout=2026-12-20&guests=3&currency=USD'],
 pin:['向导集合点','https://maps.app.goo.gl/hnf9HNtLYkD1z8yZ7'],
 park:['城堡开放时间','https://www.nps.gov/saju/planyourvisit/hours.htm'],
 museum:['美术馆官网','https://www.mapr.org/en/planifica-tu-visita/'],
 beach:['海滩设施','https://www.puertoricodaytrips.com/flamenco-beach/'],
 marriott:['上车酒店','https://www.google.com/maps/search/?api=1&query=San+Juan+Marriott+Resort+Stellaris+Casino+Condado'],
 ferryRide:['去 Ceiba','https://www.google.com/maps/dir/?api=1&destination=18.2299683%2C-65.6183551&travelmode=driving']
}
// Each slide is [tab, local time, short title, details, linked stops or sources].
const journeys={
 1:[{
   key:'rainforest',title:'雨林探索团',area:'El Yunque',status:'10:30–16:30 已订',
   ids:[82,78,10,64],note:'酒店是参考集合点，接送位置和鞋款以向导通知为准。',
   slides:[
    ['买鞋','08:00','先买防滑鞋','先吃点面包，打电话问三人的鞋码。08:15 从民宿叫车去 Walmart，约 10–20 分钟。选包脚、抓地力好的鞋。附近的 Humberto Vidal 也可先问，现货未确认。',[[82,'Walmart'],[85,'附近鞋店']]],
    ['集合','09:30','离店去集合，10:00 到场','09:30 前离店，打车约 8–15 分钟，计划 10:00 到。10:30 场参考上车点为 DoubleTree 正门，先核对订单。带水、午餐或零食、干衣和毛巾。',[[78,'DoubleTree'],[63,'早餐面包']]],
    ['雨林','10:30','跟团探索雨林','10:30–16:30 跟团，先到酒店集合，图钉仅示意雨林区域。瀑布和溪流是否开放看当天水位，午餐按向导安排。回城先回民宿冲澡换衣服。',[[10,'雨林区域']]],
    ['晚餐','18:30','海鲜晚餐，早休息','步行去 Calle Loíza 的 La Cueva del Mar，点鱼肉塔可和蟹肉馅饼。记得买好明早的三明治和水，晚上不排酒吧。',[[64,'海鲜晚餐'],[80,'SuperMax']]]
   ]
 }],
 2:[{
   key:'culebra',tab:'C 岛',title:'C 岛一日游',area:'Culebra',status:'往返待订',
   ids:[38,32,83,33],port:38,note:'09:00 去、17:30 回。先确认三人往返票和海况，再约车。',
   slides:[
    ['去程','06:00','民宿出发去码头','前晚买的三明治当早餐。预约车从 Ocean Park 去 Ceiba 客运码头，约 75–90 分钟。自驾建议 05:45 出发，留停车和接驳时间，车留主岛。08:00 前到港，带证件，09:00 开船。',[[36,'Ceiba 码头'],'ferryRide','cTickets']],
    ['海滩','10:30','到港，去 Flamenco','客货船约 90 分钟。到港先约好回程小巴，去海滩约 10–15 分钟，单程约 $3–5，带现金。12/16 预报风浪偏大，优先在岸上散步。看现场旗色，13:00 左右换干衣回镇。',[[32,'Flamenco'],'cSea','beach']],
    ['午餐','13:30','水边吃饭，逛小镇','Mamacita’s 13:00 开门，点椰蓉虾和海鲜大蕉泥。饭后沿 Dewey 彩桥慢走，距码头约 5–10 分钟。早餐不够的话，下船先去 Culebra Coffee。',[[83,'Mamacita’s'],[33,'Dewey'],[84,'咖啡']]],
    ['回程','16:30','回码头，17:30 开船','提前 1 小时到，换好鞋和干衣。预计 19:00 到 Ceiba，预约接回圣胡安，约 20:30–21:00 去 Los Pinos 吃晚饭。19:30 也有班次，需另确认余票和接车。',[[38,'回程码头'],[79,'晚餐'],'cSchedule']]
   ]
 },{
   key:'ocean',tab:'留主岛',title:'海边和洛伊萨街',area:'Ocean Park',art:4,status:'风浪大时备选',
   ids:[43,61,64,18,58],note:'船票不齐或海况不佳，就在民宿附近走一天。',
   slides:[
    ['早餐','09:30','Café Regina','叫一杯腰果奶冰拿铁，坐久一点。恢复体力后沿 Calle Loíza 一路慢慢逛。',[[43,'Café Regina']]],
    ['小店','12:00','古着和午餐','在 Electroshock 淘古着，再去 La Cueva del Mar 分几份鱼肉塔可和炸馅饼。',[[61,'古着店'],[64,'海鲜午餐']]],
    ['傍晚','16:30','海边散步','走到 Ocean Park 看海，浪大时留在岸上。晚餐回 Bebo’s Café，想喝一杯可再去 El Bar Bero。',[[18,'海边'],[6,'晚餐'],[58,'酒吧']]]
   ]
 }],
 3:[{
   key:'old',title:'老圣胡安慢逛',area:'Viejo San Juan',status:'步行日',
   ids:[55,20,0,53,73,15,1,48],note:'今天只进一座堡垒，其余时间留给老城的街巷和小店。',
   slides:[
    ['上午','10:00','咖啡和彩色街巷','打车到 Cuatro Sombras，喝完咖啡沿 Fortaleza 街逛手工艺店。喜欢哪条巷子就拐进去，路面是石板，穿软底鞋。',[[55,'咖啡'],[20,'手工艺店']]],
    ['午餐','12:00','老字号家常菜','在 Café Manolín 吃烤肉、米饭和豆子。再到 The Poet’s Passage 看版画和诗集，沿路经过圣胡安大教堂。',[[0,'Café Manolín'],[53,'小店'],[73,'教堂']]],
    ['城堡','14:30','El Morro 堡垒','下午留给海岬上的老堡垒和草坪，进堡前先查当天闭馆时间。下雨可换美洲博物馆，周四下午通常 13:00–16:00 开放。',[[15,'El Morro'],'park',[68,'雨天备选']]],
    ['晚上','18:00','和同学晚餐、串吧','想聚餐可在 Princesa 订大桌。饭后先去 La Factoría，想再坐一会儿就走到 El Batey。回民宿直接叫车。',[[1,'Princesa'],[48,'La Factoría'],[57,'El Batey']]]
   ]
 }],
 4:[{
   key:'vieques',tab:'V 岛日归',title:'V 岛南岸慢游',area:'Vieques',status:'往返待订',art:1,
   ids:[37,26,27,22],port:37,note:'08:30 去、16:30 回。想看荧光海可切换到含晚船的团。',
   slides:[
    ['去程','05:45','出门去 Ceiba','前夜备早餐。预订往返接送，07:30 前到 Ceiba，08:30 乘船，约 1 小时后抵达 Isabel II。下船后叫车或用预订的岛上租车，先约好回港。',['ferryRide','vTickets','vSea']],
    ['海滩','10:15','Sun Bay 看海','从北岸过岛约 20–30 分钟，先去 Sun Bay。沿树荫散步，遇到野马保持距离，想下水先看旗色。',[[26,'Sun Bay']]],
    ['午餐','12:30','Esperanza 海滨','去南岸海滨步道，在 Duffy’s 吃汉堡，或到 Bananas 看当天海鲜。海边散步后 14:30 前离开，租车需再提前还车。',[[27,'海滨步道'],[22,'Duffy’s'],[23,'Bananas']]],
    ['回程','15:30','到港，16:30 开船','回北岸 Isabel II 码头。约 17:30 到 Ceiba，接车回城后去 Bebo’s 吃晚饭。普通日归不含荧光海，想看夜景请改选夜游方案。',[[37,'V 岛码头'],'vSchedule',[6,'晚餐']]]
   ]
 },{
   key:'mosquito',tab:'V 岛夜游',title:'V 岛荧光海',area:'Mosquito Bay',status:'含晚船 · 待订',
   ids:[37,26,27,24],port:37,note:'按 I VENTURES 含接送的套票排。先确认能否成团、第三人怎么拼艇和晚船接送。',
   slides:[
    ['集合','10:45','Condado 上车','先吃一顿早午餐。周五可在 Marriott Stellaris 正门等车，提前到。选 From San Juan 套票，含两段船票和接送，约 $200/人起，全团至少 6 人。',['tourV','marriott']],
    ['上岛','13:00','Ceiba 出发','12:00 到港，13:00 开船。上岛后按团方安排去 Sun Bay 或 Esperanza 海滩约 1.5 小时，带干衣和防蚊用品。',[[26,'Sun Bay'],'tourV']],
    ['夜划','傍晚','晚饭后看荧光海','先在 Esperanza 步道自费吃饭，再跟向导去 Mosquito Bay。双人艇要先问第三人如何拼艇。月光可能影响亮度，禁止下水游泳。',[[27,'Esperanza'],[24,'Mosquito Bay']]],
    ['返程','21:30','随团回主岛','团方列 21:30 返程船，约 23:40 回到圣胡安，可能过午夜。只在确认含返程船与接送后选这条，晚上不再串吧。',['tourV','vSchedule']]
   ]
 },{
   key:'fajardo',tab:'主岛夜划',title:'主岛荧光泻湖',area:'Laguna Grande',status:'备选 · 待订',
   ids:[43,61,64,11],note:'去东岸 Fajardo 的 Laguna Grande，无需坐船去 V 岛。',
   slides:[
    ['上午','10:00','睡饱再喝咖啡','留在民宿附近，先到 Café Regina 喝咖啡，中午顺着 Calle Loíza 逛 Electroshock。',[[43,'咖啡'],[61,'古着']]],
    ['午餐','13:00','鱼肉塔可','去 La Cueva del Mar 吃一顿，回民宿换速干衣，带防蚊液、毛巾和便携晚餐。确认接送是否另收费。',[[64,'午餐'],'kayak']],
    ['交通','下午','前往 Kayak Village','市区上车时间以订单为准。自驾按路况预留约 90 分钟和签到时间。接送另选，提前确认回程，别临时叫车。',[[11,'集合区'],'kayak']],
    ['夜划','傍晚','穿过红树林','选 Access Tours 早场，从 Las Croabas 出发，约 2 小时，$65/人起，要求会游泳。月光会影响亮度。回城晚可去 Los Pinos 吃热食。',['kayak',[79,'夜宵']]]
   ]
 }],
 5:[{
   key:'santurce',title:'壁画、美术馆和小酒吧',area:'Santurce',status:'同学聚餐',
   ids:[17,69,7,46,59,60],note:'周六晚人多，先订大桌。晚餐以后几站走路就到。',
   slides:[
    ['白天','11:00','Calle Cerra 壁画','前一晚回来晚就多睡一会儿。白天从 Calle Cerra 的壁画街开始，逛街 45 分钟。想吃本地菜可打车去 Bebo’s，下午去美术馆。',[[17,'壁画街'],[6,'Bebo’s']]],
    ['艺术','14:00','波多黎各美术馆','在 MAPR 留 1–2 小时，看本地绘画和雕塑花园。周六通常到 17:00，出来步行约 15 分钟到 La Placita。',[[69,'MAPR'],'museum']],
    ['聚餐','18:00','Santaella 晚餐','适合和同学分享烤章鱼和金枪鱼塔可。先报人数订桌，饭后到广场看现场气氛。',[[7,'Santaella'],[46,'La Placita']]],
    ['串吧','20:30','广场旁喝两杯','先去 JungleBird 喝热带调酒，再去 La Penúltima。两家相距几分钟，累了随时叫车回家。明早要下水，早点收。',[[59,'JungleBird'],[60,'La Penúltima']]]
   ]
 }],
 6:[{
   key:'lagoon',title:'泻湖浮潜找海牛',area:'Condado',status:'Airbnb 待订',
   ids:[45,62,4],note:'推荐 09:00 场。需要会游泳，能否遇见海牛看当天情况。',
   slides:[
    ['集合','08:30','抵达泻湖公园','在民宿吃简单早餐，穿好泳衣，带毛巾、干衣和手机。打车到 Parque de la Laguna del Condado，具体集合点按向导通知。',['pin',[45,'泻湖公园']]],
    ['浮潜','09:00','跟向导下水','Airbnb 的 Paradise Snorkel PR，查到 09:00–10:15，另有 11:00、13:00。约 $39/人，三人约 $117，按下单显示为准。只远观海牛和海龟。',['snorkel','pin']],
    ['下午','午后','湖边散步，逛 LUCA','浮潜后在 Ashford 大道找家咖啡馆吃早午餐。沿泻湖慢逛，过桥到 Miramar 的 LUCA 看银饰，周日建议 16:00 前到。',[[62,'LUCA']]],
    ['晚餐','17:00','早点吃，回去收行李','在 Casita Miramar 吃一顿本地菜。明天两组人都要飞，今晚回民宿收拾行李、确认去机场的车。',[[4,'Casita Miramar']]]
   ]
 }]
}

const dayQuestions={
 1:['哪里买防滑鞋','几点集合','回来吃海鲜'],
 2:['怎么去码头','C 岛三餐','几点回船'],
 3:['老城怎么走','下雨去哪儿','晚餐和酒吧'],
 4:['V 岛几点回船','荧光海怎么选','夜游怎么订'],
 5:['今天的安排','同学聚餐','晚上去哪喝'],
 6:['浮潜几点集合','能看到海牛吗','下午逛哪里']
}

// Main point, illustration, action label and short venue for each chronological card.
// A port can be used on both legs, and a meetup can share the activity's location.
const activityStops={
 rainforest:[
  [82,'shoes','买防滑鞋','Walmart San Juan'],
  [78,'shuttle','出发集合','DoubleTree San Juan'],
  [10,'rain','雨林团','El Yunque'],
  [64,'tacos','海鲜晚餐','La Cueva del Mar']
 ],
 culebra:[
  [36,'terminal','前往码头','Ceiba Ferry Terminal'],
  [32,'beach','海滩漫步','Playa Flamenco'],
  [83,'meal','水边午餐','Mamacita’s'],
  [38,'boat','乘船返程','Culebra Ferry Terminal']
 ],
 ocean:[
  [43,'cafe','早餐','Café Regina'],
  [61,'street','逛古着店','Electroshock'],
  [18,'beach','海边散步','Ocean Park Beach']
 ],
 old:[
  [55,'cafe','老城咖啡','Cuatro Sombras'],
  [0,'meal','家常午餐','Café Manolín'],
  [15,'street','参观堡垒','El Morro'],
  [1,'cocktails','聚餐串吧','Princesa']
 ],
 vieques:[
  [36,'terminal','前往码头','Ceiba Ferry Terminal'],
  [26,'beach','南岸看海','Sun Bay'],
  [22,'meal','海滨午餐','Duffy’s · Esperanza'],
  [37,'boat','乘船返程','Vieques Ferry Terminal']
 ],
 mosquito:[
  [86,'shuttle','酒店上车','Marriott Stellaris'],
  [36,'terminal','乘船上岛','Ceiba Ferry Terminal'],
  [24,'kayak','荧光海','Mosquito Bay'],
  [37,'boat','夜船返程','Vieques Ferry Terminal']
 ],
 fajardo:[
  [43,'cafe','早午咖啡','Café Regina'],
  [64,'tacos','鱼肉塔可','La Cueva del Mar'],
  [11,'shuttle','前往码头','Kayak Village'],
  [11,'kayak','夜划泻湖','Laguna Grande']
 ],
 santurce:[
  [17,'mural','壁画街','Calle Cerra'],
  [69,'gallery','美术馆','Museo de Arte de PR'],
  [7,'meal','同学聚餐','Santaella'],
  [59,'cocktails','串吧','JungleBird']
 ],
 lagoon:[
  [45,'beach','泻湖集合','Laguna del Condado'],
  [45,'manatee','海牛浮潜','Laguna del Condado'],
  [62,'street','逛银饰店','LUCA · Miramar'],
  [4,'meal','本地晚餐','Casita Miramar']
 ]
}
