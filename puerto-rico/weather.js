// SJU forecast grid cells verified via api.weather.gov/points/{lat},{lon}.
(() => {
  'use strict';
  const spots = new Map([
    ['juan', ['圣胡安', 18.452, -66.052, '166,130']],
    ['rain', ['云盖雨林', 18.30, -65.79, '188,117']],
    ['culebra', ['C 岛', 18.32, -65.31, '228,119']],
    ['vieques', ['V 岛', 18.10, -65.47, '215,99']]
  ]);
  // Puerto Rico observes Atlantic Standard Time year-round, independent of device time zone.
  const local = ms => new Date(ms - 4 * 3600000).toISOString();
  const stamp = ms => local(ms).slice(5,16).replace('-', '/').replace('T',' ') + ' AST';
  const cache = new Map();

  function load(url) {
    const cached = cache.get(url);
    if (cached && cached.expires > Date.now()) return cached.promise;
    const request = {expires: Date.now() + 15 * 60000};
    request.promise = (async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      try {
        const response = await fetch(url, {signal: controller.signal, credentials: 'omit'});
        if (!response.ok) throw new Error('Weather unavailable');
        return {data: await response.json(), fetched: Date.now()};
      } finally {
        clearTimeout(timer);
      }
    })().catch(() => {
      request.expires = Date.now() + 30000;
      return null;
    });
    cache.set(url, request);
    return request.promise;
  }

  function describe(text) {
    if (/thunder/i.test(text)) return '雷雨';
    if (/isolated|slight chance/i.test(text) && /rain|showers/i.test(text)) return '局部阵雨';
    if (/showers/i.test(text)) return '阵雨';
    if (/rain|drizzle/i.test(text)) return '有雨';
    if (/fog|mist|haze/i.test(text)) return '有雾';
    if (/overcast|mostly cloudy|^cloudy/i.test(text)) return '阴天';
    if (/partly|cloud|mostly sunny/i.test(text)) return '多云';
    if (/sunny|clear/i.test(text)) return '晴';
    if (/wind|breez/i.test(text)) return '大风';
    return '气温';
  }
  function codeLabel(code) {
    if (code >= 95) return '雷雨';
    if (code >= 80) return '阵雨';
    if (code >= 61) return '有雨';
    if (code >= 51) return '毛毛雨';
    if (code >= 45) return '有雾';
    return code <= 1 ? '晴' : code===3 ? '阴天' : '多云';
  }

  window.getTripWeather = async function getTripWeather(date, region) {
    const spot = spots.get(region);
    const [name, lat, lon, grid] = spot || [];
    const source = spot ? 'https://forecast.weather.gov/MapClick.php?lat=' + lat + '&lon=' + lon : 'https://www.weather.gov/sju/';
    const empty = {label:'暂无预报', summary:'暂时无法获取预报，请查看当地气象局。', rain:false, windy:false, source, updated:'', available:false, region, date};
    try {
      const day = Date.parse(date + 'T00:00:00Z');
      if (!spot || !Number.isFinite(day) || new Date(day).toISOString().slice(0,10) !== date) return empty;
      const ahead = (day - Date.parse(local(Date.now()).slice(0,10))) / 86400000;
      if (ahead < 0) return {...empty, label:'日期已过', summary:'该日已过，未提供历史天气。'};
      if (ahead > 13) return {...empty, summary:'超出预报范围，临近出行再查。'};

      function result(condition, temp, probability, speed, period, updated, link) {
        const rain = condition.includes('雨') || probability >= 40;
        const windy = speed >= 30;
        const details = [name + ' ' + period, '降雨 ' + Math.round(probability) + '%', '风速约 ' + Math.round(speed) + ' km/h'];
        let advice = '';
        if (condition === '雷雨') advice = '雷雨时暂停户外活动。';
        else if (region === 'rain' && (windy || rain)) advice = '出发前问向导水位和步道情况。';
        else if (windy) advice = '风较强，出海前确认海况。';
        else if (rain) advice = '带轻便雨具。';
        return {...empty, available:true, condition, period, temperature:Math.round(temp),
          probability:Math.round(probability),speed:Math.round(speed),label:condition + ' · ' + Math.round(temp) + '°C',
          summary:details.join(' · ') + (advice ? '。' + advice : ''), rain, windy, source:link, updated};
      }

      // The group first lands after 23:00. Use the night of arrival, not the preceding afternoon.
      if (ahead < 8) {
        const nws = (await load('https://api.weather.gov/gridpoints/SJU/' + grid + '/forecast'))?.data?.properties;
        const issued = Date.parse(nws?.updateTime);
        const age = Date.now() - issued;
        const p = nws?.periods?.find(p => p.startTime.slice(0,10) === date &&
          (date==='2026-12-14' ? !p.isDaytime : p.isDaytime || ahead === 0) && Date.parse(p.endTime) > Date.now());
        const pop = p?.probabilityOfPrecipitation?.value;
        const speed = Math.max(...(p?.windSpeed?.match(/\d+/g) || [])) * 1.609344;
        if (age >= -300000 && age < 18 * 3600000 && [p?.temperature,pop,speed].every(Number.isFinite)) {
          const temp = p.temperatureUnit === 'F' ? (p.temperature-32)*5/9 : p.temperature;
          return result(describe(p.shortForecast), temp, pop, speed, p.isDaytime ? '白天' : '夜间', 'NWS · ' + stamp(issued), source);
        }
      }

      // Open-Meteo supplies daily maxima, not the probability for a single daylight period.
      const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon +
        '&daily=temperature_2m_max,weather_code,precipitation_probability_max,wind_speed_10m_max&timezone=America%2FPuerto_Rico&forecast_days=14';
      const response = await load(url);
      const daily = response?.data?.daily;
      const i = daily?.time?.indexOf(date);
      if (!(i >= 0) || daily.time[0] !== local(Date.now()).slice(0,10)) return empty;
      const values = [daily.weather_code[i], daily.temperature_2m_max[i], daily.precipitation_probability_max[i], daily.wind_speed_10m_max[i]];
      if (!values.every(Number.isFinite)) return empty;
      const [code, temp, pop, speed] = values;
      return result(codeLabel(code), temp, pop, speed, '全天峰值', 'Open-Meteo · ' + stamp(response.fetched) + ' 获取', url);
    } catch {
      return empty;
    }
  };
})();
