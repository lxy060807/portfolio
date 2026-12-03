const rad = Math.PI / 180;
const sources = {
  lotus: 'https://hzdaily.hangzhou.com.cn/hzrb/2026/07/28/article_detail_1_20260728A0711.html',
  sunrise: 'https://hznews.hangzhou.com.cn/wenti/content/2018-03/16/content_6822714.htm',
  sunset: 'https://hzdaily.hangzhou.com.cn/dskb/2025/08/27/article_detail_2_20250827A163.html',
  bridgeSunset: 'https://ori.hangzhou.com.cn/ornews/content/2026-11/20/content_9374611.htm',
  westMorning: 'https://hznews.hangzhou.com.cn/chengshi/content/2013-08/16/content_4855679.htm',
  spring: 'https://hznews.hangzhou.com.cn/chengshi/content/2026-03/05/content_9186311.htm',
  island: 'https://hznews.hangzhou.com.cn/chengshi/content/2020-11/03/content_7845329.htm',
  towerNight: 'https://commons.wikimedia.org/wiki/File:2014.11.21.184448_Chenghuangmiao_night_Wushan_Xihu_Hangzhou.jpg'
};
export const periods = { dawn:'清晨', day:'白天', sunset:'日落', night:'入夜' };
const plans = {
  'jixian-lakeside': ['sunset', '面向西湖和西山，傍晚可拍远山剪影与湖面倒影。', sources.sunset],
  'yongjin-bridge': ['sunset', '太阳西斜时，沿桥边步道拍桥景与湖面。', sources.sunset],
  'broken-bridge': ['early', '晨光下适合拍白堤和水面，夏季荷花开放时可带上荷塘前景。', sources.lotus],
  'jindai-bridge': ['early', '沿白堤拍柳树、桥与湖面，夏季也可留意沿堤荷花。', sources.lotus],
  'pinghu-platform': ['early', '清晨适合拍开阔湖面，夏季可从白堤一侧取荷塘远景。'],
  'beishan-xiling-view': ['early', '沿北山街临水步道回望西泠桥，用桥和湖岸形成前后景。'],
  'xiling-bridge': ['dawn', '晴天清晨到西泠桥附近拍朝阳，夏季可把荷叶带进前景。', sources.westMorning],
  'baoshi-hama-trail': ['dawn', '想拍西湖全景可选晨光。上山前确认步道条件，等天亮再走。', sources.sunrise],
  'quyuan-stela': ['early', '先拍景名碑和园林，夏季沿步道往荷区走，荷花清晨较舒展。', sources.lotus],
  'guozhuang-garden': ['day', '白天开放时进入园内拍花窗框景和池畔亭廊，夏季可留意荷花。'],
  'yuguwan-jihong-view': ['day', '白天沿临水步道拍霁虹桥和湖湾，阴天也可尝试拍水墨感构图。'],
  'huagang-fish-pool': ['day', '上午沿红鱼池走一圈，拍鱼群、池畔花木和水面倒影。'],
  'taiziwan-tulips': ['day', '上午入园拍花景。樱花和郁金香是春季题材，出发前查当年花况和预约。', sources.spring],
  'changqiao-xiying': ['sunset', '建议在日落前抵达亭边步道，朝雷峰塔方向拍逆光和倒影。', sources.bridgeSunset],
  'santan-pavilion': ['day', '建议乘日间游船登岛，从亭边看三座石塔。去程和返程以当日船班为准。', sources.island],
  'gushan-chenghuang-night': ['night', '可从孤山路远拍城隍阁亮灯后的轮廓，先核对当天亮灯安排。', sources.towerNight],
  'wushan-chenghuang': ['day', '白天拍建筑层檐，入阁前确认当天开放时间。']
};

const localDateTime = new Intl.DateTimeFormat('en', {
  timeZone:'Asia/Shanghai', year:'numeric', month:'2-digit', day:'2-digit',
  hour:'2-digit', minute:'2-digit', hourCycle:'h23'
});

export function hangzhouClock(now = new Date()) {
  const fields = Object.fromEntries(localDateTime.formatToParts(now).map(part => [part.type, part.value]));
  return { date:[fields.year, fields.month, fields.day].join('-'), minute:Number(fields.hour) * 60 + Number(fields.minute) };
}

export function hangzhouDate() { return hangzhouClock().date; }

function solarParameters(date, minute) {
  const [year, month, day] = date.split('-').map(Number);
  const elapsed = (Date.UTC(year, month - 1, day) - Date.UTC(year, 0, 1)) / 86400000;
  const yearDays = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86400000;
  const angle = 2 * Math.PI * (elapsed + (minute - 720) / 1440) / yearDays;
  const equation = 229.18 * (.000075 + .001868 * Math.cos(angle) - .032077 * Math.sin(angle)
    - .014615 * Math.cos(2 * angle) - .040849 * Math.sin(2 * angle));
  const declination = .006918 - .399912 * Math.cos(angle) + .070257 * Math.sin(angle)
    - .006758 * Math.cos(2 * angle) + .000907 * Math.sin(2 * angle)
    - .002697 * Math.cos(3 * angle) + .00148 * Math.sin(3 * angle);
  return { equation, declination };
}

// NOAA fractional-year formula, evaluated at local noon. UTC+8 in Hangzhou.
export function solarTimes(date, [longitude, latitude]) {
  const { equation, declination } = solarParameters(date, 720);
  const hourAngle = Math.acos(Math.cos(90.833 * rad) / (Math.cos(latitude * rad) * Math.cos(declination))
    - Math.tan(latitude * rad) * Math.tan(declination)) / rad;
  const noon = 720 - 4 * longitude - equation + 480;
  return { sunrise:Math.round(noon - 4 * hourAngle), sunset:Math.round(noon + 4 * hourAngle) };
}

export function solarPosition(date, minute, [longitude, latitude]) {
  const { equation, declination } = solarParameters(date, minute);
  const localHour = ((minute + equation + 4 * longitude - 480) / 4 - 180) * rad;
  const lat = latitude * rad;
  const elevation = Math.asin(Math.sin(lat) * Math.sin(declination)
    + Math.cos(lat) * Math.cos(declination) * Math.cos(localHour));
  const azimuth = (Math.atan2(Math.sin(localHour), Math.cos(localHour) * Math.sin(lat)
    - Math.tan(declination) * Math.cos(lat)) + Math.PI) % (2 * Math.PI);
  return { elevation, azimuth };
}

export function distanceKm([lonA, latA], [lonB, latB]) {
  const a = Math.sin((latB - latA) * rad / 2) ** 2
    + Math.cos(latA * rad) * Math.cos(latB * rad) * Math.sin((lonB - lonA) * rad / 2) ** 2;
  return 12742.0176 * Math.asin(Math.sqrt(Math.min(1, a)));
}

export function timeLabel(minutes) {
  return [Math.floor(minutes / 60), minutes % 60].map(value => String(value).padStart(2, '0')).join(':');
}

export function getPlans(spot, date, forecast) {
  const { sunrise, sunset } = solarTimes(date, spot.geometry.coordinates);
  const month = Number(date.slice(5, 7));
  const [kind, note, source] = plans[spot.id] ?? ['day', '白天到访，按当日开放安排。'];
  const windows = {
    early: { period:'dawn', from:Math.max(360, sunrise), to:510 },
    dawn: { period:'dawn', from:sunrise, to:sunrise + 55 },
    day: { period:'day', from:540, to:660 },
    sunset: { period:'sunset', from:sunset - 50, to:sunset + 14 },
    night: { period:'night', from:sunset + 20, to:sunset + 65 }
  };
  const choices = [{ ...windows[kind], note, source:source ?? spot.properties.contextSources[0] }];
  return choices.map(window => {
    const samples = [];
    if (forecast) {
      for (const [index, time] of forecast.time.entries()) {
        if (!time.startsWith(date)) continue;
        const minute = Number(time.slice(11, 13)) * 60;
        if (minute + 30 >= window.from && minute - 30 < window.to) {
          const rain = forecast.precipitation_probability[index];
          const cloud = forecast.cloud_cover[index];
          if (Number.isFinite(rain) && Number.isFinite(cloud)) samples.push({ rain, cloud });
        }
      }
    }
    const rain = samples.length ? Math.max(...samples.map(sample => sample.rain)) : null;
    const cloudy = samples.length > 0 && samples.every(sample => sample.cloud >= 85);
    let weather = '';
    if (rain !== null) {
      weather = '时段降水概率最高 ' + rain + '%';
      if (rain >= 55 && spot.properties.arrivalMode === 'hike') weather += ' · 山路湿滑时改走湖岸';
      else if (rain >= 55 && window.period === 'sunset') weather += ' · 晚霞可能受影响';
      else if (cloudy && window.period === 'sunset') weather += ' · 云量较高';
    }
    return { ...window, rain, weather, seasonal:kind === 'early' && month >= 6 && month <= 8
      ? '夏季可兼顾赏荷' : spot.id === 'taiziwan-tulips' && (month < 3 || month > 4)
          ? '当前日期在常见春季花期以外' : '' };
  });
}
