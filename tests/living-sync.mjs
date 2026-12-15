// Browser-only fixtures. Every request, including the simulated plain-HTTP
// origin, is fulfilled in process. No credentials or external services used.
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
const html=readFileSync(new URL('../dist-living/index.html',import.meta.url));
const browser=await chromium.launch(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {});
const errors=[];
async function fixture(url,api){
  const page=await browser.newPage({viewport:{width:1280,height:720},serviceWorkers:'block'});
  page.setDefaultTimeout(5000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
    const request=route.request(), path=new URL(request.url()).pathname;
    if(request.url()===url)return route.fulfill({contentType:'text/html; charset=utf-8',body:html});
    if(path==='/favicon.ico')return route.fulfill({status:204});
    if(api && path.startsWith('/durable/'))return api(route);
    errors.push('Unexpected request: '+path);
    return route.abort();
  });
  return page;
}
try {
  const lan='http://game.invalid/index.html';
  const local=await fixture(lan);
  await local.goto(lan);
  assert.deepEqual(await local.evaluate(()=>[isSecureContext,typeof crypto.randomUUID]),[false,'undefined']);
  await local.locator('#hud').waitFor({state:'visible'});
  await local.locator('[data-ui=work]').click();
  await local.waitForFunction(()=>document.querySelector('#money').textContent==='20');
  await local.close();

  const url='https://game.invalid/index.html?online';
  const state={
    worldId:'test', revision:1, tick:1,
    player:{id:'guest',name:'Guest',status:'active',controlMode:'character'},
    character:{id:'traveler',name:'Traveler',status:'alive',actionState:null,
      stats:{health:10,maxHealth:10,energy:10,maxEnergy:10},resources:{currency:20}},
    location:{id:'island_village',name:'港口'},inventory:{items:[],equipment:{},shops:[]},
    surroundings:{people:[],neighbors:[],organizations:[],events:[]},actionRules:{}
  };
  let status=200, retry='', reads=0, writes=0;
  const page=await fixture(url,route=>{
    if(route.request().method()==='GET')reads++;else writes++;
    return route.fulfill({status,headers:retry?{'Retry-After':retry}:{},
      json:status===200?{ok:true,data:state}:{ok:false,error:status===429?'rate_limited':'auth_required'}});
  });
  await page.addInitScript(()=>{
    // Drive the existing 5-second callback one interval at a time. Leave
    // all request timeouts and the browser's native fetch implementation intact.
    const interval=window.setInterval.bind(window), clear=window.clearInterval.bind(window);
    let now=Date.now(), poll=null, stamp, frames=[];
    Date.now=()=>now;
    window.setInterval=(fn,ms,...args)=>{
      if(ms===5000){poll=fn;return -1;}
      return interval(fn,ms,...args);
    };
    window.clearInterval=id=>{if(id===-1)poll=null;else clear(id);};
    window.beat=async()=>{now+=5000;await poll?.();};
    window.requestAnimationFrame=fn=>frames.push(fn);
    const move=CanvasRenderingContext2D.prototype.moveTo;
    CanvasRenderingContext2D.prototype.moveTo=function(x,y){
      // Tip of the gold player marker, in logical map coordinates.
      if(this.fillStyle==='#ffe480')window.markerX=x+7;
      return move.call(this,x,y);
    };
    window.advance=n=>{
      stamp??=performance.now();
      for(let j=0;j<n;j++){
        const pending=frames;
        frames=[];
        stamp+=1000/30;
        pending.forEach(cb=>cb(stamp));
      }
      return window.markerX;
    };
  });
  const at=selector=>page.locator(selector);
  const beat=()=>page.evaluate(()=>window.beat());
  const draw=n=>page.evaluate(n=>window.advance(n),n);
  const clickMap=(x,y)=>page.evaluate(([x,y])=>{
    const canvas=document.querySelector('#mount canvas'), rect=canvas.getBoundingClientRect();
    canvas.dispatchEvent(new PointerEvent('pointerdown',{
      button:0,clientX:rect.left+x*rect.width/1280,clientY:rect.top+y*rect.height/720
    }));
  },[x,y]);
  async function login(){
    await at('#wid').fill('test');
    await at('#pid').fill('guest');
    await at('#credential').pressSequentially('wasd');
    assert.equal(await at('#credential').inputValue(),'wasd');
    await at('#login button').dispatchEvent('click');
    await at('#hud').waitFor({state:'visible'});
  }
  await page.goto(url);
  await login();
  assert.equal(await draw(1),640);
  await clickMap(940,498);
  const start=await draw(4);
  assert(start>640 && start<690);
  state.surroundings.people.push({id:'visitor',name:'旅人',current:false});
  state.revision++;
  await beat();
  const arrived=await draw(1);
  assert(arrived>start && arrived-start<12,'visitor interrupted the current step');
  await draw(7);
  state.surroundings.people=[];
  state.revision++;
  await beat();
  assert.equal(await draw(35),940,'removing a visitor cancelled the destination');
  state.location={id:'palm_beach',name:'湾岸'};
  state.revision++;
  await beat();
  assert.equal(await draw(1),640,'a location change must still place the player');

  status=429;retry='40';
  await beat();
  const throttled=reads;
  assert.match(await at('#indicator').innerText(),/40 秒/);
  for(let i=0;i<7;i++)await beat();
  await at('[data-ui=work]').dispatchEvent('click');
  assert.equal(reads,throttled);
  assert.equal(writes,0);
  status=200;retry='';
  await beat();
  assert.equal(reads,throttled+1);
  assert.match(await at('#indicator').innerText(),/在线世界/);
  status=429;
  await beat();
  const fallback=reads;
  for(let i=0;i<5;i++)await beat();
  assert.equal(reads,fallback);
  status=401;
  await beat();
  assert.equal(reads,fallback+1);
  await at('#login').waitFor({state:'visible'});
  for(let i=0;i<12;i++)await beat();
  assert.equal(reads,fallback+1);
  status=200;
  await login();
  await beat();
  assert.equal(reads,fallback+3);
  assert.deepEqual(errors,[]);
  console.log('Living sync OK | HTTP LAN local work, NPC entry/exit during movement, travel, 429 cooldown, 401 stop and reconnect');
} finally {await browser.close();}
