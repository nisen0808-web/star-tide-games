import { DurableWorldPort, WorldHttpError, WorldSession, browserJournal, type Place, type WorldItem, type WorldPort, type Settlement } from '../engine';
import type { Action } from '../engine/input';
import { makeScene, type IslandScene } from './scene';
import { LocalPort, type IslandView } from './local-port';

const $=(id:string)=>document.getElementById(id)!;
const text=(id:string,v:unknown)=>{ $(id).textContent=String(v); };
const show=(id:string,value:boolean)=>{$(id).hidden=!value;};
const desc:Record<string,string>={
  cloth_robe:'帆布外衣',healing_pill:'治愈丸',spirit_stone:'潮晶',forest_herb:'森草',wooden_sword:'木剑',
  tide_compass:'潮汐罗盘',power:'力量',defense:'防御',speed:'速度',maxEnergy:'体力上限',maxHealth:'生命上限',
  health:'生命',energy:'体力',food:'食物',currency:'潮币',metal:'辉矿',herbs:'海萤草',
  'entity.moved':'迁移','entity.rested':'休息','entity.worked':'工作','resource.gathered':'采集',
  'no_item_effect':'当前状态无需恢复','insufficient_energy':'体力不足，先休息一下。','character_busy':'角色正在行动，请稍后再试。',
  'not_neighbors':'两地之间没有直达路线。','insufficient_currency':'潮币不足。','need_armor':'进入洞窟前请先穿上护甲。',
  'need_supplies':'需要穿着护甲、采集 3 株海萤草并通过试炼带回 3 份辉矿。','resource_unavailable':'此处资源暂时耗尽。',
  'world_revision_changed':'世界已有新进度，请关闭重复窗口后刷新。','storage_unavailable':'请允许浏览器使用本地存储。',
  'storage_write_failed':'本地保存失败。请检查存储空间后刷新重试。','invalid_journal':'行动记录受损，请关闭此标签后重新打开，核对背包和位置后再继续。',
  'auth_required':'登录已失效，请刷新后重新连接。','network_error':'连接中断。请恢复连接后查询原指令。','timeout':'等待超时，请查询原指令。',
  'worker_failed':'无法加载小岛，请检查浏览器是否允许后台工作线程。','storage_blocked':'存档被占用，请关闭重复窗口后刷新。',
  'incompatible_save':'存档版本不兼容，请用原版本打开。','expired_receipt':'此回执已过期。请核对当前进度，原行动不会重发。',
  'command_not_found':'未查到回执，请核对当前进度。原行动不会重发。','character_limit':'角色数量已达上限，可选择重新开局。',
  'awaiting_receipt':'正在等待世界结算，请稍后查询回执。','rate_limited':'操作过于频繁，请稍后重试。','bag_full':'请先腾出一个背包位置。',
  'invalid_endpoint':'请通过 HTTPS 或本机地址连接。','player_forbidden':'该令牌无法使用此角色。','world_not_found':'没有找到这个世界。',
  'random_unavailable':'浏览器无法生成安全的行动编号，本次行动未提交。',
};
const name=(x:{definitionId:string;name:string|null})=>Object.prototype.hasOwnProperty.call(desc,x.definitionId)?desc[x.definitionId]:x.name||x.definitionId;
const title=(x:string)=>Object.prototype.hasOwnProperty.call(desc,x)?desc[x]:x;
function attrs(stats:Record<string,number>){
  return Object.entries(stats).map(([k,v])=>title(k)+' +'+v).join('　');
}
type Do=()=>void;
type Row=[label:string,detail:string,action:string,run?:Do];
type Hint=[headline:string,body:string,label:string,run:Do,step:number];
let session:WorldSession, scene:IslandScene, state:IslandView;
let local:LocalPort|undefined;
let active=false, applying=false, fighting=false, polling=false, loaded=false, playable=false;
let toastTimer=0, refreshTimer=0;
let next:Do=()=>{};
const online=new URLSearchParams(location.search).has('online');
let retryAt=0, retryDelay=30000;
function releaseThrottle(){
  retryAt=0;
  retryDelay=30000;
}
function waiting(){
  return '请求过于频繁，请在 '+Math.ceil(Math.max(0,retryAt-Date.now())/1000)+' 秒后重试。';
}
function connectionError(error:unknown){
  if(!online || !(error instanceof WorldHttpError))return false;
  if(error.status===401 || error.status===403 && error.code!=='command_forbidden'){
    clearInterval(refreshTimer);
    playable=false;
    close();
    show('hud',false);show('notice',false);show('connection',true);
    text('formError',error.status===401?'登录已失效，请重新连接。':desc.player_forbidden);
    return true;
  }
  if(error.status!==429)return false;
  // Keep read-only menus available. Neither player clicks nor the periodic
  // state refresh should issue another request during the server cooldown.
  retryAt=Math.max(retryAt,Date.now()+Math.max(10000,error.retryAfterMs||retryDelay));
  retryDelay=Math.min(300000,retryDelay*2);
  text('indicator',waiting());
  notify(waiting(),5600);
  return true;
}
function notify(message:string,ms=3300){
  clearTimeout(toastTimer);text('notice',message);show('notice',true);
  toastTimer=window.setTimeout(()=>show('notice',false),ms);
}
function errorText(error:unknown){
  const code=error instanceof Error ? error.message:'';
  return Object.prototype.hasOwnProperty.call(desc,code)?desc[code]:'未能确认结果，请检查连接或刷新页面。';
}
function lock(){
  if(scene)scene.blocked=!playable||active||applying||fighting;
  for(const btn of Array.from(document.querySelectorAll<HTMLButtonElement>('#hud button')))
    btn.disabled=applying||fighting;
}
function close(){
  active=false;show('veil',false);lock();
  if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
}
function panel(heading:string,body:string,rows:Row[]){
  if(applying||fighting)return;
  const list=$('list');list.replaceChildren();show('notice',false);
  text('heading',heading);text('context',body);
  for(const [label,detail,action,run] of rows){
    const b=document.createElement('button'),span=document.createElement('span');
    const big=document.createElement('b'),small=document.createElement('small'),right=document.createElement('em');
    b.className='row';big.textContent=label;small.textContent=detail;right.textContent=action;
    span.append(big);if(detail)span.append(small);b.append(span,right);
    if(run)b.onclick=()=>{close();run();};else b.disabled=true;
    list.append(b);
  }
  active=true;show('veil',true);lock();$('list').parentElement!.scrollTop=0;
  ($('list').querySelector('button:enabled') as HTMLButtonElement||$('back')).focus({preventScroll:true});
}
const to=(locationId:string)=>()=>void send('move',{locationId});
function travel(p:Place){
  panel('启程 · '+(p.name||p.id),'跨区由世界引擎确认。抵达后可在航图中查看返程路线。',
    [['出发','消耗 '+state.actionRules.moveEnergy+' 体力','前往 →',to(p.id)]]);
}
function mapPanel(){
  const near=state.surroundings.neighbors;
  const rows:Row[]=near.map(p=>[p.name||p.id,!state.island?'相邻地点':p.id==='echo_cave'?'星帷鳐出没 · 需护甲才能试炼':
    p.id==='palm_beach'?'采集海萤草':p.id==='island_village'?'交易、补给与航灯':'相邻地点','出发 →',to(p.id)]);
  panel('航图 · '+state.location?.name,'可以前往 '+near.length+' 处相邻地点。每次跨区消耗 '+state.actionRules.moveEnergy+' 体力。',rows);
}
function shopPanel(){
  const shop=state.inventory.shops;
  if(!shop.length){
    panel('这里没有市集','返回有商店的聚落购买物品，或在背包里查看已有装备。',[['打开航图','','前往 →',mapPanel]]);
    return;
  }
  const rows:Row[]=[];
  for(const store of shop)for(const g of store.stock){
    const stats=g.slot?g.stats:g.effects;
    const detail=attrs(g.slot?Object.fromEntries(Object.entries(stats).map(([k,v])=>[k==='energy'?'maxEnergy':k==='health'?'maxHealth':k,v])):stats);
    const can=g.quantity>0&&(state.character?.resources.currency??0)>=g.price;
    rows.push([name(g),[detail,'余 '+g.quantity+' 件',online||shop.length>1?store.name:''].filter(Boolean).join('　'),g.price+' 潮币',
      can?()=>void send('buy_item',{shopId:store.id,definitionId:g.definitionId,quantity:1}):undefined]);
  }
  panel('港口市集','持有 '+state.character!.resources.currency+' 潮币。购买后在背包穿戴。',rows);
}
function itemsPanel(){
  const it=state.inventory.items,hero=state.character!;
  const rows:Row[]=it.map(i=>[name(i)+(i.equipped?'　· 已装备':''),'× '+i.quantity+'　'+attrs(i.stats),
    i.slot?(i.equipped?'卸下':'装备'):i.type==='consumable'?'使用':'详情',()=>inspect(i)]);
  if(!it.length)rows.push(['去市集看看','背包里还没有装备。','打开 →',shopPanel]);
  panel('随身背包','力量 '+hero.stats.power+'　防御 '+hero.stats.defense+'　速度 '+hero.stats.speed+'　食物 '+hero.resources.food+
    (state.island?'\n海萤草 '+hero.resources.herbs+'　辉矿 '+hero.resources.metal:''),rows);
}
function inspect(i:WorldItem){
  const rows:Row[]=[];
  if(i.slot)rows.push(i.equipped?['卸下装备','','确认',()=>void send('unequip_item',{slot:i.slot})]:
    ['穿戴装备','自动替换同一部位的装备','确认',()=>void send('equip_item',{itemId:i.id})]);
  if(i.type==='consumable')rows.push(['使用一件',attrs(i.effects),'确认',()=>void send('use_item',{itemId:i.id})]);
  const store=state.inventory.shops.find(s=>s.stock.some(g=>g.definitionId===i.definitionId));
  const price=store?.stock.find(g=>g.definitionId===i.definitionId)?.price;
  if(store&&price&&!i.equipped)rows.push(['出售一件','卖给当地商人',Math.max(1,Math.floor(price/2))+' 潮币',
    ()=>void send('sell_item',{shopId:store.id,itemId:i.id,quantity:1})]);
  rows.push(['回到背包','','返回',itemsPanel]);panel(name(i),attrs(i.stats)||'随身物品',rows);
}
function talk(p:Place){
  const msg=online?'与此地居民互动，提高彼此的熟悉度。':
   state.island?.lit?'灯塔又亮了。等船入港，我会告诉他们你的名字。':
   state.location?.id==='palm_beach'?'退潮时有蓝绿色的草露出水面，三株就够灯芯用上一整晚。':
   state.location?.id==='echo_cave'?'星帷鳐会追着光影扑下。红圈快合拢时闪避，一击就能穿过它的光幕。':
   '灯灭了，出海的船就找不到家了。海萤草作灯芯，辉矿作灯油。出发前，记得穿上外衣。';
  panel(p.name||'旅人',msg,[['交谈', '消耗 '+state.actionRules.interactEnergy+' 体力','回应',()=>void send('interact',{targetId:p.id})]]);
}
function logPanel(){
  const pop=state.surroundings,rows:Row[]=[];
  for(const p of pop.people.filter(v=>!v.current))rows.push([p.name||p.id,'同地居民','对话',()=>talk(p)]);
  rows.push(['训练','通过世界行动累积经验','开始',()=>void send('train')]);
  const events=pop.events.slice(0,3).map(e=>'第 '+e.tick+' 步　'+e.actors.map(a=>a.name).join('、')+' · '+title(e.type));
  const trades=state.island?.trades.slice(0,3).map(t=>'第 '+t.tick+' 步　岛上贸易所得　+'+t.amount+' 潮币')||[];
  const body=[state.island?'全岛 '+state.island.population+' 人　·　海萤草 '+state.character!.resources.herbs+'/3　辉矿 '+state.character!.resources.metal+'/3':'已连接持久世界',
    ...pop.organizations.map(o=>(o.name||o.id)+' · '+o.memberCount+' 名成员'),...trades,...events].join('\n');
  panel('岛上见闻',body,rows);
}
const work=()=>void send('work'), rest=()=>void send('rest');
function reconcile(){
  const id=session.unresolved;
  if(!id || !session.canDismiss)return;
  panel('核对上次行动','回执缺失不代表行动失败。请先查看背包、潮币和位置。解除等待只会移除本页的待查记录，不会撤销或重复上次行动。',[
    ['查看背包','当前持有 '+state.character!.resources.currency+' 潮币','查看',itemsPanel],
    ['再次查询','仅查询原行动的回执','查询',()=>void send('resume')],
    ['已核对进度','解除等待后可自行发起新行动','解除等待',()=>{
      try { session.dismissMissing(id);render(state); }
      catch(e){ notify(errorText(e)); }
    }],
  ]);
}
function hint(v:IslandView):Hint{
  const s=v.island,hero=v.character!,site=v.location?.id;
  if(session.canDismiss)return ['核对上次行动','没有收到回执。先核对背包、潮币和位置。','核对进度',reconcile,0];
  if(session.unresolved)return ['确认上一条行动','可以查看背包和航图。查询不会重发行动。','查询回执',()=>void send('resume'),0];
  if(s&&hero.stats.energy<8)return ['恢复体力','稍事休息，再继续探索。','休息',rest,0];
  if(!s)return ['世界正在演化','通过航图移动，与附近的居民互动。','查看航图',mapPanel,0];
  const home=to('island_village');
  if(s.lit){
    const item=v.inventory.items.find(i=>i.definitionId==='tide_compass');
    if(item&&!item.equipped)return ['航灯重燃','你获得了一枚潮汐罗盘。','佩戴罗盘',()=>void send('equip_item',{itemId:item.id}),6];
    return ['雾海归航','航灯已经点亮。继续探索这座岛吧。','自由探索',mapPanel,6];
  }
  if(!v.inventory.equipment.armor){
    const armor=v.inventory.items.find(i=>i.slot==='armor');
    if(armor)return ['准备出航','穿上外衣，抵御洞中的冷风。','穿上外衣',()=>void send('equip_item',{itemId:armor.id}),2];
    if(site!=='island_village')return ['准备出航','先回雾帆港购买护甲。','返回雾帆港',home,1];
    const shop=v.inventory.shops.find(x=>x.stock.some(g=>g.definitionId==='cloth_robe'&&g.quantity>0));
    const robe=shop?.stock.find(g=>g.definitionId==='cloth_robe');
    if(!robe||!shop)return ['补充装备','请到市集选择护甲。','打开市集',shopPanel,1];
    if(hero.resources.currency<robe.price)return ['港口的委托','航灯熄灭了。先帮码头搬货，赚取买外衣的钱。','码头工作',work,1];
    return ['准备出航','买一件帆布外衣，去洞窟寻找辉矿。','买外衣 · '+robe.price+' 币',()=>void send('buy_item',{shopId:shop.id,definitionId:robe.definitionId}),1];
  }
  if(!s.herbs||hero.resources.herbs<3){
    if(site==='palm_beach')return ['海萤草的微光','沿岸还有 '+s.stock.herbs+' 株。采集 3 株制作灯芯。','采集海萤草',()=>void send('gather',{resource:'herbs'}),3];
    if(site!=='island_village')return ['前往棕榈湾','先经由港口中转。','返回雾帆港',home,3];
    return ['寻找灯芯','棕榈湾的潮间带生长着海萤草。','前往棕榈湾',to('palm_beach'),3];
  }
  if(!s.trial||hero.resources.metal<3){
    if(site==='echo_cave')return ['星帷鳐的试炼','通过试炼，在洞窟中取得 3 份辉矿。','挑战星帷鳐',trialInfo,4];
    if(site!=='island_village')return ['带回海萤草','从港口转道去回声洞。','返回雾帆港',home,4];
    return ['前往回声洞','穿过星帷鳐的光幕，找回辉矿。','前往回声洞',to('echo_cave'),4];
  }
  if(site!=='island_village')return ['最后一程','带着海萤草和辉矿回到雾帆港。','返航',home,5];
  return ['重燃港口航灯','消耗 3 株海萤草和 3 份辉矿。','点亮航灯',()=>void send('light_beacon'),5];
}
function showRecovery(v:IslandView) {
  const mode = $('recover');
  mode.replaceChildren();
  if (!local) return;
  const add=(label:string, action:'succeed'|'restart')=>{
    const button=document.createElement('button');
    button.className='row';button.textContent=label;
    button.onclick=async()=>{
      if (applying || !local || playable || state.revision!==v.revision) return;
      if (action==='restart' && !window.confirm('将备份当前小岛，覆盖上一次恢复备份，并从第一天重新开始。确定吗？'))return;
      applying=true;
      try {
        await local.recover(v.revision,action);
        browserJournal(sessionStorage,'island:1').save(null);
        location.reload();
      } catch(e){ text('loading',errorText(e)); applying=false; }
    };
    mode.append(button);
  };
  add('新旅人接班 · 保留小岛和任务进度','succeed');
  add('重新开局 · 从第一天开始','restart');
}
function render(v:IslandView){
  state=v;
  if(!v.location||!v.character||v.player.controlMode!=='character'||v.character.status!=='alive'){
    playable=false;next=()=>{};close();
    show('hud',false);show('load',true);
    text('loading',local?'旅程结束了。接班的旅人从港口出发，不继承上一位旅人的背包。':
      '当前没有活动角色。请先在世界控制台创建或切换存活角色，再重新进入。');
    showRecovery(v);return;
  }
  playable=true;
  if(!loaded){scene=makeScene(v,$('mount'),ui);loaded=true;}
  else scene.sync(v);
  const h=v.character;
  text('place',v.location.name||v.location.id);text('date','第 '+(1+Math.floor(v.tick/24))+' 日　·　世界步 '+v.tick);
  text('hp',h.stats.health+'/'+h.stats.maxHealth);text('sp',h.stats.energy+'/'+h.stats.maxEnergy);
  text('money',h.resources.currency);
  const [headline,body,label,fn,stage]=hint(v);next=fn;
  text('chapter',stage?'守灯人　/　0'+stage+'　·　06':'PHYREX　/　WORLD');
  text('title',headline);text('goal',body);text('primary',label);
  text('indicator',online?'●　在线世界 · '+v.worldId:'●　岛上 '+v.island?.population+' 人　·　已自动保存');
  show('load',false);show('hud',!fighting);lock();
}
function report(type:string,r:Settlement){
  const out=r.receipt.result!.outcome;
  if(!r.success)return r.receipt.result?.status==='accepted'?'已受理，等待世界结算。':title(String(out.reason||'行动未完成'));
  const value=(out.value||out) as Record<string,unknown>;
  const result:Record<string,string>={
    work:'工作完成　+'+value.amount+' '+title(String(value.resource||'currency')),
    gather:'收集海萤草　× '+value.amount,
    rest:'休息结束　体力 +'+value.energyGain,
    train:'训练完成　经验 +'+value.gainedExperience,
    interact:'交谈结束，你们更熟悉了。',
    buy_item:'已放入背包　−'+value.cost+' 潮币',
    equip_item:'已穿戴　·　属性已更新',unequip_item:'装备已卸下',
    use_item:'已使用物品',sell_item:'交易完成　+'+value.revenue+' 潮币',move:'抵达 '+(r.view.location?.name||r.view.location?.id||'目的地'),
    echo_trial:'试炼通过　·　获得辉矿 × '+value.amount,
    light_beacon:'航灯重燃　·　获得潮汐罗盘',
  };
  return result[type]||'世界已确认本次操作。';
}
async function send(type:string,payload:Record<string,unknown>={}){
  if(applying||fighting||!playable)return;
  if(Date.now()<retryAt){notify(waiting());return;}
  if(session.unresolved && type!=='resume'){notify('请先确认上一条行动。');return;}
  if(active)close();
  applying=true;lock();
  const was=state.island?.lit;
  try{
    const result=type==='resume'?await session.resume():await session.act(type,payload);
    releaseThrottle();
    const view=result.view as IslandView;
    const trade=view.island?.trades.filter(t=>t.tick>=state.tick).reduce((sum,t)=>sum+t.amount,0);
    render(view);
    if(!playable)return;
    type=result.type;
    scene.game.audio.sfx(!result.success?'error':type==='light_beacon'?'levelup':type==='buy_item'?'buy':type==='rest'?'heal':'confirm');
    notify(report(type,result)+(trade?'\n岛上贸易所得　+'+trade+' 潮币':''));
    if(!was&&view.island?.lit){
      applying=false;lock();
      const compass=view.inventory.items.find(i=>i.definitionId==='tide_compass');
      panel('守灯人 · 雾海归航','航灯重新亮了，远海传来三声船笛。\n守灯人把一枚还带着海水的罗盘放在你掌心。\n\n潮汐罗盘　力量 +4　防御 +3　速度 +3',
        [compass?['佩戴罗盘','继续在小岛上探索','戴上它',()=>void send('equip_item',{itemId:compass.id})]:['继续探索','','返回',close]]);
    }
  } catch(e){
    if(playable&&session.current)render(session.current);
    if(!connectionError(e))notify(errorText(e),5600);
  } finally { applying=false;lock(); }
}
function trialInfo(){
  panel('回声试炼 · 星帷鳐','在 22 秒内击破光幕。按住 J 连击，同时按住 K 释放技能。红圈即将闭合时，按空格闪避，或移动离开危险区域。\n\nWASD 移动　·　Esc 暂停　·　暂停后 X 撤离',
    [['进入试炼','力量 '+state.character!.stats.power+'　防御 '+state.character!.stats.defense,'开始 →',()=>void trial()]]);
}
async function trial(){
  if(fighting||applying)return;
  fighting=true;lock();show('hud',false);show('combat',true);
  let won=false;
  try{
    const {power,defense}=state.character!.stats;
    scene.game.audio.sfx('encounter');
    const pause=(paused:boolean)=>{show('withdraw',paused);text('pause',paused?'继续':'暂停');};
    pause(false);
    const r=await scene.challenge(power,defense,pause);
    won=r==='win';
    if(!won)notify(r==='lose'?'光幕尚未打破。等红圈快合拢时，再按空格。':'已撤离，没有消耗物资。');
  }catch{notify('本次试炼中断，进度已保留。');}
  finally{fighting=false;show('combat',false);show('hud',true);lock();}
  if(won)await send('echo_trial');
}
function ui(what:string,p?:Place){
  if(!playable||applying||fighting)return;
  if(what==='talk'&&p){talk(p);return;}
  if(what==='travel'&&p){travel(p);return;}
  const options:Record<string,Do>={next,work,rest,shop:shopPanel,bag:itemsPanel,map:mapPanel,log:logPanel};
  options[what]?.();
}
function setupControls(){
  $('back').onclick=close;
  $('veil').onclick=e=>{if(e.target===$('veil'))close();};
  document.querySelectorAll<HTMLButtonElement>('[data-ui]').forEach(b=>b.onclick=()=>ui(b.dataset.ui!));
  document.querySelectorAll<HTMLButtonElement>('[data-key]').forEach(b=>{
    const key=b.dataset.key as Action;
    b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);scene.game.input.press(key,'ptr'+e.pointerId);};
    b.onlostpointercapture=e=>scene.game.input.release(key,'ptr'+e.pointerId);
  });
  window.addEventListener('keydown',e=>{
    if(!playable||fighting||applying||e.ctrlKey||e.altKey||e.metaKey)return;
    if(active){
      if(e.key==='Escape'){e.preventDefault();close();}
      else if(e.key==='ArrowDown'||e.key==='ArrowUp'||e.key==='Tab'){
        e.preventDefault();
        const list=Array.from(document.querySelectorAll<HTMLButtonElement>('#veil button:enabled'));
        const ix=list.indexOf(document.activeElement as HTMLButtonElement);
        list[(ix+(e.key==='ArrowUp'||e.shiftKey?-1:1)+list.length)%list.length].focus();
      }
      if(e.repeat&&e.key==='Enter')e.preventDefault();
      return;
    }
    const k:Record<string,string>={Digit1:'work',Digit2:'shop',Digit3:'bag',Digit4:'map',Digit5:'rest',Digit6:'log',KeyE:'next',Enter:'next'};
    if(k[e.code]){e.preventDefault();if(!e.repeat)ui(k[e.code]);}
  });
}
async function start(port:WorldPort,scope:string) {
  session=new WorldSession(port,browserJournal(sessionStorage,scope));
  const v=await session.refresh() as IslandView;
  releaseThrottle();
  if(online&&(!v.character||!v.location||v.character.status!=='alive'||v.player.controlMode!=='character'))throw Error('no_character');
  render(v);
  if(!playable)return;
  if(session.unresolved)notify('上次行动尚未确认，请先查询回执。');
  else if(v.island?.catchUp)notify('离开期间，小岛又演化了 '+v.island.catchUp+' 步。');
  clearInterval(refreshTimer);
  refreshTimer=window.setInterval(async()=>{
    if(!playable||polling||applying||fighting||active||document.hidden||session.unresolved||Date.now()<retryAt)return;
    polling=true;
    const source=session;
    try{
      const changed=await source.refresh();
      if(source!==session||!playable||applying||Date.now()<retryAt)return;
      if(retryAt){
        releaseThrottle();
        text('indicator','●　在线世界 · '+changed.worldId);
      }
      if(!active&&!fighting&&changed.revision>state.revision)render(changed);
    }catch(e){
      if(source===session&&playable&&!connectionError(e))text('indicator',errorText(e));
    }
    finally{polling=false;}
  },online?5000:3500);
}
setupControls();
if(!online){
  void Promise.resolve().then(()=>start(local=new LocalPort(),'island:1')).catch(e=>{
    show('load',true);text('loading',errorText(e)+'\n请在电脑浏览器中打开，并允许本地存储。');
  });
} else {
  show('load',false);show('connection',true);
  text('onlineInfo',location.origin);
  // The canvas keyboard handler still exists after a session expires.
  $('login').addEventListener('keydown',e=>e.stopPropagation());
  $('login').onsubmit=async e=>{
    e.preventDefault();
    const btn=$('login').querySelector('button')!;if(btn.disabled)return;
    const value=(id:string)=>($(id) as HTMLInputElement).value.trim();
    const worldId=value('wid'),playerId=value('pid'),token=value('credential');
    ($('credential') as HTMLInputElement).value='';
    btn.disabled=true;
    try{
      if(location.protocol==='file:')throw Error('requires_host');
      await start(new DurableWorldPort({baseUrl:location.origin,worldId,playerId,token}),JSON.stringify([location.origin,worldId,playerId]));
      show('connection',false);
    }catch(e){
      text('formError',e instanceof Error&&e.message==='requires_host'?'请通过同源的世界服务进入联网模式。':
        e instanceof Error&&e.message==='no_character'?'请在控制台选择一个存活的角色。':errorText(e));
    }finally{btn.disabled=false;}
  };
}
