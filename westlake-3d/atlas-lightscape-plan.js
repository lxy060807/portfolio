import { getPlans, solarPosition, solarTimes, timeLabel } from './atlas-checkin-timing.js?v=20261203-lightscape';

export const lakeCenter = [120.142, 30.248];
export const boatSource = 'https://hznews.hangzhou.com.cn/chengshi/content/2026-02/14/content_9178447_2.htm';
export const boatApproach = [120.1397001, 30.2309416];
const directionNames = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];
const degrees = angle => angle * 180 / Math.PI;
const direction = angle => directionNames[Math.round(degrees(angle) / 45 + 8) % 8];
const shootingMinutes = 6;

const viewpoints = {
  'beishan-xiling-view':{ image:'beishan-xiling-autumn' },
  'gushan-chenghuang-night':{ image:'gushan-chenghuang-view' },
  'jindai-bridge':{ image:'jindai-lotus' },
  'yongjin-bridge':{ image:'yongjin-shore' },
  'xiling-bridge':{ name:'西泠桥', image:'xiling-lightscape', area:'北岸 · 孤山路转角',
    purpose:'西泠朝阳', sun:true },
  'changqiao-xiying':{ name:'长桥 · 夕影亭', image:'changqiao-sunset', area:'南岸 · 夕影亭旁临湖步道',
    purpose:'雷峰夕照', view:[120.145013,30.2338841] },
  'santan-pavilion':{ name:'我心相印亭', image:'moon-towers', area:'小瀛洲 · 亭边南侧',
    purpose:'三塔入镜', view:[120.13978,30.23952] },
  'jixian-lakeside':{ name:'集贤亭旁', image:'jixian-sunset',
    area:'东岸 · 湖滨步道', purpose:'湖面与远山', view:[120.148,30.249] },
  'pinghu-platform':{ name:'平湖秋月', image:'pinghu',
    area:'北岸 · 临湖观景区', purpose:'湖面远景', view:[120.143,30.245] },
  'yuguwan-jihong-view':{ name:'浴鹄湾 · 霁虹桥', image:'yuguwan',
    area:'南岸 · 沿湾步道', purpose:'湖湾与廊桥' },
  'huagang-fish-pool':{ name:'花港观鱼 · 红鱼池', image:'huagang-red-pond',
    area:'南岸 · 红鱼池旁', purpose:'园林与倒影' }
};

export function lightscapeDestinations(features) {
  return features.map(feature => {
    const p = feature.properties;
    const coordinates = feature.geometry.coordinates;
    const curated = viewpoints[feature.id];
    return {
      id:feature.id, feature, coordinates,
      name:p.name, area:p.area, image:p.photoKey, ...curated,
      routeAnchor:feature.id === 'santan-pavilion' ? boatApproach
        : ['walk','hike'].includes(p.arrivalMode) ? coordinates : null
    };
  });
}

function viewDirection(spot, date, minute) {
  if (spot.sun) return '朝' + direction(solarPosition(date, minute, spot.coordinates).azimuth) + '拍朝阳';
  if (!spot.view) return '沿临水步道寻找构图';
  const [x,y] = spot.coordinates;
  const bearing = Math.atan2((spot.view[0] - x) * .864, spot.view[1] - y);
  return '朝' + direction(bearing) + '取景';
}

function canOfferWindow(spot, timing) {
  if (spot.id === 'taiziwan-tulips' && timing.seasonal) return false;
  const weatherSensitive = spot.feature.properties.arrivalMode === 'hike' || ['dawn','sunset'].includes(timing.period);
  return !(weatherSensitive && timing.rain >= 55);
}

function nextDeparture(land, date, minute, budget, stay, forecast) {
  const tomorrow = new Date(Date.parse(date + 'T00:00:00Z') + 86400000).toISOString().slice(0, 10);
  for (const day of [date, tomorrow]) {
    const after = day === date ? minute + 6 : 0;
    const choices = [];
    for (const option of land) {
      const walk = option.walk.minutes;
      if (walk + stay > budget) continue;
      const timing = day === date ? option.timing : getPlans(option.spot.feature, day, forecast)[0];
      if (!canOfferWindow(option.spot, timing)) continue;
      const start = Math.max(after, timing.from - walk);
      if (start + walk + stay <= timing.to) choices.push({ date:day, minute:start });
    }
    if (choices.length) return choices.sort((a,b) => a.minute - b.minute)[0];
  }
  return null;
}

export function chooseLightscape(spots, reach, { date, minute, budget, forecast, island }) {
  const horizon = minute + budget;
  const { sunrise, sunset } = solarTimes(date, lakeCenter);
  const options = spots.filter(spot => !spot.feature.properties.catalogueOnly).map(spot => {
    const walk = reach?.routes.get(spot.id);
    const timing = getPlans(spot.feature, date, forecast)[0];
    const arrive = walk ? minute + walk.minutes : Infinity;
    const shoot = Math.max(arrive, timing.from);
    return { spot, walk, timing, arrive, shoot, source:timing.source,
      facing:viewDirection(spot, date, Math.min(timing.to, shoot)),
      wait:Math.max(0, timing.from - arrive) };
  });

  if (island) {
    const boat = options.find(option => option.spot.id === 'santan-pavilion');
    if (!boat) return null;
    return { ...boat, type:'boat', source:boatSource };
  }

  const land = options.filter(option => option.walk && option.spot.id !== 'santan-pavilion');
  const fit = land.filter(option => option.shoot + shootingMinutes <= Math.min(option.timing.to, horizon)
    && canOfferWindow(option.spot, option.timing));
  const score = option => (option.timing.rain >= 55 ? 63 : 0)
    + (option.spot.sun || option.spot.id === 'changqiao-xiying' ? 0 : 12)
    + option.walk.minutes + option.wait * 1.5;
  fit.sort((a,b) => score(a) - score(b));
  const best = fit[0];
  if (best) return { ...best, type:'window' };

  const fallback = land.filter(option => ['changqiao-xiying','xiling-bridge','jixian-lakeside',
    'pinghu-platform','yuguwan-jihong-view'].includes(option.spot.id))
    .filter(option => option.arrive >= sunrise - 5 && option.arrive + shootingMinutes <= Math.min(horizon, sunset + 16))
    .sort((a,b) => a.walk.minutes - b.walk.minutes)[0];
  const later = nextDeparture(land, date, minute, budget, shootingMinutes, forecast);
  if (fallback) {
    return { ...fallback, type:'shore', later,
      source:fallback.spot.feature.properties.contextSources[0],
      facing:fallback.spot.sun ? '沿桥边临湖步道取景' : fallback.facing };
  }
  return { type:'empty', later };
}

export function inspectLightscape(spot, reach, date, minute, forecast) {
  if (!spot) return null;
  const walk = reach?.routes.get(spot.id);
  const p = spot.feature.properties;
  const timing = p.catalogueOnly ? null : getPlans(spot.feature, date, forecast)[0];
  const arrive = walk ? minute + walk.minutes : null;
  const viewMinute = timing ? Math.min(timing.to, Math.max(timing.from, arrive ?? minute)) : minute;
  return {
    type:'catalogue', spot, walk, timing,
    arrive,
    source:p.positionSource.url,
    facing:spot.sun || spot.view ? viewDirection(spot, date, viewMinute) : p.notes
  };
}

export function arrivalClock(minute) {
  return (minute >= 1440 ? '次日 ' : '') + timeLabel(minute % 1440);
}

export function shootingStatus(plan, minute, budget) {
  if (!plan?.timing || !plan.walk || !['walk','hike'].includes(plan.spot.feature.properties.arrivalMode)) return '';
  const { from, to } = plan.timing;
  const shoot = Math.max(plan.arrive, from);
  if (shoot + shootingMinutes > to) return '来不及赶上拍摄窗口';
  if (shoot + shootingMinutes > minute + budget) return '拍摄窗口超出可用时间';
  if (shoot > plan.arrive) return '到达后等约 ' + (shoot - plan.arrive) + ' 分钟';
  return '到达时在建议时段';
}
