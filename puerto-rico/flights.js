'use strict'
function flightPanel(day) {
  if(day!==1&&day!==7)return ""
  const arrival=day===1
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
  const hop=(from,to,code)=>{
    const href=`https://www.flightstats.com/v2/flight-tracker/${code.slice(0,2)}/${code.slice(2)}?year=2026&month=12&date=${arrival?15:21}`
    return `<a href="${href}" target="_blank" rel="noopener noreferrer">${from} → ${to} ↗</a>`
  }
  const line=(people,time,cities)=>`<div class="pass-line"><span>${people}</span><b>${time}</b><strong>${cities}</strong></div>`
  const travel=arrival?
    line('Delta · 06:10 起飞','13:54 抵达','匹兹堡 → 底特律 → 圣胡安'):
    line('Tony 和 Bobby','12:36 起飞','圣胡安 → 夏洛特 → 圣迭戈')+
    line('David','13:02 起飞','圣胡安 → 费城 → 匹兹堡')
  const tracking=arrival?`
    <div class="track-links delta-links">
      ${hop('DL 3857　PIT 06:10','DTW 07:12','DL3857')}
      <span>底特律转机 1 小时 18 分钟</span>
      ${hop('DL 1913　DTW 08:30','SJU 13:54','DL1913')}
    </div>
    <small>各机场当地计划时间。圣胡安比底特律快 1 小时。</small>
    <div class="transfer"><span>${paperSky(8)}</span><div>
      <strong>机场 → 民宿 · 约 10–20 分钟</strong>
      <small>车程约 7 公里，另留取行李和等车时间。</small></div>
      <button type="button" onclick="homeInfo()" aria-label="查看民宿位置">${icon('map')}</button>
    </div>
    <div id="crew-access" data-home></div>`:`
    <div class="track-links">${hop('圣胡安','夏洛特','AA3059')+hop('夏洛特','圣迭戈','AA1740')+
      hop('圣胡安','费城','AA419')+hop('费城','匹兹堡','AA5017')}</div>
    <div class="flight-refs" data-refs="outbound"></div><div class="flight-refs" data-refs="outboundDavid"></div>
    <div id="crew-access"></div>
    <small>均为当地计划时间。动态通常在起飞前 3 天内可查。</small>`
  return `<section class="flights" aria-label="${arrival?'抵达圣胡安':'分组返程'}">
    <div class="pass-main">${arrival?plane:bag}<div>${travel}</div></div>
    <details class="track"><summary>${arrival?'航段追踪与机场接驳':'航段追踪与预订码'}</summary>
      ${tracking}
    </details>
  </section>`
}
