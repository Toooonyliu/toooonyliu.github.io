'use strict'
function flightPanel(day) {
  const plane = `<svg class="flights-art" aria-hidden="true" viewBox="0 0 72 64">
    <g transform="rotate(-19 36 32)">
      <path fill="#1456ae" d="m31 29-9-21 9 1 19 20z"/>
      <path fill="#3482d4" d="m31 29-9-21 7 2 10 18z"/>
      <path fill="#dd3618" d="M10 31 4 12l9 1 14 18z"/>
      <path fill="#fa5722" d="m4 12 8 1 7 11-10 1z"/>
      <path fill="#f9cf43" d="m6 17 10 1 2 4-11-1z"/>
      <path fill="#1364b8" d="m7 28 43-3q9-1 16 8l2 4-6 4-38 1-14-5z"/>
      <path fill="#fcebd3" d="m6 27 44-3q8-1 14 6l4 6-49 1z"/>
      <path fill="#9ccef2" d="m12 30 11-1-7 6-12 6-3-3z"/>
      <path fill="#094e9d" d="M54 25q5 0 10 6l-9-1z"/>
      <path fill="#ffbe19" d="m29 36 19-2-20 23-10-1z"/>
      <path fill="#f46619" d="m18 56 11-20 7 2-11 17z"/>
      <path fill="#084596" d="m24 30 3-1v4l-3 1zm7-1 3-1v4l-3 1zm7-1h3v4h-3zm7 0h3v4h-3z"/>
    </g>
  </svg>`
  const bag = `<svg class="flights-art" aria-hidden="true" viewBox="0 0 72 64">
    <g transform="rotate(8 36 32)">
      <path fill="none" stroke="#45392f" stroke-width="5" d="M26 19 27 7l17 1 1 12"/>
      <path fill="#163049" d="M16 52h7v8l-6 1zm34 0 6-1v8l-7 1z"/>
      <path fill="#e28a12" d="M10 20q0-5 7-5l43 1 5 4 1 31-3 5H13l-5-5z"/>
      <path fill="#ffcb23" d="m7 21 5-6 44 1 4 7-2 28-8 3-40-1-4-6z"/>
      <path fill="#f5a021" d="m7 36 50 7-2 9-44 1-5-6z"/>
      <path fill="#9a4c22" d="M16 15h6l-2 38h-6zm30 1h6l-1 38h-6z"/>
      <path fill="#ea3f26" d="m24 33 17-6 3 12-16 7z"/>
      <path fill="#fff5e4" d="m25 35 17-6v2l-16 6zm1 4 17-6v2l-16 6z"/>
      <path fill="#164bac" d="m24 33 12 2-8 11z"/>
      <path fill="#ffefe2" d="m28 35 1 1 2 1-2 1-1 2v-2l-2-1 2-1z"/>
      <path fill="#ef5536" d="m44 13 9 3 7 9-8 6-9-11z"/>
      <circle cx="47" cy="17" r="1.8" fill="#fff"/>
    </g>
  </svg>`
  const leg=(num,from,start,to,end)=>{
    const carrier=num.slice(0,2)
    const href=`https://www.flightstats.com/v2/flight-tracker/${carrier}/${num.slice(2)}?year=2026&month=12&date=${carrier==='WN'?14:21}`
    return `<a class="flights-leg" href="${href}" target="_blank" rel="noreferrer noopener" aria-label="追踪 ${num}，${from} 至 ${to}">
      <b>${num} ↗</b><span>${from} <time>${start}</time></span><span>→</span><span>${to} <time>${end}</time></span></a>`
  }
  return `<details class="flights"${day===0||day===7||flightAccess.initial?' open':''}>
    <summary>
      <span class="flights-chip">${plane}<span><small>12/14 · 抵达 SJU</small><strong>23:25</strong></span></span>
      <span class="flights-chip">${bag}<span><small>12/21 · 分组起飞</small><strong>12:36 <em>/</em> 13:02</strong></span></span>
      <span class="flights-toggle" aria-hidden="true"></span>
    </summary>
    <div class="flights-info">
      <section>
        <h3>12/14 · 三人同行</h3><p>匹兹堡 → 巴尔的摩 → 圣胡安</p>
        ${leg('WN3639','PIT','16:00','BWI','17:05')}
        ${leg('WN2250','BWI','18:15','SJU','23:25')}
        <p>巴尔的摩转机 1 小时 10 分</p>
        <div class="flight-refs" data-refs="inbound"></div>
      </section>
      <section>
        <h3>12/21 · Tony 和 Bobby</h3><p>圣胡安 → 夏洛特 → 圣迭戈</p>
        ${leg('AA3059','SJU','12:36','CLT','15:39')}
        ${leg('AA1740','CLT','16:51','SAN','18:59')}
        <p>夏洛特转机 1 小时 12 分</p>
        <div class="flight-refs" data-refs="outbound"></div>
      </section>
      <section>
        <h3>12/21 · David</h3><p>圣胡安 → 费城 → 匹兹堡</p>
        ${leg('AA419','SJU','13:02','PHL','16:20')}
        ${leg('AA5017','PHL','17:10','PIT','18:38')}
        <p>费城转机 50 分钟 · 第二段由 American Eagle 执飞</p>
        <div class="flight-refs" data-refs="outboundDavid"></div>
      </section>
    </div>
    <div id="crew-access"></div>
    <p class="flights-zone">均为当地计划时间。点航班号查动态，通常在起飞前 3 天内可查。<br>
    <a href="https://www.southwest.com/air/flight-status/" target="_blank" rel="noreferrer">西南航空 ↗</a>　<a href="https://www.aa.com/travelInformation/flights/status" target="_blank" rel="noreferrer">美国航空 ↗</a></p>
  </details>`
}
