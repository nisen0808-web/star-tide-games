# 网页发布记录

[本次发布](https://github.com/nisen0808-web/star-tide-games/tree/4604ffbbc0f6b7fb50f8067ae9bf970b83113384)中的《星潮遗歌》和《雾帆港》来自[游戏工程 6b72605](https://github.com/nisen0808-web/star-tide-games/tree/6b726051f62abd7803c19e577031972791ebdf64)，使用[潮汐引擎 ecedaf4](https://github.com/nisen0808-web/star-tide-rpg/tree/ecedaf4feac2b195956a7e5dded6cb4501a7c859) 和[世界模块 8e50490](https://github.com/nisen0808-web/Phyrex/tree/8e504905e2f9e9bd1d1b61c6a5828c1ef5fe816e/world-engine)。

两份 HTML 采用[通过测试的构建包](https://github.com/nisen0808-web/star-tide-games/actions/runs/49587726174)，已校验 SHA-256。《雾港》单独构建，沿用已通过浏览器实玩的版本，开发工程独立维护。

| 页面 | SHA-256 |
| --- | --- |
| [星潮遗歌](https://nisen0808-web.github.io/star-tide-games/) | `a45f9a5e89efa2cb5bbd87dbc157ca3e77fa11667524e45dc694bfe9e943311c` |
| [雾帆港 · 守灯人](https://nisen0808-web.github.io/star-tide-games/living/) | `6aa57b2c35ee8deb907ff4d1e365455c6e031030bb7c748bca793adcfd3fea91` |
| [雾港 · 城市求生](https://nisen0808-web.github.io/star-tide-games/fog-harbor/) | `003342a54c845650e1ba4923a7b8b623afec630b464b5ca27533f7c3601a09e5` |

后续在本仓库运行 `npm run test:all`，通过后发布 `dist/index.html` 到站点根目录，发布 `dist-living/index.html` 到 `living/`。更新其中一个项目时保留其他项目的文件。分支 `gh-pages` 仅收录发布文件。
