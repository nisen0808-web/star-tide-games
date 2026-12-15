import { Game } from './engine/game';
import { TitleScene } from './engine/scenes';
import type { Action } from './engine/input';
import { game as def } from './game';
import { assetsReady, loadedAssets } from './game/art/images';

const mount = document.getElementById('stage')!;
const g = new Game(def, mount);
// 等图片素材加载完再进标题画面
void assetsReady.then(() => {
  g.reset(new TitleScene(g));
  g.start();
});

// 触屏虚拟按键
const pad = document.getElementById('pad')!;
if ('ontouchstart' in window || navigator.maxTouchPoints > 0) pad.classList.add('show');
pad.querySelectorAll<HTMLElement>('[data-act]').forEach((el) => {
  const act = el.dataset.act as Action;
  const down = (e: Event) => {
    e.preventDefault();
    g.input.press(act);
    el.classList.add('on');
  };
  const up = (e: Event) => {
    e.preventDefault();
    g.input.release(act);
    el.classList.remove('on');
  };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('pointerleave', up);
});

// 方便调试与自动化测试
(window as unknown as { __game: Game; __assets: () => string[] }).__game = g;
(window as unknown as { __assets: () => string[] }).__assets = loadedAssets;
