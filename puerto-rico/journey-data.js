'use strict'
// Optional references. No boat, tour or restaurant is assigned a departure time.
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

// Each zone is an approximate area to explore. The places are a set, not a route.
// Vertices use [latitude, longitude]. The colored outlines are not official boundaries.
const dayIdeas=[null,'ocean','culebra','old','vieques','santurce','lagoon',null]
const palette=['#008877','#d45e20','#8053be']
const regionsToExplore={
 ocean:{
   title:'住宿附近',area:'Ocean Park',art:'beach',intro:'海滩、咖啡和洛伊萨街',
   tip:'想看海可以去 Ocean Park，饿了就在 Calle Loíza 找餐厅。雨天可逛古着店或坐下来喝咖啡。',
   zones:[
    {name:'海滨',ids:[18,63],shape:[[18.4558,-66.0621],[18.4566,-66.0575],[18.4553,-66.0518],[18.4517,-66.0529],[18.4520,-66.0556],[18.4530,-66.0616]]},
    {name:'洛伊萨街',ids:[64,43,61,6,58,85,80],shape:[[18.4526,-66.0659],[18.4529,-66.0618],[18.4519,-66.0549],[18.4506,-66.0544],[18.4503,-66.0599],[18.4504,-66.0656]]},
    {name:'街区南侧',ids:[79,81,5],shape:[[18.4505,-66.0546],[18.4503,-66.0510],[18.4469,-66.0504],[18.4426,-66.0518],[18.4422,-66.0553],[18.4472,-66.0554]]}
   ],
   labels:{18:'Ocean Park',64:'La Cueva',43:'Regina',79:'Los Pinos',5:'Casita Blanca'}
 },
 culebra:{
   title:'C 岛',area:'Culebra',art:'boat',intro:'白沙滩、礁湾和港口小镇',
   tip:'Flamenco 适合看白沙与海色，Tamarindo 适合在海况平稳时浮潜。想吃饭、喝咖啡就看 Dewey 一带。',
   more:'从圣胡安到 Ceiba 码头，车程预留约 75–90 分钟。客船约 45 分钟，客货船约 90 分钟。先核对三个人的往返票、海况和回城接送，提前一小时到港。车留在主岛，岛上可搭小巴或另租车。',
   links:['cTickets','cSchedule','service','cSea','ferryRide'],
   zones:[
    {name:'西岸海滩',ids:[32,31,35],shape:[[18.335,-65.330],[18.334,-65.314],[18.324,-65.311],[18.307,-65.3065],[18.299,-65.3075],[18.301,-65.315],[18.313,-65.322],[18.323,-65.324]]},
    {name:'Dewey 小镇',ids:[83,84,33,29,38,30],shape:[[18.307,-65.306],[18.309,-65.299],[18.305,-65.295],[18.298,-65.293],[18.294,-65.301],[18.297,-65.306]]},
    {name:'东岸',ids:[34],shape:[[18.326,-65.263],[18.330,-65.256],[18.325,-65.250],[18.318,-65.249],[18.315,-65.259],[18.319,-65.265]]}
   ],
   labels:{32:'Flamenco',31:'Tamarindo',34:'Zoni',83:'Mamacita’s',38:'码头'}
 },
 old:{
   title:'老圣胡安',area:'Viejo San Juan',art:'street',intro:'城墙、彩色街巷和老字号',
   tip:'想看海风和城墙就选西北角。中间的彩色街巷适合逛小店，下雨也有美术馆、博物馆和咖啡馆。',
   links:['park'],
   zones:[
    {name:'城堡区',ids:[15,68,70,72,77],shape:[[18.4716,-66.125],[18.4716,-66.1218],[18.4700,-66.1194],[18.4686,-66.1195],[18.4661,-66.1188],[18.4642,-66.1190],[18.4655,-66.1216],[18.4696,-66.1238]]},
    {name:'街巷小店',ids:[55,0,20,19,53,52,2,1,16,73,54],shape:[[18.4661,-66.1186],[18.4657,-66.1130],[18.4629,-66.1137],[18.4627,-66.1178],[18.4641,-66.1188]]},
    {name:'北街',ids:[67,48,57,3,14,76,74],shape:[[18.4691,-66.1190],[18.4692,-66.1110],[18.4660,-66.1100],[18.4659,-66.1135],[18.46625,-66.1188]]}
   ],
   labels:{15:'El Morro',67:'San Cristóbal',0:'Manolín',48:'La Factoría'}
 },
 vieques:{
   title:'V 岛',area:'Vieques',art:'kayak',intro:'南岸海湾、海滨餐厅和荧光海',
   tip:'Esperanza 有海边餐厅，Sun Bay 适合在树荫下看海。想看 Mosquito Bay 的荧光，先解决夜间回程或住宿。',
   more:'从 Ceiba 乘船到北岸 Isabel II 后，过岛去南岸需约 20–30 分钟车程。预留还车和候船时间。普通日归不含夜游，夜划要确认三人能否拼艇、是否含晚船和回城接送。也可以换到主岛东岸。',
   links:['vTickets','vSchedule','service','vSea','tourV','ferryRide'],
   zones:[
    {name:'南岸小镇',ids:[26,22,27],shape:[[18.104,-65.484],[18.105,-65.461],[18.100,-65.454],[18.092,-65.458],[18.090,-65.476],[18.095,-65.484]]},
    {name:'东南海湾',ids:[24,28,25],shape:[[18.112,-65.456],[18.121,-65.396],[18.116,-65.378],[18.106,-65.381],[18.097,-65.429],[18.094,-65.451]]},
    {name:'北岸',ids:[37,39],shape:[[18.150,-65.503],[18.158,-65.446],[18.152,-65.431],[18.140,-65.459],[18.129,-65.498]]}
   ],
   labels:{37:'Isabel II',26:'Sun Bay',24:'Mosquito Bay',25:'La Chiva',22:'Duffy’s'}
 },
 east:{
   title:'主岛东岸',area:'Fajardo',art:'kayak',intro:'荧光泻湖、海鲜和渡轮',
   tip:'想留在主岛看荧光海，可以在 Fajardo 参加 Laguna Grande 的夜划。白天的选择有 Luquillo 海鲜和雨林周边。',
   more:'从圣胡安开车到 Las Croabas 预留约 90 分钟，也可问向导能否接送。夜划穿过红树林，月光会影响亮度。雨林团仍在等改期回复。',
   links:['kayak','service'],
   zones:[
    {name:'Luquillo',ids:[44],shape:[[18.386,-65.744],[18.386,-65.717],[18.370,-65.705],[18.364,-65.743]]},
    {name:'Fajardo',ids:[11],shape:[[18.380,-65.645],[18.385,-65.614],[18.361,-65.611],[18.343,-65.637],[18.355,-65.656]]},
    {name:'Ceiba',ids:[36],shape:[[18.252,-65.644],[18.240,-65.610],[18.222,-65.602],[18.213,-65.636]]}
   ],
   labels:{44:'La Parrilla',11:'荧光泻湖',36:'Ceiba 码头'}
 },
 santurce:{
   title:'桑图尔塞',area:'Santurce',art:'mural',intro:'壁画、美术馆和广场夜生活',
   tip:'Calle Cerra 看壁画，美术馆适合躲雨。和同学碰面可以选 La Placita 一带，聚餐前问问大桌。',
   links:['museum'],
   zones:[
    {name:'壁画街',ids:[17,66],shape:[[18.4535,-66.0821],[18.4530,-66.0755],[18.4492,-66.0757],[18.4486,-66.0818]]},
    {name:'La Placita',ids:[7,46,59,60,65],shape:[[18.4524,-66.0735],[18.4519,-66.0688],[18.447,-66.0684],[18.4465,-66.0719],[18.449,-66.0738]]},
    {name:'美术馆',ids:[69],shape:[[18.451,-66.0683],[18.450,-66.0638],[18.4465,-66.0639],[18.446,-66.0677]]}
   ],
   labels:{17:'Calle Cerra',69:'美术馆',7:'Santaella',59:'JungleBird',65:'Vianda'}
 },
 lagoon:{
   title:'康达多泻湖',area:'Condado',art:'manatee',intro:'海牛浮潜、海滩和独立小店',
   tip:'想找海牛可以看看 Condado 泻湖的浮潜体验。海牛是野生动物，不能保证遇到。想在岸上逛，就看 Miramar 的小店和餐厅。',
   more:'浮潜尚未预订，需要会游泳。出发前问向导水质和能见度，以订单为准。远观海牛和海龟，不追逐、不触摸。',
   links:['snorkel','pin'],
   zones:[
    {name:'泻湖',ids:[45],shape:[[18.4630,-66.0852],[18.462,-66.079],[18.4604,-66.0758],[18.4576,-66.0767],[18.4570,-66.0822]]},
    {name:'Miramar',ids:[62,4,21],shape:[[18.4567,-66.0867],[18.4564,-66.0819],[18.4534,-66.0808],[18.4505,-66.0849],[18.4532,-66.0874]]},
    {name:'北岸沙滩',ids:[13],shape:[[18.4685,-66.0908],[18.468,-66.0831],[18.4647,-66.0817],[18.4636,-66.0879]]}
   ],
   labels:{45:'浮潜集合区',4:'Casita Miramar',13:'Escambrón',62:'LUCA',21:'MADMi'}
 },
 rain:{
   title:'云雀雨林',area:'El Yunque',art:'rain',intro:'改期待回复 · 尚未确定日期',
   tip:'雨林团在等改期回复。瀑布和瞭望塔是区域参考，是否经过要看向导安排和水位。',
   more:'拿到新的集合信息后再安排交通。要买包脚防滑鞋可先打给市区的 Walmart 或洛伊萨街的 Humberto Vidal，确认尺码和库存。',
   extra:[82,85],
   zones:[
    {name:'森林腹地',ids:[10],shape:[[18.308,-65.794],[18.31,-65.781],[18.295,-65.777],[18.292,-65.791]]},
    {name:'瀑布和塔',ids:[50,51],shape:[[18.324,-65.776],[18.321,-65.765],[18.308,-65.766],[18.306,-65.776]]}
   ],
   labels:{10:'El Yunque',50:'La Coca 瀑布',51:'Yokahú 塔'}
 }
}
const guideFilters=[
 {name:'全部',layers:null},{name:'吃喝',layers:[0]},{name:'景点',layers:[1,2,6]},
 {name:'小店',layers:[3]},{name:'酒吧',layers:[5]},{name:'交通',layers:[4]}
]
