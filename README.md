# 星潮游戏

[星潮遗歌](https://nisen0808-web.github.io/star-tide-games/)　·　[雾帆港 · 守灯人](https://nisen0808-web.github.io/star-tide-games/living/)　·　[雾港 · 网页试玩](https://nisen0808-web.github.io/star-tide-games/fog-harbor/)

《星潮遗歌》是回合制 RPG，包含第一章剧情和实时采晶挑战。《雾帆港 · 守灯人》使用动态世界，支持单机和连接自己的世界服务。两个项目共享同一份由 Git 固定版本的[潮汐引擎](https://github.com/nisen0808-web/star-tide-rpg)。

《雾港》仅提供可运行的网页版，开发工程单独维护。

## 构建与测试

使用 Node.js 22.12 或更高版本。源码 ZIP 不含子模块，应使用下面的递归克隆命令。

```sh
git clone --recurse-submodules https://github.com/nisen0808-web/star-tide-games.git
cd star-tide-games
npm ci
npx playwright install chromium
npm run test:all
```

| 命令 | 用途 |
| --- | --- |
| `npm run dev` | 本地预览《星潮遗歌》 |
| `npm run build` | 单文件版 `dist/index.html` |
| `npm run build:multi` | 多文件静态站点 `dist-multi/` |
| `npm run build:living` | 守灯人单文件版 `dist-living/index.html` |
| `npm test` | 战斗、剧情、存档、输入、图像、音频、冒烟和实时挑战 |
| `npm run test:all` | 增加多文件构建、动态世界、HTTP、Worker、单机与联机测试 |
| `npm run assets:check` | 对照[美术清单](ASSETS.md)检查素材 |

启动脚本从 `vendor/tide` 准备本地引擎缓存。请在引擎仓库提交通用改动，再在此处更新子模块。勿提交生成的 `src/engine`。已有检出副本时可分别设置 `TIDE_ENGINE_DIR` 和 `PHYREX_WORLD_DIR`。浏览器测试支持 `CHROME_PATH`。

## 本次修复

- 队员倒下后保持 0 生命，可在地图上用复苏潮核或归潮救人。多人预定道具时扣除已经安排的数量，重复复活不消耗资源。共鸣可能替代治疗时先征求选择，默认分别行动。
- 对话首次显示、分页和选项提问保持一致。读档时校验角色和地图，覆盖前先确认。写入失败时优先读取当前标签页的临时进度。
- 《雾帆港》在原地更新居民，右键不会进入经典菜单。局域网可用安全随机数生成指令编号，服务限流时退避，身份失效后停止轮询。
- 图片加载有超时与缺帧替代。高清物件遵循逻辑尺寸。低帧率下动作场景按固定步长补帧。切换曲目和中断恢复时丢弃过期音符。

[动态世界配置](docs/WORLD.md)　·　[引擎 API](https://github.com/nisen0808-web/star-tide-rpg/blob/main/docs/ENGINE.md)
