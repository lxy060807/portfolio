// A viewing suggestion belongs to a subject, not to the image's EXIF or its
// post date. The catalogue, location confidence and navigation stay untouched.
(() => {
  'use strict';
  const book = window.wlPhotoGuide;
  if (!book) return;
  // Three periods per month, inclusive. A key such as 63 means late June.
  // The public interface uses zero-based positions on one recurring year.
  const slot = key => (Math.floor(key/10)-1)*3+key%10-1;
  const month = i => Math.floor(i/3)+1;
  const label = i => month(i)+'月'+['上旬','中旬','下旬'][i%3];
  const current = () => {
    // A trip to Hangzhou always uses China Standard Time.
    const date = new Date(Date.now()+8*3600000);
    return date.getUTCMonth()*3 + Math.min(2,Math.floor((date.getUTCDate()-1)/10));
  };
  const span = (a,b) => {
    if(a===b) return label(a);
    if(month(a)===month(b)){
      return month(a)+'月'+(a%3===0 ? (b%3===2?'':'上中旬') : '中下旬');
    }
    return (a%3===0?month(a)+'月':label(a))+'至'+(b<a?'次年':'')+(b%3===2?month(b)+'月':label(b));
  };
  const evidence = {
    "plum": "https://jrsh.hangzhou.com.cn/content/2026-01/27/content_9169437.html",
    "cherry": "https://www.hzzx.gov.cn/cshz/content/2026-03/26/content_9197280.htm",
    "tulip": "https://mdaily.hangzhou.com.cn/dskb/2026/03/01/article_detail_2_20260301A081.html",
    "peach": "https://pic.hangzhou.com.cn/hzyx/content/content_9191373.html",
    "peony": "https://hznews.hangzhou.com.cn/shehui/content/2026-04/05/content_9201829.htm",
    "tea": "https://hznews.hangzhou.com.cn/chengshi/content/2026-04/04/content_9201606.htm",
    "water": "https://mdaily.hangzhou.com.cn/dskb/2025/05/26/article_detail_2_20250526A151.html",
    "green": "https://jrsh.hangzhou.com.cn/content/2024-05/25/content_8734465.html",
    "bamboo": "https://pic.hangzhou.com.cn/hzyx/content/content_8572380.html",
    "buds": "https://jrsh.hangzhou.com.cn/content/2026-05/25/content_9229131.html",
    "lotus": "https://hznews.hangzhou.com.cn/chengshi/content/2023-06/28/content_8565793.htm",
    "summer": "https://hznews.hangzhou.com.cn/chengshi/content/2026-06/09/content_9236221.htm",
    "mist": "https://ori.hangzhou.com.cn/ornews/content/2025-06/20/content_9021632.htm",
    "plane": "https://hwyst.hangzhou.com.cn/xwfb/content/2026-11/17/content_9372636.htm",
    "ginkgo": "https://hznews.hangzhou.com.cn/chengshi/content/2023-11/27/content_8649535.htm",
    "sunset": "https://ori.hangzhou.com.cn/ornews/content/2026-11/20/content_9374611.htm",
    "snow": "https://ori.hangzhou.com.cn/ornews/content/2026-01/20/content_9164937.htm",
    "color": "https://zjnews.zjol.com.cn/yc/qmt/202511/t20251110_31335858.shtml"
  };
  const entries = new Map();
  function add(numbers,subject,first,last,ref,tip,condition=''){
    const start=slot(first), end=slot(last);
    const rule={subject,start,end,span:span(start,end),ref,tip,condition};
    for(const n of numbers){
      if(entries.has(n))throw Error('Duplicate visit suggestion '+n);
      entries.set(n,rule);
    }
  }
  // Flowering is approximate even at the same site year to year.
  add([116],'孤山梅花',22,31,'plum','先看孤山梅园的花讯。暖冬可能早开，降温也会拖后。');
  add([7,22],'梅花',22,31,'plum','参考孤山的梅期，湛碧楼旁的红梅未必同步。');
  add([23,55,56],'樱花',33,41,'cherry','参考杭州中樱花期。花开后遇到风雨，花瓣会落得很快。');
  add([61],'樱花与郁金香',33,41,'tulip','想让两种花同框，先确认太子湾的樱花开了没有。');
  add([44,45,46,47,51],'桃花',33,41,'peach','白堤碧桃常在三月底、四月初开成片，盛花往往只有一周。');
  add([62],'牡丹',41,42,'peony','花港观鱼的牡丹分批开。四月中旬去，先看看晚花品种。');
  add([63],'春茶采摘',32,41,'tea','去龙井村看春茶，留意当年开采消息，沿茶园外的山路走。');
  add([65],'金光穿洞',51,63,'water','五月晴天的日出前后更值得等，太阳要正好照进桥洞。','晴天日出');
  add([10],'雨中浓荫',53,83,'green','想要亭外这一片深绿，等树荫浓了，挑小雨或雨刚停时。','小雨或雨后');
  add([13],'雨中竹林',61,83,'bamboo','竹林四季常绿。想看石阶透亮、竹色深浓，可以等夏雨刚停。','雨后');
  add([67],'初荷',53,62,'buds','后孤山往年五月底已有零星花苞。想看成片荷花，可以再等几周。');
  add([71],'盛开的荷花',63,82,'lotus','花开后再挑小雨天，才容易遇见湿漉漉的荷叶和桥上伞影。','小雨');
  add([68,73,74,75],'盛开的荷花',63,82,'lotus','想看花多、叶子铺满水面的荷塘，出发前再看一眼本周花讯。');
  add([82],'荷花与花窗',63,82,'lotus','花期之外，还要核对钱王祠当年是否布置了莲荷展。','看展期');
  add([69,76,85,2,70],'荷叶铺水',62,83,'summer','看荷叶可以比赏盛花稍早。各片荷塘的长势不完全一样。');
  add([19,87],'荷塘晚霞',61,83,'summer','荷叶只是前景。想看湖上彩霞，还要等傍晚西边云层透光。','傍晚有霞');
  add([72],'荷塘雾景',61,83,'mist','这是园内的喷雾效果，去之前问问景区当天是否开放。','园区喷雾');
  add([88],'金色法桐',112,122,'plane','北山街的法桐由绿转金，遇上大风，枝头的黄叶会少很多。');
  add([92],'银杏',113,121,'ginkgo','想看金黄的树冠，留意钱王祠的叶色，大风后可改拍满地落叶。');
  add([91],'水杉初染',111,113,'color','照片里还是黄绿相间。再晚一些，杨公堤的水杉会更红。');
  add([99],'枫叶与夕照',112,113,'sunset','长桥夕影亭旁的红枫变色较早，想拍塔影还要等晴朗的傍晚。','晴天傍晚');
  add([21,26,33,93,94,98],'红枫',113,122,'color','要等气温降下来，枫叶才会渐红。山谷和湖畔变色有先后。');
  add([25,27,28,30,31,32,40,89,90,96,97],'秋叶',112,122,'color','杭州的彩叶常到初冬才好看。出发前看看附近最近的实拍。');
  add([20,95],'薄雾与秋叶',112,122,'color','彩叶可以按时节等，雾气却不一定有。临行前再看看天气。','需薄雾');
  // A season from the catalogue is only a browsing range, not a
  // recorded flowering window or the date a photo was taken.
  const seasons = {
    spring:[31,53,'春景','同在春天，花开和发叶也有先后，建议先看近几天的实拍。'],
    summer:[61,83,'夏景','想看相似的湖光和树影，也要留意当天的云量和光线。'],
    autumn:[91,113,'秋景','叶色随当年气温变化，出发前先看附近的实拍。'],
    winter:[121,23,'冬景','同一处湖岸，晴天、阴天和雾天的景色各不相同。']
  };
  const visits = new Map();
  function of(item){
    if(visits.has(item.n))return visits.get(item.n);
    const authored=entries.get(item.n);
    let result;
    if(authored){
      result={...authored,url:evidence[authored.ref],kind:'seasonal'};
    }else if(!seasons[item.bucket]){
      const frame=({3:'石灯和远山的位置不随花期变化，挑能看清远山的日子。',29:'竹径的线条不靠花期，雨后石阶和竹叶更有层次。',35:'从高处看湖形，比起月份，更要看远处是否清晰。',36:'用寺窗框住雷峰塔，构图不依赖花期，要先确认开放情况。'})[item.n];
      result={kind:'unknown',span:'时节待核',subject:'',condition:'',frame,
        tip:frame||'这张图还没有可靠的时节线索。可以按出行日期看看其他实拍。'};
    }else{
      const [a,b,subject,tip]=seasons[item.bucket];
      const season=item.seasonText.replace('（推测）','');
      result={kind:'broad',start:slot(a),end:slot(b),span:season,subject,tip,condition:''};
      if(season==='晚春'){
        result.start=slot(42);
        result.tip='看叶片透亮的嫩绿，趁树叶刚舒展、还没长成浓荫时去。';
      }
      if(item.weather==='雪景'){
        result={...result,kind:'weather',subject:'雪景',span:'冬季有雪时',condition:'需降雪',url:evidence.snow,
          tip:'杭州冬天也很少积雪。先看降雪预报和现场照片，再决定是否出发。'};
      }else if(item.weather==='雨景'){
        result.condition='小雨';
        result.tip=[6,11,12].includes(item.n)?'想在细雨中看游船，出发前要再确认当天是否开船。':'想看水边的伞影和雨丝，可以挑一场小雨。';
      }else if([37,100,64,86].includes(item.n)){
        result.condition=({37:'阳光穿洞',100:'晴天日出',64:'朝霞',86:'晴天日落'})[item.n];
        result.tip=item.n===100||item.n===37?'阳光穿过桥洞还取决于太阳方位和站位，先确认日照方向。':'霞光取决于当天的云层，仅凭月份无法判断。';
      }
    }
    if(result.kind==='broad'&&!item.seasonText.includes('晚春')){
      // Months are just the conventional season, not a narrower claim.
      result.span=({spring:'3至5月',summer:'6至8月',autumn:'9至11月',winter:'12月至次年2月'})[item.bucket];
    }
    result.caption=result.span+(result.kind==='broad'?(item.inferred?'（推测）':'（季节参考）'):'');
    visits.set(item.n,result);
    return result;
  }
  const valid=i=>Number.isInteger(i)&&i>=0&&i<36;
  const contains=(v,i)=>valid(i)&&Number.isInteger(v.start)&&
    (v.start<=v.end ? i>=v.start&&i<=v.end : i>=v.start||i<=v.end);
  function compare(item,i){
    const v=of(item);
    if(!valid(i)||v.kind==='unknown')return '时节待核';
    if(v.kind==='weather')return contains(v,i)?'还要等降雪':'不在常见雪季';
    if(v.kind==='broad'){
      return contains(v,i)?(item.inferred?'季节可能相近':'同季参考'):'与照片季节不同';
    }
    if(contains(v,i)){
      if(v.ref==='lotus'&&i===slot(82))return '盛花期渐近尾声';
      if(v.ref==='peony'&&i===slot(42))return '可以看晚开的牡丹';
      if(v.ref==='green'||v.ref==='bamboo')return '适合看浓绿';
      return '在往年观赏期内';
    }
    if(v.ref==='lotus'&&i===slot(62))return '可能已有早花';
    if(v.ref==='lotus'&&i===slot(83))return '可能还有晚荷';
    if(v.ref==='lotus'&&i<slot(53))return '看盛荷还早';
    if(v.ref==='lotus')return i<slot(62)?'或有初荷，盛花还早':'盛荷多已谢';
    if(v.ref==='green'&&i>=slot(41)&&i<slot(53))return '多是新绿，浓荫还早';
    if(v.ref==='bamboo')return '竹林常绿，也可等雨后';
    if(v.ref==='green')return '未必有盛夏的浓荫';
    if(v.ref==='cherry'&&i===slot(42))return '中樱可能已谢';
    if(v.ref==='plum'&&i===slot(21))return '可能已有早梅';
    if(v.ref==='buds'&&i>slot(62)&&i<=slot(82))return '可改看盛开的荷花';
    const ahead=(v.start-i+36)%36, past=(i-v.end+36)%36;
    if(ahead===1)return '比往年稍早';
    if(past===1)return '比往年稍晚';
    if(Math.min(ahead,past)>10)return '不在常见观赏期';
    return ahead<past?'去得有些早':'往年这时已过季';
  }
  // A broad or conditional suggestion must never be presented as the
  // same confidence as a documented local viewing window.
  const highlights=[10,71,23,94,116,65,62,14,88,67,60,99,61,92,13,68,44,91,63,78,101,77,8,37,100,90,95];
  const rank=item=>{
    const index=highlights.indexOf(item.n);
    return index<0?highlights.length+item.order:index;
  };
  function group(item){
    const v=of(item);
    if(v.kind==='unknown')return 4;
    if(v.kind==='weather')return 3;
    if(v.kind==='broad')return 2;
    return v.condition?1:0;
  }
  function order(a,b,date){
    if(valid(date)){
      const diff=group(a.item)-group(b.item);
      if(diff)return diff;
    }
    return Number(!a.p.id)-Number(!b.p.id)||rank(a.item)-rank(b.item);
  }
  // A local seasonal lead is kept separate from the photographs. There is
  // no verified photograph or camera position for these blossoms here.
  const autumnTip={
    title:'满觉陇寻桂',
    text:'九、十月可以留意桂花消息。高温会推迟花期，出发前先查当年的花讯。',
    url:'https://ori.hangzhou.com.cn/ornews/content/2026-10/09/content_9331319.htm'
  };
  const localTip=i=>valid(i)&&[9,10].includes(month(i))?autumnTip:null;
  // Search words never enter the source photo's caption or route query.
  const terms={plum:'梅花 赏梅',cherry:'樱花 赏樱',tulip:'樱花 郁金香',peach:'桃花 桃红柳绿',
    tea:'春茶 采茶 龙井',green:'绿意 绿荫 浓绿 树林 森林 雨中绿意 雨中森林 雨后树林 绿野仙踪',bamboo:'绿意 绿荫 浓绿 竹林 雨中绿意 雨后竹林 绿野仙踪',
    buds:'荷花 初荷',lotus:'荷花 莲花 赏荷',summer:'荷塘 荷叶',mist:'喷雾 雾景',plane:'梧桐 秋色',
    color:'秋色 彩叶',ginkgo:'秋色 银杏',sunset:'秋色 红叶 枫叶'};
  const wordsById=new Map();
  function words(item){
    if(!wordsById.has(item.n)){
      const v=of(item);
      const extra=({71:'雨荷 雨中荷花 雨天荷花 雨中赏荷',73:'荷花船 荷花游船 坐船赏荷',
        10:'雨中亭子 雨后绿意',13:'雨中竹林 绿竹 竹海'})[item.n];
      wordsById.set(item.n,book.normalize([v.subject,v.condition,terms[v.ref],extra,
        v.subject==='红枫'?'红叶 枫叶':'',item.weather==='雨景'?'下雨 下雨天 雨天 雨中 江南烟雨':'',
        item.weather==='雪景'?'下雪 雪天':'',[6,11,12].includes(item.n)?'雨天坐船 雨中游船':''].join(' ')));
    }
    return wordsById.get(item.n);
  }
  book.visits={month,label,current,valid,of,contains,compare,order,group,words,localTip};
})();
