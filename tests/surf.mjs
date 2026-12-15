// 构建后运行 node tests/surf.mjs [dist/index.html]。直接推进游戏时钟，事件由原键盘、地图和场景栈处理。
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const file = process.argv[2] ? pathToFileURL(process.argv[2]) : new URL('../dist/index.html', import.meta.url);
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.context().setOffline(true);
  await page.addInitScript(() => { window.requestAnimationFrame = () => 0; });
  await page.goto(file.href);
  const play = async step => page.evaluate(async step => {
    const g = window.__game;
    const tick = async (dt = 1/60) => {
      g.tick(dt);
      for (let i = 0; i < 18; i++) await Promise.resolve();
    };
    const key = async (code, dt = 0.1) => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code }));
      await tick(dt);
      window.dispatchEvent(new KeyboardEvent('keyup', { code }));
    };
    const idle = () => g.scenes.length === 1 && !g.top.busy && g.state.map === 'town';
    const trial = () => !!g.top.bindings;
    const until = async (check, input) => {
      for (let i = 0; i < 150 && !check(); i++) await input();
      if (!check()) throw Error('未达到测试指定状态 ' + step + ' ' + g.state.map + ' ' + g.scenes.length);
    };
    const interact = () => until(trial, () => key('Enter', .15));
    const dismiss = () => until(idle, () => key('Enter', .15));
    if (step === 'talk') {
      await dismiss();
      if (g.state.party.length !== 2 || !g.state.flags.jun_joined) throw Error('开场尚未结束');
      for (const code of [...Array(3).fill('ArrowUp'), ...Array(5).fill('ArrowRight')]) {
        await key(code);
        await tick(.2);
      }
      if (g.state.x !== 20 || g.state.y !== 17) throw Error('码头路线受阻');
      await interact();
    } else if (step === 'exit') {
      const r = g.canvas.getBoundingClientRect();
      g.canvas.dispatchEvent(new PointerEvent('pointerdown', {button:0, clientX:r.left + r.width * 1175/1280, clientY:r.top + r.height * 680/720}));
      await tick();
      const t = g.state.playTime;
      await tick(.2);
      if (t !== g.state.playTime) throw Error('暂停时仍在计时');
      await key('Enter');
      await tick(.1);
      if (g.state.playTime <= t) throw Error('无法恢复试炼');
      await key('Escape');
      await key('KeyX');
      if (!idle()) throw Error('未能撤离');
    } else if (step === 'lose') {
      await interact();
      const trialState = g.top.controller;
      await until(() => !trial(), () => tick(.2));
      if (trialState.lives !== 0) throw Error('撞浪三次没有提前离场');
      await dismiss();
    } else if (step === 'short') {
      await interact();
      const trialState = g.top.controller;
      // 留在中央跳过全部红浪，只拾取中央的晶体。
      for (let t = 1; t <= 1200; t += 10) {
        if (t >= 181 && (t - 181) % 188 < 10) await key('Space', 1/6);
        else await tick(1/6);
      }
      if (trialState.lives !== 3 || trialState.score !== 4 || trial()) throw Error('低于采集门槛的试炼未按时结束');
      await dismiss();
    } else if (step === 'win') {
      await interact();
      const trialState = g.top.controller;
      const start = g.state.playTime;
      let at = 0;
      const advance = async target => {
        while (at < target && trial()) {
          const n = Math.min(target - at, 12);
          await tick(n / 60);
          at += n;
        }
      };
      // 沿五道水流逐拍换道，两处逆流越浪。无需改动人物或分数。
      const lanes = [2, 3, 4, 3, 2, 1, 0, 1, 2, 3, 4, 2];
      let lane = 2;
      for (let i = 0; i < lanes.length; i++) {
        const note = 106 + 94 * i;
        await advance(note - 60);
        while (lane !== lanes[i]) {
          const dir = lane < lanes[i] ? 1 : -1;
          await key(dir === 1 ? 'ArrowRight' : 'ArrowLeft', 1/60);
          lane += dir;
          at++;
        }
        if (i === 5 || i === 9) {
          await advance(note - 19);
          await key(i === 5 ? 'Space' : 'KeyX', 1/60);
          at++;
        }
      }
      await advance(1200);
      if (Math.abs(g.state.playTime - start - 20) > .001 || trial()) throw Error('试炼时长不符');
      if (trialState.score !== 12 || trialState.lives !== 3) throw Error('按节奏换道、跳浪应收齐 12 颗且无损伤');
      await dismiss();
    } else if (step === 'turn') {
      const owner=g.top;
      owner.busy=true;
      let outcome='', err='';
      owner.api.battle(['jelly'],{noEscape:true}).then(r=>{outcome=r},e=>{err=String(e)});
      for(let i=0;i<400&&!outcome&&!err;i++)await key('Enter',.18);
      owner.busy=false;
      if(err||outcome!=='win'||g.top!==owner||trial()||!g.state.field.quests.surf.paid)
        throw Error('无法在动作试炼后赢得传统战斗并回到地图 '+outcome+' '+err);
    } else if (step === 'save') {
      await key('Escape');
      for (let i=0; i<5; i++) await key('ArrowDown');
      await key('Enter');
      await key('Enter');
      const saved = JSON.parse(localStorage.getItem(g.def.saveKey + ':0'));
      if (!saved?.state.field.quests.surf.paid) throw Error('未记录领取状态');
    } else if (step === 'load') {
      await key('Enter');
      await key('Enter');
      await until(idle, () => tick(.1));
      await tick(.6);
    }
    return { gold: g.state.gold, fee: g.state.field.coins, reward: !!g.state.field.flags.surfMedal,
      flag: g.state.flag('surf_done'), quest: g.state.field.quests.surf, party: g.state.party.map(m => m.hp) };
  }, step);
  const pending = await play('talk');
  assert.equal(pending.gold, 120);
  assert.deepEqual(pending.quest, {goal:1, count:0, paid:false});
  assert.deepEqual(await play('exit'), pending);
  assert.deepEqual(await play('lose'), pending);
  assert.deepEqual(await play('short'), pending);
  const done = { ...pending, gold: 150, fee: 0, reward:true, flag:true, quest:{goal:1, count:1, paid:true} };
  assert.deepEqual(await play('win'), done);
  await play('save');
  await page.reload();
  assert.deepEqual(await play('load'), done);
  assert.deepEqual(await play('win'), done);
  await play('turn');
  assert.deepEqual(errors, []);
  console.log('逐浪采晶通过。开场步行到达、暂停撤离、撞浪重试、20 秒通关、存读档重玩，奖励仅一次。再赢得一场回合制战斗并返回地图。');
} finally {
  await browser.close();
}


