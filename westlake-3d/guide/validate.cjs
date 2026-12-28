// Run as part of mobile/compile.cjs. A typo must not strand a photo or add a false map pin.
const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=function validate({posts,places,photos},base){
  const sources=new Set(['www.douyin.com','www.news.cn','hznews.hangzhou.com.cn',
    'jrsh.hangzhou.com.cn','www.chinanews.com.cn','zjnews.zjol.com.cn','www.sohu.com',
    'zj.cnr.cn','m.thepaper.cn','pic.hangzhou.com.cn','hzdaily.hangzhou.com.cn',
    'ori.hangzhou.com.cn','www.chinanews.com','www.zj.news.cn']);
  for(const value of Object.values(posts)){
    const u=new URL(value);
    assert(u.protocol==='https:'&&sources.has(u.host)&&!u.username&&!u.password,'Invalid source');
    assert(!u.searchParams.has('aid')&&!u.pathname.includes('/user/self'),'Personal rather than public URL');
    if(u.hostname==='www.douyin.com')assert(/^\/(note|video)\/\d+$/.test(u.pathname)||
      (u.pathname.startsWith('/search/')&&/^\d+$/.test(u.searchParams.get('modal_id'))),'Douyin permalink');
  }
  const order=new Set(),seen=new Set(), linked=new Set(), ids=new Set(base.features.map(f=>f.id));
  for(const photo of photos){
    assert(Number.isInteger(photo.n)&&photo.n>0&&photo.n<=photos.length&&!seen.has(photo.n),'Photo identity '+photo.n);
    seen.add(photo.n);
    assert(Number.isInteger(photo.order)&&photo.order>0&&photo.order<=photos.length&&!order.has(photo.order),'Photo order '+photo.n);
    order.add(photo.order);
    assert(!photo.post||Object.hasOwn(posts,photo.post),'Unknown source');
    if(photo.publisher)assert(photo.post&&(photo.author||photo.byline),'Missing attribution '+photo.n);
    if(photo.reference)assert(new URL(photo.reference).protocol==='https:');
    if(photo.access)assert(photo.accessLabel&&!photo.tip,'Location note needs its own control');
    if(photo.tip)assert(!/\d[:：]\d|\d点/.test(photo.tip),'Clock time in tip');
    assert(photo.width>0&&photo.height>0&&photo.name&&photo.why);
    assert(!photo.season||['spring','summer','autumn','winter','plum'].includes(photo.season));
    assert(!('timeSlot' in photo||'capturedAt' in photo||'year' in photo),'Do not infer dates or times');
    if(photo.alternate)assert(photos.some(p=>p.n===photo.alternate));
    for(const size of ['','-t','-p']){
      const file='photos/guide-v1/'+String(photo.n).padStart(2,'0')+size+'.webp';
      assert(fs.statSync(file).size>300,file);
      if(size==='-p')assert(fs.statSync(file).size<=fs.statSync(file.replace('-p.webp','-t.webp')).size,file);
    }
  }
  for(const g of places){
    assert(g.photos.length>0&&g.title&&g.note);
    if(g.mode==='aerial')assert(g.id&&g.point&&g.landmark&&g.title.includes('航拍'),'Label the subject of an aerial photo');
    if(g.mode==='pending')assert(!g.id&&!g.point&&!g.landmark&&!g.scene,'Do not pin an unconfirmed viewpoint');
    if(g.link)assert(new URL(g.link).protocol==='https:');
    for(const i of g.photos){
      assert(seen.has(i)&&!linked.has(i),'Photo linkage '+i);
      linked.add(i);
    }
    if(!g.id){
      assert(g.mode==='external'||g.mode==='pending');
      if(g.mode==='pending')assert(!g.point,'Conflicting location must stay unpinned');
      continue;
    }
    if(g.point){
      const [x,y]=g.point,[w,s,e,n]=base.bbox;
      assert(g.id.startsWith('guide-')&&!ids.has(g.id)&&x>=w&&x<=e&&y>=s&&y<=n&&g.ref&&g.zone,g.title);
      ids.add(g.id);
    }else assert(ids.has(g.id),'Unknown mapped place '+g.id);
  }
  assert.deepEqual(seen,linked,'Unattached photographs');

  // Exercise the same data merge used by offline packets and normal JSON.
  const catalogue={posts,places,photos}, page={};
  const code=fs.readFileSync('guide/library.js','utf8').replace('/* GUIDE_CATALOG */ null',()=>JSON.stringify(catalogue));
  require('node:vm').runInNewContext(code,{window:page},{timeout:2000});
  const book=page.wlPhotoGuide;
  book.attach(base);
  book.attach(base);
  assert.equal(base.features.length,ids.size,'Reopening a map duplicated a place');
  const previous={key:'original'};
  for(const group of book.places){
    if(group.id){
      const marker=base.features.find(f=>f.id===group.id);
      if(group.landmark)assert.equal(marker.properties.guideRef,group.landmark);
      if(group.mode==='aerial'){
        assert(marker.properties.mapOnly&&marker.properties.catalogueOnly);
        assert.equal(marker.properties.arrivalMode,'view_only','An aerial photograph is not a walking destination');
      }
    }
    for(const photo of group.items){
      assert.equal(photo.aerial,group.mode==='aerial');
      assert(!photo.timeSlot&&!photo.capturedAt&&photo.location,'Unexpected photo metadata');
      assert(['spring','summer','autumn','winter','unknown'].includes(photo.bucket));
      if(photo.inferred)assert(photo.seasonText.includes('推测'),'Inference must be labelled');
      if(!group.id)continue;
      assert(group.photos.includes(book.cover(group.id,group.title).n),'Wrong directory cover '+group.title);
      for(const q of photo.keywords){
        assert.equal(book.cover(group.id,q).n,photo.n,'Misplaced viewpoint '+q);
        assert.equal(group.items.filter(x=>x.index.includes(book.normalize(q))).length,1,'Ambiguous detail '+q);
      }
      book.useDisplayedImage(photo,photo.src);
      book.focus(group.id,photo.n);
      const gallery=book.gallery(group.id,[previous],{wantSeason:'winter',wantMood:'snow'});
      assert.equal(gallery[0].n,photo.n,'Map and selected photo are out of sync');
      assert.equal(gallery[0].thumb,photo.src,'Map should reuse the open photograph');
      assert(gallery.includes(previous),'Original gallery lost');
      book.focus(group.id,photo.n,true);
      const tour=book.gallery(group.id,[previous],{wantSeason:'winter',wantMood:'snow'});
      assert(tour[0].n===photo.n&&tour.every(x=>x.guide),'Photo tour mixed in unrelated images');
      book.focus(group.id,photo.n);
      assert.equal(book.gallery(group.id,[],null)[0].thumb,photo.preview,'Stale full-size request');
      book.focus(null);
      assert.equal(book.gallery(group.id,[],null).find(x=>x.n===photo.n).thumb,photo.thumb,'Sticky preview');
    }
  }
};
