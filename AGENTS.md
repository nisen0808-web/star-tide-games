# 项目维护

剧情和战斗数值在 `src/game`，世界示例在 `src/living`，美术规则见 `ASSETS.md`。通用模块只通过 `vendor/tide` 引入。修改引擎请先在上游验证，再固定新提交。不要复制引擎源码或其他项目的开发文件到这里。

初始化 `vendor/tide` 与 `vendor/Phyrex` 后运行 `npm ci`，安装 Playwright 的 Chromium，执行 `npm run test:all`。浏览器单机存档依赖站点来源和项目存档键，升级前检查旧档兼容。网页发布仅使用测试过的静态成品。
