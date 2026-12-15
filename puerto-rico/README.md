# Puerto Rico · 波多黎各

2026 年 12 月 15–21 日的三人行程和圣胡安指南。网站沿用 [Kansai Table](https://toooonyliu.github.io/kansai-table/) 的版式，使用原创 AI 剪纸插画。

## 运行与更新

`index.html` 是自包含的发布文件。用 `python3 -m http.server 8000` 从本目录提供静态文件，可直接链接到 `#explore` 和 `#map`。链接加 `?day=16` 可直接打开 12 月 16 日，支持 15–21 日。

修改 `tools/page.html`、脚本、样式或插画后，运行 `python3 tools/build.py` 并提交生成的 `index.html`。用 `python3 tools/build.py --check` 检查发布文件是否同步。浏览器先显示行程，再解析插画和地图。离线时保留内置街区地图和本地规划，在线预报和外部导航需要网络。用 `node --test tools/journey.test.mjs` 检查路线、地点和快捷提问。

- `app.js` 保存旅伴和交互逻辑。`heads.webp` 中依次是蛙、鹦鹉、海龟。旅伴资料中的 portrait 决定头像。
- `places.js` 以固定数字 ID 关联行程与本地收藏。内置地点只在末尾添加。每条指南记录包含来源和查阅时的资料，Google 评分来自 Wanderlog 转引（2026 年 12 月查阅）。票价、开放时间和预报请出发前复核。
- `paper.webp` 和 `objects.webp` 各有 16 个图标。`art` 从 0 起按行编号。
- `journey-data.js` 的 `dayIdeas` 为 15–20 日提供默认浏览区域。为兼容原先的本地路线，索引 0 留空，15 日仍使用索引 1。12 月 16 日默认打开雨林区域，已订活动和集合导航独立于可编辑的推荐卡片。旧的区域设置在迁移时会更新 16 日默认值，其他日期、路线和收藏保留。
- `journey.js` 和 `journey.css` 提供换区、筛选与可滑动的地点详情卡。插画来自 `journeys.webp`、`activities.webp` 和 `shore.webp`。每个日期的区域偏好保存在当前浏览器。
- `journey-map.js` 在首页绘制彩色街区和可点选的地点。色块仅供探索，细线指回图钉在地图上的实际位置。点开聚合数字或放大地图可查看密集区域的其他地点。浏览不会改动已选路线。点“加入我的路线”后，可在“我的路线”中手动排序或移除。
- `deck.js` 提供地点卡编辑、按日和区域隔离的隐藏列表与排序，以及分区说明。主图仅显示筛选和编辑后的图钉，指南、收藏和已选路线独立保留。编辑状态使用浏览器存储 `pr-guide-decks-v1`。色块按道路、岸线、出入口、特色和交通方式划分。只有标出具体起点和终点的步行示例使用本地路网估时，按每分钟 75 米计算。
- `reviews.js` 记录单条 Google 用户评价的中文意译，保留来源、可查的署名和日期。大多根据 Wanderlog 展示的 Google 原评整理，Los Pinos 引用 Placejoys 的 Google 评价转载。街区、交通或活动的关联点评使用 `subject` 标出原始评价对象。无可核实评价时仅展示地图链接。未调用付费 Places API。
- `trip.js` 提供每日对话界面。`local-plan.js` 按规则从指南中选点，支持“帮我规划老城路线”“去掉第二站”“加一个酒吧”等短句。默认使用本地规则。提议保存在内存中，只有在 suggestions.js 弹窗中接受调整后才写入路线。
- `home.js` 在全部地图标注住宿街区，解锁后可查看民宿。sky.webp 的 9 格插画包括天气和民宿。
- `weather.js` 以波多黎各日期获取美国国家气象局预报，必要时使用 Open-Meteo。页首只显示所选日期的圣胡安天气，点击可展开比较四地预报。缓存 15 分钟。断网时保留地点编辑和路线功能。
- `editor.js` 负责手动选点、地图标记、自建卡片、排序和撤销。每个日期在当前浏览器保存最多 5 条路线、每条 8 个地点，以及最近 20 条对话。撤销历史只在当前页面有效。清空一天会保留航班信息和自建地点。
- 公开页面不包含住宿地址。自建地点、收藏和对话保存在浏览器 localStorage 中，未跨设备同步。清除站点存储会移除这些数据。同域其他页面也能读取该存储，勿输入敏感信息。

## 地图数据

[Leaflet 1.9.4](https://leafletjs.com/) 的授权见 leaflet-LICENSE。插画模式由 `atlas.js` 在本地绘制，在老圣胡安、市区、V 岛、C 岛与部分雨林区域提供较细街道。主岛其余区域主要展示干道。触屏用双指缩放。桌面可以点一下地图再滚动，或直接按住 Ctrl / ⌘ 滚动。标准街道模式在线读取 OpenStreetMap 瓦片。请遵守 [瓦片使用政策](https://operations.osmfoundation.org/policies/tiles/)，不批量抓取瓦片。

`streets.js` 和 `route-data.js` 为 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) 的衍生数据库，依据 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 开放。源数据来自 [Geofabrik Puerto Rico](https://download.geofabrik.de/north-america/us/puerto-rico.html)。可用下列命令在本地重新提取、简化并编码道路、海岸线和选定街区的建筑。

```sh
python3 -m pip install osmium shapely
python3 tools/streets.py /path/to/puerto-rico-latest.osm.pbf
python3 tools/walks.py /path/to/puerto-rico-latest.osm.pbf
```

`routes.js` 利用本地步行路网生成路线。实线为估算路径，虚线为点位连接或无可用路网的示意，跨岛不连线。时间不含停留、等车或渡船。请以现场标识和通行情况为准。Google Maps 移动网页版可能只保留前三个经停点。

## 可选 Google 底图

Google Maps 搜索和地点链接无需密钥。若要使用 Google Maps JavaScript API 底图，在已绑定结算账户的 Cloud 项目中启用该服务，生成仅限该 API 且仅限 `https://toooonyliu.github.io/*` 的浏览器密钥。跨域请求通常只传来源域。将受限的浏览器密钥配置给 `app.js` 的 `mapsBrowserKey` 并更新资源版本。浏览器中的值对访问者可见，请勿使用服务端密钥。

`google.js` 提供配色和图钉覆盖物。默认留空时只用 Leaflet。若 Google 授权或加载失败，也回退到 Leaflet。详见 [Google Maps 文档](https://developers.google.com/maps/documentation/javascript/get-api-key)。

旧版兼容文件 land.js 采用 Natural Earth 1:10m Land 和美国 Census 县界（Plotly geojson-counties-fips）简化数据，当前页面不再加载。

## 航班和听写

- `flights.js` 只在 15 日和 21 日展示城市、落地或起飞时间，展开后可按航段跳转至 FlightStats。预订码不参与跟踪。
- `boarding.js` 包含经过 AES-256-GCM 认证加密的预订信息。去程调整后只显示返程预订码。同行卡在浏览器中解锁。口令从网址片段中立即移除，不写入 localStorage。关闭页面或上锁后需重新打开同行卡。勿将同行卡、口令或私人版提交到仓库。
- `voice.js` 在用户点击后启动浏览器中文听写。识别服务可能在线处理语音。网站不保存录音，用户可修改文本再发送。没有浏览器听写支持时，可改用系统键盘的麦克风。

## 规划服务

`service/server.mjs` 是单独运行的 Node.js HTTP 服务，静态页面无需它也可以使用。`node --test service/server.test.mjs` 用模拟响应检查鉴权、跨域和路线约束。生产端通过环境变量读取模型凭据和独立的同行人访问令牌校验值。服务仅接受指定来源和通过认证的请求，有请求频率限制。模型上下文只包括公共地点表、用户发送的文字、最近六条消息、天气及内置地点编号。模型无法读取航班预订码。assistant.js 只在 HTTPS 页面解锁同行权限后检查 Render 的 /health。服务准备好后，仍需用户明确开启 AI 才会发送请求。生产端未配置密钥时仅提供本地规则。
