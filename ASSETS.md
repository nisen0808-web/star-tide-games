# 素材清单与提示词

完整清单在 `assets.manifest.json`（机器可读，每张图一条：路径、尺寸、是否透明底、构图要求、提示词）。这份文档是给人看的同一份内容。

把图片按文件名放进 `src/assets/` 对应的子目录，执行 `npm run build`（或 `npm run dev`）就会自动替换掉代码绘制的占位版本；没放的部分继续用占位版本，所以可以一张一张地换。

放完后执行 `npm run assets:check`，会列出哪些已就位、哪些缺失、哪些尺寸比例或透明底不对。

支持 `.png`、`.jpg`、`.webp`。标了「透明底」的必须是带透明通道的 PNG 或 WebP。

本版还包含珠婆婆的立绘 `portrait/granny_normal`（1024×1280）、行走图 `sprite/granny`（384×640）及片尾题卡 `panel/p_end`（1600×960）。这三张图的构图和提示词见同目录机器清单。扩展名大小写均可。物件使用逻辑尺寸，替换图保持原锚点和宽高比。可用 `npm run assets:check -- --strict` 严格检查。

## 统一画风（每条提示词前面都加上这一段）

```
1990s Japanese TV anime cel animation style, hand-inked bold black outlines with varied line weight, flat cel colors with hard-edged two-tone shadows, sharp angular hair clumps with jagged white highlights, tall expressive eyes with large catchlights, slightly comedic shonen manga proportions, saturated colors, clean finish, original character design
```

角色均为本作的原创设定，请按下面的描述生成，不要生成现成作品里的人物。同一个角色的多张表情，先出 `normal`，再用它做参考图出其余表情，否则脸会对不上。

## 立绘 `src/assets/portrait/`

1024×1280，透明底。头顶在画面上方约 12% 处，下巴在约 58% 处，人物居中，底边切在胸口。菜单和战斗里的头像是从这张图上裁的，位置偏了头像就会歪。缺某个表情时自动用 `normal`。

| 级别 | 文件 | 内容 | 提示词（接在统一画风后面） |
| --- | --- | --- | --- |
| 1 | `lan_normal.png` | 洛岚·平常 | bust portrait from the chest up, facing viewer in slight three-quarter view, a 17-year-old girl, tide scavenger, tanned skin, dark navy hair in a high side ponytail tied with an orange band, amber eyes, cream sleeveless work jacket with orange piping, bright orange scarf, calm neutral expression, transparent background |
| 2 | `lan_smile.png` | 洛岚·微笑 | bust portrait from the chest up, facing viewer in slight three-quarter view, a 17-year-old girl, tide scavenger, tanned skin, dark navy hair in a high side ponytail tied with an orange band, amber eyes, cream sleeveless work jacket with orange piping, bright orange scarf, warm confident smile, mouth slightly open, transparent background |
| 2 | `lan_surprise.png` | 洛岚·吃惊 | bust portrait from the chest up, facing viewer in slight three-quarter view, a 17-year-old girl, tide scavenger, tanned skin, dark navy hair in a high side ponytail tied with an orange band, amber eyes, cream sleeveless work jacket with orange piping, bright orange scarf, wide-eyed surprised expression, small open mouth, a sweat drop, transparent background |
| 2 | `lan_angry.png` | 洛岚·生气 | bust portrait from the chest up, facing viewer in slight three-quarter view, a 17-year-old girl, tide scavenger, tanned skin, dark navy hair in a high side ponytail tied with an orange band, amber eyes, cream sleeveless work jacket with orange piping, bright orange scarf, angry expression, furrowed brows, gritted teeth, transparent background |
| 2 | `lan_sad.png` | 洛岚·难过 | bust portrait from the chest up, facing viewer in slight three-quarter view, a 17-year-old girl, tide scavenger, tanned skin, dark navy hair in a high side ponytail tied with an orange band, amber eyes, cream sleeveless work jacket with orange piping, bright orange scarf, worried sad expression, brows raised inward, transparent background |
| 2 | `lan_shut.png` | 洛岚·闭眼 | bust portrait from the chest up, facing viewer in slight three-quarter view, a 17-year-old girl, tide scavenger, tanned skin, dark navy hair in a high side ponytail tied with an orange band, amber eyes, cream sleeveless work jacket with orange piping, bright orange scarf, eyes closed, quiet exhausted expression, transparent background |
| 1 | `jun_normal.png` | 钧·平常 | bust portrait from the chest up, facing viewer in slight three-quarter view, a 17-year-old boy, boat mechanic apprentice, messy sandy-brown spiky hair, yellow-rimmed goggles pushed up on forehead, green eyes, navy work jacket with yellow trim, calm neutral expression, transparent background |
| 2 | `jun_smile.png` | 钧·微笑 | bust portrait from the chest up, facing viewer in slight three-quarter view, a 17-year-old boy, boat mechanic apprentice, messy sandy-brown spiky hair, yellow-rimmed goggles pushed up on forehead, green eyes, navy work jacket with yellow trim, warm confident smile, mouth slightly open, transparent background |
| 2 | `jun_surprise.png` | 钧·吃惊 | bust portrait from the chest up, facing viewer in slight three-quarter view, a 17-year-old boy, boat mechanic apprentice, messy sandy-brown spiky hair, yellow-rimmed goggles pushed up on forehead, green eyes, navy work jacket with yellow trim, wide-eyed surprised expression, small open mouth, a sweat drop, transparent background |
| 2 | `jun_sad.png` | 钧·难过 | bust portrait from the chest up, facing viewer in slight three-quarter view, a 17-year-old boy, boat mechanic apprentice, messy sandy-brown spiky hair, yellow-rimmed goggles pushed up on forehead, green eyes, navy work jacket with yellow trim, worried sad expression, brows raised inward, transparent background |
| 2 | `jun_shut.png` | 钧·闭眼 | bust portrait from the chest up, facing viewer in slight three-quarter view, a 17-year-old boy, boat mechanic apprentice, messy sandy-brown spiky hair, yellow-rimmed goggles pushed up on forehead, green eyes, navy work jacket with yellow trim, eyes closed, quiet exhausted expression, transparent background |
| 1 | `miyin_normal.png` | 弥音·平常 | bust portrait from the chest up, facing viewer in slight three-quarter view, a mysterious girl from the deep sea, very long straight silver-lilac hair with pale blue tips, violet-blue eyes, fair skin, thin circlet with a single pearl on forehead, white and pale blue robe, calm neutral expression, transparent background |
| 2 | `miyin_smile.png` | 弥音·微笑 | bust portrait from the chest up, facing viewer in slight three-quarter view, a mysterious girl from the deep sea, very long straight silver-lilac hair with pale blue tips, violet-blue eyes, fair skin, thin circlet with a single pearl on forehead, white and pale blue robe, warm confident smile, mouth slightly open, transparent background |
| 2 | `miyin_surprise.png` | 弥音·吃惊 | bust portrait from the chest up, facing viewer in slight three-quarter view, a mysterious girl from the deep sea, very long straight silver-lilac hair with pale blue tips, violet-blue eyes, fair skin, thin circlet with a single pearl on forehead, white and pale blue robe, wide-eyed surprised expression, small open mouth, a sweat drop, transparent background |
| 2 | `miyin_sad.png` | 弥音·难过 | bust portrait from the chest up, facing viewer in slight three-quarter view, a mysterious girl from the deep sea, very long straight silver-lilac hair with pale blue tips, violet-blue eyes, fair skin, thin circlet with a single pearl on forehead, white and pale blue robe, worried sad expression, brows raised inward, transparent background |
| 2 | `miyin_shut.png` | 弥音·闭眼 | bust portrait from the chest up, facing viewer in slight three-quarter view, a mysterious girl from the deep sea, very long straight silver-lilac hair with pale blue tips, violet-blue eyes, fair skin, thin circlet with a single pearl on forehead, white and pale blue robe, eyes closed, quiet exhausted expression, transparent background |
| 1 | `mayor_normal.png` | 霍伯镇长·平常 | bust portrait from the chest up, facing viewer in slight three-quarter view, an old harbor town mayor, white full beard, navy captain cap with brass badge, navy coat with gold trim, kind weathered face, calm neutral expression, transparent background |
| 3 | `mayor_smile.png` | 霍伯镇长·微笑 | bust portrait from the chest up, facing viewer in slight three-quarter view, an old harbor town mayor, white full beard, navy captain cap with brass badge, navy coat with gold trim, kind weathered face, warm confident smile, mouth slightly open, transparent background |
| 3 | `mayor_surprise.png` | 霍伯镇长·吃惊 | bust portrait from the chest up, facing viewer in slight three-quarter view, an old harbor town mayor, white full beard, navy captain cap with brass badge, navy coat with gold trim, kind weathered face, wide-eyed surprised expression, small open mouth, a sweat drop, transparent background |
| 3 | `mayor_angry.png` | 霍伯镇长·生气 | bust portrait from the chest up, facing viewer in slight three-quarter view, an old harbor town mayor, white full beard, navy captain cap with brass badge, navy coat with gold trim, kind weathered face, angry expression, furrowed brows, gritted teeth, transparent background |
| 3 | `mayor_sad.png` | 霍伯镇长·难过 | bust portrait from the chest up, facing viewer in slight three-quarter view, an old harbor town mayor, white full beard, navy captain cap with brass badge, navy coat with gold trim, kind weathered face, worried sad expression, brows raised inward, transparent background |
| 1 | `chun_normal.png` | 阿椿·平常 | bust portrait from the chest up, facing viewer in slight three-quarter view, a cheerful market stall woman in her thirties, brown hair in a top bun, green blouse with a cream apron, calm neutral expression, transparent background |
| 3 | `chun_smile.png` | 阿椿·微笑 | bust portrait from the chest up, facing viewer in slight three-quarter view, a cheerful market stall woman in her thirties, brown hair in a top bun, green blouse with a cream apron, warm confident smile, mouth slightly open, transparent background |
| 1 | `smith_normal.png` | 锻叔·平常 | bust portrait from the chest up, facing viewer in slight three-quarter view, a burly blacksmith, dark skin, short black hair, red headband, rust-red work shirt, stern but honest face, calm neutral expression, transparent background |

## 敌人 `src/assets/enemy/`

1024×1024（首领 1536×1536），透明底，全身，面朝右，脚底贴着图片下边。

| 级别 | 文件 | 内容 | 提示词（接在统一画风后面） |
| --- | --- | --- | --- |
| 1 | `jelly.png` | 潮蚀水母 | full body game enemy sprite, a translucent glowing jellyfish monster floating in the air, cyan to violet bell, bright white core inside, five wavy tentacles, small black eyes, facing right, transparent background |
| 1 | `crab.png` | 礁壳蟹 | full body game enemy sprite, a crab monster carrying a chunk of reef rock on its back with pink and cyan coral growing on it, orange shell, big claws, eye stalks, facing right, transparent background |
| 1 | `ray.png` | 雾鳐 | full body game enemy sprite, a manta ray monster gliding in the air, purple-blue body with glowing cyan spots, long thin tail, facing right, transparent background |
| 1 | `drone.png` | 锈蚀哨机 | full body game enemy sprite, an old rusty spherical patrol robot hovering, single glowing red lens eye, antenna, dangling cables, rust patches on grey metal, facing right, transparent background |
| 1 | `angler.png` | 蚀光鮟鱇 | full body game enemy sprite, a dark purple deep-sea anglerfish monster with a huge toothy jaw and a glowing violet lure, facing right, transparent background |
| 1 | `lizard.png` | 盐晶蜥 | full body game enemy sprite, a green lizard monster with white salt crystals growing along its back, forked purple tongue, facing right, transparent background |
| 1 | `boss.png` | 钟噬者（首领） | full body game enemy sprite, a giant crab boss whose shell has fused with an ancient bronze bell covered in glowing violet cracks, one oversized claw and one smaller claw, a row of glowing purple eyes under the rim of the bell, facing right, transparent background |

## 标题与战斗背景 `src/assets/bg/`

1920×1080，不透明。战斗背景的地平线在上方约 35% 处，最下方约 37% 会被指令窗口盖住。

| 级别 | 文件 | 内容 | 提示词（接在统一画风后面） |
| --- | --- | --- | --- |
| 1 | `title.jpg` | 标题画面 | wide scenery, an ocean planet at eternal twilight, a huge ringed gas giant hanging in the purple-orange sky, a small floating harbor town with a bell tower on the horizon, the sea full of glowing cyan particles rising from the deep, no characters |
| 1 | `bg_dock.jpg` | 战斗背景·码头 | battle background, wooden harbor deck in the foreground stretching to the horizon, twilight purple-orange sky with a ringed planet, glowing sea behind, rope railings, no characters |
| 1 | `bg_reef.jpg` | 战斗背景·礁滩 | battle background, shallow reef beach, pale sand floor, scattered blue-grey rocks and coral, twilight sky and sea behind, no characters |
| 1 | `bg_cave.jpg` | 战斗背景·洞窟 | battle background, dark sea cave, wet stone floor, stalactites, glowing cyan crystals on the walls, no characters |
| 1 | `bg_boss.jpg` | 战斗背景·首领 | battle background, deep cavern chamber with a huge sunken bronze bell lying tilted in the back, eerie violet glow, ancient metal floor panels, no characters |

## 过场分镜 `src/assets/panel/`

1600×1200，不透明，按分镜格比例居中裁切。

| 级别 | 文件 | 内容 | 提示词（接在统一画风后面） |
| --- | --- | --- | --- |
| 2 | `p_planet.jpg` | 开场·行星 | cinematic anime key visual, the ocean planet seen from orbit, one half in daylight, one half in night, a thin glowing twilight band between |
| 2 | `p_town.jpg` | 开场·浮屿小镇 | cinematic anime key visual, the floating harbor town at twilight seen from the sea, warm lit windows, bell tower in the middle |
| 2 | `p_tide.jpg` | 开场·星潮 | cinematic anime key visual, silhouettes of townspeople on a pier watching the whole sea glow with cyan light |
| 2 | `p_bell.jpg` | 开场·潮钟 | cinematic anime key visual, close-up of a great bronze bell ringing, visible sound rings spreading, shadowy sea creatures retreating |
| 2 | `p_early.jpg` | 开场·早到的星潮 | cinematic anime key visual, the town at night, an ominous cyan glow rising from the deep water beneath it |
| 2 | `p_door.jpg` | 结局·潮门 | cinematic anime key visual, an ancient metal door in a cave wall, glowing glyph circles, opened a crack with cold light spilling out |
| 2 | `p_dawn.jpg` | 结局·钟声 | cinematic anime key visual, the bell tower ringing over the town, sea creatures sinking back into calm water |

## 行走图 `src/assets/sprite/`

384×640，透明底，3 列 × 4 行，每格 128×160：列为「站立、迈左脚、迈右脚」，行为「朝下、朝左、朝右、朝上」。AI 绘图工具很难一次对齐，建议逐格出图后拼合，或放到最后。

| 级别 | 文件 | 内容 | 提示词（接在统一画风后面） |
| --- | --- | --- | --- |
| 3 | `lan.png` | 洛岚·行走图 | chibi game character walking sprite sheet, a 17-year-old girl, tide scavenger, tanned skin, dark navy hair in a high side ponytail tied with an orange band, amber eyes, cream sleeveless work jacket with orange piping, bright orange scarf, 3 columns by 4 rows, transparent background |
| 3 | `jun.png` | 钧·行走图 | chibi game character walking sprite sheet, a 17-year-old boy, boat mechanic apprentice, messy sandy-brown spiky hair, yellow-rimmed goggles pushed up on forehead, green eyes, navy work jacket with yellow trim, 3 columns by 4 rows, transparent background |
| 3 | `miyin.png` | 弥音·行走图 | chibi game character walking sprite sheet, a mysterious girl from the deep sea, very long straight silver-lilac hair with pale blue tips, violet-blue eyes, fair skin, thin circlet with a single pearl on forehead, white and pale blue robe, 3 columns by 4 rows, transparent background |
| 3 | `mayor.png` | 霍伯镇长·行走图 | chibi game character walking sprite sheet, an old harbor town mayor, white full beard, navy captain cap with brass badge, navy coat with gold trim, kind weathered face, 3 columns by 4 rows, transparent background |
| 3 | `boy.png` | 男孩·行走图 | chibi game character walking sprite sheet, a small boy, short brown hair, orange shirt, 3 columns by 4 rows, transparent background |
| 3 | `girl.png` | 女孩·行走图 | chibi game character walking sprite sheet, a small girl, coral bob hair, pink dress, 3 columns by 4 rows, transparent background |
| 3 | `woman.png` | 织网的阿姐·行走图 | chibi game character walking sprite sheet, a woman with long dark purple hair, mustard blouse, 3 columns by 4 rows, transparent background |
| 3 | `fisher.png` | 老渔夫·行走图 | chibi game character walking sprite sheet, an old fisherman, white headband, teal shirt, 3 columns by 4 rows, transparent background |
| 3 | `guard.png` | 守卫·行走图 | chibi game character walking sprite sheet, a town guard, navy cap, blue-grey uniform, 3 columns by 4 rows, transparent background |

## 地面图块 `src/assets/tile/`

96×96，不透明，必须四方连续无缝。动画图块可以放 `<名字>_0.png` … `_3.png` 四帧。注意：换成图片后，岸线和岩壁立面的自动描边会失效，需要把边缘画进相邻图块里。

| 级别 | 文件 | 内容 | 提示词（接在统一画风后面） |
| --- | --- | --- | --- |
| 3 | `deck.jpg` | 地面图块·木甲板 | seamless tileable top-down game ground tile, deck |
| 3 | `water.jpg` | 地面图块·镇边海水（不可走） | seamless tileable top-down game ground tile, water |
| 3 | `sea.jpg` | 地面图块·外海（不可走） | seamless tileable top-down game ground tile, sea |
| 3 | `shallow.jpg` | 地面图块·浅水（可走） | seamless tileable top-down game ground tile, shallow |
| 3 | `sand.jpg` | 地面图块·沙地 | seamless tileable top-down game ground tile, sand |
| 3 | `grass.jpg` | 地面图块·海草地 | seamless tileable top-down game ground tile, grass |
| 3 | `cave.jpg` | 地面图块·洞窟地面 | seamless tileable top-down game ground tile, cave |
| 3 | `cavewall.jpg` | 地面图块·洞窟岩壁 | seamless tileable top-down game ground tile, cavewall |
| 3 | `wet.jpg` | 地面图块·洞内积水（可走） | seamless tileable top-down game ground tile, wet |
| 3 | `abyss.jpg` | 地面图块·发光深渊 | seamless tileable top-down game ground tile, abyss |
| 3 | `metal.jpg` | 地面图块·旧时代金属地板 | seamless tileable top-down game ground tile, metal |
| 3 | `bridge.jpg` | 地面图块·木桥 | seamless tileable top-down game ground tile, bridge |

## 物件图块 `src/assets/tile/`

透明底，96px 对应一格宽，底边对齐格子底边。

| 级别 | 文件 | 内容 | 提示词（接在统一画风后面） |
| --- | --- | --- | --- |
| 3 | `rock.png` | 物件图块·礁石 | top-down RPG map object, rock, transparent background |
| 3 | `coral.png` | 物件图块·珊瑚 | top-down RPG map object, coral, transparent background |
| 3 | `kelp.png` | 物件图块·海带 | top-down RPG map object, kelp, transparent background |
| 3 | `crystal.png` | 物件图块·潮晶 | top-down RPG map object, crystal, transparent background |
| 3 | `stalag.png` | 物件图块·石笋 | top-down RPG map object, stalag, transparent background |
| 3 | `crate.png` | 物件图块·木箱 | top-down RPG map object, crate, transparent background |
| 3 | `barrel.png` | 物件图块·木桶 | top-down RPG map object, barrel, transparent background |
| 3 | `lamp.png` | 物件图块·路灯 | top-down RPG map object, lamp, transparent background |
| 3 | `fence.png` | 物件图块·绳栏 | top-down RPG map object, fence, transparent background |
| 3 | `planter.png` | 物件图块·花盆 | top-down RPG map object, planter, transparent background |
| 3 | `pillar.png` | 物件图块·金属柱 | top-down RPG map object, pillar, transparent background |

## 大型物件 `src/assets/prop/`

透明底，每格占地对应 192px 宽，底边对齐占地底边，高度不限。

| 级别 | 文件 | 内容 | 提示词（接在统一画风后面） |
| --- | --- | --- | --- |
| 3 | `stall_item.png` | 大型物件·杂货摊 | top-down RPG map building or object, stall_item, three-quarter top view, transparent background |
| 3 | `stall_smith.png` | 大型物件·铁器摊 | top-down RPG map building or object, stall_smith, three-quarter top view, transparent background |
| 3 | `inn.png` | 大型物件·旅店 | top-down RPG map building or object, inn, three-quarter top view, transparent background |
| 3 | `house_a.png` | 大型物件·民居（红顶） | top-down RPG map building or object, house_a, three-quarter top view, transparent background |
| 3 | `house_b.png` | 大型物件·民居（蓝顶） | top-down RPG map building or object, house_b, three-quarter top view, transparent background |
| 3 | `belltower.png` | 大型物件·钟楼（未修复） | top-down RPG map building or object, belltower, three-quarter top view, transparent background |
| 3 | `belltower_lit.png` | 大型物件·钟楼（钟声响起） | top-down RPG map building or object, belltower_lit, three-quarter top view, transparent background |
| 3 | `boat.png` | 大型物件·小船 | top-down RPG map building or object, boat, three-quarter top view, transparent background |
| 3 | `pod.png` | 大型物件·深海舱体 | top-down RPG map building or object, pod, three-quarter top view, transparent background |
| 3 | `pod_open.png` | 大型物件·打开的舱体 | top-down RPG map building or object, pod_open, three-quarter top view, transparent background |
| 3 | `bell.png` | 大型物件·沉钟 | top-down RPG map building or object, bell, three-quarter top view, transparent background |
| 3 | `gate.png` | 大型物件·潮门（关闭） | top-down RPG map building or object, gate, three-quarter top view, transparent background |
| 3 | `gate_open.png` | 大型物件·潮门（开启一条缝） | top-down RPG map building or object, gate_open, three-quarter top view, transparent background |
| 3 | `save.png` | 大型物件·潮标 | top-down RPG map building or object, save, three-quarter top view, transparent background |
| 3 | `chest.png` | 大型物件·宝箱 | top-down RPG map building or object, chest, three-quarter top view, transparent background |
| 3 | `chest_open.png` | 大型物件·打开的宝箱 | top-down RPG map building or object, chest_open, three-quarter top view, transparent background |
| 3 | `valve.png` | 大型物件·阀门（关） | top-down RPG map building or object, valve, three-quarter top view, transparent background |
| 3 | `valve_on.png` | 大型物件·阀门（开） | top-down RPG map building or object, valve_on, three-quarter top view, transparent background |
| 3 | `sign.png` | 大型物件·路牌 | top-down RPG map building or object, sign, three-quarter top view, transparent background |
| 3 | `watergate.png` | 大型物件·水闸 | top-down RPG map building or object, watergate, three-quarter top view, transparent background |

级别 1 约 18 张，换完观感就变了；级别 2 是主角的其余表情和过场分镜；级别 3 是行走图、图块和建筑，可以最后做。
