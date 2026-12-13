# Puerto Rico · 波多黎各

2026 年 12 月 14–20 日的三人行程和圣胡安指南。网站沿用 [Kansai Table](https://toooonyliu.github.io/kansai-table/) 的版式，使用原创 AI 剪纸插画。

## 运行与更新

用 `python3 -m http.server 8000` 从本目录提供静态文件。无构建步骤。可直接链接到 `#explore` 和 `#map`。

- `app.js` 保存旅伴和交互逻辑。`heads.webp` 中依次是蛙、鹦鹉、海龟。旅伴资料中的 portrait 决定头像。
- `places.js` 以固定数字 ID 关联行程与本地收藏。内置地点只在末尾添加。每条指南记录包含来源和查阅时的资料，Google 评分来自 Wanderlog 转引（2026 年 12 月 13 日查阅）。书店 Librería Laberinto 使用官网地址和近似坐标。票价、开放时间和预报请出发前复核。
- `paper.webp` 和 `objects.webp` 各有 16 个图标。`art` 从 0 起按行编号。
- `trip.js` 提供每日对话界面。`local-plan.js` 按规则从指南中选点，支持“老城慢逛”“去掉第二站”“加一个酒吧”等短句。公开站当前使用本地规划，没有调用 OpenAI API。
- `weather.js` 以波多黎各日期获取美国国家气象局四个区域的预报，必要时使用 Open-Meteo。缓存 15 分钟。断网时保留地点编辑和路线功能。
- `editor.js` 负责手动选点、地图标记、自建卡片、排序和撤销。每个日期在当前浏览器保存最多 5 条路线、每条 8 个地点，以及最近 20 条对话。撤销历史只在当前页面有效。清空一天会保留已订雨林团和自建地点。
- 公开页面不包含住宿地址。自建地点、收藏和对话保存在浏览器 localStorage 中，未跨设备同步。清除站点存储会移除这些数据。同域其他页面也能读取该存储，勿输入敏感信息。

## 地图数据

[Leaflet 1.9.4](https://leafletjs.com/) 的授权见 leaflet-LICENSE。插画模式由 `atlas.js` 在本地绘制，在老圣胡安、市区、V 岛、C 岛与部分雨林区域提供较细街道。主岛其余区域主要展示干道。标准街道模式在线读取 OpenStreetMap 瓦片。请遵守 [瓦片使用政策](https://operations.osmfoundation.org/policies/tiles/)，不批量抓取瓦片。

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
