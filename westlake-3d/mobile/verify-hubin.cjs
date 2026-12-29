// node mobile/verify-hubin.cjs http://127.0.0.1:4173/westlake-3d/checkin.html
// Requires playwright-core and BROWSER_CHANNEL (defaults to msedge).
const { chromium, webkit }=require('playwright-core');
const assert=require('node:assert/strict');
const url=new URL(process.argv[2]);
url.searchParams.set('view','map');
url.searchParams.set('hubin','1');
url.searchParams.set('lighting','day');
(async()=>{
  const channel=process.env.BROWSER_CHANNEL||'msedge';
  const browser=await (channel==='webkit'?webkit.launch():chromium.launch({channel,args:['--enable-unsafe-swiftshader']}));
  try{
    for(const test of ['tour','ripples','blocked']){
      if(test==='ripples')url.searchParams.set('shore','7');
      else url.searchParams.delete('shore');
      const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
      const errors=[];
      let requests=0;
      page.on('pageerror',e=>errors.push(e.message));
      page.on('console',m=>{if(/shader error|invalid_operation|validate_status false/i.test(m.text()))errors.push(m.text())});
      page.on('request',r=>{if(r.url().includes('mobile/hubin-v5.js'))requests++});
      if(test==='blocked')await page.route('**/mobile/hubin-v5.js',r=>r.abort());
      await page.goto(url.href,{waitUntil:'commit'});
      await page.waitForFunction(()=>window.__ready&&document.getElementById('loader').hidden,null,{timeout:45000});
      const model=()=>page.evaluate(()=>{
        const b=window.__model.getObjectByName('Hubin_Galleries');
        const street=window.__model.getObjectByName('Hubin_Promenade');
        const trees=window.__model.getObjectByName('Hubin_Plane_Trees');
        const town=window.__model.getObjectByName('Westlake_City');
        const d=window.__sceneDiagnostics();
        return {parts:[b,street,trees].filter(Boolean).length,night:b?.material.uniforms.night.value,
          visible:b?.parent.visible,camera:d.camera,target:d.target,city:town?.geometry.instanceCount,
          complete:window.__ready&&document.querySelector('#loader').hidden};
      });
      if(test==='tour'){
        await page.waitForFunction(()=>window.__model.getObjectByName('Hubin_Galleries')&&window.__sceneDiagnostics().camera[1]<.13);
        const start=await model();
        assert.equal(start.parts,3);assert(start.night<.1);
        assert(Math.abs(start.target[0]-1.662)<.01);
        // Sample transverse joints in the actual uploaded promenade. The
        // route from the lake to the junction must never dip or jump.
        const grade=await page.evaluate(()=>{
          const model=window.__model;
          const {position,panel}=model.getObjectByName('Hubin_Promenade').geometry.attributes;
          const rows=new Map();
          for(let i=0;i<position.count;i++){
            if(panel.getZ(i)!==6||Math.abs(panel.getY(i))>18)continue;
            const z=panel.getY(i);
            if(!rows.has(z))rows.set(z,new Map());
            rows.get(z).set(panel.getX(i),position.getY(i)*1000);
          }
          return Array.from(rows.values(),row=>Array.from(row).sort(([a],[b])=>a-b));
        });
        assert(grade.length>=6);
        for(const row of grade){
          assert(row.length>=50&&row[0][0]<-295&&row.at(-1)[0]>50);
          for(let i=1;i<row.length;i++){
            const [x,h]=row[i], [prev,base]=row[i-1];
            assert(h>=base-.001&&h-base<=(x-prev)*.046,'Uneven paving at '+x);
          }
        }
        // The near grove, hedges and trunk geometry share a single draw.
        // The map should never carry a shadow after turning off the trees.
        const trees=await page.evaluate(()=>{
          const scene=window.__model;
          const tree=scene.getObjectByName('Hubin_Plane_Trees');
          const road=scene.getObjectByName('Hubin_Promenade');
          const grove=scene.getObjectByName('Westlake_Groves');
          const leaf=tree.material.uniforms.sprays.value;
          const ground=road.material.uniforms.planting.value;
          return {textures:[leaf.image.width,ground.image.width],
            shared:leaf===grove.material.uniforms.sprays.value,
            far:grove.geometry.index.count,triangles:tree.geometry.index.count/3};
        });
        assert.deepEqual(trees.textures,[256,768]);
        assert(trees.shared&&trees.far===12&&trees.triangles>1000&&trees.triangles<13000);
        for(const visible of [false,true]){
          await page.evaluate(()=>document.querySelector('#layer-trees').click());
          await page.waitForFunction(v=>{
            const scene=window.__model;
            const trees=scene.getObjectByName('Hubin_Plane_Trees');
            const road=scene.getObjectByName('Hubin_Promenade');
            return trees.parent.visible===v&&road.material.uniforms.treeLayer.value===Number(v);
          },visible,{timeout:4500});
        }
        const traffic=()=>page.evaluate(()=>{
          const people=window.__model.getObjectByName('Hubin_Walkers');
          const cars=window.__model.getObjectByName('Hubin_Traffic');
          const snapshot=m=>Array.from(m.geometry.attributes.pose.array);
          return {fps:window.wlHubinFps,people:snapshot(people),cars:snapshot(cars)};
        });
        const frames=await traffic();
        assert(frames.people.length>400&&frames.cars.length>80);
        await page.waitForTimeout(650);
        const moving=await traffic();
        assert(moving.fps>=8);
        assert.notDeepEqual(frames.people,moving.people);
        assert.notDeepEqual(frames.cars,moving.cars);
        await page.emulateMedia({reducedMotion:'reduce'});
        await page.waitForFunction(()=>window.wlHubinFps===0);
        const frozen=await traffic();
        await page.waitForTimeout(400);
        assert.deepEqual(frozen,await traffic());
        await page.emulateMedia({reducedMotion:'no-preference'});
        await page.waitForFunction(()=>window.wlHubinFps>0);
        await page.locator('#zoom-in').tap();
        await page.waitForTimeout(720);
        assert.notDeepEqual((await model()).camera,start.camera);
        assert(await page.evaluate(()=>document.querySelector('#labels .wg-pins')?.style.visibility!=='hidden'));
        await page.evaluate(()=>document.querySelector('#layer-buildings').click());
        await page.waitForTimeout(240);
        assert.equal((await model()).visible,false);
        await page.evaluate(()=>{
          document.querySelector('#layer-buildings').click();
          document.querySelector('[data-light="night"]').click();
        });
        await page.waitForFunction(()=>window.__model.getObjectByName('Hubin_Galleries').material.uniforms.night.value>.8);
        assert((await model()).visible);
        await page.evaluate(()=>document.querySelector('#reset').click());
        await page.waitForFunction(()=>window.wlHubinFps===0&&
          !window.__model.getObjectByName('Hubin_Traffic').visible);
        assert((await model()).complete);
      }else if(test==='ripples'){
        await page.waitForFunction(()=>window.__model.getObjectByName('Hubin_Ripples')?.visible&&
          Math.abs(window.__sceneDiagnostics().camera[1]-.030)<.0001);
        const read=()=>page.evaluate(()=>{
          const scene=window.__model;
          const mesh=scene.getObjectByName('Hubin_Ripples');
          const u=mesh.material.uniforms;
          const terrain=scene.getObjectByName('DSM_Terrain_1_8x');
          return {clock:u.rippleTime.value,night:u.night.value,visible:mesh.visible,
            shared:mesh.geometry.attributes.position===terrain.geometry.attributes.position&&
              mesh.geometry.attributes.uv===terrain.geometry.attributes.uv&&u.survey===terrain.material.uniforms.survey,
            triangles:mesh.geometry.index.count/3,depthWrite:mesh.material.depthWrite,
            waves:u.waves.value.image.width,bank:u.bankView.value.image.width};
        });
        const state=await read();
        assert(state.shared&&!state.depthWrite&&state.triangles>0&&state.triangles<2000);
        assert(state.visible&&state.waves===128&&state.bank===1024);
        await page.waitForTimeout(410);
        assert((await read()).clock>state.clock);
        for(const [layer,key] of [['trees','treeLayer'],['buildings','cityLayer'],['roads','roads']]){
          for(const enabled of [0,1]){
            await page.evaluate(id=>document.querySelector('#layer-'+id).click(),layer);
            await page.waitForFunction(([name,v])=>window.__model.getObjectByName('Hubin_Ripples')
              .material.uniforms[name].value===v,[key,enabled],{timeout:4000});
          }
        }
        await page.emulateMedia({reducedMotion:'reduce'});
        await page.waitForTimeout(300);
        const frozen=await read();
        await page.waitForTimeout(400);
        assert.equal((await read()).clock,frozen.clock);
        await page.emulateMedia({reducedMotion:'no-preference'});
        await page.evaluate(()=>document.querySelector('[data-light="night"]').click());
        await page.waitForFunction(()=>window.__model.getObjectByName('Hubin_Ripples').material.uniforms.night.value>.8);
        await page.waitForFunction(t=>window.__model.getObjectByName('Hubin_Ripples')
          .material.uniforms.rippleTime.value>t,frozen.clock);
        await page.evaluate(()=>document.querySelector('#reset').click());
        await page.waitForFunction(()=>!window.__model.getObjectByName('Hubin_Ripples').visible);
        assert((await model()).complete);
      }else{
        await page.waitForTimeout(1200);
        const m=await model();
        assert(m.complete&&m.city>1000);
        assert.equal(m.parts,0);
      }
      assert.equal(requests,1);
      assert.deepEqual(errors,[]);
      console.log('PASS',channel,test,await model());
      await page.close();
    }
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
