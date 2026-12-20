# 接入 Phyrex 动态世界

潮汐引擎在浏览器里绘制地图和角色，处理输入、对话与战斗。Phyrex 决定角色所处的地点、谁在附近、商店库存、装备属性和行动结果。场景脚本只需要读取玩家视图并提交行动，离线和联机共用这一套接口。

## 从零运行

准备 Git、Node.js 22 和 npm。首次克隆可以一起取回子模块。

```bash
git clone --recurse-submodules https://github.com/nisen0808-web/star-tide-games.git
cd star-tide-games
npm ci
npm run build:living
```

已有仓库运行 `git submodule update --init vendor/tide vendor/Phyrex`。GitHub 的源码 ZIP 不包含子模块内容。如果已有单独的 Phyrex 工作副本，可将 `PHYREX_WORLD_DIR` 设为其中 `world-engine` 目录的绝对路径，然后执行构建。使用未经验证的上游修订前，先运行下文的测试。

直接打开 `dist-living/index.html` 即可离线游玩。该文件内含游戏、模拟逻辑和开局数据，首次运行不需要网络、账号或数据库。请使用支持 Web Worker、IndexedDB 和 Web Crypto 的现代浏览器，允许本地存储。移动文件、更换浏览器或清理站点数据可能使原存档无法读取。

## 从一场试炼看两套引擎如何配合

1. 在雾帆港工作并买下帆布外衣。世界确认交易后，背包才会出现物品。穿上外衣后角色属性更新。
2. 按 **4** 查看航图。路线来自世界中的相邻地点。棕榈湾和回声洞需要经港口中转。按 **6** 查看居民、近期事件和贸易收入。
3. 采集海萤草，穿着护甲进入回声洞的试炼。战斗读取当前力量和防御。按 **J** 连击，按 **K** 释放潮涌，按空格闪避。按 **Esc** 暂停，再按 **X** 撤离。失败或撤离可以重试。
4. 获胜后，离线世界处理辉矿采集。回港点灯时校验地点、装备、试炼记录与材料，消耗各 3 份材料，发放一枚潮汐罗盘。航灯和物品一起存档。

地图中的具体站位由场景控制。角色跨区位置、装备、物资和居民状态由世界控制。示例绘制至多三名同地居民和两个出口，其他人和路线可从见闻、航图访问。自定义地图时可以替换 [布局与绘制逻辑](../src/living/scene.ts)。

## 在自己的项目中使用

[引擎入口](https://github.com/nisen0808-web/star-tide-rpg/blob/main/src/engine/index.ts) 导出下列接口。只使用远程客户端时，不必把世界模拟模块打进游戏包。

| 接口 | 作用 |
| --- | --- |
| [WorldPort](https://github.com/nisen0808-web/star-tide-rpg/blob/main/src/engine/world-types.ts) | `read()` 读取玩家视图，`submit(intent)` 提交指令，`receipt(id)` 查询结果 |
| [WorldSession](https://github.com/nisen0808-web/star-tide-rpg/blob/main/src/engine/world-session.ts) | 串行处理指令，校验回执、身份和版本，保留结果不明的请求 |
| [DurableWorldPort](https://github.com/nisen0808-web/star-tide-rpg/blob/main/src/engine/world-http.ts) | 通过授权 HTTP 接口访问已运行的世界 |
| [projectLocation](https://github.com/nisen0808-web/star-tide-rpg/blob/main/src/engine/world-map.ts) | 结合地点、相邻区域、同地角色及自定义布局生成 `MapDef` |
| [LocalPort](../src/living/local-port.ts) | 示例专用的离线 Worker 通道，提供守灯委托进度 |

下面的函数接收登录后获得的玩家凭据。保留返回的会话，供后续地图、商店和背包操作共用。

```ts
import { DurableWorldPort, WorldSession, browserJournal } from './src/engine';

async function connect(worldId: string, playerId: string, token: string) {
  const baseUrl = location.origin;
  const port = new DurableWorldPort({ baseUrl, worldId, playerId, token });
  const scope = JSON.stringify([baseUrl, worldId, playerId]);
  const session = new WorldSession(port, browserJournal(sessionStorage, scope));
  await session.refresh();
  return session;
}

async function travel(session: WorldSession, locationId: string) {
  if (session.unresolved) throw new Error('先确认上次行动的结果');
  const outcome = await session.act('move', { locationId });
  if (outcome.success) return outcome.view.location;
  return null;
}
```

交易与装备可参考 [示例操作](../src/living/main.ts) 中的 `buy_item`、`equip_item`、`use_item`、`sell_item`。请只显示已确认的属性，避免在本地 RPG 存档和服务器各发一份奖励。

### 丢失回执时

- HTTP 已受理并不代表角色已完成行动。`pending` 会在当前请求里轮询约 15 秒，随后保留待查记录。即使回执为 `applied`，行动也可能是 `rejected` 或 `accepted`。仅当 `success` 成立时按已完成处理。
- 网络中断后，玩家可以打开背包、航图和见闻。点击「查询回执」调用 `session.resume()`，只查原指令，不重新提交。超时、错误回执和 ID 冲突都会保留待查记录。
- 收到 `404 command_not_found` 或本地回执已过期时，先刷新世界视图。刷新成功后，玩家可核对背包、潮币和位置，再选择「解除等待」。此时调用 `session.dismissMissing(id)` 只清除当前待查记录，无法撤销服务器已执行的行动。仍需购买时，玩家要重新下单。
- `browserJournal` 仅保存待查指令的 ID、类型与参数。示例使用标签页的 `sessionStorage`，支持刷新后继续查询。关闭标签页可能丢失待查记录。遇到冲突时先核对服务器记录和角色视图，避免重复购买。不同玩家、世界和服务各自使用独立的存储键。

## 离线与联机

| 项目 | 直接打开 HTML | 同源部署后使用 `?online` |
| --- | --- | --- |
| 推进世界 | 本地 Worker 执行确定性模拟。普通世界行动推进一步，读取时约每 30 秒补算一步，单次最多补算六步 | 服务器推进，浏览器定期读取玩家视图 |
| 持久化 | IndexedDB 存放世界、任务与最近 512 条回执。更新后淘汰的回执只保留指令 ID 以防重复执行。写入时核对版本，旧窗口无法覆盖新存档 | 由世界服务及其存储负责，前端不会上传离线存档 |
| 内容 | 三处地点、守灯委托、试炼和罗盘 | 已有角色的移动、交谈、训练、工作、休息、商店与装备。示例地貌可按世界扩展 |
| 信任范围 | 单人自用，玩家可以修改本地数据 | 由服务器校验玩家身份和行动。离线试炼与奖励不进入联机世界 |

单机旅人死亡后，可选新旅人从港口接班，保留当前小岛和任务进度。新旅人拥有初始物资，不继承前任的背包。也可以确认后重新开局。两种选择都会在同一笔存档事务中保留最近一次接班或重开前的小岛快照，存储键为 `island-before-recovery`。

### 连接自己的服务

将构建后的页面和 [Phyrex 世界服务](https://github.com/nisen0808-web/Phyrex/tree/e97797d248803f9d85fadc78785280793308dbee/world-engine) 放在同一 HTTPS 源下，可通过反向代理转发下列路由。本机开发也可用 HTTP 回环地址。需要已运行的世界、可用会话、存活的受控角色以及持续执行的世界调度器。

| 请求 | 用途 |
| --- | --- |
| `GET /durable/worlds/{worldId}/players/{playerId}/state` | 当前玩家视图 |
| `POST /durable/worlds/{worldId}/players/{playerId}/commands` | 提交带唯一 ID 的行动 |
| `GET /durable/worlds/{worldId}/commands/{commandId}` | 查询提交结果 |

打开部署页面的 `index.html?online`，填写世界 ID、玩家 ID 与当前玩家的会话令牌。示例用请求头传递令牌，刷新后需要重新登录。不要将令牌写进网址、种子、构建参数或前端源码。只部署静态文件可直接使用离线模式。

## 自动测试

```bash
npm test
npm run test:world
npm ci
npx playwright install chromium
npm run test:living
```

已有 Chrome 时，可设置 `CHROME_PATH` 指向其可执行文件并跳过 Chromium 下载。

- `test:chapter` 覆盖战斗、实时场景、对话、存档和声音切换。
- `test:world` 比较浏览器内核与原版 Node 引擎的完整世界数据、玩家视图和回执，并验证会话恢复及 HTTP 接口。
- `test:living` 构建单文件，运行浏览器 Worker 测试，通关离线示例，再通过回环 HTTP 服务验证联机交易、换区、刷新与重连。HTTP 测试使用真实处理程序和内存存储替身，未覆盖 PostgreSQL 故障恢复或生产压力。

## 维护上游版本

`vendor/Phyrex` 是固定版本的 Git 子模块。当前基线为 [e97797d](https://github.com/nisen0808-web/Phyrex/commit/e97797d248803f9d85fadc78785280793308dbee)。该版本修复了关系传播可能将非有限数值写入记忆、导致存档失败的问题。原仓库保持独立，常规 RPG 构建不依赖子模块。

[构建脚本](../scripts/build-kernel.mjs) 从上游引入模拟、行动、物品和玩家视图，并从同时包含服务器逻辑的模块中按函数名提取确定性运行所需代码。数据库、账号管理与服务器代码留在服务端。升级时应同时核对函数依赖、[浏览器哈希实现](../scripts/kernel-sha256.cjs)、[岛屿模板](../scripts/seed-island.mjs) 和存档兼容性。更新子模块引用与 `scripts/world-root.mjs` 的版本记录后，重新运行所有测试。
