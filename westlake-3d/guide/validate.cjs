// Run as part of mobile/compile.cjs. A typo must not strand a photo or add a false map pin.
const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=function validate({posts,places,photos},base){
  const seen=new Set(), linked=new Set(), ids=new Set(base.features.map(f=>f.id));
  for(const photo of photos){
    assert(Number.isInteger(photo.n)&&!seen.has(photo.n),'Photo identity '+photo.n);
    seen.add(photo.n);
    assert(!photo.post||/^https:\/\/www\.douyin\.com\/note\/\d+$/.test(posts[photo.post]),'Invalid post');
    assert(photo.width>0&&photo.height>0&&photo.name&&photo.why);
    assert(!photo.season||['spring','summer','autumn','winter','plum'].includes(photo.season));
    assert(!('timeSlot' in photo||'capturedAt' in photo||'year' in photo),'Do not infer dates or times');
    if(photo.alternate)assert(photos.some(p=>p.n===photo.alternate));
    for(const size of ['','-t']){
      const file='photos/guide-v1/'+String(photo.n).padStart(2,'0')+size+'.webp';
      assert(fs.statSync(file).size>1000,file);
    }
  }
  for(const g of places){
    assert(g.photos.length>0&&g.title&&g.note);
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
    for(const photo of group.items){
      assert(!photo.timeSlot&&!photo.capturedAt&&photo.location,'Unexpected photo metadata');
      if(photo.inferred)assert(photo.seasonText.includes('推测'),'Inference must be labelled');
      if(!group.id)continue;
      assert(group.photos.includes(book.cover(group.id,group.title).n),'Wrong directory cover '+group.title);
      book.focus(group.id,photo.n);
      const gallery=book.gallery(group.id,[previous],{wantSeason:'winter',wantMood:'snow'});
      assert.equal(gallery[0].n,photo.n,'Map and selected photo are out of sync');
      assert(gallery.includes(previous),'Original gallery lost');
    }
  }
};
