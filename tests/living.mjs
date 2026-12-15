// Play the bundled scene in an isolated, fully offline Chromium context.
import { strict as assert } from 'node:assert';
import { chromium } from 'playwright';
import { setTimeout as delay } from 'node:timers/promises';
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath:process.env.CHROME_PATH } : {});
const page = await browser.newPage({ viewport: { width:1280, height:720 }, offline:true });
const errors = [];
page.on('pageerror', e=>errors.push(e.message));
page.on('request', r=>{ if (/^https?:/.test(r.url())) errors.push('External request: '+r.url()); });
await page.addInitScript(()=>{
  let frames=[],stamp;
  window.requestAnimationFrame = cb => frames.push(cb);
  window.stepFrames = n => {
    stamp ??= performance.now();
    for(let i=0;i<n;i++){
      stamp+=1000/30;
      const todo=frames;
      frames=[];
      for(const f of todo) f(stamp);
    }
  };
});
const tick = n=>page.evaluate(n=>window.stepFrames(n),n);
const by = selector=>page.locator(selector);
async function waitFor(check, label) {
  for(let i=0;i<120;i++){
    if(errors.length)throw Error(errors.join('; '));
    if(await check())return;
    await delay(50);
  }
  throw Error('Timeout: '+label+' / '+ (await by('body').innerText()).slice(0,500));
}
const promptIs = label=>waitFor(async()=>await by('#next').isEnabled() && (await by('#primary').textContent()).includes(label),label);
const capture = async name=>{
  if(process.env.TIDE_SNAPSHOTS)await page.screenshot({ path:process.env.TIDE_SNAPSHOTS+'/'+name+'.png',timeout:4000 });
};
async function step(label){
  await promptIs(label);
  await tick(4);
  if(label==='码头工作')await capture('harbor');
  if(label==='采集海萤草')await capture('beach');
  if(label==='挑战星帷鳐')await capture('cave');
  await by('#next').dispatchEvent('click');
}
try{
  await page.goto(new URL('../dist-living/index.html',import.meta.url).href);
  for(const label of ['码头工作','买外衣','穿上外衣','前往棕榈湾','采集海萤草','返回雾帆港','前往回声洞','挑战星帷鳐'])await step(label);
  await by('.row').first().dispatchEvent('click');
  await tick(3);
  assert(await by('#combat').isVisible());
  await page.keyboard.press('Escape');
  await tick(2);
  assert(await by('#withdraw').isVisible());
  await page.keyboard.press('x');
  await tick(3);
  await step('挑战星帷鳐');
  await by('.row').first().dispatchEvent('click');
  await tick(3);
  assert(!await by('#withdraw').isVisible());
  assert(await by('#combat').isVisible());
  await page.keyboard.down('j');
  await page.keyboard.down('k');
  await tick(54);
  await capture('ray');
  await tick(9);
  for(let i=0;i<8&&await by('#combat').isVisible();i++){
    await page.keyboard.press('Space');
    await tick(60);
  }
  await page.keyboard.up('j');
  await page.keyboard.up('k');
  await step('返航');
  await step('点亮航灯');
  await waitFor(()=>by('#veil').isVisible(),'reward');
  assert.match(await by('#context').innerText(),/潮汐罗盘/);
  await by('.row').first().dispatchEvent('click');
  await promptIs('自由探索');
  await page.reload();
  await promptIs('自由探索');
  await tick(5);
  await capture('lit');
  await page.keyboard.press('3');
  await waitFor(()=>by('#veil').isVisible(),'equipment');
  assert.match(await by('#list').innerText(),/潮汐罗盘\s*· 已装备/);
  assert.match(await by('#list').innerText(),/帆布外衣\s*· 已装备/);
  // Isolated save fixture. Trigger both inactive-character paths in the real
  // page and require an explicit choice before the world can be changed.
  async function endJourney() {
    await page.evaluate(()=>new Promise((resolve,reject)=>{
      const request=indexedDB.open('phyrex.tide.lantern.1');
      request.onerror=()=>reject(request.error);
      request.onsuccess=()=>{
        const db=request.result;
        const tx=db.transaction('checkpoint','readwrite');
        const store=tx.objectStore('checkpoint');
        const q=store.get('island');
        q.onsuccess=()=>{
          const save=JSON.parse(q.result.text), p=save.world.players.byId.observer;
          save.world.entities[p.activeEntityId].status='dead';
          p.status='dead';save.rev++;
          store.put({rev:save.rev,text:JSON.stringify(save)},'island');
        };
        tx.oncomplete=()=>{db.close();resolve();};
        tx.onabort=()=>reject(tx.error);
      };
    }));
    await page.reload();
    await waitFor(()=>by('#recover button').first().isVisible(),'local recovery choices');
    assert(!await by('#hud').isVisible());
  }
  await endJourney();
  await by('#recover button').first().dispatchEvent('click');
  await promptIs('自由探索');
  assert.equal(await by('#money').innerText(),'10');
  await endJourney();
  page.once('dialog',dialog=>dialog.dismiss());
  await by('#recover button').last().dispatchEvent('click');
  assert(await by('#recover button').first().isVisible());
  page.once('dialog',dialog=>dialog.accept());
  await by('#recover button').last().dispatchEvent('click');
  await promptIs('码头工作');
  assert.match(await by('#date').innerText(),/第 1 日/);
  assert.deepEqual(errors,[]);
  console.log('Living Island OK | offline browser, real-time trial, quest, equipment, reload, succession and restart');
}finally{await browser.close();}
